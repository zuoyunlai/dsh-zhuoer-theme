#!/usr/bin/env node
/**
 * 照片对比度限幅的单元测试（L1b）。
 *
 * 为什么单独测这个纯函数：限幅要真机上传照片才看得到效果，而它错起来是**静默**的
 * ——解错了上限，照片只是被压淡或压根没被限制，界面不报错。这里直接拿 client.js 里的
 * 真实实现（与 test-derive / verify-contrast 同一手法：抠函数体 + new Function）跑断言。
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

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
  grabConst('PHOTO_CONTRAST_TARGET'), grabConst('PHOTO_CAP_MAX'),
  grabConst('PHOTO_ALLOWED_FRACTION'), grabConst('PHOTO_WORST_FLOOR'),
  grabFn('zrLin'), grabFn('parseHexColor'), grabFn('zrHexLum'), grabFn('zrRatio'), grabFn('zrSolvePhotoCap'),
].join('\n')
const api = new Function(code + '\nreturn { zrSolvePhotoCap, zrHexLum, parseHexColor, zrRatio, zrLin, PHOTO_CONTRAST_TARGET, PHOTO_CAP_MAX, PHOTO_ALLOWED_FRACTION, PHOTO_WORST_FLOOR };')()
const { zrSolvePhotoCap, zrHexLum, zrRatio, PHOTO_CAP_MAX, PHOTO_WORST_FLOOR } = api

let bad = 0
const ok = (name, cond, detail) => {
  if (cond) console.log('ok    ' + name + (detail ? '（' + detail + '）' : ''))
  else { console.error('FAIL  ' + name + (detail ? '（' + detail + '）' : '')); bad++ }
}
const pix = (r, g, b, n = 256) => {
  const a = new Uint8ClampedArray(n * 4)
  for (let i = 0; i < n; i++) { a[i * 4] = r; a[i * 4 + 1] = g; a[i * 4 + 2] = b; a[i * 4 + 3] = 255 }
  return a
}
// 用解出来的上限复算最不利对比度，验证「解」真的达标（而不是只看数字小）
const worstAfter = (pixels, textHex, baseHex, cap) => {
  const t = zrHexLum(textHex); const b = api.parseHexColor(baseHex)
  let worst = Infinity
  for (let i = 0; i < pixels.length; i += 4) {
    const l = 0.2126 * api.zrLin(cap * pixels[i] + (1 - cap) * b[0])
      + 0.7152 * api.zrLin(cap * pixels[i + 1] + (1 - cap) * b[1])
      + 0.0722 * api.zrLin(cap * pixels[i + 2] + (1 - cap) * b[2])
    worst = Math.min(worst, zrRatio(t, l))
  }
  return worst
}

// 1) 纯白照片压在暗底上、浅色正文：必须被限幅，且限幅后仍达标
{
  const base = '#0e1015', text = '#bcbcc0'
  const cap = zrSolvePhotoCap(pix(255, 255, 255), text, base)
  const w = worstAfter(pix(255, 255, 255), text, base, cap)
  ok('白色照片在暗底被限幅', cap < PHOTO_CAP_MAX, 'cap=' + cap)
  ok('限幅后正文仍 ≥ 4.5:1', w >= 4.5 - 1e-6, 'worst=' + w.toFixed(2))
}
// 2) 纯黑照片压在暗底上：不增加亮度，无需限幅
{
  const cap = zrSolvePhotoCap(pix(0, 0, 0), '#bcbcc0', '#0e1015')
  ok('黑照片在暗底不限幅', cap === PHOTO_CAP_MAX, 'cap=' + cap)
}
// 3) 图与底色同色：等价于没换底
{
  const cap = zrSolvePhotoCap(pix(14, 16, 21), '#bcbcc0', '#0e1015')
  ok('与底色同色的图不限幅', cap === PHOTO_CAP_MAX, 'cap=' + cap)
}
// 4) 纯黑照片压在亮底上、深色正文：会压低对比度，必须限幅
{
  const base = '#f4f1ec', text = '#403c35'
  const cap = zrSolvePhotoCap(pix(0, 0, 0), text, base)
  const w = worstAfter(pix(0, 0, 0), text, base, cap)
  ok('黑照片在亮底被限幅', cap < PHOTO_CAP_MAX, 'cap=' + cap)
  ok('限幅后正文仍 ≥ 4.5:1（亮底）', w >= 4.5 - 1e-6, 'worst=' + w.toFixed(2))
}
// 5) 上限永不为负、且不低于 0.05（保底可见）
{
  const cap = zrSolvePhotoCap(pix(255, 255, 255), '#ffffff', '#000000')
  ok('极端输入仍有下限', cap >= 0.05 && cap <= PHOTO_CAP_MAX, 'cap=' + cap)
}

// 6) p95 判定：少数反光像素不再锁死整幅图 —— 与「绝对最差」的旧规则对照
{
  // 旧规则（全部像素 ≥ 4.5）用于对照：只在测试里保留，不回流生产代码
  const legacy = (pixels, textHex, baseHex) => {
    const t = zrHexLum(textHex); const b = api.parseHexColor(baseHex)
    for (let a = PHOTO_CAP_MAX; a >= 0.049; a -= 0.01) {
      let worst = Infinity
      for (let i = 0; i < pixels.length; i += 4) {
        const l = 0.2126 * api.zrLin(a * pixels[i] + (1 - a) * b[0])
          + 0.7152 * api.zrLin(a * pixels[i + 1] + (1 - a) * b[1])
          + 0.0722 * api.zrLin(a * pixels[i + 2] + (1 - a) * b[2])
        worst = Math.min(worst, zrRatio(t, l))
      }
      if (worst >= 4.5) return +a.toFixed(2)
    }
    return 0.05
  }
  const mix = (darkN, brightN) => {
    const a = new Uint8ClampedArray((darkN + brightN) * 4)
    let i = 0
    for (; i < darkN; i++) { a[i*4]=20; a[i*4+1]=18; a[i*4+2]=16; a[i*4+3]=255 }
    for (let k = 0; k < brightN; k++, i++) { a[i*4]=250; a[i*4+1]=240; a[i*4+2]=210; a[i*4+3]=255 }
    return a
  }
  const base = '#1a1210', text = '#e8e2d8'
  // 5% 以内反光：新规则应放宽
  const few = mix(244, 12)   // 12/256 ≈ 4.7%，在 5% 预算内
  const fewCap = zrSolvePhotoCap(few, text, base)
  const fewLegacy = legacy(few, text, base)
  ok('少量反光：p95 判定比绝对最差更宽松', fewCap > fewLegacy, 'new=' + fewCap + ' old=' + fewLegacy)
  ok('少量反光：最差像素仍不低于 3.0 地板', worstAfter(few, text, base, fewCap) >= PHOTO_WORST_FLOOR - 1e-6,
    'worst=' + worstAfter(few, text, base, fewCap).toFixed(2))
  // 大面积高光：仍应按地板压回去，不会被 p95 放行到很高
  const many = mix(128, 128)
  const manyCap = zrSolvePhotoCap(many, text, base)
  ok('大面积高光：仍被压到较低上限', manyCap <= manyCap + 1 && manyCap < 0.7, 'cap=' + manyCap)
  ok('大面积高光：最差像素仍不低于 3.0 地板', worstAfter(many, text, base, manyCap) >= PHOTO_WORST_FLOOR - 1e-6,
    'worst=' + worstAfter(many, text, base, manyCap).toFixed(2))
}
if (bad) { console.error('[test-photo-cap] 失败 ' + bad + ' 项'); process.exit(1) }
console.log('OK    照片限幅：9 组断言通过')
