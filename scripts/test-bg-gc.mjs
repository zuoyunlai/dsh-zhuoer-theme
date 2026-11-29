#!/usr/bin/env node
/**
 * 底图回收与启动读入量的无头测试（2026-11-29，评审 M8）。
 *
 * 两个曾经咬人的点：
 *   1) 删主题只删 `bg.key`，不删 `bg.keyLight` —— 而对话生成的主题每套**两张**，
 *      于是每删一套就永久留下 1 张孤儿图（IDB 只增不减）；
 *   2) 启动时把 IDB 里**所有**图全读进内存（每张 data URL 可达 3 MB），
 *      孤儿越多启动越慢、内存越大。
 * 修法：两张都删；启动只读「被引用的」+ 恰好一张孤儿（自愈路径）。
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'client.js'), 'utf8')

const grabFn = (name) => {
  // 两种写法都认：`function f() {}` 与 `const f = function () {}`
  let i = src.indexOf('function ' + name + '(')
  let open = -1
  if (i >= 0) open = src.indexOf('{', i)
  else {
    const alt = src.indexOf('const ' + name + ' = function')
    if (alt >= 0) { i = alt; open = src.indexOf('{', alt) }
  }
  if (i < 0 || open < 0) throw new Error('找不到 ' + name)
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

const zrBgKeysToLoad = new Function('return (' + grabFn('zrBgKeysToLoad') + ')')()
const mkPairs = (keys) => keys.map((k) => [k, 'data:image/png;base64,AAA'])

const cases = []
const set = (...ks) => new Set(ks)

// 1) 只读被引用的，不读孤儿
{
  const pairs = mkPairs(['a', 'b', 'x1', 'x2'])
  const out = zrBgKeysToLoad(pairs, set('a', 'b'))
  cases.push(['只读被引用的两张', out.sort().join(','), 'a,b'])
}

// 2) 恰好一张孤儿 → 读进来（「引用被切没了」的自愈路径）
{
  const out = zrBgKeysToLoad(mkPairs(['a', 'orphan1']), set('a'))
  cases.push(['唯一孤儿要读（自愈）', out.sort().join(','), 'a,orphan1'])
}

// 3) 多张孤儿 → 一张都不读（不能无限吃内存）
{
  const out = zrBgKeysToLoad(mkPairs(['a', 'o1', 'o2', 'o3']), set('a'))
  cases.push(['多张孤儿一张都不读', out.join(','), 'a'])
}

// 4) 没有引用、只有一张孤儿 → 仍然读（首次上传未绑定主题的场景）
{
  const out = zrBgKeysToLoad(mkPairs(['o1']), set())
  cases.push(['零引用 + 唯一孤儿仍读', out.join(','), 'o1'])
}

// 5) 没有引用、多张孤儿 → 不读
{
  const out = zrBgKeysToLoad(mkPairs(['o1', 'o2']), set())
  cases.push(['零引用 + 多孤儿不读', out.length, 0])
}

// 6) 空值/脏值不炸
{
  cases.push(['null pairs 不炸', zrBgKeysToLoad(null, set()).length, 0])
  cases.push(['值缺失的条目跳过', zrBgKeysToLoad([['a', ''], ['b', 'x']], set('a', 'b')).join(','), 'b'])
}

// 7) 源码层：删主题必须同时删 keyLight（两个槽位都出现）
{
  const del = grabFn('deleteCustom')
  cases.push(['删主题遍历 key 与 keyLight', /\['key',\s*'keyLight'\]/.test(del), true])
}

let pass = 0
for (const [name, got, want] of cases) {
  assert.equal(got, want, name)
  pass++
}
console.log('OK    底图回收：读入选择 7 例 + 删除槽位 1 例，共 ' + pass + ' 例通过')
