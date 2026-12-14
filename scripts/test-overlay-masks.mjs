#!/usr/bin/env node
/**
 * 遮罩层（弹窗幕布 / 看图 / 拖放）必须半透明的回归（2026-12-14，issue #6）。
 *
 * 守的是什么：宿主对 --dsw-alias-bg-mask-* 的契约是**半透明覆盖层**：
 *   light: mask-1 #0000003d(24%) · mask-2 #0000001f(12%) · mask-3 #0000007a(48%)
 *          mask-photo #000000e0(88%) · mask-drop #ffffffb3(白 70%)
 *   dark : mask-1 #00000080(50%) · mask-2 #0003(20%) · mask-3 #0000007a(48%)
 *          mask-photo #000000e0(88%) · mask-drop #272730b3(#272730 70%)
 * 宿主消费方（设置面板 .mask、模板基件 .mask:after、图片查看器 .mask、侧栏抽屉 .drawerMask）
 * 都只是 background: var(--dsw-alias-bg-mask-1) 的读者，期望把后面的界面压暗而仍能透出内容。
 * 我们 12 套 × 两态把这 5 个 token 写成了不透明 hex（vintage-paper 的 rgba 浓度也与宿主不符），
 * 注入又走 importantDecls 的 !important，于是浅色主题打开设置 = 整屏被替换成一块浅灰/浅蓝；
 * 自定义主题走同一条派生链同样中招，且「遮罩浓度」乘在明度上永远得不到透明。
 *
 * 分六段：
 *   ① 真实注入 CSS：24 组内置主题（12 套 × 明暗）五个 token 都必须是宿主同源的 rgba；
 *   ② 六个注入 fixture 全覆盖；
 *   ③ 自定义主题：opaque 派生值被归一化；遮罩浓度乘在 alpha 上（0.5× / 1.8× / 2× 夹到 1）；
 *   ④ autoDark 深色反推路径同样得到深色标准值；
 *   ⑤ 归一化函数本身的语义（已是 rgba 也统一重建 / 幂等 / 非法倍率回默认 / 越界夹取）；
 *   ⑥ 负向自证：真把归一化调用摘掉、走同一条注入路径，值必须退回 themes.mjs 里那个实色 hex。
 */
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { THEMES } from '../themes.mjs'
import { ZR_CSS_FIXTURES, zrCaptureInjectedCss } from './verify-css-text.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const clientPath = join(root, 'client.js')
const src = readFileSync(clientPath, 'utf8')

const KEYS = [
  '--dsw-alias-bg-mask-1', '--dsw-alias-bg-mask-2', '--dsw-alias-bg-mask-3',
  '--dsw-alias-bg-mask-photo', '--dsw-alias-bg-mask-drop',
]
const LIGHT = {
  '--dsw-alias-bg-mask-1': 'rgba(0,0,0,0.24)',
  '--dsw-alias-bg-mask-2': 'rgba(0,0,0,0.12)',
  '--dsw-alias-bg-mask-3': 'rgba(0,0,0,0.48)',
  '--dsw-alias-bg-mask-photo': 'rgba(0,0,0,0.88)',
  '--dsw-alias-bg-mask-drop': 'rgba(255,255,255,0.7)',
}
const DARK = {
  '--dsw-alias-bg-mask-1': 'rgba(0,0,0,0.5)',
  '--dsw-alias-bg-mask-2': 'rgba(0,0,0,0.2)',
  '--dsw-alias-bg-mask-3': 'rgba(0,0,0,0.48)',
  '--dsw-alias-bg-mask-photo': 'rgba(0,0,0,0.88)',
  '--dsw-alias-bg-mask-drop': 'rgba(39,39,48,0.7)',
}
const cases = []

const readMasks = (css) => {
  const out = {}
  for (const k of KEYS) {
    const m = new RegExp(k.replace(/[-]/g, '\\-') + ':([^;!}]+)').exec(css)
    out[k] = m ? m[1].trim() : null
  }
  return out
}
const eqAll = (label, got, want) => {
  for (const k of KEYS) cases.push([label + ' → ' + k.replace('--dsw-alias-', ''), got[k], want[k]])
}
const clone = (o) => JSON.parse(JSON.stringify(o))
const BASE_PREF = ZR_CSS_FIXTURES.base

// ---- ① 24 组内置主题：真实注入 CSS 逐 token 比对 ----
for (const [name, th] of Object.entries(THEMES)) {
  for (const scheme of ['light', 'dark']) {
    if (!th[scheme]) continue
    const pref = Object.assign(clone(BASE_PREF), { theme: name, mode: scheme })
    const css = zrCaptureInjectedCss(clientPath, pref)
    eqAll('① ' + name + '/' + scheme, readMasks(css), scheme === 'dark' ? DARK : LIGHT)
  }
}

// ---- ② 六个注入 fixture 全覆盖 ----
for (const name of Object.keys(ZR_CSS_FIXTURES)) {
  const fx = ZR_CSS_FIXTURES[name]
  const css = zrCaptureInjectedCss(clientPath, fx)
  eqAll('② fixture ' + name, readMasks(css), fx.mode === 'dark' ? DARK : LIGHT)
}

// ---- ③ 自定义主题：派生值被归一化，遮罩浓度乘在 alpha 上 ----
const customMaskPref = (veil, mode) => Object.assign(clone(BASE_PREF), {
  theme: 'cfixturemask',
  mode: mode || 'light',
  customThemes: [{
    id: 'cfixturemask', label: 'fixture', base: 'tide',
    autoDark: false,
    light: { '--dsw-alias-bg-base': '#eef4fa' },
    dark: { '--dsw-alias-bg-base': '#211d1b' },
    veilStrength: veil,
  }],
})
{
  const css = zrCaptureInjectedCss(clientPath, customMaskPref(1, 'light'))
  eqAll('③ 自定义 tide/#eef4fa veil=1（浅）', readMasks(css), LIGHT)
}
{
  const css = zrCaptureInjectedCss(clientPath, customMaskPref(0.5, 'light'))
  eqAll('③ 自定义 veil=0.5（浅）', readMasks(css), {
    '--dsw-alias-bg-mask-1': 'rgba(0,0,0,0.12)',
    '--dsw-alias-bg-mask-2': 'rgba(0,0,0,0.06)',
    '--dsw-alias-bg-mask-3': 'rgba(0,0,0,0.24)',
    '--dsw-alias-bg-mask-photo': 'rgba(0,0,0,0.44)',
    '--dsw-alias-bg-mask-drop': 'rgba(255,255,255,0.35)',
  })
}
{
  const css = zrCaptureInjectedCss(clientPath, customMaskPref(1.8, 'light'))
  eqAll('③ 自定义 veil=1.8（浅，photo 夹到 1）', readMasks(css), {
    '--dsw-alias-bg-mask-1': 'rgba(0,0,0,0.432)',
    '--dsw-alias-bg-mask-2': 'rgba(0,0,0,0.216)',
    '--dsw-alias-bg-mask-3': 'rgba(0,0,0,0.864)',
    '--dsw-alias-bg-mask-photo': 'rgba(0,0,0,1)',
    '--dsw-alias-bg-mask-drop': 'rgba(255,255,255,1)',
  })
}
{
  const css = zrCaptureInjectedCss(clientPath, customMaskPref(2, 'dark'))
  eqAll('③ 自定义 veil=2（深，全部增强且夹到 1）', readMasks(css), {
    '--dsw-alias-bg-mask-1': 'rgba(0,0,0,1)',
    '--dsw-alias-bg-mask-2': 'rgba(0,0,0,0.4)',
    '--dsw-alias-bg-mask-3': 'rgba(0,0,0,0.96)',
    '--dsw-alias-bg-mask-photo': 'rgba(0,0,0,1)',
    '--dsw-alias-bg-mask-drop': 'rgba(39,39,48,1)',
  })
}

// ---- ④ autoDark：浅色锚点反推深色，遮罩仍按「实际渲染的深色」走 ----
{
  const pref = Object.assign(clone(BASE_PREF), {
    theme: 'cfixtureauto',
    mode: 'dark',
    customThemes: [{
      id: 'cfixtureauto', label: 'auto', base: 'dash',
      autoDark: true,
      light: { '--dsw-alias-bg-base': '#eef4fa' },
      dark: {},
    }],
  })
  const css = zrCaptureInjectedCss(clientPath, pref)
  eqAll('④ autoDark 深色反推 veil 缺省=1', readMasks(css), DARK)
}

// ---- ⑤ 归一化函数语义（从产物里抠真实实现） ----
const grabFn = (name) => {
  const i = src.indexOf('function ' + name + '(')
  if (i < 0) throw new Error('找不到 function ' + name)
  const open = src.indexOf('{', i)
  let d = 0, j = open, inS = false, esc = false
  for (; j < src.length; j++) {
    const c = src[j]
    if (inS) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inS = false; continue }
    if (c === '"') { inS = true; continue }
    if (c === '{') d++
    else if (c === '}') { d--; if (d === 0) { j++; break } }
  }
  return src.slice(i, j)
}
const normalizer = new Function(grabFn('zrNormalizeOverlayMasks') + '\nreturn zrNormalizeOverlayMasks;')()
{
  const t = Object.fromEntries(KEYS.map((k) => [k, '#c3c1bd']))
  normalizer(t, 'light', 1)
  eqAll('⑤ 实色 hex → 浅色标准值', t, LIGHT)
}
{
  const t = Object.fromEntries(KEYS.map((k) => [k, '#0d1116']))
  normalizer(t, 'dark', 1)
  eqAll('⑤ 实色 hex → 深色标准值', t, DARK)
}
{
  const t = {
    '--dsw-alias-bg-mask-1': 'rgba(245,241,230,0.6)',
    '--dsw-alias-bg-mask-2': 'rgba(245,241,230,0.8)',
    '--dsw-alias-bg-mask-3': 'rgba(245,241,230,0.92)',
    '--dsw-alias-bg-mask-photo': 'rgba(245,241,230,0.4)',
    '--dsw-alias-bg-mask-drop': '#c2bcb1',
  }
  normalizer(t, 'light', 1)
  eqAll('⑤ 旧 rgba（vintage-paper 浓度倒置）也统一重建', t, LIGHT)
}
{
  const t = Object.fromEntries(KEYS.map((k) => [k, '#123456']))
  normalizer(t, 'light', 1.8)
  normalizer(t, 'light', 1.8)
  eqAll('⑤ 幂等：连续两次同参 → 同值', t, {
    '--dsw-alias-bg-mask-1': 'rgba(0,0,0,0.432)',
    '--dsw-alias-bg-mask-2': 'rgba(0,0,0,0.216)',
    '--dsw-alias-bg-mask-3': 'rgba(0,0,0,0.864)',
    '--dsw-alias-bg-mask-photo': 'rgba(0,0,0,1)',
    '--dsw-alias-bg-mask-drop': 'rgba(255,255,255,1)',
  })
}
for (const bad of [undefined, null, 0, -1, NaN, Infinity, 'abc']) {
  const t = Object.fromEntries(KEYS.map((k) => [k, '#c3c1bd']))
  normalizer(t, 'light', bad)
  eqAll('⑤ 非法倍率 ' + String(bad) + ' → 默认 1', t, LIGHT)
}
{
  const t = Object.fromEntries(KEYS.map((k) => [k, '#c3c1bd']))
  normalizer(t, 'light', 0.1)
  eqAll('⑤ 倍率低于下限 0.1 → 夹到 0.4', t, {
    '--dsw-alias-bg-mask-1': 'rgba(0,0,0,0.096)',
    '--dsw-alias-bg-mask-2': 'rgba(0,0,0,0.048)',
    '--dsw-alias-bg-mask-3': 'rgba(0,0,0,0.192)',
    '--dsw-alias-bg-mask-photo': 'rgba(0,0,0,0.352)',
    '--dsw-alias-bg-mask-drop': 'rgba(255,255,255,0.28)',
  })
}
{
  const t = {}
  normalizer(t, 'dark', 1)
  eqAll('⑤ 缺 token 时补齐整套标准值', t, DARK)
}
// 三级弹窗遮罩必须彼此不同（宿主的三级强度信号），不能回到「三级同值」
{
  const a = (s) => { const m = /,([0-9.]+)\)$/.exec(s); return m ? Number(m[1]) : NaN }
  cases.push(['⑤ 浅色三级 24% / 12% / 48% 彼此不同', LIGHT['--dsw-alias-bg-mask-1'] !== LIGHT['--dsw-alias-bg-mask-2'] && a(LIGHT['--dsw-alias-bg-mask-1']) === 0.24 && a(LIGHT['--dsw-alias-bg-mask-2']) === 0.12 && a(LIGHT['--dsw-alias-bg-mask-3']) === 0.48, true])
  cases.push(['⑤ 深色三级 50% / 20% / 48% 彼此不同', DARK['--dsw-alias-bg-mask-1'] !== DARK['--dsw-alias-bg-mask-2'] && a(DARK['--dsw-alias-bg-mask-1']) === 0.5 && a(DARK['--dsw-alias-bg-mask-2']) === 0.2 && a(DARK['--dsw-alias-bg-mask-3']) === 0.48, true])
  cases.push(['⑤ photo 90% 级别近黑暗场（两态 88%）', a(LIGHT['--dsw-alias-bg-mask-photo']) === 0.88 && a(DARK['--dsw-alias-bg-mask-photo']) === 0.88, true])
}

// ---- ⑥ 负向自证：真把归一化调用摘掉、重新走同一条注入路径，值必须退回 hex ----
{
  const CALL = 'zrNormalizeOverlayMasks(tokens, scheme, veilSpec ? veilSpec.veilStrength : 1);'
  const patchedSrc = src.split(CALL).join('/* 自证：关掉遮罩归一化 */')
  cases.push(['⑥ 负向自证：确实能摘掉归一化调用', patchedSrc !== src, true])
  const tmp = join(root, 'scripts', '.tmp-client-mask-nonorm.js')
  writeFileSync(tmp, patchedSrc)
  try {
    const css = zrCaptureInjectedCss(tmp, ZR_CSS_FIXTURES.base)
    const val = readMasks(css)['--dsw-alias-bg-mask-1']
    cases.push(['⑥ 负向自证：关掉归一化后 mask-1 退回实色 hex', /^#[0-9a-f]{6}$/i.test(val || ''), true])
    cases.push(['⑥ 负向自证：退回的正是 themes.mjs 里那个实色', val,
      String(THEMES.zhuoer.light['--dsw-alias-bg-mask-1']).trim()])
    const old = readMasks(css)
    cases.push(['⑥ 负向自证：关掉后五个 token 全是实色（没有一个带 alpha）',
      KEYS.every((k) => /^#[0-9a-f]{6}$/i.test(old[k] || '')), true])
  } finally {
    rmSync(tmp, { force: true })
  }
}

let pass = 0
for (const [name, got, want] of cases) {
  assert.equal(got, want, name)
  pass++
}
console.log('OK    遮罩层半透明：24 组内置主题 + 6 fixture + 自定义/浓度/autoDark + 语义 + 负向自证，共 ' + pass + ' 例通过')
