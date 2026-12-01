#!/usr/bin/env node
/**
 * 底图取景开关（pref.bgFixed：fixed / scroll）回归用例（2026-12-01）。
 *
 * 为什么要有：玻璃模式下每个面都自铺一张底图，`background-attachment` 决定它与视口对齐
 * （fixed，纹路跨面连续）还是随元素滚（scroll，面之间错位但省掉重新光栅化）。
 * 真客户端实测 RasterTask 差 21%~48%（docs/audit-2026-11-30.md · A.6）——
 * 两者只能靠眼睛裁决，所以做成开关；**开关本身必须真的改变产物**，否则就是个假开关。
 *
 * 钉四件事：
 *   1) 默认（pref 里没有 bgFixed）= fixed —— 与 0.7.x 的既有观感一致；
 *   2) bgFixed=false → 全部改成 scroll，没有漏网的 fixed；
 *   3) bgFixed=true → 全部 fixed（显式开也要对）；
 *   4) 两种取值生成的 CSS **确实不同**（不是空转）。
 */
import { zrCaptureInjectedCss, ZR_CSS_FIXTURES } from './verify-css-text.mjs'

const GLASS = ZR_CSS_FIXTURES['glass-photo']

let bad = 0
const ok = (name, cond, extra) => {
  if (cond) { console.log('  OK   ' + name); return }
  bad++
  console.error('  FAIL ' + name + (extra !== undefined ? ' —— ' + extra : ''))
}
const count = (css, re) => (css.match(re) || []).length

// 缺省：pref 里没有 bgFixed → 必须全是 fixed
{
  const css = zrCaptureInjectedCss('./client.js', GLASS)
  const fixed = count(css, /attachment:fixed/g)
  const scroll = count(css, /attachment:scroll/g)
  ok('缺省时全是 fixed（' + fixed + ' 处）', fixed > 0 && scroll === 0, 'fixed=' + fixed + ' scroll=' + scroll)
}

// 显式 false → 全部 scroll
{
  const pref = Object.assign({}, GLASS, { bgFixed: false })
  const css = zrCaptureInjectedCss('./client.js', pref)
  const fixed = count(css, /attachment:fixed/g)
  const scroll = count(css, /attachment:scroll/g)
  ok('bgFixed=false 时全是 scroll（' + scroll + ' 处）', scroll > 0 && fixed === 0, 'fixed=' + fixed + ' scroll=' + scroll)
}

// 显式 true → 全部 fixed
{
  const pref = Object.assign({}, GLASS, { bgFixed: true })
  const css = zrCaptureInjectedCss('./client.js', pref)
  const fixed = count(css, /attachment:fixed/g)
  const scroll = count(css, /attachment:scroll/g)
  ok('bgFixed=true 时全是 fixed（' + fixed + ' 处）', fixed > 0 && scroll === 0, 'fixed=' + fixed + ' scroll=' + scroll)
}

// 两种取值产物必须不同（防「开关空转」）
{
  const a = zrCaptureInjectedCss('./client.js', GLASS)
  const b = zrCaptureInjectedCss('./client.js', Object.assign({}, GLASS, { bgFixed: false }))
  ok('两态产物不同（不是空转）', a !== b, '长度 ' + a.length + ' vs ' + b.length)
}

// 底图本身不能被开关改掉（只换取景方式，不换图）
{
  const a = zrCaptureInjectedCss('./client.js', GLASS)
  const b = zrCaptureInjectedCss('./client.js', Object.assign({}, GLASS, { bgFixed: false }))
  const urls = (s) => (s.match(/url\("[^"]*"\)/g) || []).join('|')
  ok('两态的底图地址完全相同（只换 attachment）', urls(a) === urls(b))
}

// 玻璃关时不产生这些面（滑块 0 直接早返回）
{
  const css = zrCaptureInjectedCss('./client.js', Object.assign({}, GLASS, { sidebarGlass: 0 }))
  ok('玻璃关时不产生 attachment 规则', count(css, /attachment:/g) === 0, String(count(css, /attachment:/g)))
}

if (bad) {
  console.error('FAIL  底图取景开关：' + bad + ' 项断言未过')
  process.exitCode = 1
} else {
  console.log('OK    底图取景开关：缺省=fixed / false=scroll / true=fixed / 两态不同 / 图不变，全部断言通过')
}
