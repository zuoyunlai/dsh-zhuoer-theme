#!/usr/bin/env node
/**
 * 快捷键目录的共享解析与判定件（零依赖）。
 *
 * 为什么要把它们从脚本里抽出来：
 *   ① `host-shortcut-keys.mjs`（枚举宿主占用）与 `verify-shortcut-claim.mjs`（真机读目录）
 *      需要**同一套**归一化规则，各写一份必然漂；
 *   ② 判定逻辑要能在 **CI 与 `npm test` 里跑**（不需要真机），否则「冲突检测」
 *      这件事就只有人工跑才有效，等于没有门。
 *
 * 这里的规则抄自官方协议（`dsh-client-shortcuts/src/protocol.ts`）：
 *   · `primary` 按平台展开：macOS → `meta`，其它 → `control`；
 *   · 键位归一成 `mod1+mod2+code` 的形式用于比较与冲突判定；
 *   · 保留键（bindingIssue）：Escape / Tab / Space / Backspace / Delete / 方向键、
 *     Enter（无 alt）、以及 **primary + KeyC/V/X/Z/Y/Q/H/A**；
 *   · Web 端（macOS / Windows）另有可用性限制（isWebBindingAllowed）：
 *     3+ 修饰键放行；单修饰键只放行 primary+Comma / primary+Backslash /
 *     control+Backquote；双修饰键只放行「含 primary 且带 alt 或 shift」。
 */

/** 官方命令 id 规则：至少一段点号分隔。 */
export const COMMAND_ID_PATTERN = /^[a-z][a-zA-Z0-9-]*(?:\.[a-zA-Z][a-zA-Z0-9]*)+$/

/** 六个设备 profile，顺序固定（报告与门的输出都按它排）。 */
export const PROFILES = [
  'desktop:macos', 'desktop:windows', 'desktop:linux',
  'web:macos', 'web:windows', 'web:linux',
]

/** 保留键里的「primary + 这些 code」组合。 */
const RESERVED_WITH_PRIMARY = new Set(['KeyC', 'KeyV', 'KeyX', 'KeyZ', 'KeyY', 'KeyQ', 'KeyH'])

/** 无条件保留的键（不带任何修饰键时也不可用）。 */
const RESERVED_ALWAYS = new Set([
  'Escape', 'Tab', 'Space', 'Backspace', 'Delete',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
])

const isMac = (profile) => profile.endsWith(':macos')
const isDesktop = (profile) => profile.startsWith('desktop:')

/**
 * 把 `primary` 按平台展开成真实修饰键，并排序去重。
 * @param {string[]} modifiers - 声明里的修饰键（可能含 'primary'）。
 * @param {string} profile - `runtime:platform`。
 * @returns {string[]} 展开后的修饰键（control/alt/shift/meta 的固定顺序）。
 */
export function expandModifiers(modifiers, profile) {
  const order = ['control', 'alt', 'shift', 'meta']
  const set = new Set()
  for (const raw of modifiers || []) {
    const m = String(raw)
    if (m === 'primary') set.add(isMac(profile) ? 'meta' : 'control')
    else set.add(m)
  }
  return order.filter((m) => set.has(m))
}

/**
 * 归一成一个可比较的键（用于冲突判定与去重）。
 * @param {{code: string, modifiers?: string[]}|null} binding - 条目声明的键位。
 * @param {string} profile - `runtime:platform`。
 * @returns {string|null} 形如 `control+shift+KeyK`；无绑定时 null。
 */
export function bindingKeyOf(binding, profile) {
  if (!binding || !binding.code) return null
  return [...expandModifiers(binding.modifiers, profile), String(binding.code)].join('+')
}

/**
 * 判定某个键位是否被官方保留（注册会抛 `Reserved shortcut default`）。
 * @param {{code: string, modifiers?: string[]}} binding - 键位。
 * @param {string} profile - `runtime:platform`。
 * @returns {string|null} 拒绝原因；可用时 null。
 */
export function reservedIssue(binding, profile) {
  const code = String(binding && binding.code)
  const mods = expandModifiers(binding && binding.modifiers, profile)
  if (RESERVED_ALWAYS.has(code)) return 'reserved-key'
  // Enter 只有带 alt 才可用
  if (code === 'Enter' && !mods.includes('alt')) return 'reserved-enter-without-alt'
  if (mods.length === 0) return 'modifier-required'
  // primary + 剪贴板/撤销一族
  const primary = isMac(profile) ? 'meta' : 'control'
  if (mods.includes(primary) && RESERVED_WITH_PRIMARY.has(code)) return 'reserved-clipboard'
  // 非 macOS 上 meta 不是合法修饰键
  if (!isMac(profile) && mods.includes('meta')) return 'reserved-meta-outside-macos'
  return null
}

/**
 * 判定某个键位在 Web 端是否可用（官方 isWebBindingAllowed 的等价实现）。
 * 只对 `web:*` 有意义；desktop 不走这条限制。
 * @param {{code: string, modifiers?: string[]}} binding - 键位。
 * @param {string} profile - `runtime:platform`。
 * @returns {string|null} 拒绝原因；可用时 null。
 */
export function webAllowedIssue(binding, profile) {
  if (!profile.startsWith('web:')) return null
  const code = String(binding && binding.code)
  const mods = expandModifiers(binding && binding.modifiers, profile)
  const primary = isMac(profile) ? 'meta' : 'control'

  if (isMac(profile) || profile.endsWith(':windows')) {
    if (mods.length >= 3) return null
    if (mods.length === 1) {
      const [only] = mods
      if (only === primary && (code === 'Comma' || code === 'Backslash')) return null
      if (only === 'control' && code === 'Backquote') return null
      return 'unsupported-browser'
    }
    if (mods.length === 2 && mods.includes(primary) && (mods.includes('alt') || mods.includes('shift'))) return null
    return 'unsupported-browser'
  }
  // Linux Web：只认这几个固定组合
  const allowed = [
    { code: 'Slash', modifiers: ['primary'] },
    { code: 'Comma', modifiers: ['primary', 'shift'] },
    { code: 'Period', modifiers: ['primary', 'shift'] },
  ]
  const want = bindingKeyOf(binding, profile)
  for (const cand of allowed) {
    if (bindingKeyOf(cand, profile) === want) return null
  }
  return 'unsupported-browser'
}

/**
 * 校验一个快捷键**目录**（真机 `ctx.shortcuts.catalog` 的快照，或一份夹具）。
 *
 * 判据（都来自官方语义，不是本仓自创）：
 *   1. 每个条目的 `issue` 必须为空（非空 = 官方认为这个键不可用）；
 *   2. 每个条目的 `conflicts` 必须为空；
 *   3. 不同条目不得落在同一个键位上（官方在注册期就会拒绝，这里做后验）；
 *   4. 若指定了 `expectCommandId`，它必须存在且**有绑定**（没有绑定 = 快捷键没生效）。
 *
 * @param {Array<{id: string, keys?: string[], binding?: object|null, issue?: string|null, conflicts?: string[]}>} rows - 目录行。
 * @param {{expectCommandId?: string, profile?: string}} [options] - 期望项。
 * @returns {{problems: string[], command: object|null, total: number}} 判定结果。
 */
export function validateCatalog(rows, options = {}) {
  const problems = []
  const list = Array.isArray(rows) ? rows : []
  if (!list.length) problems.push('快捷键目录为空 —— 服务没注册或读取方式失效')

  for (const r of list) {
    const id = String(r && r.id)
    if (r && r.issue) problems.push(id + ' 的键位被官方判为不可用：' + r.issue)
    if (r && Array.isArray(r.conflicts) && r.conflicts.length) {
      problems.push(id + ' 与 ' + r.conflicts.join(',') + ' 冲突')
    }
  }

  // 后验重键：不同命令落在同一个键位
  const seen = new Map()
  for (const r of list) {
    const keys = Array.isArray(r && r.keys) ? r.keys.join('') : ''
    if (!keys) continue
    const prev = seen.get(keys)
    if (prev && prev !== r.id) problems.push('同一个键位被两个命令占用：' + prev + ' 与 ' + r.id + '（' + keys + '）')
    else seen.set(keys, r.id)
  }

  let command = null
  if (options.expectCommandId) {
    command = list.find((r) => r && r.id === options.expectCommandId) || null
    if (!command) {
      problems.push('插件命令 ' + options.expectCommandId + ' 不在官方目录里（注册失败或未注册）')
    } else {
      const hasBinding = (Array.isArray(command.keys) && command.keys.length > 0) || !!command.binding
      if (!hasBinding) problems.push('插件命令 ' + options.expectCommandId + ' 没有绑定任何键位（快捷键不会生效）')
      if (!COMMAND_ID_PATTERN.test(String(command.id))) {
        problems.push('插件命令 id 不匹配官方规则（需至少一段点号分隔）：' + command.id)
      }
    }
  }

  return { problems, command, total: list.length }
}

/**
 * 判定「我们声明的默认键位」是否与「宿主占用」重叠。
 * 这是 T1 那类事故（默认键位撞车导致整个应用 boot 失败）的**静态前验**。
 *
 * @param {Record<string, {code: string, modifiers: string[]}>} ours - 我们的 defaults，键是 `runtime:platform`。
 * @param {Array<{id: string, defaults: Record<string, {code: string, modifiers: string[]}>}>} hostCommands - 宿主命令。
 * @param {{ownId?: string}} [options] - 我们自己的命令 id（用于提示）。
 * @returns {{problems: string[], occupied: Record<string, string[]>}} 判定结果与占用表。
 */
export function validateDefaultsAgainstHost(ours, hostCommands, options = {}) {
  const problems = []
  const occupied = {}
  for (const cmd of hostCommands || []) {
    for (const profile of PROFILES) {
      const b = cmd.defaults && cmd.defaults[profile]
      if (!b) continue
      const key = bindingKeyOf(b, profile)
      if (!key) continue
      if (!occupied[profile]) occupied[profile] = []
      occupied[profile].push(cmd.id + '=' + key)
    }
  }

  for (const profile of PROFILES) {
    const mine = ours && ours[profile]
    if (!mine) continue
    const issue = reservedIssue(mine, profile)
    if (issue) problems.push('我们的默认键位在 ' + profile + ' 被官方保留：' + issue + '（' + bindingKeyOf(mine, profile) + '）')
    const webIssue = webAllowedIssue(mine, profile)
    if (webIssue) problems.push('我们的默认键位在 ' + profile + ' 在 Web 端不可用：' + webIssue + '（' + bindingKeyOf(mine, profile) + '）')
    const key = bindingKeyOf(mine, profile)
    const clash = (occupied[profile] || []).filter((s) => s.endsWith('=' + key))
    if (clash.length) {
      problems.push(
        '默认键位与宿主命令重叠会导致**整个应用 boot 失败**：' + profile + ' 上我们占 '
        + key + '，宿主已占用：' + clash.join(', '))
    }
  }
  return { problems, occupied }
}
