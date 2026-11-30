#!/usr/bin/env node
/**
 * 从宿主 app.asar 的官方客户端 bundle 里枚举**所有**快捷键默认键位，按 runtime 分开列。
 *
 * 为什么必须做这件事：
 *   官方快捷键服务在注册时对**重叠的默认键位硬失败**——`registry.register` 抛
 *   `Conflicting shortcut defaults: <a> and <b> (<profile>)`，该插件条目 failed，
 *   真机上表现为**整个应用 boot 失败**（2026-11-30 真机实测：插件占 KeyK+primary，
 *   宿主 session.search 也占 KeyK+primary → dsh-client-ui-workspace failed → 全站白屏）。
 *   所以键位不能凭感觉挑，必须先知道宿主占了哪些。
 *
 * 为什么静态解析压缩 bundle 不可靠、但仍要做：
 *   压缩后 code/modifiers 被提成变量或直接内联，两种形态都要认：
 *     ① 封装形态：const register=(id,label,aliases,code,modifiers,webModifiers,resolve)=>…
 *        调用点形如 register(`session.search`,…,`KeyK`,[`primary`],[`primary`,`alt`],…)
 *        —— 第 4/5 参数是 desktop 与 web 两端的键位。
 *     ② 字面量形态：defaults:{"desktop:macos":{code:"KeyK",modifiers:["primary"]},…}
 *   解析不到的部分（如 code 仍是变量名的）会在输出里标 `?`，需真机复核。
 *
 * 官方协议的两条硬约束也要一起算（否则注册当场抛错）：
 *   · bindingIssue：primary + KeyC/V/X/Z/Y/Q/H/A 是保留键；
 *     Escape/Tab/Space/Backspace/Delete/方向键、Enter（无 alt）也不可用；
 *   · isWebBindingAllowed（Web 端 macOS/Windows）：3+ 修饰键放行；
 *     单修饰键只放行 primary+Comma / primary+Backslash / control+Backquote；
 *     双修饰键只放行「含 primary 且带 alt 或 shift」。
 *
 * 用法：node scripts/host-shortcut-keys.mjs [--asar <path>]
 */
import { openSync, readSync, closeSync } from 'node:fs'

const DEFAULT_ASAR = 'D:/Programs/DeepSeek Harness/resources/app.asar'
const argv = process.argv.slice(2)
const asarIdx = argv.indexOf('--asar')
const asarPath = asarIdx >= 0 ? argv[asarIdx + 1] : DEFAULT_ASAR

function readHeader() {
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
      if (node.files) for (const [n, c] of Object.entries(node.files)) walk(c, prefix ? prefix + '/' + n : n)
      else flat.push({ path: prefix, size: node.size == null ? null : Number(node.size), offset: node.offset == null ? null : Number(node.offset) })
    }
    walk(json, '')
    return { flat, base }
  } finally {
    closeSync(fd)
  }
}

const { flat, base } = readHeader()
function readText(entry) {
  const fd = openSync(asarPath, 'r')
  try {
    const buf = Buffer.alloc(entry.size)
    readSync(fd, buf, 0, entry.size, base + entry.offset)
    return buf.toString('utf8')
  } finally {
    closeSync(fd)
  }
}

const NAMED = new Set(['Slash', 'Comma', 'Period', 'Backslash', 'Backquote', 'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'Semicolon', 'Quote', 'Enter', 'Escape', 'Space', 'Tab', 'Backspace', 'Delete', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
const isCode = (c) => /^Key[A-Z]$/.test(c) || /^Digit[0-9]$/.test(c) || /^F([1-9]|1[0-9]|2[0-4])$/.test(c) || NAMED.has(c)
const cleanMods = (s) => String(s || '').replace(/[`'" ]/g, '').split(',').filter(Boolean).join('+')

// 形态①：封装 register(id, label, aliases, code, desktopMods, webMods, resolve)
// 调用点：register(`id`, …, `Code`, [`mod`…], [`mod`…], …)
const callRe = /register\(\s*[`'"]([a-zA-Z][a-zA-Z0-9.]*)[`'"]([\s\S]{0,600}?)[`'"]((?:Key[A-Z])|(?:Digit[0-9])|(?:F(?:[1-9]|1[0-9]|2[0-4]))|(?:Slash|Comma|Period|Backslash|Backquote|Minus|Equal|BracketLeft|BracketRight|Semicolon|Quote|Enter|Escape|Space|Tab|Backspace|Delete|ArrowUp|ArrowDown|ArrowLeft|ArrowRight))[`'"]\s*,\s*\[([^\]]*)\]\s*,\s*\[([^\]]*)\]/g

// 形态②：字面量 defaults
const literalRe = /shortcuts\.register\(\s*\{([\s\S]{0,4000}?)\}\s*\)/g
const literalDefaultsRe = /defaults\s*:\s*\{([\s\S]{0,2000}?)\}\s*[,}]/
const literalProfileRe = /["']([a-z]+:[a-z]+)["']\s*:\s*\{code\s*:\s*["']([A-Za-z0-9]+)["']\s*,\s*modifiers\s*:\s*\[([^\]]*)\]/g

const rows = []
const targets = flat.filter((f) => /\/lib\/client\.js$/.test(f.path) && f.size && f.size < 8 * 1024 * 1024)

for (const entry of targets) {
  let text
  try { text = readText(entry) } catch { continue }
  const pkg = entry.path.replace(/^dsh\/node_modules\//, '').replace(/\/lib\/client\.js$/, '').replace('@deepseek-ai/dsh-client-', '')

  // 形态①
  let m
  callRe.lastIndex = 0
  while ((m = callRe.exec(text)) !== null) {
    rows.push({
      pkg,
      id: m[1],
      desktop: { code: m[3], mods: cleanMods(m[4]) },
      web: { code: m[3], mods: cleanMods(m[5]) },
    })
  }

  // 形态②
  literalRe.lastIndex = 0
  while ((m = literalRe.exec(text)) !== null) {
    const block = m[1]
    const idMatch = block.match(/id\s*:\s*[`'"]([a-zA-Z][a-zA-Z0-9.]*)[`'"]/)
    const defMatch = block.match(literalDefaultsRe)
    if (!idMatch || !defMatch) continue
    const perProfile = {}
    let s
    literalProfileRe.lastIndex = 0
    while ((s = literalProfileRe.exec(defMatch[1])) !== null) {
      perProfile[s[1]] = { code: s[2], mods: cleanMods(s[3]) }
    }
    if (!Object.keys(perProfile).length) continue
    const desktop = perProfile['desktop:windows'] || perProfile['desktop:macos']
    const web = perProfile['web:windows'] || perProfile['web:macos']
    rows.push({
      pkg,
      id: idMatch[1],
      desktop: desktop ? { code: desktop.code, mods: desktop.mods } : null,
      web: web ? { code: web.code, mods: web.mods } : null,
    })
  }
}

// 去重（同 id 多次出现取并集）
const byId = new Map()
for (const r of rows) {
  const key = r.pkg + '|' + r.id
  if (!byId.has(key)) byId.set(key, { pkg: r.pkg, id: r.id, desktop: null, web: null })
  const cur = byId.get(key)
  if (!cur.desktop && r.desktop) cur.desktop = r.desktop
  if (!cur.web && r.web) cur.web = r.web
}

console.log('=== 宿主官方插件的快捷键默认键位（desktop / web 分开）===')
const desktopKeys = new Map()
const webKeys = new Map()
for (const r of byId.values()) {
  const fmt = (b) => (b ? `${b.code}+${b.mods || '-'}` : '?')
  console.log(`${r.pkg.padEnd(20)} ${r.id.padEnd(24)} desktop=${fmt(r.desktop).padEnd(22)} web=${fmt(r.web)}`)
  if (r.desktop) {
    const k = (isCode(r.desktop.code) ? r.desktop.code : '?') + '+' + r.desktop.mods
    if (!desktopKeys.has(k)) desktopKeys.set(k, [])
    desktopKeys.get(k).push(r.id)
  }
  if (r.web) {
    const k = (isCode(r.web.code) ? r.web.code : '?') + '+' + r.web.mods
    if (!webKeys.has(k)) webKeys.set(k, [])
    webKeys.get(k).push(r.id)
  }
}

console.log('\n=== desktop 端占用（primary = macOS 的 meta / 其它平台的 control）===')
for (const [k, v] of [...desktopKeys.entries()].sort()) console.log('  ' + k.padEnd(30) + v.join(' , '))
console.log('\n=== web 端占用 ===')
for (const [k, v] of [...webKeys.entries()].sort()) console.log('  ' + k.padEnd(30) + v.join(' , '))
console.log('\n提示：标 ? 的 code 表示压缩后无法静态还原，需真机读 ctx.shortcuts.catalog 复核。')
console.log('      真机读法见 scripts/host-shortcut-keys.mjs 的注释（web 端已验：18 条命令）。')
