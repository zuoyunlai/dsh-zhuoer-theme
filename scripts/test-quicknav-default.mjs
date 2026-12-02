#!/usr/bin/env node
/**
 * 右侧导航默认档的无头测试：zrQuicknavDecode(v, hasStore)（2026-12-02 评审 D3 / 核实 V6）。
 * 从 client.js 抠出真实实现来跑（与 test-persist.mjs 同一手法），不复制、不重写。
 *
 * 测的是一条会静默伤到既有用户的边界：
 *   新装默认 'off'，但**老存档**（有存档、从未存过 quicknav 键、一直吃旧默认 'three'）
 *   升级后必须仍是 'three'——否则右侧导航栏无声消失，等于插件替用户改了外观。
 *   作者 0.6.28 对底图来源立过同一原则：改用户可见外观的迁移必须由用户拍板。
 *
 * 用法：node scripts/test-quicknav-default.mjs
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

const dec = new Function('return (' + grabFn('zrQuicknavDecode') + ')')()

let n = 0
const ok = (name, got, want) => {
  assert.equal(got, want, name + '：got ' + JSON.stringify(got) + ' want ' + JSON.stringify(want))
  n++; console.log('ok    ' + name + ' → ' + JSON.stringify(got))
}

// ---- 新装（无存档）----
ok('新装、键缺失 → off', dec(undefined, false), 'off')
ok('新装、键为 null → off', dec(null, false), 'off')

// ---- 老存档（有存档、从未存过该键）：必须保持旧默认 three ----
ok('老存档、键缺失 → three（否则升级后导航栏静默消失）', dec(undefined, true), 'three')
ok('老存档、键为 null → three', dec(null, true), 'three')

// ---- 显式值原样（新老存档都一样）----
for (const has of [true, false]) {
  ok('显式 off（hasStore=' + has + '）→ off', dec('off', has), 'off')
  ok('显式 three（hasStore=' + has + '）→ three', dec('three', has), 'three')
  ok('显式 all（hasStore=' + has + '）→ all', dec('all', has), 'all')
}

// ---- 脏值：不吃旧默认，落新默认（脏值不是「老用户」的证据）----
ok('脏值 on → off', dec('on', true), 'off')
ok('脏值空串 → off', dec('', true), 'off')
ok('原型链名字 toString → off（不走 hasOwnProperty 之外的判断）', dec('toString', false), 'off')

// ---- hasStore 的真值判定只认 true ----
ok('hasStore 传 1（非严格 true）→ 按无存档处理', dec(undefined, 1), 'off')

// ---- 源码层面的反向断言：readPref 必须调用纯函数，而不是再写一遍三目 ----
const readPrefSrc = grabFn('readPref')
assert.ok(/zrQuicknavDecode\(p\.quicknav,\s*!!raw\)/.test(readPrefSrc), 'readPref 必须经 zrQuicknavDecode(p.quicknav, !!raw) 解码')
assert.ok(!/p\.quicknav === 'off' \|\| p\.quicknav === 'all' \? p\.quicknav : 'three'/.test(readPrefSrc), 'readPref 不许残留旧的内联三目')
n++; console.log('ok    readPref 经纯函数解码、旧内联三目已删')

// ---- defaultPref 的默认值也要跟着改（catch 分支走的是它）----
const defSrc = grabFn('defaultPref')
assert.ok(/quicknav:\s*'off'/.test(defSrc), "defaultPref().quicknav 必须是 'off'")
assert.ok(!/quicknav:\s*'three'/.test(defSrc), "defaultPref().quicknav 不许还是 'three'")
n++; console.log("ok    defaultPref().quicknav = 'off'")

console.log('OK    右侧导航默认档：' + n + ' 条断言全过（新装 off / 老存档无键 three / 显式值原样 / 脏值 off / readPref 与 defaultPref 同步）')
