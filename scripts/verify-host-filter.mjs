#!/usr/bin/env node
/**
 * 宿主本体不许带 filter / backdrop-filter（2026-11-30，审计 docs/audit-2026-11-30.md · P2-6）。
 *
 * 为什么需要这道门：`filter` / `backdrop-filter` / `transform` / `will-change` 挂在元素**本体**上，
 * 会让它成为 `position: fixed` 后代的包含块（侧栏开关、未 portal 的浮层、Electron 标题栏按钮会错位），
 * 还会让它变成 CSS Backdrop Root（超出边界的浮层被裁掉）。挂在 `::before` / `::after` 上则没有这两个坑，
 * 因为伪元素没有后代 —— 这正是 `dsh-ui-appearance` 与 `tianlight` 都用 `::before` 做真磨砂的原因。
 *
 * 本仓 README 曾把这条读成「一律不能挂 blur」，整条否决了真磨砂；改成「只判本体」之后，
 * 这条口径必须由机器守，否则下次又会有人照旧误读。
 *
 * 判据：注入 CSS 里每条含 filter / backdrop-filter 的规则，其选择器若不以 ::before / ::after 结尾 → 红。
 * 含负向自证：喂一段把 filter 挂在本体上的 CSS，本门必须识别出来（否则门是空转的）。
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { zrCaptureInjectedCss, ZR_CSS_FIXTURES } from './verify-css-text.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const clientPath = join(root, 'client.js')

/**
 * 找出「把 filter / backdrop-filter 挂在元素本体上」的规则。
 * 用「就近往前找 { 与上一个 }」的方式取选择器，这样 @media 包起来也能取对。
 * @param {string} css 注入的 CSS 文本
 * @returns {{sel: string}[]}
 */
export function zrFilterBodyRules(css) {
  const out = []
  const seen = new Set()
  const re = /(?:^|[;{])\s*(?:-webkit-)?(?:backdrop-filter|filter)\s*:/g
  let m
  while ((m = re.exec(css)) !== null) {
    const open = css.lastIndexOf('{', m.index)
    if (open < 0) continue
    const start = Math.max(css.lastIndexOf('}', open), css.lastIndexOf('{', open - 1))
    const sel = css.slice(start + 1, open).trim().replace(/\s+/g, ' ')
    if (!sel) continue
    if (/::(before|after)$/i.test(sel)) continue
    // 2026-12-26 实验分支 exp/glass-composer：dsh-market 的 THEMING.md 明示的壁纸主题做法——
    // 主题在吸顶行 `[data-dshm-stuck="true"]`（挂 `[data-dsh-market-root]` 之下）上挂 backdrop-filter。
    // 这是唯一放行的「元素本体」形态（市场自己的稳定钩子与文档约定）；不带动根前缀的同类选择器仍判红。
    if (/\[data-dsh-market-root\][^{}]*\[data-dshm-stuck="true"\]/i.test(sel)) continue
    if (seen.has(sel)) continue
    seen.add(sel)
    out.push({ sel })
  }
  return out
}

let bad = 0
const fail = (msg) => { bad++; console.error('FAIL  ' + msg) }
const pass = (msg) => console.log('OK    ' + msg)

// ---- 1) 负向自证：门自己能看见「挂在本体上」的写法 ----
const cases = [
  ['html{filter:blur(1px)}', 1, '本体 filter'],
  ['html,body{--x:1;-webkit-backdrop-filter:blur(2px)}', 1, '本体 -webkit-backdrop-filter'],
  ['@media (min-width:1px){[class*="_card"]{backdrop-filter:blur(3px)}}', 1, '@media 里的本体 backdrop-filter'],
  ['html::before{backdrop-filter:blur(3px)}', 0, '伪元素不算本体'],
  ['html::after{filter:blur(3px)}', 0, '伪元素 filter'],
  ['html{background:linear-gradient(red,blue)}', 0, '无关声明不误报'],
  ['[data-dsh-market-root] [data-dshm-stuck="true"]{backdrop-filter:blur(3px)}', 0, 'dsh-market 吸顶行（文档约定的例外）'],
  ['[data-dshm-stuck="true"]{backdrop-filter:blur(3px)}', 1, '不带市场根的吸顶选择器不算例外'],
]
for (const [css, want, label] of cases) {
  const got = zrFilterBodyRules(css).length
  if (got === want) pass('自证 · ' + label + ' → 命中 ' + got + ' 条')
  else fail('自证 · ' + label + ' → 期望 ' + want + ' 条，实际 ' + got + ' 条')
}

// ---- 2) 真跑：每个 fixture 的注入 CSS 都必须零本体 filter ----
let checked = 0
for (const [name, pref] of Object.entries(ZR_CSS_FIXTURES)) {
  let css = ''
  try { css = zrCaptureInjectedCss(clientPath, pref) } catch (e) {
    fail(name + ' 捕获注入 CSS 失败：' + ((e && e.message) || e))
    continue
  }
  const hits = zrFilterBodyRules(css)
  checked++
  if (hits.length) {
    for (const h of hits) fail(name + ' 的选择器把 filter 挂在本体上了：' + h.sel.slice(0, 120))
  } else {
    pass(name + '：' + css.length + ' 字符，本体 filter 0 处')
  }
}

if (!checked) fail('一个 fixture 都没跑成')

if (bad) {
  console.error('FAIL  宿主本体 filter 门：' + bad + ' 项不合格')
  process.exitCode = 1
} else {
  console.log('OK    宿主本体 filter 门：' + checked + ' 个 fixture × 注入 CSS，本体 filter / backdrop-filter 均为 0')
}
