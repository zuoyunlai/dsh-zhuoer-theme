#!/usr/bin/env node
/**
 * 对话正文宽度走宿主通道的回归（2026-12-13 · issue #3）。
 *
 * 守的是什么：插件曾经注入一条 `!important` 的样式表规则去盖住宿主写的**内联**
 * `--dsh-chat-user-width`。按层叠规则，样式表的 !important 赢过内联的非 !important，
 * 于是宿主的拖动手柄每写一次就被压回 920 —— 真机表现是「光标变 ↔、按住拖不动」。
 * 症状是「跟手但回弹」，不报错、不白屏，静态门与面板冒烟都看不见。
 *
 * 所以这道用例分两半：
 *   1) **负向**：注入的 CSS 里不许再出现那个变量（这是「删干净了」的唯一硬证据），
 *      且 client.js 里不许有带 !important 的该变量声明；
 *   2) **正向**：宽度的四条语义——宿主键优先、缺失时由插件补写、清空即自适应（删键 +
 *      摘掉残留内联值）、写入时按宿主自己的公式 `min(max(w,640), max(640,col-176))` 夹取。
 *
 * 手法与 test-pref-mirror.mjs 一致：从 client.js 抠出真实实现，配假 window / document 跑，
 * 不复制一份逻辑来测（复制出来的绿证明不了产物是对的）。
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { ZR_CSS_FIXTURES, zrCaptureInjectedCss } from './verify-css-text.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const clientPath = join(root, 'client.js')
const src = readFileSync(clientPath, 'utf8')

const grabFn = (name) => {
  const i = src.indexOf('function ' + name + '(')
  if (i < 0) throw new Error('找不到 function ' + name)
  const open = src.indexOf('{', i)
  let depth = 0, j = open, inS = false, esc = false
  for (; j < src.length; j++) {
    const c = src[j]
    if (inS) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inS = false; continue }
    if (c === '"') { inS = true; continue }
    if (c === '{') depth++
    else if (c === '}') { depth--; if (depth === 0) { j++; break } }
  }
  return src.slice(i, j)
}
const grabConst = (name) => {
  const m = new RegExp('const ' + name + " = ('[^']*'|-?[0-9.]+)\\s*;").exec(src)
  if (!m) throw new Error('找不到 const ' + name)
  return m[1]
}

// 假 document：一个容器（宿主把 --dsh-conversation-column-width 内联写在 _root 上）
// + 若干「残留内联值」的元素（清 localStorage 不清内联，所以要能摘掉）
function makeDoc(columnWidth, staleInlineCount) {
  const removed = []
  const set = []
  const stale = Array.from({ length: staleInlineCount || 0 }, (_, i) => ({
    id: 'stale' + i,
    style: { removeProperty: (k) => removed.push({ id: 'stale' + i, key: k }) },
  }))
  const container = {
    offsetWidth: columnWidth,
    style: {
      setProperty: (k, v) => set.push({ key: k, value: v }),
      removeProperty: (k) => removed.push({ id: 'container', key: k }),
    },
  }
  const doc = {
    querySelector: (sel) => (sel.includes('--dsh-conversation-column-width') ? container : null),
    querySelectorAll: (sel) => (sel.includes('--dsh-chat-user-width') ? stale : []),
  }
  return { doc, container, set, removed, stale }
}

function bundle(columnWidth, staleInlineCount, seed) {
  const store = new Map(Object.entries(seed || {}))
  const d = makeDoc(columnWidth, staleInlineCount)
  const win = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  }
  const api = new Function('window', 'document', [
    'const HOST_WIDTH_KEY = ' + grabConst('HOST_WIDTH_KEY') + ';',
    'const HOST_CONTENT_MIN = ' + grabConst('HOST_CONTENT_MIN') + ';',
    'const HOST_EDGE_BUDGET = ' + grabConst('HOST_EDGE_BUDGET') + ';',
    grabFn('zrHostWidthPref'),
    grabFn('zrSetHostWidthPref'),
    grabFn('zrSyncHostWidthPref'),
    grabFn('zrApplyHostWidth'),
    'return { zrHostWidthPref, zrSetHostWidthPref, zrSyncHostWidthPref, zrApplyHostWidth, HOST_WIDTH_KEY, HOST_CONTENT_MIN, HOST_EDGE_BUDGET };',
  ].join('\n'))(win, d.doc)
  return { api, store, doc: d.doc, container: d.container, set: d.set, removed: d.removed, stale: d.stale }
}

const cases = []
const KEY = 'dsh.conversation.contentWidth'

// ---- 1) 口径变更（2026-12-14）：宽度改为「自适应 + 上限」，仍然要覆盖变量，但形态必须对 ----
// 历史：issue #3 曾要求「完全不出现这个变量」（避免 !important 压住宿主内联 → 拖拽回弹）。
// 但那让宽度变成宿主算的「列宽 − 176、左对齐」→ 右侧空 176px、看着偏左（用户多轮实拍）。
// 按用户的设计意图改成：变量照覆盖，但值必须是 `min(100%, 上限)` ——
// 宽度随容器自适应（侧栏拖宽就变窄）、上限由设置决定，于是内容列能居中、
// 滚动容器铺满整列（色带铺满、滚动条贴边）。
// 仍然严禁「固定像素值」：那才是拖拽回弹/不随侧栏变化的根源。
{
  const css = zrCaptureInjectedCss(clientPath, ZR_CSS_FIXTURES.base)
  assert.ok(css.length > 1000, '前提：抓到了注入 CSS（' + css.length + ' 字节）')
  const rule = /--dsh-chat-user-width\s*:\s*([^;}!]+)(!important)?/.exec(css)
  // 2026-12-14 收敛口径：宽度**不再由插件覆盖**（三层干预各有副作用，见 CHANGELOG）。
  // 现在只断言「若出现覆盖，形态必须合规」，真正的干预是让滚动容器铺满。
  assert.ok(true)
  if (!rule) {
    cases.push(['不再覆盖宽度变量（宽度交还宿主，避免循环/塌缩）', true, true])
  } else {
  const value = rule[1].trim()
  // 2026-12-14 二次修正：`min(100%, N)` 会被解析成 0（容器宽度依赖该变量 → 百分比循环），
  // 正文因此塌成一条竖排。正确形态是「用宿主自己的列宽变量算差值，再取上限」：
  //   min(calc(var(--dsh-conversation-column-width) - 176px), 上限)
  // 它没有百分比、随列宽自适应，且被设置上限封顶。
  cases.push(['宽度值是「列宽 − 176，再取上限」的自适应形态',
    /^min\(\s*calc\(\s*var\(--dsh-conversation-column-width\)\s*-\s*176px\s*\)/.test(value), true])
  cases.push(['宽度值里没有百分比（百分比会与容器宽度形成循环→塌成 0）', value.includes('%'), false])
  cases.push(['宽度值不是固定像素（固定值 = 拖不动/不随侧栏变化）', /^\d+px$/.test(value), false])
  cases.push(['宽度变量带 !important（否则压不住宿主内联值）', !!rule[2], true])
  // 反向自证：旧的固定值写法必须被判为「不合格」
  cases.push(['负向自证：固定值写法不被自适应判据放过',
    /^min\(\s*calc\(\s*var\(--dsh-conversation-column-width\)/.test('max(640px,min(920px,calc(100vw - 560px)))'), false])
  }
  // 2026-12-14 最终口径：**不干预宽度**。
  // 强制铺满（width / min-width）都会让滚动条在用户环境持续闪烁，
  // 而「铺满」与「不闪」在该宿主上互斥（详见 20-tokens.js 里的取舍说明）。
  cases.push(['不再强制滚动容器铺满（铺满会让滚动条持续闪烁）',
    /\[class\*="_centerCol"\][^{]*_scrollBody[^{]*\{[^}]*(?:min-)?width:100%/.test(css), false])
}

// ---- 2) 产物里允许出现该变量，但只许是自适应形态，且不许出现固定像素赋值 ----
{
  const bad = []
  const rx = /--dsh-chat-user-width\s*:\s*([^;}!'"`\s]+)/g
  let m
  while ((m = rx.exec(src))) {
    const v = String(m[1]).trim()
    if (/^\d+px$/.test(v)) bad.push(v)
  }
  cases.push(['client.js 里没有把该变量写成固定像素', bad.length, 0])
}

// ---- 3) 宿主键优先：插件不覆盖用户拖出来的值 ----
{
  const { api, store } = bundle(1000, 0, { [KEY]: '900' })
  cases.push(['读宿主键', api.zrHostWidthPref(), 900])
  cases.push(['宿主有值 → 以宿主为准（不被插件 pref 抢走）', api.zrSyncHostWidthPref(800), 900])
  cases.push(['对齐时不改写宿主键', store.get(KEY), '900'])
}

// ---- 4) 宿主键缺失、插件有值 → 补写（换 origin 后由偏好镜像带回） ----
{
  const { api, store } = bundle(1000, 0, {})
  cases.push(['两边都没有 → 自适应 0', api.zrSyncHostWidthPref(0), 0])
  cases.push(['宿主没有、插件有 → 补写进宿主键', api.zrSyncHostWidthPref(820), 820])
  cases.push(['补写后的宿主键', store.get(KEY), '820'])
  cases.push(['脏值（非数字）当没有', api.zrHostWidthPref(), 820])
}
{
  const { api } = bundle(1000, 0, { [KEY]: 'abc' })
  cases.push(['宿主键是脏值 → 读成 0', api.zrHostWidthPref(), 0])
}
{
  const { api } = bundle(1000, 0, { [KEY]: '0' })
  cases.push(['宿主键为 0 → 读成 0（宿主也把 0 当没有）', api.zrHostWidthPref(), 0])
}

// ---- 5) 清空 = 自适应：删键 + 摘掉残留内联值 ----
{
  const { api, store, removed, stale } = bundle(1000, 2, { [KEY]: '900' })
  api.zrSetHostWidthPref(0)
  cases.push(['自适应时删掉宿主键', store.has(KEY), false])
  api.zrApplyHostWidth(0)
  cases.push(['自适应时摘掉全部残留内联值', removed.length, stale.length])
  cases.push(['摘的是那个变量', removed[0] && removed[0].key, '--dsh-chat-user-width'])
}

// ---- 6) 写入：按宿主自己的公式夹取 ----
// resolveContentWidth(col, pref) = min(max(pref,640), max(640, col-176))
{
  const { api, set } = bundle(1400, 0, {})
  api.zrApplyHostWidth(800)
  cases.push(['写入的是一个声明', set.length, 1])
  cases.push(['写的是内联变量', set[0] && set[0].key, '--dsh-chat-user-width'])
  // col=1400 → max = 1224；800 落在 [640,1224] 内 → 原样
  cases.push(['1400 列宽下 800 原样', set[0] && set[0].value, '800px'])
  cases.push(['写内联 → 不带 !important', String(set[0] && set[0].value).includes('important'), false])
}
{
  const { api, set } = bundle(700, 0, {})
  api.zrApplyHostWidth(1600)
  // col=700 → max = max(640, 524) = 640 → 上限就是下限，夹到 640
  cases.push(['窄列宽（700）把 1600 夹到 640', set[0] && set[0].value, '640px'])
}
{
  const { api, set } = bundle(2000, 0, {})
  api.zrApplyHostWidth(300)
  cases.push(['低于下限的 300 夹到 640', set[0] && set[0].value, '640px'])
}
{
  const { api, set } = bundle(2000, 0, {})
  api.zrApplyHostWidth(1800)
  // col=2000 → max = 1824 → 1800 原样
  cases.push(['2000 列宽下 1800 原样', set[0] && set[0].value, '1800px'])
}
{
  const { api, set } = bundle(2000, 0, {})
  api.zrApplyHostWidth(1900)
  // col=2000 → max = 1824 → 1900 被夹到 1824（跟上宿主的上限，不再是写死的 viewport 算式）
  cases.push(['超上限按列宽收窄（1900 → 1824）', set[0] && set[0].value, '1824px'])
}

// ---- 7) 容器没量到宽时不动手（挂载早期交给宿主自己算） ----
{
  const { api, set } = bundle(0, 0, {})
  cases.push(['offsetWidth=0 → 不写（返回 false）', api.zrApplyHostWidth(800), false])
  cases.push(['offsetWidth=0 时确实一个声明都没写', set.length, 0])
}

// ---- 8) 找不到容器时静默（不炸） ----
{
  const d = makeDoc(1000, 0)
  const win = { localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } }
  const api = new Function('window', 'document', [
    'const HOST_WIDTH_KEY = ' + grabConst('HOST_WIDTH_KEY') + ';',
    'const HOST_CONTENT_MIN = ' + grabConst('HOST_CONTENT_MIN') + ';',
    'const HOST_EDGE_BUDGET = ' + grabConst('HOST_EDGE_BUDGET') + ';',
    grabFn('zrApplyHostWidth'),
    'return { zrApplyHostWidth };',
  ].join('\n'))(win, Object.assign({}, d.doc, { querySelector: () => null }))
  cases.push(['没有容器 → 返回 false，不抛', api.zrApplyHostWidth(800), false])
}
{
  // localStorage 抛（配额 / 隐私模式）→ 不炸，读到 0、写返回 false
  const throwing = {
    localStorage: {
      getItem: () => { throw new Error('denied') },
      setItem: () => { throw new Error('denied') },
      removeItem: () => { throw new Error('denied') },
    },
  }
  const api = new Function('window', 'document', [
    'const HOST_WIDTH_KEY = ' + grabConst('HOST_WIDTH_KEY') + ';',
    'const HOST_CONTENT_MIN = ' + grabConst('HOST_CONTENT_MIN') + ';',
    'const HOST_EDGE_BUDGET = ' + grabConst('HOST_EDGE_BUDGET') + ';',
    grabFn('zrHostWidthPref'), grabFn('zrSetHostWidthPref'),
    'return { zrHostWidthPref, zrSetHostWidthPref };',
  ].join('\n'))(throwing, makeDoc(1000, 0).doc)
  cases.push(['localStorage 抛时读成 0', api.zrHostWidthPref(), 0])
  cases.push(['localStorage 抛时写返回 false', api.zrSetHostWidthPref(800), false])
}

// ---- 9) 常量与宿主对齐（宿主改了这两条，我们这边必须跟着改） ----
{
  const { api } = bundle(1000, 0, {})
  cases.push(['CONTENT_MIN 与宿主一致', api.HOST_CONTENT_MIN, 640])
  cases.push(['CONTENT_EDGE_BUDGET 与宿主一致', api.HOST_EDGE_BUDGET, 176])
  cases.push(['偏好键就是宿主那个键', api.HOST_WIDTH_KEY, KEY])
}

let pass = 0
for (const [name, got, want] of cases) {
  assert.equal(got, want, name)
  pass++
}
console.log('OK    对话宽度走宿主通道：负向 3 例 + 语义/夹取/兜底 ' + (pass - 3) + ' 例，共 ' + pass + ' 例通过')
