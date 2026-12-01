#!/usr/bin/env node
/**
 * `!important` 分布诊断（2026-12-01，来源 docs/audit-2026-11-30-closeout.md · 第四节第 2 条）。
 *
 * 为什么要有这道**只读**诊断：`verify:important` 是棘轮门 —— 它只**数**总数、判「不许超过基线」，
 * 压错了没有任何门会红（门不判对错，只判数量）。要压降就得先知道钱花在哪。
 *
 * **分析对象是「注入后的 CSS」而不是源文件**：源文件里 CSS 是字符串拼接的（`'a{...}' + 'b{...}'`），
 * 从源码切不出「哪几条 !important 属于同一条规则」；而注入后的 CSS 是真正的样式表，
 * 能按规则切开 —— 那才是眼睛看到的东西，也才是「合并声明」能不能省下的地方。
 *
 * 输出的三类线索：
 *   1) **单规则内的多条** —— 同一 `{...}` 里有多条 !important。这类通常能**合并成一条**
 *      （同一规则里写多条声明，各带各的 !important 是冗余的）。
 *   2) **同一声明文本的重复** —— 例如 `background-color:transparent !important` 出现 7 次，
 *      说明同一条「把底色清掉」的意图被分散写在了 7 个规则里；能收拢到一个规则就省。
 *   3) **按选择器归并** —— 同一族选择器（如 `_card` / `_bubble`）各写一遍，容易合并成一条逗号列表。
 *
 * 用法：
 *   node scripts/verify-important-map.mjs              # 人读
 *   node scripts/verify-important-map.mjs --json       # 机器可读
 *   node scripts/verify-important-map.mjs --fixture glass-texture   # 换 fixture
 *
 * 它是**诊断**不是**判定**：不改任何东西，退出码恒为 0（除非自己坏了）。
 * 所以它**不进 `verify:all`** —— 一道不改东西的脚本挂进 CI 只会拖慢链。
 * 想看分布随时手动跑它。
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { zrCaptureInjectedCss, ZR_CSS_FIXTURES } from './verify-css-text.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
const asJson = argv.includes('--json')
const fxAt = argv.indexOf('--fixture')
const fixtureName = fxAt >= 0 ? argv[fxAt + 1] : 'glass-photo'
const fixture = ZR_CSS_FIXTURES[fixtureName]
if (!fixture) {
  console.error('没有这个 fixture：' + fixtureName + '（可用：' + Object.keys(ZR_CSS_FIXTURES).join(', ') + '）')
  process.exit(2)
}

const css = zrCaptureInjectedCss(join(root, 'client.js'), fixture)

// ---- 把注入后的 CSS 切成规则 ----
// 规则 = 选择器 + { 声明 }；@media / @supports 里再嵌套一层。
const rules = []
function scanRules(text, prefix) {
  let i = 0
  while (i < text.length) {
    const open = text.indexOf('{', i)
    if (open < 0) break
    let sel = text.slice(i, open).trim()
    // 找到匹配的右花括号
    let depth = 1
    let j = open + 1
    while (j < text.length && depth > 0) {
      if (text[j] === '{') depth++
      else if (text[j] === '}') depth--
      j++
    }
    const body = text.slice(open + 1, j - 1)
    if (/^@(media|supports)/i.test(sel)) {
      scanRules(body, sel + ' ')
    } else {
      rules.push({ sel: (prefix + sel).trim(), body })
    }
    i = j
  }
}
scanRules(css, '')

// ---- 逐规则数 !important ----
const declCount = (body) => (body.match(/!important/g) || []).length
const perRule = rules
  .map((r) => ({ sel: r.sel, n: declCount(r.body), body: r.body }))
  .filter((r) => r.n > 0)
  .sort((a, b) => b.n - a.n || a.sel.localeCompare(b.sel))

// ---- 同一声明文本的重复 ----
const declText = (body) => {
  const out = []
  for (const d of body.split(';')) {
    if (/!important/.test(d)) out.push(d.replace(/!important/g, '').trim())
  }
  return out
}
const declMap = new Map()
for (const r of rules) {
  for (const d of declText(r.body)) {
    const k = d.replace(/\s+/g, ' ')
    const e = declMap.get(k) || { text: k, n: 0, rules: [] }
    e.n++
    e.rules.push(r.sel.slice(0, 70))
    declMap.set(k, e)
  }
}
const repeatedDecls = [...declMap.values()].filter((d) => d.n >= 2).sort((a, b) => b.n - a.n)

// ---- 选择器「族」归并：取选择器的类名片段做 key ----
const familyKey = (sel) => {
  const m = sel.match(/\[class\*="([^"]+)"\]/)
  return m ? m[1] : null
}
const famMap = new Map()
for (const r of perRule) {
  for (const sel of r.sel.split(',')) {
    const k = familyKey(sel.trim())
    if (!k) continue
    const e = famMap.get(k) || { family: k, rules: 0, imp: 0, sels: [] }
    e.rules++
    e.imp += r.n
    e.sels.push(sel.trim().slice(0, 60))
    famMap.set(k, e)
  }
}
const families = [...famMap.values()].filter((f) => f.rules >= 2).sort((a, b) => b.imp - a.imp)

const total = perRule.reduce((s, r) => s + r.n, 0)

const report = {
  fixture: fixtureName,
  cssBytes: css.length,
  rulesTotal: rules.length,
  rulesWithImportant: perRule.length,
  importantTotal: total,
  topRules: perRule.slice(0, 15).map((r) => ({ n: r.n, sel: r.sel.slice(0, 110) })),
  repeatedDecls: repeatedDecls.slice(0, 15).map((d) => ({ n: d.n, text: d.text.slice(0, 80), rules: d.rules.length })),
  families: families.slice(0, 15).map((f) => ({ family: f.family, rules: f.rules, imp: f.imp })),
  mergeable: perRule.filter((r) => r.n >= 2).map((r) => ({ n: r.n, sel: r.sel.slice(0, 110) })),
}

if (asJson) {
  console.log(JSON.stringify(report, null, 1))
} else {
  console.log('`!important` 分布（注入后的 CSS，fixture=' + fixtureName + '）')
  console.log('  CSS 字节       ', report.cssBytes)
  console.log('  规则总数       ', report.rulesTotal)
  console.log('  含 !important  ', report.rulesWithImportant, '条规则，共', report.importantTotal, '处')
  console.log('\n① 同一规则里多条 !important（合并声明能省）：')
  if (!report.mergeable.length) console.log('  （无）')
  for (const m of report.mergeable) console.log('  ×' + m.n + '  ' + m.sel)
  console.log('\n② 同一声明文本重复出现（能收拢成一条规则）：')
  if (!report.repeatedDecls.length) console.log('  （无）')
  for (const d of report.repeatedDecls) console.log('  ×' + d.n + '  ' + d.text)
  console.log('\n③ 同族选择器各自写了一遍（能用逗号列表合并）：')
  if (!report.families.length) console.log('  （无）')
  for (const f of report.families) console.log('  ' + f.family.padEnd(22) + '规则 ' + f.rules + ' 条，!important ' + f.imp + ' 处')
  console.log('\n（只读诊断：不改任何东西。真正压降时按上面的清单逐批来，每批都要真机看）')
}
