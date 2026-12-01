#!/usr/bin/env node
/**
 * 右侧快捷导航门（2026-12-01，0.7.10）。
 *
 * 用户报两条**同一个控件**的观感缺陷（DOM 是 argv 里那段 `dsh-rqn-rail`）：
 *   ① 「浅色模式下，悬停显示的信息框是黑底」
 *   ② 「快捷导航的底色透明度，侧栏设了透明它不跟」
 *
 * 两条根因都在玻璃这条链上，而且互相咬合：
 *   ① 提示气泡的底色是**从轨道自己的计算底色派生**的（往黑/往白偏 8%）。玻璃模式下主题
 *      把轨道的 `background-color` 压成 transparent（要透出底图），派生走到的就是
 *      `rgba(0,0,0,0)` → rgb(0,0,0) → **纯黑**。透明不是「很深的颜色」而是「没有颜色」。
 *   ② 轨道原来按「小控件档」算（α = 1 −(1−α侧栏)×0.40，下限 0.55 → 62% 时 α≈0.83），
 *      只剩 16.6% 图像，肉眼就是实色；侧栏本体是大档（0.631）。于是「它没跟侧栏一起变」。
 *
 * 这道门判三件事，都是**关系**不是魔法值：
 *   ① 轨道与侧栏**同档**：注入 CSS 里两者的 alpha 必须相等（这就是用户要的「跟」）；
 *   ② 负向自证：按旧的小控件档算出来的 alpha 必须与 CSS 里的不同（证明门抓得住原缺陷）；
 *   ③ 提示气泡的底色在「轨道透明」时必须回落到 tint 令牌，不能是纯黑（zrTipBaseRgb 单测，
 *      含 α 解析、hex 解析与不可解析时的兜底）。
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
const grabConst = (name) => {
  const i = src.indexOf('const ' + name + ' = ')
  if (i < 0) throw new Error('找不到 const ' + name)
  return src.slice(i, src.indexOf(';', i) + 1)
}

const api = new Function([
  grabConst('GLASS_FLOOR_TEXTURE'), grabFn('zrGlassBaseAlpha'), grabFn('zrTipBaseRgb'),
].join('\n') + '\nreturn { GLASS_FLOOR_TEXTURE, zrGlassBaseAlpha, zrTipBaseRgb };')()
const { GLASS_FLOOR_TEXTURE, zrGlassBaseAlpha, zrTipBaseRgb } = api

let bad = 0
const ok = (name, cond, detail) => {
  if (cond) console.log('ok    ' + name + (detail ? '（' + detail + '）' : ''))
  else { console.error('FAIL  ' + name + (detail ? '（' + detail + '）' : '')); bad++ }
}
const eq = (a, b) => a && b && a.r === b.r && a.g === b.g && a.b === b.b

// ── ① 轨道与侧栏同档 ─────────────────────────────────────────────────────────
const GLASS = 62          // 与 glass-texture fixture 一致
const VIS = 0.85          // fixture 的 bgOpacity
const SIDE_ALPHA = /\[class\*="sidebarCol" i\][^{]*\{[^}]*?background:rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\)/
const RAIL_ALPHA = /\[class\*="rqn-rail"\]\{--dsw-alias-bg-base:rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\)/

const pref = Object.assign({}, ZR_CSS_FIXTURES['glass-texture'], { sidebarGlass: GLASS })
const css = zrCaptureInjectedCss(join(root, 'client.js'), pref)
const mSide = SIDE_ALPHA.exec(css)
const mRail = RAIL_ALPHA.exec(css)
ok('① 注入 CSS 里找得到侧栏与轨道的 alpha', !!mSide && !!mRail,
  '侧栏=' + (mSide ? mSide[1] : '(缺)') + ' 轨道=' + (mRail ? mRail[1] : '(缺)'))
if (mSide && mRail) {
  ok('① 轨道与侧栏**同档**（竖条跟着侧栏一起透）',
    Math.abs(Number(mSide[1]) - Number(mRail[1])) < 1e-9,
    '侧栏=' + mSide[1] + ' 轨道=' + mRail[1])
}

// ② 负向自证：旧的「小控件档」必须与现在的值不同
const glassAlpha = zrGlassBaseAlpha(GLASS, GLASS_FLOOR_TEXTURE, VIS)
const smallOld = +(1 - (1 - glassAlpha) * 0.40).toFixed(3)
const floorOld = Math.max(0.55, smallOld)
ok('② 负向：旧的小控件档与现在的轨道 alpha 不同',
  !!mRail && Math.abs(Number(mRail[1]) - floorOld) > 1e-9,
  'CSS=' + (mRail ? mRail[1] : '(缺)') + ' 旧小档=' + floorOld + ' 大档=' + glassAlpha)

// ③ 提示气泡底色：轨道透明时必须回落到 tint，绝不能是纯黑
const LAYER2_LIGHT = '#EFECE7'
const transparent = 'rgba(0, 0, 0, 0)'
const gotTransparent = zrTipBaseRgb(transparent, LAYER2_LIGHT)
ok('③ 轨道透明 → 气泡底色回落到 tint 令牌（不是纯黑）',
  eq(gotTransparent, { r: 0xef, g: 0xec, b: 0xe7 }),
  JSON.stringify(gotTransparent))
// 负向自证：旧实现（只读 rgb、忽略 α）在同一输入下得到的就是纯黑
const oldPath = (function (s) {
  const m = String(s || '').match(/rgba?\(([^)]+)\)/)
  const p = m[1].split(',').map((v) => parseFloat(v))
  return { r: p[0], g: p[1], b: p[2] }
})(transparent)
ok('③b 负向：旧实现（忽略 α）在同一输入下就是纯黑',
  oldPath.r === 0 && oldPath.g === 0 && oldPath.b === 0,
  JSON.stringify(oldPath))

// 玻璃模式下令牌本身是 rgba（tint 带 α），也要能解析
ok('③c 令牌是 rgba 时同样可用',
  eq(zrTipBaseRgb(transparent, 'rgba(239, 236, 231, 0.871)'), { r: 0xef, g: 0xec, b: 0xe7 }),
  JSON.stringify(zrTipBaseRgb(transparent, 'rgba(239, 236, 231, 0.871)')))
// 不透明/高不透明底色：直接用轨道自己的颜色（非玻璃模式的老行为不变）
ok('③d 轨道底色不透明时用轨道自己的颜色',
  eq(zrTipBaseRgb('rgba(33, 29, 27, 1)', LAYER2_LIGHT), { r: 33, g: 29, b: 27 }),
  JSON.stringify(zrTipBaseRgb('rgba(33, 29, 27, 1)', LAYER2_LIGHT)))
ok('③e α ≥ 0.5 / < 0.5 的分界',
  eq(zrTipBaseRgb('rgba(200, 100, 50, 0.6)', LAYER2_LIGHT), { r: 200, g: 100, b: 50 })
  && eq(zrTipBaseRgb('rgba(200, 100, 50, 0.4)', LAYER2_LIGHT), { r: 0xef, g: 0xec, b: 0xe7 }))
// hex 三连（令牌历史上出现过 #abc 形态）
ok('③f #rgb 短写可解析', eq(zrTipBaseRgb('#abc', ''), { r: 170, g: 187, b: 204 }))
// 全不可用 → null（调用方保留浏览器默认底色，不写黑）
ok('③g 两个输入都不可解析 → null', zrTipBaseRgb('', '') === null)

if (bad) { console.error('FAIL  ' + bad + ' 项断言未通过'); process.exitCode = 1 }
else console.log('OK    右侧快捷导航门：同档关系 + 负向自证 + 气泡底色回落（含 α/hex 解析），全部通过')
