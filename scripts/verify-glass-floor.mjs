#!/usr/bin/env node
/**
 * 玻璃地板门（2026-11-30）。
 *
 * 背景：用户报「主题默认的线条纹理底图，侧栏开了透明度，看不到底纹」。
 * 根因不是「tint 洗墨」，而是**玻璃地板用错了档**：
 *   GLASS_FLOOR_FALLBACK = 0.45 是**照片**那一档（照片有大面积低频区会压字，
 *   必须留一层底色托着），而纹理（线稿）**直接复用了它**。
 *   后果：玻璃 70% 时侧栏保留量 = 0.70 × (1−0.45) = 0.385，
 *         而主栏恒为 vis × 0.7 = 0.595 → 侧栏只有主栏的 65%。
 *   实测内置线稿最坏墨差 22.8 级，被洗到 8.8 级（用户标定：19 级即判不明显）。
 *
 * 这道门判的是**两个数之间的关系**，不是某个魔法值：
 *   ① 纹理地板的最大保留量（= 1 − floor，玻璃拉满时）不得超过
 *      contracts/texture-luminance.json 里已验证过的合成档 alpha（0.7）；
 *   ② 它又不得低于主栏在最坏情况（可见度拉满 ⇒ 主栏保留 0.7）下的保留量
 *      —— 侧栏最多时也不能比主栏更透，否则文字被侵蚀得比主栏狠。
 * 两条一夹逼，地板必须恰好 0.30：再低就超过契约验证过的档位，再高侧栏就比主栏还实。
 *
 * 另有一条体感下界：默认可见度（85%）下，玻璃 70% 时侧栏保留量 ≥ 主栏的 80%。
 *
 * 负向验证：把地板换回旧的 0.45 重算，① 仍过但体感下界不过（65% < 80%）——
 * 证明这道门能抓住原缺陷，不是「写完就当能用」。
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
  const end = src.indexOf(';', i)
  return src.slice(i, end + 1)
}

const code = [
  grabConst('GLASS_FLOOR_FALLBACK'), grabConst('GLASS_FLOOR_TEXTURE'), grabConst('PHOTO_CAP_MAX'),
  grabFn('zrGlassBaseAlpha'), grabFn('zrGlassKeepRatio'), grabFn('zrMainKeepRatio'),
].join('\n')
const api = new Function(code + '\nreturn { GLASS_FLOOR_FALLBACK, GLASS_FLOOR_TEXTURE, PHOTO_CAP_MAX, zrGlassBaseAlpha, zrGlassKeepRatio, zrMainKeepRatio };')()
const { GLASS_FLOOR_FALLBACK, GLASS_FLOOR_TEXTURE, PHOTO_CAP_MAX, zrGlassBaseAlpha, zrGlassKeepRatio, zrMainKeepRatio } = api

// 契约里已验证过的合成档（contracts/texture-luminance.json 的 alpha 字段）
const contract = JSON.parse(readFileSync(join(root, 'contracts', 'texture-luminance.json'), 'utf8'))
const CONTRACT_ALPHA = contract.alpha
if (typeof CONTRACT_ALPHA !== 'number') throw new Error('契约里没有 alpha 字段')

let bad = 0
const ok = (name, cond, detail) => {
  if (cond) console.log('ok    ' + name + (detail ? '（' + detail + '）' : ''))
  else { console.error('FAIL  ' + name + (detail ? '（' + detail + '）' : '')); bad++ }
}

// 保留量公式：侧栏 = glass × (1 − floor)；主栏 = vis × capMax。
// glass 是滑块原值 0..100；vis 是 0..1 的可见度比例（bgOpacity/100）。
const VIS_DEFAULT = 0.85   // pref.bgOpacity 缺省 85
const VIS_MAX = 1.0         // 可见度拉满
const GLASS_TYPICAL = 70    // 滑块 70%

const mainKeep = (vis) => zrMainKeepRatio(vis, PHOTO_CAP_MAX)
const sideKeep = (glass, floor) => zrGlassKeepRatio(glass, floor)

// ① 纹理地板的最大保留量不得超过契约验证过的档位
const maxKeep = 1 - GLASS_FLOOR_TEXTURE
ok('① 纹理最大保留量 ≤ 契约 alpha', maxKeep <= CONTRACT_ALPHA + 1e-9,
  maxKeep.toFixed(4) + ' ≤ ' + CONTRACT_ALPHA)

// ② 不得低于主栏在最坏情况下的保留量（否则侧栏比主栏更透）
const mainKeepMax = mainKeep(VIS_MAX)
ok('② 纹理最大保留量 ≥ 主栏最坏保留量', maxKeep >= mainKeepMax - 1e-9,
  maxKeep.toFixed(4) + ' ≥ ' + mainKeepMax.toFixed(4))

// ③ 体感下界：默认可见度下，玻璃 70% 时侧栏 ≥ 主栏的 80%
const sideTypical = sideKeep(GLASS_TYPICAL, GLASS_FLOOR_TEXTURE)
const mainTypical = mainKeep(VIS_DEFAULT)
ok('③ 玻璃 70% 时侧栏保留量 ≥ 主栏的 80%', sideTypical >= 0.8 * mainTypical - 1e-9,
  sideTypical.toFixed(4) + ' ≥ ' + (0.8 * mainTypical).toFixed(4) + '（主栏 ' + mainTypical.toFixed(4) + '）')

// ④ 照片那档不能被动（求解器失败时的兜底）
ok('④ 照片兜底地板仍是 0.45', Math.abs(GLASS_FLOOR_FALLBACK - 0.45) < 1e-9, String(GLASS_FLOOR_FALLBACK))

// ⑤ 纹理地板必须比照片那档更透（不然等于没修）
ok('⑤ 纹理地板 < 照片地板', GLASS_FLOOR_TEXTURE < GLASS_FLOOR_FALLBACK,
  GLASS_FLOOR_TEXTURE + ' < ' + GLASS_FLOOR_FALLBACK)

// ⑥ 负向验证：换回旧的 0.45，体感下界必须不再成立（证明门抓得住原缺陷）
const oldSide = sideKeep(GLASS_TYPICAL, 0.45)
const oldMain = mainKeep(VIS_DEFAULT)
ok('⑥ 负向：旧地板 0.45 违反体感下界', oldSide < 0.8 * oldMain,
  oldSide.toFixed(4) + ' < ' + (0.8 * oldMain).toFixed(4) + '（旧侧栏只有主栏的 ' +
  Math.round(100 * oldSide / oldMain) + '%）')

// ⑦ CSS 级：真实注入的 CSS 里侧栏 alpha 必须等于按新地板算出来的值
//    （常量改了但没接到 CSS 上，这道门要能抓住）
const texGlassPref = Object.assign({}, ZR_CSS_FIXTURES.base, { sidebarGlass: 70 })
let css = ''
try {
  css = zrCaptureInjectedCss(join(root, 'client.js'), texGlassPref)
} catch (e) {
  console.error('FAIL  跑不出注入 CSS：' + (e && e.message))
  bad++
}
if (css) {
  const expectAlpha = zrGlassBaseAlpha(70, GLASS_FLOOR_TEXTURE)
  // 侧栏规则形如：html :is([class*="sidebarCol" i],...){background:rgba(r,g,b,A) !important;...
  const m = /\[class\*="sidebarCol" i\][^{]*\{[^}]*?background:rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\)/.exec(css)
  ok('⑦ 注入 CSS 的侧栏 alpha = 按纹理地板算出的值', !!m && Math.abs(Number(m[1]) - expectAlpha) < 1e-9,
    'CSS=' + (m ? m[1] : '(未找到)') + ' 期望=' + expectAlpha)
  // 反向：旧地板算出的 alpha 必须与 CSS 里的不同（否则说明改动没生效）
  const oldAlpha = zrGlassBaseAlpha(70, 0.45)
  ok('⑦b 注入 CSS 与旧地板算出的 alpha 不同', !!m && Math.abs(Number(m[1]) - oldAlpha) > 1e-9,
    'CSS=' + (m ? m[1] : '(未找到)') + ' 旧值=' + oldAlpha)
}

if (bad) { console.error('FAIL  ' + bad + ' 项断言未通过'); process.exitCode = 1 }
else console.log('OK    玻璃地板门：6 条关系断言 + 1 条 CSS 级断言（含负向自证），全部通过')
