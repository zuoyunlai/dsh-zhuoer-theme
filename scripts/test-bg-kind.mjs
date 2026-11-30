#!/usr/bin/env node
/**
 * 底图 kind 判定单测（2026-11-30）。
 *
 * 背景：编辑器上传入口曾经写死 `kind: 'photo'`，于是矢量线稿 SVG 被当成照片，
 * 走进「照片才加侧栏磨砂」那条路径 → 用户看到「侧栏有底纹，但特别模糊」。
 * 同一张图走对话生成（kind='texture'）则正常。判据抽成 zrKindForDataUrl 后在这里钉住。
 *
 * 判据的边界（刻意如此）：
 *   - SVG → texture；位图（PNG/JPEG/WebP/GIF）→ photo。
 *   - 没有把「位图线稿」判成 texture：大多数上传的位图是照片，判错会让 lighten 把它吃掉，
 *     那个失败比「线稿被磨砂糊一层」更严重（整张图消失 vs 变模糊）。
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'client.js'), 'utf8')

const i = src.indexOf('function zrKindForDataUrl(')
if (i < 0) {
  console.error('FAIL  找不到 function zrKindForDataUrl（判据被改名或删掉了）')
  process.exitCode = 1
} else {
  const open = src.indexOf('{', i)
  let depth = 0
  let end = -1
  for (let j = open; j < src.length; j++) {
    if (src[j] === '{') depth++
    else if (src[j] === '}') { depth--; if (depth === 0) { end = j + 1; break } }
  }
  const fn = new Function(src.slice(i, end) + '\nreturn zrKindForDataUrl;')()

  let bad = 0
  const ok = (name, got, want) => {
    if (got === want) console.log('ok    ' + name + ' → ' + got)
    else { console.error('FAIL  ' + name + '：期望 ' + want + '，实际 ' + got); bad++ }
  }

  ok('SVG（data URL，无 charset）', fn('data:image/svg+xml;base64,PHN2Zy8+'), 'texture')
  ok('SVG（带 charset）', fn('data:image/svg+xml;charset=utf-8,<svg/>'), 'texture')
  ok('PNG', fn('data:image/png;base64,iVBORw0KGgo='), 'photo')
  ok('JPEG', fn('data:image/jpeg;base64,/9j/4AAQ'), 'photo')
  ok('WebP', fn('data:image/webp;base64,UklGRg=='), 'photo')
  ok('GIF', fn('data:image/gif;base64,R0lGOD'), 'photo')
  ok('空串兜底', fn(''), 'photo')
  ok('undefined 兜底', fn(undefined), 'photo')
  ok('http URL 兜底（不是 data URL）', fn('https://example.com/a.svg'), 'photo')

  // 负向：把判据换回「一律照片」，前两条必须红
  const buggy = (u) => 'photo'
  if (buggy('data:image/svg+xml;base64,PHN2Zy8+') !== 'texture') {
    console.log('ok    负向自证：一律判 photo 时 SVG 用例会红')
  } else {
    console.error('FAIL  负向自证不成立'); bad++
  }

  // ── 老存档自愈：zrKindWithHeal ────────────────────────────────────────────
  // 已经存进 localStorage 的 kind 不会因为改了编辑器而自动更新，所以渲染侧要纠正：
  // 声明是 photo、但缓存里那张图确实是 SVG → 按 texture。位图一律不动。
  // ⚠️ 两个函数要一起取：zrKindWithHeal 调 zrKindForDataUrl，只取一个会 ReferenceError。
  const hi = src.indexOf('function zrKindWithHeal(')
  if (hi < 0) { console.error('FAIL  找不到 function zrKindWithHeal'); bad++ }
  else {
    const o2 = src.indexOf('{', hi)
    let d2 = 0, e2 = -1
    for (let j = o2; j < src.length; j++) {
      if (src[j] === '{') d2++
      else if (src[j] === '}') { d2--; if (d2 === 0) { e2 = j + 1; break } }
    }
    // ⚠️ 直接把两个函数的**原文**串起来（`src.slice(i, hi)` 起于 `function zrKindForDataUrl`），
    // 不要自己重写形参——曾经写成 `function zrKindForDataUrl(u)` + 只取函数体，
    // 体里用的是 `url`，于是恒返回 photo、自愈静默失效（被本单测当场抓到）。
    const heal = new Function(src.slice(i, hi) + src.slice(hi, e2) + '\nreturn zrKindWithHeal;')()
    const SVG = 'data:image/svg+xml;base64,PHN2Zy8+'
    const PNG = 'data:image/png;base64,iVBORw0KGgo='
    ok('自愈 · 存 photo + 图是 SVG', heal('photo', SVG), 'texture')
    ok('自愈 · 存 photo + 图是 PNG（真照片不动）', heal('photo', PNG), 'photo')
    ok('自愈 · 存 texture + 图是 SVG', heal('texture', SVG), 'texture')
    ok('自愈 · 存 texture + 图是 PNG（声明优先）', heal('texture', PNG), 'texture')
    ok('自愈 · 空声明 + 图是 SVG', heal('', SVG), 'texture')
    ok('自愈 · 空声明 + 取不到图', heal('', ''), 'photo')
    // 负向：不做自愈时，「存 photo + SVG」会一直是 photo（=用户看到的模糊）
    if (heal('photo', SVG) !== 'photo') console.log('ok    负向自证：自愈确实改变了 SVG 的判定')
    else { console.error('FAIL  负向自证不成立（自愈没生效）'); bad++ }
  }

  if (bad) { console.error('FAIL  ' + bad + ' 项未通过'); process.exitCode = 1 }
  else console.log('OK    kind 判定：SVG→texture，位图→photo；老存档自愈生效（含负向自证）')
}
