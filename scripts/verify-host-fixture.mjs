#!/usr/bin/env node
/**
 * 宿主结构夹具回归：在**真机 DOM** 上断言「主题依赖的宿主锚点还在」。
 *
 * 为什么需要它：现有两层都够不着这个缺口。
 *   ① `smoke-panel` 是假 window + 假 React 的**渲染**冒烟，它证明「组件不炸」，
 *      不证明「宿主里真有这些元素」；
 *   ② `verify:visual` 是截图基线，需要真机 + 人工判读差异，而且它只覆盖可见像素；
 *   ③ `verify:host` 是静态对账——它读的是 client.js 里写了什么，以及 asar 源码里
 *      有没有对应子串。**「asar 里有」不等于「渲染出来的 DOM 里有」**：CSS Modules
 *      的类名可能挂在别的组件上、也可能被条件渲染挡住。
 *
 * 做法（零依赖）：Chrome DevTools Protocol + Node 内置 WebSocket。
 *   起一个带 token 的 web 实例 → 用 CDP 新开一个 target 载入它 → 等主题注入 →
 *   在页面里 `document.querySelectorAll` 统计 → 断言关键锚点命中。
 *
 * 用法：
 *   dsh web --port 3099 --no-open          # 会打印 http://127.0.0.1:3099/?token=…
 *   node scripts/verify-host-fixture.mjs --url "http://127.0.0.1:3099/?token=…"
 *   node scripts/verify-host-fixture.mjs --url-file .tmp-url.txt --cdp-port 9222
 *   node scripts/verify-host-fixture.mjs --selfcheck --url …   # 负向验证：必红
 *
 * 没有 --url 时输出 SKIP 并以 0 退出 —— 这条门**不进 verify:all**：
 * 它需要有宿主的机器，纯 CI 环境跑不了。它是「发版前手动跑一次」的门，
 * 不是「每次 npm test 都跑」的门。判据见 docs/backlog.md 第 8 条。
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const argOf = (flag) => {
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : '';
};
const has = (flag) => argv.includes(flag);

// 关键锚点：默认会话页（空态）里**必然存在**、且主题强依赖的类名片段。
// 少任何一条，对应能力会静默失效（不报错），所以它们进判红集。
// 其余片段只统计不判红：很多要「有消息 / 开了菜单 / 有按钮」才出现，
// 拿它们当门只会得到一个随机红的门。
const REQUIRED_FRAGMENTS = [
  ['_frame', '整体框架：桌面端标题栏条与窗口按钮区'],
  ['_centerCol', '主栏容器：底图挂载点与背景色'],
  ['_mainPanel', '主面板容器：与 _centerCol 同处理'],
  ['_root', '根容器：字体族继承点'],
  ['sidebarCol', '侧栏容器：右缘竖线 border-right'],
  ['composerHero', '空态大输入框：data-zr-state 判空的依据'],
];

const SKIP_HINT = [
  'SKIP  宿主夹具未执行：没有给 --url。',
  '      这条门需要有宿主的机器（为什么见 docs/backlog.md 第 8 条）：',
  '        1) dsh web --port 3099 --no-open   → 复制它打印的 http://127.0.0.1:3099/?token=…',
  '        2) node scripts/verify-host-fixture.mjs --url "<那个 URL>" --cdp-port 9222',
  '      浏览器必须是带 --remote-debugging-port 的 Chrome/Edge（ego 默认在 7650）。',
].join('\n');

const url = argOf('--url') || (argOf('--url-file') ? readFileSync(argOf('--url-file'), 'utf8').trim() : '');
if (!url) {
  console.log(SKIP_HINT);
  process.exit(0);
}

const cdpPort = argOf('--cdp-port') || '9222';
const cdpUrlArg = argOf('--cdp');
const selfcheck = has('--selfcheck');

// 读契约：拿全部片段与属性，这样夹具和 verify:host 看的是同一份清单，
// 不会出现「门 A 绿、门 B 红」的自相矛盾。
const contract = JSON.parse(readFileSync(join(root, 'contracts/host-contract.json'), 'utf8'));
const ownAttrs = new Set(contract.own?.attributes ?? []);
const frags = [...new Set((contract.host?.classFragments ?? []).map((e) => e.fragment))]
  .filter((f) => f && !(contract.own?.classFragments ?? []).some((o) => o.fragment === f));
const attrs = [...new Set((contract.host?.attributes ?? []).map((e) => e.attribute))]
  .filter((a) => a && !ownAttrs.has(a));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map();
  const ready = new Promise((resolve, reject) => {
    ws.addEventListener('open', () => resolve(), { once: true });
    ws.addEventListener('error', () => reject(new Error('CDP WebSocket 连接失败：' + wsUrl)), { once: true });
  });
  ws.addEventListener('message', (ev) => {
    let msg = null;
    try { msg = JSON.parse(String(ev.data)); } catch { return; }
    if (!msg || !msg.id || !pending.has(msg.id)) return;
    const p = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
    else p.resolve(msg.result);
  });
  const send = (method, params, sessionId) => {
    const id = nextId++;
    const payload = { id, method, params: params ?? {} };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify(payload));
      setTimeout(() => {
        if (pending.has(id)) { pending.delete(id); reject(new Error('CDP 超时：' + method)); }
      }, 30000);
    });
  };
  return { ready, send, close: () => { try { ws.close(); } catch { /* ignore */ } } };
}

async function browserWs() {
  if (cdpUrlArg) return cdpUrlArg;
  const endpoint = 'http://127.0.0.1:' + cdpPort + '/json/version';
  const res = await fetch(endpoint);
  if (!res.ok) throw new Error('拿不到 CDP 版本信息：' + endpoint + ' → HTTP ' + res.status);
  const info = await res.json();
  if (!info.webSocketDebuggerUrl) throw new Error(endpoint + ' 里没有 webSocketDebuggerUrl');
  return info.webSocketDebuggerUrl;
}

const probeExpr = `(() => {
  const frags = ${JSON.stringify(frags)};
  const attrs = ${JSON.stringify(attrs)};
  const out = {
    ready: document.readyState,
    boot: typeof window.__DSH_BOOT__ === 'object' && window.__DSH_BOOT__ !== null,
    zrBase: document.documentElement.getAttribute('data-zr-base'),
    zrPlugin: !!document.getElementById('dsh-zhuoer-theme-tokens'),
    frags: {},
    attrs: {}
  };
  for (const f of frags) { try { out.frags[f] = document.querySelectorAll('[class*="' + f + '"]').length; } catch (e) { out.frags[f] = -1; } }
  for (const a of attrs) { try { out.attrs[a] = document.querySelectorAll('[' + a + ']').length; } catch (e) { out.attrs[a] = -1; } }
  return JSON.stringify(out);
})()`;

const keyAllHit = (s) => !!s && REQUIRED_FRAGMENTS.every(([frag]) => s.frags[frag] > 0);

let cdp = null;
let targetId = '';
let sessionIdGuard = '';
let failed = 0;
try {
  const ws = await browserWs();
  cdp = connect(ws);
  await cdp.ready;

  // 先开一个空白页并挂上「只读观察」守卫，**再**导航到目标 URL。
  // 为什么不能直接 Target.createTarget({url})：新页挂载时插件会拉偏好镜像，
  // 一次拉取就把镜像整份写进这个 origin 的 localStorage —— 真机踩过：
  // 一次夹具跑完，日常实例的 9 套自定义主题被换成了测试态的 1 套。
  // 守卫在 document-start 注入，早于插件 bundle 执行，所以拉取会被跳过。
  const created = await cdp.send('Target.createTarget', { url: 'about:blank' });
  targetId = created.targetId;
  const attached = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const sessionId = attached.sessionId;
  sessionIdGuard = sessionId;
  try { await cdp.send('Page.enable', {}, sessionId); } catch { /* 老版本可以没有 Page 域 */ }
  try {
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: "try { localStorage.setItem('dsh-zhuoer-theme:no-pull','1') } catch (e) {}",
    }, sessionId);
  } catch { /* 注入失败就退回原行为（并在这里留一条可读的提示） */ }
  await cdp.send('Page.navigate', { url }, sessionId);

  // 等主题注入：__DSH_BOOT__ 与 data-zr-base 都到位、且关键锚点全部出现，才叫「这一页能代表主题效果」。
  // 只等 readyState 不够 —— SPA 的 document 早就 complete 了，插件可能还没 apply；
  // 只等 data-zr-base 也不够 —— 侧栏/中栏是分片渲染的，早一帧统计会少命中十几条（实测）。
  let state = null;
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const r = await cdp.send('Runtime.evaluate', {
      expression: probeExpr, returnByValue: true, awaitPromise: true,
    }, sessionId);
    if (r.result && typeof r.result.value === 'string') {
      state = JSON.parse(r.result.value);
      if (state.ready === 'complete' && state.boot && state.zrBase && keyAllHit(state)) break;
    }
    await sleep(400);
  }
  if (!state) throw new Error('页面在 30s 内没有给出任何可读状态');
  if (state.ready !== 'complete') throw new Error('页面还没加载完（readyState=' + state.ready + '）');

  // 主题没加载时，「宿主锚点命中」证明不了主题依赖成立 —— 必须先卡这一条，
  // 否则在一个没装本插件的 profile 上跑，门会因为宿主类名自始至终存在而假绿。
  if (!state.zrBase) {
    console.error('FAIL  主题没有加载：documentElement 上没有 data-zr-base。');
    console.error('      这一页是宿主原生界面，用它的 DOM 判断主题依赖会得到假绿。');
    console.error('      先确认该 profile 装了 dsh-zhuoer-theme（data-zr-base 由插件 apply 时写入）。');
    failed++;
  }

  if (selfcheck) {
    // 负向验证：往判红集里塞一条必然不存在的片段。门必须变红，
    // 否则说明「命中统计」这条路本身是坏的（比如 querySelectorAll 被吞了异常）。
    frags.push('__zr_selfcheck_should_be_missing__');
    const r = await cdp.send('Runtime.evaluate', {
      expression: `document.querySelectorAll('[class*="__zr_selfcheck_should_be_missing__"]').length`,
      returnByValue: true,
    }, sessionId);
    state.frags.__zr_selfcheck_should_be_missing__ = r.result?.value ?? -1;
  }

  const missing = [];
  for (const [frag, why] of REQUIRED_FRAGMENTS) {
    const n = state.frags[frag];
    if (!(n > 0)) missing.push(frag + '（' + why + '）命中 ' + n);
  }
  if (selfcheck) {
    if (state.frags.__zr_selfcheck_should_be_missing__ > 0) {
      console.error('FAIL  --selfcheck 的哨兵片段竟然命中了：统计链路不可信，先修门再谈其他');
      failed++;
    } else {
      missing.push('__zr_selfcheck_should_be_missing__（负向哨兵；命中 0 是预期的——本行出现即证明判红链路有效）');
    }
  }

  const hit = frags.filter((f) => state.frags[f] > 0).length;
  const attrHit = attrs.filter((a) => state.attrs[a] > 0).length;
  const zeroFrags = frags.filter((f) => !(state.frags[f] > 0));

  console.log('INFO  页面：' + url.replace(/token=[^&]+/, 'token=***'));
  console.log('INFO  主题：data-zr-base=' + state.zrBase + '，注入样式表 ' + (state.zrPlugin ? '已挂载' : '未检出'));
  console.log('INFO  类名片段 ' + hit + '/' + frags.length + ' 命中，属性 ' + attrHit + '/' + attrs.length + ' 命中');
  if (zeroFrags.length) {
    console.log('INFO  空态页未命中（正常：要有消息 / 菜单 / 按钮才出现）：' + zeroFrags.join(', '));
  }

  for (const m of missing) {
    console.error('MISS  关键锚点缺失：' + m);
    failed++;
  }

  if (failed) {
    console.error('\nFAIL  宿主夹具：' + failed + ' 项不通过');
    console.error('      宿主升级后类名或结构变了。先看 verify:host（静态）再跑 gen:hosttext + --mark，');
    console.error('      不要直接改这里的关键锚点清单——那是症状不是原因。');
  } else {
    console.log('OK    宿主夹具：主题已注入，' + REQUIRED_FRAGMENTS.length + ' 条关键锚点全中');
  }
} catch (e) {
  console.error('FAIL  宿主夹具执行失败：' + (e && e.message ? e.message : e));
  failed++;
} finally {
  if (cdp) {
    // 摘掉「只读观察」守卫：留着它会让这个实例**永久**不拉偏好镜像（静默失效）。
    // 守卫只是一个 localStorage 键，删掉即恢复原行为；删不掉也不影响 —— 它在下一个
    // 真实标签页里仍然会被读成「跳过拉取」，所以这里必须尽力删。
    if (sessionIdGuard) {
      try {
        await cdp.send('Runtime.evaluate', {
          expression: "try { localStorage.removeItem('dsh-zhuoer-theme:no-pull') } catch (e) {}",
        }, sessionIdGuard);
      } catch { /* ignore */ }
    }
    if (targetId) { try { await cdp.send('Target.closeTarget', { targetId }); } catch { /* ignore */ } }
    cdp.close();
  }
}

process.exit(failed ? 1 : 0);
