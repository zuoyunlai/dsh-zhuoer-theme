#!/usr/bin/env node
/**
 * 双装配回归：同一 server 里插件被装配两次（desktop / web 两份 profile 各注一次）时，
 * 宿主的 webServer.register 对同路径会硬抛 "duplicate exact route"。
 * 这里用一个「重复即抛」的假 webServer 模拟宿主，装配两次，断言：
 *   1) 第二次不会抛；2) 每个路径只注册一次；3) 注册集合与磁盘事实完全一致；
 *   4) 状态落成 endpoint-mounted。
 *
 * 隔离：DSH_HOME 指向临时目录（不写用户真实的 ~/.dsh），跑完删除。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'zr-routes-'))
process.env.DSH_HOME = home
delete process.env.DSH_PROFILE

const cleanup = () => { try { fs.rmSync(home, { recursive: true, force: true }) } catch (e) { /* ignore */ } }
process.on('exit', cleanup)

const mod = await import(pathToFileURL(path.resolve('index.js')).href)

const seen = new Map()
const ws = {
  register(route) {
    if (seen.has(route.path)) throw new Error('duplicate exact route "' + route.path + '"')
    seen.set(route.path, route)
  },
}
const injected = { get: (n) => (n === 'webServer' ? ws : null) }
const makeCtx = () => ({
  get: () => null,
  inject: (deps, fn) => { if (deps.includes('webServer')) fn(injected) },
  effect: (fn) => fn(),
})

let threw = null
try {
  mod.apply(makeCtx(), {})
  mod.apply(makeCtx(), {})   // 第二次装配：修复前这里就抛 duplicate
} catch (e) { threw = e }

assert.equal(threw, null, '第二次装配不应抛错：' + (threw && threw.message))

// 注册集合 = 9 条 API + 磁盘上现有的每一个字体文件（不许多、不许少）。
const API_PATHS = [
  '/dsh-zhuoer-theme/api/report',
  '/dsh-zhuoer-theme/api/nonce',
  '/dsh-zhuoer-theme/api/texture',
  '/dsh-zhuoer-theme/api/user-image',
  '/dsh-zhuoer-theme/api/last-theme',
  '/dsh-zhuoer-theme/api/pref',
  '/dsh-zhuoer-theme/api/boot-colors',
  '/dsh-zhuoer-theme/api/gen-theme',
  '/dsh-zhuoer-theme/api/ztheme-import',
]
const fontDir = path.join('assets', 'fonts')
const fontPaths = fs.readdirSync(fontDir)
  .filter((f) => f.endsWith('.woff2'))
  .map((f) => '/dsh-zhuoer-theme/assets/fonts/' + f)
const expected = API_PATHS.concat(fontPaths).sort()
const actual = Array.from(seen.keys()).sort()
const missing = expected.filter((p) => !seen.has(p))
const extra = actual.filter((p) => !expected.includes(p))
assert.deepEqual(missing, [], '缺少路由：' + missing.join(', '))
assert.deepEqual(extra, [], '多出未预期的路由：' + extra.join(', '))
assert.deepEqual(actual, expected, '路由集合与磁盘事实不一致')
assert.equal(seen.get('/dsh-zhuoer-theme/api/report').kind, 'exact')

const statusPath = path.join(home, 'dsh-zhuoer-theme', 'plugin-status.json')
const status = JSON.parse(fs.readFileSync(statusPath, 'utf8'))
assert.equal(status.phase, 'endpoint-mounted', '状态应为 endpoint-mounted，实际 ' + status.phase)

console.log('OK    双装配：第二次不抛、' + seen.size + ' 条路由各注册一次（9 API + '
  + fontPaths.length + ' 字体）、状态 endpoint-mounted；DSH_HOME 已隔离')
