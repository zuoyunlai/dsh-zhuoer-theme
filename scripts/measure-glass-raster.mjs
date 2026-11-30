#!/usr/bin/env node
/**
 * 玻璃模式的真实光栅化成本测量（2026-12-01，来源 docs/audit-2026-11-30.md · A.6）。
 *
 * 为什么需要它：rAF 间隔量不到这件事。rAF 回调在**主线程**上按 vsync 节奏触发，
 * 而 `background-attachment: fixed` 的代价发生在**合成器线程**（重新光栅化固定背景），
 * 两者互不阻塞 —— 所以「玻璃开」和「整页 blur(20px)」的 rAF p95 都是 16.8 ms，
 * 看起来「一点代价都没有」，那是错觉。
 *
 * 正确的量法是 CDP Tracing 里的 `RasterTask`（每个光栅化任务的耗时）
 * 与 `Commit`（提交一帧的耗时）。
 *
 * 用法：
 *   node scripts/measure-glass-raster.mjs <baseUrl> <file1> <file2> ...
 * 前置：一个本地 http 服务提供 CSS 文件，以及一个带 .page 长页面的测试页。
 *   （本仓的合成页见 docs/audit-2026-11-30.md · A.6 描述：真实注入 CSS + 205 节点）
 *
 * 判读：同一次运行里比较 **fixed 变体 vs scroll 变体** 的 RasterTask 次数比。
 * 绝对值会随机器抖动，**比值才可信**（同一段 Trace 内的相对差）。
 */
// Node 26 有全局 WebSocket，无需 ws 包。

const PORT = Number(process.env.ZR_CDP_PORT || 4469)
const URL_MATCH = process.env.ZR_PAGE_MATCH || '127.0.0.1:8120'

const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
const page = targets.find((t) => t.type === 'page' && t.url.includes(URL_MATCH))
if (!page) {
  console.error('找不到测量页 target（URL 含 ' + URL_MATCH + '）；当前 page targets：')
  for (const t of targets.filter((x) => x.type === 'page')) console.error('  ', t.url)
  process.exit(1)
}

const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
const events = []
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString())
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return }
  if (m.method === 'Tracing.dataCollected') {
    for (const e of m.params.value || []) {
      if (e.ph === 'X' && e.dur !== undefined) events.push({ name: e.name, dur: e.dur })
    }
  }
})
const send = (method, params = {}) => new Promise((res) => {
  const myId = ++id
  pending.set(myId, res)
  ws.send(JSON.stringify({ id: myId, method, params }))
})
await new Promise((r) => ws.addEventListener('open', r, { once: true }))

const base = process.argv[2]
const files = process.argv.slice(3)
const results = []

for (const file of files) {
  events.length = 0
  await send('Tracing.start', {
    categories: 'devtools.timeline,disabled-by-default-devtools.timeline,benchmark,cc,gpu',
    options: 'recordAsMuchAsPossible',
    transferMode: 'ReportEvents',
  })

  const expr = `(async () => {
    window.scrollTo(0, 0);
    const st = document.getElementById('s'); if (st) st.textContent = '';
    await new Promise(r => setTimeout(r, 700));
    const css = await (await fetch('${file}')).text();
    let s = document.getElementById('s');
    if (!s) { s = document.createElement('style'); s.id = 's'; document.head.appendChild(s); }
    s.textContent = css;
    await new Promise(r => setTimeout(r, 700));
    let y = 0;
    for (let i = 0; i < 80; i++) { y += 60; window.scrollTo(0, y); await new Promise(r => requestAnimationFrame(r)); }
    await new Promise(r => setTimeout(r, 400));
    return { cssLen: css.length, scrolled: y };
  })()`
  const ev = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
  const info = ev.result?.result?.value || { error: JSON.stringify(ev).slice(0, 200) }

  await new Promise((r) => setTimeout(r, 700))
  await send('Tracing.end', {})
  await new Promise((r) => setTimeout(r, 2200))

  const agg = {}
  for (const e of events) {
    const k = agg[e.name] || (agg[e.name] = { n: 0, sum: 0, max: 0, durs: [] })
    k.n++; k.sum += e.dur; k.max = Math.max(k.max, e.dur); k.durs.push(e.dur)
  }
  const pick = (name) => {
    const k = agg[name]
    if (!k || !k.n) return null
    const s = k.durs.slice().sort((a, b) => a - b)
    return { n: k.n, sumMs: +(k.sum / 1000).toFixed(1), p50us: s[Math.floor(s.length / 2)], p95us: s[Math.floor(s.length * 0.95)], maxus: k.max }
  }
  results.push({ file, cssLen: info.cssLen, RasterTask: pick('RasterTask'), Commit: pick('Commit'), totalEvents: events.length })
}

console.log(JSON.stringify(results, null, 1))
ws.close()
process.exit(0)
