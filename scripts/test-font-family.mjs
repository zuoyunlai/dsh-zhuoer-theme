#!/usr/bin/env node
/**
 * 字体族接线回归用例（2026-12-18，来源 issue #7「支持系统字体 + 三处分开配置」）。
 *
 * 钉三件事：
 *   A) 字体族尾巴被换成 var() 链，且顺序是「宿主用户设置 > 插件选择 > 主题自带栈」——
 *      宿主外观里填了系统字体必须真的能压过主题（这是 issue 的核心诉求）。
 *   B) 侧栏作用域规则包含 font-family 与逐 token 重声明两条（少一条就是「设了没反应」，
 *      两种失败真机各踩过一次）。
 *   C) 用户输入的族名净化：结构字符必须被剔除，且不能误伤中英文族名与逗号列表。
 *
 * 从 client.js 抠真实实现来跑（同 test-font-inject 的手法），不复制不重写。
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const src = readFileSync(join(root, 'client.js'), 'utf8')

let bad = 0
const ok = (name, cond, extra) => {
  if (cond) { console.log('  OK   ' + name); return }
  bad++
  console.error('  FAIL ' + name + (extra !== undefined ? ' —— ' + extra : ''))
}

// ---- 抠实现：region 标记由 build.mjs 保留在产物里（见 10-themes.js 的 #region font-family）----
const b0 = src.indexOf('// #region font-family')
const b1 = src.indexOf('// #endregion font-family')
if (b0 < 0 || b1 < 0) {
  console.error('FAIL  client.js 里找不到 #region font-family 标记')
  process.exit(1)
}
const fontApi = new Function(src.slice(b0, b1) + '\nreturn { swapFamily, zrFontTail, zrDeferFontFamily, zrFontFinal, zrFontStack };')()
const { swapFamily, zrFontTail, zrDeferFontFamily, zrFontFinal, zrFontStack } = fontApi

// zrSidebarFontCss 在 20-tokens.js，顶层函数（列 0 收尾），按函数头到首个列 0 的 } 切片。
const s0 = src.indexOf('function zrSidebarFontCss(')
const s1 = s0 < 0 ? -1 : src.indexOf('\n}\n', s0)
if (s0 < 0 || s1 < 0) {
  console.error('FAIL  找不到 function zrSidebarFontCss（判据被改名或删掉了）')
  process.exit(1)
}
const zrSidebarFontCss = new Function(src.slice(s0, s1 + 2) + '\nreturn zrSidebarFontCss;')()

const UI = '14px/22px "Instrument Sans", -apple-system, sans-serif'
const MD = '14px / calc(24px + calc(14px - 14px)) "Instrument Sans", -apple-system, serif'
const DANGER = /[{}\u003b<>\\\u0000-\u001f\u007f]/

// ---- A1 族名尾巴 ----
ok('zrFontTail 取到引号开头的整段族名', zrFontTail(UI) === '"Instrument Sans", -apple-system, sans-serif',
  JSON.stringify(zrFontTail(UI)))
ok('zrFontTail 对纯 var() 值返回空串', zrFontTail('11px/19px var(--ds-font-family-code)') === '')

// ---- A2 非 markdown：token 只引用「最终族名」，栈本身只写一次 ----
const ui = zrDeferFontFamily('--dsw-font-s-14', UI)
ok('UI token 前缀（字号/行高）原样保留', ui.indexOf('14px/22px ') === 0, ui.slice(0, 40))
ok('UI token 引用 --zr-font-ui-final', ui === '14px/22px var(--zr-font-ui-final)', ui)
ok('UI token 不含 zr-font-chat（那是 markdown 专用）', ui.indexOf('--zr-font-chat') < 0)

// ---- A3 「最终族名」：宿主 > 插件 > 主题，且兜底栈再追加一次（中文兜底） ----
const fin = zrFontFinal(UI, MD)
ok('final 第一级是宿主正文字体', fin.ui.indexOf('var(--dsh-font-family-text') === 0, fin.ui.slice(0, 40))
ok('final 第二级是插件界面字体', fin.ui.indexOf('var(--zr-font-ui') > fin.ui.indexOf('var(--dsh-font-family-text'))
ok('final 内含主题自带栈', fin.ui.indexOf('"Instrument Sans", -apple-system, sans-serif') > 0)
// 这一条是中文兜底的核心：宿主设了纯西文字体时，`var()` 的兜底分支不生效，
// 必须把栈**再接一次到尾部**，中文才有随包字形可用（宿主 base.css 用的也是这招）。
ok('final 末尾再追加一次主题栈（中文兜底）', fin.ui.endsWith('), ' + UI), fin.ui.slice(-80))
ok('final 括号配平', (fin.ui.match(/\(/g) || []).length === (fin.ui.match(/\)/g) || []).length, fin.ui)
ok('final 不含结构字符', !DANGER.test(fin.ui), fin.ui)
ok('markdown final 多一层 chat，且兜底用 chat 栈', fin.chat.indexOf('var(--zr-font-chat') > fin.chat.indexOf('var(--dsh-font-family-text')
  && fin.chat.endsWith('), ' + MD), fin.chat.slice(-80))
ok('缺 uiTail 时不出 final', zrFontFinal('', '') .ui === '' && zrFontFinal('', '').chat === '')
ok('只有 uiTail 时 chat 用 ui 兜底', zrFontFinal(UI, '').chat.indexOf(UI) > 0)

// ---- A4 不参与的两个例外 ----
const brand = '600 24px "Montserrat", var(--dsh-font-family-text-default)'
ok('品牌位不改造（与宿主 base.css 同口径独立）', zrDeferFontFamily('--dsw-font-family-brand', brand) === brand)
const codeTok = '11px/19px var(--ds-font-family-code)'
ok('已是变量形态的 code token 不被二次包裹', zrDeferFontFamily('--dsw-font-markdown-code-block', codeTok) === codeTok)

// ---- B 侧栏作用域 ----
const prefix = { '--dsw-font-s-14': '14px/22px ', '--dsw-font-xs-13': '13px/18px ' }
const side = zrSidebarFontCss(prefix, '"Instrument Sans", sans-serif')
ok('侧栏规则锚在 sidebarCol / data-slot', side.indexOf('[class*="sidebarCol"]') > 0 && side.indexOf('[data-slot="sidebar"]') > 0, side.slice(0, 80))
ok('侧栏规则直接压 font-family（宿主侧栏是继承来的）', side.indexOf('font-family:var(--zr-font-sidebar-stack)') > 0)
ok('侧栏栈序：宿主 > 侧栏 > 界面 > 主题', (function () {
  // 只看栈定义本身：规则前半段还有 font-family:var(--zr-font-sidebar-stack) 这类引用，
  // 直接在整个字符串上 indexOf 会读到引用而不是定义顺序。
  const at = side.indexOf('--zr-font-sidebar-stack:')
  if (at < 0) return false
  const def = side.slice(at)
  const a = def.indexOf('var(--dsh-font-family-text')
  const b = def.indexOf('var(--zr-font-sidebar')
  const c = def.indexOf('var(--zr-font-ui')
  return a > 0 && b > a && c > b
})(), side.slice(0, 160))
// 侧栏也要有中文兜底：宿主设了纯西文字体时，`var()` 的兜底分支不生效，
// 所以栈末尾必须再接一次主题栈（与 zrFontFinal 同一条理由）。
ok('侧栏栈末尾也追加一次主题栈（中文兜底）', side.indexOf('))), ' + '"Instrument Sans", sans-serif') > 0, side.slice(0, 200))
ok('每个前缀 token 都重声明了', Object.keys(prefix).every((k) => side.indexOf(k + ':') > 0))
ok('token 值以侧栏栈变量收尾', Object.keys(prefix).every((k) => side.indexOf(k + ':' + prefix[k] + 'var(--zr-font-sidebar-stack)') > 0))
// 规则本身当然带一对花括号（那是 CSS 块），声明体内的分号也是必需的；
// 要查的是「能不能凭空闭合/开一条新规则」那些字符。
ok('侧栏规则声明体不含越界结构字符', !/[{}<>\u005c\u0000-\u001f\u007f]/.test(
  side.replace(/^[^{]*\{/, '').replace(/\}$/, '')), side)
ok('缺 uiTail → 不生成规则（避免发出半条坏 CSS）', zrSidebarFontCss(prefix, '') === '')
ok('空 prefix → 不生成规则', zrSidebarFontCss({}, 'sans-serif') === '')

// ---- C 族名净化 ----
ok('补 generic', zrFontStack('Inter') === 'Inter, sans-serif', zrFontStack('Inter'))
ok('已有 generic 不重复补', zrFontStack('Lora, serif') === 'Lora, serif', zrFontStack('Lora, serif'))
ok('空输入返回空串', zrFontStack('') === '' && zrFontStack(null) === '')
ok('保留中英文族名与逗号', zrFontStack('思源宋体, serif').indexOf('思源宋体') === 0)
ok('剔除花括号/分号（防闭合声明结构）', !DANGER.test(zrFontStack('Arial}body{display:none}')), JSON.stringify(zrFontStack('Arial}body{display:none}')))
ok('剔除反斜杠', zrFontStack('Arial\\75 rl').indexOf('\\') < 0, JSON.stringify(zrFontStack('Arial\\75 rl')))
ok('控制字符变空格而不是粘成一坨', zrFontStack('Arial\nX').indexOf('\n') < 0, JSON.stringify(zrFontStack('Arial\nX')))
ok('swapFamily 仍在（A 依赖它做二次闸）', swapFamily(UI, 'Arial}x{}').indexOf('}') < 0)

// ---- D 真实主题数据全量过一遍：每一个 token 都要能被改造且括号配平 ----
const { THEMES } = await import(pathToFileURL(join(root, 'themes.mjs')).href)
let checked = 0
let broken = 0
for (const theme of Object.values(THEMES)) {
  for (const mode of Object.values(theme)) {
    if (!mode || typeof mode !== 'object') continue
    for (const [k, v] of Object.entries(mode)) {
      if (!/^--dsw-font/.test(k) || k === '--dsw-font-family-brand') continue
      if (typeof v !== 'string' || !zrFontTail(v)) continue
      checked++
      const out = zrDeferFontFamily(k, v)
      if (DANGER.test(out) || (out.match(/\(/g) || []).length !== (out.match(/\)/g) || []).length) {
        broken++
        if (broken <= 3) console.error('  FAIL ' + k + ' —— ' + out.slice(0, 120))
      }
    }
  }
}
ok('全量主题 font token 改造后结构完好（' + checked + ' 条）', checked > 0 && broken === 0, 'broken=' + broken)

// ---- E 中文族名分组（21-panel.js 的 font-choices）----
const c0 = src.indexOf('// #region font-choices')
const c1 = src.indexOf('// #endregion font-choices')
if (c0 < 0 || c1 < 0) {
  console.error('FAIL  client.js 里找不到 #region font-choices 标记')
  process.exit(1)
}
const { zrIsChineseFamily, zrGroupSystemFonts } = new Function(
  src.slice(c0, c1) + '\nreturn { zrIsChineseFamily, zrGroupSystemFonts };')()
const zhYes = ['微软雅黑', '思源宋体', 'ＭＳ ゴシック', 'Microsoft YaHei', 'PingFang SC', 'SimSun',
  'KaiTi', 'DengXian', 'Source Han Sans SC', 'Noto Sans SC', 'Sarasa Mono SC', 'LXGW WenKai']
const zhNo = ['Inter', 'Lora', 'JetBrains Mono', 'Yu Gothic', 'Meiryo', 'Malgun Gothic',
  'Helvetica Neue', 'Noto Sans JP', '']
zhYes.forEach((f) => ok('中文族名入组：' + f, zrIsChineseFamily(f) === true))
zhNo.forEach((f) => ok('非中文族名不入组：' + (f || '(空)'), zrIsChineseFamily(f) === false))

const split = zrGroupSystemFonts(
  ['微软雅黑', 'Inter', '宋体', 'PingFang SC', 'Lora', '思源黑体'], new Set(['Inter']))
ok('中文组收汉字族名', split.cjk.indexOf('微软雅黑') >= 0 && split.cjk.indexOf('宋体') >= 0
  && split.cjk.indexOf('思源黑体') >= 0, JSON.stringify(split))
ok('拉丁组收西文族名', split.latin.indexOf('Lora') >= 0 && split.latin.indexOf('Pollux') < 0, JSON.stringify(split.latin))
ok('已在随包列表里的族名被跳过', split.latin.indexOf('Inter') < 0 && split.cjk.indexOf('PingFang SC') >= 0)
ok('中文组按拼音排序（宋 song 在 微 wei 前）',
  split.cjk.indexOf('宋体') >= 0 && split.cjk.indexOf('宋体') < split.cjk.indexOf('微软雅黑'), JSON.stringify(split.cjk))
ok('分组不丢项：两组并集 = 输入 − 已见', split.cjk.length + split.latin.length === 5, JSON.stringify(split))
ok('空输入返回两组空数组', (function () {
  const e = zrGroupSystemFonts([], null)
  return e.cjk.length === 0 && e.latin.length === 0
})())

if (bad) {
  console.error('FAIL  字体族接线：' + bad + ' 项断言未过')
  process.exitCode = 1
} else {
  console.log('OK    字体族接线：宿主优先链 / 侧栏作用域 / 族名净化 / 全量主题改造，全部断言通过')
}
