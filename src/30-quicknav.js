    /* ===== 右侧栏快捷导航（并入自 dsh-rightbar-quicknav 0.3.9） =====
     * 不能靠「同文件再 load 一次」：宿主只为 bundle 里声明的那一个插件 id 建实例，
     * 第二个模块的 factory 永远不会被 apply。所以把它的 factory 体整体包成一个
     * 函数，在本插件 apply 的作用域里手动调用，共享同一个 ctx 与 React。
     * 服务就绪由 ctx.inject 保证（只影响它自己，不塞进本插件的 inject 列表 ——
     * 否则任一服务缺失会把整个主题插件一起拖成不激活）。
     *
     * 与上游同步时：**不要整文件覆盖**。合并版刻意改过四处，覆盖会丢：
     *   ① 版本号去重 —— 上游的 QUICKNAV_VERSION 独立常量已删，现与 package.json 同源；
     *   ② 语言与服务改为吃本插件的全局（上游自带的 navLang / serviceOf / t 已移除）；
     *   ③ 三态读写改用共享的 SKIN_STORE key，与设置面板同一份。
     *   ④ 0.7.28 起竖条浮层改为挂进会话标题右侧工具条行内（utilities 槽，order -20），
     *      不再 fixed 定位；上游的几何/指针逻辑整段不要往回搬。
     * 同步流程：先 diff 上游 client.js，把**未被这三处覆盖的**改动手工挪进来，
     * 再跑 verify:all + 真机看一眼导航是否仍在（服务缺失时会静默不激活，这是设计）。 */
    function makeQuicknavModule(ReactLib, ReactDOMLib) {
      // 形参不能叫 React：下面原样保留的 factory 体里自己还有一行
      // const React = require('react')，同名会直接报重复声明。
      const require = function (name) {
        return name === 'react' ? ReactLib : undefined;
      };
    'use strict'
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } = React
    /** 宿主 react-dom 的 createPortal（拿不到时为 null，组件退回 utilities 行内渲染）。 */
    const createPortal = ReactDOMLib && typeof ReactDOMLib.createPortal === 'function' ? ReactDOMLib.createPortal : null

    /* ================= 常量 ================= */

    const TAG = '[zhuoer-theme:quicknav]'
    // 与包版本同源：0.3.9 曾是一个独立常量，逃过了 verify-version 的门（那里只查三位 patch），
    // 结果控制台打的和 package.json 对不上。合并进同一包之后没必要再有第二个版本号。
    const QUICKNAV_VERSION = PVERSION

    /** 每个图标按钮边长 / 图标本身 / 组内间距。 */
    const ITEM = 28
    const ICON = 16
    const GAP = 2
    /** 收起态只露 3 项；悬停/聚焦向左展开到前 8 项；其余进溢出菜单。 */
    const COLLAPSED_COUNT = 3
    const EXPANDED_COUNT = 8
    /** 标题气泡的 DOM id 前缀（每实例唯一：槽位是 list 槽，可能有多实例）。 */
    const TIP_ID_PREFIX = 'dsh-rqn-tip-'
    /** locale 命名空间（若宿主 locale 服务可用则注册）。 */
    const NS = 'rightbarQuicknav'
    /** 收起延时（毫秒）。 */
    const CLOSE_DELAY = 200

    /* ---- 三态与主题设置共享（同一个 localStorage key，由设置面板写入） ---- */
    const SKIN_STORE = 'dsh-zhuoer-theme:v1'
    const SKIN_PREF_EVENT = 'dsh-zhuoer-theme:pref'
    /** 读主题里的「关闭 / 显示三个 / 全部显示」；非法值一律回落到 three。 */
    function readQuicknavMode() {
      try {
        const raw = window.localStorage.getItem(SKIN_STORE)
        const o = raw ? JSON.parse(raw) : null
        const v = o && o.quicknav
        return v === 'off' || v === 'all' ? v : 'three'
      } catch (e) {
        return 'three'
      }
    }

    /**
     * 行内导航的可见/溢出切片（纯函数，便于门禁单测）：
     *  - all：全部常驻、无溢出；
     *  - three：收起只渲染前 3 项，展开渲染前 8 项；溢出菜单只装第 9 项及之后。
     *    收起态点 … 也能直接看到这些剩余项，所以 overflowStart 不随 expanded 变化。
     */
    function zrQuicknavSlice(mode, expanded, total) {
      const n = Math.max(0, Number(total) || 0)
      if (mode === 'all') return { visible: n, overflowStart: n, overflow: 0 }
      const cap = expanded ? EXPANDED_COUNT : COLLAPSED_COUNT
      const visible = Math.min(n, cap)
      const overflowStart = Math.min(n, EXPANDED_COUNT)
      return { visible: visible, overflowStart: overflowStart, overflow: n - overflowStart }
    }

    /* ================= 词典与语言（真源在 05-i18n.js） =================
     * 词典与「当前语言」都是模块级共享状态：面板也要用，留在轨道的闭包里取不到。
     * 这里只保留别名，调用点（t('rail.…')）一个字都不用改。 */

    const t = zrT

    /** 轨道实例序号：保证同一 profile 下多个实例的 DOM id 不重复。 */
    let instanceSeq = 0

    /* ================= 工具 ================= */

    /** 系统是否要求减弱动效。 */
    function prefersReduced() {
      try {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      } catch (e) {
        return false
      }
    }

    /* ================= 图标 ================= */

    /** 缺省图标：立方体（对齐官方 guide 的占位）。 */
    function CubeIcon({ size }) {
      const s = size || ICON
      return h(
        'svg',
        {
          width: s,
          height: s,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.25,
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('path', { d: 'M8 1.8 14 5v6L8 14.2 2 11V5Z' }),
        h('path', { d: 'M2 5l6 3 6-3' }),
        h('path', { d: 'M8 8v6.2' }),
      )
    }

    /* ============ 语义默认图标（条目自身没带图标时使用） ============ */

    /**
     * 图标形状表：统一 16×16 视框、stroke=currentColor、1.25 描边，
     * 与宿主图标同视觉语言（矢量、无依赖、跟随文字色）。
     * rects: [x,y,w,h,rx] / circles: [cx,cy,r] / paths: [d,...]
     */
    const GLYPH = {
      image: { rects: [[1.6, 2.6, 12.8, 10.8, 2]], circles: [[5.2, 6.1, 1.05]], paths: ['M2.2 11.9l3.3-3 2.3 1.8 2.3-2.3 3.3 3.1'] },
      file: { paths: ['M4.2 2h4.6L12 5.2V14H4.2z', 'M8.6 2v3.3H12'] },
      folder: { paths: ['M2 4.6h4.1l1.5 1.9H14V13H2z'] },
      git: { circles: [[4.8, 3.6, 1.3], [4.8, 12.4, 1.3], [11.2, 6.2, 1.3]], paths: ['M4.8 4.9v6.2', 'M11.2 7.5v.9a2.4 2.4 0 0 1-2.4 2.4H6.1'] },
      terminal: { rects: [[1.6, 3, 12.8, 10, 2]], paths: ['M4.6 6.6l1.9 1.7-1.9 1.7', 'M8.6 10.4h3'] },
      tasks: { paths: ['M2.8 4.3l1.3 1.3 2-2.1', 'M2.8 11l1.3 1.3 2-2.1', 'M9 4.8h4.2', 'M9 11.5h4.2'] },
      globe: { circles: [[8, 8, 6.1]], paths: ['M1.9 8h12.2', 'M8 1.9c2.3 2.5 2.3 9.7 0 12.2', 'M8 1.9c-2.3 2.5-2.3 9.7 0 12.2'] },
      search: { circles: [[7, 7, 4.1]], paths: ['M10.1 10.1L14 14'] },
      chart: { paths: ['M2.4 13.2h11.2', 'M4.6 13V8.4', 'M8 13V4.6', 'M11.4 13V6.6'] },
      code: { paths: ['M5.6 5.2L2.6 8l3 2.8', 'M10.4 5.2l3 2.8-3 2.8', 'M9.2 3.2L6.8 12.8'] },
      chat: { paths: ['M2.6 3.6h10.8v7.1H7.3L3.9 13.6v-2.9H2.6z'] },
      doc: { paths: ['M3 3.2h10', 'M3 6.6h10', 'M3 10h6.6', 'M3 13.2h4'] },
      sparkle: { paths: ['M8 2l1.5 4.5L14 8l-4.5 1.5L8 14l-1.5-4.5L2 8l4.5-1.5z'] },
      plug: { paths: ['M6 2v3.6', 'M10 2v3.6', 'M4.2 5.6h7.6v2.9a3.8 3.8 0 0 1-7.6 0z', 'M8 12.3V14'] },
      sliders: { circles: [[6, 5.1, 1.5], [10.2, 10.9, 1.5]], paths: ['M2.2 5.1h2.3', 'M7.5 5.1h6.3', 'M2.2 10.9h6.5', 'M11.7 10.9h2.1'] },
      layers: { paths: ['M8 2.2l5.6 2.9L8 8 2.4 5.1z', 'M2.4 8.1L8 11l5.6-2.9'] },
      db: { paths: ['M2.6 4.3c0-.9 2.4-1.6 5.4-1.6s5.4.7 5.4 1.6', 'M2.6 4.3v7.4c0 .9 2.4 1.6 5.4 1.6s5.4-.7 5.4-1.6V4.3', 'M2.6 8c0 .9 2.4 1.6 5.4 1.6s5.4-.7 5.4-1.6'] },
      grid: { rects: [[2.6, 2.6, 4.6, 4.6, 1], [8.8, 2.6, 4.6, 4.6, 1], [2.6, 8.8, 4.6, 4.6, 1], [8.8, 8.8, 4.6, 4.6, 1]] },
      hexagon: { paths: ['M8 2l5.2 3v6L8 14l-5.2-3V5z'] },
      dot: { circles: [[8, 8, 5.4]] },
    }

    /** 渲染一个语义图标。 */
    function GlyphIcon({ size, name }) {
      const spec = GLYPH[name] || GLYPH.dot
      const s = size || ICON
      const kids = []
      ;(spec.rects || []).forEach((r, i) =>
        kids.push(h('rect', { key: 'r' + i, x: r[0], y: r[1], width: r[2], height: r[3], rx: r[4] || 0 })),
      )
      ;(spec.circles || []).forEach((c, i) => kids.push(h('circle', { key: 'c' + i, cx: c[0], cy: c[1], r: c[2] })))
      ;(spec.paths || []).forEach((d, i) => kids.push(h('path', { key: 'p' + i, d })))
      return h(
        'svg',
        {
          width: s,
          height: s,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.25,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        kids,
      )
    }

    /**
     * 关键词 → 图标。按 `kind` 与标题（含中英）一起匹配，先匹配先得。
     * 顺序有意义：更具体的规则放前面（例如 gallery 先于 studio）。
     */
    const ICON_RULES = [
      [/image|photo|picture|gallery|canvas|图像|图片|图库|画廊|画布|绘画|出图/, 'image'],
      [/git|diff|commit|branch|版本|变更|分支|提交/, 'git'],
      [/terminal|shell|console|终端|命令行|控制台/, 'terminal'],
      [/task|todo|automation|schedule|任务|待办|计划|定时|自动化/, 'tasks'],
      [/memory|context|mnemon|viking|记忆|上下文|知识库/, 'db'],
      [/browser|web(?!hook)|url|网页|浏览|浏览器/, 'globe'],
      [/search|find|query|搜索|检索|查找/, 'search'],
      [/chart|usage|metric|token|stat|统计|用量|图表|分析/, 'chart'],
      [/settings|config|preference|theme|palette|设置|配置|偏好|主题|配色/, 'sliders'],
      [/skill|prompt|persona|技能|提示词|角色/, 'sparkle'],
      [/mcp|server|protocol|插件|扩展|协议|服务/, 'plug'],
      [/code|dev|develop|开发|源码|代码/, 'code'],
      [/chat|message|session|conversation|对话|会话|消息/, 'chat'],
      [/doc|note|readme|markdown|文档|笔记|说明/, 'doc'],
      [/file|asset|resource|folder|文件|资源|目录/, 'file'],
      [/db|data|sql|数据库|数据/, 'db'],
    ]

    /** 无关键词命中时的中性图标池：按 kind 哈希取，保证不同条目不会长成同一个。 */
    const NEUTRAL_ICONS = ['layers', 'grid', 'hexagon', 'dot']

    /** 给一个条目挑默认图标名（纯函数，便于测试）。 */
    function pickIconName(kind, title) {
      const hay = String(kind || '') + ' ' + String(title || '')
      const s = hay.toLowerCase()
      for (let i = 0; i < ICON_RULES.length; i++) {
        if (ICON_RULES[i][0].test(s)) return ICON_RULES[i][1]
      }
      const key = String(kind || title || '')
      let sum = 0
      for (let i = 0; i < key.length; i++) sum = (sum * 31 + key.charCodeAt(i)) % 100003
      return NEUTRAL_ICONS[sum % NEUTRAL_ICONS.length]
    }

    /** 条目的语义默认图标元素。 */
    function defaultIcon(kind, title, size) {
      return h(GlyphIcon, { size: size || ICON, name: pickIconName(kind, title) })
    }

    /** 外部条目图标：抛错时回落到调用方给的默认图标。 */
    function safeIcon(IconComp, size, fallback) {
      try {
        const el = h(IconComp, { size })
        return el || fallback || h(CubeIcon, { size })
      } catch (e) {
        return fallback || h(CubeIcon, { size })
      }
    }

    /* ================= 错误边界 ================= */

    /**
     * 组件渲染期抛错时回落为空，而不是让整条 slot 条目白屏
     * （同族 dsh-pet 的 PetBoundary 同思路）。
     */
    class Boundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { failed: false }
      }
      static getDerivedStateFromError() {
        return { failed: true }
      }
      componentDidCatch(error) {
        try {
          console.error(TAG, '渲染失败，轨道已隐藏：', error)
        } catch (e) {
          /* ignore */
        }
      }
      render() {
        if (this.state.failed) return null
        return this.props.children
      }
    }

    /* ================= 行内导航（0.7.28 起：挂会话标题的 utilities 工具条，不再浮在右缘） ================= */

    function Rail(props) {
      const ctx = (props && props.ctx) || null
      const [entries, setEntries] = useState([])
      const [hover, setHover] = useState(null)
      const [expanded, setExpanded] = useState(false)
      const [tip, setTip] = useState(null)
      const [activeIndex, setActiveIndex] = useState(0)
      const [focusIndex, setFocusIndex] = useState(null)
      const [flash, setFlash] = useState(null)
      const [menu, setMenu] = useState(null)
      const [menuHover, setMenuHover] = useState(-1)
      const [, setLangTick] = useState(0)
      const [mode, setMode] = useState(readQuicknavMode)
      const [portalHost, setPortalHost] = useState(null)

      const rootRef = useRef(null)
      const tipRef = useRef(null)
      const flashRef = useRef(null)
      const menuRef = useRef(null)
      const moreRef = useRef(null)
      const btnRefs = useRef([])
      const closeTimer = useRef(0)
      const flashTimer = useRef(0)
      /** 当前是否有键盘焦点留在工具条内（有则鼠标移出也不收起）。 */
      const kbdRef = useRef(null)
      /** 每实例唯一的 tooltip id（槽位是 list 槽，可能挂多个实例）。 */
      const tipIdRef = useRef(null)
      if (tipIdRef.current === null) {
        instanceSeq += 1
        tipIdRef.current = TIP_ID_PREFIX + instanceSeq
      }
      const tipId = tipIdRef.current

      const tabsReg = serviceOf(ctx, 'sidebarRightTabs')

      /* ---------- 条目与语言 ---------- */

      /**
       * 条目来自官方注册表；语言变化时重取（title() 是活值，重取即本地化）。
       * 注册表订阅 + locale/change 事件都在这里收口，避免多次重渲染。
       */
      useEffect(() => {
        const detectLang = () => {
          try {
            // 宿主有语言偏好就听宿主的：zrLangFromHost 认全部 8 门，认不出来才回落 en。
            const next = zrLangFromHost(ctx) || zrLang()
            if (next !== zrLang()) {
              zrSetLang(next)
              setLangTick((n) => n + 1)
            }
          } catch (e) {
            /* keep previous */
          }
        }
        const readEntries = () => {
          try {
            const list = (tabsReg && typeof tabsReg.guide === 'function' ? tabsReg.guide() : []) || []
            const next = list.filter((e) => e && e.kind)
            setEntries(next)
            setActiveIndex((cur) => Math.max(0, Math.min(cur, next.length - 1)))
          } catch (e) {
            try {
              console.error(TAG, 'guide() 读取失败：', e)
            } catch (e2) {
              /* ignore */
            }
            setEntries([])
          }
          // 条目集合变了 ⇒ 旧的悬停项/溢出菜单可能已不存在，气泡与菜单不能变成孤儿。
          setTip(null)
          setHover(null)
          setMenu(null)
          setMenuHover(-1)
        }
        detectLang()
        readEntries()
        const offs = []
        try {
          if (tabsReg && typeof tabsReg.subscribe === 'function') {
            offs.push(
              tabsReg.subscribe(() => {
                detectLang()
                readEntries()
              }),
            )
          }
        } catch (e) {
          /* ignore */
        }
        try {
          if (ctx && typeof ctx.on === 'function') {
            const off = ctx.on('locale/change', () => {
              detectLang()
              // 设置面板也要跟着换语言：它订阅的是 emitChange 那条广播，
              // 只刷快捷导航的话，面板开着时文案会停在旧语言直到重开。
              try { emitChange() } catch (e) { /* ignore */ }
              readEntries()
            })
            if (typeof off === 'function') offs.push(off)
          }
        } catch (e) {
          /* ignore */
        }
        return () => offs.forEach((d) => {
          try {
            d()
          } catch (e) {
            /* ignore */
          }
        })
      }, [ctx, tabsReg])

      /* ---------- 收起/展开与模式 ---------- */

      const cancelCollapse = useCallback(() => {
        if (closeTimer.current) {
          clearTimeout(closeTimer.current)
          closeTimer.current = 0
        }
      }, [])

      const scheduleCollapse = useCallback(() => {
        cancelCollapse()
        closeTimer.current = setTimeout(() => {
          closeTimer.current = 0
          // 「全部显示」模式不收起，只清悬停态
          if (readQuicknavMode() === 'all') {
            setHover(null)
            setTip(null)
            return
          }
          // 键盘焦点还在工具条里：鼠标移出不应把正在键盘操作的项目收掉
          if (kbdRef.current !== null) {
            setHover(null)
            setTip(null)
            return
          }
          setExpanded(false)
          setHover(null)
          setTip(null)
        }, CLOSE_DELAY)
      }, [cancelCollapse])

      /* 卸载时清掉定时器：组件消失后仍回调 setState 会警告并泄漏。 */
      useEffect(() => () => {
        try { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = 0 } } catch (e) { /* ignore */ }
        try { if (flashTimer.current) { clearTimeout(flashTimer.current); flashTimer.current = 0 } } catch (e) { /* ignore */ }
      }, [])

      useEffect(() => cancelCollapse, [cancelCollapse])

      /* 主题设置改了档位要立刻生效：同窗口靠自定义事件，跨窗口靠 storage */
      useEffect(() => {
        const onPref = () => {
          const next = readQuicknavMode()
          setMode(next)
          setExpanded(false)
          setTip(null)
          setMenu(null)
          setMenuHover(-1)
        }
        window.addEventListener(SKIN_PREF_EVENT, onPref)
        window.addEventListener('storage', onPref)
        return () => {
          window.removeEventListener(SKIN_PREF_EVENT, onPref)
          window.removeEventListener('storage', onPref)
        }
      }, [])

      /**
       * 0.7.28：优先驻进宿主标题行下面的视图标签行（`.tabs`，含 `[data-conversation-tabs]`），
       * 作为该 flex 行的最后一个真实子项、margin-left:auto 靠最右。
       * 为什么用 portal 而不是宿主插槽：宿主只在 header.utilities 提供了工具图标槽，
       * 标签行没有对外插槽；portal 把导航节点作为标签行的真子节点参与换行/布局，不是浮层。
       * 宿主没有渲染标签行（会话只有单个视图）时 portalHost 保持 null，导航仍按 utilities 行内兜底渲染。
       * 守卫：找不到 react-dom 的 createPortal 时同样不 portal；宿主结构变了自己不报错，只是退回兜底。
       */
      useLayoutEffect(() => {
        if (!createPortal) return undefined
        if (mode === 'off' || !entries.length) {
          setPortalHost((cur) => (cur ? null : cur))
          return undefined
        }
        let host = null
        let row = null
        let scheduled = 0
        const detach = () => {
          try {
            if (host && host.parentNode) host.parentNode.removeChild(host)
          } catch (e) {
            host = null
          }
          host = null
          row = null
        }
        const sync = () => {
          scheduled = 0
          let nextRow = null
          try {
            const tabs = document.querySelector('[data-conversation-tabs]')
            nextRow = tabs && tabs.parentElement ? tabs.parentElement : null
          } catch (e) {
            nextRow = null
          }
          if (!nextRow) {
            if (host) detach()
            setPortalHost((cur) => (cur ? null : cur))
            return
          }
          if (row === nextRow && host && host.isConnected) return
          detach()
          host = document.createElement('div')
          host.className = 'dsh-rqn-tabs-seat'
          // 与宿主 .tab 的盒子几何对齐：35px 高、上提 10px，让 28px 图标与标签文字中线齐平；
          // margin-right:-16px 对齐 headerCorner 的右缘（宿主的右栏开关有 margin-right:-16px，
          // 顶栏最后那个图标比标签行内容区多伸出 16px；不加就会看着差一截、`…` 没到最右）。
          host.style.cssText = 'display:flex;align-items:center;flex:none;margin-left:auto;margin-right:-16px;height:35px;margin-top:-10px;'
          nextRow.appendChild(host)
          row = nextRow
          setPortalHost(host)
        }
        const schedule = () => {
          if (scheduled) return
          try {
            scheduled = requestAnimationFrame(sync)
          } catch (e) {
            scheduled = 0
            sync()
          }
        }
        sync()
        let mo = null
        try {
          mo = new MutationObserver(schedule)
          mo.observe(document.body, { childList: true, subtree: true })
        } catch (e) {
          mo = null
        }
        return () => {
          try { if (mo) mo.disconnect() } catch (e) { mo = null }
          try { if (scheduled) cancelAnimationFrame(scheduled) } catch (e) { scheduled = 0 }
          detach()
          setPortalHost((cur) => (cur ? null : cur))
        }
      }, [mode, entries.length])

      const showFlash = useCallback((msg) => {
        setFlash(msg)
        if (flashTimer.current) clearTimeout(flashTimer.current)
        flashTimer.current = setTimeout(() => {
          flashTimer.current = 0
          setFlash(null)
        }, 2600)
      }, [])

      const goTab = useCallback(
        (kind) => {
          // 点击时重新解析服务：不在渲染期捕获引用。
          const svc = serviceOf(ctx, 'sidebarRight')
          if (!svc || typeof svc.openTab !== 'function') {
            try {
              console.warn(TAG, '当前宿主没有 sidebarRight.openTab，无法直达。')
            } catch (e) {
              /* ignore */
            }
            showFlash(t('rail.noService'))
            return
          }
          try {
            svc.openTab(kind)
          } catch (e) {
            try {
              console.error(TAG, 'openTab("' + kind + '") 失败：', e)
            } catch (e2) {
              /* ignore */
            }
            showFlash(t('rail.openFailed'))
          }
        },
        [ctx, showFlash],
      )

      /* ---------- 短暂气泡（标题提示 / 错误胶囊 / 溢出菜单）的定位与关闭 ---------- */

      useLayoutEffect(() => {
        const el = tipRef.current
        if (!tip || !el) return
        const btn = btnRefs.current[tip.index]
        if (!btn) return
        try {
          const r = btn.getBoundingClientRect()
          const vw = window.innerWidth || 1200
          el.style.top = Math.round(r.bottom + 6) + 'px'
          const w = el.offsetWidth || 0
          const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), Math.max(8, vw - 8 - w))
          el.style.left = Math.round(left) + 'px'
        } catch (e) {
          /* ignore */
        }
      }, [tip, expanded, entries, mode])

      useLayoutEffect(() => {
        const el = flashRef.current
        const root = rootRef.current
        if (!flash || !el || !root) return
        try {
          const r = root.getBoundingClientRect()
          const vw = window.innerWidth || 1200
          el.style.top = Math.round(r.bottom + 8) + 'px'
          el.style.right = Math.max(8, Math.round(vw - r.right)) + 'px'
        } catch (e) {
          /* ignore */
        }
      }, [flash, entries, mode])

      useEffect(() => {
        if (!menu) return undefined
        const onDown = (e) => {
          try {
            if (menuRef.current && menuRef.current.contains(e.target)) return
            if (moreRef.current && moreRef.current.contains(e.target)) return
          } catch (err) {
            /* fall through to close */
          }
          setMenu(null)
        }
        const onResize = () => setMenu(null)
        const onKey = (e) => {
          if (e.key === 'Escape') setMenu(null)
        }
        document.addEventListener('mousedown', onDown, true)
        window.addEventListener('resize', onResize)
        window.addEventListener('keydown', onKey, true)
        let raf = 0
        try {
          raf = requestAnimationFrame(() => {
            const el = menuRef.current
            if (!el) return
            const first = el.querySelector('button')
            if (first && typeof first.focus === 'function') first.focus()
          })
        } catch (e) {
          raf = 0
        }
        return () => {
          document.removeEventListener('mousedown', onDown, true)
          window.removeEventListener('resize', onResize)
          window.removeEventListener('keydown', onKey, true)
          try { if (raf) cancelAnimationFrame(raf) } catch (e) { /* ignore */ }
        }
      }, [menu])

      /* ---------- 渲染 ---------- */

      const reduced = prefersReduced()
      const rows = []
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i]
        let title = ''
        try {
          title = typeof entry.title === 'function' ? String(entry.title()) : String(entry.title || entry.kind)
        } catch (e) {
          title = entry.kind
        }
        rows.push({ entry: entry, title: title, provider: entry.providerId || '' })
      }

      const slice = zrQuicknavSlice(mode, expanded, entries.length)

      /* 视觉顺序（左→右）：展开项从高索引向低索引排在左侧，常驻前 3 项在右。
         这样条目增加或展开更多项时，常驻 3 项与紧邻的 index 3 都原地不动，
         新图标只往更左的空白处生长，不会让鼠标追着图标跑。 */
      const order = []
      if (mode === 'all') {
        for (let i = 0; i < slice.visible; i++) order.push(i)
      } else {
        const pinned = Math.min(COLLAPSED_COUNT, slice.visible)
        for (let i = slice.visible - 1; i >= pinned; i--) order.push(i)
        for (let i = 0; i < pinned; i++) order.push(i)
      }
      const tabStop = order.indexOf(activeIndex) >= 0 ? activeIndex : (order.length ? order[0] : 0)

      const iconFor = (row, size) => (
        row.entry.icon && typeof row.entry.icon === 'function'
          ? safeIcon(row.entry.icon, size, defaultIcon(row.entry.kind, row.title, size))
          : defaultIcon(row.entry.kind, row.title, size)
      )

      const buttonStyle = (active, focused) => ({
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flex: 'none',
        width: ITEM,
        height: ITEM,
        padding: 0,
        margin: 0,
        border: 'none',
        borderRadius: 8,
        cursor: 'pointer',
        background: active
          ? 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.16))'
          : 'transparent',
        color: active
          ? 'var(--dsw-alias-label-primary, #f5f6f7)'
          : 'var(--dsw-alias-label-secondary, #8a8f98)',
        transition: reduced ? 'none' : 'background .12s ease, color .12s ease',
        // 焦点轮廓：类样式在宿主上不生效（宿主无 styles 服务），故内联
        outline: focused ? '2px solid var(--dsw-alias-brand-primary, #4c78ff)' : 'none',
        outlineOffset: focused ? '1px' : '0',
      })

      const onRootKeyDown = (e) => {
        if (e.key === 'Escape') {
          setMenu(null)
          setTip(null)
          if (mode !== 'all') setExpanded(false)
          return
        }
        try {
          if (e.target && e.target.closest && e.target.closest('[role="menu"]')) return
        } catch (err) {
          /* ignore */
        }
        if (!order.length) return
        let pos = order.indexOf(activeIndex)
        if (pos < 0) pos = 0
        let next = -1
        if (e.key === 'ArrowRight') next = order[(pos + 1) % order.length]
        else if (e.key === 'ArrowLeft') next = order[(pos - 1 + order.length) % order.length]
        else if (e.key === 'Home') next = order[0]
        else if (e.key === 'End') next = order[order.length - 1]
        else return
        e.preventDefault()
        setActiveIndex(next)
        try {
          const el = btnRefs.current[next]
          if (el && typeof el.focus === 'function') el.focus()
        } catch (err) {
          /* ignore */
        }
      }

      // 关闭态 / 无可直达标签：不渲染（放在所有 hooks 之后，调用顺序稳定）
      if (mode === 'off' || !rows.length) return null

      const kids = []
      let lastProvider = null
      for (let k = 0; k < order.length; k++) {
        const i = order[k]
        const row = rows[i]
        if (!row) continue
        const entry = row.entry
        const title = row.title
        if (lastProvider !== null && row.provider !== lastProvider) {
          kids.push(
            h('span', {
              key: 'sep-' + i,
              role: 'separator',
              'aria-hidden': 'true',
              style: {
                width: 1,
                height: 14,
                margin: '0 2px',
                flex: 'none',
                alignSelf: 'center',
                background: 'var(--dsw-alias-border-l2, rgba(127,127,127,.28))',
              },
            }),
          )
        }
        lastProvider = row.provider
        const active = hover === i
        const focused = focusIndex === i
        const described = tip && tip.index === i ? tipId : undefined

        kids.push(
          h(
            'button',
            {
              key: (row.provider || '') + '/' + (entry.id || i),
              ref: (el) => {
                btnRefs.current[i] = el
              },
              type: 'button',
              className: 'dsh-rqn-item' + (active ? ' is-hover' : ''),
              'aria-label': title,
              'aria-describedby': described,
              // roving tabindex：toolbar 只占一个 Tab 停靠点
              tabIndex: i === tabStop ? 0 : -1,
              onClick: (e) => {
                e.preventDefault()
                e.stopPropagation()
                setMenu(null)
                setTip(null)
                goTab(entry.kind)
              },
              onMouseEnter: () => {
                setHover(i)
                setTip({ index: i, title: title })
              },
              onMouseLeave: () => {
                setHover((cur) => (cur === i ? null : cur))
                setTip((cur) => (cur && cur.index === i ? null : cur))
              },
              onFocus: (e) => {
                // 只有键盘焦点才画焦点轮廓：鼠标点击不该留下键盘焦点环
                let keyboard = true
                try {
                  keyboard = !e.currentTarget.matches || e.currentTarget.matches(':focus-visible')
                } catch (err) {
                  keyboard = true
                }
                kbdRef.current = keyboard ? i : null
                setFocusIndex(keyboard ? i : null)
                setActiveIndex(i)
                cancelCollapse()
                if (mode !== 'all') setExpanded(true)
              },
              onBlur: () => {
                setFocusIndex((cur) => (cur === i ? null : cur))
                setTip((cur) => (cur && cur.index === i ? null : cur))
              },
              style: buttonStyle(active, focused),
            },
            h(
              'span',
              { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: ICON, height: ICON } },
              // 条目自带图标就用自带的（可能是彩色位图/SVG，不改造）；
              // 没带图标则按 kind/title 语义给一个，避免所有条目都长成同一个立方体。
              iconFor(row, ICON),
            ),
          ),
        )
      }

      // 溢出按钮：放在常驻 3 项右侧，展开时位置不动
      const moreBtn = slice.overflow > 0
        ? h(
            'button',
            {
              key: 'more',
              ref: moreRef,
              type: 'button',
              className: 'dsh-rqn-more' + (menu ? ' is-open' : ''),
              'aria-label': t('rail.more'),
              'aria-haspopup': 'menu',
              'aria-expanded': menu ? 'true' : 'false',
              tabIndex: 0,
              onClick: (e) => {
                e.preventDefault()
                e.stopPropagation()
                if (menu) {
                  setMenu(null)
                  return
                }
                let top = 64
                let right = 16
                try {
                  const r = moreRef.current.getBoundingClientRect()
                  top = Math.round(r.bottom + 6)
                  right = Math.max(8, Math.round((window.innerWidth || 1200) - r.right))
                } catch (err) {
                  /* keep fallback */
                }
                setTip(null)
                setMenuHover(-1)
                setMenu({ top: top, right: right })
              },
              onMouseEnter: () => {
                setHover('more')
                cancelCollapse()
              },
              onMouseLeave: () => {
                setHover((cur) => (cur === 'more' ? null : cur))
              },
              onFocus: (e) => {
                let keyboard = true
                try {
                  keyboard = !e.currentTarget.matches || e.currentTarget.matches(':focus-visible')
                } catch (err) {
                  keyboard = true
                }
                kbdRef.current = keyboard ? 'more' : null
                setFocusIndex(keyboard ? 'more' : null)
                cancelCollapse()
                if (mode !== 'all') setExpanded(true)
              },
              onBlur: () => {
                setFocusIndex((cur) => (cur === 'more' ? null : cur))
              },
              style: buttonStyle(hover === 'more' || !!menu, focusIndex === 'more'),
            },
            h(
              'svg',
              {
                width: ICON,
                height: ICON,
                viewBox: '0 0 16 16',
                fill: 'currentColor',
                'aria-hidden': 'true',
              },
              h('circle', { cx: 3.2, cy: 8, r: 1.25 }),
              h('circle', { cx: 8, cy: 8, r: 1.25 }),
              h('circle', { cx: 12.8, cy: 8, r: 1.25 }),
            ),
          )
        : null

      const tipEl = tip
        ? h(
            'div',
            {
              id: tipId,
              ref: tipRef,
              role: 'tooltip',
              style: {
                position: 'fixed',
                zIndex: 1001,
                top: 0,
                left: 0,
                padding: '4px 8px',
                borderRadius: 8,
                whiteSpace: 'nowrap',
                fontSize: 12,
                lineHeight: 1.3,
                pointerEvents: 'none',
                background: 'var(--dsw-alias-tooltip-bg, var(--dsw-alias-bg-layer-2, #1c1c1f))',
                color: 'var(--dsw-alias-tooltip-label, var(--dsw-alias-label-primary, #f5f6f7))',
                border: 'none',
                boxShadow: '0 2px 8px rgba(0,0,0,.18)',
              },
            },
            tip.title,
          )
        : null

      const flashEl = flash
        ? h(
            'div',
            {
              ref: flashRef,
              role: 'status',
              style: {
                position: 'fixed',
                zIndex: 1002,
                top: 64,
                right: 16,
                padding: '5px 9px',
                borderRadius: 8,
                fontSize: 12,
                lineHeight: 1.35,
                maxWidth: 280,
                color: 'var(--dsw-alias-state-error-primary, #ef4444)',
                background: 'var(--dsw-alias-bg-layer-2, #1c1c1f)',
                border: '1px solid var(--dsw-alias-state-error-primary, rgba(239,68,68,.4))',
                boxShadow: '0 2px 8px rgba(0,0,0,.18)',
              },
            },
            flash,
          )
        : null

      const menuEl = menu && slice.overflow > 0
        ? h(
            'div',
            {
              ref: menuRef,
              role: 'menu',
              className: 'dsh-rqn-menu',
              'aria-label': t('rail.more'),
              onMouseEnter: cancelCollapse,
              onMouseLeave: () => setMenuHover(-1),
              style: {
                position: 'fixed',
                zIndex: 1003,
                top: menu.top,
                right: menu.right,
                boxSizing: 'border-box',
                minWidth: 180,
                maxWidth: 260,
                maxHeight: 'min(320px, calc(100vh - 80px))',
                overflowY: 'auto',
                overscrollBehavior: 'contain',
                padding: 4,
                borderRadius: 10,
                background: 'var(--dsw-alias-bg-layer-2, #1c1c1f)',
                border: '1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.22))',
                boxShadow: 'var(--dsw-shadow-lv3, 0 8px 24px rgba(0,0,0,.24))',
                fontFamily: 'inherit',
              },
            },
            entries.slice(slice.overflowStart).map((entry, j) => {
              const idx = slice.overflowStart + j
              const row = rows[idx]
              if (!row) return null
              const hovered = menuHover === idx
              return h(
                'button',
                {
                  key: 'menu-' + (row.provider || '') + '/' + (entry.id || idx),
                  type: 'button',
                  role: 'menuitem',
                  className: 'dsh-rqn-menu-item',
                  onClick: (e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setMenu(null)
                    setTip(null)
                    goTab(entry.kind)
                  },
                  onMouseEnter: () => setMenuHover(idx),
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    width: '100%',
                    height: 30,
                    padding: '0 8px',
                    margin: 0,
                    border: 'none',
                    borderRadius: 6,
                    cursor: 'pointer',
                    background: hovered
                      ? 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.16))'
                      : 'transparent',
                    color: 'var(--dsw-alias-label-primary, #f5f6f7)',
                    fontFamily: 'inherit',
                    fontSize: 13,
                    lineHeight: '30px',
                    textAlign: 'left',
                  },
                },
                h(
                  'span',
                  { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: ICON, height: ICON, flex: 'none' } },
                  iconFor(row, ICON),
                ),
                h(
                  'span',
                  { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                  row.title,
                ),
              )
            }),
          )
        : null

      const tree = h(
        'div',
        {
          ref: rootRef,
          className: 'dsh-rqn-rail',
          role: 'toolbar',
          'aria-orientation': 'horizontal',
          'aria-label': t('rail.ariaLabel'),
          'aria-expanded': mode === 'all' ? undefined : (expanded ? 'true' : 'false'),
          onMouseEnter: () => {
            cancelCollapse()
            if (mode !== 'all') setExpanded(true)
          },
          onMouseLeave: () => {
            scheduleCollapse()
          },
          onFocus: () => {
            cancelCollapse()
          },
          onBlur: (e) => {
            const next = e && e.relatedTarget
            try {
              if (next && rootRef.current && rootRef.current.contains(next)) return
            } catch (err) {
              /* fall through */
            }
            kbdRef.current = null
            setFocusIndex(null)
            setTip(null)
            scheduleCollapse()
          },
          onKeyDown: onRootKeyDown,
          style: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: GAP,
            flex: 'none',
            height: ITEM,
            fontFamily: 'inherit',
          },
        },
        kids,
        moreBtn,
        tipEl,
        flashEl,
        menuEl,
      )

      // portal 到标签行末端的 seat；拿不到 seat/portal 时退回把 tree 直接渲染在 utilities 槽里。
      if (portalHost && createPortal) {
        return createPortal(tree, portalHost)
      }
      return tree
    }

    /* ================= 插件入口 ================= */

    return {
      // 服务进 inject：缺失时插件静默不激活，而不是运行时才发现（审计 P1-1）
      inject: ['slots', 'sidebarRightTabs', 'sidebarRight'],
      apply(ctx) {
        try {
          // 收进调试闸门：每次加载都打一行，生产环境属于噪声。
          if (zrDebug()) console.info(TAG, 'v' + QUICKNAV_VERSION + ' loaded · inline toolbar mode')
        } catch (e) {
          /* ignore */
        }

        /* locale 命名空间：宿主 locale 服务可用时注册，让槽位标签可被宿主本地化。
           注册失败则不声明 locale 字段（声明了却没注册会被宿主判为装配失败）。 */
        let localeReady = false
        try {
          // 8 门全注册（zrRegisterLocale 从 I18N 取值，缺哪门回落 en）：
          // 这里原来只注册 en/zh 两门，宿主语言是 ja/fr/de/… 时读到的仍是英文。
          // 返回 null 表示没注册成（宿主没有 locale 服务）；否则注册成功，
          // 但宿主不一定回 disposer，所以只在它是函数时才登记清理。
          const off = zrRegisterLocale(ctx, NS, ['rail.ariaLabel', 'rail.anchorLabel', 'rail.more'])
          localeReady = off !== null
          if (typeof off === 'function') {
            ctx.effect(() => () => {
              try {
                off()
              } catch (e) {
                /* ignore */
              }
            }, 'dsh-rqn: locale disposer')
          }
        } catch (e) {
          localeReady = false
        }

        const mountSlot = (slot, spec, Component, extraProps) => {
          try {
            ctx.slots.inject(slot, () =>
              ctx.slots.register(spec, (props) =>
                h(Boundary, null, h(Component, Object.assign({}, props, extraProps || {}))),
              ),
            )
          } catch (e) {
            try {
              console.warn(TAG, '这个宿主没有 "' + slot + '" 插槽，快捷导航无法挂载。')
            } catch (e2) {
              /* ignore */
            }
          }
        }

        // 图标组本体：会话标题右侧工具条（conversation.session.header.utilities）的行内一项。
        // order:-20 排在宿主已有 utilities（session-panel -10 / liveshare -7 / schedule -5 / …菜单 0）最左；
        // 它随 flex 行布局、向左生长，不再 fixed 浮在右缘，因此不会与 shell.overlay 的恢复卡争位置。
        const spec = { name: 'conversation.session.header.utilities', id: 'dsh-rqn-rail', order: -20, label: t('rail.ariaLabel') }
        if (localeReady) spec.locale = NS
        mountSlot('conversation.session.header.utilities', spec, Rail, { ctx })
      },
    }
    }

        let disposeLayer = function () {};
        const apply = function () {
          const pref = readPref();
          const prev = disposeLayer;
          // 纯配色模式的覆盖**不在这里做**：单一真源是 10-themes.js 的 zrEffectivePref()，
          // 由 applyTokens 入口统一调用 —— 原来只在这条路径上覆盖，其余四条调用点
          // （宿主模式变化 / 编辑器预览 / 导入 JSON / 对话生成主题）完全没生效。
          // 覆盖的是「算出来的」偏好，不改存档：关掉纯配色后，用户原来的底图、玻璃与
          // 品牌位设置要能立刻回来，而不是被我们抹成 none/0/false。
          disposeLayer = applyTokens(theme, pref);
          try { prev(); } catch (e) { /* ignore */ }
        };
        ctx.effect(function () {
          apply();
          // 偏好镜像：首帧已经用本地画过了，这里异步问一次宿主端 —— 镜像更新就覆盖本地并重算。
          // 不阻塞首帧，也不改用户刚改的（mtime 比较在 zrPullPrefMirror 里）。
          try { zrPullPrefMirror(); } catch (e) { /* ignore */ }
          // 底图在 IndexedDB 里，异步读完再触发一次重算。
          // 首屏先按"无底图"渲染，避免为了等图片把界面白屏卡住。
          try { preloadBgImages(); } catch (e) { /* ignore */ }
          // 设置页 / 插件页入口（2026-11-30 修订 5）：归**主题自身**，不归导航模块。
          // 导航模块是「可缺失」的（服务不到位就整个不激活），入口跟着它消失不合理。
          try {
            zrRegisterSettingsEntries(ctx);
          } catch (e) {
            try { console.warn('[zhuoer-theme] 设置入口注册失败', (e && e.message) || e); } catch (e2) { /* ignore */ }
          }
          // 右侧栏快捷导航：只在这里挂一次（effect 只跑一次，apply 会被主题切换重复调用）
          try {
            const qn = makeQuicknavModule(React, ReactDOMLib);
            const need = ['slots', 'sidebarRightTabs', 'sidebarRight'];
            const boot = function () { try { qn.apply(ctx); } catch (e) { try { console.warn('[zhuoer-theme] 快捷导航未激活:', e && e.message); } catch (e2) {} } };
            if (typeof ctx.inject === 'function') ctx.inject(need, boot); else boot();
          } catch (e) { /* ignore */ }
          const disposeResizeHint = setupResizeHint();
          // 主题速选（Cmd/Ctrl+K）：挂 shell.overlay + 全局 keydown（见 19-quick-pick-mount.js）。
          // 与右侧栏导航一样只在 effect 里挂一次。
          let disposeQuickPick = function () {};
          try {
            disposeQuickPick = zrMountQuickPick(ctx, React) || function () {};
          } catch (e) { /* 速选不可用不影响主题 */ }
          // 状态联动 S1（2026-12-03）：会话运行态 → 底纹呼吸。
          // 只挂一次（effect 只跑一次）；卸载时必须把 <html> 上改过的属性还原。
          let disposeLiveState = function () {};
          try {
            disposeLiveState = zrMountLiveState(ctx, React) || function () {};
            // 面板里的开关改了 → 偏好广播会走到 listeners；这里跟着重放一次状态。
            // 不放进 applyTokens：那是全量重算，开关只管一层属性。
            listeners.add(zrLiveRefresh);
          } catch (e) { /* 状态联动不可用不影响主题 */ }
          const onMedia = function () { apply(); };
          let mq = null;
          try { mq = window.matchMedia('(prefers-color-scheme: dark)'); if (mq && mq.addEventListener) mq.addEventListener('change', onMedia); } catch (e) { /* ignore */ }
          listeners.add(apply);

          // 按时段自动换主题（2026-11-29）：不常驻精确计时——时段粒度是小时，60s 一次的轻检查就够。
          // 只在**跨边界**时动手：同一时段内用户手选的主题保持不变，否则每分钟都会被拽回时段主题。
          // autoSlotSeen 用内存变量不落盘：刷新后重新对齐当前时段，这正是「打开就是该时段的样子」。
          let autoSlotSeen = -1;
          const autoThemeTick = function () {
            try {
              const p = readPref();
              if (!p || p.autoTheme !== true) { autoSlotSeen = -1; return; }
              // 本次会话被「临时固定」：边界照旧滑过，但不动手。
              // 把 autoSlotSeen 跟着推进，取消固定后才不会立刻被补切一次。
              if (zrAutoIsPinned()) { autoSlotSeen = zrAutoSlotAt(new Date().getHours()); return; }
              const hour = new Date().getHours();
              const slot = zrAutoSlotAt(hour);
              if (slot === autoSlotSeen) return;
              autoSlotSeen = slot;
              const want = zrAutoThemeFor(p, hour);
              if (!want || want === p.theme) return;
              writePref({ theme: want });
              // 走同一条广播：面板状态、快捷导航、token 重算都挂在它上面，不另开一条更新路径。
              emitChange();
            } catch (e) { /* ignore */ }
          };
          // 开关一拨就要立刻对齐当前时段——原来 tick 只挂在 60s 定时器与 visibilitychange 上，
          // 勾上开关后最长要等 60 秒界面才动，读起来像「开关坏了」（真机实测 25 秒才切）。
          // tick 自带重入保护：autoSlotSeen 在 writePref 之前就推进了，emitChange 回来会早退。
          listeners.add(autoThemeTick);
          autoThemeTick();
          const autoThemeTimer = setInterval(autoThemeTick, 60 * 1000);
          let autoThemeVisible = null;
          try {
            autoThemeVisible = function () { if (!document.hidden) autoThemeTick(); };
            document.addEventListener('visibilitychange', autoThemeVisible);
          } catch (e) { autoThemeVisible = null; }

          return function () {
            listeners.delete(apply);
            try { clearInterval(autoThemeTimer); } catch (e) { /* ignore */ }
            try { if (autoThemeVisible) document.removeEventListener('visibilitychange', autoThemeVisible); } catch (e) { /* ignore */ }
            try { if (mq && mq.removeEventListener) mq.removeEventListener('change', onMedia); } catch (e) { /* ignore */ }
            try { disposeLayer(); } catch (e) { /* ignore */ }
            try { disposeResizeHint(); } catch (e) { /* ignore */ }
            try { disposeQuickPick(); } catch (e) { /* ignore */ }
            try { disposeLiveState(); } catch (e) { /* ignore */ }
            try { listeners.delete(zrLiveRefresh); } catch (e) { /* ignore */ }
            // 字号接管也要还原：非 100% 档卸载/热更新后，body 行内的缩放字号不能留着
            // （宿主只在下次 theme/change 时才可能覆盖，那只是碰巧）。
            try {
              if (zrFontTakenOver) {
                try {
                  if (zrHostFontsKnown(themeRef)) zrRestoreFontSizes(zrHostFontSizes(themeRef));
                  else zrClearFontSizes();
                } finally { zrFontTakenOver = false; }
                try { document.documentElement.setAttribute('data-zr-font-taken', '0'); } catch (e) { /* ignore */ }
              }
            } catch (e) { /* ignore */ }
            try { const lv = document.getElementById(STYLE_ID + '-live'); if (lv) lv.remove(); } catch (e) { /* ignore */ }
            try { const el = document.getElementById(STYLE_ID); if (el) el.remove(); } catch (e) { /* ignore */ }
            try { const pk = document.getElementById(STYLE_ID + '-pick'); if (pk) pk.remove(); } catch (e) { /* ignore */ }
            // 插件卸载/HMR：观察器与去抖/合并定时器都要断开，否则会继续挂在 document.body 上。
            try { clearTimeout(zrSkinT); zrSkinT = 0; } catch (e) { /* ignore */ }
            try { clearTimeout(lateProbeTimer); lateProbeTimer = 0; } catch (e) { /* ignore */ }
            try { if (zrSkinObs) { zrSkinObs.disconnect(); zrSkinObs = null; } } catch (e) { /* ignore */ }
            try { clearTimeout(hostReapplyTimer); hostReapplyTimer = 0; } catch (e) { /* ignore */ }
            // 偏好镜像的去抖定时器（10-themes 的 zrMirrorTimer）：它一直没人清 —— 卸载后尾一次镜像
            // 写入仍会触发（审计 2026-11-30 · P2-5；plugin_doctor K3 五条里唯一真的一条）。
            try { if (zrMirrorTimer) { clearTimeout(zrMirrorTimer); zrMirrorTimer = 0; } } catch (e) { /* ignore */ }
            // 首拉兜底定时器（10-themes 的 zrPullSettleTimer）：同样会在一发之后触发镜像写入。
            try { if (zrPullSettleTimer) { clearTimeout(zrPullSettleTimer); zrPullSettleTimer = 0; } } catch (e) { /* ignore */ }
            // 探针的定时器与观察者（doctor K3 指的那两处）：不回收的话热更新会越积越多。
            try { zrProbeCleanup(); } catch (e) { /* ignore */ }
          };
        }, 'dsh-zhuoer-theme: token layer');

        // 设置页 / 插件页入口**不在这里注册**（2026-11-30 修订 5）：
        // 它们归主题自身（src/26-settings-entries.js 的 zrRegisterSettingsEntries），
        // 不再寄生在本模块上——本模块是「可缺失」的（服务不到位就整个不激活），
        // 主题的设置入口不该跟着导航一起消失。
      }
  },
});
