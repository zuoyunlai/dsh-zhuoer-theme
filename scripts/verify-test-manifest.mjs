#!/usr/bin/env node
/**
 * 脚本清单门：`scripts/*.mjs` 要么被 npm scripts 接线，要么在**人工工具白名单**里写明用途。
 *
 * 为什么需要：仓里 128 个脚本中有 11 个长期没人调用（测量/取证/截图类）。
 * 它们未必该进 CI（依赖真机或浏览器），但「不知道谁在用、什么时候用」本身就是债。
 * 这道门把「没接线」变成一份带理由的清单：新脚本忘了接线会红，白名单里的脚本删了也会红。
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const scriptsDir = join(root, 'scripts')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

// 人工工具：不进 CI，但写明「什么时候跑」。新增条目必须同时写理由。
const MANUAL = {
  'analyze-pixels.mjs': '真机截图取色分析，需先采集视觉产物',
  'asar-extract.mjs': '从本机 app.asar 解包取证（宿主版本核对）',
  'boot-probe-report.mjs': '读取真机首屏配色报告',
  'check-i18n-length.mjs': '译文长度人工巡检（一次性）',
  'host-shortcut-keys.mjs': '从宿主快照提取键位，更新 contracts/host-shortcuts.json 用',
  'measure-glass-raster-real.mjs': '真机玻璃层光栅测量（需浏览器/宿主运行）',
  'measure-glass-raster.mjs': '玻璃层光栅测量（离线版）',
  'mk-locale.mjs': '生成宿主 locale 元数据（发布前手动）',
  'probe-report-endpoint.mjs': '连真机端点取证（需宿主运行）',
  'shot-docs.mjs': '文档截图采集（需浏览器）',
  'verify-shortcut-claim.mjs': '真机快捷键声明核验（需宿主运行，含墙钟等待）',
}

const referenced = new Set()
for (const cmd of Object.values(pkg.scripts || {})) {
  for (const m of String(cmd).matchAll(/scripts\/([\w.-]+\.mjs)/g)) referenced.add(m[1])
}

const all = readdirSync(scriptsDir).filter((f) => f.endsWith('.mjs')).sort()
const problems = []
for (const f of all) {
  if (referenced.has(f)) continue
  if (!MANUAL[f]) problems.push(f + '：未接线，也没写进人工工具白名单')
}
for (const f of Object.keys(MANUAL)) {
  if (!existsSync(join(scriptsDir, f))) problems.push(f + '：白名单里有，磁盘上却没有（删了脚本要同步删条目）')
}

if (problems.length) {
  console.error('FAIL  脚本清单 ' + problems.length + ' 项：')
  for (const p of problems) console.error('  - ' + p)
  process.exit(1)
}
console.log('OK    脚本清单：' + all.length + ' 个脚本，'
  + referenced.size + ' 个已接线，' + Object.keys(MANUAL).length + ' 个人工工具均注明用途')
