#!/usr/bin/env node
/**
 * 玻璃层结构门（2026-11-30，借 dsh-ui-appearance 的「伪元素承载」打法后立的门）。
 *
 * 为什么要有这道门：
 *   `backdrop-filter` 挂错地方不会报错，只会**静默坏掉**——挂到容器本体上，该元素
 *   立刻变成 `position: fixed` 后代的包含块（浮层错位）兼 CSS Backdrop Root
 *   （超出元素边界的溢出浮层被裁成 0px）。这类坏法在截图上不一定看得出，在文本哈希门
 *   里也只是一次「基线不一致」。所以单独判「blur 挂在哪」。
 *
 * 判什么（全部读真实 applyTokens 产出的 CSS 文本，零浏览器、零新依赖）：
 *   A1 每条含 backdrop-filter 的规则，选择器每一段都必须以 ::before 结尾；
 *   A2 该规则必须同时声明 position:absolute / inset:0 / pointer-events:none；
 *   A3 只有照片底图才允许有玻璃层（纹理是极淡线稿，糊了看不出、只白付光栅成本）；
 *   A4 玻璃层只许挂在侧栏族（sidebarCol / sidebarSurface），不许挂 _frame / _centerCol；
 *   A5 「底图关闭 → 毛玻璃同关」必须真的连上：存在一条命中侧栏 ::before 的 display:none 规则；
 *   A6 全表不许出现 `html[attr] html …` 这类**永不可能命中**的死选择器
 *      （2026-11-30 实测玻璃分支的 hiddenInEmpty 就生成过一条，B4 修的正是它）。
 *
 * 用法：
 *   node scripts/verify-glass-layer.mjs            判一次
 *   node scripts/verify-glass-layer.mjs --verbose  打印每个 fixture 的规则条数
 *   node scripts/verify-glass-layer.mjs --css <f>  只判给定 CSS 文件（负向验证用：喂一份被改坏的）
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { ZR_CSS_FIXTURES, zrCaptureInjectedCss } from './verify-css-text.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
const verbose = argv.includes('--verbose')
const cssIdx = argv.indexOf('--css')
const cssPath = cssIdx >= 0 ? argv[cssIdx + 1] : ''

// ---- 纯函数：把 CSS 文本切成 {sel, body}；遇到嵌套块（@media）递归进去，只留最内层规则 ----
export function zrSplitRules(css) {
  const out = []
  let i = 0
  while (i < css.length) {
    const open = css.indexOf('{', i)
    if (open < 0) break
    const sel = css.slice(i, open).trim()
    let depth = 1
    let j = open + 1
    while (j < css.length && depth > 0) {
      if (css[j] === '{') depth++
      else if (css[j] === '}') depth--
      j++
    }
    const body = css.slice(open + 1, j - 1)
    if (body.includes('{')) out.push(...zrSplitRules(body))
    else out.push({ sel, body })
    i = j
  }
  return out.filter((r) => r.sel && r.sel[0] !== '@')
}

// 按顶层逗号切选择器列表（括号 / 方括号里的逗号不算）。
export function zrSplitSelectorList(sel) {
  const out = []
  let depth = 0
  let cur = ''
  for (const ch of sel) {
    if (ch === '(' || ch === '[') depth++
    else if (ch === ')' || ch === ']') depth--
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = '' } else cur += ch
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

const SIDEBAR_SEL = /\[class\*=["']?sidebar(?:Col|Surface)/i
// 2026-12-14：右栏也是合法的玻璃层位置（与侧栏同款的半透 + 磨砂）。
// 之前 A4 只认「侧栏族」，右栏加磨砂就被判红；但右栏确实该有——
// 用户实拍「打开右侧栏，底色没有半透毛玻璃，倒是卡片像填了图片」，
// 原因就是右栏 pane 只有半透明底、没有 backdrop-filter，照片清晰透出。
// 所以允许集从「侧栏族」扩到「侧栏族 + [data-rightbar-col]」，_frame / _centerCol 仍然禁止。
const RIGHTBAR_SEL = /\[data-rightbar-col\]/i
// 实验分支 exp/glass-composer（2026-12-26）：允许输入框锚点 [data-composer-card] 挂 ::before 磨砂垫层。
// 只放行这一个稳定锚点；_frame / _centerCol / _mainPanel 仍然禁止。
const COMPOSER_SEL = /\[data-composer-card\]/i
// 实验分支 exp/glass-composer（2026-12-26 追加）：宿主插件页 / 设置页的顶栏 `.pageBar[data-natural]::before`
// 原本用 `var(--dsw-alias-bg-base)` 刷实色（玻璃模式下的主栏顶部黑带），放行它挂同款轻磨砂。
// 只放行 `[data-natural]` 这一形态；`_frame / _centerCol / _mainPanel` 仍然禁止。
const PAGEBAR_SEL = /\[class\*="_pageBar"\]\[data-natural\]/i
// 实验分支 exp/glass-composer（2026-12-26 追加 2）：dsh-market 的 THEMING.md 明示的壁纸主题用法——
// 吸顶行 `[data-dshm-stuck="true"]`（市场自己的稳定钩子）由主题挂 backdrop-filter。这是唯一放行的
// 「元素本体」形态（市场文档承诺的用法）；其它元素级 blur 仍按 A1 判红。选择器必须带 [data-dsh-market-root] 前缀。
const MARKET_STUCK_SEL = /\[data-dsh-market-root\][^{}]*\[data-dshm-stuck="true"\]/i
// 实验分支 exp/glass-composer（2026-12-26 追加 3）：论衡开工台卡片（conversation.input.dock 槽位里的
// lunheng-article-pipeline 插件）。宿主对它重刷了不透明 layer-1 令牌 → 主题在本子树重钉半透明 layer-1 +
// ::before 轻磨砂垫层（仍走伪元素，A1/A2 常规通过）。只用宿主 slot 契约 + 插件标识，不碰论衡的内联样式写法。
const LUNHENG_SEL = /\[data-slot="conversation\.input\.dock"\] \[data-plugin="lunheng-article-pipeline"\]/i
const GLASS_ALLOWED = new RegExp(SIDEBAR_SEL.source + '|' + RIGHTBAR_SEL.source + '|' + COMPOSER_SEL.source + '|' + PAGEBAR_SEL.source + '|' + MARKET_STUCK_SEL.source + '|' + LUNHENG_SEL.source, 'i')
const GLASS_FORBIDDEN = /\[class\*=["']?(?:_frame|_centerCol|_mainPanel)/i
// `html[attr] html …`：html 不可能是 html 的后代，这类选择器永不命中。
const DEAD_HTML = /^html(\[[^\]]*\])+\s+html\b/

/**
 * 审计一段注入 CSS。返回 { ok, findings:[{ code, sel, msg }], ruleCount, blurRuleCount }。
 * @param {string} css - applyTokens 注入的样式表文本
 * @param {{ imageBg?: boolean }} opts - 本次 fixture 的底图类型（照片 / 纹理）
 */
export function zrAuditGlassRules(css, opts) {
  const imageBg = !!(opts && opts.imageBg)
  const rules = zrSplitRules(css)
  const findings = []
  const add = (code, sel, msg) => findings.push({ code, sel, msg })
  const flat = (s) => s.replace(/\s+/g, '')

  const blurRules = rules.filter((r) => /backdrop-filter\s*:/i.test(r.body))
  for (const r of blurRules) {
    const parts = zrSplitSelectorList(r.sel)
    // 放行的 dsh-market 吸顶元素：market 自己的文档约定（不是给宿主容器挂 blur），跳过 A1/A2 的伪元素垫层要求。
    const marketStuck = parts.every((p) => MARKET_STUCK_SEL.test(p))
    const elementTargets = marketStuck ? [] : parts.filter((p) => !/::before$/.test(p))
    if (elementTargets.length) {
      add('A1', r.sel.slice(0, 140), 'backdrop-filter 出现在元素本体上：' + elementTargets[0].slice(0, 90))
    }
    const body = flat(r.body)
    if (!marketStuck) for (const need of ['position:absolute', 'inset:0', 'pointer-events:none']) {
      if (!body.includes(need)) add('A2', r.sel.slice(0, 140), '玻璃规则缺 `' + need + '`')
    }
    if (!GLASS_ALLOWED.test(r.sel)) add('A4', r.sel.slice(0, 140), '玻璃层挂到了侧栏族/右栏之外的选择器上')
    if (GLASS_FORBIDDEN.test(r.sel)) add('A4', r.sel.slice(0, 140), '玻璃层不许挂在 _frame / _centerCol / _mainPanel 上')
  }
  if (!imageBg && blurRules.length) {
    add('A3', blurRules[0].sel.slice(0, 140), '非照片底图下不该生成玻璃层（纹理糊了看不出，只白付光栅成本）')
  }
  if (imageBg && !blurRules.length) {
    add('A3', '(none)', '照片底图下没有生成任何玻璃层——滤镜被整段吞掉了')
  }

  // A5：底图关闭必须能关掉玻璃层
  if (imageBg) {
    const hideHits = rules.filter((r) => /display\s*:\s*none/i.test(r.body)
      && /data-zr-bg-(empty|session)/.test(r.sel)
      && GLASS_ALLOWED.test(r.sel)
      && /::before/.test(r.sel))
    if (!hideHits.length) add('A5', '(none)', '找不到「底图关闭 → 侧栏 ::before 关掉」的规则（毛玻璃会留在关掉底图的界面上）')
  }

  // A6：死选择器（永不命中）
  for (const r of rules) {
    for (const part of zrSplitSelectorList(r.sel)) {
      if (DEAD_HTML.test(part)) add('A6', part.slice(0, 150), '死选择器：`html[attr] html …` 永远不可能命中')
    }
  }
  return { ok: findings.length === 0, findings, ruleCount: rules.length, blurRuleCount: blurRules.length }
}

/** 门的退出码判定（main 与负向验证共用同一条路径，避免「测试绿、门没红」）。 */
export function zrGlassExitCode(css, opts) {
  return zrAuditGlassRules(css, opts).ok ? 0 : 1
}

/** 两道 fixture：照片（允许有玻璃层）与纹理（必须没有）。 */
export function zrGlassFixtures() {
  return [
    // 与 verify-css-text 共用同一个「玻璃 + 照片」fixture：结构门判形状，文本门判逐字节。
    { name: 'photo+glass', pref: ZR_CSS_FIXTURES['glass-photo'], imageBg: true },
    { name: 'texture+glass', pref: Object.assign({}, ZR_CSS_FIXTURES.base, { sidebarGlass: 62 }), imageBg: false },
    // ★ 2026-11-30：对话生成主题的真机形态（bgIsImage=true 且 bgKind='texture'）。
    //   上面那条 texture fixture 的 bgIsImage 是 false，磨砂本来就不开 ——
    //   它对「只该对照片开」这条判据**没有覆盖力**，真机上被糊掉的正是这条路径。
    { name: 'chat-texture+glass', pref: ZR_CSS_FIXTURES['glass-chat-texture'], imageBg: false },
  ]
}

function main() {
  // --css：只判一份给定文本（负向验证入口——喂被改坏的 CSS 时门必须红）
  if (cssPath) {
    const css = readFileSync(cssPath, 'utf8')
    const r = zrAuditGlassRules(css, { imageBg: true })
    if (r.ok) {
      console.log('OK    [' + cssPath + '] 玻璃层结构合规（' + r.ruleCount + ' 条规则，玻璃 ' + r.blurRuleCount + ' 条）')
      return
    }
    for (const f of r.findings) console.error('FAIL  [' + cssPath + '] ' + f.code + ' ' + f.msg + '\n        ' + f.sel)
    console.error('FAIL  ' + cssPath + ' 的玻璃层结构不合规')
    // 用 exitCode 而不是 process.exit(1)：管道里的 stderr 是异步写，硬退会把它截断，
    // 负向验证就只剩「退出码非 0」、看不到判词（A1/A2…）。
    process.exitCode = 1
    return
  }
  const clientPath = join(root, 'client.js')
  let failed = 0
  for (const c of zrGlassFixtures()) {
    let css
    try {
      css = zrCaptureInjectedCss(clientPath, c.pref)
    } catch (e) {
      console.error('FAIL  [' + c.name + '] 跑不出注入 CSS：' + (e && e.message))
      failed++
      continue
    }
    const r = zrAuditGlassRules(css, { imageBg: c.imageBg })
    if (verbose) console.log('      [' + c.name + '] ' + r.ruleCount + ' 条规则，玻璃 ' + r.blurRuleCount + ' 条')
    if (r.ok) {
      console.log('OK    [' + c.name + '] 玻璃层结构合规（' + r.ruleCount + ' 条规则，玻璃 ' + r.blurRuleCount + ' 条）')
      continue
    }
    failed++
    for (const f of r.findings) console.error('FAIL  [' + c.name + '] ' + f.code + ' ' + f.msg + '\n        ' + f.sel)
  }
  if (failed) {
    console.error('FAIL  ' + failed + ' 个 fixture 的玻璃层结构不合规')
    process.exitCode = 1
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main()
