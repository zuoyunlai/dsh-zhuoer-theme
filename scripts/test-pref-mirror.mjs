#!/usr/bin/env node
/**
 * 偏好镜像语义的无头测试（2026-11-29，评审 M2 / 真机 N2）。
 *
 * 为什么要有这道门：镜像这块曾经有两个「看着有、其实没有」的东西——
 *   1) 本地存档**从不写 savedAt**，于是 `zrPullPrefMirror` 里那句
 *      「本地更新 ⇒ 镜像过期」永远不成立（localSaved 恒为 0）→ 启动时镜像无条件覆盖本地；
 *   2) 「恢复默认设置」只清本地、不清镜像 → 下次启动把旧偏好拉回来，
 *      而主题底图字节不在镜像里 → 主题回来了、底图永远回不来（真机坐实）。
 * 两个都不是崩溃，只是「点完之后世界没变」，静态门与渲染冒烟都看不见。
 *
 * 做法：从 client.js 抠出真实实现（与 test-persist.mjs 同一手法），配假 window 跑。
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import assert from 'node:assert/strict'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'client.js'), 'utf8')

const grabFn = (name) => {
  const i = src.indexOf('function ' + name + '(')
  if (i < 0) throw new Error('找不到 function ' + name)
  const open = src.indexOf('{', i)
  let depth = 0, j = open, inS = false, esc = false
  for (; j < src.length; j++) {
    const c = src[j]
    if (inS) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inS = false; continue }
    if (c === '"') { inS = true; continue }
    if (c === '{') depth++
    else if (c === '}') { depth--; if (depth === 0) { j++; break } }
  }
  return src.slice(i, j)
}
const grabConst = (name) => {
  const m = new RegExp('const ' + name + " = ('[^']*'|-?[0-9.]+)\\s*;").exec(src)
  if (!m) throw new Error('找不到 const ' + name)
  return m[1]
}

// 抽出真实实现 + 它依赖的常量，塞进一个函数作用域里
const bundle = new Function('window', [
  'const STORE = ' + grabConst('STORE') + ';',
  'const CUSTOM_MAX = ' + grabConst('CUSTOM_MAX') + ';',
  'const SPEC_V = ' + grabConst('SPEC_V') + ';',
  // 镜像推送去抖用的两个模块级变量（grabFn 只取函数体，声明要自己补）
  'let zrMirrorTimer = 0;',
  'let zrMirrorPending = null;',
  'let zrPrefFromMirror = false;',
  // 首拉闸门（2026-12-01 加的推送闸门）与「加载时本地有没有存档」
  'let zrPrefPullDone = false;',
  'const ZR_LOCAL_STORE_AT_BOOT = (function () { try { return !!window.localStorage.getItem(STORE); } catch (e) { return true; } })();',
  // 2026-12-02：镜像超限（512 KiB）的判定与状态（服务端不再静默吞 413）
  'const ZR_PREF_MIRROR_MAX = ' + grabConst('ZR_PREF_MIRROR_MAX') + ';',
  'let zrMirrorState = \'\';',
  'let zrMirrorBytes = 0;',
  'let zrMirrorDirty = function () {};',
  grabFn('zrUtf8Bytes'),
  grabFn('zrMirrorPlan'),
  grabFn('zrMirrorSetState'),
  grabFn('zrPrefMirrorInfo'),
  grabFn('zrMergePref'),
  grabFn('zrPrefShouldTakeRemote'),
  grabFn('zrPrefSettlePull'),
  grabFn('zrPushPrefMirror'),
  grabFn('zrClearPrefMirror'),
  grabFn('writePref'),
  'return { writePref, zrClearPrefMirror, zrPrefShouldTakeRemote, zrPrefMirrorInfo, zrMirrorPlan, zrUtf8Bytes, STORE, CUSTOM_MAX, settle: (adopted) => zrPrefSettlePull(adopted) };',
].join('\n'))

function makeWindow(seed) {
  const store = new Map(Object.entries(seed || {}))
  const calls = []
  // 可控定时器：去抖不再靠墙钟等待，测试用 flush() 明确推进。
  let timerSeq = 0
  const timers = new Map()
  const win = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
    dispatchEvent: () => true,
    setTimeout: (fn) => { const id = ++timerSeq; timers.set(id, fn); return id },
    clearTimeout: (t) => { timers.delete(t) },
    fetch: (url, opts) => {
      calls.push({ url: String(url), method: (opts && opts.method) || 'GET', body: opts && opts.body })
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(null), text: () => Promise.resolve('') })
    },
  }
  if (typeof globalThis.CustomEvent === 'undefined') {
    globalThis.CustomEvent = class { constructor(t) { this.type = t } }
  }
  return {
    win,
    store,
    calls,
    // 推进所有仍挂着的定时器（只跑一轮，足以覆盖一次去抖）
    flush: () => {
      const fns = Array.from(timers.values())
      timers.clear()
      for (const fn of fns) fn()
    },
  }
}

const cases = []
const ctx = (seed) => {
  const w = makeWindow(seed)
  const api = bundle(w.win)
  // 这些用例都假定「首拉已经落地」——闸门本身在第 4b 组单独测。
  api.settle(false)
  return { api, store: w.store, calls: w.calls, flush: w.flush }
}

// ---- 1) 覆盖判定（纯函数）：镜像比本地新才用镜像 ----
{
  const { api } = ctx()
  cases.push(['本地更新 → 不用镜像', api.zrPrefShouldTakeRemote(100, 200), false])
  cases.push(['镜像更新 → 用镜像', api.zrPrefShouldTakeRemote(200, 100), true])
  cases.push(['时间相同 → 不覆盖（稳定不抖）', api.zrPrefShouldTakeRemote(200, 200), false])
  cases.push(['本地没有 savedAt（0）+ 有镜像 → 用镜像（首装接上的场景）', api.zrPrefShouldTakeRemote(200, 0), true])
  cases.push(['镜像没有 savedAt → 不用', api.zrPrefShouldTakeRemote(0, 100), false])
  cases.push(['脏值不炸', api.zrPrefShouldTakeRemote('x', null), false])
}

// ---- 1b) 全新 origin 的前提（2026-12-01 真机：「换 origin 不丢」在这里断掉）----
// 现场：新端口首开，页面先由模式对齐 writePref({mode}) 把本地 savedAt 抬到「现在」，
// 于是镜像（几天前的 savedAt）永远输给这个本地存档 → 主题没接回来、本地只剩 {mode:'light'}，
// 连底图回补都没触发（pref 里没有 bg 键）。判据必须再带一个「加载时本地有没有存档」。
{
  const { api } = ctx()
  cases.push(['全新 origin：镜像更旧也接管（本地没有用户数据可保护）', api.zrPrefShouldTakeRemote(100, 999, false), true])
  cases.push(['全新 origin + 镜像没有 savedAt → 仍不用', api.zrPrefShouldTakeRemote(0, 999, false), false])
  cases.push(['有本地存档时仍按时间比（不因新参数放宽）', api.zrPrefShouldTakeRemote(100, 999, true), false])
  cases.push(['省略第三参 → 保持旧语义（老调用方不受影响）', api.zrPrefShouldTakeRemote(100, 999), false])
}

// ---- 2) writePref 必须把 savedAt 落进本地存档 ----
{
  const { api, store } = ctx()
  assert.equal(store.get('dsh-zhuoer-theme:v1'), undefined, '前提：初始没有存档')
  api.writePref({ theme: 'tide' })
  const raw = JSON.parse(store.get('dsh-zhuoer-theme:v1') || '{}')
  cases.push(['writePref 落 savedAt 到本地存档', typeof raw.savedAt === 'number' && raw.savedAt > 0, true])
  cases.push(['writePref 同时写下 patch', raw.theme, 'tide'])
}

// ---- 3) 每次写入都刷新 savedAt（否则重启时会被旧镜像压回）----
{
  const { api, store } = ctx()
  api.writePref({ theme: 'tide' })
  const t1 = JSON.parse(store.get('dsh-zhuoer-theme:v1')).savedAt
  api.writePref({ theme: 'rose' })
  const t2 = JSON.parse(store.get('dsh-zhuoer-theme:v1')).savedAt
  cases.push(['第二次写入的 savedAt 更新', t2 >= t1, true])
  cases.push(['后写的值生效', JSON.parse(store.get('dsh-zhuoer-theme:v1')).theme, 'rose'])
}

// ---- 4) 推送镜像时载荷也带 savedAt，且地址/方法正确（去抖后要等一拍）----
{
  const { api, calls, flush } = ctx()
  api.writePref({ theme: 'tide' })
  api.writePref({ theme: 'tide', fontScale: 110 })
  api.writePref({ theme: 'tide', fontScale: 120 })
  // 去抖 400ms：连续三次写入只应合并成一次 POST（flush 代替墙钟等待）
  flush()
  const posts = calls.filter((c) => /\/api\/pref$/.test(c.url) && c.method === 'POST')
  cases.push(['连续写入只推一次（去抖）', posts.length, 1])
  const push = posts[0]
  cases.push(['推送用 POST', push && push.method, 'POST'])
  const body = push ? JSON.parse(push.body) : {}
  cases.push(['推送载荷带 savedAt', typeof body.savedAt === 'number' && body.savedAt > 0, true])
  cases.push(['推送的是最后一次的值', body.fontScale, 120])
}

// ---- 4b) 首拉闸门（2026-12-01 真机：全新 origin 的默认值把用户镜像冲成空壳）----
// 现场：新端口首开 → 模式对齐先 writePref({mode}) → 400ms 后 POST → 用户那份「有主题」的
// 镜像变成 {"mode":"light"}；pull 拿回来的是空壳，于是「换 origin 不丢」表现为「主题全没了」。
{
  const w = makeWindow({})
  const api = bundle(w.win)
  const posts = () => w.calls.filter((c) => /\/api\/pref$/.test(c.url) && c.method === 'POST').length
  api.writePref({ theme: 'tide' })
  w.flush()
  cases.push(['全新 origin：首拉未落地时先压着，不推', posts(), 0])
  api.settle(false)
  w.flush()
  cases.push(['全新 origin：首拉落地后也不推默认值（不许冲掉别人的镜像）', posts(), 0])
}
{
  const w = makeWindow({ 'dsh-zhuoer-theme:v1': JSON.stringify({ theme: 'old', savedAt: 1 }) })
  const api = bundle(w.win)
  const posts = () => w.calls.filter((c) => /\/api\/pref$/.test(c.url) && c.method === 'POST').length
  api.writePref({ theme: 'tide' })
  w.flush()
  cases.push(['已有本地存档：首拉未落地时同样先压着', posts(), 0])
  api.settle(false)
  w.flush()
  cases.push(['已有本地存档：首拉落地后补推那一笔', posts(), 1])
}

// ---- 5) 重置要清镜像：发 DELETE，打到同一个端点 ----
{
  const { api, calls } = ctx()
  api.zrClearPrefMirror()
  const del = calls.find((c) => c.method === 'DELETE')
  cases.push(['重置清镜像用 DELETE', !!del, true])
  cases.push(['DELETE 打在 /api/pref', del && /\/api\/pref$/.test(del.url), true])
  cases.push(['DELETE 带同源标识头由调用方保证（此处只验方法/路径）', del && del.method, 'DELETE'])
}

// ---- 6) 超 512 KiB：不发这个必败请求，状态记成 too-big（2026-12-02）----
// 现场：/api/pref 有 512 KiB 上限，整个 pref 含全局底图 data URL 超了就 413；
// 而客户端原来只有 .catch（只吃网络错误），于是「镜像没同步」永远看不见。
{
  const api0 = bundle(makeWindow({}).win)
  const pure = [
    ['字节数为 0 → failed', api0.zrMirrorPlan(0, 524288), 'failed'],
    ['字节数为负 → failed', api0.zrMirrorPlan(-5, 524288), 'failed'],
    ['字节数非数字 → failed', api0.zrMirrorPlan('x', 524288), 'failed'],
    ['恰好等于上限 → ok（边界不含糊）', api0.zrMirrorPlan(524288, 524288), 'ok'],
    ['超过上限 1 字节 → too-big', api0.zrMirrorPlan(524289, 524288), 'too-big'],
    ['上限非法时回落到 512 KiB', api0.zrMirrorPlan(600000, 0), 'too-big'],
  ]
  for (const [n, got, want] of pure) cases.push([n, got, want])

  const w = makeWindow({ 'dsh-zhuoer-theme:v1': JSON.stringify({ theme: 'old', savedAt: 1 }) })
  const api = bundle(w.win)
  const posts = () => w.calls.filter((c) => /\/api\/pref$/.test(c.url) && c.method === 'POST').length
  // 600 KiB 的 data URL（模拟一张过大的全局底图）
  api.writePref({ bgImage: 'data:image/jpeg;base64,' + 'A'.repeat(600 * 1024), bgSource: 'image' })
  api.settle(false)
  w.flush()
  cases.push(['超限时不发 POST（不发必败请求）', posts(), 0])
  cases.push(['超限时状态是 too-big', api.zrPrefMirrorInfo().state, 'too-big'])
  cases.push(['记录的字节数确实超 512 KiB', api.zrPrefMirrorInfo().bytes > 524288, true])
  cases.push(['上限值对外可见', api.zrPrefMirrorInfo().max, 524288])
}

// ---- 6) 写盘失败必须回报（配额满时保存/删除不能演成成功）----
{
  const w = makeWindow({ 'dsh-zhuoer-theme:v1': JSON.stringify({ theme: 'old' }) })
  w.win.localStorage.setItem = () => {
    const e = new Error('quota exceeded')
    e.name = 'QuotaExceededError'
    throw e
  }
  const api = bundle(w.win)
  const r = api.writePref({ theme: 'tide' })
  cases.push(['配额满时 writePref 返回 ok=false', r.ok, false])
  cases.push(['配额满时错误对象可见', !!(r.error && r.error.name === 'QuotaExceededError'), true])
  const kept = JSON.parse(w.store.get('dsh-zhuoer-theme:v1'))
  cases.push(['配额满时盘上仍是旧值', kept.theme, 'old'])
}

let pass = 0
for (const [name, got, want] of cases) {
  assert.equal(got, want, name)
  pass++
}
console.log('OK    偏好镜像：覆盖判定 10 例 + 落盘/推送/重置/超限判定 ' + (pass - 10) + ' 例，共 ' + pass + ' 例通过')
