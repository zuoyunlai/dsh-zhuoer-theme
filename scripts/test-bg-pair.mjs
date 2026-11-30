#!/usr/bin/env node
/**
 * 明暗两张底图怎么挑 —— zrPickBgUrl 的单元测试（0.7.7）。
 *
 * 为什么单独测这个纯函数：三条约束互相拉扯，写错任何一条都**不会报错**，只会看起来不对——
 *   · 照片反相 = 负片（一眼假，但只在切到浅色时出现，很容易漏看）；
 *   · 老存档里照片主题的浅色槽可能躺着一张旧纸纹（a965357 修过的坑），
 *     一旦「按方案无条件取浅色」，老用户会突然看见一张不是自己传的图；
 *   · 缺一张时该「用同一张」还是「临时调色」，是产品决定，必须钉死。
 * 直接拿 client.js 里的真实实现跑断言（与 test-photo-cap / test-derive 同一手法）。
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'client.js'), 'utf8')

const grabFn = (name) => {
  const i = src.indexOf('function ' + name + '(')
  if (i < 0) throw new Error('找不到 function ' + name)
  const open = src.indexOf('{', i)
  let depth = 0
  for (let j = open; j < src.length; j++) {
    if (src[j] === '{') depth++
    else if (src[j] === '}') { depth--; if (depth === 0) return src.slice(i, j + 1) }
  }
  throw new Error('函数体不闭合：' + name)
}

const pick = new Function(grabFn('zrPickBgUrl') + '\nreturn zrPickBgUrl;')()

let bad = 0
const ok = (name, cond, detail) => {
  if (cond) console.log('ok    ' + name + (detail ? '（' + detail + '）' : ''))
  else { console.error('FAIL  ' + name + (detail ? '（' + detail + '）' : '')); bad++ }
}
const r = (o) => pick(o)

// ① 两张都是照片：按模式各取各的，谁都不反相
const photoPair = { kind: 'photo', kindLight: 'photo', darkUrl: 'data:image/png;base64,DARK', lightUrl: 'data:image/png;base64,LIGHT' }
ok('照片双槽 · 浅色取浅色那张', r(Object.assign({ scheme: 'light' }, photoPair)).url === photoPair.lightUrl)
ok('照片双槽 · 深色取深色那张', r(Object.assign({ scheme: 'dark' }, photoPair)).url === photoPair.darkUrl)
ok('照片双槽 · 都不反相', !r(Object.assign({ scheme: 'light' }, photoPair)).invert && !r(Object.assign({ scheme: 'dark' }, photoPair)).invert)
ok('照片双槽 · kind 跟随被选中的槽', r(Object.assign({ scheme: 'light' }, photoPair)).kind === 'photo')

// ② 照片只有深色那张：浅色用同一张，**绝不反相**（保守回退）
const photoDarkOnly = { kind: 'photo', kindLight: '', darkUrl: 'data:image/png;base64,DARK', lightUrl: '' }
ok('照片单张 · 浅色回退到同一张', r(Object.assign({ scheme: 'light' }, photoDarkOnly)).url === photoDarkOnly.darkUrl)
ok('照片单张 · 回退不反相', r(Object.assign({ scheme: 'light' }, photoDarkOnly)).invert === false)

// ③ 老存档：kindLight 为空但浅色槽里躺着一张旧纸纹 → 照片主题**不许**取它（a965357 的坑）
const legacyPhotoStale = { kind: 'photo', kindLight: '', darkUrl: 'data:image/png;base64,DARK', lightUrl: 'data:image/png;base64,PAPER' }
ok('老存档 · 照片主题忽略残留的浅色槽', r(Object.assign({ scheme: 'light' }, legacyPhotoStale)).url === 'data:image/png;base64,DARK')

// ④ 纹理两张：各取各的，不反相
const texPair = { kind: 'texture', kindLight: 'texture', darkUrl: 'data:image/png;base64,DARK', lightUrl: 'data:image/png;base64,LIGHT' }
ok('纹理双槽 · 浅色取浅色', r(Object.assign({ scheme: 'light' }, texPair)).url === texPair.lightUrl && !r(Object.assign({ scheme: 'light' }, texPair)).invert)
ok('纹理双槽 · 深色取深色', r(Object.assign({ scheme: 'dark' }, texPair)).url === texPair.darkUrl)

// ⑤ 老纹理主题只有深色那张：浅色沿用旧口径（反相顶），这条不能删——删了老主题的浅色会变回「没有图」
const texDarkOnly = { kind: 'texture', kindLight: '', darkUrl: 'data:image/png;base64,DARK', lightUrl: '' }
const texFallback = r(Object.assign({ scheme: 'light' }, texDarkOnly))
ok('老纹理 · 浅色反相顶', texFallback.url === texDarkOnly.darkUrl && texFallback.invert === true)
ok('老纹理 · 深色不反相', r(Object.assign({ scheme: 'dark' }, texDarkOnly)).invert === false)

// ⑥ 只有浅色那张（用户只传了浅色）：两种模式都用它，不反相
const lightOnly = { kind: 'photo', kindLight: 'photo', darkUrl: '', lightUrl: 'data:image/png;base64,LIGHT' }
ok('只传浅色 · 深色回退用它', r(Object.assign({ scheme: 'dark' }, lightOnly)).url === lightOnly.lightUrl && r(Object.assign({ scheme: 'dark' }, lightOnly)).invert === false)

// ⑦ 两条都不存在：空 url，不反相（上层据此不出底图）
ok('两张都没有 · url 为空', r({ scheme: 'light', kind: 'photo', kindLight: 'photo' }).url === '')

// ⑧ 不变式：只要选中的是照片，invert 必须恒为 false（穷举 kind × kindLight × 有无两张）
const kinds = ['photo', 'texture', '']
const urls = [['', ''], ['data:image/png;base64,D', ''], ['', 'data:image/png;base64,L'], ['data:image/png;base64,D', 'data:image/png;base64,L']]
let violations = 0
for (const kind of kinds) {
  for (const kindLight of kinds) {
    for (const [darkUrl, lightUrl] of urls) {
      for (const scheme of ['light', 'dark']) {
        const out = pick({ scheme, kind, kindLight, darkUrl, lightUrl })
        if (out.kind === 'photo' && out.invert) violations++
        if (out.url === '' && out.invert) violations++
      }
    }
  }
}
ok('不变式 · 照片永不反相 / 空图永不反相', violations === 0, '穷举 3×3×4×2=72 组，违例 ' + violations)

if (bad) { console.error('FAIL  ' + bad + ' 项断言未通过'); process.exitCode = 1 }
else console.log('OK    明暗双图挑选：8 组用例 + 72 组不变式穷举，全部通过')
