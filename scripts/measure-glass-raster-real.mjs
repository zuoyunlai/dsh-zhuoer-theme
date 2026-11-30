// 真客户端（127.0.0.1:3080，DSH web profile，主题插件已装）上的 CDP Tracing 测量。
// 与合成页同法：换 CSS → 滚动 → 抓 RasterTask / Commit。

const PORT = 4469
const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
const page = targets.find((t) => t.type === 'page' && t.url.includes('127.0.0.1:3080'))
if (!page) {
  console.error('找不到真客户端 target；当前 page targets:')
  for (const t of targets.filter((x) => x.type === 'page')) console.error('  ', t.url)
  process.exit(1)
}
console.log('目标:', page.title, page.url)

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

const results = []
const variants = [
  { name: '现状（玻璃关）', css: null },
  { name: '玻璃开(fixed)', css: 'GLASS_FIXED' },
  { name: '玻璃开(scroll)', css: 'GLASS_SCROLL' },
  { name: '还原（玻璃关）', css: null },
]

for (const v of variants) {
  events.length = 0
  await send('Tracing.start', {
    categories: 'devtools.timeline,disabled-by-default-devtools.timeline,benchmark,cc,gpu',
    options: 'recordAsMuchAsPossible',
    transferMode: 'ReportEvents',
  })

  const expr = `(async () => {
    const el = document.getElementById('dsh-zhuoer-theme-tokens');
    if (!el) return { error: 'no token style' };
    if (!window.__zrBackup) window.__zrBackup = el.textContent;
    const scroller = document.querySelector('.an3WzG_scrollBody') || document.scrollingElement;
    scroller.scrollTop = 0;
    await new Promise(r => setTimeout(r, 700));
    ${v.css === null ? "el.textContent = window.__zrBackup;" : "el.textContent = window.__zrGlassCss;"}
    await new Promise(r => setTimeout(r, 700));
    let n = 0;
    for (let i = 0; i < 80; i++) {
      if (scroller === document.scrollingElement) window.scrollTo(0, (scroller.scrollTop || 0) + 50);
      else scroller.scrollTop += 50;
      await new Promise(r => requestAnimationFrame(r)); n++;
    }
    await new Promise(r => setTimeout(r, 400));
    return { ok: true, cssLen: el.textContent.length, frames: n };
  })()`
  const ev = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
  const info = ev.result?.result?.value || { error: JSON.stringify(ev).slice(0, 300) }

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
  results.push({ variant: v.name, ...info, RasterTask: pick('RasterTask'), Commit: pick('Commit'), total: events.length })
}

// 还原
await send('Runtime.evaluate', { expression: "document.getElementById('dsh-zhuoer-theme-tokens').textContent = window.__zrBackup" })

console.log(JSON.stringify(results, null, 1))
ws.close()
process.exit(0)
