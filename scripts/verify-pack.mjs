#!/usr/bin/env node
/**
 * 发布包清单门：`npm pack --dry-run` 的结果必须与快照**逐文件一致**。
 *
 * 为什么需要：`files` 白名单曾经同时收录 `assets/bg` 与 `lib/assets`（同一批底图两份），
 * 包体白胖 0.46 MB；而 CI 只跑 npm test，没有任何东西看 tarball 里到底装了什么。
 * 这里把「装哪些文件」钉成合同：多一个（误收源码/临时物）、少一个（漏发资源）都判红。
 *
 * 用法：
 *   node scripts/verify-pack.mjs            # 比对
 *   node scripts/verify-pack.mjs --update   # 重新生成快照（发布内容变化时才跑）
 */
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const snapPath = join(root, 'contracts', 'pack-files.json')
const update = process.argv.includes('--update')

const raw = execSync('npm pack --dry-run --json --ignore-scripts', {
  cwd: root,
  encoding: 'utf8',
  maxBuffer: 32 * 1024 * 1024,
  stdio: ['ignore', 'pipe', 'pipe'],
})
const info = JSON.parse(raw)[0]
if (!info || !Array.isArray(info.files)) throw new Error('npm pack --json 没有 files 列表')
const files = info.files.map((f) => f.path).sort()

// 白名单之外的目录一律不许进包：即便有人误改了 files，这条也会先红。
const FORBIDDEN = [
  'src/', 'scripts/', 'docs/', 'i18n/', 'contracts/', 'market/', 'visual/',
  'faults/', 'dsh-image-gen/', 'assets/bg/',
]
const leaked = files.filter((p) => FORBIDDEN.some((pre) => p.startsWith(pre)))
if (leaked.length) {
  console.error('FAIL  包里有不该发布的路径：')
  for (const p of leaked.slice(0, 20)) console.error('  - ' + p)
  process.exit(1)
}

if (update) {
  writeFileSync(snapPath, JSON.stringify({
    $comment: 'npm pack 文件清单快照。发布内容变化时跑 node scripts/verify-pack.mjs --update。',
    entryCount: files.length,
    files,
  }, null, 2) + '\n', 'utf8')
  console.log('WROTE 包清单快照：' + files.length + ' 个文件 → ' + snapPath)
  process.exit(0)
}

if (!existsSync(snapPath)) {
  console.error('FAIL  没有包清单快照（先跑 node scripts/verify-pack.mjs --update）')
  process.exit(1)
}
const snap = JSON.parse(readFileSync(snapPath, 'utf8'))
const want = (snap.files || []).slice().sort()
const missing = want.filter((p) => !files.includes(p))
const added = files.filter((p) => !want.includes(p))
if (missing.length || added.length) {
  console.error('FAIL  包清单与快照不一致（快照 ' + want.length + ' / 实际 ' + files.length + '）')
  for (const p of missing.slice(0, 20)) console.error('  MISSING  ' + p)
  for (const p of added.slice(0, 20)) console.error('  ADDED    ' + p)
  console.error('确认变更符合预期后跑 node scripts/verify-pack.mjs --update')
  process.exit(1)
}
console.log('OK    发布包清单：' + files.length + ' 个文件与快照一致，无源码/构建物混入')
