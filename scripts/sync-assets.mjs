#!/usr/bin/env node
/**
 * 把包资源清单生成到 src/09-assets.js（构建期产物，勿手改）。
 *
 * 为什么要有这一层：
 *   客户端要引用走官方 package-assets 通道的资源，URL 形如
 *     plugins/dsh-zhuoer-theme/assets/bg/bg-miami-<revision>.webp
 *   其中 <revision> 是**内容指纹**（字节 SHA-1 的前 12 位）——
 *   官方构建把指纹插进文件名，所以一个 URL 永远对应一份内容，
 *   响应才能带 immutable 一年缓存（dsh-client-modules/src/assets.ts）。
 *
 * 为什么必须生成而不是运行时 import：
 *   client.js 被宿主合并进 /plugins/??a,b,c 打包请求，import.meta.url 指向那条
 *   合并 URL，相对 import 会解析错。既有范式也一样：themes（sync-themes）、
 *   i18n（sync-i18n）都是「真源 → 生成内联副本」。
 *
 * 为什么指纹不能省：
 *   官方资源路由的 ETag 就是**请求路径本身**（immutable 语义）。
 *   若文件名不带指纹，同名换内容后浏览器会永久拿旧内容 —— 那是真 bug。
 *
 * 用法：node scripts/sync-assets.mjs [--check]
 *   --check 只校验不写（进 verify:all），需要同步时退出码 1。
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const manifestPath = join(root, 'lib', 'assets-manifest.json')
const targetPath = join(root, 'src', '09-assets.js')

if (!existsSync(manifestPath)) {
  console.error('[sync-assets] 没有 lib/assets-manifest.json —— 先跑 node scripts/build-assets.mjs')
  process.exit(1)
}
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const entries = manifest.entries || {}

const header = `    // ---- 包资源清单（2026-11-30 修订 4，生成物，勿手改）----
    //
    // 走宿主官方的 package-assets 通道：/plugins/<pkg>/assets/<path>。
    // 文件名里的 <revision> 是内容指纹（字节 SHA-1 前 12 位），由 scripts/build-assets.mjs 产出。
    // 一个 URL 永远对应一份内容，响应可以带 immutable 缓存。
    //
    // 只有官方媒体类型白名单里的资源走这条通道（.svg/.png/.webp/.jpg/.jpeg）；
    // 字体（.woff2）不在白名单，仍由插件自己的 assets 路由提供（见 src/10-themes.js）。
    //
    // 真源：lib/assets-manifest.json —— 改图后跑 npm run build:assets && npm run sync:assets。
    const ZR_ASSET_MANIFEST = `

const body = JSON.stringify(entries, null, 2)
  // 缩进对齐分片风格（4 空格）
  .split('\n')
  .map((line, i) => (i === 0 ? line : '    ' + line))
  .join('\n')
const content = header + body + ';\n'

const check = process.argv.includes('--check')
if (check) {
  if (!existsSync(targetPath)) {
    console.error('[sync-assets] src/09-assets.js 不存在 —— 跑 node scripts/sync-assets.mjs 生成')
    process.exit(1)
  }
  const cur = readFileSync(targetPath, 'utf8')
  if (cur !== content) {
    console.error('[sync-assets] src/09-assets.js 与 lib/assets-manifest.json 不一致 —— 跑 node scripts/sync-assets.mjs')
    process.exit(1)
  }
  console.log('[sync-assets] PASS  资源清单与 lib/assets-manifest.json 一致（' + Object.keys(entries).length + ' 项）')
  process.exit(0)
}

writeFileSync(targetPath, content, 'utf8')
console.log('[sync-assets] 已生成 src/09-assets.js：' + Object.keys(entries).length + ' 项')
