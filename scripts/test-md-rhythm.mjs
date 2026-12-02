#!/usr/bin/env node
/**
 * Markdown 排版节奏「行高 / 段距」两轴解码的无头测试（0.7.11 解耦）。
 * 从 client.js 抓 zrMdRhythm 的真实实现来跑。
 *
 * 为什么必须测：解耦把一档拆成两条轴，最容易出的错是「对角线漂移」——
 * 旧存档只有一个 mdDensity，迁移后视觉必须一动不动；而两轴各自的最大/最小值
 * 也必须原样等于解耦前三档里的数字，否则用户升上来会发现节奏整体变了。
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import assert from 'node:assert/strict'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'client.js'), 'utf8')
const grabFn = (name) => {
  const i = src.indexOf('function ' + name + '(')
  if (i < 0) throw new Error('找不到 function ' + name)
  const open = src.indexOf('{', i)
  let depth = 0, j = open, inS = false, esc = false
  for (; j < src.length; j++) {
    const c = src[j]
    if (inS) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inS = false; continue }
    if (c === '"') { inS = true; continue }
    if (c === '{') depth++
    else if (c === '}') { depth--; if (depth === 0) { j++; break } }
  }
  return src.slice(i, j)
}
const zrMdRhythm = new Function('', grabFn('zrMdRhythm') + '\nreturn zrMdRhythm;')()
const pick = (o) => ({ lh: o.lh, p: o.p, gap: o.gap, pad: o.pad })

// 解耦前三档的全部数字（1.5/0.45/0.2/10 …），逐字段对齐
const LEGACY = {
  compact: { lh: 1.5, p: 0.45, gap: 0.2, pad: 10 },
  normal: { lh: 1.7, p: 0.7, gap: 0.4, pad: 12 },
  roomy: { lh: 1.9, p: 1.0, gap: 0.6, pad: 14 },
}

let n = 0
const ok = (name, fn) => { fn(); n++; console.log('ok    ' + name) }

ok('三条对角线：两轴取同一档时，输出与解耦前逐字段相同', () => {
  for (const k of Object.keys(LEGACY)) {
    const got = pick(zrMdRhythm({ mdLineHeight: k, mdParaGap: k }))
    assert.deepEqual(got, LEGACY[k], k + ' 漂移了：' + JSON.stringify(got))
  }
})

ok('旧存档迁移：只有 mdDensity 时，两条轴都按它落地', () => {
  for (const k of Object.keys(LEGACY)) {
    assert.deepEqual(pick(zrMdRhythm({ mdDensity: k })), LEGACY[k], 'mdDensity=' + k + ' 迁移错了')
  }
  assert.deepEqual(pick(zrMdRhythm({})), LEGACY.normal, '空 pref 应等于 normal')
})

ok('两轴真的独立：行高舒展 + 段距紧凑，互不污染', () => {
  const a = pick(zrMdRhythm({ mdLineHeight: 'roomy', mdParaGap: 'compact' }))
  assert.deepEqual(a, { lh: 1.9, p: 0.45, gap: 0.2, pad: 10 })
  const b = pick(zrMdRhythm({ mdLineHeight: 'compact', mdParaGap: 'roomy' }))
  assert.deepEqual(b, { lh: 1.5, p: 1.0, gap: 0.6, pad: 14 })
})

ok('新键优先于旧档：只迁移「没写」的那一轴', () => {
  const got = pick(zrMdRhythm({ mdDensity: 'roomy', mdLineHeight: 'compact' }))
  assert.deepEqual(got, { lh: 1.5, p: 1.0, gap: 0.6, pad: 14 })
  const got2 = pick(zrMdRhythm({ mdDensity: 'compact', mdParaGap: 'roomy' }))
  assert.deepEqual(got2, { lh: 1.5, p: 1.0, gap: 0.6, pad: 14 })
})

ok('脏值退回 normal，不被当成迁移信号', () => {
  assert.deepEqual(pick(zrMdRhythm({ mdLineHeight: 'bogus', mdParaGap: 'bogus' })), LEGACY.normal)
  assert.deepEqual(pick(zrMdRhythm({ mdLineHeight: 42 })), LEGACY.normal)
  // 原型链上的名字不能被当成档位（'toString' in {} 为真，hasOwnProperty 为假）
  assert.deepEqual(pick(zrMdRhythm({ mdLineHeight: 'toString', mdParaGap: 'constructor' })), LEGACY.normal)
})

ok('非法入参不抛错：null / undefined / 字符串', () => {
  for (const v of [null, undefined, 'roomy', 0]) {
    assert.deepEqual(pick(zrMdRhythm(v)), LEGACY.normal, 'input=' + String(v))
  }
})

ok('返回形状齐全（面板与诊断会读 lhKey / gapKey）', () => {
  const r = zrMdRhythm({ mdLineHeight: 'roomy', mdParaGap: 'compact' })
  assert.equal(r.lhKey, 'roomy')
  assert.equal(r.gapKey, 'compact')
  for (const k of ['lh', 'p', 'gap', 'pad']) {
    assert.equal(typeof r[k], 'number', k + ' 不是数字')
    assert.ok(isFinite(r[k]), k + ' 不是有限数')
  }
})

ok('段距轴同时管列表/引用/表格的间距与内边距（gap 与 pad 跟着它走）', () => {
  const c = zrMdRhythm({ mdParaGap: 'compact' })
  const r = zrMdRhythm({ mdParaGap: 'roomy' })
  assert.ok(c.gap < r.gap && c.pad < r.pad, 'gap/pad 必须随段距同向变化')
  const lhOnly = zrMdRhythm({ mdLineHeight: 'roomy' })
  assert.equal(lhOnly.lh, LEGACY.roomy.lh, '行高轴没生效')
  assert.deepEqual({ p: lhOnly.p, gap: lhOnly.gap, pad: lhOnly.pad },
    { p: LEGACY.normal.p, gap: LEGACY.normal.gap, pad: LEGACY.normal.pad },
    '只调行高不该动 gap/pad')
})

console.log('')
console.log('OK    Markdown 排版节奏两轴：' + n + ' 例通过')
