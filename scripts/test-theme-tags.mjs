#!/usr/bin/env node
/**
 * 主题色温标签的无头测试：zrTempTag(tk)（2026-12-02 评审 D5 / 修订 R-09）。
 * 从 client.js 抠出真实实现来跑（与 test-persist.mjs 同一手法），不复制、不重写。
 *
 * 测的是两件曾经会咬人的事：
 *   1) 标签是**从主题自己的品牌色现算**的，不是手写元数据——所以它不可能和实际颜色脱节；
 *   2) 颜色认不出时给空串而不是抛错——卡片渲染不能因为算标签失败。
 *
 * 用法：node scripts/test-theme-tags.mjs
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
// zrTempTag 依赖同作用域的 hexHsl（再往下是 parseHexColor）。
// new Function 沙箱里没有这些，所以把**整条依赖链一起抽出来，在同一作用域里求值**——
// 测的仍是 client.js 里那份真实现，不是副本。
const DEPS = ['parseHexColor', 'hexHsl', 'zrTempTag']
const tag = new Function(DEPS.map(grabFn).join('\n') + '\nreturn zrTempTag;')()

let n = 0
const ok = (name, fn) => { fn(); n++; console.log('ok    ' + name) }
const tk = (brand) => ({ '--dsw-alias-brand-primary': brand })

// ---- 色温判据 ----
ok('饱和度 < 0.12 → 中性（灰白主题）', () => {
  assert.equal(tag(tk('#e8e8e8')), 'neutral')
})
// 这条钉的是**阈值本身**：#8c8e93 的饱和度 ≈ 0.031，落在 0.02 与 0.12 之间。
// 没有它，改阈值（比如 0.12 → 0.02）不会让任何断言变红——12 套内置主题的品牌色
// 饱和度不是 0 就是 > 0.5，中间那段没人管（2026-12-02 第一次负向自证就是这样白做的）。
ok('阈值区间内的低饱和色 → 仍是中性（sat ≈ 0.031）', () => {
  assert.equal(tag(tk('#8c8e93')), 'neutral')
})
ok('红/橙/黄相 → 暖', () => {
  assert.equal(tag(tk('#d13c3c')), 'warm')
  assert.equal(tag(tk('#cf8b4d')), 'warm')
  assert.equal(tag(tk('#ffc233')), 'warm')
})
ok('绿/蓝/紫相 → 冷', () => {
  assert.equal(tag(tk('#4ade80')), 'cool')
  assert.equal(tag(tk('#5ab6d8')), 'cool')
  assert.equal(tag(tk('#8fa8e0')), 'cool')
})
ok('品红（hue ≈ 330）→ 暖', () => {
  assert.equal(tag(tk('#f472b6')), 'warm')
})

// ---- 缺色 / 非法色：给空串，不抛错 ----
ok('品牌色缺失 → 空串', () => {
  assert.equal(tag({}), '')
})
ok('品牌色非法 → 空串', () => {
  assert.equal(tag(tk('not-a-color')), '')
})
ok('输入不是对象 → 空串，不抛错', () => {
  assert.equal(tag(null), '')
  assert.equal(tag(undefined), '')
  assert.equal(tag('x'), '')
})

// ---- 12 套内置主题实际分类（防止改色后分类悄悄变了）----
const { THEMES } = await import(new URL('../themes.mjs', import.meta.url).href)
ok('12 套内置主题的色温分类符合预期', () => {
  const expect = {
    zhuoer: 'warm', absolutely: 'warm', beacon: 'warm', crt: 'neutral',
    dash: 'warm', knot: 'warm', manuscript: 'cool', miami: 'warm',
    phosphor: 'cool', rose: 'warm', tide: 'cool', 'vintage-paper': 'warm',
  }
  for (const id of Object.keys(expect)) {
    const t = THEMES[id]
    assert.ok(t && t.dark && t.light, id + ' 缺 token')
    assert.equal(tag(t.dark), expect[id], id + ' 暗档色温分类变了')
    assert.equal(tag(t.light), expect[id], id + ' 浅档色温分类变了')
  }
  const warm = Object.keys(expect).filter((k) => expect[k] === 'warm').length
  const cool = Object.keys(expect).filter((k) => expect[k] === 'cool').length
  assert.equal(warm, 8, '暖色应为 8 套')
  assert.equal(cool, 3, '冷色应为 3 套')
})

console.log('OK    主题色温标签：' + n + ' 条断言全过（色温判据 / 阈值钉住 / 缺色降级 / 12 套内置分类）')
