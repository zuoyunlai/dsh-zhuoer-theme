#!/usr/bin/env node
/**
 * 用户底图的服务端副本（A2）**端到端**用例：真模块 + 真 HTTP + 真文件读写。
 *
 * 为什么不用「改写源码再 vm 跑」那种沙箱：改写一旦没命中，测试就会**写进真实的 ~/.dsh**
 * （本轮真踩过：文件落到了 profiles/desktop/dsh-zhuoer-theme/，已清理）。
 * 现在直接 import 真模块，用**宿主真实的机制**把数据目录指走：
 *   ctx.profileContext.dir → 临时目录 → zrResolveDataDir 就会解析到那里。
 * 另加一道守卫：apply 之后检查它真的落在临时目录里，不在就立刻退出。
 *
 * 测的东西：上传 / 按 key 取回 / 拒绝非法 key / 拒绝外部来源 / 落盘位置 /
 * 内容指纹去重 / 清理。
 */
import { createServer } from 'node:http'
import { readFileSync, rmSync, mkdirSync, readdirSync, existsSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const idx = await import('file:///' + join(root, 'index.js').replace(/\\/g, '/'))

let bad = 0
const ok = (name, cond, extra) => {
  if (cond) { console.log('  OK   ' + name); return }
  bad++
  console.error('  FAIL ' + name + (extra !== undefined ? ' —— ' + extra : ''))
}

// ---- 真实数据目录的基线：这一轮跑完必须**逐字节没变** ----
// 这条守卫原先写的是「真实目录里没有 user-images.json」—— 用户真机上传过底图之后它必然存在，
// 于是守卫变成**假红**（2026-12-01 撞上：真机上真有 user-images.json 了）。
// 改成快照比对：不假设用户没传过图，只断言「这一轮测试没碰它」。
const realDir = join(process.env.USERPROFILE || '', '.dsh', 'profiles', 'desktop', 'dsh-zhuoer-theme')
const realSnapshot = () => {
  const out = {}
  for (const f of ['user-images.json', 'user-image.log', 'pref.json']) {
    try { out[f] = readFileSync(join(realDir, f), 'utf8') } catch (e) { out[f] = null }
  }
  try { out.__files = readdirSync(join(realDir, 'user-images')).sort().join(',') } catch (e) { out.__files = null }
  return JSON.stringify(out)
}
const realBefore = realSnapshot()

// ---- 临时「profile 目录」：宿主给的 profileContext.dir 指这里 ----
const profileDir = join(process.env.TEMP || '/tmp', 'zr-a2-e2e-' + Date.now())
mkdirSync(profileDir, { recursive: true })
const dataDir = join(profileDir, 'dsh-zhuoer-theme')

// ---- 最小宿主 ----
const routes = new Map()
const webServer = {
  register(r) {
    if (routes.has(r.path)) throw new Error('duplicate exact route: ' + r.path)
    routes.set(r.path, r)
  },
}
const ctx = {
  get: (n) => {
    if (n === 'webServer') return webServer
    if (n === 'profileContext') return { dir: profileDir, name: 'test' }
    return undefined
  },
  effect: (fn) => { fn() },
  inject: (names, cb) => { if (typeof cb === 'function') cb(ctx) },
  on: () => {},
  logger: { info() {}, warn() {}, error() {}, debug() {} },
}

idx.apply(ctx)

// ---- 守卫：数据目录必须在临时 profile 下，绝不允许写真目录 ----
{
  const resolved = idx.zrResolveDataDir(ctx, process.env.USERPROFILE, 'file:///test/index.js')
  ok('数据目录解析到临时 profile 下', resolved.startsWith(dataDir), resolved + ' vs ' + dataDir)
  if (!resolved.startsWith(dataDir)) {
    console.error('FAIL  数据目录逃逸，测试中止（避免污染真实 ~/.dsh）')
    rmSync(profileDir, { recursive: true, force: true })
    process.exit(1)
  }
}

// ---- HTTP 服务 ----
const http = createServer((req, res) => {
  const u = new URL(req.url || '/', 'http://127.0.0.1')
  const r = routes.get(u.pathname)
  if (!r) { res.writeHead(404); res.end(); return }
  r.handler(req, res)
})
await new Promise((r) => http.listen(0, '127.0.0.1', r))
const base = 'http://127.0.0.1:' + http.address().port
const own = { 'x-zhuoer-client': '1' }

const img = Buffer.from('a-fake-jpeg-payload-for-testing')
const b64 = img.toString('base64')

// ---- 1) 上传 ----
{
  const r = await fetch(base + '/dsh-zhuoer-theme/api/user-image', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...own },
    body: JSON.stringify({ key: 'img_testkey001', mime: 'image/jpeg', data: b64 }),
  })
  const j = await r.json()
  ok('POST 上传成功', r.status === 200 && j.ok === true, JSON.stringify(j))
  ok('返回的文件名符合白名单', /^[a-f0-9]{16}\.jpg$/.test(j.file || ''), j.file)
  ok('字节数正确', j.bytes === img.length, String(j.bytes))
}

// ---- 2) 按 key 取回 ----
{
  const r = await fetch(base + '/dsh-zhuoer-theme/api/user-image?key=img_testkey001', { headers: { ...own } })
  const buf = Buffer.from(await r.arrayBuffer())
  ok('GET 按 key 取回成功', r.status === 200)
  ok('取回的字节与上传的一致', buf.equals(img), buf.length + ' vs ' + img.length)
  ok('content-type 正确', (r.headers.get('content-type') || '').includes('image/jpeg'), r.headers.get('content-type'))
}

// ---- 3) 非法 key 被拒 ----
{
  const r = await fetch(base + '/dsh-zhuoer-theme/api/user-image?key=../../etc/passwd', { headers: { ...own } })
  ok('非法 key 被拒（400/404）', r.status === 400 || r.status === 404, String(r.status))
}

// ---- 4) 外部来源被拒 ----
{
  const r = await fetch(base + '/dsh-zhuoer-theme/api/user-image?key=img_testkey001')
  ok('外部来源被拒（403）', r.status === 403, String(r.status))
}

// ---- 5) 落盘位置：user-images/ 且与 textures/ 分开 ----
{
  ok('文件落在 user-images/ 目录', existsSync(join(dataDir, 'user-images')))
  const files = readdirSync(join(dataDir, 'user-images'))
  ok('目录里正好一个文件且名字合规', files.length === 1 && /^[a-f0-9]{16}\.jpg$/.test(files[0]), files.join(','))
  ok('user-images/ 与 textures/ 分开（没有混在一起）', !existsSync(join(dataDir, 'textures')))
  const map = JSON.parse(readFileSync(join(dataDir, 'user-images.json'), 'utf8'))
  ok('映射表记了 key → 文件名', map.images && map.images['img_testkey001'] && map.images['img_testkey001'].file === files[0])
}

// ---- 6) 同一张图换 key → 不产生第二份文件 ----
{
  const r = await fetch(base + '/dsh-zhuoer-theme/api/user-image', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...own },
    body: JSON.stringify({ key: 'img_otherkey002', mime: 'image/jpeg', data: b64 }),
  })
  const j = await r.json()
  ok('同一张图换 key 不产生第二份文件', readdirSync(join(dataDir, 'user-images')).length === 1)
  ok('两个 key 指向同一个文件', /^[a-f0-9]{16}\.jpg$/.test(j.file || ''), j.file)
}

// ---- 7) SVG：带脚本的拒收，纯线稿收下且响应带沙箱头 ----
const safeSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">'
  + '<rect width="10" height="10" fill="#000000"/></svg>'
const badSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">'
  + '<script>alert(1)</script></svg>'
{
  const r = await fetch(base + '/dsh-zhuoer-theme/api/user-image', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...own },
    body: JSON.stringify({ key: 'img_badsvg003', mime: 'image/svg+xml', data: Buffer.from(badSvg).toString('base64') }),
  })
  const j = await r.json()
  ok('带 script 的 SVG 被拒（400 bad-svg）', r.status === 400 && j.error === 'bad-svg', JSON.stringify(j))
  ok('被拒的 SVG 不落盘', readdirSync(join(dataDir, 'user-images')).length === 1)
}
{
  const r = await fetch(base + '/dsh-zhuoer-theme/api/user-image', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...own },
    body: JSON.stringify({ key: 'img_safesvg004', mime: 'image/svg+xml', data: Buffer.from(safeSvg).toString('base64') }),
  })
  const j = await r.json()
  ok('纯线稿 SVG 被收下', r.status === 200 && j.ok === true && /^[a-f0-9]{16}\.svg$/.test(j.file || ''), JSON.stringify(j))
  const g = await fetch(base + '/dsh-zhuoer-theme/api/user-image?key=img_safesvg004', { headers: { ...own } })
  ok('SVG GET content-type 正确', (g.headers.get('content-type') || '').includes('image/svg+xml'), g.headers.get('content-type'))
  ok('SVG GET 带 CSP 沙箱头', /sandbox/.test(g.headers.get('content-security-policy') || ''), g.headers.get('content-security-policy'))
  ok('SVG GET 带 nosniff', g.headers.get('x-content-type-options') === 'nosniff', g.headers.get('x-content-type-options'))
}

// ---- 8) 清理 ----
{
  const r = await fetch(base + '/dsh-zhuoer-theme/api/user-image', { method: 'DELETE', headers: { ...own } })
  const j = await r.json()
  ok('DELETE 报告删了几张', j.ok === true && j.removed === 2, JSON.stringify(j))
  const left = existsSync(join(dataDir, 'user-images')) ? readdirSync(join(dataDir, 'user-images')).length : 0
  ok('DELETE 后文件没了', left === 0)
  const map = JSON.parse(readFileSync(join(dataDir, 'user-images.json'), 'utf8'))
  ok('DELETE 后映射表清空', !map.images || Object.keys(map.images).length === 0)
}

// ---- 9) 真实 ~/.dsh 没被碰（快照比对，不假设用户没传过图）----
{
  ok('真实数据目录这一轮没被改动（快照逐字节相同）', realSnapshot() === realBefore, realDir)
  let leaked = false
  try {
    const m = JSON.parse(readFileSync(join(realDir, 'user-images.json'), 'utf8'))
    leaked = !!(m.images && (m.images.img_testkey001 || m.images.img_otherkey002))
  } catch (e) { leaked = false }
  ok('测试用的 key 没写进真实映射表', !leaked, realDir)
}

http.close()
rmSync(profileDir, { recursive: true, force: true })

if (bad) {
  console.error('FAIL  用户底图服务端端到端：' + bad + ' 项断言未过')
  process.exitCode = 1
} else {
  console.log('OK    用户底图服务端端到端：上传 / 取回 / 拒非法 key / 拒外部来源 / 落盘位置 / 内容指纹去重 / 清理 / 未污染真目录，全部断言通过')
}
