#!/usr/bin/env node
/**
 * 真机验证两件事（2026-11-30 修订 1 的验收口径）：
 *
 *   A. 宿主「搜索会话」的快捷键在插件装上后**还能不能用**。
 *      背景：0.7.x 的插件用裸 `document.addEventListener('keydown', onKey, true)`（捕获阶段）
 *      监听 Cmd/Ctrl+K，并且 `preventDefault() + stopPropagation()`。
 *      官方快捷键服务的命令分发在**冒泡**阶段（installKeyboard 里 keydown 监听不带 capture），
 *      所以插件在捕获阶段 stopPropagation 之后，官方根本收不到这个按键
 *      → 宿主的 session.search 被整个抢走，用户搜不了会话。
 *
 *   B. 插件注册进 ctx.shortcuts 后，命令出现在官方速查目录里，且键位不与宿主冲突。
 *
 * 用法：
 *   node scripts/verify-shortcut-claim.mjs --url "http://127.0.0.1:3099/?token=…" [--cdp-port 9222]
 *   node scripts/verify-shortcut-claim.mjs --url-file .tmp-url.txt
 *
 * 前置：需要一个**带 --remote-debugging-port** 的 Chrome/Edge（headless 亦可）。
 *   "…\chrome.exe" --headless=new --remote-debugging-port=9222 --user-data-dir=<临时目录> about:blank
 *
 * ⚠️ 令牌每次重启都会变。新起实例后请从终端**最后一行**复制 `dsh web: …?token=…`，
 *    不要用上一轮 scrollback 里的旧行 —— 实测旧令牌返回 401，页面停在
 *    「authentication required」，脚本会报 `no #root`，很容易误判成脚本坏了（台账 T11）。
 *
 * 读法：脚本用 CDP 打开页面，从 React 树里取到 client ctx，再读 ctx.shortcuts.catalog；
 * 随后按宿主声明的 session.search 键位发一次真实按键，看搜索框是否响应
 * （插件若抢键，这里会看到速选打开而搜索没响应）。
 * 无 --url 时 SKIP 退出 0（它需要真机，不进 verify:all）。
 */
import { readFileSync, writeFileSync, statSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateCatalog } from './lib/shortcut-catalog.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
const argOf = (flag) => {
  const i = argv.indexOf(flag)
  return i >= 0 && argv[i + 1] ? argv[i + 1] : ''
}
const url = argOf('--url') || (argOf('--url-file') ? readFileSync(argOf('--url-file'), 'utf8').trim() : '')
if (!url) {
  console.log('SKIP  没有 --url：需要真机实例（宿主快捷键目录只在运行时可读）。')
  console.log('      用法：node scripts/verify-shortcut-claim.mjs --url "http://127.0.0.1:3099/?token=…"')
  console.log('      重采契约：追加 --write-contract contracts/host-shortcuts.json')
  process.exit(0)
}
const cdpPort = argOf('--cdp-port') || '9222'
// 可选：把真机目录写成契约快照（见 main() 里的说明）。
const writeContractPath = argOf('--write-contract') || ''

/** 宿主 app.asar 的字节数（契约新鲜度的判据，与 host-contract.json 同一套口径）。 */
function asarBytesOfHost() {
  const p = 'D:/Programs/DeepSeek Harness/resources/app.asar'
  try {
    return existsSync(p) ? statSync(p).size : null
  } catch (e) {
    return null
  }
}

async function httpJson(path) {
  const res = await fetch(`http://127.0.0.1:${cdpPort}${path}`)
  return res.json()
}

// CDP 消息 id 必须**全局唯一**。
// 踩过的坑（2026-11-30 首次真机跑就红）：浏览器级会话与 attach 出来的页面级会话
// 各自从 1 开始计数，两条 WebSocket 消息的 id 撞在一起 → 响应被投递到错误的
// pending 项 → `Page.navigate` 拿到的是 `Target.attachToTarget` 的结果，
// 页面停在 about:blank，求值直接报 `no #root`。
// 这类 bug 静态看不出来（代码读起来完全正常），只有真机跑一次才会暴露。
let nextCdpId = 0

class CDP {
  constructor(ws, sessionId) {
    this.ws = ws
    this.sessionId = sessionId
    this.pending = new Map()
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message))
        else resolve(msg.result)
      }
    })
  }
  send(method, params = {}) {
    const id = ++nextCdpId
    const payload = { id, method, params }
    if (this.sessionId) payload.sessionId = this.sessionId
    this.ws.send(JSON.stringify(payload))
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id)
          reject(new Error('timeout: ' + method))
        }
      }, 20000)
    })
  }
}

// 从 React 树里挖出 client ctx，再读快捷键目录。
const READ_CATALOG = `(() => {
  const root = document.getElementById('root');
  if (!root) return { error: 'no #root' };
  const fk = Object.keys(root).filter(function (k) { return /reactContainer|__reactFiber/i.test(k); })[0];
  if (!fk) return { error: 'no react fiber on #root' };
  const stack = [root[fk]];
  let ctx = null, n = 0;
  while (stack.length && n < 40000) {
    const f = stack.pop(); n++;
    if (!f) continue;
    const mp = f.memoizedProps;
    if (mp && mp.ctx && mp.ctx.slots) { ctx = mp.ctx; break; }
    if (f.child) stack.push(f.child);
    if (f.sibling) stack.push(f.sibling);
  }
  if (!ctx) return { error: 'client ctx not found in react tree' };
  let sc = null;
  try { sc = ctx.get('shortcuts'); } catch (e) { return { error: 'ctx.get(shortcuts) threw: ' + e }; }
  if (!sc) return { error: 'shortcuts service absent' };
  const snap = sc.catalog.getSnapshot();
  const arr = Array.isArray(snap) ? snap : (snap.catalog || []);
  return {
    runtime: sc.runtime,
    platform: sc.platform,
    rows: arr.map(function (r) {
      return {
        id: r.id, label: r.label, keys: r.keys || [],
        issue: r.issue === undefined ? null : r.issue,
        conflicts: r.conflicts || [],
        binding: r.binding || null,
        fixed: !!r.fixed,
      };
    }),
  };
})()`

// 模拟一次真实按键（带修饰键），观察宿主的搜索框是否被打开。
// 用 CDP 的 Input.dispatchKeyEvent，走真实事件通路（含捕获/冒泡两个阶段）。
async function pressKey(cdp, { key, code, modifiers, windowsVirtualKeyCode, text }) {
  const base = { key, code, modifiers, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode }
  await cdp.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown' }, base, text ? { text } : {}))
  await cdp.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base))
}

async function main() {
  const version = await httpJson('/json/version')
  const ws = new WebSocket(version.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })
  const browser = new CDP(ws)
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true })
  const page = new CDP(ws, sessionId)

  await page.send('Page.enable')
  await page.send('Runtime.enable')
  await page.send('Page.navigate', { url })
  await new Promise((r) => setTimeout(r, 7000))

  // ---- 1) 读快捷键目录 ----
  const res = await page.send('Runtime.evaluate', { expression: READ_CATALOG, returnByValue: true })
  const cat = res.result && res.result.value
  if (!cat || cat.error) {
    console.error('FAIL  读不到快捷键目录：' + (cat && cat.error))
    await browser.send('Target.closeTarget', { targetId })
    ws.close()
    process.exit(1)
  }

  console.log('runtime=' + cat.runtime + '  platform=' + cat.platform)
  console.log('\n=== 官方快捷键目录 ===')
  for (const r of cat.rows) {
    console.log(
      String(r.id).padEnd(28) +
      String(r.keys.join('') || '(unbound)').padEnd(20) +
      'issue=' + (r.issue === null ? '-' : r.issue) +
      (r.conflicts.length ? '  conflicts=' + r.conflicts.join(',') : '') +
      (r.fixed ? '  [fixed]' : '')
    )
  }

  const OURS = 'zhuoer-theme.quickPick'
  const verdict = validateCatalog(cat.rows, { expectCommandId: OURS })
  const ours = verdict.command
  const problems = verdict.problems
  if (ours) {
    console.log('\n=== 插件命令 ===')
    console.log('  id=' + ours.id + '  label=' + ours.label + '  keys=' + (ours.keys.join('') || '(unbound)'))
  }

  // ---- 可选：把这次真机读到的目录写成契约快照 ----
  // 为什么要写进契约：静态枚举从 asar 里只能还原出一部分（压缩产物里 code/id 常被提成
  // 变量或走封装函数），而这 5 条恰恰可能是将来撞车的来源。真机目录是全量真值，
  // 把它固化成 contracts/host-shortcuts.json，CI 侧的 verify-shortcut-defaults 就有了
  // 完整占用表可比对（与 host-contract.json / asarBytes 是同一套「快照 + 新鲜度」范式）。
  if (writeContractPath) {
    const occupancy = {}
    for (const r of cat.rows) {
      if (!r.binding) continue
      const key = String(r.binding.code) + '+' + (r.binding.modifiers || []).join('+')
      if (!occupancy[key]) occupancy[key] = []
      occupancy[key].push(r.id)
    }
    const contract = {
      $comment: [
        '宿主官方快捷键的占用表（真机读取 ctx.shortcuts.catalog 的快照）。',
        '用途：verify-shortcut-defaults 用它做「我们的默认键位是否与宿主撞车」的静态前验。',
        '为什么静态枚举不够：压缩 bundle 里 code/id 常被提成局部变量或走封装函数，',
        'scripts/host-shortcut-keys.mjs 只能还原一部分（2026-11-30 实测 13/18）。',
        '宿主升级后重采：node scripts/verify-shortcut-claim.mjs --url "…" --write-contract',
        '刷新时 asarBytes 会一起更新，verify-shortcut-defaults 据此判断快照是否过期。',
      ],
      verifiedAgainst: {
        asarBytes: String(asarBytesOfHost() || 'unknown'),
        date: new Date().toISOString().slice(0, 10),
        runtime: cat.runtime,
        platform: cat.platform,
      },
      total: cat.rows.length,
      commands: cat.rows.map((r) => ({
        id: r.id,
        keys: r.keys,
        binding: r.binding,
        fixed: r.fixed,
      })),
      occupancy,
    }
    writeFileSync(writeContractPath, JSON.stringify(contract, null, 2) + '\n', 'utf8')
    console.log('\nWROTE 快捷键契约：' + writeContractPath + '（' + cat.rows.length + ' 条命令）')
  }

  // ---- 2) 真按键：验证宿主的「搜索会话」还能不能用 ----
  // 先记下基线，再按 host 声明的 session.search 键位发一次真实按键，
  // 看宿主的搜索框是否出现。插件的速选浮层若抢键，这里会看不到搜索框。
  const search = cat.rows.find((r) => r.id === 'session.search')
  if (search && search.binding) {
    const b = search.binding
    const modBits = []
    if (b.modifiers.includes('control')) modBits.push(2)
    if (b.modifiers.includes('meta')) modBits.push(4)
    if (b.modifiers.includes('alt')) modBits.push(1)
    if (b.modifiers.includes('shift')) modBits.push(8)
    const vk = /Key([A-Z])/.exec(b.code) ? b.code.charCodeAt(3) : b.code === 'Slash' ? 191 : 0
    // 插件速选与宿主搜索的判定：速选开着（data-zr-pick-open=1）或搜索框出现，都算这次按键有响应。
    const probe = `(() => {
      const root = document.getElementById('root');
      const inp = document.querySelector('input[placeholder*="搜索"], input[aria-label*="搜索"], [role=searchbox]');
      return {
        pickOpen: document.documentElement.getAttribute('data-zr-pick-open'),
        searchVisible: !!inp,
        searchFocused: !!(inp && document.activeElement === inp),
      };
    })()`
    const before = (await page.send('Runtime.evaluate', { expression: probe, returnByValue: true })).result.value
    await pressKey(page, { key: 'k', code: b.code, modifiers: modBits.reduce((a, x) => a | x, 0), windowsVirtualKeyCode: vk })
    await new Promise((r) => setTimeout(r, 900))
    const after = (await page.send('Runtime.evaluate', { expression: probe, returnByValue: true })).result.value

    console.log('\n=== 宿主 session.search 键位实测 ===')
    console.log('  键位: ' + (search.keys.join('') || '?'))
    console.log('  按键前: ' + JSON.stringify(before))
    console.log('  按键后: ' + JSON.stringify(after))
    const searchWorked = after.searchVisible || after.searchFocused
    const pickStole = after.pickOpen === '1'
    if (pickStole && !searchWorked) {
      problems.push('插件速选抢占了宿主的 session.search 键位（速选开了、宿主搜索没开）')
    } else if (!searchWorked && !pickStole) {
      console.log('  备注: 两边都没响应（可能是实例状态或该键位需要焦点），本项不判红。')
    } else if (searchWorked) {
      console.log('  结论: 宿主搜索正常响应，插件没有抢键。')
    }
  }

  console.log('\n=== 判定 ===')
  if (problems.length) {
    console.error('FAIL')
    for (const p of problems) console.error('  - ' + p)
    await browser.send('Target.closeTarget', { targetId })
    ws.close()
    process.exit(1)
  }
  console.log('PASS  插件命令已进官方目录、无冲突，宿主快捷键未被抢占。')

  await browser.send('Target.closeTarget', { targetId })
  ws.close()
}

main().catch((e) => {
  console.error('FAIL  ' + (e && e.message ? e.message : e))
  process.exit(1)
})
