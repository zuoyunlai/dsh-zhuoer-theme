#!/usr/bin/env node
/**
 * !important 棘轮门：宿主全部 <style> 里的 !important 只有十几处，插件却 hundreds。
 * 每加一条就是在「优先级军备竞赛」里升一级，宿主下次升级就得再加两条。
 * 这里不要求降，只要求**不再升**：计数不得高于 contracts/important-baseline.json。
 *
 * 2026-11-30 修订（审计 docs/audit-2026-11-30.md · P2-1）两处：
 *   1) **先剥注释再数**：注释写的口径是「只数插件注入的 CSS 文本，不数注释与字符串字面量里
 *      出现的那几个」，实现却是 client.js 全文正则 —— 162 处里有 11 处落在注释里。
 *      stripComments 保留字符串字面量，注入的 CSS 文本都在字符串里，所以真值不变、假值消失。
 *   2) **抬高基线必须带理由**：2026-11-29 一天内基线被抬了 27 次（77 → 162），
 *      等于这道刹车被自己拆了。现在 --update 只许收紧；要抬高得用
 *      --raise-to N --reason "…"，理由写进基线文件，在仓里留痕。
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { scanHits } from './lib/scan.mjs'
import { stripComments } from './lib/strip-comments.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const file = join(root, 'contracts', 'important-baseline.json')
// 只数插件注入的 CSS 文本（PANEL_CSS + fxCss + token decls），不数注释与字符串字面量里出现的那几个。
const src = readFileSync(join(root, 'client.js'), 'utf8')
// 剥掉行注释与块注释（保留字符串与正则字面量）：口径与上面的注释终于一致了。
const code = stripComments(src)
// 下限 10：这道门期望的计数是 150 量级。若某次重构把注入路径挪走、或正则被改坏，
// 计数会掉到 0-1 而「≤ 基线」仍然成立 —— 那正是最坏的绿（门还在，看的已经不是同一份东西）。
// 低于下限直接抛，而不是当成一次「减少」。
const now = scanHits(code, /!important/g, 'verify:important', 10).length
const argv = process.argv.slice(2)

if (argv.includes('--update')) {
  // --update 只许**收紧**：当前计数低于旧基线时把它写下来（这是好事）；
  // 高于旧基线时拒绝 —— 抬高要走 --raise-to 并留下理由。
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).max : Infinity
  if (now > old) {
    console.error('FAIL  当前计数 ' + now + ' 高于基线 ' + old + '：--update 只能收紧，不能抬高。')
    console.error('      确需抬高请用 node scripts/verify-important.mjs --raise-to ' + now + ' --reason "…"，并在 CHANGELOG 说明。')
    process.exit(2)
  }
  const next = {
    $comment: 'client.js 里 !important 的总数上限；只能降不能升（棘轮）。抬高必须带理由，见 reason 字段。',
    max: now, at: new Date().toISOString(),
  }
  writeFileSync(file, JSON.stringify(next, null, 2) + '\n', 'utf8')
  console.log('WROTE !important 基线 = ' + now + ' → contracts/important-baseline.json（收紧自 ' + old + '）')
  process.exit(0)
}

const raiseAt = argv.indexOf('--raise-to')
if (raiseAt >= 0) {
  const raiseTo = Number(argv[raiseAt + 1])
  const reasonAt = argv.indexOf('--reason')
  const reason = reasonAt >= 0 ? String(argv[reasonAt + 1] || '').trim() : ''
  if (!Number.isFinite(raiseTo) || raiseTo <= 0) {
    console.error('FAIL  --raise-to 需要一个正整数。')
    process.exit(2)
  }
  if (!reason) {
    console.error('FAIL  --raise-to 必须带 --reason "…"：抬高优先级基线要在仓里留痕（写进基线文件，CHANGELOG 里也要写一遍为什么）。')
    process.exit(2)
  }
  const next = {
    $comment: 'client.js 里 !important 的总数上限；只能降不能升（棘轮）。抬高必须带理由，见 reason 字段。',
    max: raiseTo, reason, at: new Date().toISOString(),
  }
  writeFileSync(file, JSON.stringify(next, null, 2) + '\n', 'utf8')
  console.log('WROTE !important 基线 = ' + raiseTo + ' → contracts/important-baseline.json（理由：' + reason + '）')
  process.exit(0)
}

if (!existsSync(file)) {
  const next = {
    $comment: 'client.js 里 !important 的总数上限；只能降不能升（棘轮）。',
    max: now, at: new Date().toISOString(),
  }
  writeFileSync(file, JSON.stringify(next, null, 2) + '\n', 'utf8')
  console.log('WROTE !important 基线 = ' + now + ' → contracts/important-baseline.json')
  process.exit(0)
}

const base = JSON.parse(readFileSync(file, 'utf8'))
if (now > base.max) {
  console.error('FAIL  client.js 的 !important 计数 ' + now + ' 高于基线 ' + base.max + '：又升了一级优先级。')
  console.error('      优先改选择器特异性/注入顺序；确需增加则 node scripts/verify-important.mjs --raise-to ' + now + ' --reason "…" 并在 CHANGELOG 说明。')
  process.exit(1)
}
console.log('OK    !important 计数 ' + now + ' ≤ 基线 ' + base.max + '（棘轮，注释已剥离）')
