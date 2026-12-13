#!/usr/bin/env node
/**
 * 侧栏「当前会话」可辨识信号的回归（2026-12-13 · issue #4）。
 *
 * 守的是什么：宿主的 `.sessionRow:hover` 与 `.sessionRow.selected` 用的是**同一个** token
 * （--dsw-alias-interactive-bg-hover），所以选中态天生无法靠底色区别于悬停；而这个 token
 * 对侧栏底色在本插件 24 组主题里只有 1.00–1.20:1，0/24 达 WCAG 非文字组件 3:1 门槛。
 * 表现是「会话列表里认不出当前会话，只能读标题」——不报错、不白屏，任何静态门都看不见。
 *
 * 这道用例守三件事：
 *   1) **默认配置下就有覆盖**。此前唯一那条会话行规则在玻璃分支里，而玻璃分支要求
 *      `sidebarGlass > 0` **且**有底图（20-tokens.js 两个早返回），默认态是零覆盖——
 *      这正是 issue #4 指出的漏网点，所以必须用「默认 fixture」抓到规则才算数。
 *   2) **信号不依赖底色**：品牌色竖条 + 字重；且竖条**不占伪元素**（宿主拖拽排序插入标记
 *      复用了 .dropBefore::before / .dropAfter::after，抢了就把排序提示弄丢）。
 *   3) **竖条自己够得着门槛**：对 themes.mjs 的 24 组现算 brand vs 侧栏底，必须 24/24 ≥ 3:1。
 *      这一条是真正的判据——换主题、改品牌色、改侧栏底之后，竖条不再可辨识时会红。
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { THEMES } from '../themes.mjs'
import { ZR_CSS_FIXTURES, zrCaptureInjectedCss } from './verify-css-text.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const clientPath = join(root, 'client.js')

// ---- 对比度工具（与 verify:contrast 同一套 WCAG 相对亮度） ----
const toRgb = (c) => {
  const m = String(c || '').trim().match(/^#([0-9a-f]{6})$/i)
  if (!m) return null
  return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16))
}
const lum = (rgb) => {
  const f = rgb.map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]
}
const ratio = (a, b) => {
  const l1 = lum(a), l2 = lum(b)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}
// 插件 applySurfaceFills 的真实算式：侧栏底 = 4% label-primary + 96% bg-base
const mix = (t, b, wt) => t.map((v, i) => v * wt + b[i] * (1 - wt))

// ---- 1) 默认配置下规则真的注入（这是 issue #4 的核心：漏网点） ----
// base fixture = sidebarGlass 0 + 主题自带底纹 → 走的正是「默认」那条路。
// 修复前这里抓到的是玻璃分支的 surfRule，选中态靠底色；现在必须抓到竖条。
const cases = []
const selBarText = 'box-shadow:inset 3px 0 0 0 var(--dsw-alias-brand-primary,currentColor)'
const TINT_ALPHA = 0.28   // 与 src/20-tokens.js 的 color-mix 强度对齐（28%）
{
  const css = zrCaptureInjectedCss(clientPath, ZR_CSS_FIXTURES.base)
  assert.ok(css.length > 1000, '前提：抓到了注入 CSS（' + css.length + ' 字节）')
  const sel = 'html [class*="sessionRow"]:is([class*="selected"],[aria-selected="true"])'
  cases.push(['默认 fixture 里出现选中行选择器', css.includes(sel), true])
  cases.push(['竖条用 inset 阴影（不占伪元素）',
    css.includes('box-shadow:inset 3px 0 0 0 var(--dsw-alias-brand-primary,currentColor)'), true])
  cases.push(['竖条宽度是 3px', /inset 3px 0 0 0/.test(css), true])
  cases.push(['第二信号：标题 600 字重', css.includes(sel + ' [class*="title"]{font-weight:600;}'), true])
  // 第三信号（2026-12-13 真机反馈「底色不明显」后补）：品牌底染，走内阴影而不是 background-color
  cases.push(['底染用内阴影（不动 background，玻璃模式也生效）',
    /inset 0 0 0 100px color-mix\(in srgb,var\(--dsw-alias-brand-primary\) 28%,transparent\)/.test(css), true])
  cases.push(['底染强度就是标定的 28%',
    (css.match(/color-mix\(in srgb,var\(--dsw-alias-brand-primary\) (\d+)%,transparent\)/g) || [])
      .every((m) => m.includes(' 28%,')), true])
  cases.push(['有老引擎的降级声明（无 color-mix 时用中性灰染）',
    /inset 0 0 0 100px rgba\(127,127,127,\.18\)/.test(css), true])
  cases.push(['同一规则里先降级后增强（后写的生效）',
    (function () {
      const block = css.slice(css.indexOf(sel + '{'), css.indexOf('}', css.indexOf(sel + '{')))
      const i1 = block.indexOf('rgba(127,127,127,.18)')
      const i2 = block.indexOf('color-mix(')
      return i1 > 0 && i2 > i1
    })(), true])
  cases.push(['竖条仍然排在底染之前（先画的在上，不被底染糊掉）',
    (function () {
      const block = css.slice(css.indexOf(sel + '{'), css.indexOf('}', css.indexOf(sel + '{')))
      return block.indexOf(selBarText) < block.indexOf('inset 0 0 0 100px')
    })(), true])
  // 负向：不许把信号做成「给会话行加 ::before / ::after」——宿主拖拽插入标记占着这两个伪元素
  cases.push(['没有对 sessionRow 用 ::before', /sessionRow[^,{]*::before/.test(css), false])
  cases.push(['没有对 sessionRow 用 ::after', /sessionRow[^,{]*::after/.test(css), false])
  // 负向：选中态不许自己再调一次底色（那样又会「靠底色」，且与玻璃的 surfRule 打架）。
  // 按规则切分再判，不用跨规则的 `.*?` 正则——那种写法会把后面任意一条 background-color
  // 规则误匹配进来（第一版就栽在这里，红的是判据不是代码）。
  {
    const rules = css.split('}').map((s) => s.trim()).filter(Boolean)
    const selRules = rules.filter((r) => {
      const brace = r.indexOf('{')
      if (brace < 0) return false
      const s = r.slice(0, brace)
      return s.includes('sessionRow') && (s.includes('selected') || s.includes('aria-selected="true"'))
    })
    cases.push(['找到了选中行相关规则（否则下面的负向是空转）', selRules.length > 0, true])
    cases.push(['选中行规则里没有 background-color',
      selRules.some((r) => /background-color/.test(r.slice(r.indexOf('{')))), false])
  }
  // 负向自证：把竖条规则从抓到的文本里删掉，正向判据必须能识别出来 —— 否则
  // 「contains(...) === true」可能只是文本里恰好有别的同形串。本仓规矩：
  // 不做负向验证的门等于没有门。
  {
    // 整块切除（选择器 + 花括号内容），不是只删选择器前缀——那样规则体还在，
    // 正向判据照样命中，自证会变成假的（第一版就是这么错的）。
    const at = css.indexOf(sel + '{')
    const close = css.indexOf('}', at)
    const stripped = at >= 0 && close > at ? css.slice(0, at) + css.slice(close + 1) : css
    cases.push(['负向自证：前提是找到了那条规则块', at >= 0 && close > at, true])
    cases.push(['负向自证：删掉整块后，竖条判据不再命中',
      stripped.includes('box-shadow:inset 3px 0 0 0 var(--dsw-alias-brand-primary'), false])
    cases.push(['负向自证：删掉整块后，底染判据也不再命中',
      /inset 0 0 0 100px color-mix/.test(stripped), false])
    cases.push(['负向自证：删掉后文本确实变短了', stripped.length < css.length, true])
  }
}
{
  // 有底图的 fixture 也要有（玻璃模式不能把竖条弄丢：那只在元素本体铺 background-image）
  for (const name of ['purecolor-ownbg', 'full-photo', 'glass-photo', 'glass-texture']) {
    const css = zrCaptureInjectedCss(clientPath, ZR_CSS_FIXTURES[name])
    cases.push([name + ' fixture 里也有竖条',
      css.includes('box-shadow:inset 3px 0 0 0 var(--dsw-alias-brand-primary'), true])
  }
}

// ---- 2) 竖条自己够得着 3:1（24 组现算） ----
{
  const rows = []
  for (const [name, theme] of Object.entries(THEMES)) {
    for (const scheme of ['light', 'dark']) {
      const tk = theme[scheme]
      if (!tk) continue
      const base = toRgb(tk['--dsw-alias-bg-base'])
      const label = toRgb(tk['--dsw-alias-label-primary'])
      const brand = toRgb(tk['--dsw-alias-brand-primary'])
      if (!base || !label || !brand) continue
      const side = mix(label, base, 0.04)   // applySurfaceFills 的真实算式
      rows.push({ key: name + '/' + scheme, brand: ratio(brand, side) })
    }
  }
  assert.ok(rows.length >= 24, '前提：至少要覆盖 24 组（实得 ' + rows.length + '）')
  const min = Math.min(...rows.map((r) => r.brand))
  const low = rows.reduce((a, b) => (a.brand <= b.brand ? a : b))
  cases.push(['24 组里竖条对侧栏底全部 ≥ 3:1', rows.every((r) => r.brand >= 3), true])
  // 第二档是余量，不是门槛：当前最低 3.78（zhuoer/dark），标定 3.7 是为了「别刚好卡在线上」。
  // 哪天真掉到 3.0–3.7 之间，上面那条仍然绿、这条先红，逼着先复核再放行。
  cases.push(['最低（' + low.key + '）仍 ≥ 3.7:1 余量', min >= 3.7, true])
  console.log('INFO  竖条品牌色对侧栏底：最低 ' + min.toFixed(2) + ':1（' + low.key + '），'
    + '达标 ' + rows.filter((r) => r.brand >= 3).length + '/' + rows.length)
}

// ---- 2b) 底染强度的两条约束（真机「底色不明显」那轮标定的）----
// 底染是内阴影叠在宿主 hover 底色之上，所以合成底 = brand@28% over hover。
//   A. 选中行 vs 未选中行（侧栏底）必须明显：≥ 1.30（宿主原本只有约 1.05）
//   B. 标题文字压在底染上仍要过 4.5（28% 是 24%–30% 里满足 B 的最大值）
{
  const rows = []
  for (const [name, theme] of Object.entries(THEMES)) {
    for (const scheme of ['light', 'dark']) {
      const tk = theme[scheme]
      if (!tk) continue
      const base = toRgb(tk['--dsw-alias-bg-base'])
      const label = toRgb(tk['--dsw-alias-label-primary'])
      const hover = toRgb(tk['--dsw-alias-interactive-bg-hover'])
      const brand = toRgb(tk['--dsw-alias-brand-primary'])
      if (!base || !label || !hover || !brand) continue
      const side = mix(label, base, 0.04)
      const selBg = mix(brand, hover, TINT_ALPHA)
      rows.push({ key: name + '/' + scheme,
        sel: ratio(selBg, side), text: ratio(label, selBg) })
    }
  }
  const selMin = Math.min(...rows.map((r) => r.sel))
  const textMin = Math.min(...rows.map((r) => r.text))
  const selMed = rows.map((r) => r.sel).sort((a, b) => a - b)[Math.floor(rows.length / 2)]
  cases.push(['底染让选中行对未选中行 ≥ 1.30:1（24 组最低 ' + selMin.toFixed(2) + '）', selMin >= 1.3, true])
  cases.push(['底染后标题文字仍 ≥ 4.5:1（24 组最低 ' + textMin.toFixed(2) + '）', textMin >= 4.5, true])
  console.log('INFO  底染 ' + Math.round(TINT_ALPHA * 100) + '%：选中/未选中 最低 ' + selMin.toFixed(2)
    + '、中位 ' + selMed.toFixed(2) + '；标题压在底染上 最低 ' + textMin.toFixed(2))
}

// ---- 3) 契约登记：竖条依赖的片段必须在 host-contract.json 里 ----
// 未登记时 verify:host 会红，但那条门只看「片段在不在代码里」，不看「这条片段是不是
// 正在承担可辨识性」。这里把三件套点名，删掉任意一条都会在这里先红一次。
{
  const contract = JSON.parse(readFileSync(join(root, 'contracts/host-contract.json'), 'utf8'))
  const frags = (contract.host.classFragments || []).map((e) => e.fragment)
  for (const f of ['sessionRow', 'selected', 'title']) {
    cases.push(['契约登记了片段 ' + f, frags.includes(f), true])
  }
  // 契约里的语义不能留 TODO 占位（--update 生成的条目就是这个形态）
  for (const f of ['sessionRow', 'selected', 'title']) {
    const e = (contract.host.classFragments || []).find((x) => x.fragment === f) || {}
    cases.push(['片段 ' + f + ' 的 usedFor 已写清语义', /TODO/.test(String(e.usedFor || '')) || !String(e.usedFor || '').trim(), false])
  }
  // aria-selected 不是 data-*，按契约口径不该塞进 attributes 清单（它在选择器里当并行锚点用）
  const attrs = (contract.host.attributes || []).map((e) => e.attribute)
  cases.push(['attributes 未误登记 aria-selected', attrs.includes('aria-selected'), false])
}

let pass = 0
for (const [name, got, want] of cases) {
  assert.equal(got, want, name)
  pass++
}
console.log('OK    选中会话可辨识信号：共 ' + pass + ' 例通过（默认/有底图两类 fixture 的注入覆盖、负向自证、24 组对比度、契约登记）')
