#!/usr/bin/env node
/**
 * 玻璃地板门（2026-11-30 立；2026-12-01 随「可见度折进侧栏」重写）。
 *
 * 背景：用户报「主题默认的线条纹理底图，侧栏开了透明度，看不到底纹」→ 地板用错档（0.7.8）。
 * 同一位用户在 0.7.10 又报：「我调整了底图可见度，左侧栏设置了透明度，这个底图可见度对左侧栏
 * 并不生效」。第二句才是这条门**原来盖不住**的那一类缺陷：
 *
 *   旧公式（0.7.8 及以前）：侧栏保留量 = g × (1−floor)，**与可见度无关**。
 *   主栏保留量 = vis × capMax。于是：
 *     vis = 0.85：侧栏 0.49 / 主栏 0.595 = 82%（门只测了这一档，看起来很好）
 *     vis = 0.20：侧栏 0.49 / 主栏 0.140 = 350%（侧栏比主栏透 3.5 倍）
 *     vis = 0：   侧栏 0.49 / 主栏 0        （主栏纯色，侧栏还透着一层线稿）
 *   门把 VIS_DEFAULT = 0.85 写死，所以「两个滑块各算各的」在门这里完全隐形。
 *
 * 新判据（0.7.10 起）：侧栏保留量 = vis × g × (1−floor)，即**可见度是全局乘数**。
 * 于是「侧栏保留量 ÷ 主栏保留量」必须恒等于玻璃比例，与可见度无关 —— 这条不变式正是
 * 旧缺陷的反面，所以既能当回归门，也能自证（把旧公式代回去，比值必须随 vis 漂移）。
 *
 * 判什么（全部离线、零浏览器；纯函数 + 真实 applyTokens 产出的 CSS 文本）：
 *   ① 纹理最大保留量（vis=1 / 玻璃 100%）≤ contracts/texture-luminance.json 的合成档 alpha；
 *   ② **比例不变式**：vis ∈ {0, 0.2, 0.5, 0.85, 1} 下 sideKeep/mainKeep 恒为玻璃比例；
 *   ③ 负向自证：用旧公式（不折 vis）重算同一组，比值必须随 vis 漂移、且 vis=0.2 时 > 1；
 *   ④ vis=0 ⇒ 侧栏与主栏保留量都为 0（可见度归零不能只归零主栏）；
 *   ⑤ 侧栏永不越过对比度地板：sideKeep ≤ 1−floor，对任意 vis / 玻璃比例；
 *   ⑥ 单调：侧栏保留量随可见度单调不减（拖滑块不能出现反向跳变）；
 *   ⑦ CSS 级：注入 CSS 的侧栏 alpha = 按 (玻璃 62, 纹理地板, 可见度 85) 折出来的值，
 *      且必须与「未折 vis」的旧值不同——常量改了但没接到 CSS 上，这道门要能抓住；
 *   ⑧ CSS 级 vis=0：侧栏 alpha 恒为 1（完全实色），且所有「自铺底图面」的底色 alpha 也恒为 1。
 *      0.7.10 之前这条必红：卡片/气泡/标签各自铺一张 100% 的底图，可见度 0 时它们照样透。
 *
 * 用法：
 *   node scripts/verify-glass-floor.mjs          判一次
 *   node scripts/verify-glass-floor.mjs --print  打印每个可见度下的两栏保留量与比值（排查用）
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ZR_CSS_FIXTURES, zrCaptureInjectedCss } from './verify-css-text.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'client.js'), 'utf8')
const print = process.argv.slice(2).includes('--print')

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
  grabFn('zrGlassBaseAlpha'), grabFn('zrGlassKeepRatio'), grabFn('zrMainKeepRatio'), grabFn('zrFoldVisAlpha'),
].join('\n')
const api = new Function(code + '\nreturn { GLASS_FLOOR_FALLBACK, GLASS_FLOOR_TEXTURE, PHOTO_CAP_MAX, zrGlassBaseAlpha, zrGlassKeepRatio, zrMainKeepRatio, zrFoldVisAlpha };')()
const { GLASS_FLOOR_FALLBACK, GLASS_FLOOR_TEXTURE, PHOTO_CAP_MAX, zrGlassBaseAlpha, zrGlassKeepRatio, zrMainKeepRatio, zrFoldVisAlpha } = api

// 契约里已验证过的合成档（contracts/texture-luminance.json 的 alpha 字段）
const contract = JSON.parse(readFileSync(join(root, 'contracts', 'texture-luminance.json'), 'utf8'))
const CONTRACT_ALPHA = contract.alpha
if (typeof CONTRACT_ALPHA !== 'number') throw new Error('契约里没有 alpha 字段')

let bad = 0
const ok = (name, cond, detail) => {
  if (cond) console.log('ok    ' + name + (detail ? '（' + detail + '）' : ''))
  else { console.error('FAIL  ' + name + (detail ? '（' + detail + '）' : '')); bad++ }
}

// 保留量公式：侧栏 = vis × glass × (1−floor)；主栏 = vis × capMax。
// glass 是滑块原值 0..100；vis 是 0..1 的可见度比例（bgOpacity/100）。
const VIS_SET = [0, 0.2, 0.5, 0.85, 1]
const VIS_DEFAULT = 0.85   // pref.bgOpacity 缺省 85（仅用于 CSS 级断言与展示）
const GLASS_TYPICAL = 70
const TEX_FLOOR = GLASS_FLOOR_TEXTURE

const mainKeep = (vis) => zrMainKeepRatio(vis, PHOTO_CAP_MAX)
const sideKeep = (vis, glass, floor) => zrGlassKeepRatio(glass, floor, vis)
// 旧公式（0.7.8 及以前）：侧栏不乘 vis。负向自证用，别在别处用。
const sideKeepOld = (glass, floor) => zrGlassKeepRatio(glass, floor)

// ① 纹理最大保留量不得超过契约验证过的档位（vis=1 / 玻璃 100% 是它的上界）
const maxKeep = 1 - TEX_FLOOR
ok('① 纹理最大保留量 ≤ 契约 alpha', maxKeep <= CONTRACT_ALPHA + 1e-9,
  maxKeep.toFixed(4) + ' ≤ ' + CONTRACT_ALPHA)

// ② 比例不变式：sideKeep ÷ mainKeep 恒为玻璃比例（与 vis 无关）
// vis=0 时两边都是 0，比值无定义，由 ④ 单独判。
const RATIO_VIS = VIS_SET.filter((v) => v > 0)
const ratios = RATIO_VIS.map((v) => sideKeep(v, GLASS_TYPICAL, TEX_FLOOR) / mainKeep(v))
const expectRatio = GLASS_TYPICAL / 100
const ratioSpread = Math.max.apply(null, ratios) - Math.min.apply(null, ratios)
ok('② 侧栏÷主栏比值恒为玻璃比例（与可见度无关）',
  ratioSpread <= 5e-3 && Math.abs(ratios[0] - expectRatio) <= 5e-3,
  '比值 ' + ratios.map((r) => r.toFixed(4)).join(' / ') + '，期望 ' + expectRatio + '，极差 ' + ratioSpread.toFixed(5))

// ③ 负向自证：旧公式（不折 vis）在同样一组可见度下比值必须漂移、且低可见度时 > 1
const oldRatios = RATIO_VIS.map((v) => sideKeepOld(GLASS_TYPICAL, TEX_FLOOR) / mainKeep(v))
const oldSpread = Math.max.apply(null, oldRatios) - Math.min.apply(null, oldRatios)
const oldAtLowVis = oldRatios[RATIO_VIS.indexOf(0.2)]
ok('③ 负向：旧公式（不折 vis）违反比例不变式',
  oldSpread > 2 && oldAtLowVis > 1,
  '旧比值 ' + oldRatios.map((r) => r.toFixed(3)).join(' / ') +
  '（vis=0.2 时侧栏是主栏的 ' + oldAtLowVis.toFixed(2) + ' 倍）')

// ④ 可见度归零 ⇒ 两栏保留量都为 0
const zeroSide = sideKeep(0, GLASS_TYPICAL, TEX_FLOOR)
const zeroMain = mainKeep(0)
ok('④ 可见度 0 ⇒ 侧栏与主栏都看不见底图', zeroSide === 0 && zeroMain === 0,
  '侧栏 ' + zeroSide + '，主栏 ' + zeroMain)

// ⑤ 永不越过对比度地板：任何 vis / 玻璃比例下 sideKeep ≤ 1−floor
let overFloor = ''
for (const f of [TEX_FLOOR, GLASS_FLOOR_FALLBACK]) {
  for (let g = 0; g <= 100; g += 5) {
    for (let v = 0; v <= 1.0001; v += 0.05) {
      const k = sideKeep(Math.min(1, v), g, f)
      if (k > 1 - f + 1e-9 && !overFloor) overFloor = 'floor=' + f + ' glass=' + g + ' vis=' + v.toFixed(2) + ' keep=' + k
    }
  }
}
ok('⑤ 侧栏保留量从未越过对比度地板', !overFloor, overFloor || '两档地板 × 21 档玻璃 × 21 档可见度全部在界内')

// ⑥ 单调：可见度升高，侧栏保留量不得变小
let notMono = ''
for (let g = 0; g <= 100; g += 10) {
  let prev = -1
  for (let v = 0; v <= 1.0001; v += 0.05) {
    const k = sideKeep(Math.min(1, v), g, TEX_FLOOR)
    if (k + 1e-9 < prev && !notMono) notMono = 'glass=' + g + ' vis=' + v.toFixed(2)
    prev = k
  }
}
ok('⑥ 侧栏保留量对可见度单调不减', !notMono, notMono || '11 档玻璃 × 21 档可见度全部单调')

if (print) {
  console.log('')
  console.log('  vis   主栏     侧栏(旧)  侧栏(新)  新比值')
  for (const v of VIS_SET) {
    const m = mainKeep(v)
    console.log('  ' + v.toFixed(2) + '  ' + m.toFixed(4) + '   ' +
      sideKeepOld(GLASS_TYPICAL, TEX_FLOOR).toFixed(4) + '    ' +
      sideKeep(v, GLASS_TYPICAL, TEX_FLOOR).toFixed(4) + '    ' +
      (m > 0 ? (sideKeep(v, GLASS_TYPICAL, TEX_FLOOR) / m).toFixed(4) : '—'))
  }
  console.log('')
}

// ── CSS 级断言：常量/公式改了但没接进 CSS，上面几条照样能过（它们只量纯函数）──
const SIDEBAR_ALPHA = /\[class\*="sidebarCol" i\][^{]*\{[^}]*?background:rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\)/
// 「自铺底图面」的底色 alpha：linear-gradient(rgba(…,A),rgba(…,A)),url(…) —— A 是压在图上的那一层。
const SURF_ALPHA = /linear-gradient\(rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\),rgba\([^)]*\)\),url\(/g

const texGlassPref = Object.assign({}, ZR_CSS_FIXTURES.base, { sidebarGlass: GLASS_TYPICAL })
let css = ''
try {
  css = zrCaptureInjectedCss(join(root, 'client.js'), texGlassPref)
} catch (e) {
  console.error('FAIL  跑不出注入 CSS：' + (e && e.message))
  bad++
}
if (css) {
  // 2026-12-14 口径变更（第二次）：侧栏/右栏的遮罩**不再走地板公式**，改由滑块直接线性控制透光：
  //   alpha = clamp(1 − (玻璃/100) × 可见度 × 1.35, 0.12, 1)
  // 原因：地板 floor=0.7 使 alpha 恒 ≥ 0.7，压在深色底图上只剩十几%的图，用户观感是「全不透底、全实」。
  // 可读性改由 blur（14px）承担：模糊抹平高频后，文字与背景的局部对比仍够（A/B 实测 alpha 0.30 时文字清晰）。
  // ⚠️ 因此上面 ①–⑥ 那几条基于 zrGlassBaseAlpha 的纯函数不变式仍然成立（该函数仍用于其它面），
  //    但**不再约束左右栏**；左右栏的守卫改成这里这条 CSS 级断言。
  // 下限按明暗分档（2026-12-14，浅色下侧栏文字看不清）：深色 0.12（尽量透）、浅色 0.55（保可读）。
  // glass-texture 这个 fixture 是 mode:'light'，所以这条判的是浅色档。
  // ⚠️ 这里的 0.45 与源码里的 sideMinAlpha 是同一个约定；改一处必须改两处（门的作用就是钉住它）。
  const fxLight = (ZR_CSS_FIXTURES['glass-texture'] || {}).mode !== 'dark'
  const sideMin = fxLight ? 0.45 : 0.12
  const expectAlpha = +Math.max(sideMin, Math.min(1, 1 - (GLASS_TYPICAL / 100) * VIS_DEFAULT * 1.35)).toFixed(3)
  const m = SIDEBAR_ALPHA.exec(css)
  ok('⑦ 注入 CSS 的侧栏 alpha = 1 − 玻璃×可见度×1.35（滑块直接控制透光）',
    !!m && Math.abs(Number(m[1]) - expectAlpha) < 1e-9,
    'CSS=' + (m ? m[1] : '(未找到)') + ' 期望=' + expectAlpha)
  const oldAlpha = zrGlassBaseAlpha(GLASS_TYPICAL, TEX_FLOOR)
  ok('⑦b 注入 CSS 与「未折可见度」的旧值不同', !!m && Math.abs(Number(m[1]) - oldAlpha) > 1e-9,
    'CSS=' + (m ? m[1] : '(未找到)') + ' 旧值=' + oldAlpha)

  // ⑧ 可见度 0：侧栏与所有自铺面都必须完全不透（旧实现里卡片/气泡仍透底图）
  let cssZero = ''
  try {
    cssZero = zrCaptureInjectedCss(join(root, 'client.js'), Object.assign({}, texGlassPref, { bgOpacity: 0 }))
  } catch (e) {
    console.error('FAIL  跑不出可见度 0 的注入 CSS：' + (e && e.message))
    bad++
  }
  if (cssZero) {
    const m0 = SIDEBAR_ALPHA.exec(cssZero)
    ok('⑧ 可见度 0 时侧栏 alpha = 1（完全实色）', !!m0 && Math.abs(Number(m0[1]) - 1) < 1e-9,
      'CSS=' + (m0 ? m0[1] : '(未找到)'))
    const surf = []
    let hit
    SURF_ALPHA.lastIndex = 0
    while ((hit = SURF_ALPHA.exec(cssZero)) !== null) surf.push(Number(hit[1]))
    const leaking = surf.filter((a) => Math.abs(a - 1) > 1e-9)
    ok('⑧b 可见度 0 时所有自铺底图面的底色 alpha = 1', surf.length >= 5 && leaking.length === 0,
      '共 ' + surf.length + ' 个自铺面，未折成 1 的 ' + leaking.length + ' 个' + (leaking.length ? '：' + leaking.join(',') : ''))
  }
}

// ⑨ 地板的档位关系不变（照片兜底被动过就是红）
ok('⑨ 照片兜底地板仍是 0.45', Math.abs(GLASS_FLOOR_FALLBACK - 0.45) < 1e-9, String(GLASS_FLOOR_FALLBACK))
ok('⑨b 纹理地板 < 照片地板', TEX_FLOOR < GLASS_FLOOR_FALLBACK,
  TEX_FLOOR + ' < ' + GLASS_FLOOR_FALLBACK)

if (bad) { console.error('FAIL  ' + bad + ' 项断言未通过'); process.exitCode = 1 }
else console.log('OK    玻璃地板门：6 条公式关系断言（含负向自证）+ 4 条 CSS 级断言，全部通过')
