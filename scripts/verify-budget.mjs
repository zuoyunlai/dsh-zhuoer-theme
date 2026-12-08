#!/usr/bin/env node
/**
 * client.js 体积预算门（审计 2026-12-07 · 批 6）。
 *
 * 产物会被宿主合并进每个页面的 /plugins/??a,b,c 响应里，体积直接等于每页下载量。
 * 剥注释已经把 1.35 MB 压到 1.09 MB；之后每加一段注释外的代码、每多一个语言词条，
 * 都会静默回涨。这里把「当前体量 + 一点余量」钉成上限，涨破就要在评审里给出理由，
 * 而不是等用户觉得加载慢。
 *
 * 门槛是**字节数**（下载看字节），不是字符数；1,150,000 字节 ≈ 1.097 MiB。
 * 真的需要抬高时，改常量并在 CHANGELOG 说明为什么。
 */
import { statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const file = join(root, 'client.js')
const BUDGET = 1150000

let bytes
try {
  bytes = statSync(file).size
} catch (e) {
  console.error('FAIL  找不到 client.js：先跑 node build.mjs')
  process.exit(1)
}

if (bytes > BUDGET) {
  console.error('FAIL  client.js ' + bytes + ' 字节，超过预算 ' + BUDGET + ' 字节（多 '
    + (bytes - BUDGET) + '）。')
  console.error('      先看是不是注释没剥、词表重复，或某段调试代码该收进 zrDebug()。')
  console.error('      确需抬高预算：改 scripts/verify-budget.mjs 的 BUDGET，并在 CHANGELOG 说明。')
  process.exit(1)
}

// 下限是防「构建把内容剥没了」的另一种绿：产物突然瘦一大圈同样该被人看一眼。
const FLOOR = 600000
if (bytes < FLOOR) {
  console.error('FAIL  client.js 只有 ' + bytes + ' 字节，低于下限 ' + FLOOR + '：产物可能被剥坏了。')
  process.exit(1)
}

// 余量不足 5% 时提前亮黄：此时还能正常发布，但下一个功能就该先算体积账。
const NEAR = Math.floor(BUDGET * 0.95)
if (bytes > NEAR) {
  console.warn('WARN  client.js ' + bytes + ' 字节，已用预算 ' + (bytes / BUDGET * 100).toFixed(1)
    + '%（>95%），余量仅 ' + (BUDGET - bytes) + ' 字节；下个功能先算体积账。')
}

console.log('OK    client.js ' + bytes + ' 字节 ≤ 预算 ' + BUDGET
  + '（余量 ' + (BUDGET - bytes) + '，下限 ' + FLOOR + '）')
