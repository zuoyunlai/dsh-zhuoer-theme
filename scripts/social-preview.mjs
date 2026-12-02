#!/usr/bin/env node
/**
 * 社交预览图（Open Graph）的 HTML 生成器：**从真实主题 token 渲染**，不是画出来的。
 *
 * 为什么要脚本而不是直接出图：社交预览是 1280×640 的门面，出现在每一次贴链接的卡片里。
 * 它必须满足两条——**文字精确**（插件名、卖点、仓库地址一个字都不能错）和**色值精确**
 * （展示的就是插件里那 12 套主题的真色）。AI 生图两条都控不住，手绘图改一次主题就得重画。
 * 所以沿用 `theme-grid.png` 的做法：色值从 `themes.mjs` 读，改主题重跑即可同步。
 *
 * 输出：`.tmp-social-preview.html`（仓库根，命中 .gitignore 的 `.tmp-*`）
 * 渲染：本仓不引浏览器驱动（零依赖是前提，见 `shot-docs.mjs` 的同一条理由）。
 *       用 agent 浏览器在 1280×640 视口下截图：
 *
 *   1. `node scripts/social-preview.mjs` 生成 HTML
 *   2. 浏览器打开 file:///<repo>/.tmp-social-preview.html，视口 1280×640，截整页
 *   3. 存成 `docs/images/social-preview.png`
 *   4. GitHub → Settings → General → Social preview 上传（要求 1280×640，≤ 1 MB）
 *
 * 字体：用**随包**的 noto-sans-sc-subset.woff2（中文）与 space-grotesk-latin.woff2（拉丁/数字），
 * 所以图里的字形与插件里的一致；子集缺字时回落到系统黑体，不影响可读。
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
// Windows 下 import() 必须给 file:// URL，给绝对路径会报 ERR_UNSUPPORTED_ESM_URL_SCHEME。
const { THEMES, THEME_IDS } = await import(pathToFileURL(join(root, 'themes.mjs')).href)

// 中文名真源在 i18n/zh.json（THEMES 里存的是 `@theme.<key>` 这种 i18n key）。
const zh = JSON.parse(readFileSync(join(root, 'i18n', 'zh.json'), 'utf8'))
const nameOf = (id) => {
  const raw = (THEMES[id] && THEMES[id].label) || id
  return raw.charAt(0) === '@' ? (zh['theme.' + raw.slice(7)] || id) : raw
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const hex = (v, fb) => (/^#[0-9a-fA-F]{6}$/.test(String(v || '')) ? v : fb)

// 画布取「卓尔 · 朱砂」的深色档——它是默认主题，也是这套配色的签名色。
const C = THEMES.zhuoer.dark
const BG = hex(C['--dsw-alias-bg-base'], '#0e1015')
const FG = hex(C['--dsw-alias-label-primary'], '#f2f2f2')
const MUTED = hex(C['--dsw-alias-label-secondary'], '#9aa0aa')
const BRAND = hex(C['--dsw-alias-brand-primary'], '#d13c3c')
const LAYER = hex(C['--dsw-alias-bg-layer-1'], '#13151a')

// 12 张色卡：底色用该主题深色档的 bg-base，强调条用它的 brand-primary，名字用它的 label-primary。
const chips = THEME_IDS.map((id) => {
  const t = THEMES[id].dark
  return {
    name: nameOf(id),
    bg: hex(t['--dsw-alias-bg-base'], BG),
    brand: hex(t['--dsw-alias-brand-primary'], BRAND),
    fg: hex(t['--dsw-alias-label-primary'], FG),
  }
})

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<title>dsh-zhuoer-theme · social preview</title>
<style>
@font-face{font-family:"ZSC";src:url("assets/fonts/noto-sans-sc-subset.woff2") format("woff2");font-weight:100 900;font-display:block}
@font-face{font-family:"ZEN";src:url("assets/fonts/space-grotesk-latin.woff2") format("woff2");font-weight:300 700;font-display:block}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1280px;height:640px;overflow:hidden}
body{
  background:${BG};
  font-family:"ZEN","ZSC",system-ui,"Microsoft YaHei",sans-serif;
  color:${FG};
  -webkit-font-smoothing:antialiased;
}
.stage{position:relative;width:1280px;height:640px;overflow:hidden}
/* 品牌色只在左上一角做极淡的呼吸，不抢字 */
.glow{position:absolute;inset:-30% auto auto -18%;width:760px;height:760px;border-radius:50%;
  background:radial-gradient(circle, ${BRAND}2e 0%, ${BRAND}00 62%);filter:blur(6px)}
.grid{position:absolute;inset:0;
  background-image:linear-gradient(${FG}0a 1px, transparent 1px),linear-gradient(90deg, ${FG}0a 1px, transparent 1px);
  background-size:64px 64px;mask-image:radial-gradient(120% 100% at 20% 0%, #000 30%, transparent 80%)}
.row{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 64px}
.left{width:566px}
.brand{display:flex;align-items:center;gap:12px}
.brand img{width:46px;height:46px;border-radius:11px;display:block}
.eyebrow{font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:${MUTED};font-weight:500}
.eyebrow b{color:${BRAND};font-weight:600}
.title{margin-top:16px;font-size:74px;line-height:1.02;font-weight:700;letter-spacing:-.02em}
.title .en{display:block;margin-top:10px;font-size:19px;font-weight:500;letter-spacing:.06em;color:${MUTED}}
.hook{margin-top:24px;font-size:25px;line-height:1.5;font-weight:500;color:${FG}}
.hook em{font-style:normal;color:${BRAND}}
.stats{margin-top:32px;display:flex;gap:34px}
.stat .n{font-size:31px;font-weight:650;letter-spacing:-.01em}
.stat .k{margin-top:4px;font-size:12.5px;color:${MUTED};letter-spacing:.04em}
.repo{position:absolute;left:64px;bottom:48px;display:flex;align-items:center;gap:10px;font-size:13px;color:${MUTED};letter-spacing:.02em}
.repo .dot{width:7px;height:7px;border-radius:50%;background:${BRAND}}
.right{width:520px;display:grid;grid-template-columns:repeat(4,118px);grid-auto-rows:118px;gap:15px;justify-content:end}
.chip{position:relative;border-radius:15px;overflow:hidden;border:1px solid ${FG}14;
  display:flex;flex-direction:column;justify-content:flex-end;padding:10px 11px}
.chip .bar{position:absolute;left:11px;right:11px;top:11px;height:5px;border-radius:3px}
/* 迷你界面：3 条线段让色卡读起来像「这套配色下的界面」，而不是纯色块 */
.chip .ui{position:absolute;left:11px;right:11px;top:26px;display:flex;flex-direction:column;gap:5px}
.chip .ui i{display:block;height:4px;border-radius:2px;opacity:.30}
.chip .ui i:nth-child(2){width:72%;opacity:.19}
.chip .ui i:nth-child(3){width:48%;opacity:.13}
.chip .nm{font-size:11px;letter-spacing:.02em;opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
</style></head>
<body><div class="stage">
  <div class="glow"></div><div class="grid"></div>
  <div class="row">
    <div class="left">
      <div class="brand"><img src="assets/logo/zhuoer.svg" alt=""><div class="eyebrow">DeepSeek Harness · <b>主题插件</b></div></div>
      <div class="title">卓尔主题<span class="en">DSH ZHUOER THEME</span></div>
      <div class="hook">在聊天框里<em>一句话</em>生成整套配色</div>
      <div class="stats">
        <div class="stat"><div class="n">12</div><div class="k">套内置主题</div></div>
        <div class="stat"><div class="n">12</div><div class="k">套风格预设</div></div>
        <div class="stat"><div class="n">8</div><div class="k">种界面语言</div></div>
      </div>
    </div>
    <div class="right">
      ${chips.map((c) => `<div class="chip" style="background:${c.bg};color:${c.fg}"><div class="bar" style="background:${c.brand}"></div><div class="ui"><i></i><i></i><i></i></div><div class="nm">${esc(c.name)}</div></div>`).join('\n      ')}
    </div>
  </div>
  <div class="repo"><span class="dot"></span>github.com/zuoyunlai/dsh-zhuoer-theme</div>
</div></body></html>
`

const out = join(root, '.tmp-social-preview.html')
writeFileSync(out, html, 'utf8')
const kb = (Buffer.byteLength(html) / 1024).toFixed(1)
console.log('OK    已生成 ' + out + '（' + kb + ' KB，' + chips.length + ' 张色卡）')
console.log('      下一步：浏览器打开 file:///' + out.replace(/\\/g, '/') + '，视口 1280×640，截整页 → docs/images/social-preview.png')
