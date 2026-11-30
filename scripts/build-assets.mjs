#!/usr/bin/env node
/**
 * 构建期的包资源产出：把可走官方 package-assets 通道的图片复制到 lib/assets/，
 * 文件名里插入内容 revision（字节 SHA-1 摘要的前 12 位十六进制），并写出一份引用清单。
 *
 * 为什么需要它（2026-11-30 修订 4）：
 *   宿主的 client-modules 提供官方资源通道 `/plugins/<pkg>/assets/<path>`：
 *     · 走包的 `"./assets/*": "./lib/assets/*"` 导出（Node 的 require.resolve 解析自引用）；
 *     · 文件名里带内容 revision —— 官方构建把「内容指纹」插进扩展名之前，
 *       所以**一个 URL 永远对应一份内容**，响应可以带 immutable 一年缓存；
 *     · 带 ETag（就是路径本身）、304、nosniff，SVG 另带 CSP script-src 'none'。
 *   官方那份资源清单在 dsh-client-modules/src/assets.ts：
 *     PACKAGE_ASSET_MEDIA_TYPES 只收 .svg/.png/.webp/.jpg/.jpeg
 *     PACKAGE_ASSET_EXPORT = './assets/*'，唯一接受的目标是 './lib/assets/*'
 *
 * 为什么字体不走这条通道：
 *   woff2 不在官方媒体类型白名单里（白名单只有那 5 种图片格式），
 *   走官方通道会 404。字体仍然由插件自己的 assets 路由提供（index.js 的 ASSET_DIRS），
 *   这不是重复造轮子，是官方通道的硬限制。
 *
 * 为什么这一步在**构建期**而不是运行期：
 *   官方路由用 require.resolve 精确匹配路径，文件名必须与客户端引用**逐字节一致**，
 *   所以文件名里的 revision 必须在构建期定下来；客户端引用也要用同一份清单。
 *
 * 产物：
 *   lib/assets/<subdir>/<name>-<rev><ext>   —— 官方通道可服务
 *   lib/assets-manifest.json                —— 客户端引用清单（原路径 -> emitted 路径）
 *
 * 用法：node scripts/build-assets.mjs [--check]
 *   --check 只校验「清单与磁盘一致」，不写文件（进 verify:all）。
 */
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync, rmSync, copyFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

/** 官方白名单（dsh-client-modules/src/assets.ts 的 PACKAGE_ASSET_MEDIA_TYPES）。 */
const OFFICIAL_MEDIA_TYPES = new Map([
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
])

/** 走官方通道的子目录（其余仍由插件自建路由提供）。 */
const OFFICIAL_SUBDIRS = ['bg', 'logo']

/** revision 长度：与官方一致（内容 SHA-1 摘要的前 12 位十六进制）。 */
const REVISION_LENGTH = 12

const args = process.argv.slice(2)
const check = args.includes('--check')

/** 官方文件名规则：在扩展名之前插入 revision（assets.ts 的 packageAssetRevisionedPath）。 */
function revisionedPath(relPath, rev) {
  const dot = relPath.lastIndexOf('.')
  return dot > relPath.lastIndexOf('/') + 1
    ? `${relPath.slice(0, dot)}-${rev}${relPath.slice(dot)}`
    : `${relPath}-${rev}`
}

/** 内容 revision：字节 SHA-1 的前 12 位十六进制（assets.ts 的 packageAssetRevision）。 */
function revisionOf(bytes) {
  return createHash('sha1').update(bytes).digest('hex').slice(0, REVISION_LENGTH)
}

function walk(dir, rel, out) {
  let names = []
  try { names = readdirSync(dir) } catch (e) { return out }
  for (const name of names.sort()) {
    const full = join(dir, name)
    const st = statSync(full)
    const r = rel ? rel + '/' + name : name
    if (st.isDirectory()) walk(full, r, out)
    else out.push(r)
  }
  return out
}

// ---- 1. 收集源文件 ----
// 只产出**客户端实际引用**的资源：清单里多一个文件，就多一份包内容，
// 而官方路由按包导出解析，多余文件既没用又占体积。
// 引用关系从 **src/ 分片**里读（zrPkgAssetUrl('bg/x.webp') 与 ZR_ASSET_MANIFEST['logo/x.svg']）——
// 不能读 client.js：client.js 里内联了 src/09-assets.js（清单本身），
// 读产物就变成「产物依赖清单、清单依赖产物」的循环。
const srcRoot = join(root, 'assets')
const srcDir = join(root, 'src')
const srcFiles = readdirSync(srcDir).filter((f) => f.endsWith('.js') && f !== '09-assets.js')
const srcCode = srcFiles.map((f) => readFileSync(join(srcDir, f), 'utf8')).join('\n')
const wanted = new Set()
for (const m of srcCode.matchAll(/zrPkgAssetUrl\('([^']+)'\)/g)) wanted.add(m[1])
for (const m of srcCode.matchAll(/ZR_ASSET_MANIFEST\['([^']+)'\]/g)) wanted.add(m[1])

const sources = []
for (const key of [...wanted].sort()) {
  // key 形如 'bg/xxx.webp'：子目录必须在白名单内，扩展名必须在官方媒体类型里
  const slash = key.indexOf('/')
  if (slash < 0) continue
  const sub = key.slice(0, slash)
  const rel = key.slice(slash + 1)
  if (!OFFICIAL_SUBDIRS.includes(sub)) continue
  const ext = rel.slice(rel.lastIndexOf('.')).toLowerCase()
  if (!OFFICIAL_MEDIA_TYPES.has(ext)) continue
  const full = join(srcRoot, sub, rel)
  if (!existsSync(full)) {
    console.error('[build-assets] 客户端引用了不存在的源文件：assets/' + key)
    process.exit(1)
  }
  sources.push({ sub, rel })
}
if (!sources.length) {
  console.error('[build-assets] 找不到客户端引用的可走官方通道的资源（assets/bg、assets/logo 下的图片）')
  process.exit(1)
}

// ---- 2. 算 revision、写清单 ----
const manifest = { revision: REVISION_LENGTH, entries: {} }
for (const s of sources) {
  const bytes = readFileSync(join(srcRoot, s.sub, s.rel))
  const rev = revisionOf(bytes)
  const emitted = revisionedPath(s.sub + '/' + s.rel, rev)
  manifest.entries[s.sub + '/' + s.rel] = emitted
}

const manifestPath = join(root, 'lib', 'assets-manifest.json')
const manifestText = JSON.stringify(manifest, null, 2) + '\n'

if (check) {
  // 校验模式：清单必须与当前磁盘内容一致，且 lib/assets/ 里必须有对应文件。
  let bad = []
  let current = null
  try { current = JSON.parse(readFileSync(manifestPath, 'utf8')) } catch (e) { current = null }
  if (!current) {
    console.error('[build-assets] 没有 lib/assets-manifest.json —— 跑 node scripts/build-assets.mjs 生成')
    process.exit(1)
  }
  for (const s of sources) {
    const key = s.sub + '/' + s.rel
    const bytes = readFileSync(join(srcRoot, s.sub, s.rel))
    const want = revisionedPath(key, revisionOf(bytes))
    const got = current.entries ? current.entries[key] : null
    if (got !== want) {
      bad.push('清单与磁盘不一致：' + key + '（清单 ' + got + ' / 实际 ' + want + '）')
      continue
    }
    const outFile = join(root, 'lib', 'assets', got)
    if (!existsSync(outFile)) {
      bad.push('lib/assets 里缺文件：' + got + '（跑 node scripts/build-assets.mjs）')
      continue
    }
    if (!readFileSync(outFile).equals(bytes)) {
      bad.push('lib/assets 里的文件内容与源不一致：' + got)
    }
  }
  // 反向：lib/assets 里有多余文件（源已删）
  const emittedSet = new Set(Object.values(current.entries || {}))
  const libDir = join(root, 'lib', 'assets')
  if (existsSync(libDir)) {
    for (const rel of walk(libDir, '', [])) {
      if (!emittedSet.has(rel)) bad.push('lib/assets 里有多余文件（源已删）：' + rel)
    }
  }
  if (bad.length) {
    console.error('[build-assets] ' + bad.length + ' 项不一致：')
    for (const b of bad.slice(0, 20)) console.error('  - ' + b)
    process.exit(1)
  }
  console.log('[build-assets] PASS  ' + sources.length + ' 个资源：清单与磁盘一致，lib/assets 无多余文件')
  process.exit(0)
}

// ---- 3. 写出 lib/assets/ 与清单 ----
const libAssets = join(root, 'lib', 'assets')
try { rmSync(libAssets, { recursive: true, force: true }) } catch (e) { /* ignore */ }
mkdirSync(libAssets, { recursive: true })
for (const s of sources) {
  const emitted = manifest.entries[s.sub + '/' + s.rel]
  const dest = join(libAssets, emitted)
  mkdirSync(dirname(dest), { recursive: true })
  copyFileSync(join(srcRoot, s.sub, s.rel), dest)
}
mkdirSync(dirname(manifestPath), { recursive: true })
writeFileSync(manifestPath, manifestText, 'utf8')
console.log('[build-assets] 已产出 lib/assets/：' + sources.length + ' 个资源（文件名带内容 revision）+ lib/assets-manifest.json')
