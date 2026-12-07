#!/usr/bin/env node
/**
 * 源码覆盖率报告（函数级，无阈值）。
 *
 * 现状：测试全部通过 `client.js` 这一份产物执行/抠函数，直接对 src/ 跑覆盖率会全是 0。
 * 这里利用构建契约「client.js 行号 = 分片顺序拼接的行号」（见 build.mjs），把 V8 覆盖率
 * 里 client.js 的函数起始偏移映射回 `<分片>:<行>`，给出每个分片的「函数被调用过」比例。
 *
 * 只做可视化，不设阈值：目的是回答「哪些分片根本没有测试碰过」，
 * 而不是用一个数字卡发布。跑一次 = 完整 npm test（会慢一倍），所以不进 npm test。
 *
 * 用法：npm run coverage:src
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const covDir = mkdtempSync(path.join(os.tmpdir(), 'zr-cov-'))
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'

let status = 1
try {
  const run = spawnSync(npm, ['test'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, NODE_V8_COVERAGE: covDir },
    shell: process.platform === 'win32',
  })
  if (run.status !== 0) {
    console.error('FAIL  npm test 未通过，覆盖率没有意义（退出码 ' + run.status + '）')
    process.exit(run.status || 1)
  }

  const bundle = readFileSync(path.join(root, 'client.js'), 'utf8')
  const lineStarts = [0]
  for (let i = 0; i < bundle.length; i++) if (bundle.charCodeAt(i) === 10) lineStarts.push(i + 1)
  const lineOf = (offset) => {
    let lo = 0, hi = lineStarts.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (lineStarts[mid] <= offset) lo = mid; else hi = mid - 1
    }
    return lo + 1
  }

  const files = readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js')).sort()
  const shards = []
  let start = 1
  for (const f of files) {
    const text = readFileSync(path.join(root, 'src', f), 'utf8')
    const lines = (text.match(/\n/g) || []).length + (text.endsWith('\n') ? 0 : 1)
    shards.push({ file: f, start, end: start + lines - 1 })
    start += lines
  }
  const shardOf = (line) => {
    let lo = 0, hi = shards.length - 1
    while (lo <= hi) {
      const mid = (lo + hi) >> 1
      if (line < shards[mid].start) hi = mid - 1
      else if (line > shards[mid].end) lo = mid + 1
      else return shards[mid]
    }
    return null
  }

  // 同一个函数在 130 个子进程里各出现一次：按「产物内起始偏移」合并，任一次被调用即算覆盖。
  const fns = new Map()
  const walk = (dir) => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name)
      if (ent.isDirectory()) { walk(p); continue }
      if (!ent.name.endsWith('.json')) continue
      let data
      try { data = JSON.parse(readFileSync(p, 'utf8')) } catch (e) { continue }
      for (const script of (data.result || [])) {
        // vm.runInContext 里的 filename 是裸 'client.js'；模块加载是 file:///…/client.js。
        if (!script.url || (script.url !== 'client.js' && !script.url.endsWith('/client.js'))) continue
        for (const fn of (script.functions || [])) {
          const range = (fn.ranges || [])[0]
          if (!range) continue
          const key = range.startOffset
          const prev = fns.get(key) || { name: fn.functionName || '(anonymous)', count: 0 }
          for (const r of (fn.ranges || [])) if (r.count > 0) { prev.count += r.count; break }
          fns.set(key, prev)
        }
      }
    }
  }
  walk(covDir)

  const per = new Map(shards.map((s) => [s.file, { total: 0, hit: 0 }]))
  for (const [offset, fn] of fns) {
    const shard = shardOf(lineOf(offset))
    if (!shard) continue
    const row = per.get(shard.file)
    row.total += 1
    if (fn.count > 0) row.hit += 1
  }

  console.log('')
  console.log('函数覆盖率（client.js → 分片行映射；仅可视化，无阈值）')
  console.log('  分片'.padEnd(26) + '函数'.padStart(6) + '覆盖'.padStart(6) + '比例'.padStart(8))
  let tt = 0, th = 0
  for (const s of shards) {
    const row = per.get(s.file)
    tt += row.total
    th += row.hit
    const pct = row.total ? (100 * row.hit / row.total).toFixed(0) + '%' : '-'
    console.log('  ' + s.file.padEnd(24) + String(row.total).padStart(6) + String(row.hit).padStart(6) + pct.padStart(8))
  }
  console.log('  ' + '合计'.padEnd(24) + String(tt).padStart(6) + String(th).padStart(6)
    + (tt ? (100 * th / tt).toFixed(0) + '%' : '-').padStart(8))
  console.log('')
  status = 0
} finally {
  try { rmSync(covDir, { recursive: true, force: true }) } catch (e) { /* ignore */ }
}
process.exit(status)
