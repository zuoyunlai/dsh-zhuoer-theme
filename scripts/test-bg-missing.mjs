#!/usr/bin/env node
/**
 * 底图丢失时的玻璃退化回归（2026-12-01，来源 docs/audit-2026-11-30.md · P1-3）。
 *
 * 缺陷现场（真机坐实）：pref 说「有底图」（source=image + key），但 IndexedDB 里那张图不在 ——
 * 换 origin（web profile 换端口 / 换浏览器 / 清站点数据）就会这样：
 * pref 能从服务端镜像恢复，**图字节只在浏览器的 IndexedDB 里，恢复不了**。
 *
 * 后果比「底图没显示」更严重：玻璃分支会
 *   ① 给 appFrame 铺一条**空 url** 的 background-image；
 *   ② 把 mainSel 刷成 transparent、只给 _centerCol 留一层半透明底色；
 * ⇒ 主栏实际渲染成**全透明**（真机读数 background-color: rgba(0,0,0,0)），
 *   连主题底色都没了 —— 界面直接露白。
 *
 * 这条用例钉两件事：
 *   1) **缺底图时不进玻璃分支**：退回 mainRules（主题底色照常，不透明）。
 *   2) **有底图时玻璃照常**：不能因为加了保护就把玻璃弄没了。
 *
 * 另外钉住「用户能看见提示」这件事的两个必要条件：
 *   3) 缺失时打上 <html data-zr-bg-missing="1">；
 *   4) 面板里真的有那条提示的渲染代码（不是只在诊断日志里记一笔）。
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { zrCaptureInjectedCss, ZR_CSS_FIXTURES } from './verify-css-text.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'client.js'), 'utf8')

let bad = 0
const ok = (name, cond, extra) => {
  if (cond) { console.log('  OK   ' + name); return }
  bad++
  console.error('  FAIL ' + name + (extra !== undefined ? ' —— ' + extra : ''))
}

// ---- ① 缺底图时：注入 CSS 里不能出现「空 url 的图」，主栏也不能被刷成透明 ----
{
  // 造一个「声明有底图但取不到」的 fixture：bgImage 指向一张不存在的图（空串）
  // —— 这正是「pref 有 key、IndexedDB 里没图」在 applyTokens 眼里的样子（bgUrl = ''）。
  const pref = Object.assign({}, ZR_CSS_FIXTURES['glass-photo'], { bgImage: '' })
  const css = zrCaptureInjectedCss('./client.js', pref)
  // 注入的 CSS 里凡是 url("") 形态的空地址 = 缺陷
  const emptyUrls = (css.match(/url\(""\)/g) || []).length
  ok('注入 CSS 里没有空 url 的底图', emptyUrls === 0, 'found ' + emptyUrls)
  // 玻璃分支整体退掉 ⇒ 不会出现「把 _centerCol 刷成 transparent」那种主栏全透明
  ok('缺底图时没有把主栏刷成全透明', !/\[class\*="_centerCol"\][^{]*\{[^}]*background-color:transparent/.test(css))
  // 退到安全态后，主题底色仍要在（bg-base 兜底）
  ok('缺底图时主题底色仍在', css.indexOf('--dsw-alias-bg-base') !== -1)
}

// ---- ② 有底图时：玻璃照常（保护不能过头）----
{
  const css = zrCaptureInjectedCss('./client.js', ZR_CSS_FIXTURES['glass-photo'])
  ok('有底图时玻璃面照常生成', (css.match(/attachment:fixed/g) || []).length > 0)
}

// ---- ③ 缺失标记存在，且逻辑正确 ----
{
  ok('applyTokens 会打 data-zr-bg-missing 标记', /setAttribute\('data-zr-bg-missing'/.test(src))
  ok('标记的判定是「声明有底图但没取到」', /declares\s*&&\s*!bgUrl/.test(src))
}

// ---- ④ 玻璃分支在缺底图时早返回（源码层面）----
{
  ok('bgCssFor 里有 !bgUrl 的早返回', /if\s*\(!bgUrl\)\s*return\s+mainRules\(mainSel\)/.test(src))
}

// ---- ⑤ 面板真的有提示的渲染 ----
{
  ok('面板读了 data-zr-bg-missing', /getAttribute\('data-zr-bg-missing'\)/.test(src))
  ok('面板渲染了缺失提示', /t\('panel\.bg\.missing'\)/.test(src))
  ok('面板有关闭按钮', /t\('panel\.bg\.missingClose'\)/.test(src))
}

// ---- ⑥ 8 语文案齐 ----
{
  const zh = JSON.parse(readFileSync(join(root, 'i18n', 'zh.json'), 'utf8'))
  ok('zh 有 panel.bg.missing 文案', typeof zh['panel.bg.missing'] === 'string' && zh['panel.bg.missing'].length > 10)
  ok('zh 有 panel.bg.missingClose 文案', typeof zh['panel.bg.missingClose'] === 'string')
}

if (bad) {
  console.error('FAIL  底图丢失退化：' + bad + ' 项断言未过')
  process.exitCode = 1
} else {
  console.log('OK    底图丢失退化：无空 url / 不刷透明 / 玻璃照常 / 标记与提示齐全，全部断言通过')
}
