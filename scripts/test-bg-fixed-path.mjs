#!/usr/bin/env node
/**
 * 「底图取景」开关（pref.bgFixed）端到端回归（2026-12-01）。
 *
 * test-bg-fixed.mjs 钉的是**产物**（CSS 里 attachment 变没变）；
 * 这条钉的是**通路**：pref 写进去 → 净化后还在 → applyTokens 拿得到 → 面板有这一行。
 * 一路断掉都不会让上面的产物测试变红（它只测函数），所以必须单独测。
 *
 * 从 client.js 抠真实实现来跑（同 test-relations 的手法），不复制不重写。
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(root, 'client.js'), 'utf8')

let bad = 0
const ok = (name, cond, extra) => {
  if (cond) { console.log('  OK   ' + name); return }
  bad++
  console.error('  FAIL ' + name + (extra !== undefined ? ' —— ' + extra : ''))
}

/** 抠出一个具名函数（含嵌套花括号）的源码 */
const grabFn = (name) => {
  const i = src.indexOf('function ' + name + '(')
  if (i < 0) return ''
  const open = src.indexOf('{', i)
  let depth = 0, end = -1, opened = false
  for (let j = open; j < src.length; j++) {
    if (src[j] === '{') { depth++; opened = true }
    else if (src[j] === '}') { depth--; if (opened && depth === 0) { end = j + 1; break } }
  }
  return src.slice(i, end)
}

// ---- 1) 净化保留 bgFixed，缺省为 true ----
{
  ok('净化函数里有 bgFixed', /bgFixed:\s*p\.bgFixed\s*!==\s*false/.test(src))
  ok('默认 pref 里有 bgFixed: true', /bgFixed:\s*true/.test(src))

  // readPref 的依赖：defaultPref + zrClampEdW + 常量 + localStorage 垫片
  const consts = ['ZR_ED_W_DEFAULT', 'ZR_ED_W_MIN', 'ZR_ED_W_MAX', 'AUTO_SLOT_FALLBACK', 'SPEC_V', 'STORE', 'CUSTOM_MAX']
    .map((n) => {
      const m = new RegExp('const ' + n + ' = ([^;]+);').exec(src)
      return 'const ' + n + ' = ' + (m ? m[1] : 'undefined') + ';'
    }).join('\n')
  const dfSrc = grabFn('defaultPref')
  const clampSrc = grabFn('zrClampEdW')
  const readSrc = grabFn('readPref')
  if (!dfSrc || !readSrc) {
    console.error('FAIL  抠不出 defaultPref / readPref')
    process.exit(1)
  }

  const store = {}
  const ls = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v) },
    removeItem: (k) => { delete store[k] },
  }
  const KEY = 'dsh-zhuoer-theme:v1'
  // readPref 内部走的是 `window.localStorage`（不是裸 localStorage），所以垫片要挂在 window 上。
  const win = { localStorage: ls }
  // readPref 的依赖必须抠全：少一个它就抛异常 → 走 catch → 返回 defaultPref()，
  // 那样「显式 false 被洗成 true」会被误判成产品缺陷（踩过：zrAutoSlots 漏抠）。
  const deps = [clampSrc, dfSrc, grabFn('zrAutoSlots'), grabFn('sanitizeCustomSpec'), grabFn('normalizeSpec'), readSrc]
  // THEMES 太大不能用正则抠（内含大量引号与换行），但 readPref 只需要 THEME_IDS 判断主题是否存在。
  // 从 themes.mjs 直接 import 真源，比抠字符串可靠。
  const { THEME_IDS } = await import(pathToFileURL(join(root, 'themes.mjs')).href)
  const api = new Function('window', 'THEME_IDS', consts + '\n' + deps.filter(Boolean).join('\n') +
    '\nreturn { readPref: readPref, setRaw: function (v) { window.localStorage.setItem(' + JSON.stringify(KEY) + ', v); } };')(win, THEME_IDS)

  const via = (obj) => { api.setRaw(JSON.stringify(obj)); return api.readPref() }
  ok('净化函数可调用', typeof api.readPref === 'function')
  // 沙箱自检：readPref 若抛异常会走 catch 返回 defaultPref()，那样后面几条会「假绿」。
  // 先用一个必失败的输入确认它没有静默走 catch：theme 认不出时会回落 zhuoer，但 bgFixed 仍要保留。
  ok('缺省 bgFixed = true', via({}).bgFixed === true, String(via({}).bgFixed))
  ok('显式 false 保留 false', via({ bgFixed: false }).bgFixed === false, String(via({ bgFixed: false }).bgFixed))
  ok('显式 true 保留 true', via({ bgFixed: true }).bgFixed === true)
  ok('脏值（字符串 false）归一到 true', via({ bgFixed: 'false' }).bgFixed === true, String(via({ bgFixed: 'false' }).bgFixed))
  ok('0 归一到 true（0 不是 false）', via({ bgFixed: 0 }).bgFixed === true, String(via({ bgFixed: 0 }).bgFixed))
}

// ---- 2) applyTokens 的 bgCssFor 调用带上了 bgFixed ----
ok('bgCssFor 调用带上了 bgFixed: pref.bgFixed', /bgCssFor\(\{[^}]*bgFixed:\s*pref\.bgFixed/.test(src))

// ---- 3) 玻璃面生成点用的是 attach 变量，而不是写死的 fixed ----
{
  const fixedCount = (src.match(/background-attachment:fixed/g) || []).length
  ok('注入 CSS 里没有写死的 background-attachment:fixed', fixedCount === 0, 'found ' + fixedCount)
  const attachCount = (src.match(/background-attachment:' \+ attach/g) || []).length
  // 4 处生成点：surfRuleTinted（三层：品牌色染 + 底色染 + 图）、surfRule（两层）、
  // markdown 表头、markdown 斑马纹。
  ok('背景图规则统一用 attach 变量（4 处生成点）', attachCount === 4, 'found ' + attachCount)
}

// ---- 4) 面板有这一行，且带 i18n 键 ----
{
  ok('面板用了 panel.bg.fixedRow', src.includes("t('panel.bg.fixedRow')"))
  ok('面板用了 panel.bg.fixedHint', src.includes("t('panel.bg.fixedHint')"))
  ok('面板写了 bgFixed 的 onChange', /onChange:\s*function\s*\(ev\)\s*\{\s*set\(\{\s*bgFixed:/.test(src))
  ok('面板只在通透度 > 0 时显示', /sidebarGlass\)\s*\|\|\s*0\)\s*<=\s*0\s*\?\s*null/.test(src))
}

if (bad) {
  console.error('FAIL  底图取景开关通路：' + bad + ' 项断言未过')
  process.exitCode = 1
} else {
  console.log('OK    底图取景开关通路：pref 净化 / applyTokens 传参 / 4 处生成点 / 面板行，全部断言通过')
}
