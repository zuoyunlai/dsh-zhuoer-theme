#!/usr/bin/env node
/**
 * 文档选区（PDF 选中文字）必须半透明的回归（2026-12-14，issue #5）。
 *
 * 守的是什么：宿主对 --dsw-alias-bg-document-selection 的契约是**半透明覆盖层**
 * （明暗两态都写成 color-mix(blue-500 40%, transparent)）。PDF 预览把页面画在 canvas 上，
 * DOM 里只叠一层**文字透明**的选区层：
 *     .text ::selection{background:var(--dsw-alias-bg-document-selection);color:#0000}
 * 所以选区一旦不透明，就把画布上的正文整块盖住 —— 选中即失明。
 * 我们 24 组主题都把它写成实色、且注入走 `!important`，于是压过宿主 → 装主题后 PDF 选区变实心块。
 *
 * 症状的特征：不报错、不白屏，只在「PDF 里拖选文字」这一种操作下可见，
 * 静态门（token 存在性、对比度账本）全都不会响 —— 所以必须有这条针对性用例。
 *
 * 分四段：
 *   ① 真实注入 CSS（adapter 走仓库自己那道门的注入路径）里，这个 token 必须是 rgba，不能是 hex；
 *   ② 六个 fixture 都要满足（不同主题/明暗/玻璃分支）；
 *   ③ 归一化函数本身的语义：已是半透明不动、品牌色缺失则删掉 token（交还宿主）、非 hex 也删；
 *   ④ 可读性地板：24 组品牌色压在白底黑字 PDF 上，被选区盖过的正文对比度必须 ≥ 4.5。
 * 另配负向自证：把归一化关掉后，① 必须判红。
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

const KEY = '--dsw-alias-bg-document-selection'
const cases = []

// ---- ① 真实注入 CSS：必须是 rgba ----
{
  const css = zrCaptureInjectedCss(clientPath, ZR_CSS_FIXTURES.base)
  const m = new RegExp(KEY.replace(/[-]/g, '\\-') + ':([^;!}]+)').exec(css)
  assert.ok(m, '注入 CSS 里必须能找到 ' + KEY)
  const val = m[1].trim()
  cases.push(['注入值是 rgba（不是 hex）', /^rgba\(/.test(val), true])
  cases.push(['alpha 是 0.4（与宿主契约一致）', /,0\.4\)$/.test(val), true])
  // zhuoer/light 的品牌色 #bd4531 → rgba(189,69,49,0.4)
  cases.push(['取自当前主题的品牌色', val, 'rgba(189,69,49,0.4)'])
}

// ---- ② 六个 fixture 全覆盖 ----
for (const name of Object.keys(ZR_CSS_FIXTURES)) {
  const css = zrCaptureInjectedCss(clientPath, ZR_CSS_FIXTURES[name])
  const m = new RegExp(KEY.replace(/[-]/g, '\\-') + ':([^;!}]+)').exec(css)
  cases.push([name + ' fixture 的选区是半透明', !!(m && /^rgba\(/.test(m[1].trim())), true])
}

// ---- ③ 归一化函数语义（从产物里抠真实实现） ----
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
const normalizer = new Function(grabFn('zrNormalizeDocumentSelection') + '\nreturn zrNormalizeDocumentSelection;')()
{
  const t = { [KEY]: '#dce6eb', '--dsw-alias-brand-primary': '#4a7fd4' }
  normalizer(t)
  cases.push(['实色 + 品牌色 → 品牌色 40%', t[KEY], 'rgba(74,127,212,0.4)'])
}
{
  const t = { [KEY]: 'rgba(1,2,3,0.25)', '--dsw-alias-brand-primary': '#4a7fd4' }
  normalizer(t)
  cases.push(['已是 rgba → 一个字节都不动', t[KEY], 'rgba(1,2,3,0.25)'])
}
{
  const t = { [KEY]: 'color-mix(in srgb, var(--dsw-static-blue-500) 40%, transparent)', '--dsw-alias-brand-primary': '#4a7fd4' }
  normalizer(t)
  cases.push(['已是 color-mix/transparent → 不动', /color-mix/.test(t[KEY]), true])
}
{
  const t = { [KEY]: '#dce6eb' }
  normalizer(t)
  cases.push(['没有品牌色 → 删掉 token（交还宿主那条半透明蓝）', KEY in t, false])
}
{
  const t = { [KEY]: '#abc', '--dsw-alias-brand-primary': '#4a7fd4' }
  normalizer(t)
  cases.push(['非 6 位 hex（3 位简写）→ 删掉，不猜', KEY in t, false])
}

// ---- ④ 可读性地板：24 组品牌色压在白底黑字 PDF 上 ----
{
  const toRgb = (h) => { const m = String(h || '').trim().match(/^#([0-9a-f]{6})$/i); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null }
  const lum = (c) => { const f = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4) }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2] }
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) }
  const A = 0.4
  const rows = []
  for (const [name, th] of Object.entries(THEMES)) {
    for (const s of ['light', 'dark']) {
      const b = toRgb(th[s] && th[s]['--dsw-alias-brand-primary'])
      if (!b) continue
      const text = b.map((v) => v * A)                    // 画布上的黑字被选区染色
      const bg = b.map((v) => v * A + 255 * (1 - A))      // 白底被选区染色
      rows.push({ key: name + '/' + s, c: ratio(text, bg) })
    }
  }
  const min = Math.min(...rows.map((r) => r.c))
  const low = rows.reduce((a, b) => (a.c <= b.c ? a : b))
  cases.push(['24 组：被选区盖过的正文 ≥ 4.5:1（最低 ' + min.toFixed(2) + ' @' + low.key + '）', min >= 4.5, true])
}

// ---- ⑤ 负向自证：真把归一化调用摘掉、重新走同一条注入路径，值必须退回 hex ----
// 不真的重建产物（测试里调 build 太重），而是把「摘掉调用」的副本写到临时文件，
// 仍然走仓库自己那道注入门 —— 这样证明的是「这条断言确实是靠归一化才绿的」。
{
  const patchedSrc = src.split('zrNormalizeDocumentSelection(tokens);')
    .join('/* 自证：关掉归一化 */')
  cases.push(['负向自证：确实能摘掉归一化调用', patchedSrc !== src, true])

  const tmp = join(root, 'scripts', '.tmp-client-nonorm.js')
  writeFileSync(tmp, patchedSrc)
  try {
    const css = zrCaptureInjectedCss(tmp, ZR_CSS_FIXTURES.base)
    const m = new RegExp(KEY.replace(/[-]/g, '\\-') + ':([^;!}]+)').exec(css)
    const val = m ? m[1].trim() : ''
    cases.push(['负向自证：关掉归一化后注入值退回实色 hex', /^#[0-9a-f]{6}$/i.test(val), true])
    cases.push(['负向自证：退回的正是 themes.mjs 里那个实色', val,
      String(THEMES.zhuoer.light[KEY]).trim()])
  } finally {
    rmSync(tmp, { force: true })
  }
}

let pass = 0
for (const [name, got, want] of cases) {
  assert.equal(got, want, name)
  pass++
}
console.log('OK    文档选区半透明：注入值 6 fixture + 语义 5 例 + 可读性地板 + 自证，共 ' + pass + ' 例通过')
