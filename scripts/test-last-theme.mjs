#!/usr/bin/env node
/**
 * 生效色板（last-theme.json）形状校验的无头测试（R-03 / F-09）。
 * 直接用 index.js 导出的 zrLastThemeShape —— 测的是线上那份实现，不复制。
 *
 * 为什么值得测：这份 JSON 是「对话之外唯一能读到最终色板」的通道，
 * 它放行什么形状，决定了审计方读到的是结论还是一堆垃圾。
 */
import { zrLastThemeShape, apply } from '../index.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

let n = 0
const ok = (name, fn) => { fn(); n++; console.log('ok    ' + name) }

const light = {
  '--dsw-alias-bg-base': '#F2ECFF',
  '--dsw-alias-label-primary': '#201a2b',
  '--dsw-alias-brand-primary': '#c2410c',
  '--dsw-alias-border-l1': '#d8d0e6',
}
const dark = {
  '--dsw-alias-bg-base': '#0b0518',
  '--dsw-alias-label-primary': '#ece6f5',
}

ok('合法输入：通过、hex 归一为小写、锚点数正确', () => {
  const r = zrLastThemeShape({ id: 'cabc123', label: '霓虹野火', base: 'zhuoer', light: light, dark: dark })
  assert.equal(r.ok, true)
  assert.equal(r.spec.light['--dsw-alias-bg-base'], '#f2ecff')
  assert.equal(r.anchors, 4)
  assert.equal(r.darkAnchors, 2)
  assert.ok(r.bytes > 0)
})

ok('非对象输入一律拒绝', () => {
  for (const v of [null, undefined, 0, 'x', [], true]) {
    assert.equal(zrLastThemeShape(v).ok, false)
  }
  assert.equal(zrLastThemeShape(null).reason, 'not-object')
})

ok('没有浅色表 → no-light（宁可 400 也不写空结论）', () => {
  const r = zrLastThemeShape({ light: {}, dark: dark })
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'no-light')
  assert.equal(zrLastThemeShape({ light: { '--dsw-alias-bg-base': 'red' } }).reason, 'no-light')
})

ok('只收 6 位 hex 与 --dsw-alias/specific 前缀，其余静默丢弃', () => {
  const r = zrLastThemeShape({
    light: {
      '--dsw-alias-bg-base': '#ffffff',
      '--dsw-alias-label-primary': 'rgb(1,2,3)',
      '--other-token': '#000000',
      '--dsw-alias-brand-primary': '#ABC',
      '--dsw-specific-bubble': '#101010',
    },
  })
  assert.equal(r.ok, true)
  assert.deepEqual(Object.keys(r.spec.light).sort(), ['--dsw-alias-bg-base', '--dsw-specific-bubble'])
})

ok('数值与标识符越界被夹回/清空', () => {
  const r = zrLastThemeShape({
    id: 'Bad Id!', base: '9bad', light: light,
    radiusScale: 9,
  })
  assert.equal(r.spec.id, '')
  assert.equal(r.spec.base, '')
  assert.equal(r.spec.radiusScale, 3)
  assert.equal(zrLastThemeShape({ light: light, radiusScale: -5 }).spec.radiusScale, 0)
  assert.equal(zrLastThemeShape({ light: light, radiusScale: NaN }).spec.radiusScale, 1)
})

ok('label / font / bg 超长被截断，缺省有兜底', () => {
  const r = zrLastThemeShape({
    light: light,
    label: 'x'.repeat(80),
    font: { body: 'y'.repeat(200), chat: 7 },
    bg: { source: 'image', key: 'k'.repeat(100) },
  })
  assert.equal(r.spec.label.length, 24)
  assert.equal(r.spec.font.body.length, 64)
  assert.equal(r.spec.font.chat, '')
  assert.equal(r.spec.bg.key.length, 40)
  assert.equal(r.spec.bg.keyLight, '')
})

ok('枚举字段收敛：scheme / textureDecision / autoDark / sampled', () => {
  const r = zrLastThemeShape({ light: light, scheme: 'auto', textureDecision: 'maybe', autoDark: 'yes', sampled: 1 })
  assert.equal(r.spec.scheme, '')
  assert.equal(r.spec.textureDecision, 'no')
  assert.equal(r.spec.autoDark, false)
  assert.equal(r.spec.sampled, false)
  assert.equal(zrLastThemeShape({ light: light, scheme: 'dark' }).spec.scheme, 'dark')
})

ok('体积上限：超过 maxBytes 直接拒绝', () => {
  const r = zrLastThemeShape({ light: light }, { maxBytes: 20 })
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'too-big')
  assert.ok(r.bytes > 20)
})

ok('at 缺省补当前时间；给了就原样保留', () => {
  const a = zrLastThemeShape({ light: light })
  assert.ok(/^\d{4}-\d{2}-\d{2}T/.test(a.spec.at))
  assert.equal(zrLastThemeShape({ light: light, at: '2026-11-27T21:00:00.000Z' }).spec.at, '2026-11-27T21:00:00.000Z')
})


// ---- 路由层集成（不启服务器，直接驱动 handler）----
// 为什么要这一段：纯函数只证明「形状校验对」，证明不了「真的写到盘上、GET 能读回来」。
// 上一轮踩过「门禁全绿但运行期没加载」的坑，所以写盘与读回要各验一次。
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'zr-last-'))
process.env.DSH_HOME = home
// 必须清掉 DSH_PROFILE（2026-11-29 真机 P0 的连带）：
// 数据目录的推导链是「宿主 profileContext → DSH_PROFILE → 路径反推」。
// 这台开发机的环境里设着 DSH_PROFILE=desktop，不清的话数据目录会跑到
// $DSH_HOME/profiles/desktop/ 下，而本测试断言的是 $DSH_HOME/ 下的路径 ——
// 于是测试红，原因是**环境没隔离**，不是实现有问题。
// 顺带钉住一条口径：DSH_HOME 换了，profile 也得跟着换（否则两者会指向不同的家）。
delete process.env.DSH_PROFILE
const routes = []
const fakeCtx = {
  get: (n) => {
    if (n === 'webServer') return { register: (def) => { routes.push(def); } }
    // 宿主真源：profileContext（name + dir）。2026-11-29 真机 P0 之后它是第一优先。
    if (n === 'profileContext') return { name: 'testprof', dir: path.join(home, 'profiles', 'testprof') }
    return null
  },
  // apply() 走的是 ctx.inject(['webServer'], cb) 这条路；effect 有的宿主才有。
  inject: (deps, cb) => cb({ get: fakeCtx.get }),
  effect: (fn) => fn(),
}
apply(fakeCtx, {})
const route = routes.filter((r) => r.path === '/dsh-zhuoer-theme/api/last-theme')[0]

const fakeRes = () => {
  const r = { status: 0, headers: null, body: '' }
  r.writeHead = (s, h) => { r.status = s; r.headers = h || null }
  r.end = (b) => { r.body = b === undefined || b === null ? '' : String(b) }
  return r
}
const fakeReq = (method, chunks) => {
  const ev = {}
  return {
    method: method,
    headers: { 'x-zhuoer-client': '1' },
    on(name, fn) { (ev[name] = ev[name] || []).push(fn); return this },
    fire() {
      // 注意：这里不能写成以 ( 开头的连续两行（ASI 会把它拼成一次调用）。
      const ds = ev.data || []
      const es = ev.end || []
      ds.forEach((f) => chunks.forEach((c) => f(c)))
      es.forEach((f) => f())
    },
  }
}
const drive = (method, payload) => {
  const res = fakeRes()
  const req = fakeReq(method, payload === undefined ? [] : [Buffer.from(JSON.stringify(payload), 'utf8')])
  route.handler(req, res)
  req.fire()
  return res
}

ok('路由存在且受来源头保护（无头 → 403）', () => {
  assert.ok(route, 'last-theme 路由必须注册')
  assert.equal(route.kind, 'exact')
  const res = fakeRes()
  route.handler({ method: 'POST', headers: {}, on() { return this } }, res)
  assert.equal(res.status, 403)
})

ok('POST 落盘 → GET 读回同一份（含 8 组锚点与采样标记）', () => {
  const payload = {
    id: 'cabc123', label: '林间晴空', base: 'zhuoer',
    light: light, dark: dark,
    font: { body: 'Manrope', chat: '' }, radiusScale: 1.2,
    autoDark: false, sampled: true, textureDecision: 'want',
    bg: { source: 'image', key: 'img_1', keyLight: 'img_1b' },
    scheme: 'light',
  }
  const posted = drive('POST', payload)
  assert.equal(posted.status, 200, '写盘应成功，实得 ' + posted.status + ' ' + posted.body)
  const file = path.join(home, 'profiles', 'testprof', 'dsh-zhuoer-theme', 'last-theme.json')
  assert.ok(fs.existsSync(file), '应该落盘到 ' + file)
  assert.ok(!fs.existsSync(file + '.tmp'), '临时文件应被 rename 掉')
  const got = drive('GET')
  assert.equal(got.status, 200)
  const back = JSON.parse(got.body)
  assert.equal(back.id, 'cabc123')
  assert.equal(back.sampled, true)
  assert.equal(back.bg.key, 'img_1')
  assert.equal(back.light['--dsw-alias-bg-base'], '#f2ecff')
  assert.equal(back.radiusScale, 1.2)
})

ok('坏 body → 400 且不覆盖已落盘的那份', () => {
  const before = fs.readFileSync(path.join(home, 'profiles', 'testprof', 'dsh-zhuoer-theme', 'last-theme.json'), 'utf8')
  const bad = fakeRes()
  const req = {
    method: 'POST',
    headers: { 'x-zhuoer-client': '1' },
    on(name, fn) { if (name === 'end') req._end = fn; return this },
  }
  route.handler(req, bad)
  const finish = req._end || (() => {})
  finish()
  assert.equal(bad.status, 400)
  assert.equal(bad.body, '{"error":"bad-body"}')
  const after = fs.readFileSync(path.join(home, 'profiles', 'testprof', 'dsh-zhuoer-theme', 'last-theme.json'), 'utf8')
  assert.equal(after, before, '坏请求不得覆盖上一份结论')
})

ok('形状不合规 → 400 并指明原因', () => {
  const res = drive('POST', { light: {} })
  assert.equal(res.status, 400)
  assert.equal(res.body, '{"error":"no-light"}')
})

// plugin-status.json 必须自报「数据目录落在哪、认出的 profile 是谁」。
// 为什么专门钉这条（2026-11-29 真机 P0 验收时踩到）：
//   这三个字段是排查「镜像写到哪个目录」的唯一自报通道，而 apply() 与 mount()
//   会**各写一次** plugin-status.json —— 后写的那次把前一次的字段覆盖成空，
//   于是文件里看着「version 对、路径对」，但 dataDir/profile 全空，排查时无从下手。
//   所以：两处写入都必须带这些字段，这里按真实 apply() 的落盘结果核对。
ok('plugin-status 自报 dataDir / profile（两处写入都要带）', () => {
  const statusFile = path.join(home, 'profiles', 'testprof', 'dsh-zhuoer-theme', 'plugin-status.json')
  assert.ok(fs.existsSync(statusFile), 'plugin-status.json 应该落在 profile 数据目录里：' + statusFile)
  const st = JSON.parse(fs.readFileSync(statusFile, 'utf8'))
  assert.equal(st.version, JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8')).version,
    'plugin-status 的版本要与 package.json 一致，实得 ' + st.version)
  assert.ok(st.dataDir, 'plugin-status 必须自报 dataDir（否则排查时看不出镜像写到哪个目录）')
  assert.ok(String(st.dataDir).includes('testprof'),
    'dataDir 应落在 testprof profile 下，实得 ' + st.dataDir)
  assert.equal(st.profile, 'testprof', 'profile 应是宿主 profileContext 给的 testprof，实得 ' + st.profile)
  assert.equal(st.phase, 'endpoint-mounted', '最终相位是 endpoint-mounted（mount 那次写入覆盖了 apply 那次）')
  assert.ok(st.lastTheme, 'lastTheme 是读取方的唯一入口，必须存在')
})

console.log('')
console.log('OK    生效色板：' + n + ' 例通过')
