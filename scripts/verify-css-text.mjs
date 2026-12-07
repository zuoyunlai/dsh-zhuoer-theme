#!/usr/bin/env node
/**
 * 注入 CSS 文本门（2026-11-29，评审 M5 / 真机 N3+N5）。
 *
 * 为什么要有这道门：
 *   1) `src/20-tokens.js` 里约 700 行是手写 CSS 字符串（bgCssFor / fxCss / mdCss…），
 *      改错了不会抛错——界面只是「看着不对」，没有任何门会发现。
 *   2) 原来唯一能比对 CSS 文本的 `verify-css-snapshot` 因为缺 `visual/css-current/`
 *      永远 SKIP（`scripts/verify-css-snapshot.mjs:101-111`）→ 97 个提交里一次没真跑过；
 *      而基线文件还停在 2026-11-27，实测已漂移 14 条新增 / 7 条消失。
 *   3) 但那道门是**运行时快照**：它把「采集当时的偏好状态」一起焊进了基线
 *      （来源 theme↔none 就差 4 条规则），所以它天生会假红，不能直接当 CI 判据。
 *
 * 这道门怎么做（离线、确定性）：
 *   在 Node 里用最小宿主替身加载 client.js（与 scripts/smoke-panel.mjs 同一套路），
 *   喂一份**固定的偏好 fixture**，让真实的 applyTokens 跑一遍，把它写进
 *   `dsh-zhuoer-theme-tokens` 那张表的文本抓出来，与 contracts/css-text-baseline.json
 *   逐字节比。
 *   - 不需要浏览器、不需要真机、不受宿主版本与运行时状态影响；
 *   - fixture 固定 → 期望文本固定 → 任何 CSS 改动都会在**第一个不同的字节**上被指出来。
 *
 * 用法：
 *   node scripts/verify-css-text.mjs              比对
 *   node scripts/verify-css-text.mjs --update     重新采集基线（确认是有意改动后）
 *   node scripts/verify-css-text.mjs --mutate     自毁：故意改坏 1 个字节，证明门会红
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import vm from 'node:vm'
import { createHash } from 'node:crypto'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const baselinePath = join(root, 'contracts', 'css-text-baseline.json')
const argv = process.argv.slice(2)
const has = (f) => argv.includes(f)
const sha = (s) => createHash('sha256').update(s).digest('hex')

// ---- 固定 fixture：这些偏好决定了 CSS 的每一个分支，改它就要重采基线 ----
// 两个 case：
//   base            —— 常规路径（主题底图 + 一堆非默认开关），覆盖绝大多数 CSS 分支；
//   purecolor-ownbg —— **纯配色模式 + 自定义主题自带底图**：这条正是 0.7.4 修的洞
//                      （原来主题自带底图排在 bgSource 之前，纯配色关不掉它——真机坐实：
//                       勾上开关后注入 CSS 一字未变）。它必须有，否则门盖不住这个洞。
const BASE_PREF = {
  theme: 'zhuoer',
  mode: 'light',
  bgSource: 'theme',
  bgStyle: 'fade',
  bgOpacity: 85,
  bgOnEmpty: true,
  bgOnSession: true,
  sidebarGlass: 0,
  sharp: true,
  a11yHit: true,
  mdLineHeight: 'normal',
  mdParaGap: 'normal',
  mdHeadSize: 'compact',
  mdCode: 'card',
  mdTable: 'zebra',
  mdQuote: 'strong',
  procIconColor: true,
  fontScale: 125,
  chatWidth: 800,
  accent: '#bd4531',
  uiFont: '',
  quicknav: 'all',
  brandLogo: true,
  brandImage: '',
  autoTheme: false,
  pureColor: false,
}

// 自定义主题 + 自带底图（source='theme' → 走 themeBgFor()，不需要 IndexedDB 就能测）
const OWN_BG_PREF = Object.assign({}, BASE_PREF, {
  theme: 'cfixture1',
  customThemes: [{
    id: 'cfixture1',
    label: 'fixture',
    base: 'zhuoer',
    dark: {}, light: {},
    bg: { source: 'theme', key: '', keyLight: '', kind: 'texture', opacity: null, style: '' },
  }],
  pureColor: true,
})

// 全幅 + 自定义图片（2026-11-29 补）：这条是用户实际在用的组合，也是底部过渡三轮返工的现场。
// 它锁住三件事：① `全幅` 不再自带遮罩（过渡只由座位渐变负责）；
//             ② 座位渐变被换成二次缓入（宿主原始版是 36px 就铺满的陡梯，压在照片上就是一条硬线）；
//             ③ 照片只挂在最内层那栏（挂外层会被内层不透明底色盖死 → 底图整块不可见）。
const FULL_PHOTO_PREF = Object.assign({}, BASE_PREF, {
  bgSource: 'image',
  bgStyle: 'full',
  bgOpacity: 100,
  bgImage: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
})

export const ZR_CSS_FIXTURES = {
  base: BASE_PREF,
  'purecolor-ownbg': OWN_BG_PREF,
  'full-photo': FULL_PHOTO_PREF,
  // 玻璃分支（2026-11-30 补）：上面三个 fixture 的 `sidebarGlass` 全是 0，
  // 会走 `glass <= 0` 早返回——**整段玻璃 CSS 从来没进过这张逐字节快照**。
  // 结构约束由 scripts/verify-glass-layer.mjs 判，这里补的是「其余一切改动都要显形」。
  'glass-photo': Object.assign({}, FULL_PHOTO_PREF, { sidebarGlass: 62 }),
  // 纹理 + 玻璃（2026-11-30 补）：base fixture 的底图是主题自带线稿（source='theme'），
  // 玻璃地板分档（GLASS_FLOOR_TEXTURE）只影响这条路径——没有它，改地板不会在快照里显形。
  'glass-texture': Object.assign({}, BASE_PREF, { sidebarGlass: 62 }),
  // ★ 对话生成主题的真机形态（2026-11-30 补）：这条抓的是「磨砂只该对照片开」那条缺陷。
  //   `bgIsImage` 的定义是「图从哪来」（specBg.source==='image' 或 pref.bgSource==='image'），
  //   `bgKind` 的定义才是「这张图是什么」（photo / texture）。老代码用前者决定要不要糊。
  //   夹具里没有 IndexedDB，自定义主题的 key 取不到（bgUrl 为空 → 整段 CSS 不生成），
  //   所以用 `bgSource='image'` + `bgImage=''` 让第二个分支落空、落到 specBg.source='theme'：
  //   此时 **bgIsImage=true 且 bgKind='texture'** —— 与青铜饕餮（自定义图片 + kind='texture'）
  //   喂给磨砂判据的两个输入完全相同，CSS 形状也就相同。
  'glass-chat-texture': Object.assign({}, BASE_PREF, {
    sidebarGlass: 62,
    bgSource: 'image',
    bgImage: '',
    bgStyle: 'full',
    bgOpacity: 100,
    theme: 'cfixture2',
    customThemes: [{
      id: 'cfixture2', label: 'chat-texture', base: 'zhuoer',
      dark: {}, light: {},
      bg: { source: 'theme', key: '', keyLight: '', kind: 'texture', opacity: null, style: '' },
    }],
  }),
}

// ---- 差分（纯函数，测试要靠它做负向验证）----
export function zrFirstDiff(a, b) {
  const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i
  return a.length === b.length ? -1 : n
}

// 比对两份 CSS 文本 → { ok, at, context }
export function zrCssCompare(current, expected) {
  const at = zrFirstDiff(current, expected)
  if (at === -1) return { ok: true, at: -1, context: '' }
  const ctx = (s) => s.slice(Math.max(0, at - 60), at + 60).replace(/\n/g, '⏎')
  return {
    ok: false,
    at,
    context: '基线: …' + ctx(expected) + '…\n      当前: …' + ctx(current) + '…',
  }
}

// ---- 无头宿主替身（与 smoke-panel 同一套路，但要把 style 元素记下来）----
function buildHarness(store) {
  const styleEls = []
  const styleEl = () => {
    const el = {
      textContent: '', id: '', tagName: 'STYLE',
      setAttribute() {}, remove() {}, appendChild() {}, removeChild() {},
      style: {}, classList: { add() {}, remove() {} },
      sheet: { cssRules: [], insertRule() {}, deleteRule() {} },
    }
    styleEls.push(el)
    return el
  }
  const doc = {
    head: { appendChild() {}, removeChild() {} },
    body: { appendChild() {}, removeChild() {}, style: {} },
    documentElement: { style: {}, setAttribute() {}, classList: { add() {}, remove() {} } },
    createElement: () => styleEl(),
    createElementNS: () => styleEl(),
    createTextNode: () => ({}),
    getElementById: (id) => styleEls.find((e) => e.id === id) || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {},
    adoptedStyleSheets: null,
  }
  const win = {
    document: doc,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
    navigator: { language: 'zh-CN' },
    location: { href: 'http://localhost/', search: '' },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
    addEventListener() {}, removeEventListener() {},
    setTimeout: (fn) => { try { if (typeof fn === 'function') fn() } catch (e) { /* ignore */ } return 1 },
    clearTimeout() {},
    setInterval: () => 1,
    clearInterval() {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    MutationObserver: class { observe() {} disconnect() {} },
    CSSStyleSheet: undefined,
    getComputedStyle: () => ({ getPropertyValue: () => '', backgroundColor: '' }),
    __ModuleLoader__: { load() { /* 真正的模块在下面单独取 */ } },
  }
  win.window = win
  return { win, doc, styleEls }
}

// ---- 跑一次真实 applyTokens，抓出注入的 CSS ----
export function zrCaptureInjectedCss(clientPath, pref) {
  const code = readFileSync(clientPath, 'utf8')
  const store = new Map()
  store.set('dsh-zhuoer-theme:v1', JSON.stringify(pref))
  const { win, styleEls } = buildHarness(store)

  let capturedMod = null
  win.__ModuleLoader__ = { load(mod) { capturedMod = mod } }

  // 插件自己的调试输出（底图库不可用之类）与本门无关，压掉；error 保留。
  const quietConsole = {
    log: (...a) => console.log(...a),
    info: () => {},
    warn: () => {},
    error: (...a) => console.error(...a),
    debug: () => {},
  }
  const sandbox = { ...win, console: quietConsole, require: undefined }
  sandbox.globalThis = sandbox
  sandbox.window = sandbox
  const ctxObj = vm.createContext(sandbox)
  vm.runInContext(code, ctxObj, { filename: 'client.js' })
  if (!capturedMod || typeof capturedMod.factory !== 'function') {
    throw new Error('client.js 没有调用 __ModuleLoader__.load({factory})')
  }

  // 假 React：面板不在本门的范围内，但客户端的 apply 会挂 quicknav，需要最小 hook 垫片。
  const react = {
    createElement: (type, props, ...children) => ({ $$el: true, type, props: Object.assign({}, props || {}), children: children.flat(Infinity).filter((c) => c != null && c !== false) }),
    Fragment: 'Fragment',
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useRef: (init) => ({ current: init }),
    useEffect: () => {}, useLayoutEffect: () => {},
    useMemo: (fn) => fn(), useCallback: (fn) => fn,
    useContext: () => ({}), useReducer: (r, init) => [init, () => {}],
    useId: () => 'r:id', createContext: (v) => ({ Provider: 'P', Consumer: 'C', _v: v }),
    Component: class { constructor(p) { this.props = p || {}; this.state = {} } setState() {} forceUpdate() {} },
    PureComponent: class { constructor(p) { this.props = p || {}; this.state = {} } setState() {} forceUpdate() {} },
    memo: (c) => c, forwardRef: (c) => c, StrictMode: 'StrictMode',
  }
  react.Component.prototype.isReactComponent = true
  react.PureComponent.prototype.isReactComponent = true

  const mod = capturedMod.factory((name) => (name === 'react' ? react : undefined))
  const noop = () => {}
  const slots = { inject: (n, cb) => { if (typeof cb === 'function') cb() }, register: () => noop }
  const theme = {
    getTheme: () => 'light', overrideTokens: noop, setTheme: noop,
    on: () => noop, subscribe: () => noop, subscribeHostChange: () => noop,
  }
  const services = { slots, theme, sidebarRightTabs: { register: () => noop }, sidebarRight: { register: () => noop } }
  const stubCtx = new Proxy({}, {
    get: (t, k) => {
      if (k === 'slots') return slots
      if (k === 'theme') return theme
      if (k === 'effect') return (fn) => { const d = fn(); return typeof d === 'function' ? d : noop }
      if (k === 'inject') return (names, cb) => { if (typeof cb === 'function') cb(stubCtx) }
      if (k === 'on') return () => noop
      if (k === 'get') return (name) => services[name]
      if (k === 'logger' || k === 'log') return { info: noop, warn: noop, error: noop, debug: noop }
      if (k === 'toString') return () => '[ctx]'
      return undefined
    },
  })
  const apply = (mod && (mod.apply || mod.default)) || null
  if (typeof apply !== 'function') throw new Error('插件没有导出 apply(ctx)')
  apply(stubCtx)

  const el = styleEls.find((e) => e.id === 'dsh-zhuoer-theme-tokens')
  if (!el) throw new Error('没有抓到 dsh-zhuoer-theme-tokens 那张表（applyTokens 没写样式？）')
  return String(el.textContent || '')
}

function main() {
  const clientPath = join(root, 'client.js')
  const themesHash = sha(readFileSync(join(root, 'themes.mjs'), 'utf8'))

  // 每个 fixture 跑一遍真实 applyTokens，抓出注入的 CSS
  const captured = {}
  // 文本体积上限（审计 2026-11-30 · P1-2 验证命令里的那条）：底图以短地址进 CSS 之后，
  // 这份文本不该再随图片字节膨胀。基线逐字节比对守的是「变了」，这条守的是「量级对了」——
  // 万一哪天退回把 data URL 拼进每条规则（当年 3 MiB 照片 → 约 76 MiB 文本），
  // 基线要比对的是「新写一份」，而这条会当场红。
  const CSS_TEXT_MAX = 2 * 1024 * 1024
  const oversize = []
  for (const [name, pref] of Object.entries(ZR_CSS_FIXTURES)) {
    let css
    try {
      css = zrCaptureInjectedCss(clientPath, pref)
    } catch (e) {
      console.error('FAIL  fixture ' + name + ' 跑不出注入 CSS：' + (e && e.message))
      process.exit(1)
    }
    if (!css.length) { console.error('FAIL  fixture ' + name + ' 的注入 CSS 是空的'); process.exit(1) }
    // 玻璃面规则的「类名撞车」哨兵（2026-12-06 用户实测浅色气泡看不见）。
    // 宿主的提示气泡与聊天气泡共用 `_bubble` 前缀（._bubble_gm1ra_1 / ._bubble_1sgyj_1），
    // 而把我们那条「半透明底 + 底图」的玻璃规则套到气泡上，浅色主题就变成白字压浅底。
    // 这里断言：凡是以 _bubble 起头的选择器，必须按 role 排掉 tooltip。
    {
      const bubbleSels = css.match(/[^{}]*\[class\*="_bubble"\][^{}]*\{/g) || []
      const leak = bubbleSels.filter((s) => !/:not\(\[role="tooltip"\]\)/.test(s))
      if (leak.length) {
        console.error('FAIL  fixture ' + name + ' 的玻璃面规则会命中提示气泡（' + bubbleSels.length + ' 条里 ' + leak.length + ' 条没排除 role=tooltip）')
        console.error('      示例：' + leak[0].slice(0, 120))
        process.exit(1)
      }
    }
    if (css.length > CSS_TEXT_MAX) oversize.push(name + '=' + css.length + ' B')
    // 自毁模式：故意改坏 1 个字节，证明这道门会红
    if (has('--mutate')) {
      const at = Math.floor(css.length / 2)
      css = css.slice(0, at) + (css[at] === 'X' ? 'Y' : 'X') + css.slice(at + 1)
      console.log('MUTATE  fixture ' + name + ' 故意改坏第 ' + at + ' 个字节')
    }
    captured[name] = css
  }
  if (oversize.length) {
    console.error('FAIL  注入 CSS 文本超过上限 ' + CSS_TEXT_MAX + ' B：' + oversize.join(', '))
    process.exit(1)
  }

  if (has('--update')) {
    mkdirSync(dirname(baselinePath), { recursive: true })
    const fixtures = {}
    for (const [name, css] of Object.entries(captured)) {
      fixtures[name] = {
        pref: ZR_CSS_FIXTURES[name],
        bytes: css.length,
        sha256: sha(css),
        css,
      }
    }
    writeFileSync(baselinePath, JSON.stringify({
      $comment: '固定 fixture 下注入宿主的 CSS 文本基线。改动后重新采集：node scripts/verify-css-text.mjs --update',
      themesHash,
      fixtures,
    }, null, 2) + '\n', 'utf8')
    console.log('WROTE CSS 文本基线：' + Object.keys(fixtures).length + ' 个 fixture → ' + baselinePath)
    for (const [name, f] of Object.entries(fixtures)) console.log('       ' + name + '：' + f.bytes + ' B')
    return
  }

  if (!existsSync(baselinePath)) {
    console.error('FAIL  缺基线 ' + baselinePath + '（先跑 node scripts/verify-css-text.mjs --update）')
    process.exit(1)
  }
  const base = JSON.parse(readFileSync(baselinePath, 'utf8'))
  const tokenChanged = base.themesHash !== themesHash
  let failed = 0
  for (const [name, css] of Object.entries(captured)) {
    const fb = base.fixtures && base.fixtures[name]
    if (!fb) {
      console.error('FAIL  基线里没有 fixture ' + name + '（新增 fixture 要重采基线）')
      failed++
      continue
    }
    const r = zrCssCompare(css, fb.css)
    if (!r.ok) {
      if (tokenChanged) {
        console.error('FAIL  token 输入变了（themes.mjs 指纹不一致）——注入的 CSS 一定也不同：')
        console.error('      确认是有意改动后重新采集：node scripts/verify-css-text.mjs --update')
      }
      console.error('FAIL  [' + name + '] 注入 CSS 与基线不同：首个差异在偏移 ' + r.at)
      console.error('      ' + r.context)
      if (!tokenChanged) {
        console.error('      确认是有意改动后重新采集：node scripts/verify-css-text.mjs --update')
      }
      failed++
      continue
    }
    console.log('OK    [' + name + '] 注入 CSS 与基线逐字节一致（' + css.length + ' B）')
  }
  if (tokenChanged && !failed) {
    console.error('WARN  token 输入变了但注入 CSS 没变——多半是 themes.mjs 改了但不影响 CSS；仍建议重采基线')
  }
  if (failed) { console.error('FAIL  ' + failed + ' 个 fixture 的注入 CSS 与基线不同'); process.exit(1) }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main()
