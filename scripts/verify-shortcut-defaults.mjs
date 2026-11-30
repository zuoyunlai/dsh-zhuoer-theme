#!/usr/bin/env node
/**
 * 快捷键默认键位门（**CI 可跑，不需要真机**）。
 *
 * 为什么这道门必须有：官方快捷键服务在注册期对**重叠的默认键位硬失败**——
 * `registry.register` 抛 `Conflicting shortcut defaults`，该插件条目 failed，
 * 真机表现是 **`web boot: N required entries did not activate` → 整个应用白屏**。
 * 2026-11-30 就是这么踩的（我们占 KeyK+primary，宿主 session.search 也占）。
 * 那次是靠真机发现的；这道门把同一类事故变成**提交前就能拦住**。
 *
 * 判据（三条，全部来自官方语义）：
 *   ① 我们的每个默认键位都不得落在官方保留区
 *      （Escape/Tab/Space/方向键、Enter 无 alt、primary+KeyC/V/X/Z/Y/Q/H/A…）；
 *   ② Web 端的默认键位必须通过 isWebBindingAllowed 的等价判定；
 *   ③ 我们的默认键位不得与宿主任何命令的默认键位在**同一 profile** 上重叠。
 *
 * 数据来源：「宿主占用表」= `contracts/host-shortcuts.json`（真机读 ctx.shortcuts.catalog
 * 的快照，由 verify-shortcut-claim.mjs --write-contract 生成）+ 静态枚举的并集。
 * 为什么两者都要：压缩产物里 code/id 常被提成变量或走封装函数，静态只能还原一部分
 * （2026-11-30 实测 13/18）；快照是全量真值但会随宿主升级过期。
 *
 * 用法：node scripts/verify-shortcut-defaults.mjs [--update]
 *   （无参数 = 对账；--update 不在本脚本，重采快照请用 verify-shortcut-claim --write-contract）
 */
import { readFileSync, existsSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  PROFILES, COMMAND_ID_PATTERN, bindingKeyOf, reservedIssue, webAllowedIssue,
} from './lib/shortcut-catalog.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SHORTCUT_SRC = 'src/17a-shortcut.js'
const contractPath = join(root, 'contracts', 'host-shortcuts.json')
// 宿主安装位置（与 host-shortcut-keys.mjs / verify-host-drift 同一默认值）。
const HOST_ASAR = 'D:/Programs/DeepSeek Harness/resources/app.asar'

const problems = []
const notes = []

/** 从源码里抽出我们的命令 id 与默认键位表。 */
function readOurDefaults() {
  const text = readFileSync(join(root, SHORTCUT_SRC), 'utf8')
  const idMatch = /const\s+ZR_SHORTCUT_ID\s*=\s*['"]([^'"]+)['"]/.exec(text)
  if (!idMatch) {
    problems.push(SHORTCUT_SRC + ' 里找不到 ZR_SHORTCUT_ID')
    return null
  }
  const id = idMatch[1]
  const head = text.indexOf('const ZR_SHORTCUT_DEFAULTS')
  if (head < 0) {
    problems.push(SHORTCUT_SRC + ' 里找不到 ZR_SHORTCUT_DEFAULTS')
    return null
  }
  const open = text.indexOf('{', head)
  // 配平花括号（尊重字符串）
  let depth = 0
  let quote = null
  let end = -1
  for (let i = open; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') { i++; continue }
      if (c === quote) quote = null
      continue
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue }
    if (c === '{') depth++
    else if (c === '}') { depth--; if (depth === 0) { end = i; break } }
  }
  if (end < 0) {
    problems.push(SHORTCUT_SRC + ' 的 ZR_SHORTCUT_DEFAULTS 花括号不闭合')
    return null
  }
  const body = text.slice(open + 1, end)
  // 条目：'desktop:windows': { code: 'KeyK', modifiers: ['primary','shift'] }
  const defaults = {}
  const entryRe = /(['"])([a-z]+:[a-z]+)\1\s*:\s*\{([^}]*)\}/g
  let m
  while ((m = entryRe.exec(body)) !== null) {
    const profile = m[2]
    const inner = m[3]
    const codeM = /\bcode\s*:\s*['"]([A-Za-z0-9]+)['"]/.exec(inner)
    const modM = /\bmodifiers\s*:\s*\[([^\]]*)\]/.exec(inner)
    if (!codeM) continue
    const modifiers = modM
      ? modM[1].split(',').map((s) => s.trim().replace(/^['"`]|['"`]$/g, '')).filter(Boolean)
      : []
    defaults[profile] = { code: codeM[1], modifiers }
  }
  return { id, defaults }
}

/**
 * 读真机快照里的占用键位（按 profile）。
 * @param {string} ownId - 我们自己的命令 id（快照含它，对账要排除）。
 * @param {{recordedBytes: string, currentBytes: string, ids: string[], total: number}} freshness
 *   出参：把新鲜度信息带回去，由调用方在拿到静态枚举后再算「有多少条只有快照知道」。
 * @returns {Record<string, Array<{id: string, key: string}>>} 按 profile 的占用表。
 */
function readContractOccupancy(ownId, freshness) {
  if (!existsSync(contractPath)) {
    notes.push('没有 contracts/host-shortcuts.json（真机快照缺失）——本门只用静态枚举，覆盖不全')
    return {}
  }
  let c
  try {
    c = JSON.parse(readFileSync(contractPath, 'utf8'))
  } catch (e) {
    problems.push('contracts/host-shortcuts.json 解析失败：' + (e && e.message))
    return {}
  }

  // ---- 新鲜度：宿主升级后，快照里的占用表可能已经不成立 ----
  // 判据与 host-contract.json 同一套口径：比 app.asar 的字节数。
  // 为什么重要：静态枚举只能还原一部分命令（2026-11-30 实测 13/18），
  // 剩下的只有快照知道。宿主升级后若新加一条命令占用了我们的键，
  // 静态枚举可能根本看不见它 —— 那时这道门就是「假绿」。
  // 处理：WARN 而非 FAIL，因为复采需要真机（CI 里无法自动完成）；
  //       但要把「有多少条只有快照知道」算出来，让风险是量化的、不是感觉。
  let currentBytes = null
  try {
    currentBytes = existsSync(HOST_ASAR) ? statSync(HOST_ASAR).size : null
  } catch (e) { currentBytes = null }
  freshness.recordedBytes = c.verifiedAgainst && c.verifiedAgainst.asarBytes
    ? String(c.verifiedAgainst.asarBytes)
    : ''
  freshness.currentBytes = currentBytes === null ? '' : String(currentBytes)
  // 只统计**宿主**命令：快照里的 `zhuoer-theme.quickPick` 是我们自己，
  // 它当然不在静态枚举里，算进来会把盲区数量多报 1。
  freshness.ids = (c.commands || [])
    .filter((x) => x && x.id && x.id !== ownId)
    .map((x) => x.id)
  freshness.total = c.total || freshness.ids.length

  const byProfile = {}
  for (const cmd of c.commands || []) {
    // 快照是从**装着本插件**的实例采的，里面自然含我们自己的命令。
    // 对账「是否与宿主重叠」时必须排除自己（否则第一跑就会自己撞自己）。
    if (ownId && cmd.id === ownId) continue
    const b = cmd.binding
    if (!b || !b.code) continue
    // 快照里的 binding 已按真机平台展开（control/meta/alt/shift），没有 primary。
    // 为了与我们的 primary 写法可比，这里按 profile 各自归一。
    for (const profile of PROFILES) {
      const key = bindingKeyOf(b, profile)
      if (!key) continue
      if (!byProfile[profile]) byProfile[profile] = []
      byProfile[profile].push({ id: cmd.id, key })
    }
  }
  return byProfile
}

/**
 * 输出快照新鲜度结论。
 * 「只有快照知道」= 快照里有、静态枚举还原不出来的命令 —— 这才是过期时真正的盲区。
 * @param {{recordedBytes: string, currentBytes: string, ids: string[], total: number}} freshness
 * @param {Set<string>} staticIds - 静态枚举能还原的命令 id 集合。
 */
function reportFreshness(freshness, staticIds) {
  if (!freshness.ids.length) return
  const snapshotOnly = freshness.ids.filter((id) => !staticIds.has(id))
  const stale = freshness.recordedBytes && freshness.currentBytes
    && freshness.recordedBytes !== freshness.currentBytes
  if (stale) {
    notes.push(
      '宿主 app.asar 已变化（快照记录 ' + freshness.recordedBytes + ' B，当前 '
      + freshness.currentBytes + ' B）——快捷键占用表**可能过期**。'
      + '快照里 ' + freshness.ids.length + ' 条宿主命令中有 ' + snapshotOnly.length
      + ' 条静态枚举还原不出来（' + snapshotOnly.join(', ') + '），'
      + '宿主新增的命令也可能正落在这批盲区里。请重采：\n'
      + '        node scripts/verify-shortcut-claim.mjs --url "http://127.0.0.1:<port>/?token=…" --write-contract contracts/host-shortcuts.json')
  } else if (freshness.recordedBytes && freshness.currentBytes) {
    notes.push(
      '快照新鲜：app.asar 字节数与契约记录一致（' + freshness.currentBytes + ' B）。'
      + '快照里 ' + freshness.ids.length + ' 条宿主命令中有 ' + snapshotOnly.length
      + ' 条静态枚举还原不出来，只有快照提供')
  } else {
    notes.push('读不到本机 app.asar，跳过快照新鲜度判断（只做静态对账）')
  }
}

/**
 * 静态枚举宿主默认键位（兜底，覆盖不全但能补快照缺的部分）。
 * @returns {Promise<{byProfile: Record<string, Array<{id: string, key: string}>>, ids: Set<string>}>}
 *   byProfile 是按 profile 的占用表；ids 是能还原出的命令 id 集合（用于算快照盲区）。
 */
async function readStaticOccupancy() {
  const { enumerateHostShortcutDefaults } = await import('./host-shortcut-keys.mjs')
  let list = []
  try {
    list = enumerateHostShortcutDefaults()
  } catch (e) {
    notes.push('静态枚举宿主快捷键失败（不影响快照对账）：' + (e && e.message))
    return { byProfile: {}, ids: new Set() }
  }
  const byProfile = {}
  const ids = new Set()
  for (const cmd of list) {
    ids.add(cmd.id)
    for (const profile of PROFILES) {
      const b = cmd.defaults[profile]
      if (!b) continue
      const key = bindingKeyOf(b, profile)
      if (!key) continue
      if (!byProfile[profile]) byProfile[profile] = []
      byProfile[profile].push({ id: cmd.id, key })
    }
  }
  return { byProfile, ids }
}

const ours = readOurDefaults()
if (ours) {
  // ---- ①/②：键位本身是否合法 ----
  if (!COMMAND_ID_PATTERN.test(ours.id)) {
    problems.push('命令 id 不匹配官方规则（需至少一段点号分隔）：' + ours.id)
  }
  for (const profile of PROFILES) {
    const b = ours.defaults[profile]
    if (!b) continue
    const r = reservedIssue(b, profile)
    if (r) problems.push('官方保留键：' + profile + ' 的 ' + bindingKeyOf(b, profile) + ' → ' + r)
    const w = webAllowedIssue(b, profile)
    if (w) problems.push('Web 端不可用：' + profile + ' 的 ' + bindingKeyOf(b, profile) + ' → ' + w)
  }

  // ---- ③：与宿主占用是否重叠 ----
  // freshness 是出参：读完快照后，用「静态枚举能还原的 id 集合」反算快照盲区有多大。
  const freshness = { recordedBytes: '', currentBytes: '', ids: [], total: 0 }
  const fromContract = readContractOccupancy(ours.id, freshness)
  const stat = await readStaticOccupancy()
  const fromStatic = stat.byProfile
  reportFreshness(freshness, stat.ids)

  const merged = {}
  for (const profile of PROFILES) {
    const map = new Map()
    for (const e of (fromContract[profile] || [])) map.set(e.key, e.id)
    for (const e of (fromStatic[profile] || [])) if (!map.has(e.key)) map.set(e.key, e.id)
    merged[profile] = map
  }

  let checkedProfiles = 0
  for (const profile of PROFILES) {
    const b = ours.defaults[profile]
    if (!b) continue
    const key = bindingKeyOf(b, profile)
    const hit = merged[profile] && merged[profile].get(key)
    if (hit) {
      problems.push(
        '默认键位与宿主命令重叠（会导致整个应用 boot 失败）：' + profile + ' 上我们占 '
        + key + '，宿主 ' + hit + ' 也占它')
    }
    checkedProfiles++
  }

  const contractCount = existsSync(contractPath)
    ? (JSON.parse(readFileSync(contractPath, 'utf8')).total || 0)
    : 0
  if (!problems.length) {
    console.log('OK    快捷键默认键位：' + ours.id + ' 在 ' + checkedProfiles + ' 个 profile 上均未与宿主重叠、'
      + '未占保留键、Web 端可用')
    console.log('      对账数据：真机快照 ' + contractCount + ' 条命令'
      + (contractCount ? '' : '（缺快照）') + ' + 静态枚举并集')
  }
}

for (const n of notes) console.log('NOTE  ' + n)

if (problems.length) {
  console.error('\n[verify-shortcut-defaults] ' + problems.length + ' 项不合格：')
  for (const p of problems) console.error('  - ' + p)
  console.error('\n改法：换一个未被占用的键位（见 node scripts/host-shortcut-keys.mjs）；')
  console.error('      宿主升级后先用 verify-shortcut-claim.mjs --write-contract 重采快照。')
  process.exit(1)
}
