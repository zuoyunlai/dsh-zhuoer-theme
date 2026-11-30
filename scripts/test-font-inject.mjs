#!/usr/bin/env node
/**
 * 字体族名注入面回归用例（2026-11-30，来源 docs/audit-2026-11-30.md · P1-1）。
 *
 * 背景：自定义主题的 token 值有 hex 白名单、键名有白名单，**字体族名原先只裁长度**。
 * 它最终被 `swapFamily` 拼进 `importantDecls` 生成的样式表文本（`styleEl.textContent`），
 * 所以 `Arial}html{display:none}` 能提前闭合声明所在的规则块，生成一条真规则。
 * SECURITY.md 当时写的是「插件从不把这些值拼进 <style> 文本」，正相反。
 *
 * 这条用例钉两件事：
 *   1) 净化后**不可能**再带出 { } ; < > \ 这些能改变声明结构的字符；
 *   2) 净化不误伤 —— 中英文族名、逗号分隔、常见连字符都要留着。
 * 从 client.js 抠真实实现来跑（同 test-relations 的手法），不复制不重写。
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
if (start < 0 || end < 0) {
  console.error('FAIL  client.js 里找不到 #region derive 标记')
  process.exit(1)
}
const helpers = ['hexHsl', 'hslHex', 'zrLin', 'parseHexColor', 'toHexColor', 'zrHexLum', 'zrRatio', 'zrContrast']
  .map(grabFn).join('\n')
const api = new Function('THEMES', 'THEME_IDS',
  helpers + '\n' + src.slice(start, end) + '\n' + grabFn('sanitizeCustomSpec') + '\n' +
  'return { sanitizeCustomSpec };')(THEMES, THEME_IDS)
const sanitize = api.sanitizeCustomSpec
// swapFamily 内部有 `/".../"` 这种带双引号的正则，朴素的引号扫描器会在这里失衡，
// 所以按「函数起点 → 下一个 4 空格缩进的闭合花括号」切片。
const sw0 = src.indexOf('function swapFamily(')
const sw1 = sw0 < 0 ? -1 : src.indexOf('\n    }\n', sw0)
if (sw0 < 0 || sw1 < 0) {
  console.error('FAIL  找不到 function swapFamily（判据被改名或删掉了）')
  process.exit(1)
}
const swapFamily = new Function(src.slice(sw0, sw1 + 7) + '\nreturn swapFamily;')()

let bad = 0
const ok = (name, cond, extra) => {
  if (cond) { console.log('  OK   ' + name); return }
  bad++
  console.error('  FAIL ' + name + (extra !== undefined ? ' —— ' + extra : ''))
}
const spec = (font) => ({ id: 'cinj', label: 'inj', base: 'zhuoer', dark: {}, light: {}, font })
const body = (v) => sanitize(spec(v)).font.body
const DANGER = /[{}\u003b<>\\\u0000-\u001f\u007f]/

// ---- 1) 结构字符一个都不许漏 ----
const payloads = [
  'Arial}html{display:none}',
  'Arial;color:red',
  'Arial\\75 rl',
  'Arial<x>',
  'Arial\nbody{background:url(//evil)}',
  'Arial\u0000}',
]
for (const p of payloads) {
  const out = body({ body: p })
  ok('净化后不含结构字符：' + JSON.stringify(p), !DANGER.test(out), JSON.stringify(out))
}

// ---- 2) 不误伤 ----
ok('保留引号里的真实族名', String(body({ body: '"Instrument Sans", -apple-system, sans-serif' })).indexOf('Instrument Sans') === 0,
  JSON.stringify(body({ body: '"Instrument Sans", -apple-system, sans-serif' })))
ok('保留逗号与连字符', body({ body: 'Zhuoer-Kai SC, sans-serif' }).indexOf('Zhuoer-Kai SC, sans-serif') === 0)
ok('保留中文族名', body({ body: '思源宋体, serif' }).indexOf('思源宋体') === 0)
ok('空对象 → 空串', body({}) === '' && body(undefined) === '')
ok('非字符串 → 空串', body({ body: 42 }) === '' && body({ body: null }) === '')
ok('长度上限 80', body({ body: 'A'.repeat(200) }).length === 80, String(body({ body: 'A'.repeat(200) }).length))
ok('chat 走同一套净化', sanitize(spec({ chat: 'X}body{}' })).font.chat === 'Xbody')

// ---- 3) swapFamily 是第二道闸 ----
const real = '600 14px/1.5 "Instrument Sans", sans-serif'
const out = swapFamily(real, 'Arial}html{display:none}')
ok('swapFamily 同时抹掉 } 与 {', out.indexOf('}') === -1 && out.indexOf('{') === -1, JSON.stringify(out))
ok('swapFamily 输出不含任何结构字符', !DANGER.test(out), JSON.stringify(out))
ok('swapFamily 保留前缀（字号/行高）', out.indexOf('600 14px/1.5 ') === 0, JSON.stringify(out))
ok('swapFamily 对正常栈不误伤', swapFamily(real, 'Arial, sans-serif').indexOf('Arial, sans-serif') > 0)

if (bad) {
  console.error('FAIL  字体注入面：' + bad + ' 项断言未过')
  process.exitCode = 1
} else {
  console.log('OK    字体注入面：结构字符归零 / 中英文族名不误伤 / swapFamily 第二道闸，全部断言通过')
}
