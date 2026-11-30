#!/usr/bin/env node
/**
 * 底图上传端降采样回归用例（2026-12-01，来源 docs/audit-2026-11-30.md · P1-2 的第二半）。
 *
 * 背景：编辑器上传的自定义主题底图原先**原样入库**——3 MiB 上限只拦文件大小，不缩放也不重编码。
 * 而玻璃模式下这张图会被写进注入 CSS 约 19 份，所以「入库多大」直接决定「样式表多大」。
 * 现在位图走 canvas 降采样（最长边 2560）+ WebP 0.92 重编码，SVG 原样保留。
 *
 * 这条用例钉四件事：
 *   1) SVG **不重编码**（canvas 会把矢量变成位图，25-chat-card.js 的分辨率优势当场归零）；
 *   2) 位图重编码后必须仍是位图、且是 webp（kind 判定与照片限幅都靠这个）；
 *   3) 降采样失败（解码不了 / 不支持 WebP）时**返回 null 退回原图**，绝不丢图；
 *   4) 边长裁到 maxEdge，且**不放大**比 maxEdge 小的图。
 *
 * Node 里没有 canvas，所以用最小 DOM 替身（document.createElement('canvas') 返回带
 * toDataURL / getContext 的假对象）跑真实实现，抠函数手法同 test-relations。
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'client.js'), 'utf8')

let bad = 0
const ok = (name, cond, extra) => {
  if (cond) { console.log('  OK   ' + name); return }
  bad++
  console.error('  FAIL ' + name + (extra !== undefined ? ' —— ' + extra : ''))
}

// ---- 抠出 zrDownscaleImage ----
const i = src.indexOf('function zrDownscaleImage(')
if (i < 0) { console.error('FAIL  找不到 function zrDownscaleImage（判据被改名或删掉了）'); process.exit(1) }
const open = src.indexOf('{', i)
let depth = 0, end = -1, opened = false
for (let j = open; j < src.length; j++) {
  if (src[j] === '{') { depth++; opened = true }
  else if (src[j] === '}') { depth--; if (opened && depth === 0) { end = j + 1; break } }
}
const fnSrc = src.slice(i, end)

// ---- 最小 DOM 替身 ----
function makeEnv({ webp = true, decodeOk = true, natW = 8000, natH = 6000 } = {}) {
  const calls = { canvas: [], toDataURL: [] }
  class FakeImage {
    constructor() { this.onload = null; this.onerror = null; this._w = natW; this._h = natH }
    get naturalWidth() { return this._w }
    get naturalHeight() { return this._h }
    set src(v) {
      this._src = v
      setTimeout(() => {
        if (!decodeOk) { if (this.onerror) this.onerror(); return }
        if (this.onload) this.onload()
      }, 0)
    }
  }
  const document = {
    createElement(tag) {
      if (tag !== 'canvas') return {}
      const cv = {
        width: 0, height: 0,
        getContext() {
          calls.canvas.push({ w: cv.width, h: cv.height })
          return { drawImage(img, x, y, w, h) { calls.draw = { img, x, y, w, h } } }
        },
        toDataURL(type, q) {
          calls.toDataURL.push({ type, q })
          if (!webp) return 'data:image/png;base64,AAAA'
          return 'data:image/webp;base64,BBBB'
        },
      }
      return cv
    },
  }
  const api = new Function('Image', 'document', fnSrc + '\nreturn zrDownscaleImage;')(FakeImage, document)
  return { api, calls }
}

const SVG = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='
const PNG = 'data:image/png;base64,iVBORw0KGgo='

;(async () => {
  // 1) SVG 不重编码
  {
    const { api, calls } = makeEnv()
    const out = await api(SVG, 2560)
    ok('SVG 返回 null（不重编码）', out === null, String(out))
    ok('SVG 根本没建 canvas', calls.canvas.length === 0, String(calls.canvas.length))
  }

  // 2) 位图：降采样 + webp
  {
    const { api, calls } = makeEnv({ natW: 8000, natH: 6000 })
    const out = await api(PNG, 2560)
    ok('位图返回 webp data URL', typeof out === 'string' && out.indexOf('data:image/webp') === 0, String(out))
    ok('canvas 尺寸 = 2560×1920（按最长边等比）', calls.canvas[0] && calls.canvas[0].w === 2560 && calls.canvas[0].h === 1920,
      JSON.stringify(calls.canvas[0]))
    ok('toDataURL 用的是 image/webp + 0.92', calls.toDataURL[0] && calls.toDataURL[0].type === 'image/webp' && calls.toDataURL[0].q === 0.92,
      JSON.stringify(calls.toDataURL[0]))
  }

  // 3) 不放大
  {
    const { api, calls } = makeEnv({ natW: 800, natH: 600 })
    await api(PNG, 2560)
    ok('比 maxEdge 小的图不放大', calls.canvas[0] && calls.canvas[0].w === 800 && calls.canvas[0].h === 600,
      JSON.stringify(calls.canvas[0]))
  }

  // 4) 解码失败 → null（退回原图，不丢图）
  {
    const { api } = makeEnv({ decodeOk: false })
    const out = await api(PNG, 2560)
    ok('解码失败返回 null', out === null, String(out))
  }

  // 5) 不支持 WebP 编码 → null（不冒险改格式）
  {
    const { api } = makeEnv({ webp: false })
    const out = await api(PNG, 2560)
    ok('不支持 webp 时返回 null（保留原图）', out === null, String(out))
  }

  // 6) 非图片串 → null
  {
    const { api } = makeEnv()
    ok('非 data:image 返回 null', (await api('nope', 2560)) === null)
    ok('非字符串返回 null', (await api(null, 2560)) === null)
  }

  if (bad) {
    console.error('FAIL  底图降采样：' + bad + ' 项断言未过')
    process.exitCode = 1
  } else {
    console.log('OK    底图降采样：SVG 不重编码 / 位图 2560 边 webp / 不放大 / 失败退回原图，全部断言通过')
  }
})()
