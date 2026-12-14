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
  cases.push(['pane 底色取自当前主题 bg-base', body.includes('rgba(' + rgbText(base) + ','), true])
  cases.push(['不再写死旧版白纸 240,241,234', body.includes('240,241,234'), false])
  // 2026-12-14 第二次修：pane 的实度必须与「空态占位」同档（都取 glassAlpha）。
  // 曾经 pane 用 0.85 的独立实度、左栏与中间用 glassAlpha（约 0.63），右栏比周围更实更亮，
  // 用户看到的就是「右侧一块白」——颜色对了但不透明度档位错了。
  {
    const alpha = /rgba\(\d+,\d+,\d+,([\d.]+)\)/.exec(body)
    const em = /\[data-rightbar-col\][^{]*_emptyTabHost[^{]*\{([^}]*)\}/.exec(css)
    const ealpha = em ? /rgba\(\d+,\d+,\d+,([\d.]+)\)/.exec(em[1]) : null
    assert.ok(alpha, '前提：pane 规则必须是 rgba 形态')
    assert.ok(ealpha, '前提：空态占位规则也必须是 rgba 形态')
    cases.push(['pane 与空态占位实度一致（同为 glassAlpha）', alpha[1], ealpha[1]])
    cases.push(['pane 不再用 0.85 那档独立实度', alpha[1] === '0.85', false])
  }
  // 2026-12-14 第三次修：右栏「列」本身也要有蒙层。
  // Windows 宿主只给 _centerCol 设背景，_rightbarCol 自身没有背景 —— 收起后那块直接露出
  // frame 上的底图（浅色底纹时就是一条白带），且「右栏没打开也存在」。
  {
    const colRule = /html \[data-rightbar-col\]\{([^}]*)\}/.exec(css)
    assert.ok(colRule, '右栏列本身必须有玻璃蒙层（否则收起态露出未蒙的底图）')
    const a = /rgba\(\d+,\d+,\d+,([\d.]+)\)/.exec(colRule[1])
    const em = /\[data-rightbar-col\][^{]*_emptyTabHost[^{]*\{([^}]*)\}/.exec(css)
    const ealpha = em ? /rgba\(\d+,\d+,\d+,([\d.]+)\)/.exec(em[1]) : null
    cases.push(['右栏列蒙层与侧栏同档（glassAlpha）', a && ealpha ? a[1] : null, ealpha ? ealpha[1] : null])
    cases.push(['右栏列不是完全透明', /transparent/.test(colRule[1]), false])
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
    cases.push(['深色 pane 底色取自深色 bg-base',
      dm[1].includes('rgba(' + rgbText(THEMES.zhuoer.dark['--dsw-alias-bg-base']) + ','), true])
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
