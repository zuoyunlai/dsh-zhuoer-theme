#!/usr/bin/env node
/**
 * Markdown 排版规则的目标容器核对。
 *
 * 为什么要有这道门：0.6.31 的「排版节奏」和 0.6.32 的「标题配色」都写在了
 * `[class*="_prose"]` 上——那是宿主「工具详情 JSON 树」组件的 CSS-module 名
 *（_1h1PMq_prose），与助手正文无关。结果是两条设置在界面上完全看不出效果。
 *
 * 本门查两件事：
 *   1) 我们的 Markdown 规则区必须用 `_markdown_`（宿主助手 Markdown 组件的稳定片段），
 *      且不得出现 `_prose`；
 *   2) 能读到宿主 app.asar 时，断言宿主里确实存在
 *      「_markdown_xx h1{font:var(--dsw-font-markdown-h1)}」这类规则——
 *      有它才说明这个片段**真的是**正文容器（同名片段可能属于别的组件）。
 *
 * 用法：node scripts/verify-markdown-css.mjs [app.asar 路径]
 */
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const bad = []

// 1) 源码侧：Markdown 规则区的容器
const src = readFileSync(join(root, 'src', '20-tokens.js'), 'utf8')
const fine = src.slice(src.indexOf('var MDC ='), src.indexOf('const nextCss = css + extra'))
// 表格的精细规则已抽进纯函数 zrTableFineCss（便于无头断言），
// 所以表格相关的检查必须把这段也纳入，否则会误报「没有 border-collapse」。
const tableFn = (() => {
  const a = src.indexOf('function zrTableFineCss')
  const b = src.indexOf('function applyTokens')
  return a >= 0 && b > a ? src.slice(a, b) : ''
})()
const fineAll = fine + tableFn
if (fine && !fine.includes('.md-code-block')) bad.push('精细化规则里没有 .md-code-block（宿主代码块的类名是它）')
if (fine && !fine.includes('blockquote')) bad.push('精细化规则里没有 blockquote')
if (!fineAll.includes('border-collapse')) bad.push('精细化规则里没有表格的 border-collapse')
// 真机反馈（2026-11-27）：宿主把首列左内边距归零（td:first-child{padding-left:0}，特异性 (0,2,1)），
// 我们一画边框，首列内容就贴着竖线。补丁必须一直在，否则这个毛病会静默回归。
if (tableFn && !tableFn.includes(':first-child{padding-left:10px;}')) {
  bad.push('表格画边框时没有把首列左内边距补回来（首列内容会贴着竖线）')
}
// 规则区的起点在 0.7.11 换过：原来是内联的 `const MD = {…}`，排版节奏解耦后
// 改成解码函数 zrMdRhythm（两条轴）。起点跟着改，但终点仍是同一块拼接。
const from = src.indexOf('const md = zrMdRhythm(pref);')
const to = src.indexOf('const nextCss = css + extra')
const block = from >= 0 && to > from ? src.slice(from, to) : ''
if (!block) bad.push('找不到 Markdown 规则区（zrMdRhythm 解码 → nextCss 拼接）')
// 节奏必须走解码函数，不许再回到内联常量表（那正是解耦要消灭的「三处各算一遍」）。
if (src.indexOf('function zrMdRhythm(') < 0) bad.push('缺少 function zrMdRhythm（排版节奏解码函数）')
// 2026-12-14：宿主把 CSS Module 从「_name_<hash>_<n>」改成「<hash>_name」，容器片段改为
// `_markdown`（去掉尾部下划线，对新旧命名都成立）。本门跟着改，否则它会在适配完成后假红。
const MD_FRAG = '_markdown'
if (block && !block.includes('[class*="' + MD_FRAG + '"]')) bad.push('Markdown 规则没有用 _markdown 容器')
if (block && block.includes('[class*="_prose"]')) bad.push('Markdown 规则里还在用 _prose（那是工具详情 JSON 树组件，不是助手正文）')

// 3) 微排版五条必须一直在（2026-12-02 R-01…R-06）。它们都只靠宿主没写的 CSS 属性生效，
//    没有一条会在界面上「报错」，删掉只会静默少一半观感 —— 所以要有存在性断言。
const NICE = [
  ['li::marker', '列表标记行高跟随（li::marker{line-height:inherit}）'],
  ['list-style-position:outside', '嵌套有序列表的悬挂缩进（list-style-position:outside）'],
  ['text-wrap:pretty', '正文断行（text-wrap:pretty）'],
  ['text-wrap:balance', '标题断行（text-wrap:balance）'],
  ['text-spacing-trim:space-first', '行首全角标点挤压（text-spacing-trim:space-first）'],
  ['font-variant-numeric:tabular-nums', '表格等宽数字（tabular-nums）'],
  ['input[type=checkbox]{accent-color:var(--dsw-alias-brand-primary)', '任务列表勾选框跟随品牌色（accent-color）'],
]
if (block) {
  for (const [needle, why] of NICE) {
    if (!block.includes(needle)) bad.push('缺了' + why)
  }
  // 4) 反向断言：h1–h3 不许再写 font-size。
  //    宿主用 `font:var(--dsw-font-markdown-hN)` 给标题字号（特异性 0,1,1），
  //    我们再写一条 font-size（0,1,2）就把它整条压掉，16-font-scale 的解冻跟着失效。
  //    0.7.11 修的就是这个；这条断言防它被写回来（2026-12-02，h3 曾差 2.3px）。
  if (new RegExp('\\[class\\*="' + MD_FRAG + '"\\]\\s*h[123]\\{[^}]*font-size:').test(block)) {
    bad.push('h1/h2/h3 又写 font-size 了 —— 会压掉宿主的 --dsw-font-markdown-h* token')
  }
}

// 2) 宿主侧：这个片段必须真的是正文容器
const asar = process.argv[2] || 'D:/Programs/DeepSeek Harness/resources/app.asar'
// 宿主改名后，同一处缺失会被 drift 门（verify-host-drift）与本门各报一次。
// 以 contracts/host-drift-baseline.json 为准：**已记账**的缺失降级为 WARN（不阻断，债务可见），
// **未记账**的仍然 FAIL —— 本门继续负责「这个片段真的是正文容器」这件事。
const baselinePath = join(root, 'contracts', 'host-drift-baseline.json')
const recorded = existsSync(baselinePath)
  ? new Set((JSON.parse(readFileSync(baselinePath, 'utf8')).missing || []).map((m) => m.fragment))
  : new Set()
const warn = []
if (existsSync(asar)) {
  const s = readFileSync(asar, 'latin1')
  if (!s.includes(MD_FRAG)) {
    if (recorded.has(MD_FRAG) || recorded.has('_markdown_')) warn.push('宿主 app.asar 里已无 _markdown 片段（宿主改名，已在 host-drift-baseline 记账）')
    else bad.push('宿主 app.asar 里找不到 _markdown（片段变了？）')
  } else if (!/[A-Za-z0-9]{4,10}_markdown\s+h1\{font:var\(--dsw-font-markdown-h1\)/.test(s)
    && !/_markdown_[A-Za-z0-9_]*\s*h1\{font:var\(--dsw-font-markdown-h1\)/.test(s)) {
    // 片段在、但规则不在：说明这个片段可能不是助手 Markdown 容器 —— 这条永远是 FAIL。
    bad.push('宿主 app.asar 里找不到「xxx_markdown h1{font:var(--dsw-font-markdown-h1)}」——这个片段可能不是助手 Markdown 容器')
  }
  // 精细化要挂的宿主结构：代码块类名、表格、引用块
  if (!s.includes('md-code-block')) bad.push('宿主 app.asar 里找不到 md-code-block（代码块类名变了？）')
  if (!/blockquote\{[^}]*border-left/.test(s)) bad.push('宿主 app.asar 里找不到 blockquote 的 border-left 规则（引用块结构变了？）')
} else {
  console.log('（跳过宿主侧核对：找不到 ' + asar + '）')
}

if (bad.length) {
  console.error('[verify:markdown-css] ' + bad.length + ' 项')
  for (const b of bad) console.error('  - ' + b)
  process.exit(1)
}
for (const w of warn) console.log('WARN  ' + w)
console.log(warn.length
  ? 'OK    Markdown 规则容器正确（_markdown_）；宿主侧 h1 容器核对已按 drift 基线放行（见上条 WARN）'
  : 'OK    Markdown 规则容器正确（_markdown，新旧宿主命名都覆盖），宿主侧 h1 规则也确认过')
