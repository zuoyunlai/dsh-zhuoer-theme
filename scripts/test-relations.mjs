#!/usr/bin/env node
/**
 * 关系档位（0.7.9：surfaceSep / veilStrength）的合法化与往返。
 *
 * 为什么单测这两个数：它们是**按主题存**的数值，读盘时全都要过 sanitizeCustomSpec。
 *   1) 缺省值不是 1 → 所有老存档升级后悄悄变样（「不调就与 base 逐字节相同」这条性质就破了）；
 *   2) 越界值被照抄 → 派生会算出比设计区间更极端的层次（0.4×–2× 之外没人验过对比度）。
 * 两条都是「肉眼不一定看得出来、但会一直错」的破坏，只能靠断言守。
 *
 * 从 client.js 抠真实实现来跑（同 test-derive 的手法），不复制不重写。
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const src = readFileSync(join(root, 'client.js'), 'utf8')
const { THEMES, THEME_IDS } = await import(pathToFileURL(join(root, 'themes.mjs')).href)

const grabFn = (name) => {
  const i = src.indexOf('function ' + name + '(')
  if (i < 0) throw new Error('找不到 function ' + name)
  const open = src.indexOf('{', i)
  let depth = 0
  let j = open
  let inS = false
  let esc = false
  for (; j < src.length; j++) {
    const c = src[j]
    if (inS) {
      if (esc) esc = false
      else if (c === '\\') esc = true
      else if (c === '"') inS = false
      continue
    }
    if (c === '"') { inS = true; continue }
    if (c === '{') depth++
    else if (c === '}') { depth--; if (depth === 0) { j++; break } }
  }
  return src.slice(i, j)
}

const start = src.indexOf('// #region derive')
const end = src.indexOf('// #endregion derive')
if (start < 0 || end < 0) throw new Error('client.js 里找不到 #region derive 标记')
const helpers = ['hexHsl', 'hslHex', 'zrLin', 'parseHexColor', 'toHexColor', 'zrHexLum', 'zrRatio', 'zrContrast']
  .map(grabFn).join('\n')
const api = new Function('THEMES', 'THEME_IDS',
  helpers + '\n' + src.slice(start, end) + '\n' +
  grabFn('sanitizeCustomSpec') + '\n' +
  'return { buildCustomTokens, sanitizeCustomSpec, hexHsl };')(THEMES, THEME_IDS)
const { buildCustomTokens, sanitizeCustomSpec, hexHsl } = api

const results = []
const ok = (name, cond, detail) => {
  results.push({ name, pass: !!cond, detail })
  if (!cond) process.exitCode = 1
}
const spec = (extra) => Object.assign({
  id: 'crel1',
  label: 'rel',
  base: 'dash',
  light: { '--dsw-alias-bg-base': '#eef4fa' },
  dark: { '--dsw-alias-bg-base': '#211d1b' },
}, extra || {})

// 1) 缺省：老存档里没有这两项 → 必须是 1（与改动前逐字节相同）
const bare = sanitizeCustomSpec(spec())
ok('缺省即 1：老存档读进来不会被改成别的值',
  bare.surfaceSep === 1 && bare.veilStrength === 1,
  'surfaceSep=' + bare.surfaceSep + ' veilStrength=' + bare.veilStrength)

// 2) 合法值原样保留（含两端 0.4 / 2）
const kept = ['0.4', '0.6', '1.4', '2'].map((v) => {
  const n = Number(v)
  const s = sanitizeCustomSpec(spec({ surfaceSep: n, veilStrength: n }))
  return s.surfaceSep === n && s.veilStrength === n
})
ok('合法值（0.4–2，含两端）原样保留', kept.every(Boolean), kept.map((x, i) => ['0.4', '0.6', '1.4', '2'][i] + '=' + kept[i]).join(' '))

// 3) 越界/非法 → 回落 1（不是夹到边界：越界说明这份存档不可信，夹到 2× 会放大它）
const bad = [
  ['0.39', sanitizeCustomSpec(spec({ surfaceSep: 0.39 })).surfaceSep],
  ['2.01', sanitizeCustomSpec(spec({ veilStrength: 2.01 })).veilStrength],
  ['3', sanitizeCustomSpec(spec({ surfaceSep: 3 })).surfaceSep],
  ['字符串 "1.4"', sanitizeCustomSpec(spec({ surfaceSep: '1.4' })).surfaceSep],
  ['NaN', sanitizeCustomSpec(spec({ veilStrength: NaN })).veilStrength],
]
ok('越界与非法类型一律回落 1', bad.every((x) => x[1] === 1), bad.map((x) => x[0] + '→' + x[1]).join(' '))

// 4) 往返：合法值经 sanitize 后再派生，与直接派生逐 token 相同（档位必须真的进到引擎里）
const raw = spec({ surfaceSep: 1.4, veilStrength: 0.6 })
const viaSanitize = sanitizeCustomSpec(raw)
const miss = []
for (const scheme of ['light', 'dark']) {
  const a = buildCustomTokens(raw, scheme)
  const b = buildCustomTokens(viaSanitize, scheme)
  for (const k of Object.keys(a)) if (String(a[k]) !== String(b[k])) miss.push(scheme + ':' + k)
}
ok('往返：sanitize 后的档位与直接派生的结果逐 token 相同', miss.length === 0,
  miss.length ? miss.slice(0, 5).join(', ') : '两套方案全部一致')

// 5) 档位真的生效（否则上面那条「相同」只是都没生效）：1.4× 的层次必须比 1× 更分得开
const sepAt = (k) => {
  const out = buildCustomTokens(spec({ surfaceSep: k }), 'dark')
  return Number(hexHsl(out['--dsw-alias-bg-layer-2'])[2]) - Number(hexHsl(out['--dsw-alias-bg-base'])[2])
}
ok('档位生效：1.4× 的层间差大于 1×', sepAt(1.4) > sepAt(1) + 1e-6,
  '1×=' + sepAt(1).toFixed(3) + ' 1.4×=' + sepAt(1.4).toFixed(3))

for (const r of results) console.log((r.pass ? 'PASS  ' : 'FAIL  ') + r.name + '  —  ' + r.detail)
console.log(results.every((r) => r.pass) ? '\nALL PASS' : '\n有失败项')
