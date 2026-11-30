#!/usr/bin/env node
/**
 * 底纹「笔触 / 雾」报告器（本地量尺，不进 CI）。
 *
 * 为什么单独一个脚本、而不是写进门禁：仓库零依赖，Node 解不了 WebP/SVG，
 * 逐像素只能靠浏览器 canvas（与 measure-texture.mjs 同一套路）。而它量的又是
 * **美术判断**（像不像笔触），不是能不能上线的硬约束——把它做成门会误伤
 * 「纸纹/颗粒」这类故意做成满幅极淡的素材。
 *
 * 用法：
 *   node scripts/texture-report.mjs                     # 报告全部内置底纹（=参考带）
 *   node scripts/texture-report.mjs a.svg b.svg         # 报告任意文件（如 AI 生成的纹样）
 *   node scripts/texture-report.mjs x.svg --against bg-dash.svg   # 与指定内置底纹逐项对比
 *
 * 打开打印出的 URL，页面量完会把结果 POST 回来并退出。
 *
 * 怎么读：
 *   haze        有墨面积（alpha≥1%）。雾的特征是它很大而 solid 很小。
 *   solid       实线面积（alpha≥15%）。没有它就是「一条线都没有」。
 *   strokeRatio 墨集中在实线上的比例。越低越像雾。
 *   判读三档：笔触 / 偏淡 / 雾。阈值与标定见 scripts/lib/texture-ink.mjs。
 */
import { createServer } from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { extname, join, basename, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { INK_SCRIPT, INK_CANVAS, INK_GRAIN, zrJudgeInk, zrInkBand, HAZE_MAX, SOLID_MIN, STROKE_MIN } from './lib/texture-ink.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const BG = join(root, 'assets', 'bg')
const contractPath = join(root, 'contracts', 'texture-luminance.json')

const argv = process.argv.slice(2)
const at = argv.indexOf('--against')
const against = at >= 0 ? argv[at + 1] : ''
const portAt = argv.indexOf('--port')
const PORT = portAt >= 0 && argv[portAt + 1] ? Number(argv[portAt + 1]) : 18570

const MIME = { '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' }

// 目标清单：给了文件就量文件，没给就量内置底纹（参考带）
let targets = []
const asked = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1] === '--against') && !(i > 0 && argv[i - 1] === '--port'))
if (asked.length) {
  for (const a of asked) {
    const p = resolve(process.cwd(), a)
    if (!existsSync(p)) { console.error('找不到文件：' + p); process.exit(2) }
    targets.push({ name: basename(p), path: p })
  }
} else {
  const names = (await readdir(BG)).filter((n) => MIME[extname(n).toLowerCase()]).sort()
  // 参考带只取「线稿」：纸纹/颗粒（vintage-paper）在这些数上天然落在「雾」那一侧，
  // 混进来会把参考带拉歪。名单与判据同源，见 scripts/lib/texture-ink.mjs 的 INK_GRAIN。
  for (const n of names) {
    if (INK_GRAIN.has(n)) continue
    targets.push({ name: n, path: join(BG, n) })
  }
  if (!targets.length) { console.error('assets/bg 里没有可量的底纹'); process.exit(2) }
}

const contract = JSON.parse(await readFile(contractPath, 'utf8'))
const band = zrInkBand((contract.ink && contract.ink.rows) || [])
if (against) {
  const row = ((contract.ink && contract.ink.rows) || []).find((r) => r.texture === against)
  if (!row) console.error('WARN  契约里没有 ' + against + ' 的 ink 行（先重跑 measure-texture）')
  else band.against = row
}

const html = `<!doctype html><meta charset="utf-8"><title>texture-report</title>
<pre id="out" style="font:13px ui-monospace,monospace;white-space:pre-wrap">measuring…</pre>
<script type="module">
const OUT = document.getElementById('out')
window.onerror = (m,s,l,c) => { OUT.textContent = 'ERR ' + m + ' @' + l + ':' + c }
window.addEventListener('unhandledrejection', (e) => { OUT.textContent = 'REJ ' + (e.reason && e.reason.message || e.reason) })
const N = ${targets.length}
const load = (url) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('load ' + url)); i.src = url })
${INK_SCRIPT}
const out = []
for (let i = 0; i < N; i++) {
  OUT.textContent = 'measuring ' + (i + 1) + '/' + N
  try { out.push(Object.assign({ index: i }, zrInk(await load('/tex/' + i)))) }
  catch (e) { out.push({ index: i, error: String(e && e.message) }) }
}
const res = await fetch('/__result', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ink: out }) })
OUT.textContent = res.ok ? 'done' : 'rejected: ' + (await res.text())
</script>`

function fmt(v, digits) { return (typeof v === 'number' ? v.toFixed(digits) : '—').padStart(7) }

function print(inkRows) {
  console.log('\n底纹「笔触 / 雾」报告  ·  画布 ' + INK_CANVAS + '（真实渲染尺度，cover 铺放）')
  console.log('阈值：haze ≥ ' + HAZE_MAX + '% 且 strokeRatio < ' + STROKE_MIN + '% ⇒ 雾；solid < ' + SOLID_MIN + '% ⇒ 偏淡\n')
  console.log('  文件'.padEnd(34) + 'haze%   solid%   stroke%   aP99  判读')
  console.log('  ' + '─'.repeat(76))
  for (const r of inkRows) {
    const t = targets[r.index]
    if (!t) continue
    if (r.error) { console.log('  ' + t.name.padEnd(32) + r.error); continue }
    const j = zrJudgeInk(r)
    console.log('  ' + t.name.padEnd(32) + fmt(r.haze, 2) + fmt(r.solid, 2) + fmt(r.strokeRatio, 1)
      + fmt(r.aP99, 4) + '  ' + j.verdict + (j.note ? '（' + j.note + '）' : ''))
  }
  // 参考带
  if (band.haze && band.solid && band.strokeRatio) {
    console.log('\n  内置线稿参考带：haze ' + band.haze.min.toFixed(2) + '–' + band.haze.max.toFixed(2)
      + '% · solid ' + band.solid.min.toFixed(2) + '–' + band.solid.max.toFixed(2)
      + '% · stroke ' + band.strokeRatio.min.toFixed(1) + '–' + band.strokeRatio.max.toFixed(1) + '%')
  }
  if (band.against) {
    const a = band.against
    console.log('  对照 ' + a.texture + '：haze ' + a.haze.toFixed(2) + '% · solid ' + a.solid.toFixed(2)
      + '% · stroke ' + a.strokeRatio.toFixed(1) + '%')
    console.log('\n  与对照的差（正 = 你这边更多）：')
    for (const r of inkRows) {
      const t = targets[r.index]
      if (!t || r.error) continue
      console.log('    ' + t.name.padEnd(30)
        + 'haze ' + (r.haze - a.haze >= 0 ? '+' : '') + (r.haze - a.haze).toFixed(2)
        + '   solid ' + (r.solid - a.solid >= 0 ? '+' : '') + (r.solid - a.solid).toFixed(2)
        + '   stroke ' + (r.strokeRatio - a.strokeRatio >= 0 ? '+' : '') + (r.strokeRatio - a.strokeRatio).toFixed(1))
    }
  }
  console.log('')
}

let done = false
createServer(async (req, res) => {
  try {
    if (req.method === 'POST' && req.url === '/__result') {
      let body = ''
      for await (const chunk of req) body += chunk
      const { ink } = JSON.parse(body)
      if (!Array.isArray(ink) || !ink.length) { res.writeHead(400); return res.end('no ink') }
      print(ink.slice().sort((a, b) => a.index - b.index))
      res.writeHead(200, { 'content-type': 'text/plain' }); res.end('ok')
      done = true
      // 给响应一点时间落地再退，避免浏览器看到 net::ERR_ABORTED
      setTimeout(() => process.exit(0), 200)
      return
    }
    if (req.url === '/' || req.url.startsWith('/?') || req.url.startsWith('/index')) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(html)
    }
    if (req.url.startsWith('/tex/')) {
      const i = Number(req.url.slice('/tex/'.length).split('?')[0])
      const t = targets[i]
      if (!t) { res.writeHead(404); return res.end('nf') }
      const buf = await readFile(t.path)
      res.writeHead(200, { 'content-type': MIME[extname(t.path).toLowerCase()] || 'application/octet-stream' })
      return res.end(buf)
    }
    res.writeHead(404); res.end('nf')
  } catch (e) {
    console.error('[texture-report] ' + (e && e.message))
    try { res.writeHead(500); res.end('err') } catch (e2) { /* ignore */ }
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log('[texture-report] 打开 http://127.0.0.1:' + PORT + '/ （量 ' + targets.length + ' 个文件，量完自动退出）')
})

setTimeout(() => { if (!done) { console.error('FAIL  90 秒内没收到结果，退出'); process.exit(1) } }, 90000)
