#!/usr/bin/env node
/**
 * 右侧快捷导航门（2026-12-15，0.7.28）。
 *
 * 0.7.28 把快捷导航从 `shell.overlay` 的 fixed 竖条浮层改成行内横向图标组：
 *   ① 槽位与落点：仍注册在 `conversation.session.header.utilities`（order -20）作为锚点，
 *      但内容用 react-dom createPortal 驻进宿主视图标签行（`.tabs`，含 `[data-conversation-tabs]`）
 *      末端的真实 seat，`margin-left:auto` 靠最右；拿不到标签行/portal 时退回 utilities 行内。
 *      不能再出现 `shell.overlay` + `dsh-rqn-rail` 的注册；
 *   ② 切片规则（纯函数 zrQuicknavSlice）：
 *      three 收起 → 前 3；three 展开 → 前 8；all → 全部；
 *      溢出菜单永远只装第 9 项及之后（总数 ≤ 8 时没有溢出按钮）；
 *   ③ 竖条专属的玻璃规则已从注入 CSS 撤掉（图标不再有自己的底），
 *      提示气泡改用宿主 tooltip 令牌；
 *   ④ 结构常量：横向 toolbar、无 fixed 竖条定位、有溢出菜单。
 *
 * 用法：node scripts/test-rqn.mjs
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ZR_CSS_FIXTURES, zrCaptureInjectedCss } from './verify-css-text.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'client.js'), 'utf8')

const grabFn = (name) => {
  const i = src.indexOf('function ' + name + '(')
  if (i < 0) throw new Error('找不到 function ' + name)
  const open = src.indexOf('{', i)
  let depth = 0
  for (let j = open; j < src.length; j++) {
    if (src[j] === '{') depth++
    else if (src[j] === '}') { depth--; if (depth === 0) return src.slice(i, j + 1) }
  }
  throw new Error('函数体不闭合：' + name)
}

const sliceApi = new Function([
  'const COLLAPSED_COUNT = 3; const EXPANDED_COUNT = 8;',
  grabFn('zrQuicknavSlice'),
  'return zrQuicknavSlice;',
].join('\n'))()

let bad = 0
const ok = (name, cond, detail) => {
  if (cond) console.log('ok    ' + name + (detail ? '（' + detail + '）' : ''))
  else { console.error('FAIL  ' + name + (detail ? '（' + detail + '）' : '')); bad++ }
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b)

// ── ① 槽位与顺序 ────────────────────────────────────────────────────────────
ok('① 注册在会话标题工具条 utilities 槽', /name:\s*'conversation\.session\.header\.utilities'/.test(src)
  && /mountSlot\('conversation\.session\.header\.utilities',\s*spec,\s*Rail/.test(src))
ok('① order -20（排在宿主工具图标最左）', /id:\s*'dsh-rqn-rail',\s*order:\s*-20/.test(src))
ok('① 不再注册到 shell.overlay', !/name:\s*'shell\.overlay',\s*id:\s*'dsh-rqn-rail'/.test(src))
ok('① 旧的几何定位代码已移除（findToggleEl / RAIL_W）',
    !src.includes('function findToggleEl(') && !src.includes('const RAIL_W ='))
ok('① 旧的提示气泡派生已移除（zrTipBaseRgb）', !src.includes('function zrTipBaseRgb('))
ok('① portal 到视图标签行末端（data-conversation-tabs → .tabs seat，margin-left:auto）',
  src.includes("document.querySelector('[data-conversation-tabs]')")
  && src.includes("host.className = 'dsh-rqn-tabs-seat'")
  && src.includes('margin-left:auto')
  && src.includes('margin-right:-16px')
  && /createPortal\(tree, portalHost\)/.test(src))
ok('① react-dom 取不到/无标签行时退回 utilities 行内（createPortal 为 null 守卫）',
  /const createPortal = ReactDOMLib && typeof ReactDOMLib\.createPortal === 'function'/.test(src)
  && /if \(portalHost && createPortal\)/.test(src)
  && /return tree\b/.test(src))

// ── ② 切片规则 ──────────────────────────────────────────────────────────────
const cases = [
  ['three', false, 0, 0, 0, 0],
  ['three', false, 1, 1, 1, 0],
  ['three', false, 3, 3, 3, 0],
  ['three', false, 5, 3, 5, 0],
  ['three', false, 8, 3, 8, 0],
  ['three', false, 9, 3, 8, 1],
  ['three', false, 12, 3, 8, 4],
  ['three', true, 5, 5, 5, 0],
  ['three', true, 8, 8, 8, 0],
  ['three', true, 9, 8, 8, 1],
  ['three', true, 12, 8, 8, 4],
  ['all', false, 12, 12, 12, 0],
  ['all', false, 3, 3, 3, 0],
  ['off', false, 7, 3, 7, 0],
  ['three', false, -2, 0, 0, 0],
  ['three', true, NaN, 0, 0, 0],
]
for (const [mode, expanded, total, vis, start, ov] of cases) {
  const got = sliceApi(mode, expanded, total)
  ok('② slice(' + mode + ',' + expanded + ',' + String(total) + ')',
    eq(got, { visible: vis, overflowStart: start, overflow: ov }),
    JSON.stringify(got))
}
ok('② 收起态与展开态的可见数不同（3 → 8）', sliceApi('three', false, 12).visible === 3 && sliceApi('three', true, 12).visible === 8)
ok('② 收起态点 … 的列表与展开态一致（都从第 9 项起）',
  sliceApi('three', false, 12).overflowStart === sliceApi('three', true, 12).overflowStart
  && sliceApi('three', true, 12).overflowStart === 8)

// ── ③ 竖条玻璃规则已撤掉 ─────────────────────────────────────────────────────
const pref = Object.assign({}, ZR_CSS_FIXTURES['glass-texture'], { sidebarGlass: 62 })
const css = zrCaptureInjectedCss(join(root, 'client.js'), pref)
ok('③ 注入 CSS 不再给 rqn-rail 铺同档透明底/底图', !/\[class\*="rqn-rail"\]/.test(css))
ok('③ 注入 CSS 里侧栏玻璃规则仍在（只撤了导航的）', /sidebarCol/i.test(css))

// ── ④ 结构与交互静态断言 ─────────────────────────────────────────────────────
ok('④ 横向 toolbar', src.includes("'aria-orientation': 'horizontal'"))
ok('④ 根节点不再内联 position:fixed（只剩气泡/菜单这些短暂元素）', (() => {
  const fn = grabFn('Rail')
  const rootAt = fn.indexOf("className: 'dsh-rqn-rail'")
  if (rootAt < 0) return false
  const seg = fn.slice(rootAt, rootAt + 1600)
  return !/position:\s*'fixed'/.test(seg)
})())
ok('④ 提示气泡用宿主 tooltip 令牌', src.includes('--dsw-alias-tooltip-bg') && src.includes('--dsw-alias-tooltip-label'))
ok('④ 有溢出菜单（aria-haspopup=menu / role=menu / rail.more）',
  src.includes("'aria-haspopup': 'menu'") && src.includes("role: 'menu'") && src.includes("t('rail.more')"))
ok('④ 点击仍直达右侧栏标签（goTab → sidebarRight.openTab）',
  /svc\.openTab\(kind\)/.test(src) && /goTab\(entry\.kind\)/.test(src))
ok('④ 收起/展开是同一 flex 行的纯布局（inline-flex，无绝对定位菜单外的浮条）',
  /display:\s*'inline-flex'/.test(grabFn('Rail')) && /gap:\s*GAP/.test(grabFn('Rail')))

if (bad) { console.error('FAIL  ' + bad + ' 项断言未通过'); process.exitCode = 1 }
else console.log('OK    右侧快捷导航门：标签行行内 seat + 切片规则(3→8→溢出) + 竖条玻璃规则已撤 + 静态结构，全部通过')
