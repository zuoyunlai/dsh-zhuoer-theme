#!/usr/bin/env node
/**
 * 「底图丢了」提示真的会渲染吗（2026-12-01，来源 docs/audit-2026-11-30.md · P1-3）。
 *
 * 为什么要单独一条：`test-bg-missing.mjs` 钉的是**源码里有这段渲染代码**，
 * 但「代码在」不等于「用户看得到」—— 这正是本仓反复吃过的亏（静默失败）。
 * 这条复用 smoke-panel.mjs 已有的渲染沙箱（它能抓出 198 条文案），
 * 在 `<html data-zr-bg-missing>` = 1 / 0 两种状态下各渲染一次，比较结果：
 *   ① = "1" 时提示**必须出现**；
 *   ② = "0" 时提示**不能出现**；
 *   ③ 提示文案来自 i18n 键（不是硬编码中文）。
 *
 * 用法：node scripts/test-bg-missing-panel.mjs
 * 实现：跑两次 `node scripts/smoke-panel.mjs --dump <file> [--bg-missing 1|0]`，比对其文案。
 */
import { readFileSync, rmSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const smoke = join(root, 'scripts', 'smoke-panel.mjs')
const dumpMissing = join(root, '.tmp-bg-missing-1.json')
const dumpNormal = join(root, '.tmp-bg-missing-0.json')

let bad = 0
const ok = (name, cond, extra) => {
  if (cond) { console.log('  OK   ' + name); return }
  bad++
  console.error('  FAIL ' + name + (extra !== undefined ? ' —— ' + extra : ''))
}

function dump(file, missing) {
  const args = [smoke, '--dump', file]
  if (missing) args.push('--bg-missing', missing)
  try {
    execFileSync(process.execPath, args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  } catch (e) {
    console.error('  FAIL 跑 smoke-panel 失败：' + String((e && e.stdout) || e).slice(0, 300))
    return null
  }
  if (!existsSync(file)) return null
  const j = JSON.parse(readFileSync(file, 'utf8'))
  rmSync(file, { force: true })
  return j
}

const withMissing = dump(dumpMissing, '1')
const normal = dump(dumpNormal, '0')

if (!withMissing || !normal) {
  console.error('FAIL  底图丢失提示渲染：面板渲染失败')
  process.exit(1)
}

const textOf = (d) => (d.texts || []).join(' | ')
const tMissing = textOf(withMissing)
const tNormal = textOf(normal)

// i18n 里的原文（用来认「提示确实出现了」，而不是碰巧有别的中文）
const zh = JSON.parse(readFileSync(join(root, 'i18n', 'zh.json'), 'utf8'))
const hint = zh['panel.bg.missing']
const closeLabel = zh['panel.bg.missingClose']

ok('缺失时提示文本出现在面板里', typeof hint === 'string' && hint.length > 20 && tMissing.indexOf(hint.slice(0, 18)) !== -1,
  tMissing.slice(0, 160))
ok('缺失时有可操作动作（知道了）', typeof closeLabel === 'string' && tMissing.indexOf(closeLabel) !== -1)
ok('正常时不出提示', tNormal.indexOf(hint.slice(0, 18)) === -1)
// 差 2 条：提示正文 + 「知道了」按钮的文字（面板把按钮文本也渲染成文案）
const delta = (withMissing.texts || []).length - (normal.texts || []).length
ok('缺失时只多出这一条提示（含按钮文案）', delta === 2, '差 ' + delta + ' 条（缺失 ' + (withMissing.texts || []).length + ' / 正常 ' + (normal.texts || []).length + '）')

if (bad) {
  console.error('FAIL  底图丢失提示渲染：' + bad + ' 项断言未过')
  process.exitCode = 1
} else {
  console.log('OK    底图丢失提示渲染：缺失时出现 / 正常时不出现 / 文案来自 i18n，全部断言通过')
}
