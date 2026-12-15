#!/usr/bin/env node
/**
 * 启动画面不被玻璃卡片规则误伤（2026-12-16）。
 *
 * 现象：用户实拍 DSH 启动时「转圈的方块底色被填充了图片」——HARNESS / 转圈 / Loading plugins…
 * 那三行被一个 28px 圆角的方块包着，方块里透出主题底纹（线稿/照片）。
 *
 * 根因：宿主 `dsh-web-frontend` 的启动页 DOM 是
 *   [data-dsh-boot] > div._card_so0he_24 > (div._wordmark_so0he_31, div._spinner_so0he_45, div._hint_so0he_39)
 * 卡片类名 `_card_so0he_24` 也含 `_card`。主题客户端插件 apply 之后、其余插件还没全部 active 时
 * 启动 DOM 仍在页面上，`bgCssFor` 的 `[class*="_card"]` 通用玻璃面规则给它铺上
 * `linear-gradient(底色) + url(底图)`（background-attachment:fixed），`_card` 首个子元素规则又给
 * HARNESS 字标再铺一层；通用圆角规则 `[class*="_card_"]` 把它裁成圆角方块。
 *
 * 守什么：两份玻璃 fixture（照片底图 / 纹理底图）产出的 CSS 里，凡是按 `_card` 这类与启动 DOM
 * 类名重合的 class 子串去铺底图 / 给卡片圆角的规则，必须带 `:not([data-dsh-boot] *)`；
 * 否则启动画面会被画成「装着底图的方块」。同时做负向验证：把真实 CSS 里的启动排除去掉，
 * 判定必须真的报出泄漏（证明这道门会红）。
 */
import assert from 'node:assert/strict'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ZR_CSS_FIXTURES, zrCaptureInjectedCss } from './verify-css-text.mjs'
import { zrSplitRules, zrSplitSelectorList } from './verify-glass-layer.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const clientPath = join(root, 'client.js')

const BOOT_EXCL = ':not([data-dsh-boot] *)'
// 宿主启动页真实类名（app.asar: dsh-web-frontend/dist/assets/index-DhwETCdw.js + index-B-Ft6Qw2.css）
// 与主题通用规则会按子串命中的那些。类名里的 hash 会随宿主升级变，但 `[data-dsh-boot]` 不会。
const BOOT_CLASS_HINTS = ['_boot', '_card', '_wordmark', '_spinner', '_hint', '_failed']
const PAINT = /(?:^|;)\s*(?:background(?:-image|-attachment|-color)?|border-radius)\s*:/

/** 返回会命中启动页 DOM、又没排除 `[data-dsh-boot]` 子树的“会画画”规则。 */
export function zrBootSurfaceLeaks(css) {
  const leaks = []
  for (const rule of zrSplitRules(String(css || ''))) {
    if (!PAINT.test(rule.body)) continue
    for (const part of zrSplitSelectorList(rule.sel)) {
      if (part.includes(BOOT_EXCL)) continue
      for (const hint of BOOT_CLASS_HINTS) {
        if (part.includes('[class*="' + hint + '"') || part.includes("[class*='" + hint + "'")) {
          leaks.push(part.slice(0, 160) + ' => ' + rule.body.slice(0, 100))
          break
        }
      }
    }
  }
  return leaks
}

const fixtures = ['glass-texture', 'glass-photo']
let guarded = 0
for (const name of fixtures) {
  const css = zrCaptureInjectedCss(clientPath, ZR_CSS_FIXTURES[name])
  const leaks = zrBootSurfaceLeaks(css)
  assert.deepEqual(leaks, [], name + ' 的玻璃 CSS 不得给启动页元素铺底图/加圆角：\n' + leaks.join('\n'))
  assert.ok(css.includes(BOOT_EXCL), name + ' 必须真的生成启动页排除（否则上面是空转）')
  guarded += (css.match(/data-dsh-boot/g) || []).length

  // 负向：把启动排除去掉，模拟回退到修复前的通用规则 → 必须报泄漏。
  const bad = css.split(BOOT_EXCL).join('')
  const badLeaks = zrBootSurfaceLeaks(bad)
  assert.ok(badLeaks.length >= 3, name + ' 回退后应至少报出 3 处泄漏，实际 ' + badLeaks.length)
  assert.ok(badLeaks.some((l) => l.includes('_card')), name + ' 回退后应点名 _card 规则')
}

console.log('OK    启动画面玻璃面隔离：' + fixtures.join(' / ') + ' 两份 fixture 零泄漏（排除点 ' + guarded + ' 处），回退必红');

// 纯函数单测（node --test 也能直接发现这份导出）：人造最小规则集
assert.equal(zrBootSurfaceLeaks('html [class*="_card"]{background-image:url(x)}').length, 1)
assert.equal(zrBootSurfaceLeaks('html [class*="_card"]:not([data-dsh-boot] *){background-image:url(x)}').length, 0)
assert.equal(zrBootSurfaceLeaks('html [class*="_card"]{color:red}').length, 0, '不铺底、不改圆角的规则不算泄漏')
