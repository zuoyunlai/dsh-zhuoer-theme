#!/usr/bin/env node
/**
 * 枚举宿主 app.asar 里官方插件注册的快捷键默认键位。
 *
 * 为什么需要它：官方快捷键服务在注册时**硬失败**于重叠的默认键位
 * （`Conflicting shortcut defaults` 抛错 → 该插件条目 failed → 真机表现为
 *  **整个应用 boot 失败**，2026-11-30 实测过）。所以选键位不能凭感觉。
 *
 * 实现要点（前两版都栽在这上面）：
 *   ① 压缩产物里的字符串是**反引号**而不是引号：`code:\`KeyB\``。
 *      只认 ' 与 " 的正则会漏掉绝大多数条目（本脚本第一版只找到 6/18 条）。
 *   ② 结构是 `shortcuts.register({ id, label, aliases, defaults:{...}, regions, modals, resolve })`，
 *      但不同包有「封装函数」与「直接字面量」两种写法。所以这里不做正则套正则，
 *      而是**配对扫描**：找到 `shortcuts.register(` 后的 `{`，按花括号/字符串状态机配平。
 *   ③ 注释里也会出现这些字样，必须剥注释后再扫（共享件 lib/strip-comments.mjs）。
 *
 * 用法：
 *   node scripts/host-shortcut-keys.mjs [--asar <path>] [--json]
 *
 * 也可以被别的门 import：`enumerateHostShortcutDefaults()` 返回结构化结果。
 */
import { openSync, readSync, closeSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripComments } from './lib/strip-comments.mjs'

const DEFAULT_ASAR = 'D:/Programs/DeepSeek Harness/resources/app.asar'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// ---------------- asar 读取（结构化文件表，不整包进内存） ----------------

function readHeader(asarPath) {
  const fd = openSync(asarPath, 'r')
  try {
    const head = Buffer.alloc(16)
    readSync(fd, head, 0, 16, 0)
    const headerSize = head.readUInt32LE(4)
    const stringSize = head.readUInt32LE(12)
    const jsonBuf = Buffer.alloc(stringSize)
    readSync(fd, jsonBuf, 0, stringSize, 16)
    let base = 8 + headerSize
    if (base % 4 !== 0) base += 4 - (base % 4)
    const json = JSON.parse(jsonBuf.toString('utf8'))
    const flat = []
    const walk = (node, prefix) => {
      if (node.files) {
        for (const [n, c] of Object.entries(node.files)) walk(c, prefix ? prefix + '/' + n : n)
      } else {
        flat.push({
          path: prefix,
          size: node.size == null ? null : Number(node.size),
          offset: node.offset == null ? null : Number(node.offset),
        })
      }
    }
    walk(json, '')
    return { flat, base }
  } finally {
    closeSync(fd)
  }
}

function readEntry(asarPath, base, entry) {
  const fd = openSync(asarPath, 'r')
  try {
    const buf = Buffer.alloc(entry.size)
    readSync(fd, buf, 0, entry.size, base + entry.offset)
    return buf.toString('utf8')
  } finally {
    closeSync(fd)
  }
}

// ---------------- 配对扫描 ----------------

/**
 * 从 `open` 位置（必须是 `{`）开始，配平到对应的 `}`。
 * 状态机：识别 `'` / `"` / `` ` `` 三种字符串、反斜杠转义、以及模板串里的 `${}`。
 * @param {string} text - 已剥注释的代码。
 * @param {number} open - `{` 的下标。
 * @returns {number} 配对 `}` 的下标；配不平返回 -1。
 */
function matchBrace(text, open) {
  if (text[open] !== '{') return -1
  let depth = 0
  let i = open
  let quote = null
  while (i < text.length) {
    const c = text[i]
    if (quote) {
      if (c === '\\') { i += 2; continue }
      if (c === quote) { quote = null; i++; continue }
      i++
      continue
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; i++; continue }
    if (c === '{') { depth++; i++; continue }
    if (c === '}') { depth--; i++; if (depth === 0) return i - 1; continue }
    i++
  }
  return -1
}

/** 去掉字符串包裹（'…' / "…" / `…`）。 */
function unquote(v) {
  const s = String(v || '').trim()
  const q = s[0]
  if ((q === "'" || q === '"' || q === '`') && s.endsWith(q)) return s.slice(1, -1)
  return s
}

/**
 * 解析 defaults 对象里的一个 binding：`{code:KEY,modifiers:[...]}`。
 * @param {string} block - binding 对象文本（含花括号）。
 * @returns {{code: string, modifiers: string[]}|null} 解析结果。
 */
function parseBinding(block) {
  const codeMatch = /\bcode\s*:\s*([^,}]+)/.exec(block)
  if (!codeMatch) return null
  const code = unquote(codeMatch[1])
  if (!/^[A-Za-z0-9]+$/.test(code)) return null
  const modMatch = /\bmodifiers\s*:\s*\[([^\]]*)\]/.exec(block)
  const modifiers = modMatch
    ? modMatch[1].split(',').map((s) => unquote(s)).filter(Boolean)
    : []
  return { code, modifiers }
}

/**
 * 解析 `defaults:{...}` 块，返回 `runtime:platform -> binding`。
 * @param {string} block - defaults 的对象文本（含花括号）。
 * @returns {Record<string, {code: string, modifiers: string[]}>} 按 profile 的键位。
 */
function parseDefaults(block) {
  const out = {}
  // 每个条目形如  "desktop:windows":{code:...,modifiers:[...]}
  const entryRe = /(["'`])([a-z]+:[a-z]+)\1\s*:/g
  let m
  while ((m = entryRe.exec(block)) !== null) {
    const profile = m[2]
    const colon = block.indexOf(':', m.index + m[0].length - 1)
    const braceAt = block.indexOf('{', colon)
    if (braceAt < 0) continue
    const end = matchBrace(block, braceAt)
    if (end < 0) continue
    const binding = parseBinding(block.slice(braceAt, end + 1))
    if (binding) out[profile] = binding
    entryRe.lastIndex = end + 1
  }
  return out
}

/**
 * 在已剥注释的代码里找出所有 `shortcuts.register({...})` 调用。
 * @param {string} code - 剥注释后的代码。
 * @returns {Array<{id: string, defaults: Record<string, {code: string, modifiers: string[]}>}>} 命令。
 */
export function parseShortcutRegistrations(code) {
  const out = []
  const needle = 'shortcuts.register('
  let at = code.indexOf(needle)
  while (at >= 0) {
    const braceAt = code.indexOf('{', at + needle.length)
    if (braceAt >= 0) {
      const end = matchBrace(code, braceAt)
      if (end > braceAt) {
        const block = code.slice(braceAt, end + 1)
        const idMatch = /\bid\s*:\s*([`'"][^`'"]+[`'"])/.exec(block)
        const id = idMatch ? unquote(idMatch[1]) : ''
        const defAt = block.search(/\bdefaults\s*:\s*\{/)
        if (id && defAt >= 0) {
          const openBrace = block.indexOf('{', defAt)
          const closeBrace = matchBrace(block, openBrace)
          if (closeBrace > openBrace) {
            const defaults = parseDefaults(block.slice(openBrace, closeBrace + 1))
            if (Object.keys(defaults).length) out.push({ id, defaults })
          }
        }
        at = code.indexOf(needle, end)
        continue
      }
    }
    at = code.indexOf(needle, at + needle.length)
  }
  return out
}

/**
 * 第二遍：封装函数形态。
 *
 * 有些包不直接把字面量写进 `ctx.shortcuts.register({...})`，而是先定义
 *   const register=(id,label,aliases,code,modifiers,webModifiers,resolve)=>{ … ctx.shortcuts.register({id,…}) }
 * 再逐条调用：
 *   register(`session.search`,()=>t(`…`),[`search sessions`],`KeyK`,[`primary`],[`primary`,`alt`],…)
 *
 * 这种形态里 `{id,label,…}` 是**简写属性**（变量），字面 id 只出现在调用点上。
 * 所以必须单独扫调用点：`id` + `code` + 两组修饰键。
 * 只认字面量（反引号/引号包住的 KeyX / DigitX / 具名键），变量名一律跳过 ——
 * 宁可漏也不能编一个不存在的键位出来。
 *
 * @param {string} code - 剥注释后的代码。
 * @returns {Array<{id: string, defaults: Record<string, {code: string, modifiers: string[]}>}>} 命令。
 */
export function parseWrapperRegistrations(code) {
  const out = []
  const NAMED = 'Slash|Comma|Period|Backslash|Backquote|Minus|Equal|BracketLeft|BracketRight|Semicolon|Quote|Enter|Escape|Space|Tab|Backspace|Delete|ArrowUp|ArrowDown|ArrowLeft|ArrowRight'
  const CODE = `(?:Key[A-Z]|Digit[0-9]|F(?:[1-9]|1[0-9]|2[0-4])|${NAMED})`
  // register(`id`, …(最多 400 字符)… , `Code`, [`mods`], [`mods`]
  const re = new RegExp(
    'register\\(\\s*[`\'"]([a-zA-Z][a-zA-Z0-9.]*)[`\'"]'
    + '[\\s\\S]{0,400}?[`\'"](' + CODE + ')[`\'"]\\s*,\\s*\\[([^\\]]*)\\]\\s*,\\s*\\[([^\\]]*)\\]',
    'g',
  )
  let m
  while ((m = re.exec(code)) !== null) {
    const [, id, codeName, desktopMods, webMods] = m
    const parseMods = (s) => s.split(',').map((x) => unquote(x)).filter(Boolean)
    out.push({
      id,
      defaults: {
        // 封装函数的第 5 参数同时用于 desktop 三个平台（macos/windows/linux），
        // 第 6 参数用于 web 的 macos/windows —— 这是官方包里的固定写法。
        'desktop:macos': { code: codeName, modifiers: parseMods(desktopMods) },
        'desktop:windows': { code: codeName, modifiers: parseMods(desktopMods) },
        'desktop:linux': { code: codeName, modifiers: parseMods(desktopMods) },
        'web:macos': { code: codeName, modifiers: parseMods(webMods) },
        'web:windows': { code: codeName, modifiers: parseMods(webMods) },
      },
    })
  }
  return out
}

/**
 * 枚举宿主所有官方插件声明的快捷键默认键位。
 * @param {string} [asarPath] - app.asar 路径。
 * @returns {Array<{pkg: string, id: string, defaults: Record<string, {code: string, modifiers: string[]}>}>} 命令清单。
 */
export function enumerateHostShortcutDefaults(asarPath = DEFAULT_ASAR) {
  const { flat, base } = readHeader(asarPath)
  // 只扫官方客户端 bundle：这是运行时真正执行的那份。
  const targets = flat.filter((f) => /\/lib\/client\.js$/.test(f.path) && f.size && f.size < 8 * 1024 * 1024)
  const out = []
  for (const entry of targets) {
    let text
    try { text = readEntry(asarPath, base, entry) } catch { continue }
    const code = stripComments(text)
    const found = [...parseShortcutRegistrations(code), ...parseWrapperRegistrations(code)]
    if (!found.length) continue
    const pkg = entry.path.replace(/^dsh\/node_modules\//, '').replace(/\/lib\/client\.js$/, '')
      .replace('@deepseek-ai/dsh-client-', '').replace('@deepseek-ai/', '')
    for (const f of found) out.push({ pkg, id: f.id, defaults: f.defaults })
  }
  // 去重（同 id 多次出现取并集）
  const merged = new Map()
  for (const r of out) {
    const key = r.id
    if (!merged.has(key)) { merged.set(key, { pkg: r.pkg, id: r.id, defaults: {} }); }
    const cur = merged.get(key)
    for (const [p, b] of Object.entries(r.defaults)) if (!cur.defaults[p]) cur.defaults[p] = b
  }
  return [...merged.values()].sort((a, b) => a.id.localeCompare(b.id))
}

// ---------------- CLI ----------------

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) {
  const argv = process.argv.slice(2)
  const asarIdx = argv.indexOf('--asar')
  const asarPath = asarIdx >= 0 ? argv[asarIdx + 1] : DEFAULT_ASAR
  const asJson = argv.includes('--json')
  const list = enumerateHostShortcutDefaults(asarPath)

  if (asJson) {
    console.log(JSON.stringify(list, null, 2))
    process.exit(0)
  }

  const { bindingKeyOf } = await import('./lib/shortcut-catalog.mjs')
  console.log('=== 宿主官方插件声明的快捷键默认键位（来源：' + asarPath + '）===')
  for (const r of list) {
    const fmt = (profile) => {
      const b = r.defaults[profile]
      return b ? bindingKeyOf(b, profile) : '-'
    }
    console.log(
      r.pkg.padEnd(16) + r.id.padEnd(24)
      + 'desktop=[' + fmt('desktop:windows') + ']'
      + '  web=[' + fmt('web:windows') + ']')
  }
  console.log('\n共 ' + list.length + ' 条命令。')
  console.log('覆盖口径（2026-11-30 与真机 ctx.shortcuts.catalog 逐条对过）：')
  console.log('  · 真机目录 18 条 = 宿主 17 条 + 我们自己 1 条（zhuoer-theme.quickPick）')
  console.log('  · 本脚本静态还原 13 条；宿主那 17 条里 **缺 5 条**（pane.split /')
  console.log('    pane.fullscreen.toggle / page.close / page.refresh / workspace.files），')
  console.log('    它们在压缩产物里解析不出字面键位')
  console.log('  · 反过来还会**多 1 条**：browser.new 是按需注册的，在没装浏览器能力的')
  console.log('    profile 里真机目录没有它 —— 所以「静态 13 vs 真机 18」不是简单的覆盖率')
  console.log('  结论：占用表以 contracts/host-shortcuts.json（真机快照）为准，本脚本做交叉核对。')
}
