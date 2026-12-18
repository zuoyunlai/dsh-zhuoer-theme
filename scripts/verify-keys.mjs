#!/usr/bin/env node
/**
 * 词典门：t('…') 用到的键必须在 zh/en 两套词典里都存在，且占位符两边一致。
 *
 * 为什么需要它：文案门（verify:text）只比「渲染出来的面板」，编辑器抽屉、错误提示这类
 * 要交互才出现的文案根本进不了快照——键漏了、占位符写错了，两道门都不会红。
 * 这道门是静态的：扫源码里的 t('…')，对 I18N 的键集合，零渲染、零浏览器。
 *
 * 判据：
 *   1. 代码里用到的每个键，zh 与 en 都必须有（缺一即红）；
 *   2. 同一个键，两边的占位符集合必须相同（{n} vs {count} 这种事故直接红）；
 *   3. 词典里有、代码里没用到的键 → 只提示，不判红（可能有动态拼键）。
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = join(root, 'src')
const dictPath = join(srcDir, '05-i18n.js')
const raw = readFileSync(dictPath, 'utf8')

// 紧凑格式：I18N_KEYS = [...], I18N_ZH = [...], I18N_EN = [...]
// 旧格式：I18N = { zh: { ... }, en: { ... } }
let zh, en

const keysMatch = raw.match(/const I18N_KEYS\s*=\s*(\[[^\]]+\])/)
if (keysMatch) {
  // 紧凑格式
  const keys = JSON.parse(keysMatch[1])
  const zhMatch = raw.match(/const I18N_ZH\s*=\s*(\[[^\]]*\])/)
  const enMatch = raw.match(/const I18N_EN\s*=\s*(\[[^\]]*\])/)
  if (!zhMatch || !enMatch) {
    console.error('FAIL  紧凑格式缺 I18N_ZH 或 I18N_EN')
    process.exit(1)
  }
  const zhValues = JSON.parse(zhMatch[1])
  const enValues = JSON.parse(enMatch[1])
  zh = new Map()
  en = new Map()
  keys.forEach((k, i) => {
    zh.set(k, zhValues[i] || '')
    en.set(k, enValues[i] || '')
  })
} else {
  // 旧格式（兜底）
  const enAt = raw.indexOf('en: {')
  if (enAt < 0) { console.error('FAIL  词典里找不到 en 段'); process.exit(1) }
  const zhPart = raw.slice(0, enAt)
  const enPart = raw.slice(enAt)
  function parse(part) {
    const out = new Map()
    const re = /^\s*'([^']+)':\s*('(?:[^'\\]|\\.)*')/gm
    let m
    while ((m = re.exec(part))) {
      let v = m[2].slice(1, -1)
      try { v = JSON.parse('"' + v.replace(/\\'/g, "'").replace(/"/g, '\\"') + '"') } catch (e) { /* keep raw */ }
      out.set(m[1], v)
    }
    return out
  }
  zh = parse(zhPart)
  en = parse(enPart)
}

const used = new Map()
// t('前缀.' + 变量) 这种动态拼键：静态只看到 '前缀.'，不能当缺键判红，
// 但要求「该前缀下确实有一族词条，且每个词条的占位符两侧一致」——比放行更严。
const dynPrefix = new Map()
for (const f of readdirSync(srcDir).filter((x) => x.endsWith('.js'))) {
  if (f === '05-i18n.js') continue
  const code = readFileSync(join(srcDir, f), 'utf8')
  const dyn = /(?<![\w$.])t\(\s*'([A-Za-z0-9_.-]+)\.'\s*\+/g
  let dm
  while ((dm = dyn.exec(code))) dynPrefix.set(dm[1] + '.', f)
  // ① 先拼进变量再 t(key)：const key = 'tok.' + slug（22-editor.js 的 zrTokenNote）
  const assigned = /(?:const|let|var)\s+[\w$]+\s*=\s*'([A-Za-z0-9_.-]+)\.'\s*\+/g
  let am
  while ((am = assigned.exec(code))) dynPrefix.set(am[1] + '.', f)
  // ② 模板字符串：t(`panel.tag.${id}`)
  const templ = /(?<![\w$.])t\(\s*`([A-Za-z0-9_.-]+)\.\$\{/g
  let tm
  while ((tm = templ.exec(code))) dynPrefix.set(tm[1] + '.', f)
  const re = /(?<![\w$.])t\(\s*'([^']+)'/g
  let m
  while ((m = re.exec(code))) {
    if (!/^[A-Za-z0-9_.-]+$/.test(m[1])) continue
    if (m[1].endsWith('.')) continue // 动态前缀，交给下面单独校验
    used.set(m[1], f)
  }
  // 另一条注册面：loc.register(NS, { en: { 'k': DICT.en['k'] } })。
  // 这里没有 t('…') 调用，但键确实被用到；不认这种写法会误报「词典里没用到的键」。
  const passthrough = /DICT\.(?:en|zh)\[\s*'([^']+)'\s*\]/g
  let pm
  while ((pm = passthrough.exec(code))) {
    if (!/^[A-Za-z0-9_.-]+$/.test(pm[1])) continue
    used.set(pm[1], f)
  }
}

const ph = (s) => {
  const set = new Set()
  const re = /\{([a-zA-Z0-9_]+)\}/g
  let m
  while ((m = re.exec(s))) set.add(m[1])
  return [...set].sort().join(',')
}

let bad = 0
for (const [k, file] of used) {
  const a = zh.get(k), b = en.get(k)
  if (a === undefined || b === undefined) {
    console.error('FAIL  键 ' + k + '（' + file + '）缺 ' + (a === undefined ? 'zh' : '') + (a === undefined && b === undefined ? ' 与 ' : '') + (b === undefined ? 'en' : ''))
    bad++
    continue
  }
  if (ph(a) !== ph(b)) {
    console.error('FAIL  键 ' + k + ' 占位符不一致：zh{' + ph(a) + '} en{' + ph(b) + '}')
    bad++
  }
}

for (const [prefix, file] of dynPrefix) {
  const fam = [...zh.keys()].filter((k) => k.startsWith(prefix))
  if (!fam.length) { console.error('FAIL  动态前缀 ' + prefix + '（' + file + '）在词典里没有任何词条'); bad++; continue }
  for (const k of fam) {
    if (!en.has(k)) { console.error('FAIL  动态前缀 ' + prefix + ' 的词条 ' + k + ' 缺 en'); bad++; continue }
    if (ph(zh.get(k)) !== ph(en.get(k))) { console.error('FAIL  词条 ' + k + ' 占位符不一致：zh{' + ph(zh.get(k)) + '} en{' + ph(en.get(k)) + '}'); bad++ }
    used.set(k, file)
  }
  console.log('OK    动态前缀 ' + prefix + '：' + fam.length + ' 条词条，两侧占位符一致')
}

// ③ 键以**字面量**出现在别处（宿主 locale 注册用的键数组、分组表这类间接引用）。
// 只认剥掉注释后的代码，避免「注释里提到过」把真死键洗成在用。
const bareCode = []
for (const f of readdirSync(srcDir).filter((x) => x.endsWith('.js'))) {
  if (f === '05-i18n.js') continue
  const code = readFileSync(join(srcDir, f), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:'"])\/\/[^\n]*/g, '$1 ')
  bareCode.push(code)
}
const bare = bareCode.join('\n')
for (const k of zh.keys()) {
  if (used.has(k)) continue
  if (bare.indexOf("'" + k + "'") >= 0) used.set(k, 'literal')
}

// 判据自检（2026-12-18）：下面这些间接引用写法在代码里是**必然存在**的。
// 它们一旦识别不出来，键只会退回「未用」的 WARN，门不会红 —— 等于静默失效。
// 三条判据各钉一个代表：
//   ① 先拼进变量（tok.，22-editor.js 的 zrTokenNote）
//   ② 模板字符串（panel.tag.，21-panel.js 的暖/冷/中性标签）
//   ③ 键以字面量出现在别处（pick.group.* 的分组表、rail.* 的宿主 locale 键数组）
const REQUIRED_DYN = ['tok.', 'panel.tag.']
const REQUIRED_LITERAL = ['pick.group.theme', 'rail.anchorLabel']
const missingDyn = REQUIRED_DYN.filter((k) => !dynPrefix.has(k))
if (missingDyn.length) {
  console.error('FAIL  间接引用判据失效（动态前缀没被识别）：' + missingDyn.join(', '))
  bad++
}
const missingLit = REQUIRED_LITERAL.filter((k) => used.get(k) !== 'literal')
if (missingLit.length) {
  console.error('FAIL  间接引用判据失效（字面量引用没被识别）：' + missingLit.join(', '))
  bad++
}

const unused = [...zh.keys()].filter((k) => !used.has(k))
console.log('用到的键 ' + used.size + ' 个；zh ' + zh.size + ' 条 / en ' + en.size + ' 条')
if (unused.length) console.log('WARN  词典里没用到的键 ' + unused.length + ' 个（不判红）：' + unused.slice(0, 8).join(', '))
if (bad) { console.error('FAIL  ' + bad + ' 处键/占位符问题'); process.exit(1) }
console.log('PASS  键齐全、占位符两侧一致')
