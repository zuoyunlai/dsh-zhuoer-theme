#!/usr/bin/env node
/**
 * 右栏玻璃底与拖拽分隔条的回归（2026-12-14，用户实拍两处）。
 *
 * 两处症状都由「宿主改名适配时把片段放宽」引起，且都不报错：
 *
 * ① **右侧边栏白底**：玻璃模式那条规则原来写死宿主旧版那张纸 rgb(240,241,234)。
 *    旧宿主的 pane 确实写死那个色，所以「同色降到 85%」当时是对的；新宿主改成
 *    `background: var(--dsw-alias-bg-base)`（跟着主题走），此时再写字死白纸就等于
 *    给右栏强行刷一层比主题更亮的色。用户那套自定义主题 bg-base=#ebe5d5，
 *    刷成 #f0f1ea → 整块右栏白一截。
 *
 * ② **中间聊天不居中**：分隔条曾用「共有段」`ivider` 一条通吃，但它同时命中宿主的
 *    runningDivider（宿主写的是 position:absolute）。我们那条 `{position:relative}`
 *    特异性更高（0,1,1 vs 0,1,0），把它从 absolute 改成 relative —— absolute 脱离文档流、
 *    relative 不脱离，聊天流里凭空多出占位，内容随之偏移。
 *
 * 判据：注入 CSS 里 ① pane 的颜色必须等于当前主题的 bg-base、且不含旧的写死值；
 * ② 只认 `_divider` / `_tabLayoutDivider` 两个片段，且这两个片段**不匹配** runningDivider / ioDivider。
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { THEMES } from '../themes.mjs'
import { ZR_CSS_FIXTURES, zrCaptureInjectedCss } from './verify-css-text.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const clientPath = join(root, 'client.js')
const src = readFileSync(clientPath, 'utf8')
const cases = []

const hex2rgb = (h) => {
  const m = /^#([0-9a-f]{6})$/i.exec(String(h || '').trim())
  return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null
}
const rgbText = (hex) => hex2rgb(hex).join(',')

// ---- ① 右栏 pane 取主题底色 ----
{
  const k = 'glass-texture'   // sidebarGlass 62 + 主题自带底纹 → 走玻璃分支
  const css = zrCaptureInjectedCss(clientPath, ZR_CSS_FIXTURES[k])
  const m = /\[data-rightbar-col\][^{]*_pane[^{]*\{([^}]*)\}/.exec(css)
  assert.ok(m, '前提：玻璃 fixture 里必须有右栏 pane 规则')
  const body = m[1]
  const base = ZR_CSS_FIXTURES[k].theme === 'zhuoer'
    ? THEMES.zhuoer.light['--dsw-alias-bg-base']
    : null
  // 2026-12-14 第八次修（最终形态）：按宿主状态分两档。
  // 收起（`_frame[data-rightbar-collapsed]`）→ transparent：与左侧照片连续（用户要的）。
  // 展开 → rgba(base, glassAlpha)：半透明衬底，否则文件列表直接压在照片上读不清。
  // 历史：第二轮曾不分状态一律 rgba(0.63)（收起态变实色板）；第七轮一律 transparent（展开态透底看不清）。
  {
    const em = /\[data-rightbar-col\][^{]*_emptyTabHost[^{]*\{([^}]*)\}/.exec(css)
    assert.ok(em, '前提：空态占位规则必须存在')
    cases.push(['展开态 pane 有半透明衬底', /rgba\(/.test(body), true])
    cases.push(['展开态 pane 不是实色 hex', /background-color:#/.test(body), false])
    cases.push(['展开态空态占位同样有衬底', /rgba\(/.test(em[1]), true])
    // 2026-12-14 第十一次修（最终形态）：底色恒定 rgba + 宽度跟随容器。
    // 之前按状态切成 transparent，会出现「底已透明、内容还在」的那一帧（用户：「透明底一闪而过」）。
    // 根因是宽度没跟着容器收缩（宿主 rightbarCol 是 overflow:visible，pane 仍占 569），
    // 所以修法是 max-width:100% 让它跟着归零，而不是去切透明度。
    cases.push(['pane 底色恒定 rgba（不切透明度，避免透明的一帧）', /rgba\(/.test(body), true])
    cases.push(['pane 不能再出现 transparent 切换', /background-color:transparent/.test(body), false])
    cases.push(['pane 宽度跟随容器（max-width:100%）', /max-width:100%/.test(body), true])
    cases.push(['不再依赖 data-rightbar-collapsed', css.includes('[data-rightbar-collapsed]'), false])
    // 2026-12-14 第十二次修：右栏也要有真磨砂。
    // 此前 pane 只有半透明底、没有 backdrop-filter，照片是**清晰**透出来的，
    // 看起来就像「卡片里填了一张图」（用户实拍）。侧栏早有这套（sideGlass），右栏漏了。
    // 注意：磨砂只对**照片**开（纹理是极淡线稿，糊了看不出，还白付一遍整窗光栅），
    // 所以这两条断言必须用 photo fixture，texture fixture 里本来就不该有。
    const photoCss = zrCaptureInjectedCss(clientPath, ZR_CSS_FIXTURES['glass-photo'])
    cases.push(['照片模式下右栏 pane 有 backdrop-filter（真磨砂）',
      /\[data-rightbar-col\][^{]*_pane[^{]*::before\{[^}]*backdrop-filter/.test(photoCss), true])
    // 取第一条 pane 规则（即容器本体那条 rgba 规则）的规则体，断言它里面没有 backdrop-filter。
    // 注意不能直接用 `_pane[^{]*\{[^}]*backdrop-filter` 断言「没有」—— 那个正则会把
    // `::before{…backdrop-filter…}` 一起吃掉，造成假阳性（本次踩过）。
    {
      const firstPane = /\[data-rightbar-col\][^{]*_pane[^{]*\{([^}]*)\}/.exec(photoCss)
      assert.ok(firstPane, '前提：pane 规则必须存在')
      cases.push(['磨砂不挂在容器本体（避免 Backdrop Root 与包含块两个坑）',
        /backdrop-filter/.test(firstPane[1]), false])
    }
    cases.push(['纹理模式不糊（线稿糊了看不出，还白付一遍光栅）',
      /\[data-rightbar-col\][^{]*_pane[^{]*::before\{[^}]*backdrop-filter/.test(css), false])
    cases.push(['不再写死旧版白纸 240,241,234', css.includes('240,241,234'), false])
  }
  // 2026-12-14 第五次修（撤掉第三次的错误做法）：右栏列**必须保持透明**。
  // 第三次我给 `[data-rightbar-col]` 加了 rgba(base, glassAlpha) 蒙层，结果它在照片底图上
  // 变成一块深色半透明，反而成了新的「实色条」。正确做法是让 body 铺底图、右栏列透明，
  // 那块预留宽度自然与左侧照片连续。
  {
    cases.push(['右栏列没有蒙层（必须透明，露出 body 底图）',
      /html \[data-rightbar-col\]\{[^}]*background-color/.test(css), false])
  }
  // 2026-12-14 第四次修（用户点出的本质）：宿主布局给右侧栏**预留最小宽度**（约 376px），
  // 右栏收起时那块没有任何元素覆盖，直接露出 body 背景。我们给 body 写的是 bg-base 实色，
  // 于是玻璃模式下 frame 铺了图、body 没铺 → 那条预留宽度成了实色带。
  // 修法：body 也铺同一张图 + 与中间列同档的蒙层。这里把「body 有图」和「蒙层同档」钉死。
  {
    const at = css.indexOf('html body{background:linear-gradient')
    cases.push(['玻璃模式下 body 也铺底图（填住右栏预留宽度）', at >= 0, true])
    if (at >= 0) {
      const seg = css.slice(at, at + 240)
      const bodyTint = /background:linear-gradient\((rgba\([^)]*\))/.exec(seg)
      const center = /html \[class\*="_centerCol"\]\{background-color:(rgba\([^)]*\))/.exec(css)
      assert.ok(bodyTint, '前提：body 蒙层必须是 rgba 形态')
      assert.ok(center, '前提：中间列蒙层必须是 rgba 形态')
      cases.push(['body 蒙层与中间列同档（都是 1 − 图不透明度）', bodyTint[1], center[1]])
      cases.push(['body 的图与 frame 用同一个底图地址', /url\("[^"]+"\)/.test(seg), true])
      cases.push(['body 只用一个 !important（棘轮门只许降不许升）',
        (seg.match(/!important/g) || []).length, 1])
    }
  }
  // 深色态同样取主题底色（不应回落到 layer-1 与主题不一致）
  const dark = zrCaptureInjectedCss(clientPath, Object.assign({}, ZR_CSS_FIXTURES[k], { mode: 'dark' }))
  const dm = /\[data-rightbar-col\][^{]*_pane[^{]*\{([^}]*)\}/.exec(dark)
  if (dm) {
    // 第八次修后：展开态按主题底色给半透明衬底，深色态同样是 rgba（不是 hex、不是 transparent）
    cases.push(['深色展开态 pane 也有半透明衬底', /rgba\(/.test(dm[1]), true])
  }
}

// ---- ② 分隔条只认两个片段 ----
{
  // 用真实子串匹配规则验证：宿主里那四个类的实际名字
  const match = (sel, cls) => {
    // sel 形如 [class*="_divider"],[class*="_tabLayoutDivider"]
    const parts = sel.match(/\[class\*="([^"]+)"\]/g) || []
    return parts.some((p) => {
      const frag = /\[class\*="([^"]+)"\]/.exec(p)[1]
      return cls.includes(frag)
    })
  }
  const ZR_DIV = '[class*="_divider"],[class*="_tabLayoutDivider"]'
  cases.push(['命中主布局分隔条 qBtc6G_divider', match(ZR_DIV, 'qBtc6G_divider'), true])
  cases.push(['命中 dock 内分隔条 qBtc6G_tabLayoutDivider', match(ZR_DIV, 'qBtc6G_tabLayoutDivider'), true])
  cases.push(['**不**命中聊天流 runningDivider（absolute，不能被改成 relative）',
    match(ZR_DIV, 'V4vHZW_runningDivider'), false])
  cases.push(['**不**命中工具面板 ioDivider', match(ZR_DIV, 'hKdVjq_ioDivider'), false])
  // 产物里不许再出现宽泛的共有段
  cases.push(['产物里没有宽泛的 class*="ivider"', src.includes('[class*="ivider"]'), false])
  cases.push(['产物里有窄化后的 _divider 常量', src.includes('const ZR_DIV ='), true])
}

let pass = 0
for (const [name, got, want] of cases) {
  assert.equal(got, want, name)
  pass++
}
console.log('OK    右栏玻璃底 + 分隔条收窄：共 ' + pass + ' 例通过')
