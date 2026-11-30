#!/usr/bin/env node
/**
 * 快捷键目录判定的单元测试（CI 可跑，不需要真机）。
 *
 * 为什么要有它：`verify-shortcut-claim.mjs` 需要真机实例，进不了 `npm test`；
 * 但它的**判定逻辑**（issue / conflicts / 重键 / 命令是否存在 / 有无绑定）是纯函数，
 * 可以拿夹具喂。这样「冲突检测」这件事在 CI 里也有门，而不是只有人工跑真机才有效。
 *
 * 同时验证 `validateDefaultsAgainstHost` —— 它是 T1（默认键位撞车导致整个应用 boot 失败）
 * 的静态前验，必须证明它**真的会红**（负向），否则等于没有门。
 */
import assert from 'node:assert/strict'
import {
  validateCatalog, validateDefaultsAgainstHost,
  bindingKeyOf, expandModifiers, reservedIssue, webAllowedIssue, COMMAND_ID_PATTERN,
} from './lib/shortcut-catalog.mjs'

// ---- 1. 修饰键展开 ----
assert.deepEqual(expandModifiers(['primary'], 'desktop:macos'), ['meta'], 'macOS 的 primary 是 meta');
assert.deepEqual(expandModifiers(['primary'], 'desktop:windows'), ['control'], 'Windows 的 primary 是 control');
assert.deepEqual(expandModifiers(['primary', 'shift'], 'web:macos'), ['shift', 'meta'], '展开后按固定顺序排');
assert.deepEqual(expandModifiers([], 'web:windows'), [], '无修饰键返回空');

// ---- 2. 归一 key ----
assert.equal(bindingKeyOf({ code: 'KeyK', modifiers: ['primary'] }, 'desktop:windows'), 'control+KeyK');
assert.equal(bindingKeyOf({ code: 'KeyK', modifiers: ['primary', 'shift'] }, 'desktop:windows'), 'control+shift+KeyK');
assert.equal(bindingKeyOf(null, 'web:windows'), null, '无键位返回 null');

// ---- 3. 保留键判定（官方 bindingIssue 的等价物）----
assert.equal(reservedIssue({ code: 'KeyC', modifiers: ['primary'] }, 'desktop:windows'), 'reserved-clipboard', 'Ctrl+C 是保留键');
assert.equal(reservedIssue({ code: 'KeyK', modifiers: ['primary', 'shift'] }, 'desktop:windows'), null, 'Ctrl+Shift+K 可用');
assert.equal(reservedIssue({ code: 'Escape', modifiers: ['primary'] }, 'desktop:windows'), 'reserved-key', 'Esc 保留');
assert.equal(reservedIssue({ code: 'KeyK', modifiers: [] }, 'desktop:windows'), 'modifier-required', '无修饰键不允许');
assert.equal(reservedIssue({ code: 'Enter', modifiers: ['primary'] }, 'desktop:windows'), 'reserved-enter-without-alt', 'Enter 需带 alt');

// ---- 4. Web 端可用性（isWebBindingAllowed 的等价物）----
assert.equal(webAllowedIssue({ code: 'KeyK', modifiers: ['primary'] }, 'web:windows'), 'unsupported-browser', 'Web 上 primary 单独不可用');
assert.equal(webAllowedIssue({ code: 'KeyK', modifiers: ['primary', 'shift'] }, 'web:windows'), null, 'primary+shift 可用');
assert.equal(webAllowedIssue({ code: 'KeyK', modifiers: ['primary', 'alt'] }, 'web:macos'), null, 'primary+alt 可用');
assert.equal(webAllowedIssue({ code: 'KeyK', modifiers: ['primary'] }, 'desktop:windows'), null, 'desktop 不受 Web 限制');

// ---- 5. 命令 id 规则 ----
assert.ok(COMMAND_ID_PATTERN.test('zhuoer-theme.quickPick'), '合法：至少一段点号');
assert.ok(!COMMAND_ID_PATTERN.test('quickswitch'), '非法：单段无点号');
assert.ok(!COMMAND_ID_PATTERN.test('Zoom.Thing'), '非法：首段必须小写字母开头');

// ---- 6. 目录判定：正常目录必须通过 ----
const goodCatalog = [
  { id: 'shortcuts.open', keys: ['Ctrl', '/'], binding: { code: 'Slash', modifiers: ['control'] }, issue: null, conflicts: [] },
  { id: 'zhuoer-theme.quickPick', keys: ['Ctrl', 'Shift', 'K'], binding: { code: 'KeyK', modifiers: ['control', 'shift'] }, issue: null, conflicts: [] },
]
const good = validateCatalog(goodCatalog, { expectCommandId: 'zhuoer-theme.quickPick' })
assert.deepEqual(good.problems, [], '干净目录不该有问题');
assert.equal(good.total, 2);
assert.ok(good.command, '能定位到期望命令');

// ---- 7. 目录判定：负向（每一条都必须红）----
const caseIssue = validateCatalog([
  { id: 'a.b', keys: ['Ctrl', 'C'], binding: { code: 'KeyC', modifiers: ['control'] }, issue: 'reserved-clipboard', conflicts: [] },
], {})
assert.ok(caseIssue.problems.some((p) => p.includes('reserved-clipboard')), 'issue 非空必须红');

const caseConflict = validateCatalog([
  { id: 'a.b', keys: ['Ctrl', 'K'], binding: { code: 'KeyK', modifiers: ['control'] }, issue: null, conflicts: ['c.d'] },
], {})
assert.ok(caseConflict.problems.some((p) => p.includes('冲突')), 'conflicts 非空必须红');

const caseDuplicate = validateCatalog([
  { id: 'a.b', keys: ['Ctrl', 'K'], binding: { code: 'KeyK', modifiers: ['control'] }, issue: null, conflicts: [] },
  { id: 'c.d', keys: ['Ctrl', 'K'], binding: { code: 'KeyK', modifiers: ['control'] }, issue: null, conflicts: [] },
], {})
assert.ok(caseDuplicate.problems.some((p) => p.includes('同一个键位')), '重键必须红');

const caseMissing = validateCatalog([
  { id: 'a.b', keys: ['Ctrl', 'K'], binding: { code: 'KeyK', modifiers: ['control'] }, issue: null, conflicts: [] },
], { expectCommandId: 'zhuoer-theme.quickPick' })
assert.ok(caseMissing.problems.some((p) => p.includes('不在官方目录里')), '期望命令缺失必须红');

const caseUnbound = validateCatalog([
  { id: 'zhuoer-theme.quickPick', keys: [], binding: null, issue: null, conflicts: [] },
], { expectCommandId: 'zhuoer-theme.quickPick' })
assert.ok(caseUnbound.problems.some((p) => p.includes('没有绑定')), '命令没绑键位必须红');

const caseEmpty = validateCatalog([], {})
assert.ok(caseEmpty.problems.some((p) => p.includes('目录为空')), '空目录必须红');

// ---- 8. 默认键位对账：正常必须通过 ----
const hostCommands = [
  { id: 'session.search', defaults: { 'desktop:windows': { code: 'KeyK', modifiers: ['primary'] }, 'web:windows': { code: 'KeyK', modifiers: ['primary', 'alt'] } } },
]
const ours = {
  'desktop:windows': { code: 'KeyK', modifiers: ['primary', 'shift'] },
  'web:windows': { code: 'KeyK', modifiers: ['primary', 'shift'] },
}
const okDefaults = validateDefaultsAgainstHost(ours, hostCommands)
assert.deepEqual(okDefaults.problems, [], '不重叠时必须通过');
assert.ok(okDefaults.occupied['desktop:windows'].some((s) => s.includes('session.search')), '占用表要含宿主命令');

// ---- 9. 默认键位对账：负向（T1 的成因必须红）----
const clash = validateDefaultsAgainstHost(
  { 'desktop:windows': { code: 'KeyK', modifiers: ['primary'] } },
  hostCommands,
)
assert.ok(clash.problems.some((p) => p.includes('重叠')), 'Ctrl+K 与 session.search 重叠必须红（就是 T1）');

const reservedDefault = validateDefaultsAgainstHost(
  { 'desktop:windows': { code: 'KeyC', modifiers: ['primary'] } },
  hostCommands,
)
assert.ok(reservedDefault.problems.some((p) => p.includes('保留')), '占保留键必须红');

const webBad = validateDefaultsAgainstHost(
  { 'web:windows': { code: 'KeyK', modifiers: ['primary'] } },
  hostCommands,
)
assert.ok(webBad.problems.some((p) => p.includes('Web 端不可用')), 'Web 端 primary 单独必须红');

console.log('OK    快捷键目录判定：修饰键/归一/保留键/Web 可用性/id 规则 6 组 '
  + '+ 目录判定 1 正 6 负 + 默认键位对账 1 正 3 负，断言全过');
