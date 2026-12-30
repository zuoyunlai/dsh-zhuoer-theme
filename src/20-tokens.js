    // 主题底图：走宿主官方 package-assets 通道（2026-11-30 修订 4）。
    // 路径形如 plugins/dsh-zhuoer-theme/assets/bg/bg-miami-<revision>.webp，
    // <revision> 是内容指纹（SHA-1 前 12 位），一个 URL 永远对应一份内容。
    // 真源：lib/assets-manifest.json -> src/09-assets.js（生成物）。
    // 注意：宿主的插件资源路由只服务启动时已存在的文件，新增图片必须重启 DSH 才可访问。
    // dash（琥珀）自 P2 起用矢量底纹：同名前缀保留 .webp 旧文件便于回滚，映射指到 .svg。
    function zrPkgAssetUrl(key) {
      const emitted = ZR_ASSET_MANIFEST[key];
      return emitted ? ZR_PKG_ASSET_BASE + emitted : '';
    }
    const BG_SOFT = {"absolutely":zrPkgAssetUrl('bg/bg-soft-absolutely.webp'),"knot":zrPkgAssetUrl('bg/bg-soft-knot.webp'),"beacon":zrPkgAssetUrl('bg/bg-soft-beacon.webp'),"zhuoer":zrPkgAssetUrl('bg/bg-soft-zhuoer.webp'),"crt":zrPkgAssetUrl('bg/bg-soft-crt.webp'),"dash":zrPkgAssetUrl('bg/bg-soft-dash.svg'),"manuscript":zrPkgAssetUrl('bg/bg-soft-manuscript.webp'),"miami":zrPkgAssetUrl('bg/bg-soft-miami.webp'),"phosphor":zrPkgAssetUrl('bg/bg-soft-phosphor.webp'),"rose":zrPkgAssetUrl('bg/bg-soft-rose.webp'),"tide":zrPkgAssetUrl('bg/bg-soft-tide.webp'),"vintage-paper":zrPkgAssetUrl('bg/bg-soft-vintage-paper.webp')};;
    const BG = {"zhuoer":zrPkgAssetUrl('bg/bg-zhuoer.webp'),"knot":zrPkgAssetUrl('bg/bg-knot.webp'),"dash":zrPkgAssetUrl('bg/bg-dash.svg'),"absolutely":zrPkgAssetUrl('bg/bg-absolutely.webp'),"tide":zrPkgAssetUrl('bg/bg-tide.webp'),"beacon":zrPkgAssetUrl('bg/bg-beacon.webp'),"phosphor":zrPkgAssetUrl('bg/bg-phosphor.webp'),"crt":zrPkgAssetUrl('bg/bg-crt.webp'),"manuscript":zrPkgAssetUrl('bg/bg-manuscript.webp'),"rose":zrPkgAssetUrl('bg/bg-rose.webp'),"miami":zrPkgAssetUrl('bg/bg-miami.webp'),"vintage-paper":zrPkgAssetUrl('bg/bg-vintage-paper.webp')};;

    function ensureStyleById(id) {
      let el = document.getElementById(id);
      if (!el) {
        el = document.createElement('style');
        el.id = id;
      }
      (document.head || document.documentElement).appendChild(el);
      return el;
    }

    function ensureStyle() {
      let el = document.getElementById(STYLE_ID);
      if (!el) {
        el = document.createElement('style');
        el.id = STYLE_ID;
      }
      // 每次都移到 head 末尾：与 dsh-theme-palette 这类同样用 *{...!important}
      // 覆盖 CSS 变量的插件共存时，同优先级下是"后写者赢"。
      // 两个插件都装时主题会互相压，把我们的规则始终放在最后能保证自己的配色生效。
      (document.head || document.documentElement).appendChild(el);
      return el;
    }

    // 面板要按「当前实际明暗」取色（主题卡预览、强调色色板），但设置面板拿不到
    // ctx.theme。applyTokens 每次都算出了 scheme，这里共享出来给面板读。
    let liveScheme = 'dark';
// 当前 body{zoom} 的缩放比（1 = 未缩放）。拖拽高亮条挂在 body 下，会被这个 zoom 再缩一次，
// 所以定位时必须把 getBoundingClientRect 的视觉像素除以它。
// 不要用 getComputedStyle(body).zoom 现取：Chromium 对这条非标准属性返回值不可靠（常是 "normal"/"1"），
// 取不到就等于没补偿——这正是「大字号下亮条偏右一百多像素」的直接原因。
let ZR_SCALE = 1;
// 上一次界面文字缩放的结果（面板用它给用户可见的失败反馈）
let HOST_TEXT_STATS = null;
// debug 晚探针的定时器句柄：模块作用域，卸载时由 quicknav 的 disposer 统一清（doctor K3）。
let lateProbeTimer = 0;
// 上一层的 token disposer / 底图观察器 / 去抖定时器：改为分片间共享的模块作用域变量。
// 原来是 window.__zrSkin* —— 同页别的脚本能读到也能改（清了就没了），且是全局污染。
let zrSkinDispose = null;
let zrSkinObs = null;
let zrSkinT = 0;
// 最近一次已探过的底图 URL：诊断打开时也只在换图后探一次，不在每次 apply 重发。
let zrBgProbedUrl = '';
// A2：插件自己那张 extra 样式表 + 它的缓存键。原来挂在 window.__zrExtraSheet /
// window.__zrExtraText 上，热更新时新旧闭包会互相踩（旧闭包写一次文本键，新闭包就跳过
// replaceSync，样式停在上一份且无任何提示）。改为模块作用域 + sheet 对象上的标记：
// 同一文档里新闭包靠标记认出旧表并接管，不会重复注入第二张。
let zrExtraSheet = null;
let zrExtraCached = '';
const ZR_SHEET_MARK = 'zhuoer-extra-v1';
function findZrExtraSheet() {
  try {
    const list = document.adoptedStyleSheets || [];
    for (let i = 0; i < list.length; i++) {
      if (list[i] && list[i].__zrMark === ZR_SHEET_MARK) return list[i];
    }
  } catch (e) { /* ignore */ }
  return null;
}

    // 预览路径（编辑器 / 取色器 / 滑块）此前传 null，导致 overrideTokens 拿不到服务、抛错被吞，
    // 编辑期间只剩 CSS 兜底层。这里留一个模块级引用，任何调用点都能拿到宿主主题服务。
    let themeRef = null;

    // ---- 首屏底色回传（让服务端能在首绘前把画布刷成主题色）----
    // 背景：宿主自己的 boot 主题会在首屏注入 body{background-color:#fff}，而我们的 token
    // 要等 bundle 求值后才生效 —— 中间那段就是用户看到的「白色界面」。
    // 服务端在首绘前拿不到浏览器里的偏好（偏好存在 localStorage），只能靠我们回传。
    let zrBootColorsKey = '';
    function zrReportBootColors(pref) {
      try {
        // 键与 theme 字段都用**真实主题 id**（pref.theme），不能用 effectiveThemeId：
        // 后者是自定义主题的 base，两个不同的自定义主题 base 相同（实测 9 个都 clone 自 zhuoer），
        // 用 base 做键会导致「换主题不重新回传」，首屏底色停在旧主题上。
        const themeId = String(pref.theme || 'zhuoer');
        // 只在「主题 / 明暗模式 / 强调色」变化时回传一次：apply 在拖动滑块时会被 rAF 合并
        // 高频触发，每次都算两套 token 再 POST 是纯浪费。
        const key = themeId + '|' + (pref.mode || 'auto') + '|' + (pref.accent || '');
        if (key === zrBootColorsKey) return;
        const light = tokensForPref(pref, 'light')['--dsw-alias-bg-base'];
        const dark = tokensForPref(pref, 'dark')['--dsw-alias-bg-base'];
        const hexOk = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
        if (!hexOk(light) || !hexOk(dark)) return;
        zrBootColorsKey = key;
        fetch('/dsh-zhuoer-theme/api/boot-colors', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-zhuoer-client': '1' },
          body: JSON.stringify({
            light: String(light).toLowerCase(),
            dark: String(dark).toLowerCase(),
            // 明暗口径：'light' / 'dark' 是用户显式指定，'auto' 跟系统。
            // 服务端据此决定首屏刷单色还是用媒体查询——不一致就会闪反方向。
            mode: pref.mode === 'light' || pref.mode === 'dark' ? pref.mode : 'auto',
            theme: String(themeId).slice(0, 40),
            at: new Date().toISOString(),
          }),
        }).catch(function () { /* ignore */ });
      } catch (e) { /* ignore */ }
    }

    // 预览路径（取色器拖动、滑块、颜色输入）每个事件都会触发一次完整 apply，
    // 用 rAF 合并成「每帧至多一次」，拖动时不再重建几十次样式表。
    // ---- A3：外观插件共存探测（不点名）----
    // 上游 PTC 的做法是「检测到 dsh-claude-style / dsh-refined-ui 这类外观插件就默认关掉自己的
    // 特效」——不点名、先探测、自己退让。主题不能退让（那正是它的职责），但可以**把事实说出来**：
    // apply 之后回读一个代表 token，与自己写进去的值比对，不一致就说明有别的插件在这之后覆盖了
    // 同一批变量。现状是靠高优先级分层硬压 + 为 dsh-theme-palette 专门打补丁，那只会越补越深。
    // （注释里刻意不写那个 CSS 关键字：verify:important 数的是整个 bundle 的文本，写进注释也会算一级。）
    // B1：overrideTokens 的隔离状态（见 00-core 的 isolationReducer）。
    let zrIso = { fails: 0, offline: false, tries: 0 };
    let zrConflictState = null;
    let zrConflictRaf = 0;
    // 纯函数（无 DOM，可无头测试）：判定是否被覆盖。
    // 空值不算冲突（读不到就别下判断，宁可说不知道）。
    function zrConflictOf(key, wrote, read) {
      const w = String(wrote == null ? '' : wrote).trim().toLowerCase();
      const r = String(read == null ? '' : read).trim().toLowerCase();
      if (!w || !r) return { key: key, wrote: w, read: r, conflict: false, reason: 'unknown' };
      return { key: key, wrote: w, read: r, conflict: w !== r, reason: w === r ? 'ok' : 'overridden' };
    }
    function zrReadVar(name) {
      try { return String(getComputedStyle(document.documentElement).getPropertyValue(name) || '').trim(); } catch (e) { return ''; }
    }
    // 隔两帧取样：对方插件常在 rAF/微任务里注入，单帧会把「还没注入」误报成冲突。
    function scheduleConflictProbe(tokens) {
      const key = '--dsw-alias-label-primary';
      const wrote = tokens && tokens[key];
      if (!wrote || zrConflictRaf) return;
      zrConflictRaf = window.requestAnimationFrame(function () {
        const a = zrReadVar(key);
        window.requestAnimationFrame(function () {
          const b = zrReadVar(key);
          zrConflictRaf = 0;
          if (a !== b) return;                 // 还在变，本轮不判
          const st = zrConflictOf(key, wrote, b);
          st.at = Date.now();
          zrConflictState = st;
          if (st.conflict) { try { report({ phase: 'theme-conflict', key: st.key, wrote: st.wrote, read: st.read }); } catch (e) { /* ignore */ } }
        });
      });
    }
    let previewPending = null;
    let previewRaf = 0;
    function schedulePreview(spec) {
      previewPending = spec;
      if (previewRaf) return;
      previewRaf = window.requestAnimationFrame(function () {
        previewRaf = 0;
        const s = previewPending;
        previewPending = null;
        // 失败不再静默：预览失败时界面会停在旧值，用户与排查者都看不到任何线索。
        try { applyTokens(themeRef, s); } catch (e) { try { console.warn('[zhuoer-theme] preview apply failed:', e && e.message); } catch (e2) { /* ignore */ } }
      });
    }

    // 从「正文色 + 底色」现算表面填充：侧栏 / 顶栏 / 窗口按钮区 / 导轨 / 外框。
    // 抽出来的理由：这五条是纯函数（只读 tokens、只写 tokens），不碰 DOM、不读 pref，
    // 埋在 applyTokens 中间既难读也没法单独验证。系数注释随实现一起搬，避免两处漂移。
    function applySurfaceFills(tokens) {
      const text = tokens['--dsw-alias-label-primary'] || tokens['--dsw-alias-brand-primary'];
      const base = tokens['--dsw-alias-bg-base'];
      const toRgb = function (c) {
        const m = String(c || '').trim().match(/^#([0-9a-f]{6})$/i);
        if (!m) return null;
        return [0, 2, 4].map(function (i) { return parseInt(m[1].slice(i, i + 2), 16); });
      };
      const hex = function (arr) {
        return '#' + arr.map(function (v) {
          return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
        }).join('');
      };
      const T = toRgb(text), B = toRgb(base);
      if (!T || !B) return;
      // 侧栏 4% 正文色混入底色：对应宿主原来的 color-mix(text 4%, bg-content)，
      // 必须按「我们实际渲染的底色」现算，否则像 zhuoer 这种改过底色的主题，
      // 硬编码的 sidebar-fill 会比底色更暗，顶部就成了一条黑边。
      tokens['--dsw-specific-sidebar-fill'] = hex(T.map(function (v, i) { return v * 0.04 + B[i] * 0.96; }));
      // 顶栏 10%（比侧栏明显亮一档，用户要求）；右上窗口按钮区约 5%（由实测反推）。
      // 窗口按钮是 Windows 原生绘制的（Electron titleBarOverlay），插件改不了它的底色，
      // 所以不在整条上妥协，而是靠更宽的水平渐变把亮顶栏平滑收敛到按钮色。
      tokens['--zr-topbar-fill'] = hex(T.map(function (v, i) { return v * 0.10 + B[i] * 0.90; }));
      tokens['--zr-frame-fill'] = hex(T.map(function (v, i) { return v * 0.10 + B[i] * 0.90; }));
      tokens['--zr-btn-fill-base'] = hex(T.map(function (v, i) { return v * 0.05 + B[i] * 0.95; }));
      tokens['--zr-rail-fill'] = hex(B.map(function (v) { return v * 0.82; }));
    }

    // 阴影三档 + shadow-lv3。自定义主题的 id（c1:dark 之类）不在 SHADOWS 里，
    // 调用方传入的是 effectiveThemeId（克隆来源），否则整段覆盖被跳过、回落到 themes.mjs 原值
    // —— 实测 manuscript 深色 panel 阴影因此偏重 8.3 倍。
    function applyElevations(tokens, effTheme, scheme) {
      const sh = SHADOWS[effTheme];
      if (!sh) return;
      const k = SHADOW_STRENGTH[scheme] || SHADOW_STRENGTH.dark;
      tokens['--dsw-elevation-soft'] = scaleShadow(sh.sm, k);
      tokens['--dsw-elevation-panel'] = scaleShadow(sh.lg, k);
      tokens['--dsw-elevation-prominent'] = scaleShadow(sh.xl, k);
      tokens['--dsw-shadow-lv3'] = scaleShadow(sh.lg, k);
    }

    // 带 !important 的变量声明串。写在 html,body 上压过宿主同名定义（DSH 在 body 上也有一份）。
    // 纵深防御（审计 2026-11-30 · P1-1 修法第 3 条）：token 是拼进 <style> **文本**的，
    // 值里只要能闭合声明的结构字符，就能提前闭合规则块、凭空生成一条新规则。
    // 上游对颜色、键名、字体族名都有白名单，这里再兜最后一道：
    // 键名不合规、或值里带左/右花括号与分号的声明一律**丢弃**（不是抛）——
    // 一个坏 token 不该让整份主题失效，但开发期必须看得见（console.warn 一次）。
    // 结构字符一律写成转义形式：本仓多个门按花括号计数从 client.js 抠函数原文。
    function importantDecls(tokens) {
      const dropped = [];
      const decls = [];
      Object.keys(tokens || {}).forEach((k) => {
        const v = tokens[k];
        const s = typeof v === 'string' ? v : (typeof v === 'number' && isFinite(v) ? String(v) : '');
        if (!s || !/^--[A-Za-z0-9-]+$/.test(k) || /[\x7b\x7d\x3b]/.test(s)) { dropped.push(k); return; }
        decls.push(k + ':' + s + ' !important;');
      });
      if (dropped.length) {
        // 诊断用英文：只出现在 DevTools 里，没有本地化需求，而中文文案会撞 i18n 棘轮门
        // （界面文案才该进 I18N；同一约定见 22-editor.js 的上传失败告警）。
        try { console.warn('[zhuoer-theme] dropped ' + dropped.length + ' declaration(s) with structural chars: ' + dropped.slice(0, 5).join(',')); } catch (e) { /* ignore */ }
      }
      return decls.join('');
    }

    // —— 纯 CSS 构造器（0.6.8 从 applyTokens 抽出）——
// 这三块只是字符串拼装：不碰 document、不持有生命周期、输出只由入参决定，
// 抽出来之后才能单独核对「改写前后发出去的 CSS 字面量没变」。
// 剩下的仍是注入 / MutationObserver / dispose 那半边，**刻意没动**（见 docs/backlog.md 第 1 条）。
function extraCssFor() {
  // 宿主菜单的 class 是 CSS Modules 哈希（.Luqt-a_menu 之类），各组件命名不一致，
  // 只认一个形态会漏，所以三种子串都覆盖；排除宠物插件自己的菜单与本面板自己的类。
  const menuFix =
    '[role="menu"]:not(.dsh-pet-menu):not([class*="zp-"]),' +
    '[class*="_menu"]:not(.dsh-pet-menu):not([class*="zp-"]),' +
    '[class*="-menu"]:not(.dsh-pet-menu):not([class*="zp-"]):not([class*="dsh-pet"])' +
    '{background-color:var(--dsw-specific-menu) !important;}';
  // 侧栏「当前会话」的可辨识信号（2026-12-13 · issue #4）。
  // 为什么必须有：宿主的 `.sessionRow:hover` 与 `.sessionRow.selected` 用的是**同一个** token
  // （--dsw-alias-interactive-bg-hover，见 dsh-client-ui-workspace/src/client/rows/Rows.module.css），
  // 所以选中态**天生不可能**靠底色区别于悬停；而这个 token 对侧栏底色在本插件 24 组主题
  // （12 套 × 明暗）实测只有 1.00–1.20:1，0/24 达到 WCAG 非文字组件 3:1 门槛 ——
  // 真机上「当前会话」只能靠读标题辨认（用户报的原话是「没有着重色」）。
  // 修法沿用 0.7.12 给分段控件那次同一个思路：**加一条不依赖底色的独立信号**。
  //   ① 左缘 3px 品牌色竖条：--dsw-alias-brand-primary 对侧栏底 24/24 ≥ 3:1
  //      （最低 3.78:1「zhuoer 深色」，最高 15.38:1），足以独立承担这个门槛；
  //   ② 标题 600 字重：给一条不依赖颜色的第二信号（色觉障碍下竖条未必被读成「选中」）。
  // ⚠️ 用 `box-shadow: inset` 而不是 `::before` 竖条：宿主的拖拽排序插入标记**恰恰复用**
  //    `.sessionRow.dropBefore::before` / `.dropAfter::after`，抢伪元素会把排序提示弄丢；
  //    inset 阴影既不需要 `position:relative`（不新增定位上下文）、也不占用任何伪元素，
  //    还跟着行的圆角走。玻璃模式下这条同样生效：那只在元素本体铺 background-image，不碰阴影。
  // 2026-12-13 第二轮（真机反馈「竖条有了，但底色不明显」）：
  // 竖条只管「哪一行被选中」，它不改变整行的面积感，所以在列表里扫视时仍然偏弱。
  // 补一层**品牌底染**，但不用 background-color：玻璃模式会给同一个元素写
  // `background-color:transparent !important; background-image:…`（surfRule），
  // 在那里改底色要么被压掉、要么把底图盖死。改用**内阴影**叠色：
  // 内阴影画在背景之上、内容之下 —— 两种模式下都生效，且不动 background 的任何一个分量。
  // 强度 28% 是算出来的，不是拍的：对 24 组主题（12 套 × 明暗）扫 24%–30%，
  // 28% 是「标题对底染仍 ≥ 4.5」的最大值（最低 4.62，30% 时 crt/dark 掉到 4.33）；
  // 此时选中行对未选中行的对比中位 1.57（最低 1.35），而宿主原本 hover 对侧栏底只有 1.05。
  // 前一条声明是降级：不支持 color-mix 的老引擎用中性 18% 灰染（仍是可见的选中信号）。
  const selRow = 'html [class*="sessionRow"]:is([class*="selected"],[aria-selected="true"])';
  const selBar = 'inset 3px 0 0 0 var(--dsw-alias-brand-primary,currentColor)';
  const selRowCss =
    selRow + '{box-shadow:' + selBar + ',inset 0 0 0 100px rgba(127,127,127,.18);'
    + 'box-shadow:' + selBar + ',inset 0 0 0 100px color-mix(in srgb,var(--dsw-alias-brand-primary) 28%,transparent);}'
    + selRow + ' [class*="title"]{font-weight:600;}';
  return menuFix + selRowCss +
    ' [class*="_markdown"] :not(pre) > code{background:var(--dsw-alias-markdown-inline-code) !important;}' +
    ' [class*="_markdown"] .md-code-block{background:var(--dsw-alias-markdown-code-block) !important;}' +
    ' [class*="_markdown"] pre{background:transparent !important;}';
}

// 品牌位：宿主左上角徽标是内联 <svg>，内部含 #dsh-wordmark-badge-clip。
// SVG 子节点只认 fill / stroke，不认 background，也没法塞文字 —— 换图只有一条路：
// 内部节点置透明，再给 <svg> 这个 HTML 盒子铺背景图。
// 来源优先级：用户上传 > 主题自带 logo；开了但没选图 = 用自带的，不是「不生效」。
// 侧栏独立字体（2026-12-18 · issue #7 方案 B）：生成「只作用于左侧栏」的覆盖规则。
//
// 为什么必须是一整条规则、而不是在 body 上多定义几个变量：
//   自定义属性在**声明它的那个元素**上就完成了 var() 替换（计算值即替换后的值），
//   所以在 body 上改 `--zr-font-*` 动不了已经继承下去的那些 `--dsw-font-*` 字族。
//
// 两条都要有（真机各踩过一次「设了没反应」）：
//   ① `font-family` 直接压在侧栏容器上 —— 宿主侧栏文字是从 body **继承** font-family 的，
//      只重声明 token 不动这层，侧栏一个字都不会变；
//   ② 把非 markdown 的 font token 一起重声明 —— 少数确实读 token 的元素（键帽等）靠它跟着走。
// token 用 `前缀 + var(--zr-font-sidebar-stack)` 的写法：栈只写一次（约 120 字符），
// 不然后 32 个 token 每个都要重复一整条族名栈（≈4 KB）。
//
// @param {Object<string,string>} prefixMap - token 名 → 族名之前的前缀（字重/字号/行高）。
// @param {string} uiTail - 主题自带的界面族名栈，作为最里层兜底。
// @returns {string} 一条 `html :is(...)` 规则；入参不全时返回空串（调用方据此跳过）。
function zrSidebarFontCss(prefixMap, uiTail) {
  if (!uiTail || !prefixMap || !Object.keys(prefixMap).length) return '';
  // 兜底栈接两次（与 zrFontFinal 同一条理由）：宿主设了纯西文字体时，
  // 侧栏的中文仍然要有随包字形可用，否则会掉到浏览器默认 CJK。
  const stack = 'var(--dsh-font-family-text,var(--zr-font-sidebar,var(--zr-font-ui,'
    + uiTail + '))), ' + uiTail;
  let body = 'font-family:var(--zr-font-sidebar-stack);'
    + '--zr-font-sidebar-stack:' + stack + ';';
  Object.keys(prefixMap).forEach((k) => {
    body += k + ':' + prefixMap[k] + 'var(--zr-font-sidebar-stack);';
  });
  // 与侧栏竖线共用同一个锚点（类名 + data-slot 反选），宿主改名也不至于全丢。
  return 'html :is([class*="sidebarCol"],div:has(> [data-slot="sidebar"])){' + body + '}';
}

// 品牌图的铺法按**宽高比**分两档（纯函数，便于单测）：
//   宽图（≥4:1，典型是"图标+字标"或纯字标）→ '100% auto'，宽度撑满可用区域，
//     上下允许 1–3px 裁切——这是用户要的"填满"，而不是缩在 156×24 盒子里；
//   方图/竖图（主题自带 Z、方形 logo）→ contain，24×24 不放大（cover 会把方图放大到裁切）。
// 不能用单一值：cover 对方图会放大到只剩一角（真机实测），contain 对宽图又填不满。
function zrBrandSizeFor(ratio) {
  return (typeof ratio === 'number' && isFinite(ratio) && ratio >= 4) ? '100% auto' : 'contain';
}

// 异步量一次图片宽高比，把结果写到 --zr-brand-size（同一张图只量一次）。
let zrBrandMeasuredSrc = '';
function zrMeasureBrandSize(pref) {
  try {
    if (!pref || !pref.brandLogo) return;
    const src = pref.brandImage || BRAND_LOGO;
    if (!src || src === zrBrandMeasuredSrc) return;
    zrBrandMeasuredSrc = src;
    const img = new Image();
    img.onload = function () {
      try {
        document.documentElement.style.setProperty(
          '--zr-brand-size',
          zrBrandSizeFor(img.naturalWidth / Math.max(1, img.naturalHeight)),
        );
      } catch (e) { /* ignore */ }
    };
    img.src = src;
  } catch (e) { /* ignore */ }
}

function brandCssFor(pref) {
  const src = pref.brandLogo ? (pref.brandImage || BRAND_LOGO) : '';
  if (!src) return '';
  // 品牌位是**两段** svg：左侧鲸鱼（[data-slot="sidebar.brand.mark"]）+ 右侧字标
  // （含 #dsh-wordmark-badge-clip）。原实现只换字标，于是上传纯文字图后鲸鱼还在
  // （真机反馈）。这里把 mark 一并隐藏：
  //   · 不能对 [data-slot="sidebar.brand.mark"] 本身写 display:none —— 它是
  //     display:contents 的内联样式，普通声明压不过；而隐藏它内部的 svg 不需要
  //     !important（svg 没有内联样式），也不新增棘轮计数。
  return 'html [data-slot="sidebar.brand.mark"] svg{display:none;}'
    + 'html svg:has(#dsh-wordmark-badge-clip)>*{opacity:0 !important;}'
    + 'html svg:has(#dsh-wordmark-badge-clip){background-image:url("' + cssUrl(src) + '") !important;'
    + 'background-size:var(--zr-brand-size,contain) !important;background-position:left center !important;'
    + 'background-repeat:no-repeat !important;}';
}

// 主题底图：蒙层色跟随明暗（之前写死深色，浅色模式一片灰），
// 图片挂在 _mainPanel 的 ::before 上，会话内层 _root 必须透明，否则图被整片盖住。
// ---- 自定义照片的对比度限幅（L1b）----
// 为什么只对照片做：底纹（kind=texture）走 lighten，只让比底色亮的线条透出，实测侵蚀 ≤ 1.08；
// 而照片路径不加任何混合模式，0.7 不透明度是整幅图盖上去的，图由用户决定，离线给不出边界。
// 做法：载入后按 64×64 采样，解出「正文仍达 4.5:1 还能保留的最大不透明度」，再乘到可见度上。
// 为什么是 4.5 而不是正文地板 7:1：7:1 会把大多数照片压到几乎不可见，失去「用自己照片」的意义。
const PHOTO_CONTRAST_TARGET = 4.5;
// 允许「少数像素」低于目标（p88 判定，2026-11-29 依次放宽 5% → 8% → 12%）：一小块反光不该锁死整幅图。
// 但仍设硬地板 —— 最差像素不得低于 3.0:1，否则再怎么「多数达标」也说明这张图不适合铺那么亮。
const PHOTO_ALLOWED_FRACTION = 0.12;
const PHOTO_WORST_FLOOR = 3.0;
const PHOTO_CAP_MAX = 0.7;
const photoCapCache = new Map();
// 最近一次限幅求解的诊断（结果档与「再高一档为何不行」），由 <html data-zr-glass> 读出。
let ZR_CAP_INFO = null;
// 面板用它显示「已按对比度限制」；非照片路径恒为 0.7（即原口径「满格 = 70%」）。
let currentPhotoCap = PHOTO_CAP_MAX;
let zrReapply = null;   // 采样是异步的，回来后触发一次重算


// 逐档扫 α（0.70 → 0.05，步长 0.01，取第一个达标的），每个档位都对所有采样像素算最不利值。
// 为什么扫而不是解方程：合成发生在 sRGB 通道空间、对比度发生在亮度空间，两者非线性；
// 闭式解要么近似，要么漏掉「最不利像素不是均值像素」这种情况。
function zrSolvePhotoCap(pixels, textHex, baseHex) {
  const textLum = zrHexLum(textHex);
  const b = parseHexColor(baseHex);
  if (textLum === null || !b) return PHOTO_CAP_MAX;
  // 判定从「全部像素 ≥ 4.5」改成「最多 12% 像素低于 4.5，且最差像素 ≥ 3.0」。
  // 早退条件相应改：低于目标的像素数超出预算、或最差像素跌破地板，都能立刻判这一档不合格。
  const count = Math.floor(pixels.length / 4);
  const budget = Math.floor(count * PHOTO_ALLOWED_FRACTION);
  let firstFail = null;   // 诊断：比结果高 0.01 的那一档为什么不合格
  for (let a = PHOTO_CAP_MAX; a >= 0.049; a -= 0.01) {
    let worst = Infinity;
    let below = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const l = 0.2126 * zrLin(a * pixels[i] + (1 - a) * b[0])
        + 0.7152 * zrLin(a * pixels[i + 1] + (1 - a) * b[1])
        + 0.0722 * zrLin(a * pixels[i + 2] + (1 - a) * b[2]);
      const c = zrRatio(textLum, l);
      if (c < worst) worst = c;
      if (c < PHOTO_CONTRAST_TARGET) {
        below++;
        if (below > budget) break;
      }
      if (worst < PHOTO_WORST_FLOOR) break;
    }
    if (worst >= PHOTO_WORST_FLOOR && below <= budget) {
      // 诊断口径：把「结果这一档」和「再高一档为什么不行」都记下来，供 <html data-zr-glass> 读取。
      ZR_CAP_INFO = {
        cap: +a.toFixed(2), worst: +worst.toFixed(2), below, count, budget,
        next: firstFail,
      };
      return +a.toFixed(2);
    }
    firstFail = { a: +a.toFixed(2), worst: +(worst === Infinity ? 0 : worst).toFixed(2), below, brokeBy: worst < PHOTO_WORST_FLOOR ? 'floor' : 'budget' };
  }
  ZR_CAP_INFO = { cap: 0.05, worst: 0, below: 0, count, budget, next: firstFail };
  return 0.05;
}

function zrPhotoCapFor(url, textHex, baseHex, kind) {
  if (!url || kind === 'texture') return PHOTO_CAP_MAX;
  // ⚠️ 缓存键必须带上求解输入：同一个 URL 在浅色/深色、不同主题下的安全上限**是不同的**
  // （浅色主题里暗图压字，深色主题里亮图压字）。早先只按 URL 做键，于是第一个算出的值会被
  // 两个模式共用——用户看到的就是「明暗两态永远同一个数」。
  const key = zrHashKey(url) + '|' + textHex + '|' + baseHex;
  if (photoCapCache.has(key)) return photoCapCache.get(key);
  zrCachePut(photoCapCache, key, PHOTO_CAP_MAX);   // 采样未完成前先按原值，避免「先压到 0 再跳回来」
  try {
    const img = new Image();
    img.onload = function () {
      let cap = PHOTO_CAP_MAX;
      try {
        const S = 64;
        const cv = document.createElement('canvas');
        cv.width = S; cv.height = S;
        const cx = cv.getContext('2d', { willReadFrequently: true });
        cx.drawImage(img, 0, 0, S, S);
        cap = zrSolvePhotoCap(cx.getImageData(0, 0, S, S).data, textHex, baseHex);
      } catch (e) { cap = PHOTO_CAP_MAX; }
      const changed = Math.abs(cap - photoCapCache.get(key)) >= 0.01;
      zrCachePut(photoCapCache, key, cap);
      if (changed && typeof zrReapply === 'function') { try { zrReapply(); } catch (e) { /* ignore */ } }
    };
    img.onerror = function () { zrCachePut(photoCapCache, key, PHOTO_CAP_MAX); };
    img.src = url;
  } catch (e) { /* ignore */ }
  return PHOTO_CAP_MAX;
}

// ── 侧栏玻璃（0.7.1）──────────────────────────────────────────────────────────
// 「侧栏透出底图」不能靠拍脑袋定透明度：同一张照片，侧栏那 280px 可能是暗山、
// 也可能是亮天空，安全下限差一倍。所以复用照片限幅那套求解器，只是把采样**限制在
// 侧栏那一竖条**上，反解出「这里最多还能透多少」，再换算成侧栏底色至少要保留多少。
//
// 公式与照片限幅对齐：照片在侧栏里最亮能到 cap（= 满足 4.5 的最大不透明度），
// 那么侧栏底色就需要 α_min = 1 - cap 才不至于把字压到 4.5 以下。
// 用户滑块 g∈[0,100] 再在 [α_min, 1] 之间插值：g=0 → 不透明（现状），g=100 → α_min。
// 侧栏磨砂半径。0.7.1 写的是 8px，但那时它只存在于注释里的旧实现、没有真机上过眼；
// 2026-11-30 真机（Web 形态）第一次看到效果，用户判「太重了」→ 降到 5px；
// 同日再看照片档仍偏糊 → **3px**（用户点名）。这是主观档位，不是可推导的量。
// 3px 的取舍：背景细节留下更多、「糊成一块」减轻，代价是文字后面更"忙"。
// 注意地板求解器（zrSolveGlassFloor）算的是**原图**最不利像素、不建模模糊半径，
// 所以它不会因为半径变小而自动补不透明度；真觉得字难读，去动「侧栏通透度」。
// 再调只改这一个数，然后重采 CSS 文本基线。
// 2026-12-14：走过 3px → 14px → 8px → 回到 3px（用户定稿）。
// 中间那两次是因为左右栏遮罩改成由滑块线性控制（alpha 可到 0.30 上下）后，
// 我判断「可读性要靠模糊承担」而把模糊加大。实测用户否掉了 14px 与 8px：
// 磨砂过重时照片被糊成色块，玻璃的通透感反而没了 —— 他要的是「看得出图、但被轻轻压住」。
// 所以磨砂只做轻微去锐化，可读性主要靠遮罩那层半透明底色来保。
const GLASS_BLUR_PX = 3;
// 玻璃地板 = 玻璃拉满时侧栏仍保留的不透明度。
//
// GLASS_FLOOR_FALLBACK（0.45）是**照片**那一档：照片有大面积低频区（天空、皮肤），压在字上
// 会实打实掉对比度，所以必须留一层底色托着。求解器解不出来时（采样失败等）也回退到它。
//
// 纹理（线稿）不适用这一档 —— 2026-11-30 实测：内置线稿的 alpha 极值只有 45/255，
// 墨像素占整幅 2.13%，**最坏墨差只有 22.8 级**（ΔL，0-255 亮度口径）。照片那种
// 「大面积压字」的风险线稿压根没有，拿 0.45 去挡它等于把线稿按到看不见：
//   玻璃 70% 时侧栏保留量 = 0.70 × (1−0.45) = 0.385，墨差从 22.8 级掉到 8.8 级
//   （用户标定：19 级即判不明显）。
// 所以纹理走 GLASS_FLOOR_TEXTURE。0.30 这个数没变，但 0.7.10 之后钉住它的理由换了：
//   0.7.8 是「侧栏保留量 ≥ 主栏的 80%」反推出 f ≤ 0.32，取 0.30 留余量；
//   0.7.10 把可见度折进侧栏公式后（见 zrGlassBaseAlpha），那条体感下界不再可满足
//   （同一组数下 side/main = g×(1−floor)/capMax，与 vis 无关，上限就是玻璃比例本身），
//   于是改由**契约上限**钉住：vis=1 / 玻璃 100% 时侧栏保留量 = 1−floor，
//   必须 ≤ contracts/texture-luminance.json 验证过的合成档 0.7 → floor ≥ 0.30。
//   也就是 0.30 现在是「纹理地板能取的最小值（最透的合法值）」，不再是体感余量。
const GLASS_FLOOR_FALLBACK = 0.45;
const GLASS_FLOOR_TEXTURE = 0.30;
const glassFloorCache = new Map();

// ── 玻璃的「保留量」与「底色不透明度」（抽成纯函数，好让门能直接量）──
//
// 背景事实：底图画在 _frame 上，各个面再用自己的底色**盖**在它上面。
// 所以「这个面还剩多少底图」= 1 − 盖在上面的底色 alpha。
//   主栏：盖 rgba(base, 1−imgOpacity)，imgOpacity = vis×capMax        → 保留量 = vis×capMax
//   侧栏：盖 rgba(base, glassAlpha)，glassAlpha = 1 − vis×g×(1−floor) → 保留量 = vis×g×(1−floor)
// 两式同源，抽出来是为了让 scripts/verify-glass-floor.mjs 能直接断言「侧栏保留量 ÷ 主栏保留量
// 恒等于玻璃比例、与可见度无关」，而不是去猜 CSS 文本里那几个数字。
//
// ⚠️ 0.7.10（2026-12-01，用户报「可见度对侧栏不生效」）—— 侧栏公式里原来**没有 vis**：
//   侧栏保留量被算成 g×(1−floor)，与底图可见度完全无关。于是可见度 20% 时主栏只剩 0.14、
//   侧栏仍是 0.49（主栏的 3.5 倍），可见度 0% 时主栏是纯色、侧栏还透着一层线稿 —— 两个滑块
//   各算各的，看起来像「底图可见度对侧栏失效」。折叠规则统一成一句话：
//     **可见度是底图强度的全局乘数，每个面只决定自己让出多少底色。**
//   落到公式上就是「让出量再乘 vis」（= 在面的底色与底图之间插一层 rgba(base, 1−vis)，
//   但少一层合成、少一份光栅）。主栏那一层本来就含 vis，**不再折叠**，否则双乘。
//
// 副作用是默认观感变淡一档（默认 85% 时侧栏保留量 0.49 → 0.4165，从「主栏的 82%」变成
// 恒定的玻璃比例 70%）。想回到今天的手感把「侧栏通透度」从 70 拉到 82，比值即回 82%。
function zrGlassBaseAlpha(glass, floor, vis) {
  const g = Math.max(0, Math.min(100, typeof glass === 'number' ? glass : 0)) / 100;
  const f = Math.max(0, Math.min(1, typeof floor === 'number' ? floor : 0));
  const v = (typeof vis === 'number') ? Math.max(0, Math.min(1, vis)) : 1;
  return +(1 - g * (1 - f) * v).toFixed(3);
}
function zrGlassKeepRatio(glass, floor, vis) {
  return +(1 - zrGlassBaseAlpha(glass, floor, vis)).toFixed(4);
}
// 一个玻璃面的底色 alpha 按可见度折叠：α' = 1 − (1−α)×vis。
// 只给**自铺底图**的面用（卡片/气泡/标签/斑马纹/右栏…），它们原来只表达「自己让出多少」，
// 不含可见度；主栏 _centerCol 的压底色已是 1−vis×capMax，不能过这层。
function zrFoldVisAlpha(alpha, vis) {
  const a = Math.max(0, Math.min(1, typeof alpha === 'number' ? alpha : 0));
  const v = (typeof vis === 'number') ? Math.max(0, Math.min(1, vis)) : 1;
  return +(1 - (1 - a) * v).toFixed(3);
}
// 上传/生成进来的底图该按哪种素材处理（纯函数，好让 test-bg-kind 钉住）。
//
// 「照片」与「线稿」在渲染上是两条完全不同的路径：
//   线稿：dark 走 lighten、可反相兜底、不受照片限幅、**不加侧栏磨砂**、玻璃地板用纹理档；
//   照片：整张显示、按亮度解上限、侧栏加 5px 磨砂、地板用照片档。
// 所以 kind 判错不是"略差"，而是会走进一套错误的规则。
// 判据取 data URL 的前缀：SVG 在本插件的模型里就是线稿（README「底纹有两种素材」）。
// 位图一律仍按照片——用户上传的 PNG/JPEG 绝大多数是照片，判成线稿会被 lighten 吃掉。
function zrKindForDataUrl(url) {
  return (typeof url === 'string' && url.indexOf('data:image/svg') === 0) ? 'texture' : 'photo';
}

// 老存档自愈：声明是 photo、但缓存里那张图其实是 SVG → 按 texture 渲染。
// 2026-11-30 之前编辑器的上传入口把一切图都写成 photo，矢量线稿因此被加了侧栏 5px 磨砂
// （「侧栏有底纹但特别模糊」）。这里只在**图确实是 SVG** 时纠正，位图一律不动。
// 只影响渲染，不回写用户存档——存档形状由编辑器与对话生成两条入口各自负责。
// mime（可选）：运行期底图已改用 blob: 短地址，URL 里读不出类型了；调用方把建地址时
// 记下的 mime 传进来，老存档的 SVG 判定才不会因为换地址而失效。
// ⚠️ 这两个函数必须保持**自包含**：scripts/test-bg-kind.mjs 会把它们的原文抠出来 new Function。
function zrKindWithHeal(declared, url, mime) {
  if (declared === 'texture') return 'texture';
  if (mime) return String(mime).indexOf('image/svg') === 0 ? 'texture' : 'photo';
  return zrKindForDataUrl(url) === 'texture' ? 'texture' : 'photo';
}

// 主栏的保留量：vis 是 0..1 的可见度比例（bgOpacity/100），capMax 是照片限幅上限。
// 与 bgCssFor 里的 imgOpacity = vis × capMax 同一口径。
function zrMainKeepRatio(vis, capMax) {
  return +(Math.max(0, Math.min(1, typeof vis === 'number' ? vis : 0))
    * Math.max(0, Math.min(1, typeof capMax === 'number' ? capMax : 0))).toFixed(4);
}

function zrSolveGlassFloor(pixels, iw, ih, textHex, baseHex) {
  const textLum = zrHexLum(textHex);
  const b = parseHexColor(baseHex);
  if (textLum === null || !b) return GLASS_FLOOR_FALLBACK;
  // pixels 是 64×64 的缩略图；侧栏宽度按视口 280/1264 估（拿不到视口时按 0.22）
  const S = 64;
  const vw = (typeof window !== 'undefined' && window.innerWidth) || 1264;
  const vh = (typeof window !== 'undefined' && window.innerHeight) || 771;
  const sidebarPx = Math.min(vw, 280);
  const scale = Math.max(vw / iw, vh / ih);
  const dw = iw * scale;
  const dx = (vw - dw) / 2;                       // background-position: 50% 50%
  const x0 = Math.max(0, (0 - dx) / scale);
  const x1 = Math.min(iw, (sidebarPx - dx) / scale);
  const c0 = Math.max(0, Math.floor(x0 / iw * S));
  const c1 = Math.min(S, Math.max(c0 + 1, Math.ceil(x1 / iw * S)));
  // 照片在侧栏区域最多能显多亮
  for (let a = PHOTO_CAP_MAX; a >= 0.049; a -= 0.01) {
    let worst = Infinity;
    for (let y = 0; y < S; y++) {
      for (let x = c0; x < c1; x++) {
        const i = (y * S + x) * 4;
        const l = 0.2126 * zrLin(a * pixels[i] + (1 - a) * b[0])
          + 0.7152 * zrLin(a * pixels[i + 1] + (1 - a) * b[1])
          + 0.0722 * zrLin(a * pixels[i + 2] + (1 - a) * b[2]);
        const c = zrRatio(textLum, l);
        if (c < worst) worst = c;
        if (worst < PHOTO_CONTRAST_TARGET) break;
      }
      if (worst < PHOTO_CONTRAST_TARGET) break;
    }
    if (worst >= PHOTO_CONTRAST_TARGET) return +(1 - a).toFixed(2);
  }
  return 0.95;
}

// 底图几何诊断（2026-11-29，借 dsh-wallpaper-engine 的 onScreenBrief）：
// 素材的**固有宽度**回答不了「这张图铺上去被放大了几倍」——`verify:texture` 只保证
// 素材宽 ≥ 1600（静态门槛），而真实放大倍数取决于窗口宽度与 cover 铺法：3200 宽的图
// 在 4K 窗口下同样会被放大，观感就是「模糊色斑」，而界面不会报任何错。
// 所以把「固有尺寸 / 实际盒 / 放大倍数」写进 <html data-zr-bg-fit>，Console 直接读。
// 按 URL 尾部指纹去重：data URL 每次 decode 都有开销，同图连续 apply 不该反复解码。
function zrProbeBgFit(url) {
  try {
    if (!url) { document.documentElement.removeAttribute('data-zr-bg-fit'); return; }
    const mark = String(url).slice(-64);
    const prev = document.documentElement.getAttribute('data-zr-bg-fit');
    if (prev) {
      try { if (JSON.parse(prev).mark === mark) return; } catch (e) { /* 旧值坏了就重测 */ }
    }
    const img = new Image();
    img.onload = function () {
      try {
        const col = document.querySelector('[class*="_centerCol"]');
        const boxW = col ? Math.round(col.getBoundingClientRect().width) : 0;
        const winW = Math.round(window.innerWidth || 0);
        const natW = img.naturalWidth || img.width || 0;
        const boxScale = (natW && boxW) ? +(boxW / natW).toFixed(2) : null;
        const winScale = (natW && winW) ? +(winW / natW).toFixed(2) : null;
        document.documentElement.setAttribute('data-zr-bg-fit', JSON.stringify({
          mark: mark, natW: natW, natH: img.naturalHeight || 0,
          boxW: boxW, winW: winW, boxScale: boxScale, winScale: winScale,
          warn: (boxScale !== null && boxScale > 1) ? 'source narrower than container: cover upscales (may look soft)' : '',
        }));
      } catch (e) { /* ignore */ }
    };
    img.onerror = function () {
      try {
        document.documentElement.setAttribute('data-zr-bg-fit', JSON.stringify({ mark: mark, error: 'load-failed' }));
      } catch (e) { /* ignore */ }
    };
    img.src = url;
  } catch (e) { /* ignore */ }
}

function zrGlassFloorFor(url, textHex, baseHex, kind) {
  // 纹理走自己的地板档：0.45 是照片那档（留给底色托字），线稿用它是把墨按没了。
  // 依据见 GLASS_FLOOR_TEXTURE 的注释（实测最坏墨差 22.8 级）。
  if (kind === 'texture') return GLASS_FLOOR_TEXTURE;
  const key = zrHashKey(url) + '|glass';
  if (glassFloorCache.has(key)) return glassFloorCache.get(key);
  zrCachePut(glassFloorCache, key, GLASS_FLOOR_FALLBACK);
  try {
    const img = new Image();
    img.onload = function () {
      let floor = GLASS_FLOOR_FALLBACK;
      try {
        const S = 64;
        const cv = document.createElement('canvas');
        cv.width = S; cv.height = S;
        const cx = cv.getContext('2d', { willReadFrequently: true });
        cx.drawImage(img, 0, 0, S, S);
        // 只用对比度求解器定下限。曾加过「图太小就禁用玻璃」的门（naturalWidth < 1.5×视口宽），
        // 但隔离宿主实测没按预期触发（读数 floor≈0.90 而非 1），说明 onload 里拿尺寸不可靠；
        // 宁可不留这个时灵时不灵的开关，改由面板文案要求「图宽 ≥ 1.5× 窗口」。
        floor = zrSolveGlassFloor(cx.getImageData(0, 0, S, S).data, img.naturalWidth || 1600, img.naturalHeight || 1000, textHex, baseHex);
      } catch (e) { floor = GLASS_FLOOR_FALLBACK; }
      const changed = Math.abs(floor - (glassFloorCache.get(key) || 0)) >= 0.01;
      zrCachePut(glassFloorCache, key, floor);
      if (changed && typeof zrReapply === 'function') { try { zrReapply(); } catch (e) { /* ignore */ } }
    };
    img.onerror = function () { zrCachePut(glassFloorCache, key, GLASS_FLOOR_FALLBACK); };
    img.src = url;
  } catch (e) { /* ignore */ }
  return GLASS_FLOOR_FALLBACK;
}

// markdown 容器的选择器前缀（bgCssFor 与 markdown 样式两处共用，改一处即可）。
const ZR_MDC = 'html body [class*="_markdown"]';

// 明暗两张底图怎么挑（0.7.7 抽成纯函数，便于无头断言——scripts/test-bg-pair.mjs）。
//
// 三个约束叠在一起，所以它不能是「缺省取另一张」这种一行逻辑：
//   ① **照片绝不反相**：纹理反相仍是线稿，照片反相是负片。`invert` 只允许出现在纹理上。
//   ② **老存档里照片的浅色槽不可信**：a965357 之前，先建主题会往 keyLight 塞一张纸纹，
//      用户再换成自己照片时那槽还留着。当时靠「照片一律用 key」堵住。现在 kindLight 明确
//      标了类型，只有标过的槽才按方案挑；没标的沿用旧规则（纹理可用、照片不可用）。
//   ③ **缺一张的回退是“用同一张”，不是“临时调色”**：保守，可预期。
// 返回 { url, kind, invert }：kind 是被选中那张的类型（bgCssFor 靠它决定叠不叠混合模式）。
function zrPickBgUrl(o) {
  const scheme = o.scheme === 'light' ? 'light' : 'dark';
  const kind = o.kind === 'texture' ? 'texture' : 'photo';
  const kindLight = o.kindLight === 'texture' ? 'texture' : (o.kindLight === 'photo' ? 'photo' : '');
  const darkUrl = o.darkUrl || '';
  const lightUrl = o.lightUrl || '';
  // 浅色槽能不能用：标过类型就按类型用；没标的只在「深色槽是纹理」时可用（老纹理主题的正路）。
  const lightKind = kindLight || (kind === 'texture' ? 'texture' : '');
  const usableLight = (lightKind && lightUrl) ? { url: lightUrl, kind: lightKind } : null;
  if (scheme === 'light') {
    if (usableLight) return { url: usableLight.url, kind: usableLight.kind, invert: false };
    if (darkUrl) {
      // 只有深色那张：纹理按旧惯例反相顶浅色；照片直接用（绝不反相）。
      return { url: darkUrl, kind: kind, invert: kind === 'texture' };
    }
    if (lightUrl) return { url: lightUrl, kind: lightKind || 'photo', invert: false };
    return { url: '', kind: kind, invert: false };
  }
  if (darkUrl) return { url: darkUrl, kind: kind, invert: false };
  if (usableLight) return { url: usableLight.url, kind: usableLight.kind, invert: false };
  if (lightUrl) return { url: lightUrl, kind: lightKind || 'photo', invert: lightKind === 'texture' };
  return { url: '', kind: kind, invert: false };
}

function bgCssFor(o) {  const bgUrl = o.bgUrl;
  if (!bgUrl) return '';
  const bgOpacity = o.bgOpacity;
  const bgStyle = o.bgStyle;
  const tokens = o.tokens;
  // 可见度滑块接到图片上：Zhuoer full-bleed 实测 opacity = 可见度 × 0.7（85% → 0.595）。
  const vis = Math.max(0, Math.min(100, bgOpacity)) / 100;
  // 内容压底：把 _root 从「全透明」换成「bg-base 的半透明压底」，
  // 底纹仍是页面背景，但内容面不再被它穿透。

  // 压底作用在**底纹自身**的不透明度上。
  // 为什么不是给内容层压底：试过两处——内容根 `_root`（只覆盖聊天主栏，
  // 论衡这类整页路由不受影响）；顶层子元素的 inset 内阴影（子元素铺满父容器后
  // 阴影被完全盖住，实测 0–100% 无变化）。两者都依赖知道哪一层是「内容面」，
  // 内置底纹是「透明线稿」：实测 p50 = 0（不透明像素只有线条），所以它只画线、不换底。
  // 自定义底纹是满幅图（p50≈30，底色被烘焙进图里），opacity 0.7 会把整块底替换成图的颜色，
  // 面板的半透明层下面于是变成「图」而不是主题底色 —— 这就是琥珀没有、自定义有的差别。
  // 解法：先把图底对齐到 bg-base（R-01 归一化），再按方案决定要不要混合（见下）。
  const isImageBg = !!o.bgIsImage;
  // 混合方式按**方案**定（R-12 / R-13）：
  //   深色 lighten：只留比底色亮的像素。底色对齐后 max(底,底)=底，图底自动消失，亮线留下。
  //   浅色 **不加混合**。这里踩过一次坑，值得写死：multiply 对「图底 = 主题底色」的满幅图
  //   不是恒等变换——multiply(b,b)=b²/255，底色 222 会被乘成 193，整幅盖上一层灰，
  //   用户看到的是「线图遮住了整个底色」。而 R-01 的归一化已经保证图底等于 bg-base，
  //   此时普通 alpha 合成才真正恒等：图底处 a·b+(1-a)·b = b，只有墨的位置变。
  //   所以浅色用 normal + **深墨**：没有灰纱，也没有「亮墨只有 26 级余量」那个天花板。
  // 归一化的极性跟着合成方式走：浅色要暗墨、深色要亮墨（zrTexNormalizePixels 的 wantDark）。
  // blend / 反相只对**线稿纹理**生效；手动上传的照片整张显示，不加任何混合。
  const isTexture = o.bgKind === 'texture';
  // 底部交接只由**这一段**负责（见下方 seat 规则）：顶部斜率为 0 的二次缓入，
  // 覆盖宿主的 `linear-gradient(0 → 满值 @36px)`——那条 36px 陡梯是「交界线」的直接来源。
  const baseRgbEarly = parseHexColor(tokens['--dsw-alias-bg-base']) || [0, 0, 0];
  const zrSeatGrad = (function () {
    const ts = [0, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 1];
    const parts = [];
    for (let i = 0; i < ts.length; i++) {
      const a = (0.95 * ts[i] * ts[i]).toFixed(3);   // 顶部斜率 0 → 起点没有硬边；越往下越实
      parts.push('rgba(' + baseRgbEarly[0] + ',' + baseRgbEarly[1] + ',' + baseRgbEarly[2] + ',' + a + ') ' + Math.round(ts[i] * 100) + '%');
    }
    return 'linear-gradient(180deg,' + parts.join(',') + ')';
  })();
  const zrSeatCss = 'html[data-zr-state="session"] [data-composer-seat]{background-image:' + zrSeatGrad + ' !important;}'
    + 'html[data-zr-state="empty"] [data-composer-seat]{background-image:none !important;}';
  const blendMode = o.scheme === 'light' ? 'normal' : 'lighten';
  const blendCss = (isImageBg && isTexture && blendMode !== 'normal') ? ('mix-blend-mode:' + blendMode + ' !important;') : '';
  // 反相只用于「同一张图顶两个方案」的兜底（缺浅色图 / 缺深色图）：反相后极性正好相反。
  const invertCss = (o.bgInvert && isTexture) ? 'filter:invert(1);' : '';
  // 照片路径可能被限幅（L1b）：滑块 100% 时实际不透明度 = min(0.7, 解出的上限)。
  const capMax = (typeof o.photoCap === 'number') ? Math.min(PHOTO_CAP_MAX, o.photoCap) : PHOTO_CAP_MAX;
  const imgOpacity = +(vis * capMax).toFixed(3);
  // 淡化：另加一层垂直渐隐遮罩做出「边缘化开」。
  //   底部收口（2026-11-29 改）——原来是两段线性：`#000 → (100%-320px) → 透明 (100%-60px)`。
  //   线性渐变在**两个端点都有斜率突变**，压在照片上就是一条看得见的横带；而终点 60px 又低于
  //   宿主 composerSeat 的顶部，照片还留 ~40% 不透明度撞上宿主那条「36px 就铺满」的陡梯
  //   （宿主 CSS 原文：`linear-gradient(180deg, color-mix(…0%…) 0px, var(--dsw-alias-bg-base) 36px)`
  //   + `position:sticky; z-index:9`），于是座位区上方多出一道硬边。
  //   现在：① 改成 S 形（smoothstep，两端斜率都为 0）；② 终点抬到离底 190px
  //   （> 实测座位高约 170px），照片在座位区之前就淡完，座位底下是纯底色，没有交界。
  //   `淡化` 与 `全幅` 的区别改成整体压低到 0.55，不再靠中段那个 45% 的折点（折点本身也会显形）。
  //   过渡区位置（2026-11-29 第五版，终版结论）：不再由插件画底部遮罩。
  //   用户连看三版后的反馈链是：① 分界线明显 → ② 实色块太高 → ③ 过渡带位置对了但「交界线还是明显」。
  //   根因在于**两层各自带渐变**：遮罩的 alpha 曲线 × 座位自己的底色曲线，两者相乘会在某个位置
  //   出现曲率的突变，人眼就把它读成一条线。玻璃模式之所以好看，正是因为它根本没有遮罩层
  //   （用户原话：「侧边栏有透明度的时候，底部也有这个过渡，比这个效果好很多」）。
  //   所以：`全幅` 一律不加遮罩 —— 底部过渡只由宿主座位那条渐变负责（下方已改成真 S 形）；
  //        `淡化` 才保留遮罩（顾名思义就该有边缘渐隐）。
  const isEmpty = o.empty === true;
  const seatTop = (typeof o.seatPx === 'number' && o.seatPx > 60) ? Math.round(o.seatPx) : 190;
  const ZR_FADE_TO = 8;
  const ZR_FADE_FROM = seatTop + 40;
  const zrMaskFor = function (mul) {
    const span = ZR_FADE_FROM - ZR_FADE_TO;
    const ts = [0, 0.18, 0.36, 0.54, 0.7, 0.84, 0.94, 1];
    const parts = [];
    for (let i = 0; i < ts.length; i++) {
      const s = 3 * ts[i] * ts[i] - 2 * ts[i] * ts[i] * ts[i];   // smoothstep：两端导数为 0
      const a = (1 - s) * mul;
      const d = Math.round(ZR_FADE_FROM - span * ts[i]);
      parts.push('rgba(0,0,0,' + (Math.round(a * 1000) / 1000) + ') calc(100% - ' + d + 'px)');
    }
    return 'linear-gradient(180deg,#000 0%,' + parts.join(',') + ')';
  };
  const maskVal = bgStyle === 'fade' ? zrMaskFor(0.55) : 'none';
  const fadeMask = maskVal === 'none' ? '' : ('-webkit-mask-image:' + maskVal + ' !important;mask-image:' + maskVal + ' !important;');
  const mainSel = ':is([class*="_centerCol"],[class*="_mainPanel"],div:has(> [data-slot="main"]))';
  // 语义锚点兜底：真机实测 `[data-slot="main"]` 是 `_mainPanel` 的子节点且 display:contents（0×0，不能上色），
  // 只能 `:has(> …)` 反选回上色盒子；`_centerCol` 在它外面一层，没有等价锚点，所以三者并存于 `:is()`。
  // 用 `:is()` 而不是逗号列表：`:is()` 是宽容列表，老宿主不认 `:has()` 时只丢那一条分支，
  // 类名兜底仍然生效（逗号列表里一条无效会让整条规则作废）。
  const hiddenInEmpty = function (sel) {
    return 'html[data-zr-state="empty"][data-zr-bg-empty="0"] ' + sel + '::before,'
      + 'html[data-zr-state="session"][data-zr-bg-session="0"] ' + sel + '::before{display:none !important;}';
  };
  // ⚠️ 照片层只能铺一层，且必须铺在**最内层**那栏上。
  //    mainSel 同时匹配 `_centerCol` 与它的子元素 `_mainPanel`（真机实测两者矩形完全相同）。
  //    ① 两层各刷一张 → 复合 0.91，面板写 36% 实际渲染 59%，遮罩也乘了两遍；
  //    ② 只在外层刷 → 内层子元素画在外层 ::before 之上，它的底色把照片整块盖死
  //       （2026-11-29 真机坐实：设了底图但「不可见」，我第一版就栽在这里）。
  //    正确做法：两层都保留底色（换透明会留缝），`::before` 只挂最内层——
  //    最内层最后绘制、压在其它层之上，一定看得见；且只有一处，不叠。
  //    玻璃分支早就是这么分的（见下方「蒙层只能上在最外层那一栏」），非玻璃分支之前漏了。
  //    用 `:not(:has(mainSel))` 取「没有同类后代」的那个 = 最内层，宿主换层序也自洽。
  const innerSel = mainSel + ':not(:has(' + mainSel + '))';
  // 状态联动 S1（2026-12-03）：把不透明度拆成「基准值 × 呼吸系数」。
  // --zr-live-base 由本规则写入（每套主题/可见度不同），--zr-live-amp 由
  // html[data-zr-live="run"] 上的 keyframes 动画插值（见 14-live-state.js 的 @property）。
  // --zr-live-amp-low 是**振幅下限**，按素材类型给：线稿纹理 0.30、照片 0.90。
  // 为什么必须分档：纹理线条对底色只有 ~33 级，乘 0.595 不透明度后约 19 级；
  // 0.92 只摆 1.6 级、0.62 摆 7.4 级，真机上都被判「感觉不到」——
  // 最终由用户在真机 A/B（0.62 / 0.45 / 0.30）选定 0.30，摆动约 13.7 级。
  // 这样呼吸只动自定义属性，不动 opacity 声明本身，因此**不需要**新增 !important
  // （!important 声明会压过动画，见 CSS Animations 规范）。
  const liveLow = isTexture ? 0.3 : 0.9;
  const photoDecl = 'content:"" !important;' + blendCss + 'position:absolute !important;inset:0 !important;background-image:url("' + cssUrl(bgUrl) + '") !important;background-size:cover !important;background-position:50% 50% !important;background-repeat:no-repeat !important;--zr-live-base:' + imgOpacity + ';--zr-live-amp-low:' + liveLow + ';opacity:calc(var(--zr-live-base,0) * var(--zr-live-amp,1) * (1 - var(--zr-live-press,0))) !important;' + invertCss + fadeMask + 'pointer-events:none !important;z-index:0 !important;';
  const mainRules = function (sel) {
    return sel + '{background-color:var(--dsw-alias-bg-base) !important;background-image:none !important;position:relative !important;isolation:isolate !important;}'
      + innerSel + '::before{' + photoDecl + '}'
      + sel + ' [class*="_root"]{background-color:transparent !important;}'
      + zrSeatCss
      // 状态联动 S1：只在 html[data-zr-live="run"] 时挂动画。
      // 选择器必须由这里给（innerSel 是本函数知道的），keyframes 在 14-live-state.js。
      // 4.2s 一个来回：3.2s 在真机上显得忙，而振幅已经加大。
      + 'html[data-zr-live="run"] ' + innerSel + '::before{animation:zr-live-breathe 4.2s ease-in-out infinite alternate;}'
      // 注意力仲裁：环境心跳（L1）让位给更高的注意力（队列 / 压力 / 危险权限 / 断线），
      // 否则底纹呼吸与操作提示同时动。data-zr-attn 由 14-live-state 的 zrAttention 写入。
      + 'html[data-zr-live="run"][data-zr-attn]:not([data-zr-attn="run"]) ' + innerSel + '::before{animation:none;}'
      + hiddenInEmpty(sel);
  };
  const glass = (typeof o.glass === 'number') ? Math.max(0, Math.min(100, o.glass)) : 0;
  if (glass <= 0) return mainRules(mainSel);
  // ⚠️ **底图缺失时不能走玻璃分支**（2026-12-01 真机坐实）。
  // 玻璃的语义是「透出底图」；没有底图时，玻璃分支会：
  //   ① 给 appFrame 铺一条空 url 的 background-image；
  //   ② 把 mainSel 刷成 transparent、只给 _centerCol 留一层半透明底色；
  //   ⇒ 主栏实际渲染成**全透明**（真机读数 background-color: rgba(0,0,0,0)），
  //     连主题底色都没了 —— 比「底图没显示」更严重，界面直接露白。
  // 触发条件：pref 说有底图（source=image + key），但 **IndexedDB 里那张图不在**。
  //   换 origin（web profile 换端口 / 换浏览器 / 清站点数据）就会这样 ——
  //   pref 能从服务端镜像恢复，**图字节只在浏览器的 IndexedDB 里，恢复不了**。
  // 所以这里必须退到安全态：主题底色照常（mainRules），玻璃这轮不生效。
  // 用户侧的提示由 zrBgMissingHint 负责（不能只在诊断日志里记一笔就完事）。
  if (!bgUrl) return mainRules(mainSel);
  // ── 玻璃模式（0.7.1）────────────────────────────────────────────────────────
  // 层契约：L0 _frame 自身 background 承载底图（唯一一层，天生在 columns 之下）；
  //         L1 各列填充退透明；L2 侧栏 rgba + 静态高光；L3 标题条不动（WCO 按钮取色不变）。
  // 真机事实（用户 DevTools 实测 + 隔离宿主读数）：侧栏有**两个**元素在刷底色——
  //   `_<hash>_sidebarCol`（280×1031）与内层 `wtg9ga_root`（280×1031，同为 rgb(27,25,21)）。
  // 中间还夹着 `div[data-slot=sidebar]`（display:contents），所以清内层必须用**后代**选择器。
  // ⚠️ sideSel 必须是单个复合选择器（:is 包起来）：之前写成逗号列表再拼接，
  //    `html ` 前缀与后面的 ` [class*="_root"]` 都只作用到最后一段，等于没生效。
  const sideSel = ':is([class*="sidebarCol" i],[class*="sidebarSurface" i])';
  const floor = (typeof o.glassFloor === 'number') ? Math.min(0.9, Math.max(0.05, o.glassFloor)) : GLASS_FLOOR_FALLBACK;
  // 可见度在这里就折进侧栏底色（0.7.10）：侧栏保留量 = vis × g × (1−floor)。
  // 下面所有派生档位都从 glassAlpha 长出来，因此自动带上同一个 vis 因子 ——
  // 这条链是「可见度一改，侧栏/卡片/气泡/斑马纹一起变」的唯一实现点，别再各自乘一遍。
  const glassAlpha = zrGlassBaseAlpha(glass, floor, vis);
  const baseRgb = parseHexColor(tokens['--dsw-alias-bg-base']) || [0, 0, 0];
  // 左右栏的遮罩档（2026-12-14 最终口径）：
  //
  // 之前左右栏取 glassAlpha，而 glassAlpha 受「照片档地板 floor=0.7」约束 ——
  // 门禁 ⑤（sideKeep ≤ 1−floor）要求 alpha ≥ 0.7，于是 glass=61 时 alpha 高达 0.84，
  // 只剩约 16% 的图透出来。压在深色底图上就等于**完全看不见底图**（用户：「全不透底，是全实」）。
  // 中间改用 min(glassAlpha, 1−imgOpacity) 也只是到 0.686，仍然几乎不透。
  //
  // 所以左右栏不再走「地板公式」，改为**由滑块直接线性控制透光**：
  //   alpha = 1 − (glass/100) × vis × 1.35，钳到 [0.12, 1]
  // 语义与 UI 一致（滑块越大越透），vis=0（关掉底图）时回落到 1（不透）。
  // 可读性不再靠「压暗底色」保证，而是靠 blur：模糊抹平高频后，文字与背景的局部对比仍在
  // （A/B 实测 alpha 0.30 + blur 14px 时卡片文字依然清晰）。
  // ⚠️ 必须定义在这里（glassAlpha 之后、各栏规则之前）：放到 return 前会 TDZ 报错，
  //    而且 applyTokens 会整个抛穿、样式表根本不写（verify:glass-layer 报「抓不到 tokens 表」）。
  // ⚠️ 浅色要给更高的下限（2026-12-14，用户实拍浅色模式「左侧栏文字看不清」）：
  // 深色下照片通常偏暗、白字压上去对比够，所以可以放到 0.12 让玻璃尽量通透；
  // 浅色下照片多是亮的（天空、雪山），深色正文压在亮照片上局部对比直接不够
  // —— 实测侧栏条目文字发灰。
  // 所以下限按明暗分档：深色 0.12（尽量透）、浅色 0.55（保住可读）。
  // 上界仍是滑块线性控制，浅色用户想要更透可以继续拉滑块，但不会低于 0.55。
  // 2026-12-14：浅色下限 0.62 → 0.45。
  // 0.62 虽然保住了可读，但它把滑块**卡死**了：用户拉「侧栏通透度」时两栏纹丝不动，
  // 被当成「左右不同步」（实测两栏 alpha 完全相同，是都不动）。
  // 所以放开到 0.45 让滑块有可见效果：可读性靠遮罩那层底色承担。
  // （曾试过给侧栏/右栏文字加 text-shadow 补偿，用户明确要求去掉 → 已删。）
  const sideMinAlpha = o.scheme === 'light' ? 0.45 : 0.12;
  const paneAlpha = +Math.max(sideMinAlpha, Math.min(1, 1 - (glass / 100) * vis * 1.35)).toFixed(3);
  // 右栏遮罩档 = 与左栏同档。
  //
  // 曾经这里乘过 0.72 做「观感补偿」——那是在**误以为**右栏只有一层的前提下，为了让右栏
  // 看着更透而硬降一档。后来遍历右栏子树才发现真因：选择器 `[class*="_pane"]` 把
  // `_panel` / `_panelBody` 也命中了（`_panel` 内部含 `_pane` 子串），
  // 于是 panel + panelBody + pane **三层各叠一次 alpha**，复合后远实于左栏。
  // 选择器收窄成 `:is([class*="_pane "],[class$="_pane"])` 之后右栏只剩一层，
  // 补偿也就不需要了——两栏回到同一档（浅色 0.45 / 深色 0.12，均由滑块线性控制）。
  // 保留独立变量名，便于日后真要单独微调右栏时不必再动结构。
  // ⚠️ 必须定义在 paneAlpha **之后**（TDZ：放到前面会让 applyTokens 整个抛穿、
  //    样式表根本不写，verify:glass-layer 报「抓不到 tokens 表」——本轮又踩了一次）。
  const rightAlpha = paneAlpha;
  // 底部渐隐已去掉（用户明确说「那条过渡色带很讨厌」）：图直接铺到底边。
  // 之前加它是为了盖住「图 → composer 实心区」的接缝，但那条 320px 的渐变在照片上本身就是一条明显的色带，
  // 比接缝更碍眼。若以后又出现硬接缝，用更短的一段（≤80px）而不是 320px。
  // ⚠️ `_frame` 在宿主里**不唯一**：真机 dump 显示同一页面有 mP3x-q_frame(1970×1071，真 AppFrame)、
  // nV4vHZW_frame(1684×11379 的滚动容器)、以及一堆 240×131 的卡片。把图铺到 `[class*="_frame"]` 上，
  // 那一万多像素高的容器一 cover 就是「无限放大 + 色块 + 和侧栏错位」。
  // 按 skins ADR-0009 的结构化锚定：直接子元素里有 sidebarCol 的才是 AppFrame。
  const appFrame = '[class*="_frame"]:has(> [class*="sidebarCol" i])';
  // 内容面的半透明：滑块不只作用于侧栏，内容面也按面积分档跟着透（档位表见下方）。
  // 浮层 / 菜单 / 代码块 / 输入框一律不动。
  // 滑块 0 时根本不走这条分支（早返回原实现），所以「不透明 = 原先效果」是代码级保证。
  const layer1Rgb = parseHexColor(tokens['--dsw-alias-bg-layer-1']);
  const layer2Rgb = parseHexColor(tokens['--dsw-alias-bg-layer-2']);
  const layer1Alpha = +(1 - (1 - glassAlpha) * 0.55).toFixed(3);
  const layer2Alpha = +(1 - (1 - glassAlpha) * 0.35).toFixed(3);
  // 卡片/气泡：宿主这两个面不读 layer-1/2（实测三档都是固定 rgb），只能按元素直接改。
  const cardAlpha = +Math.max(0.35, 1 - (1 - glassAlpha) * 1.15).toFixed(3);
  // 小面积控件的 α（面积越小越实）。hover/active 令牌、标签、按钮、会话行、右栏工具条都用这一档。
  const smallAlpha = +Math.max(0.55, 1 - (1 - glassAlpha) * 0.40).toFixed(3);  // 侧栏的悬停/选中态确实读这两个令牌（实测选中行 = --dsw-alias-interactive-bg-hover #271f1c，
  // 悬停态同源），所以直接把它们也换成带 α 的 rgba；「新会话」按钮不读令牌，单独按元素处理。
  const hoverRgb = parseHexColor(tokens['--dsw-alias-interactive-bg-hover']);
  const activeRgb = parseHexColor(tokens['--dsw-alias-interactive-bg-active']);
  const hoverCss = (hoverRgb && activeRgb)
    ? '--dsw-alias-interactive-bg-hover:rgba(' + hoverRgb[0] + ',' + hoverRgb[1] + ',' + hoverRgb[2] + ',' + smallAlpha + ') !important;'
      + '--dsw-alias-interactive-bg-active:rgba(' + activeRgb[0] + ',' + activeRgb[1] + ',' + activeRgb[2] + ',' + smallAlpha + ') !important;'
    : '';
  // 玻璃面生成器：底色（半透明）叠在与视口对齐的固定图上，attachment:fixed 让每块面与整窗图同取景。
  //
  // 为什么写死 fixed（2026-12-01 定）：这个取值曾做成开关（pref.bgFixed），允许切到 scroll
  // 省掉光栅化开销。真机实测的结论是**不要这个开关**：
  //   · 省下的量：真客户端 RasterTask 少 21%~48%（CDP Tracing，见 docs/audit-2026-11-30.md · A.6），
  //     但用户真机滚动「感知不到差别」；
  //   · 换来的代价：scroll 让每个面按**自己**的盒子取景，于是对话卡片、表格斑马纹里的图
  //     与主栏底图明显错位 —— 一眼可见。
  // 收益不可感知、代价一眼可见 ⇒ 固定用 fixed。量具（Tracing 脚本与报告）留着，别撤。
  //
  // ⚠️ 若将来又要动这里：先想清楚「少一次光栅化」值多少，再看接缝能不能接受。
  //   实测路径在 scripts/measure-glass-raster.mjs（合成页）与 measure-glass-raster-real.mjs（真客户端）。
  const attach = 'fixed';
  // ── 按面积分档（2026-11-29 定）────────────────────────────────────────────
  // 透明度的「观感一致」不只看 α，还看面积：同样 α 下，小控件会直接暴露它正下方那一小块照片，
  // 相邻两块一旦压到不同的亮度（天空 vs 山脊）就显得一亮一暗。所以面积越小越实：
  //
  //   | 档位 | 系数 k（α = 1 − (1 − α_侧栏)×k） | 62% 时 | 适用 |
  //   |------|-----------------------------------|--------|------|
  //   | 大   | 1.00                              | 0.73   | 侧栏本体 |
  //   | 中   | 1.15                              | 0.69   | 卡片、气泡、横幅、卡片眉头 |
  //   | 小   | 0.40（下限 0.55）                  | 0.89   | 标签容器/滑块/按钮、新会话、会话行、右栏工具条 |
  // 斑马纹比小控件更透一档：它是「条纹」不是「面」，要能看见底图、又要能与奇数行区分。
  const zebraAlpha = +Math.max(0.25, 1 - (1 - glassAlpha) * 1.60).toFixed(3);
  // ⚠️ 上面这几档全部由 (1 − glassAlpha) 长出，而 glassAlpha 已折过 vis（见上面的注释）：
  //    保留量 = k × (1 − glassAlpha) = k × vis × g × (1 − floor)。所以可见度一改，这些面
  //    跟着一起变淡 —— 这正是 0.7.10 之前缺的那一环（当时每个面都自铺一张 100% 的 url 图，
  //    可见度 0 时主栏已经纯色，卡片和气泡里的底图还在）。别再单独乘 vis，否则双乘。
  //    max() 是「面积越小越实」的实度下限，只在高保留量端起作用，不会把低可见度撑回去。
  // 表头比斑马纹更实一档：它要能和紧邻的偶数行区分开（同档时表头与首行看起来是一块）。
  const thAlpha = +Math.max(0.45, 1 - (1 - glassAlpha) * 1.20).toFixed(3);
  // 选中态专用：容器与按钮用同一个 surfRule 时两者像素级相同，选中就只剩字色/字重变化
  // （用户实测「底色无变化」）。这里在玻璃面上再叠一层品牌色微染（brand 16%），
  // 让选中块自己亮起来——继承我们既有的「选中用品牌色」语义，而不是引入新色。
  const brandRgb = parseHexColor(tokens['--dsw-alias-brand-primary']) || [209, 60, 60];
  const surfRuleTinted = function (sel, alpha, tintAlpha) {
    const a = (typeof alpha === 'number') ? alpha : cardAlpha;
    const tint = 'rgba(' + (layer2Rgb ? layer2Rgb.join(',') : '0,0,0') + ',' + a + ')';
    const brand = 'rgba(' + brandRgb[0] + ',' + brandRgb[1] + ',' + brandRgb[2] + ',' + tintAlpha + ')';
    return 'html ' + sel + '{background-color:transparent !important;'
      + 'background-image:linear-gradient(' + brand + ',' + brand + '),'
      + 'linear-gradient(' + tint + ',' + tint + '),url("' + cssUrl(bgUrl) + '") !important;'
      + 'background-attachment:' + attach + ',' + attach + ',' + attach + ' !important;background-size:cover,cover,cover !important;'
      + 'background-position:50% 50%,50% 50%,50% 50% !important;background-repeat:no-repeat,no-repeat,no-repeat !important;}';
  };
  const surfRule = function (sel, alpha) {
    const a = (typeof alpha === 'number') ? alpha : cardAlpha;
    const tint = 'rgba(' + (layer2Rgb ? layer2Rgb.join(',') : '0,0,0') + ',' + a + ')';
    return 'html ' + sel + '{background-color:transparent !important;'
      + 'background-image:linear-gradient(' + tint + ',' + tint + '),url("' + cssUrl(bgUrl) + '") !important;'
      + 'background-attachment:' + attach + ',' + attach + ' !important;background-size:cover,cover !important;'
      + 'background-position:50% 50%,50% 50% !important;background-repeat:no-repeat,no-repeat !important;}';
  };
  const surfacesCss = (layer1Rgb && layer2Rgb)
    // 宿主管自己有一条 [style*="--dsw-alias-"], [style*="--dsw-font-"]{… !important}，
    // 专门给带内联令牌的元素（body）重刷 token；属性选择器 (0,1,0) 会压过 html body (0,0,2)，
    // 所以这里必须再抬高一级：html body[style*="--dsw-alias-"] (0,1,2)。
    ? 'html,html body,html body[style*="--dsw-alias-"]{'
      + '--dsw-alias-bg-layer-1:rgba(' + layer1Rgb[0] + ',' + layer1Rgb[1] + ',' + layer1Rgb[2] + ',' + layer1Alpha + ') !important;'
      + '--dsw-alias-bg-layer-2:rgba(' + layer2Rgb[0] + ',' + layer2Rgb[1] + ',' + layer2Rgb[2] + ',' + layer2Alpha + ') !important;'
      + hoverCss + '}'
      // ── 真正的「玻璃面」──────────────────────────────────────────────────
      // 只把 background-color 换 rgba 是看不出效果的：这些面下方是主栏那层 0.753 蒙层，
      // 图只剩 25%，再乘 0.69 只剩 ~7% ——用户反馈「气泡和卡片头没有透明度」就是这个原因。
      // 所以让每个面自己铺一张**与视口对齐的固定图**，再压一层半透明底色：
      //   linear-gradient(底色@α) 叠在 url(图) 上，attachment:fixed 保证与整窗图同一取景，接缝不错位。
      // ⚠️ 排除浮层/弹窗内部（2026-12-14，用户实拍设置页「账号卡片为什么也是图像底」）：
      // 这条通用规则会给**所有**含 `_card` 的元素铺底图，本意是对话里的卡片/代码块在玻璃下也透底图。
      // 但设置面板这类浮层自己也用 `_card` 命名，于是账号卡片被铺上了照片 —— 浮层里出现图底
      // 既不符合"浮层该有自己的实底"的直觉，也让设置页读起来很乱。
      // 所以把 `[role="dialog"]` 与常见浮层容器内的卡片排除掉。
      // ⚠️ 还要排除宿主启动画面（2026-12-16 用户实拍「转圈的方块底色被填充了图片」）：
      //   宿主 web 启动页的根节点带 `[data-dsh-boot]`，里面的卡片 CSS Modules 类名是
      //   `_card_so0he_24`，同样含 `_card`。主题插件 apply 之后、其余插件还没全部 active 时，
      //   启动 DOM 仍在页面上，这条通用规则会给它铺上半透明底色 + 底图，圆角再把它们裁成
      //   「转圈的方块」。`[data-dsh-boot]` 是宿主写在根上的稳定标记（不随 hash 变），排除其子树。
      + surfRule('[class*="_card"]:not([data-composer-seat] *):not([role="dialog"] *):not([class*="_overlay"] *):not([data-dsh-boot] *)')

      // ⚠ 必须排掉 role="tooltip"：宿主的提示气泡类名是 `._bubble_gm1ra_1`（(role=tooltip,
      //   背景 var(--dsw-alias-tooltip-bg)、字 var(--dsw-alias-tooltip-label)），与聊天气泡
      //   `._bubble_1sgyj_1` 共用 `_bubble` 前缀。2026-12-06 真机取证：这条规则把气泡底换成
      //   「半透明底色 + 底图」后，深色主题里白字还压得住，**浅色主题直接变成白字压浅底**
      //   （实测浅色截图里气泡没有底色、白字浮在侧栏上）。按 role 排除，聊天气泡不受影响。
      + surfRule('[class*="_bubble"]:not([role="tooltip"])')
      + surfRule('[class*="bannerWrap"]')
      // 卡片眉头：真机 DOM 是 `._bannerWrap_<hash>_<n> > div[data-code-block-banner="true"]`（旧命名），
      // 宿主 0.3.0-rc.5 起类名是 `<hash>_bannerWrap` / `<hash>_header`，属性不变。
      // 外层 bannerWrap 透了不等于它透——内层 header 自己还刷一层底色。用 data 属性锚定（比 hash 类名稳）。
      + surfRule('[data-code-block-banner="true"]')
      // 「已编辑 N 个文件」这类卡片：眉头是卡片内部的 header 类，没有上面那个 data 属性，
      // 所以按「卡片内的 header」兜一层（限定在 _card 里，避免误伤别处的 header）。
      // 片段用 `_header`（不带尾下划线）：旧命名 `_header_<hash>_<n>` 含这段，0.3.0-rc.5 的
      // `<hash>_header` 也含这段；带尾下划线只命中旧命名，2026-12-25 实测在线命中 0。
      // 同样排除浮层：账号卡片里「头像 + 名字 + 余额」那一条就是 `_card` 的 header，
      // 只排卡片本身不够 —— 用户实拍时卡片已变实色，但头像那条仍是图底（2026-12-14）。
      + surfRule('[class*="_card"] [class*="_header"]:not([role="dialog"] *):not([class*="_overlay"] *):not([data-dsh-boot] *)')
      // 兜底：卡片里的「眉头」不一定是 `_header` 命名（「已编辑 N 个文件」那张卡就取不到类名）。
      // 结构上它总是卡片的第一个子元素，所以再补一条「卡片首个子元素」——限定在卡片内、只影响首元素，
      // 比「卡片内所有子元素」安全得多。
      // 启动页卡片的首个子元素是 HARNESS 字标（`_wordmark_so0he_31`），同样不能铺底图——否则字标
      // 自己那一小块会再叠一层，出现截图中字标背后比卡片更亮/更暗的一条。启动态整棵子树一并排除。
      + surfRule('[class*="_card"] > :first-child:not([role="dialog"] *):not([class*="_overlay"] *):not([data-dsh-boot] *)')
      // 右侧栏快捷导航（0.7.28 起）：已从右缘浮动竖条迁入会话标题工具条行内
      // （30-quicknav.js 的 dsh-rqn-rail，挂 conversation.session.header.utilities）。
      // 它不再有自己的一块底——图标按钮透明、悬停只亮宿主 interactive-bg-hover；
      // 旧的「竖条与侧栏同档透明」「提示气泡从竖条底色派生」两条规则随之删除，
      // 提示与错误气泡改用宿主 tooltip / layer 令牌，不再依赖这里的玻璃计算。
      // 分段标签（「任务 / 定时」这类）：容器 `xxx_tabs` + 选中滑块 `xxx_indicator`，
      // 两者各自刷底色，只改容器会留下一个实色滑块。给两者都铺底图。
      // ⚠️ 2026-12-14：去掉 `_tabs` 容器的底图（用户实拍「那个 tab 导航条好像有底色」）。
      // 顶栏的 tab 导航（对话/轨迹/画廊…，宿主类名 `an3WzG_tabs`）也被这条命中，
      // 于是整条导航被铺了一层半透明底 + 底图，与「原版默认顶栏」的干净观感不符。
      // 容器不再铺底；下面几条只留选中/悬停态（`_indicator`、`[aria-selected]`、`:hover`）。
      + surfRule('[class*="_indicator"]', smallAlpha)
      // 标签的按钮本身（`_pill_` / `_tab_` / `_interactive_`）在选中与悬停时也会自己刷底色，
      // 只处理容器+滑块会留下一个实色按钮。这里只命中「选中」与「悬停」两态，未选中态保持透明。
      + surfRuleTinted('[class*="_tabs"] [aria-selected="true"]', smallAlpha, 0.16)
      + surfRule('[class*="_tabs"] button:hover', smallAlpha)
      // 「任务 / 定时」这组的**外层包裹**是 dsh-st 插件自己的 `.dsh-st-shell-tabs-wrap`
      // （内联只有 --dsh-st-tab-count，底色来自它的样式表），和内层 `_tabs` 是两个不同实现，
      // 所以只改 `_tabs` 时上面那组仍然是实底——用户实拍里上下两组不一致就是这个。
      + surfRule('[class*="shell-tabs-wrap"]', smallAlpha)
      + surfRule('[class*="shell-segmented"]', smallAlpha)
      // 真机 dump 定案：包裹层已被我们改成透明+底图，但内层 `_tabs_...dsh-st-shell-segmented-tabs`
      // 仍报 rgba(26,21,36,0.863)、且没有 background-image —— 说明插件的规则特异性高于我们的
      // `html [class*="_tabs"]`（0,1,1），我们的声明整条没生效。加上包裹层前缀凑到 (0,2,1) 才压得住。
      // 另外：它自带的 0.863 叠在侧栏 0.73 上复合 ≈0.965，看起来就是实底，这也是「没透」的算术原因。
      + surfRule('[class*="shell-tabs-wrap"] [class*="_tabs"]', smallAlpha)
      // markdown 表格斑马纹：宿主/我们的基础规则把它刷成 var(--dsw-alias-bg-layer-1)，
      // 玻璃模式下那只是「半透明色叠在蒙层上」，看着仍是实底。这里让偶数行也自铺对齐底图，
      // 并给一个更低的下限 alpha（条纹要能看见，又不能盖住底图）。
      + ZR_MDC + ' thead th{background-color:transparent !important;'
        + 'background-image:linear-gradient(' + 'rgba(' + layer1Rgb.join(',') + ',' + thAlpha + ')' + ',' + 'rgba(' + layer1Rgb.join(',') + ',' + thAlpha + ')' + '),url("' + cssUrl(bgUrl) + '") !important;'
        + 'background-attachment:' + attach + ',' + attach + ' !important;background-size:cover,cover !important;'
        + 'background-position:50% 50%,50% 50% !important;background-repeat:no-repeat,no-repeat !important;}'
      + ZR_MDC + ' tbody tr:nth-child(even){background-color:transparent !important;'
        + 'background-image:linear-gradient(' + 'rgba(' + layer1Rgb.join(',') + ',' + zebraAlpha + ')' + ',' + 'rgba(' + layer1Rgb.join(',') + ',' + zebraAlpha + ')' + '),url("' + cssUrl(bgUrl) + '") !important;'
        + 'background-attachment:' + attach + ',' + attach + ' !important;background-size:cover,cover !important;'
        + 'background-position:50% 50%,50% 50% !important;background-repeat:no-repeat,no-repeat !important;}'
      // 「新会话」按钮（`*_newSession`）也不读令牌，实测固定 rgb(36,27,24)。这里不用纯 rgba——
      // 它下面只有侧栏 27% 的图，再用 0.65 一乘只剩 ~9%，肉眼看不出，所以同样走 surfRule 自铺底图。
      + surfRule('[class*="_newSession"]', smallAlpha)
      // 侧栏会话行的悬停/选中：状态切换只加一个类，所以按类名命中后同样自铺底图。
      + surfRule(':is([class*="sessionRow"]:hover, [class*="sessionRow"][class*="selected"])', smallAlpha)
      // 右侧栏：把 pane 的实底降到 85% 不透明度，让底图隐约透出、文字仍清楚。
      // 只作用于右栏内的 pane，且不动编辑器/终端本身（它们有自己的底色）。
      //
      // ⚠️ 2026-12-14 修（用户实拍「右侧边栏白底，与周围的米色主题不搭」）：
      // 这条规则原来在浅色下**写死**宿主旧版那张纸 rgb(240,241,234)。旧宿主的 pane 确实写死了那个色，
      // 所以当时「同色降到 85%」是对的；但新宿主已经改成
      //   `.tabHost:not(.float), .emptyTabHost{ background: var(--dsw-alias-bg-base) }`
      // —— 底色跟着主题走。此时再写字死的白纸，就等于**给右栏强行刷一层比主题更亮的色**：
      // 用户那套自定义主题 bg-base = #ebe5d5，而这里刷的是 #f0f1ea，整块右栏白一截。
      // 这也是宿主改名适配（片段从 `_pane_` 变成 `_pane`）之后才暴露的：旧片段在新宿主里匹配不到，
      // 规则长期是死的，一修好片段就「复活」成白块。
      // 现在两个明暗分支都取**当前主题的 bg-base**，与宿主完全同源；深色分支仍补正文/边框 token
      // （只换底不换字会出现「黑底黑字」；浅色下宿主本来就用主题墨色，不需要额外指定）。
      //
      // ⚠️ 2026-12-14 第二次修（用户补报关键条件：「只在左侧栏开透明度的情况下出现」）：
      // 原来这里用 **0.85 的独立实度**（`zrFoldVisAlpha(0.85, vis)`），而左栏与中间内容区用的是
      // `glassAlpha`（玻璃对照片底图实测约 0.7x）。0.85 比它们都**更实**，于是右栏在玻璃模式里
      // ⚠️ 2026-12-14 第十一次修（用户：「实色已不存在，但开关右栏时有透明底一闪而过」）：
      // 上一版按 `data-rightbar-collapsed` 把底色切成 transparent。问题是那个状态属性**在动画开始就挂上**，
      // 而宿主 `rightbarCol` 是 `overflow:visible`，pane 的宽度在整个收起动画里还停在 569 ——
      // 于是「底已经透明、内容还在」的一瞬间被看见了，就是那道闪现。
      // 根因不是颜色，是**宽度没有跟着容器收缩**。
      // 修法：底色一律 rgba（不切透明度，就不存在「透明的那一帧」），
      // 同时给 pane 加 `max-width:100%;min-width:0`，让它永远不超过 rightbarCol 宽度 ——
      // 收起时容器宽 0 → pane 跟着 0 → 内容和衬底一起消失，没有中间态。
      + 'html [data-rightbar-col] :is([class*="_pane "],[class$="_pane"]):not([class*="_paneBody"]),'
      + 'html [data-rightbar-col] [class*="_emptyTabHost"]{background-color:rgba(' + baseRgb.join(',') + ',' + rightAlpha + ') !important;'
      + 'max-width:100%;min-width:0;}'
      // ⚠️ 2026-12-14 第五次修：这里**不要**给 `[data-rightbar-col]` 加蒙层。
      // 第三次修时我加过一条 `rgba(base, glassAlpha)`，结果它在照片底图上变成一块**深色半透明**，
      // 反而成了新的「实色条」（用户刷新后实拍：右侧是深色实心块，与左侧照片不连续）。
      // 根本原因在别处：宿主布局给右侧栏预留了宽度，右栏收起时那块没有元素覆盖，
      // 直接露出 body —— 所以修法是让 **body 铺底图**（见下面那条），那块自然与左侧连续，
      // 而右栏列本身必须保持**透明**，不能盖任何蒙层。
    : '';
  // ── 侧栏真磨砂（2026-11-30，借 dsh-ui-appearance；见 docs/report-ui-appearance-glass-borrowing-2026-11-30.md）──
  // ① `backdrop-filter` 只许挂 `::before`，不许挂容器本体：挂本体时该元素立刻成为
  //    `position: fixed` 后代的包含块（浮层错位），同时成为 CSS Backdrop Root
  //    （把超出元素边界的浮层 backdrop 裁成 0px）。伪元素没有后代，这两个坑都不存在。
  // ② 代价：子层必须先提升为定位元素，否则它们按普通流绘制在 `::before` **之下**，
  //    会被自己这层糊掉。宿主把侧栏内容包在 `div[data-slot=sidebar]{display:contents}` 里，
  //    所以 `> :not([data-slot])` 与 `> [data-slot] > *` 两条必须一起写（穿透 display:contents）。
  // ③ 只对**照片**底图开：纹理是极淡线稿，糊了看不出，只白付一遍整窗光栅。
  //    ⚠️ 2026-11-30 修：这条曾经写成「只要底图来源是图片就开」，于是**线稿也被糊**——
  //    对话生成的每套主题都把线稿存成「自定义图片」（specBg.source='image'），
  //    正好命中那个条件。用户在青铜饕餮里看到的「侧栏没有底纹」就是它：
  //    主栏看得见（大圆盘纹样），侧栏一片平（被 5px 高斯糊掉，1px 细线的幅度从 ~26 级掉到 1-2 级）。
  //    判据必须是**素材类型**（bgKind），不是**来源渠道**（bgIsImage）。
  // ④ 口径甲：「底图关闭 → 磨砂同关」由下方 hiddenInEmpty 的 display:none 负责。
  //    修 hiddenInEmpty 调用点之前那条规则是 `html[attr] html …` 的死选择器（永不命中）——
  //    scripts/verify-glass-layer.mjs 的 A6 就是把这类「看着有、其实没连上」的规则判红。
  // ⑤ 这里刻意**不带强制优先级**（注释里连那个词都不写，否则 verify-important 的计数会把它算进去）：
  //    `verify-important` 是「只许降不许升」的棘轮，而侧栏 `::before` 在宿主里没有任何竞争规则（AppFrame.module.css 只给 `.frame::before`
  //    画 Windows 标题条；`.sidebarCol` 本体也不设 position）。真有第三方皮肤来抢，
  //    按棘轮的规矩抬特异性，不抬优先级。
  //    抽屉态由宿主自己的 `.frame[data-sidebar-drawer] .sidebarCol{position:absolute;z-index:71}`
  //    接管（特异性高于本条），所以抽屉里侧栏的定位与层序都不受这条影响。
  const glassBlur = 'blur(' + GLASS_BLUR_PX + 'px) saturate(110%)';
  // 判据是**素材类型**：照片才糊。isTexture 由 bgKind 决定（'texture'），
  // 而 bgIsImage 只说明「图是从哪来的」（内置资产 / 自定义图片），两者不能互相顶替——
  // 对话生成的主题一律把线稿存成 source='image'，只看 bgIsImage 就会把线稿一起糊掉。
  // 2026-12-26 反哺（dsh-any-background：不透明面跳过磨砂 underlay，上游 wallpaper.ts:3008-3015）：
  // 磨砂只对「真正透得出底图」的面才有意义。可见度 vis=0 时 paneAlpha/rightAlpha 已回落到 1
  // （见 :889-890 的公式与 :902 的 rightAlpha），左右栏全不透明——此时再挂 backdrop-filter
  // 是视觉空操作，却仍让合成器为整列做光栅化。门控同时看素材类型与「这个面是否真的半透明」：
  // vis>0 且 paneAlpha<0.999。不改任何 alpha 公式，唯一变化是这几种情况下不再输出磨砂规则。
  const frostOn = (o.bgIsImage === true && isTexture !== true && vis > 0 && paneAlpha < 0.999);
  const sideGlass = frostOn
    ? 'html ' + sideSel + '{position:relative;}'
      + 'html ' + sideSel + '::before{content:"";position:absolute;inset:0;'
      + 'pointer-events:none;z-index:0;'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
      + 'html ' + sideSel + '> :not([data-slot]),'
      + 'html ' + sideSel + '> [data-slot] > *{position:relative;}'
    : '';
  // 右栏的真磨砂（2026-12-14，用户：「打开右侧栏，底色并没有半透毛玻璃效果，倒是其中的卡片好像填充了图片」）：
  // 之前右栏 pane 只有一层 `rgba(base, glassAlpha)` 半透明底，**没有 backdrop-filter** ——
  // 透出来的照片是**清晰的**，于是「半透明深色 + 清晰山形」看起来就像「卡片里填了一张图」。
  // 侧栏早就有这套磨砂（sideGlass），右栏漏了。这里照抄同一套：
  // backdrop-filter 只挂 `::before`（挂本体会有 Backdrop Root 与包含块两个坑，见上面那段注释），
  // 子元素提升为定位元素才不会画在 ::before 之下被自己的模糊层盖住。
  const rightGlass = frostOn
    // `min-height:100%` 是必须的：右栏 pane 的高度只按内容撑开（卡片列表有多高就多高），
    // 底下那一截没有它 → 用户实拍「整个右侧栏并无底色，下面出现了全透」。
    // 加了之后衬底与磨砂才覆盖整列。
    ? 'html [data-rightbar-col] :is([class*="_pane "],[class$="_pane"]):not([class*="_paneBody"]){position:relative;min-height:100%;}'
      + 'html [data-rightbar-col] :is([class*="_pane "],[class$="_pane"]):not([class*="_paneBody"])::before{content:"";position:absolute;inset:0;'
      + 'pointer-events:none;z-index:0;'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
      + 'html [data-rightbar-col] :is([class*="_pane "],[class$="_pane"]):not([class*="_paneBody"]) > *{position:relative;}'
      // 「开始」面板的引导区（宿主 `[data-sidebar-right-guide]`，类名 `xxx_guide`）是右栏里一整块
      // 自己的滚动容器：它 `overflow:auto`、内部是若干 entry 卡片。挂在 pane 上的那层 ::before
      // 在这块区域里看不到效果（用户实拍「就是这个没有磨砂透明底」），
      // 所以让它自己也挂一层同款磨砂 —— 选择器带 `[data-rightbar-col]`，仍在玻璃层允许集之内。
      // ⚠️ 2026-12-14（用户实测推翻上一条判断）：guide **自己就有底**（rgba(base,0.63)），
      // 而父级 pane 还有一层 rgba(base,0.405)。两层相乘后只剩约 22% 的图透出来 ——
      // 观感就是一块「实色」。上一条我据「右栏比中间亮 30–50 级」推断「遮罩没生效」是错的：
      // 那是同一张照片里山影与天空本身的亮度差，跨区域比亮度属对照错误。
      // 正确做法是**只留一层**：guide 不铺底（transparent），让 pane 那一层单独起作用，
      // 磨砂仍挂 guide 自己的 ::before（它取到的 backdrop 正是 pane 已经压过的那层合成结果）。
      + 'html [data-rightbar-col] [data-sidebar-right-guide]{position:relative;'
      + 'background-color:transparent !important;}'
      // 引导区里的入口卡片（文件 / 侧边对话 / Git / 线索收集 / 任务管理 / 更多）用**纯色底**
      // （2026-12-14 用户要求）。原先它们是 rgba(…,0.91) 的半透明卡片，压在磨砂玻璃上时
      // 边缘与文字都在跟背后的照片抢注意力；换成不透明的 layer-1 后卡片自己「立」起来，
      // 与磨砂背景形成清晰层次，读起来也更稳。
      // 用 layer-1 而不是 bg-base：后者与玻璃底色几乎同值，卡片会「消失」。
      // 2026-12-14：从「完全纯色」收到 0.92。用户先要纯色（卡片立起来），随后又提出
      // 「左右侧栏透明度不能同步吗」—— 两栏的遮罩本是同一个 paneAlpha（实测都是 0.30），
      // 观感差的来源正是这六张**不透明**卡片：它们面积大，右栏看着就比左栏实。
      // 0.92 几乎仍是纯色（肉眼与纯色无异），但留 8% 的透，与左栏的呼吸感对齐。
      + (layer1Rgb ? 'html [data-rightbar-col] [data-sidebar-right-guide] [class*="_entry"]{'
        + 'background-color:rgba(' + layer1Rgb.join(',') + ',0.92) !important;}' : '')
      + 'html [data-rightbar-col] [data-sidebar-right-guide]::before{content:"";position:absolute;inset:0;'
      + 'pointer-events:none;z-index:0;'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
      + 'html [data-rightbar-col] [data-sidebar-right-guide] > *{position:relative;}'
    : '';
  // ── 实验分支 exp/glass-composer（2026-12-26）──────────────────────────────
  // 输入框真磨砂原型：宿主稳定锚点 [data-composer-card] 上挂 ::before 垫层。
  // 与侧栏同款：backdrop-filter 只挂 ::before（z-index:-1），容器本体只设
  // position:relative;isolation:isolate（造层叠上下文，把垫层的 z-index:-1 关在本面内）。
  // 底色降到 0.66 给磨砂一个可读的底；文字对比由这层底色下限兜底。
  // 已知代价（未真机验证）：isolation 把就地菜单的 z-index 圈在输入胶囊里；垫层把胶囊提到
  // 普通流之上、可能压住同区通知——any-background fork wallpaper.ts:445-455 记录过同一笔账。
  const COMPOSER_SEL = '[data-composer-card]';
  const composerGlass = frostOn
    ? 'html ' + COMPOSER_SEL + '{position:relative;isolation:isolate;'
      + 'background-color:rgba(' + baseRgb.join(',') + ',0.66) !important;}'
      + 'html ' + COMPOSER_SEL + '::before{content:"";position:absolute;inset:0;z-index:-1;'
      + 'pointer-events:none;border-radius:inherit;'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
    : '';
  // ── 实验分支 exp/glass-composer（2026-12-26 追加）：插件页 / 设置页的顶栏 ──
  // 宿主 `.pageBar[data-natural]::before` 用 `var(--dsw-alias-bg-base)` 刷了一整条实色
  // （高 130px，见宿主 `plugin-page` 模块的 `.pageBar[data-natural]::before` 规则）。玻璃模式下
  // 它就是主栏顶部那块「实色黑带」（用户 2026-12-26 实拍：左侧栏点「插件」，右边主栏顶部一条实色）。
  // 修法与侧栏同源：把这条 ::before 改成与主栏 overlay 同一档的半透明底（1−imgOpacity）+ 同款
  // 轻磨砂，滚动时后面的内容被糊住。底图被关掉（empty/session 的 data-zr-bg-*="0"）时用 :not()
  // 让本规则不命中，宿主的实色 ::before 自动回来（不另发「还原」规则）。
  const PAGEBAR_SEL = '[class*="_pageBar"][data-natural]';
  const pageBarGlass = frostOn
    // 垫层的定位三件套（position/inset/pointer-events）宿主已声明；这里重述一遍让本规则自足，
    // 同时满足 verify-glass-layer 的 A2（每条含 backdrop-filter 的规则都要自带这三项）。
    ? 'html:not([data-zr-state="empty"][data-zr-bg-empty="0"]):not([data-zr-state="session"][data-zr-bg-session="0"]) '
      + PAGEBAR_SEL + '::before{position:absolute;inset:0 0 auto;pointer-events:none;'
      + 'background:rgba(' + baseRgb.join(',') + ',' + +(1 - imgOpacity).toFixed(3) + ');'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
    : '';
  // ── 实验分支 exp/glass-composer（2026-12-26 追加 2）：dsh-market 插件市场头部 ──
  // dsh-market 的稳定主题契约（其 THEMING.md「The transparent-base contract」）：壁纸主题应把
  // `--dshm-sticky-bg` / `--dshm-stuck-bg` 交给主题；否则 `.stickyHead/_head/_cats` 回退到不透明的
  // `--dsw-alias-bg-base`，在玻璃模式里就是插件市场主栏头部一整块实色（用户 2026-12-26 实拍）。
  // 做法：非吸顶时把 sticky 行底色设透明（直接透出主栏 overlay + 壁纸）；吸顶时（market 给行挂
  // `[data-dshm-stuck="true"]`）用同档 rgba(base,1−imgOpacity) + 轻磨砂，滚动时后面的内容被糊住。
  // 只用 dsh-market 文档承诺的稳定钩子（[data-dsh-market-root] / [data-dshm-stuck] / --dshm-* 变量），
  // 不碰任何构建哈希类名。底图关闭时 :not() 不命中，市场恢复自己的实色头部。
  const MARKET_ROOT = '[data-dsh-market-root]';
  const MARKET_GUARD = 'html:not([data-zr-state="empty"][data-zr-bg-empty="0"]):not([data-zr-state="session"][data-zr-bg-session="0"]) ';
  const marketGlass = frostOn
    ? MARKET_GUARD + MARKET_ROOT + '{--dshm-sticky-bg:transparent;'
      + '--dshm-stuck-bg:rgba(' + baseRgb.join(',') + ',' + +(1 - imgOpacity).toFixed(3) + ');}'
      + MARKET_GUARD + MARKET_ROOT + ' [data-dshm-stuck="true"]{'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
    : '';
  // ── 实验分支 exp/glass-composer（2026-12-26 追加 3）：论衡开工台（conversation.input.dock）──
  // 论衡客户端把开工台卡片写成内联 `background: var(--dsw-alias-bg-layer-1, #ffffff)`。宿主对任何
  // `[style*="--dsw-alias-"]` 的元素都重刷一遍令牌（不透明 layer-1），而 zhuoer 玻璃只把 layer-1 的
  // 半透明值挂在 html/body 上 —— 开工台卡片自带这条内联引用 → 命中宿主规则 → 令牌回到不透明。
  // 稳定钩子：宿主 slot 契约 `[data-slot="conversation.input.dock"]` + 论衡的插件标识
  // `[data-plugin="lunheng-article-pipeline"]`（register id 'lunheng-workbench'，order 40）。
  // 做法：给卡片（`> div > div`，当前论衡 DOM：dock→wrap）在本子树重钉一个更透的 layer-1（同色系、
  // 0.45 alpha，比侧栏实），用 ::before 垫层挂轻磨砂（不进容器本体）；底图关闭时不命中。
  const LUNHENG_SEL = '[data-slot="conversation.input.dock"] [data-plugin="lunheng-article-pipeline"] > div > div';
  const lunhengGlass = frostOn
    ? MARKET_GUARD + LUNHENG_SEL + '{position:relative;isolation:isolate;'
      + '--dsw-alias-bg-layer-1:rgba(' + (layer1Rgb ? layer1Rgb.join(',') : baseRgb.join(',')) + ',0.45) !important;}'
      + MARKET_GUARD + LUNHENG_SEL + '::before{content:"";position:absolute;inset:0;z-index:-1;'
      + 'pointer-events:none;border-radius:inherit;'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
    : '';
  // 注：曾经这里算过一个 `baseTint` 给 body 叠蒙层（为了让「右栏预留区」不露实色）。
  // 架构改成「底图只铺 body、各栏自己叠遮罩」之后，body 上不再需要蒙层，该项已删。
  return surfacesCss
    // ── 底图只铺一份，铺在 body 上（2026-12-14 架构调整，用户提出）──
    //
    // 用户的原话：「能否改变图片填充方式，左侧栏底、中间主栏底、右侧栏底填充同一张图，
    // 左右侧栏可设置透明度毛玻璃效果，保证左右栏在拖动宽度改变的时候图片像素对齐就可以了？」
    //
    // 这个方向是对的，也终结了前十几轮反复出现的一类 bug。原因：
    // 之前是 **frame 铺一份图 + body 也铺一份**（为了让「右栏预留区」不露实色），
    // 两份图的 cover 基准不同（frame 按自身尺寸、body 按视口），拖动栏宽时 frame 尺寸变化，
    // 它的图就跟着重新缩放 → 接缝对不上、右侧时而发亮时而发暗。
    //
    // 现在改成单源：**只有 body 铺图**（fixed / cover，定位区域永远是视口），
    // `_frame` 完全透明，三栏各自只负责「半透明遮罩 + 可选磨砂」：
    //   · 左栏 / 右栏  → rgba(base, glassAlpha) + backdrop-filter（透明度由滑块控制）
    //   · 中间主栏      → rgba(base, 1 − 图不透明度)
    // 于是拖任何一栏，图都不动一个像素——它本来就不属于任何一栏。
    + 'html ' + appFrame + '{background-color:transparent !important;background-image:none !important;}'
    + 'html body{background:url("' + cssUrl(bgUrl) + '")'
      + ' 50% 50%/cover no-repeat fixed,var(--dsw-alias-bg-base) !important;}'
    // ⚠️ 2026-12-14（用户实拍两轮、并由他自己一句话点出本质）：
    // 宿主布局给右侧栏**预留了最小宽度**（约 376px）。右栏收起时那块没有任何元素覆盖，
    // 顶栏那条（宿主 `_frame::before` 画的 34px 拖拽条）：亮带走 `--zr-topbar-band: var(--zr-topbar-fill)`，
    // 而那个 token 是实色（10% 文字 + 90% 底色）。非玻璃模式下它与侧栏同色，看不出问题；
    // 玻璃模式下主区是照片，这条实色横带就成了硬边（用户实拍「顶部那条导航变得有点难看」）。
    // 修法：玻璃模式把亮带那端换成与侧栏同档的 rgba，让它也透出底图。
    // 右端**保持实色**（--zr-btn-fill）：那里是 Electron 原生窗口按钮区，按钮由 Windows 画在网页之上，
    // 只能让紧邻的顶栏收敛到同一个实色，不能透明。
    // （顶栏亮带已改为整条透明，见 fxCss 段的 titlebar 规则；这条旧的 rgba 覆盖已删。）
    + mainSel + '::before{display:none !important;}'
    // ⚠️ 蒙层只能上在最外层那一栏：mainSel 同时匹配 `_centerCol` 与 `_mainPanel`，而它们是父子，
    //    两层各刷一次 rgba(…,0.753) 会复合出 0.939 的等效不透明度——实测主栏均值从 82 掉到 50，
    //    这就是「滑块一动，主栏就变暗」的真因。做法：全部先透明，只给 `_centerCol` 上蒙层。
    + mainSel + '{background-color:transparent !important;}'
    + 'html [class*="_centerCol"]{background-color:rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',' + (1 - imgOpacity).toFixed(3) + ') !important;}'
    // （底部过渡色带已移到全局 fxCss 段：改画在 _centerCol 上、composerSeat 设 none）
    + 'html ' + sideSel + ' [class*="_root"],' + mainSel + ' [class*="_root"]{background:transparent !important;}'
    + 'html ' + sideSel + '{background:rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',' + paneAlpha + ') !important;'
      // 侧栏底部的压暗必须与主栏 composerSeat 那条 170px 曲线同形同高，否则接缝处出现亮度断口
      // （用户实测：主栏压暗、侧栏没压 → x≈280 一条竖边）。同一组 α 值按 170px 折算成 calc：
      //   0@(100%-170px)  0.06@(100%-116px)  0.17@(100%-82px)  0.38@(100%-51px)  0.66@(100%-27px)  0.95@100%
      + 'background-image:'
      + 'linear-gradient(180deg,'
      + 'rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',0) calc(100% - 170px),'
      + 'rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',0.06) calc(100% - 116px),'
      + 'rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',0.17) calc(100% - 82px),'
      + 'rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',0.38) calc(100% - 51px),'
      + 'rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',0.66) calc(100% - 27px),'
      + 'rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',0.95) 100%),'
      + 'linear-gradient(180deg,rgba(255,255,255,.05),transparent 42%) !important;'
      + '}'
    // 空态不压暗：那条 170px 曲线是为「输入框在底部」设计的，空态输入框在画面中部，
    // 压暗会跟着上移、在中间拉出一条分界线（用户实拍）。侧栏同步撤回，避免两侧不一致。
    + 'html[data-zr-state="empty"] ' + sideSel + '{background-image:linear-gradient(180deg,rgba(255,255,255,.05),transparent 42%) !important;}'
    // 侧栏列表底部那条 24px 的滚动渐隐（`*_scrollFade`）直接去掉：它原本是给列表内容做淡出遮罩，
    // 但在玻璃模式下它自己就是一条压在底图上的窄带（用户两次反馈「靠下有渐变」「能去掉吗」）。
    // 去掉后列表末尾是硬切，但底部已有 170px 的压暗曲线接管观感，不留视觉断口。
    + 'html ' + sideSel + ' [class*="scrollFade"]{background-image:none !important;}'
    + sideGlass
    + rightGlass
    + composerGlass
    + pageBarGlass
    + marketGlass
    + lunhengGlass
    // 输入区上方那条「透明 → 底色」渐变（`*_composerSeat`）保留：它让底部有落地的实感。
    // 宿主的版本是 `linear-gradient(0 → 满值 @36px)`，36px 内就拉到实心、且端点斜率突变，
    // 压在照片上就是一条硬边。统一换成 zrSeatCss（二次缓入、顶部斜率 0），玻璃与非玻璃分支共用。
    + zrSeatCss
    // ⚠️ 这里**不能**传 'html ' + sideSel：hiddenInEmpty 自己会加 `html[data-…]` 前缀，
    //    再叠一层 `html ` 就成了 `html[data-…] html …` —— html 不可能是 html 的后代，
    //    整条规则永不命中（2026-11-30 实测：玻璃模式注入 CSS 里唯一一条死规则就是它）。
    //    直接传 sideSel，规则才是 `html[data-…] :is([class*="sidebarCol" i],…)::before`，真的连得上。
    + hiddenInEmpty(sideSel)
    // 右栏磨砂同款：底图关掉时它也必须一起关，否则「底图关了、右栏还是磨砂」。
    + hiddenInEmpty('[data-rightbar-col] :is([class*="_pane "],[class$="_pane"]):not([class*="_paneBody"])')
    // 实验分支：底图关闭时输入框磨砂同关（只在真有输入框磨砂时发这条，纹理模式不留死规则）。
    + (frostOn ? hiddenInEmpty(COMPOSER_SEL) : '')
    // 空对话 / 会话态的「底图关闭」开关在非玻璃模式下只影响主栏 ::before；玻璃模式的图挂在 AppFrame 上，
    // 不补这一条的话，勾掉开关在玻璃模式下等于没关。
    + 'html[data-zr-state="empty"][data-zr-bg-empty="0"] ' + appFrame + ','
    + 'html[data-zr-state="session"][data-zr-bg-session="0"] ' + appFrame + '{background-image:none !important;}';
  /*
   * 旧实现（两版）已移除：它们只存在于注释里，构建产物还会为每行留一个空行。
   * 需要考古时看 git 历史，不要在这里留第二份会漂移的副本。
   */
}

// 表格精细化的 CSS 片段（抽成纯函数，便于无头断言首末列内边距必须补回来）。
// 宿主给 th/td 的是 padding:10px 16px，但**首列左、末列右刻意归零**：
//   ._tableScroll_xxx th:first-child, td:first-child{padding-left:0}   特异性 (0,2,1)
//   ._tableScroll_xxx td:last-child{padding-right:0}
// 目的是让表格文字与正文左缘对齐。不画边框时无所谓；一旦画了边框，首列内容就贴着竖线
// （用户真机截图实测：#f4e8d4 那颗 code 胶囊紧贴左边框）。
// 所以只在画边框的两档（line / zebra）里，把首末列内边距用 :first-child / :last-child 补回来，
// 特异性提到 (0,2,2) 压过宿主的 (0,2,1)。
function zrTableFineCss(prefix, mode) {
  if (mode !== 'line' && mode !== 'zebra') return '';
  const p = String(prefix || '');
  let css = p + ' table{border-collapse:collapse;}'
    + p + ' :where(th,td){border:1px solid var(--dsw-alias-border-l2);padding:6px 10px;}'
    + p + ' :where(th,td):first-child{padding-left:10px;}'
    + p + ' :where(th,td):last-child{padding-right:10px;}';
  if (mode === 'zebra') {
    css += p + ' thead th{background:var(--dsw-alias-bg-layer-1);font-weight:600;}'
      + p + ' tbody tr:nth-child(even){background:var(--dsw-alias-bg-layer-1);}';
  }
  return css;
}
// Markdown 排版节奏：两条独立轴的解码（0.7.11 / 2026-12-02 解耦）。
//
// 轴一 mdLineHeight：正文行高 1.5 / 1.7 / 1.9。
// 轴二 mdParaGap  ：段落、列表、表格、引用块的间距与内边距 —— 它们本来是同一套尺度，
//   拆成三个互相独立的数字只会让「松紧」自相矛盾，所以跟段距一起走。
//
// 三条对角组合必须与解耦前**逐字节一致**（旧存档迁移不允许有视觉回归）：
//   compact → 1.5 / 0.45 / 0.2 / 10 · normal → 1.7 / 0.7 / 0.4 / 12 · roomy → 1.9 / 1.0 / 0.6 / 14
//
// 旧存档只有一个 mdDensity：两轴都缺失时按它迁移（10-themes.js 的 readPref 也做同一件事，
// 这里再兜一次，是为了让「pref 直接灌进来的路径」也有确定行为）。脏值一律退回 normal。
function zrMdRhythm(pref) {
  const LH = { compact: 1.5, normal: 1.7, roomy: 1.9 };
  const PARA = {
    compact: { p: 0.45, gap: 0.2, pad: 10 },
    normal: { p: 0.7, gap: 0.4, pad: 12 },
    roomy: { p: 1.0, gap: 0.6, pad: 14 },
  };
  const own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  const pb = pref && typeof pref === 'object' ? pref : {};
  const legacy = (pb.mdDensity === 'compact' || pb.mdDensity === 'roomy') ? pb.mdDensity : 'normal';
  const lhKey = own(LH, pb.mdLineHeight) ? pb.mdLineHeight : (pb.mdLineHeight === undefined ? legacy : 'normal');
  const gapKey = own(PARA, pb.mdParaGap) ? pb.mdParaGap : (pb.mdParaGap === undefined ? legacy : 'normal');
  const g = PARA[gapKey];
  return { lh: LH[lhKey], p: g.p, gap: g.gap, pad: g.pad, lhKey: lhKey, gapKey: gapKey };
}
function applyTokens(theme, prefIn) {
      // 纯配色模式在**入口**统一收敛：原来只有主路径（30-quicknav）做这个覆盖，
      // 其余四条调用点（宿主模式变化 / 编辑器预览 / 导入 JSON / 对话生成主题）
      // 都直接用原始 pref → 开关在那些路径上完全无效。
      // 单一真源是 10-themes.js 的 zrEffectivePref()。
      const pref = zrEffectivePref(prefIn);
      // 首帧观测：overrideTokens 之前先读一次宿主原色（只有这一时刻读得到「闪之前是什么」）。
      try { zrBootProbeMark('before'); } catch (e) { /* ignore */ }
      theme = theme || themeRef;
      const scheme = resolveScheme(pref.mode, theme);
      liveScheme = scheme;
      const tokens = Object.assign({}, tokensForPref(pref, scheme));
      // 宿主语义色是「三级阶梯」（500/400/100 级），组件拿一级当字、另一级当底。
      // themes.mjs 里手工写死的三级色有坍成同一个值的情况，注入前统一按宿主的本意重建。
      // 2026-12-02 实测：不重建时 22/24 个主题的警告条 / 推荐徽标 / 规划 chip / 用户气泡
      // 全是 1.00:1（底和字同色）。见 08-color.js 的 zrNormalizeSemanticLadder。
      zrNormalizeSemanticLadder(tokens);
      // 反色面（tooltip / toast）的字与底分属两个来源：底跟着底色平移、字抄自主题源。
      // 实测 9/12 套深色主题的 tooltip 字是浅色主题的墨色（dash/dark 1.34:1），
      // 键帽 20/24 套、浅色主题的 toast 动作 1.17–1.30:1 同样读不出。
      // 2026-12-06 用户实测侧栏「归档」提示看不清后统一钉到 4.5:1。见 08-color.js 的 zrNormalizeInverseSurfaces。
      zrNormalizeInverseSurfaces(tokens);
      // 悬停卡（session 预览卡）三档文字：卡底不等于 bg-base，旧地板表量不到；
      // 实测第三档 20/24 态只有 2.77–4.05（浅色最差 2.77）。按正文口径 4.5:1 兜住。
      zrNormalizeHovercardInk(tokens);
      // 宿主「淡底 + 深字」的组件面（警告条 / 成功条 / 业务 chip / 推荐徽标）：两级明度差是
      // 定死的，自定义主题按锚点现算时会掉到 4:1 以下。内置主题已在数据层调过，这里对它们
      // 是零改动（已达标的那几对直接返回），只有自定义/新主题会被兜住。见 08-color.js。
      zrNormalizeHostChips(tokens);
      // 文档选区（PDF 选中文字）：宿主契约是「半透明覆盖层」，我们却写成了实色 ——
      // PDF 预览的选区层文字本身是透明的，底一不透明就把画布上的正文整块盖住（issue #5）。
      // 在注入前统一按品牌色 40% 重建，内置/自定义/autoDark 走同一条路。见 08-color.js。
      zrNormalizeDocumentSelection(tokens);
      // 模态/看图/拖放遮罩：宿主契约是「半透明覆盖层」，我们却把 5 个 bg-mask token
      // 写成了不透明 hex（设置面板/弹窗打开后整屏被替换成一块纯色，issue #6）。
      // 注入前按宿主同源的 rgba 重建；自定义主题的「遮罩浓度」乘在 alpha 上（不再乘明度）。
      // 内置 / 自定义 / autoDark 全走这一条路。见 08-color.js 的 zrNormalizeOverlayMasks。
      const veilSpec = customSpec(pref);
      zrNormalizeOverlayMasks(tokens, scheme, veilSpec ? veilSpec.veilStrength : 1);
      // markdown 字体 token 解冻（2026-11-29 真机 P1 / E5）。
      // themes.mjs 里存的是**冻结副本**：`calc(14px - 14px)` 恒等于 0，
      // 于是插件的 markdown 字号永远不跟随宿主的 delta —— 真机实测：宿主把正文角色
      // 改成 16px，气泡跟着变，markdown 纹丝不动。
      // 这里还原成宿主那种 var() 形式（见 16-font-scale.js 的 zrUnfreezeFontDelta）。
      Object.assign(tokens, zrUnfreezeFontTokens(tokens));
      // 补齐宿主已定义、插件却没建模的三个 markdown 代码字体 token（真机 E6）。
      // 宿主自己的定义（app.asar 取证）：
      //   --dsw-font-markdown-code:        calc(12px + var(--dsh-code-font-delta)) / calc(19px + var(--dsh-code-font-delta)) var(--ds-font-family-code)
      //   --dsw-font-markdown-code-block:   var(--dsh-code-font-size,11px) / calc(19px + var(--dsh-code-font-delta)) var(--ds-font-family-code)
      //   --dsw-font-markdown-code-block-small: var(--dsh-code-font-size,11px) / calc(16px + var(--dsh-code-font-delta)) var(--ds-font-family-code)
      // 插件没建模 → 这三个 token 走宿主默认（body{} 里的定义），而宿主默认写死了 11px/12px，
      // 于是代码块与行内代码的字号**不随任何一边变**（真机实测：125% 档下代码块恒 11px）。
      // 建模成 var() 形式后，代码块字号跟宿主的 code 角色走，插件的 code 档也能影响它。
      // 只在缺失时补，不覆盖主题里已有的定义。
      if (tokens['--dsw-font-markdown-code'] === undefined) {
        tokens['--dsw-font-markdown-code'] = 'calc(12px + var(--dsh-code-font-delta)) / calc(19px + var(--dsh-code-font-delta)) var(--ds-font-family-code)';
      }
      if (tokens['--dsw-font-markdown-code-block'] === undefined) {
        tokens['--dsw-font-markdown-code-block'] = 'var(--dsh-code-font-size,11px) / calc(19px + var(--dsh-code-font-delta)) var(--ds-font-family-code)';
      }
      if (tokens['--dsw-font-markdown-code-block-small'] === undefined) {
        tokens['--dsw-font-markdown-code-block-small'] = 'var(--dsh-code-font-size,11px) / calc(16px + var(--dsh-code-font-delta)) var(--ds-font-family-code)';
      }
      // 首屏底色回传：服务端靠它在首绘前刷画布（见 zrReportBootColors 的注释）。
      try { zrReportBootColors(pref); } catch (e) { /* ignore */ }
      // 排障：自定义主题生效时把真实 token 表上报一次（每页一次，常态零开销）。
      try { zrDumpTokensOnce(scheme, pref, tokens); } catch (e) { /* ignore */ }
      // 面板切换后再取样半透明面（页面加载时看到的是聊天页）。
      try { zrHookSemiProbe(scheme); } catch (e) { /* ignore */ }
      // 步骤图标探针不在这里调：此刻 CSS 还没注入，量到的只会是继承色（灰色）。
      // 调用点挪到样式表写入之后（见 styleEl.textContent 之后）。
      // 自定义主题的 SHAPES / FONTS / 底图都按它克隆的 base 查（自定义 id 在那些表里不存在）
      const effTheme = effectiveThemeId(pref);
      // 用户强调色：必须写进 tokens，否则 extra 的 * {…!important} 兜底层会把主题旧色压在按钮上
      const shape = SHAPES[effTheme];
      if (shape) Object.keys(shape).forEach((k) => { tokens[k] = shape[k]; });
      const fnt = FONTS[effTheme];
      if (fnt && (fnt.body || fnt.chat)) {
        Object.keys(tokens).forEach((k) => {
          if (!/^--dsw-font/.test(k)) return;
          const isMarkdown = /-markdown/.test(k);
          if (isMarkdown && fnt.chat) tokens[k] = swapFamily(tokens[k], fnt.chat);
          else if (!isMarkdown && fnt.body) tokens[k] = swapFamily(tokens[k], fnt.body);
        });
      }
      // 字号缩放（替代 body{zoom}）：只放大 --dsw-font-* 里的 px，不动布局宽高。
      // 这样侧栏把手仍在原位，宿主拖拽的坐标对账不会错。
      //
      // markdown 家族**跳过**这条通路（2026-11-29 真机 P1）：
      // 解冻后 markdown token 里的基准字号已经是 `var(--dsh-content-font-size,14px)`，
      // 而 delta 由宿主按 body 行内字号现算 —— 缩放已经由 zrApplyFontSizes 那条通路
      // （写 body 行内字号）统一施加了。这里再乘一遍就是**双重放大**：
      // 真机 125% 档下 markdown 正文会到 14×1.25×1.25 ≈ 21.9px。
      // 非 markdown 的字体 token（--dsw-font-s-14 之类）仍是字面量 px，
      // 它们不读宿主的三个角色变量，所以照旧按比例放大。
      const fsK = (pref.fontScale && pref.fontScale !== 100) ? (pref.fontScale / 100) : 1;
      if (fsK !== 1) {
        Object.keys(tokens).forEach((key) => {
          if (!/^--dsw-font/.test(key)) return;
          // markdown 家族已由宿主 delta 统一缩放，这里不重复乘。
          if (/^--dsw-font-markdown/.test(key)) return;
          const v = String(tokens[key]);
          tokens[key] = v.replace(/(\d+(?:\.\d+)?)px/g, function (m, n) {
            // B3：拍到 1/dpr 栅格，别留两位小数（16.1px 在 125% 下是 20.125 设备像素）。
            return zrQ(parseFloat(n) * fsK, zrDpr()) + 'px';
          });
        });
      }
      // 界面文字缩放：宿主侧栏/按钮/列表的字号是**字面量 px**，既不读 token 也不读
      // --dsh-content-font-*。唯一不改几何的放大办法是读宿主的样式表（CSSOM 同源可读），
      // 把每条「font-size: Npx」规则按比例重写成 !important 覆盖。
      // 这样文字的盒子会重排，但元素的**位置坐标**没有任何变换，侧栏拖拽的命中判定不受影响。
      const applyHostTextScale = function (k) {
        try {
          const id = STYLE_ID + '-hosttext';
          const dropAll = function () {
            try { const o = document.getElementById(id); if (o && o.parentNode) o.parentNode.removeChild(o); } catch (e) { /* ignore */ }
            try { document.querySelectorAll('style[data-zr-hosttext]').forEach((n) => { if (n.parentNode) n.parentNode.removeChild(n); }); } catch (e) { /* ignore */ }
          };
          if (!(k > 0) || k === 1) { dropAll(); HOST_TEXT_STATS = null; return; }
          if (!document.head) return;
          let el = document.getElementById(id);
          if (!el) { el = document.createElement('style'); el.id = id; document.head.appendChild(el); }
          if (el.__zrK === k) return;
          const stats = { sheets: 0, adopted: 0, rules: 0, shadowRoots: 0, shadowRules: 0, capped: false };
          const build = function (sheets) {
            const out = [];
            const walk = function (list) {
              for (let i = 0; i < list.length; i++) {
                const r = list[i];
                if (r.cssRules) { walk(r.cssRules); continue; }
                if (!r.selectorText || !r.style) continue;
                if (r.selectorText.indexOf('.zp-') >= 0) continue;
                const fs = r.style.fontSize;
                if (!/^\d+(\.\d+)?px$/.test(fs)) continue;
                if (out.length >= 8000) { stats.capped = true; return; }
                out.push(r.selectorText + '{font-size:' + zrQ(parseFloat(fs) * k, zrDpr()) + 'px !important;}');
              }
            };
            for (let s = 0; s < sheets.length; s++) {
              try {
                const sh = sheets[s];
                const own = sh.ownerNode;
                if (own && ((own.id === id) || (own.getAttribute && own.getAttribute('data-zr-hosttext')))) continue;
                if (sh.cssRules) walk(sh.cssRules);
              } catch (e) { /* 跨源表不可读，跳过 */ }
            }
            return out;
          };
          const docSheets = Array.prototype.slice.call(document.styleSheets || []);
          const docAdopted = Array.prototype.slice.call(document.adoptedStyleSheets || []);
          stats.sheets = docSheets.length;
          stats.adopted = docAdopted.length;
          // 兜底：真实客户端里 CSSOM 常常一条 font-size 都读不到（面板此前就显示「未生效」），
          // 而宿主 CSS 里明确有 1700+ 条 px 字号。于是构建期用 gen-host-text.mjs 把规则抽成静态表，
          // 运行期在 CSSOM 读空时直接用它——不依赖任何样式表可读性。
          const fromTable = function () {
            if (typeof HOST_TEXT_RULES === 'undefined' || !HOST_TEXT_RULES.length) return null;
            const out = [];
            for (let i = 0; i < HOST_TEXT_RULES.length; i++) {
              const row = HOST_TEXT_RULES[i];
              out.push(row[0] + '{font-size:' + (Math.round(row[1] * k * 100) / 100) + 'px !important;}');
            }
            return out;
          };
          let main = build(docSheets.concat(docAdopted));
          // B4：覆盖率判据（见 00-core 的 zrTextCoverage）。绝对条数 20 在 1700+ 条的宿主上等于没判。
          const textTotal = (typeof HOST_TEXT_RULES === 'undefined' || !HOST_TEXT_RULES) ? 0 : HOST_TEXT_RULES.length;
          let cov = zrTextCoverage(main.length, textTotal);
          stats.mode = cov.mode;
          stats.coverage = cov.pct;
          if (cov.mode !== 'cssom') {
            const tbl = fromTable();
            if (tbl) { main = tbl; stats.mode = 'table-fallback'; stats.coverage = 100; }
          }
          el.textContent = main.join('');
          el.__zrK = k;
          stats.rules = main.length;
          // B4：把降级事实写进自检口（面板那一行留到 C 批一起做，避免一轮里改两次 UI）。
          try { report({ phase: 'host-text', mode: stats.mode, coverage: stats.coverage, rules: stats.rules, total: textTotal }); } catch (e) { /* ignore */ }
          // Shadow DOM：document 的样式表管不到 shadow root，必须往每个 root 里插一份
          try {
            const hosts = document.querySelectorAll('*');
            for (let i = 0; i < hosts.length; i++) {
              const root = hosts[i].shadowRoot;
              if (!root) continue;
              stats.shadowRoots++;
              try {
                const sheets = [];
                if (root.styleSheets) for (let s = 0; s < root.styleSheets.length; s++) sheets.push(root.styleSheets[s]);
                const ad = root.adoptedStyleSheets || [];
                for (let s = 0; s < ad.length; s++) sheets.push(ad[s]);
                let rules = build(sheets);
                // B4：同一套覆盖率判据，shadow root 漏判会让「界面文字不缩放」看起来像随机故障。
                if (zrTextCoverage(rules.length, textTotal).mode !== 'cssom') { const tbl = fromTable(); if (tbl) rules = tbl; }
                stats.shadowRules += rules.length;
                const prev = root.querySelector ? root.querySelector('style[data-zr-hosttext]') : null;
                if (!rules.length) { if (prev && prev.parentNode) prev.parentNode.removeChild(prev); continue; }
                let sh = prev;
                if (!sh) { sh = document.createElement('style'); sh.setAttribute('data-zr-hosttext', '1'); root.appendChild(sh); }
                sh.textContent = rules.join('');
              } catch (e) { /* ignore */ }
            }
          } catch (e) { /* ignore */ }
          HOST_TEXT_STATS = stats;
          try { report({ phase: 'textscale', k: k, stats: stats }); } catch (e) { /* ignore */ }
        } catch (e) { /* ignore */ }
      };

      applyHostTextScale((pref.fontScale && pref.fontScale !== 100) ? (pref.fontScale / 100) : 1);
      // 自定义主题可单独指定字体（空则沿用 base 主题算出来的那一套）
      //
      // 2026-12-18（issue #7 · 方案 A）：改为写「插件显式选择」两个变量，而不是逐个 token
      // 换族名。A 之后每个 token 的族名是
      //   var(--zr-font-chat, var(--zr-font-ui, var(--dsh-font-family-text, 主题自带栈)))
      // 所以这里只要把用户的显式选择放进最外层变量，全站（含 markdown）一起跟随，
      // 且不再需要自己拼 generic / 中文回退之外的族名尾巴逻辑。
      const csFont = customSpec(pref);
      if (csFont && csFont.font && csFont.font.body) {
        tokens['--zr-font-ui'] = withCJK(zrFontStack(csFont.font.body));
      }
      if (csFont && csFont.font && csFont.font.chat) {
        tokens['--zr-font-chat'] = withCJK(zrFontStack(csFont.font.chat));
      }
      // 面板「界面字体」是全局偏好，优先级高于单个自定义主题：同一个 --zr-font-ui 后写者赢。
      // 宿主用户设置仍压在最前面（见 10-themes.js 的 zrDeferFontFamily 链序）。
      if (pref.uiFont) tokens['--zr-font-ui'] = withCJK(zrFontStack(pref.uiFont));
      // B（issue #7）：侧栏独立字体。这里只落变量，真正的「作用域覆盖」在 fxCss 段生成——
      // 自定义属性是**声明处替换**，光在 body 上定义变量改不动已经继承下去的那些 token 值。
      if (pref.sidebarFont) tokens['--zr-font-sidebar'] = withCJK(zrFontStack(pref.sidebarFont));
      // 圆角：按 base 主题的现值等比缩放（--dsw-radius-* 不在 alias 白名单里，单独算）
      // 卡片/对话框的 28px 在 DSH 里是写死的，不读 --dsw-radius-*，只能靠变量单独接管。
      // 关键：--zr-card-radius 必须**无条件定义**（主栏另有一条常量直角规则，不用变量）。
      // var() 指向未定义的自定义属性时，整条声明在「计算值阶段」失效，border-radius
      // 会取初始值 0 —— 不是注释里曾以为的「声明被丢弃、回落到上一个值」。
      // 于是默认圆角档（scale=1）全站卡片直接变直角。实测踩过一次，别再挪回 if 里。
      // 宿主原生圆角刻度（实测 app.asar：xs4 / sm8 / md12 / lg16 / xl20 / panel28）。
      // themes.mjs 原来带一套 6/6/10/14/20 的占位值，跟宿主对不上（连 xs/sm 都相等），
      // 导致「默认圆角」也在扭曲 DSH 的刻度 —— 那 5 个 key 已从主题数据里删除。
      // 现在的语义：默认档 = 不动，宿主原生值直接生效；其它档 = 以原生值为基准缩放。
      // crt 的 SHAPES 会先把更小的值写进 tokens，缩放就以它为准（主题特性保留）。
      const RADIUS_BASE = {
        '--dsw-radius-xs': 4, '--dsw-radius-sm': 8, '--dsw-radius-md': 12,
        '--dsw-radius-lg': 16, '--dsw-radius-xl': 20, '--dsw-radius-panel': 28,
      };
      const rScale = csFont && typeof csFont.radiusScale === 'number' ? csFont.radiusScale : 1;
      // 基准从宿主自己的圆角刻度取（--dsw-radius-panel，实测 28px）；
      // 写死 28 会让 crt 这类直角主题也拿到 28px 卡片。
      const panelBase = (function () {
        const m = String(tokens['--dsw-radius-panel'] || '').match(/(\d+(?:\.\d+)?)px/);
        return m ? parseFloat(m[1]) : 28;
      })();
      tokens['--zr-card-radius'] = Math.round(panelBase * rScale) + 'px';
      if (rScale !== 1) {
        Object.keys(RADIUS_BASE).forEach((k) => {
          const m = String(tokens[k] || '').match(/^(\d+(?:\.\d+)?)px$/);
          const base = m ? parseFloat(m[1]) : RADIUS_BASE[k];
          tokens[k] = Math.round(base * rScale * 10) / 10 + 'px';
        });
      }
      // 所有主题的字体统一接中文回退（含 themes.mjs 里已转好的 DM Sans / Lora / IBM Plex 等）
      Object.keys(tokens).forEach((k) => {
        if (/^--dsw-font/.test(k)) tokens[k] = withCJK(tokens[k]);
      });
      // A（issue #7）：族名尾巴改成 var() 链，让宿主的三档字体设置真正生效。
      // 必须放在**所有**改族名的通路之后（base 主题 FONTS / 自定义主题 / withCJK），
      // 否则后一步会把 var() 链再当成族名换一次。见 10-themes.js 的 zrDeferFontFamily。
      //
      // 顺带把「族名之前的字重/字号/行高前缀」留下来：B 的侧栏覆盖要复用它，
      // 否则就得为每个 token 再写一遍完整值（33 个 token ≈ 4 KB，每档还各不相同）。
      //
      // 两趟：先收两条兜底栈（ui / chat），再拿它们生成 --zr-font-*-final（见 zrFontFinal），
      // 最后才改写 token。一遍做不到，因为 token 要引用 final，而 final 由族名尾巴拼出来。
      const fontMeta = { uiTail: '', chatTail: '', prefix: {} };
      Object.keys(tokens).forEach((k) => {
        if (!/^--dsw-font/.test(k)) return;
        const before = String(tokens[k]);
        const tail = zrFontTail(before);
        if (!tail || k === '--dsw-font-family-brand') return;
        // 同一主题里同类 token 的族名尾巴是同一份，取第一条即可。
        if (/-markdown/.test(k)) {
          if (!fontMeta.chatTail) fontMeta.chatTail = tail;
          return;
        }
        if (!fontMeta.uiTail) fontMeta.uiTail = tail;
        fontMeta.prefix[k] = before.slice(0, before.indexOf(tail));
      });
      const fontFinal = zrFontFinal(fontMeta.uiTail, fontMeta.chatTail);
      if (fontFinal.ui) tokens['--zr-font-ui-final'] = fontFinal.ui;
      if (fontFinal.chat) tokens['--zr-font-chat-final'] = fontFinal.chat;
      Object.keys(tokens).forEach((k) => {
        if (!/^--dsw-font/.test(k)) return;
        tokens[k] = zrDeferFontFamily(k, tokens[k]);
      });
      // 桌面端标题栏（window titlebar）走 --dsw-specific-sidebar-fill；Zhuoer 的竖条色是
      // color-mix(text 4%, bg-content)，必须按「我们实际渲染的底色」现算，否则像 zhuoer 这种
      // 改过底色的主题，硬编码的 sidebar-fill 会比底色更暗，顶部就成了一条黑边。
      applySurfaceFills(tokens);
      applyElevations(tokens, effTheme, scheme);
      if (pref.accent) {
        ['--dsw-alias-button-primary-fill', '--dsw-alias-button-primary-hover',
         '--dsw-alias-button-info-fill', '--dsw-alias-button-info-hover',
         '--dsw-alias-brand-primary', '--dsw-alias-brand-text',
         '--dsw-alias-state-business-primary', '--dsw-alias-brand-primary-invert',
         '--dsw-alias-trajectory-accent', '--dsw-alias-onboarding-accent',
         '--dsw-alias-brand-primary-new-colorprimary-new-color'].forEach((v) => { tokens[v] = pref.accent; });
      }
      // 强调色是在 buildCustomTokens 之后才写进 token 的，这里再收口一次（幂等）。
      ensureReadableOn(tokens);
      // 背景：主题自带底图或用户上传图。启用时把内容底色改成半透明，让底图透出来。
      let bgUrl = '';
      let bgInvert = false;
      let bgKind = '';
      let bgOpacity = pref.bgOpacity;
      let bgStyle = pref.bgStyle;
      // 自定义主题可以自带底图；source 为空表示跟随全局底图设置。
      // 图片本身存在 IndexedDB，这里只按引用键从内存缓存取（IDB 是异步的，不能在这里 await）。
      const specBg = (customSpec(pref) && customSpec(pref).bg) || null;
      // 只打包了 dark 底图；light 模式复用同一张并做提亮，避免额外 11 张资源
      const themeBgFor = function () {
        return (scheme === 'light' ? (BG_SOFT[effTheme] || BG[effTheme]) : BG[effTheme]) || '';
      };
      // ⚠️ 顺序有意义：**面板里明确选了「自定义图片」时，它优先于主题自带的底图**。
      // 以前是主题自带 bg 无条件优先，于是「给自定义主题选了一张面板图片却什么都不发生」（用户报的 bug）。
      // 反过来不成立：面板留在 none/theme 时仍按主题自带的来，避免把已有自定义主题的图弄丢。
      //
      // ⚠️ 纯配色模式：**整条链都跳过**，包括主题自带底图那条。
      // 为什么必须整条跳：主题自带底图走的是 specBg 分支，它排在 bgSource 判断**之前**，
      // 只把 bgSource 压成 'none' 关不掉它 —— 而对话生成的主题每套都带底图，
      // 于是这个「排障开关」在旗舰产物上 100% 失效（真机坐实：勾上后注入 CSS 一字未变）。
      if (pref.pureColor === true) {
        bgUrl = '';
      } else if (pref.bgSource === 'image' && pref.bgImage) {
        bgUrl = pref.bgImage;
        bgKind = 'photo';
      } else if (specBg && specBg.source) {
        if (typeof specBg.opacity === 'number') bgOpacity = specBg.opacity;
        if (specBg.style) bgStyle = specBg.style;
        // 自定义主题选「用主题底纹」时也必须打 texture 标记：
        // 主题自带底图**就是**线稿（全局那条路径一直标着，见下面 pref.bgSource === 'theme' 分支）。
        // 这里原来漏标，害得同一张线稿在自定义主题里被当成照片走限幅求解器 → 玻璃地板取到
        // 照片那档 0.45 → 侧栏把线稿洗到看不见。normalizeSpec 已保证 source==='theme' ⇒ kind==='texture'。
        if (specBg.source === 'theme') { bgUrl = themeBgFor(); bgKind = 'texture'; }
        else if (specBg.source === 'image' && (specBg.key || specBg.keyLight)) {
          // 两类底图分开对待：
          //  - texture（主题自带底图 / AI 生成的线稿）：只透出线，缺哪张就反相用另一张；
          //  - photo（设置里手动上传的照片）：整张显示，**绝不**做 blend / 反相。
          //    照片被「只留线条」的规则处理，就是浅色模式看不见的那个 bug。
          // 旧数据没有 kind：只有「主题自带底图」能确定是线稿；其余（含历史上传的图片，
          // 哪怕带 keyLight）一律按照片处理。之前按「有浅色版 = 线稿」推断，
          // 把用户上传的**照片**判成线稿，浅色模式被 lighten 吃到一片空白。
          // A1：kind 由 readPref 的 normalizeSpec 保证（见 10-themes.js 的 SPEC_V 段），
          // 读取侧不再猜旧形状，这里只做二值收敛。
          const kind = specBg.kind === 'texture' ? 'texture' : 'photo';
          bgKind = kind;
          // 自愈：主题写着「自定义图片」，但引用被切没了（旧版切 source 会清 key 造成）。
          // 内存缓存里已经装了 IDB 的全部图，这里挑「没被任何主题引用」的孤儿；
          // 只有恰好一张时才认领，避免把别的主题的图接过来。只影响显示，不改用户存档。
          if (specBg.source === 'image' && !specBg.key && !specBg.keyLight) {
            const used = {};
            (pref.customThemes || []).forEach((tt) => {
              const b = tt && tt.bg;
              if (!b) return;
              if (b.key) used[b.key] = 1;
              if (b.keyLight) used[b.keyLight] = 1;
            });
            const orphans = [];
            imageCache.forEach((v, k) => { if (!used[k]) orphans.push(k); });
            if (orphans.length === 1) {
              bgUrl = imageCache.get(orphans[0]) || '';
              bgKind = 'photo';
            }
          } else {
          const darkUrl = imageCache.get(specBg.key) || '';
          const lightUrl = imageCache.get(specBg.keyLight) || '';
          // 挑图逻辑抽在 zrPickBgUrl 里（三条约束：照片不反相 / 老槽不可信 / 缺一张用同一张）。
          const pick = zrPickBgUrl({
            scheme: scheme,
            kind: zrKindWithHeal(kind, darkUrl, zrBgMimeOf(darkUrl)),
            kindLight: zrKindWithHeal(specBg.kindLight, lightUrl, zrBgMimeOf(lightUrl)),
            darkUrl: darkUrl, lightUrl: lightUrl,
          });
          bgUrl = pick.url;
          bgKind = pick.kind;
          if (pick.invert) bgInvert = true;
          }
        }
        // source === 'none' → 该主题明确不要底图
      } else if (pref.bgSource === 'theme') {
        bgUrl = themeBgFor();
        // 关键：主题自带底图是**线稿**，必须打上 texture 标记。
        // 漏了这一步，zrPhotoCapFor 会把它当照片去解「正文仍达 4.5:1 的最大不透明度」，
        // 于是内置线稿被自己的照片限幅压到 0.25 —— 滑块拉到 100% 也只有 25%，
        // 而且 alpha 越高这个上限越紧（实测 0.29 → 0.25），看起来就像「滑块失效」。
        bgKind = 'texture';
      }

      if (bgUrl) {
        // 主栏内层（_root）用 bg-base 填空，若它不透明就会把容器上的底图完全盖住。
        // 所以 bg-base 必须保持半透明；左栏用 bg-layer 系列，仍是实色，对比不受影响。
        // bg-base 必须半透明，否则主栏内层（_root）会用实色把容器上的底图盖住。
        // 明暗都适用：软图在浅色下是深灰线，透出后正好可见。
        // 图挂在伪元素上（opacity 0.7）与底色混合，底色必须保持实色；
        // 若这里再把 bg-base 改半透明，会变成「半透明底 + 半透明图」两层互透，糊成一片。
        // 底色由主题自身决定（zhuoer 深色 = #1a1210 暖棕），切换主题自动跟随。
      }
      // 字号缩放不在这里做。--dsw-font-* 是对话正文用的 shorthand token，
      // 宿主侧栏 / 按钮 / 面板的文字尺寸另有来源；只缩放这些 token 的结果
      // 就是「只有主栏正文变大」（0.4.1 的用户实测）。全局缩放见下面的 body{zoom}。
      // 每次 applyTokens 前先撤销上一次的 override。
      // 之前只存了 dispose 从不调用：如果宿主内部是按 SOURCE 累加而非替换，
      // 上一次主题里"这一次不再提供"的 token 就会留在页面上——
      // 表现出来就是切主题后仍带着上一套的色块（橙色选中条之类）。
      let dispose = function () {};
      // 宿主 overrideTokens 要求每个 token 是 { light, dark } 两槽；传裸字符串会被整批拒绝
      // （控制台会看到 "is a bare string — pass { light, dark }"）。我们按当前 scheme 已算好值，
      // 两槽写同一个值即可。
      const overrideMap = {};
      Object.keys(tokens).forEach((k) => {
        overrideMap[k] = { light: tokens[k], dark: tokens[k] };
      });
      let overrideApplied = false;
      // B1：离线态下仍重试，但降频到每 5 次 apply 一次——真的不可用时不必每轮都抛一次错。
      zrIso = isolationReducer(zrIso, { kind: 'tick' });
      const isoSkip = zrIso.offline && (zrIso.tries % 5 !== 0);
      try {
        if (isoSkip) throw Object.assign(new Error('isolated'), { __zrSkip: true });
        if (zrSkinDispose) {
          try { zrSkinDispose(); } catch (e) { /* 旧的已经不在了也无妨 */ }
          zrSkinDispose = null;
        }
        dispose = theme.overrideTokens(SOURCE, overrideMap) || (function () {});
        // 首帧观测：token 真正落地这一刻（overrideTokens 返回之后）。
        try { zrBootProbeMark('after'); } catch (e) { /* ignore */ }
        zrSkinDispose = dispose;
        overrideApplied = true;
        // B1：成功一次就把计数清零，并退出离线态。
        zrIso = isolationReducer(zrIso, { kind: 'success' });
      } catch (e) {
        const msg = String((e && e.message) || e || '');
        if (!(e && e.__zrSkip)) {
          // 三类：参数错误（我们自己的 bug，不该关主题）/ 明确不可用 / 临时错误。
          const kind = /bare string|invalid|参数/i.test(msg) ? 'argError'
            : /is not a function|undefined|null/i.test(msg) ? 'fatal'
            : 'transient';
          zrIso = isolationReducer(zrIso, { kind: kind });
          if (zrIso.offline) { try { report({ phase: 'theme-isolation', kind: kind, fails: zrIso.fails }); } catch (e3) { /* ignore */ } }
        }
        try { console.warn('[zhuoer-theme] overrideTokens 失败', msg); } catch (e2) { /* ignore */ }
      }
      // 兜底层：带 !important 的 CSS 变量表。
      // 与 dsh-theme-palette 等同样调用 overrideTokens 的插件共存时，
      // 运行时分层谁后压谁；!important 的自定义属性在层叠中优先级更高，不会被反复的 heal 覆盖。
      try {
        // 关键：DSH 在 body 上另有一份同名变量定义，只写 :root 会被 body 覆盖。
        // 因此同时覆盖 html 与 body，并带 !important 确保压过宿主的定义。
        const decls = importantDecls(tokens);
        // 自定义属性天生继承：写在 html,body 上，全部后代都能取到，不必逐元素命中。
        // 历史：这里原本是 '*{' + decls + '}'，想压过「容器自己重新定义」，代价是 230+ 个属性
        // 对全 DOM 每个元素各算一遍（样式共享失效、每次 apply 全量重算）。
        // 现在只补一条精准兜底：显式在 style 里写了这些变量的元素（真正的重新定义路径）。
        // 画布颜色单独一条，**不抬强制优先级**（棘轮只许降不许升），
        // 靠选择器特异性 + 注入更晚来接管。
        //
        // 这里踩过一次并在真机量到了：首屏那行用的选择器是 `html body`（特异性 0,0,2），
        // 而运行时这条原来是 `html,body`（0,0,1）——低了一档，**后注入也赢不了**。
        // 症状：面板里把明暗从浅切到深，`html` 拿到 #0e1015、`body` 却仍是首屏的
        // rgb(244,241,236)（2026-11-28 在 3099 实例上实测 getComputedStyle）。不刷新就一直错。
        // 所以画布这一条改成与首屏行同特异性的 `html body`，同档下后注入者赢。
        // 变量那一块仍留在 `html,body`：html 上也可能被读（如顶栏那几条），
        // 少了 html 会静默取不到变量。
        const css = 'html,body{' + decls + '}'
          + 'html body{background-color:var(--dsw-alias-bg-base)}'
          + '[style*="--dsw-alias-"],[style*="--dsw-font-"]{' + decls + '}';
        // 直接覆盖 markdown 内联 code / 代码块背景：
        // dsh-theme-palette 会注入 [class*="_markdown"] :not(pre) > code{background:var(--dshtp-code-inline)}
        // 且排在后面（同优先级后写者赢），必须用更高优先级的规则压过它。
        // 菜单定向兜底：DSH 的右键菜单（.Luqt-a_menu 一类）带 backdrop-filter，
        // 组件级还可能再写一次背景色，光靠变量 override 不一定压得住。
        // 这里直接给 role=menu 指回主题的菜单表面色，排除我们自己的宠物菜单。
        // 覆盖多种可能的选择器形态：DSH 的菜单 class 是 CSS Modules 哈希
        // （.Luqt-a_menu 之类），不同组件命名不一致，只认一个会漏。
        const extra = extraCssFor();;
        // 品牌位：宿主左上角那枚徽标是一个内联 <svg>，内部含 #dsh-wordmark-badge-clip。
        // SVG 子节点只认 fill / stroke，不认 background，也没法往里塞文字 —— 所以「换图」只有一条路：
        // 把内部节点置透明，再给 <svg> 这个 HTML 盒子铺背景图（svg 在 CSS 里就是个普通盒子）。
        // 盒子尺寸由宿主的 width/height 决定，用 contain + 贴左居中：比例不匹配时留白，不会裁切。
        // 来源优先级：用户上传的图 > 主题自带 logo。开但没选图 = 用自带的，不是「不生效」。
        const brandCss = brandCssFor(pref);
        try { zrMeasureBrandSize(pref); } catch (e) { /* ignore */ }
        // 照片：按采样解出对比度上限；底纹：恒 0.7（lighten 只留亮线，实测侵蚀极小）。
        const photoCap = zrPhotoCapFor(bgUrl, tokens['--dsw-alias-label-primary'], tokens['--dsw-alias-bg-base'], bgKind);
        currentPhotoCap = photoCap;
        const glassFloor = zrGlassFloorFor(bgUrl, tokens['--dsw-alias-label-primary'], tokens['--dsw-alias-bg-base'], bgKind);
        // 诊断口径：把这一步的**真实输入与结果**写进 <html data-zr-glass="…">，Console 里 getAttribute 就能看到。
        // 加它是因为一次「面板显示 54% 但按体面 token 复算应为 60%」的排查里，两者其实读的不是同一组颜色
        // （宿主管会用 [style*="--dsw-"] 规则重刷 body 上的 token），没有这组真值只能靠猜。
        try {
          document.documentElement.setAttribute('data-zr-glass', JSON.stringify({
            photoCap: photoCap,
            imgOpacity: +(bgOpacity * Math.min(PHOTO_CAP_MAX, photoCap)).toFixed(3),
            // vis 与侧栏底色（已折可见度）：Console 里直接看这两个数就能回答
            // 「我把可见度调到 20% 了，侧栏为什么还透」这类问题（0.7.10 之前它们根本不同步）。
            vis: +(bgOpacity / 100).toFixed(3),
            glassAlpha: zrGlassBaseAlpha(pref.sidebarGlass, glassFloor, bgOpacity / 100),
            textHex: tokens['--dsw-alias-label-primary'],
            baseHex: tokens['--dsw-alias-bg-base'],
            kind: bgKind,
            bgSource: pref.bgSource,
            glass: pref.sidebarGlass,
            glassFloor: glassFloor,
            scheme: scheme,
            theme: pref.theme,
            bgLen: (bgUrl || '').length,
            capInfo: ZR_CAP_INFO,
          }));
        } catch (e) { /* ignore */ }
        // 底图几何诊断（见 zrProbeBgFit）：异步补写 <html data-zr-bg-fit>，不阻塞首帧。
        try { zrProbeBgFit(bgUrl); } catch (e) { /* ignore */ }
        // 输入区座位（composerSeat）的实测高度 + 当前是否空态：底部收口要按这两者决定。
        // 空态输入框在画面中部，底部没有东西可衔接 → 不压遮罩（否则白压一大块纯色）。
        // 量不到时（无头夹具没有布局）传 0，bgCssFor 退回 190px 常量。
        let seatPx = 0;
        let isEmptyState = false;
        try {
          const seatEl = document.querySelector('[data-composer-seat]');
          if (seatEl) seatPx = Math.max(0, Math.round(seatEl.getBoundingClientRect().height));
        } catch (e) { seatPx = 0; }
        try {
          isEmptyState = Boolean(document.querySelector('[class*="composerHero"]'));
        } catch (e) { isEmptyState = false; }
        const bgCss = bgCssFor({ empty: isEmptyState, seatPx: seatPx, photoCap: photoCap, bgUrl: bgUrl, bgOpacity: bgOpacity, bgStyle: bgStyle, bgIsImage: !!(specBg && specBg.source === 'image') || pref.bgSource === 'image', bgInvert: bgInvert, bgKind: bgKind, tokens: tokens, scheme: scheme, glass: pref.sidebarGlass, glassFloor: glassFloor });
        // 每次应用都报一次底图解析事实（仅 debug 开关下），用于定位方案级不可见。
        try {
          const cc0 = document.querySelector('[class*="_centerCol"]');
          const bs0 = cc0 ? getComputedStyle(cc0, '::before') : null;
          zrBgProbe({
            scheme: scheme, theme: effTheme,
            specBg: specBg ? { source: specBg.source, key: specBg.key, keyLight: specBg.keyLight, kind: specBg.kind, kindLight: specBg.kindLight, opacity: specBg.opacity, style: specBg.style } : null,
            cached: { key: !!(specBg && specBg.key && imageCache.has(specBg.key)), keyLight: !!(specBg && specBg.keyLight && imageCache.has(specBg.keyLight)) },
            bgUrlLen: String(bgUrl || '').length, bgUrlHead: String(bgUrl || '').slice(0, 48),
            resolvedKind: bgKind, invert: bgInvert, cssLen: (bgCss || '').length,
            pseudo: bs0 ? { display: bs0.display, opacity: bs0.opacity, bgImageLen: String(bs0.backgroundImage || '').length, mask: String(bs0.maskImage || bs0.webkitMaskImage || '').slice(0, 70), blend: bs0.mixBlendMode } : null,
            zrState: document.documentElement.getAttribute('data-zr-state'),
            bgEmpty: document.documentElement.getAttribute('data-zr-bg-empty'),
            bgSession: document.documentElement.getAttribute('data-zr-bg-session'),
          });
        } catch (e) { /* ignore */ }
        // 文字大小 / 强调色 / 字体（照 Zhuoer 外观页的三组设置）
        let fxCss = '';
        // 主栏四个角永远是直角 —— 用户明确要求「无论何种主题、无论什么情况」。
        // 这是一条固定设计约束，不是「默认档的观感」：所以写常量 0，
        // 不接 --zr-panel-radius / --zr-card-radius / --dsw-radius-panel，
        // 也不跟圆角档位联动（上一版让它跟档位走，默认档就变圆角了，与预期相反）。
        // 只压这两个容器；对话框/菜单/卡片仍走 --zr-card-radius，照常跟随圆角设置。
        fxCss += 'html [class*="_centerCol"],html [class*="_mainPanel"]{border-radius:0 !important;}';
        // 上下文刻度的预览卡（宿主 `xxx_preview`，绝对定位在刻度容器 `xxx_frame`（宽 28）里）：
        // 2026-12-14 用户反馈「浮层太靠右、几乎到了中间」，实测它 relative 到刻度条（left≈38px）
        // 却显示在 x=652 —— 已明显越过刻度右缘。这里强制它贴着刻度右侧（刻度宽 28 + 4px 间距 = 32）。
        // 限定 `[class*="_frame"] [class*="_preview"]`，只影响刻度容器里的预览卡，不碰其它浮层。
        fxCss += 'html body nav[class*="_frame"] > [class*="_preview"]{left:32px !important;transform:none !important;}';
        // 底部过渡色带（2026-12-14，全局：玻璃与非玻璃都要）：
        // 宿主那条渐变画在 `composerSeat` 上，而它的宽度 = 内容列宽，窄于整列时只盖住中间一段；
        // 改画到 `_centerCol` 自己的 `background-image`（最底层、宽度=整列、不受宽度变量影响、不触发宿主观测），
        // 并把 `composerSeat` 的渐变设 none —— 否则两条叠加后「内容列内更实、列外较淡」，
        // 看起来正是「色带没铺满、右边有断线」。
        // ⚠️ 必须放在全局段（fxCss）而不是玻璃分支：玻璃没开时用户同样要这条色带。
        {
          const bandRgb = parseHexColor(tokens['--dsw-alias-bg-base']) || [0, 0, 0];
          // ⚠️ 改由 `_centerCol::after` 覆盖层承担（2026-12-14，用户：「聊天内容滚动时输入框面板下面
          // 缝隙出现了内容，遮不住了」）：
          // 原来那条 `composerSeat` 渐变有**两个职责** —— 底部色带 **和** 盖住滚到底部的内容。
          // 把它设 none 之后第二个职责也没了，滚动内容就从输入框下方缝隙露出来。
          // 覆盖层必须满足三点：整列宽（不留断线）、在滚动内容之上（遮得住）、在输入框之下（不压暗输入框）。
          // 所以挂在 `_centerCol::after`，`z-index:1` —— 滚动内容在 0 层、composerStack 是 9，
          // 1 正好落在两者之间。
          fxCss += 'html [class*="_centerCol"]{position:relative;}'
            + 'html [class*="_centerCol"]::after{content:"";position:absolute;left:0;right:0;bottom:0;'
            + 'height:170px;pointer-events:none;z-index:1;'
            + 'background:linear-gradient(180deg,'
            + 'rgba(' + bandRgb.join(',') + ',0) 0,'
            + 'rgba(' + bandRgb.join(',') + ',0.06) 32%,'
            + 'rgba(' + bandRgb.join(',') + ',0.17) 52%,'
            + 'rgba(' + bandRgb.join(',') + ',0.38) 70%,'
            + 'rgba(' + bandRgb.join(',') + ',0.66) 84%,'
            + 'rgba(' + bandRgb.join(',') + ',0.95) 100%) !important;}'
            // 色带改由整列覆盖层承担后，`_centerCol` 的 background-image 恢复原样（不再叠这条渐变）
            + 'html[data-zr-state] [data-composer-seat]{background-image:none !important;}';
          // 实验分支 exp/glass-composer：玻璃照片模式下减弱色带，让输入框背后的壁纸重新可见
          // （原色带底端 0.95 主题底色，磨砂只能糊到色带本身）。只在 session 态生效。
          if (pref.sidebarGlass > 0 && bgUrl && bgKind !== 'texture' && bgOpacity > 0) {
            fxCss += 'html[data-zr-state="session"] [class*="_centerCol"]::after{background:linear-gradient(180deg,'
              + 'rgba(' + bandRgb.join(',') + ',0) 0,'
              + 'rgba(' + bandRgb.join(',') + ',0.03) 40%,'
              + 'rgba(' + bandRgb.join(',') + ',0.12) 72%,'
              + 'rgba(' + bandRgb.join(',') + ',0.24) 100%) !important;}';
          }
        }
        // 桌面端顶部条 = _frame 顶部露出的部分（frame 铺满整个窗口），侧栏 _sidebarCol 自己刷同色。
        // 两条约束：① 不能改 frame 的 background-color（v33 那样会把整个主栏染色）；
        //          ② 只差一两个色阶肉眼看不出来（v35 的教训）。
        // 做法：侧栏压到暗一档；frame 只在前 N px 叠一条 linear-gradient 亮带（frame 是底层，
        // 渐变只覆盖顶部条范围，不会盖住主栏内容与底纹）。
        // 桌面标题栏的真身：DSH 自己用
        //   [data-windows-titlebar] .frame::before { height: var(--dsh-windows-titlebar-height);
        //                                            background: var(--dsw-specific-sidebar-fill) }
        // 画出那一 34px 高的拖拽条。所以只需改它的背景——只影响那一条，
        // 不碰 .frame 本体（v33 就是连本体一起刷，才把整个主栏染色）。
        // 标题栏条：左侧用亮一点的 --zr-topbar-fill，向右渐变到 sidebar-fill ——
        // 也就是右上角三个窗口按钮区（Electron 原生 titleBarOverlay）自己的底色。
        // 那三个按钮由 Windows 在窗口非客户区绘制、压在网页之上，CSS 永远改不到；
        // 但让条子右端收敛到同一个颜色，视觉上就是一条连续的顶栏，不再有一块断层。
        // z-index 是关键：::before 在 DOM 顺序上先于 centerCol，不加层级时会被
        // centerCol 自己的背景盖住，只剩侧栏上方那一段能看见。
        // 注意：linear-gradient 里任何一个 var() 解析为空，整条声明都会作废、背景退回透明，
        // 而 z-index:2 会让这层透明盖住下面的内容 —— 顶栏反而比侧栏更暗。所以色值写死，
        // 只保留 --zr-topbar-fill 作为可选覆盖（带真实 fallback）。
        // 顶栏配色一律由主题推导，不写死：
        //   1) 首选插件为当前主题算好的 --zr-topbar-fill；
        //   2) 万一该变量没注入，用宿主主题 token 现算（文字色 10% 混面板底色）——
        //      换主题时宿主 token 会变，所以照样跟随；
        //   3) 最后一条纯色只是极端兜底，正常情况下根本不会生效。
        // 右上三个按钮是 Windows 原生（Electron titleBarOverlay）绘制的，压在网页之上，
        // 插件改不到它自己的底色；能做的只有让紧邻它的那段顶栏精确收敛到同一个颜色，
        // 让分界看不出来。所以：收敛目标 = 窗口底色（overlay 用的就是它，不是侧栏色），
        // 收敛宽度优先用 env(titlebar-area-width) 自动对齐原生按钮区，取不到再退回估算值。
        // 两层分开声明，互不重置：
        //   background-color  = 原生按钮区的颜色（实测 #221918，取自面板底色 token）
        //   background-image  = 左侧亮条 + 右端收敛到同一个按钮色
        // 渐变生效 → 亮条自然过渡进按钮区；渐变若失效 → 整条直接等于按钮色，
        // 也不会出现"亮条紧贴一个暗块"的断层。
        // 顶栏要同时满足两件事：① 比侧栏亮一点（层次）；② 紧邻窗口按钮区那一段必须与按钮区同色。
        // 实测：宿主把「量到的 --dsw-specific-sidebar-fill」通过 windowsAppearance IPC 推给原生
        // titleBarOverlay（zhuoer 深色 #15171c，与截图按钮区像素一致），而按钮区从窗口右缘往左
        // 约 264px 就开始覆盖。原实现让渐变在「第 100% 像素」才收敛，所以 264px 处还没收敛完，
        // 留下一条硬边。
        // 现在的形状：亮带 → 在离右缘 560px 处开始过渡 → 到 320px 处完全变成按钮色 → 最后 320px
        // 保持纯按钮色（320 > 264，留了 56px 余量）。这样既有亮带，又保证覆盖边界落在纯色区里。
        // --zr-topbar-hold 可调那 320px：换到更高 DPI 若按钮区变宽（按钮宽随缩放变大），
        // 把这个值调大即可；调小到 <264 就会重新出现硬边。
        // 2026-12-14（用户最终定稿）：「顶栏还是改为之前的实色」—— 撤回上一版的透明化，
        // 回到 0.7.24 的实色顶栏：左段 `--zr-topbar-band`（主题算出的实色 `--zr-topbar-fill`）、
        // 右端收敛到 `--zr-btn-fill`（原生按钮区同色）。
        // （中间试过：玻璃下把 band 换成 rgba 半透明、再试整条透明 —— 用户都否了，实色才是他要的。）
        fxCss += 'html[data-windows-titlebar] [class*="_frame"]::before{'
          + '--zr-btn-fill:var(--zr-titlebar-btn-fill,'
          + ' var(--dsw-specific-sidebar-fill, #15171c));'
          + '--zr-topbar-band:var(--zr-topbar-fill, #2a2322);'
          + '--zr-topbar-hold:var(--zr-topbar-hold-px, 320px);'
          + 'z-index:2 !important;'
          + 'background-color:var(--zr-btn-fill) !important;'
          + 'background-image:linear-gradient(to right,'
          + 'var(--zr-topbar-band) 0,'
          + 'var(--zr-topbar-band) calc(100% - 560px),'
          + 'var(--zr-btn-fill) calc(100% - var(--zr-topbar-hold)),'
          + 'var(--zr-btn-fill) 100%) !important;}';
        // 右上角最小化/最大化/关闭那一组按钮自绘在 [data-window-drag-controls] 容器里，
        // 容器自己带底色，会盖住上面那条亮色。把它的背景清成透明，让 ::before 的亮色透出来。
        // 按钮本身（svg / path）不受影响，点击区域与 app-region 也不变。
        fxCss += 'html[data-windows-titlebar] [data-window-drag-controls],'
          + 'html[data-windows-titlebar] [data-window-drag-controls] > *{background-color:transparent !important;}';
        // M2（语义选择器）弹层圆角统一：宿主把 role 直接放在盒子本身上
        //   dialog  -> div[role="dialog"][aria-modal="true"]
        //   menu    -> div[role="menu"]（含 submenu）
        //   tooltip -> div[role="tooltip"]
        // 只改圆角，不动尺寸/内边距/定位；圆角取形状预设的 radius token，方角预设自动得到直角。
        fxCss += 'html [role="dialog"]{border-radius:var(--dsw-radius-panel,12px) !important;}'
          + 'html [role="menu"]{border-radius:var(--dsw-radius-lg,10px) !important;}'
          + 'html [role="tooltip"]{border-radius:var(--dsw-radius-sm,6px) !important;}';
        // M2：开关（button[role="switch"] + 内层 span 是滑块）。滑块颜色本来就是 token
        // （--dsw-alias-switch-thumb，已建模），这里只补形状与过渡：
        // 轨道圆角跟随形状预设，滑块用 inherit 与之配套；过渡 160ms，尊重「减少动态效果」。
        fxCss += 'html [role="switch"]{border-radius:var(--dsw-radius-lg,10px) !important;}'
          + 'html [role="switch"]>span{border-radius:inherit !important;'
          + 'transition:transform .16s cubic-bezier(.2,.8,.2,1),background-color .16s ease;}'
          + '@media (prefers-reduced-motion:reduce){html [role="switch"]>span{transition:none !important;}}';
        // M2：焦点环统一成主题的 brand-primary。宿主自己有一条策略——
        //   html[data-input-modality='pointer'] body :focus-visible { outline-color: transparent }
        // 那是它刻意「鼠标点击不留焦点环」的设计，不能覆盖。所以这里显式排除 pointer 模态，
        // 只在键盘（Tab）语境下接管，且不改宽度/偏移（用宿主自己的 2px/2px）。
        fxCss += 'html:not([data-input-modality="pointer"]) body :focus-visible{'
          + 'outline-color:var(--dsw-alias-brand-primary) !important;}';
        // 硬边档补充（M3：第三方插件自有类名，不是宿主哈希）：左侧栏「任务 / 定时」这类
        // 分段控件自己带 !important 与 inset 描边，token 到不了：
        //   容器  -> border-radius: var(--dsw-radius-sm,8px) + box-shadow: inset 0 0 0 .5px（那条 inset 就是外框线）
        //   指示块 -> border-radius:6px !important + border:.5px solid（选中态那圈线）
        // 所以只在 data-zr-sharp（radius 全 0 的硬边主题）下接管：圆角归 0、线全去掉，
        // 选中态靠底色区分。圆角主题一个字不受影响。
        // 只压圆角与「按钮自己那圈线」，容器外框线保留——用户明确要那条外框还在。
        // 同时按语义选择器兜住通用实现：[role=tablist] 容器 + [role=tab] 标签 +
        // 子级的 aria-hidden 指示块（多数分段控件都是这个结构），这样换一个插件实现
        // 也不必再加类名。
        fxCss += 'html[data-zr-sharp] .dsh-st-shell-segmented-tabs,'
          + 'html[data-zr-sharp] .dsh-st-settings-tabs,'
          + 'html[data-zr-sharp] [role="tablist"]{'
          + 'border-radius:0 !important;}'
          + 'html[data-zr-sharp] .dsh-st-shell-segmented-tabs>span[aria-hidden="true"],'
          + 'html[data-zr-sharp] .dsh-st-settings-tabs>span[aria-hidden="true"],'
          + 'html[data-zr-sharp] [role="tablist"]>span[aria-hidden="true"]{'
          // 选中态只靠底色区分太弱：宿主各层表面（layer-1/3/4）彼此对比只有 1.0–1.05，
          // 12 套主题 × 两态全部低于 3:1，所以这里补一条品牌色下划线。
          // brand-primary 对 layer-1 最低 3.85:1（zhuoer/dark），过 UI 组件 3:1 门槛。
          + 'border-radius:0 !important;border:0 !important;'
          // 用户要「浅一些」：品牌色降到 60% 不透明度（color-mix 只淡这条线，不动指示块底色）。
          // 代价要写明：合成后对 layer-1 最低 2.09:1（knot/dark）、平均 3.12:1，
          // 低于 UI 组件 3:1；可辨识性由同时给选中标签加的 600 字重承担（非颜色信号）。
          + 'box-shadow:inset 0 -2px 0 color-mix(in srgb, var(--dsw-alias-brand-primary) 60%, transparent) !important;}'
          + 'html[data-zr-sharp] .dsh-st-shell-segmented-tabs [role="tab"],'
          + 'html[data-zr-sharp] .dsh-st-settings-tabs [role="tab"],'
          + 'html[data-zr-sharp] [role="tablist"] [role="tab"]{'
          + 'border-radius:0 !important;border:0 !important;}';
        // 左右栏的拖拽分隔条：宿主实现是「元素宽 0 + ::before 画 0.5px 竖线」，
        // 命中区只有半像素，鼠标很难精确压住，所以拖动时也没有任何反馈。
        // 这里补两件事：
        //   1) ::after 撑出 4px 透明热区（absolute，不占布局），让边线变得好按；
        //   2) hover / 按住时把线换成本主题品牌色并加粗到 2px —— 颜色走 token，换主题自动跟。
        // ⚠️ 2026-12-14 用户实拍「打开右侧边栏后中间聊天不居中」后收窄：
        // 这里原本用「共有段」`ivider`（旧片段 `ivider_` 去尾部下划线）一条通吃，理由是
        // 主布局是 xxx_divider、右侧 dock 是 xxx_tabLayoutDivider。但宿主里**还有两个名字含
        // Divider 的元素**：聊天流里的 runningDivider（宿主写的是 position:absolute）与
        // 工具面板里的 ioDivider。我们这条 `[class*="ivider"]{position:relative}` 特异性 (0,1,1)
        // 压过宿主的 (0,1,0)，把 runningDivider 从 absolute 改成了 relative ——
        // absolute 脱离文档流、relative 不脱离，于是聊天流里凭空多出一个占位，内容随之偏移。
        // 所以改成**显式两个片段**，只认我们真正想接管的那两条拖拽分隔条。
        const ZR_DIV = '[class*="_divider"],[class*="_tabLayoutDivider"]';
        fxCss += 'html ' + ZR_DIV + '{position:relative;}'
          + 'html ' + ZR_DIV + '::after{content:"";position:absolute;top:0;bottom:0;left:-2px;width:4px;}'
          + 'html ' + ZR_DIV + ':hover::before,'
          + 'html ' + ZR_DIV + ':active::before{'
          + 'background:var(--dsw-alias-brand-primary) !important;'
          + 'width:2px !important;left:-1px !important;}';
        // 通用兜底：不认宿主的类名，只认 cursor。命中时由 JS 往 body 挂一根
        // fixed 高亮条（不碰宿主 DOM，避免 React 重渲染把节点吃掉）。
        fxCss += 'html .zp-rz-bar{position:fixed;width:2px;z-index:2147483000;pointer-events:none;'
          + 'background:var(--dsw-alias-brand-primary);opacity:0;transition:opacity .12s ease;}'
          + 'html .zp-rz-bar[data-on="1"]{opacity:1;}';
        // 对话轮次刻度尺挪到左边。注意：只改位置不够，内部是「按贴右设计」的，
        // 必须一并镜像三处，否则会出现「位置在左、朝向还朝右」的错位：
        //   1) 容器：宿主的 right:12px → right:auto + left:2px；
        //      选 nav[class*="_frame"] 而不是 [class*="_frame"]，后者会连主框架一起命中。
        //   2) 刻度条：._mark::before 原本 right:0 + transform-origin:100%（贴右、从右收缩），
        //      改成 left:0 + 0%，变成贴左、从左展开；focus 态的两条规则也要跟着镜像。
        //   3) 悬停预览：它是 nav 的直接子元素，位置由 JS 算成内联 left（固定发布在刻度尺
        //      左侧约 -310px）。左移后整块会弹到屏幕外 —— 用 transform 平移「自身宽 + 48px」
        //      （48 = 刻度尺宽 28 + 两侧各 10 的间隙），预览就改成朝右伸出。
        // 预览用 nav > 的选择器限定：页面里还有 _previewPrompt / _previewResponse 等同名族。
        // 品牌徽标（SVG）：底框是 <rect fill="currentColor">（= 正文色 label-primary），
        // 字母是 fill="var(--dsw-alias-label-primary-inverted)"。本主题里这两个值太接近
        // （深色 #bcbcc0 vs #f0f0f2、浅色两边都偏深），所以「HARNESS」在两个模式下都糊。
        // 正确的反白关系是「底=正文色、字=页面底色」，把字母改成 bg-base 后明暗自动成立；
        // CSS 的 fill 能压过 SVG 的 presentation attribute，不需要宿主配合。
        // 侧栏右缘竖线 —— Web 端与桌面端必须一致（用户实测对比过两端截图）。
        // Web 端那条线是 DSH 原生画的；桌面端没有，因为侧栏的 border-right-style 是 none、
        // 宽度 0。所以「只改 border-right-color」在桌面端永远画不出线，必须用 border-right
        // 简写把 宽度/样式/颜色 一起钉死（Web 端基线恰好是 1px solid，浏览器里看不出差别，
        // 这个坑只在桌面端暴露）。通贯整个窗口高度（含桌面端标题栏）。
        // 曾试过「border 透明 + 伪元素从标题栏下方起画」，顶部断了一截，已回退，别再改。
        // 默认按 border-l3 画（= Web 端原生那条的观感），所有主题通用；
        // 灯塔（beacon）的设计特征是高对比分隔线，再单独提到 border-l4。
        // 选择器用 html 前缀而不是 data-zr-base：自定义主题（marker 是 c1:dark 之类）也要有线。
        fxCss += 'html :is([class*="sidebarCol"],div:has(> [data-slot="sidebar"])){'
          + 'border-right:1px solid var(--dsw-alias-border-l3,transparent) !important;}'
          + 'html[data-zr-base="beacon"] :is([class*="sidebarCol"],div:has(> [data-slot="sidebar"])){'
          + 'border-right:1px solid var(--dsw-alias-border-l4,#9a9a9a) !important;}'
          // B（issue #7 · 侧栏独立字体）：那段规则由 zrSidebarFontCss 生成（纯函数，可单测）。
          // 只在用户真的设了侧栏字体时才发（空 = 零开销）。
          // 栈序与全局一致：宿主正文字体 > 侧栏字体 > 界面字体 > 主题自带栈。
          + (pref.sidebarFont ? zrSidebarFontCss(fontMeta.prefix, fontMeta.uiTail) : '')
          // 语义锚点兜底（宿主 CSS Modules 类名改了就失效）：真机实测 `[data-slot="sidebar"]` 是
          // `_sidebarCol` 的**子节点**且 display:contents（0×0，不能上色），只能用 `:has(> …)` 反选回
          // 那个真正上色的盒子——实测与 `[class*="sidebarCol"]` 命中同一个元素。
          // 用 `:is()` 而非逗号列表：`:is()` 宽容，老宿主不认 `:has()` 只丢那一条分支，类名兜底仍在。
          // DSH 的对话卡片圆角是写死的 28px，不读 --dsw-radius-*，单独用变量接管。
          // var() 未定义时整条声明失效，所以内置主题不受影响。
          // 宿主启动页的 `_card_so0he_24` 也含 `_card`：圆角只属于应用里的卡片，别把启动画面
          // 的透明卡片裁成 28px 圆角方块（与上面的玻璃面排除同一处启动 DOM，见 bgCssFor 注释）。
          + '[class*="_card"]:not([data-dsh-boot] *),[role="dialog"],[class*="_modal"]{'
          + 'border-radius:var(--zr-card-radius) !important;}'
        fxCss += 'html svg:has(#dsh-wordmark-badge-clip) [fill^="var(--dsw-alias-label-primary-inverted"]{'
          + 'fill:var(--dsw-alias-bg-base) !important;}'
          + 'html nav[class*="_frame"]{right:auto !important;left:2px !important;}'
          + 'html nav[class*="_frame"]>[class*="_preview"]{'
          + 'transform:translateX(calc(100% + 48px)) !important;}'
          + 'html [class*="_mark"]::before{right:auto !important;left:0 !important;'
          + 'transform-origin:0% center !important;}'
          + 'html [class*="_mark"]:focus-visible::before{transform:translateY(-50%) scaleX(1) !important;}'
          + 'html [class*="_mark"]:focus-visible::after{inset:0 auto 0 0 !important;}';
        ZR_SCALE = 1;
        // body{zoom} 已弃用：它会把布局坐标整体乘一个数，而宿主的侧栏拖拽是按 clientX 与列宽
        // 直接比较的，zoom≠1 时命中判定和宽度写回全部错位（表现为「点不中把手、拖的却是中栏」）。
        //
        // 字号缩放现在只有**一条**通路：宿主的三角色字号模型（见 16-font-scale.js）。
        // 原来这里是三条，其中两条是坏的：
        //   ① `:root{--dsh-content-font-size:14×k}` —— **完全无效**。宿主 presenter 把同一批
        //      变量以 **body 行内样式**写入，行内样式压过 :root 规则。真机读数：
        //      body 计算值 14px、html 计算值 18px —— 同一个变量两个值，气泡与代码块没跟上。
        //   ② 改写 `--dsw-font-*` 里的 px（比例式）—— 只覆盖 token 里的字面量，
        //      而 markdown token 里冻着 `calc(14px - 14px)`（见 themes.mjs），
        //      宿主改字号时 delta 变了、插件的 markdown 不动。
        // 现在：读宿主 fontSizes → 按档位缩放 → 写回 body 行内样式（与宿主同一个落点）。
        // 档位回到 100% 时写回宿主原值，等于完全不接管。
        //
        // 注意：宿主 presenter 也会写 body 行内这三个变量（每次 theme/change）。
        // 同一处竞争时**后写者赢** —— 我们每次 apply 都在宿主之后写，所以最终是我们赢；
        // 而宿主改字号会触发 theme/change → 插件重算 → 我们的缩放值重新落一次。
        //
        // 三条分支（2026-11-29 追问核查后收紧）：
        //   ① 档位 ≠ 100%：写缩放值，并记下「我们接管过」。
        //   ② 档位 = 100% 且我们接管过：还原成宿主原值（读得到才写），然后清标记。
        //   ③ 档位 = 100% 且我们从没接管过：**一个字节都不动**。
        //      宿主 presenter 已经写好了，插件不该多此一举 ——
        //      原来这里无条件还原，一旦快照读不到就会用兜底默认值把用户设的字号覆盖掉。
        const hostFontSizes = zrHostFontSizes(theme);
        const hostFontsKnown = zrHostFontsKnown(theme);
        let fontBranch = 'idle';
        if (pref.fontScale && pref.fontScale !== 100) {
          zrApplyFontSizes(zrScaleFontSizes(hostFontSizes, pref.fontScale));
          zrFontTakenOver = true;
          fontBranch = 'scaled';
        } else if (zrFontTakenOver) {
          // 读到宿主原值才写回去；读不到就把我们的行内声明摘掉，
          // 让变量退回样式表/继承 —— 宿主的真值会在下一次 presenter 写入时落回来。
          if (hostFontsKnown) zrRestoreFontSizes(hostFontSizes);
          else zrClearFontSizes();
          zrFontTakenOver = false;
          fontBranch = hostFontsKnown ? 'restored' : 'cleared';
        }
        // 诊断：把「这一轮字号走了哪条分支」写到 html 上。
        // 为什么需要：真机上没法直接看到插件内部状态 —— 宿主 presenter 也会写同一批
        // body 行内变量，所以「body 的值被改了」既可能是插件干的，也可能是宿主干的，
        // 光看 DOM 值区分不了。这个属性把两者分开，排障时才不会误判
        // （2026-11-29 追问核查时就因为这个误判过一次）。
        try {
          document.documentElement.setAttribute('data-zr-font-branch', fontBranch);
          document.documentElement.setAttribute('data-zr-font-known', hostFontsKnown ? '1' : '0');
          document.documentElement.setAttribute('data-zr-font-taken', zrFontTakenOver ? '1' : '0');
        } catch (e) { /* ignore */ }
        // 对话正文宽度：插件**不干预**（2026-12-14 收敛；机制与取舍见 00-core.js 的注释）。
        // 采用宿主的默认值 var(--dsh-chat-user-width, clamp(680px, 列宽×.64, 880px))：
        // 不设该变量时宽度自适应、由宿主居中；用户在设置里填的值写在宿主偏好键里照常生效。
        //
        // 试过且**不要再走**的路（各有副作用，均已撤回）：
        //   · 覆盖为固定值/百分比 → 拖不动，或与容器宽度循环 → 正文塌成一条竖排
        //   · 覆盖为 calc(var(--dsh-conversation-column-width)…) → 该变量 inherits:false 取不到 → 同样塌
        //   · 清宿主偏好键 → 抹掉用户在设置里填的值（如 960）
        //   · 强制滚动容器铺满（width / min-width）→ 触发宿主 ResizeObserver → 滚动条持续闪烁
        //   · margin-inline:auto 居中 → 色带、滚动条、手柄一起缩到内容列边
        // 「窄窗口下内容偏左」是宿主自身行为（停用插件后同样存在），插件侧无法同时满足铺满与不闪。
        //
        // 界面字体（2026-12-18 · issue #7 方案 A）：**不再在这里下发**。
        // 以前是 `:root{--dsw-font-family:X !important}` + 四条 `html body [class*="_root"]` 之类的
        // font-family !important 兜底 —— 只有「自己没声明字体」的元素吃得到，而绝大多数文字走的是
        // `font: var(--dsw-font-s-14)` 这类 shorthand，族名烘在里面，那四条规则压不住，
        // 于是「选了大字却只有侧栏变了」这类半生效很难解释。
        // 现在统一走 token 里的 var() 链（上面 tokens['--zr-font-ui'] 那一段），
        // 由宿主用户设置 > 插件选择 > 主题自带栈三级决定，覆盖率也不再取决于元素有没有自带声明。
        // 只在内容真的变了才重写：一次 textContent 赋值等于整表重新解析 + 全文档样式重算，
        // 而 apply 会被主题切换、底图可见度、字号滑块反复触发（每次 26–45 KB）。
        // @font-face 是常量：单独一张表，只写一次，避免每次 apply 把 4.6 MB 字体声明
        // 跟着 token 表一起重新解析。
        try {
          const fontEl = ensureStyleById(STYLE_ID + '-fonts');
          if (fontEl.__zrCss !== fontFaceCss) {
            fontEl.textContent = fontFaceCss;
            fontEl.__zrCss = fontFaceCss;
          }
        } catch (e) { /* ignore */ }
        // 可访问性三件套：两条默认就生效（焦点环、减少动画），一条显式开关（放大点击区）。
        // 前两条刻意不用优先级强制——我们的 <style> 后插入，同优先级即胜出；
        // 减少动画那段必须优先级强制（要盖掉宿主的 transition 声明），共 4 处。
        const a11yCss = ''
          + ':focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}'
          + 'button:focus:not(:focus-visible),a:focus:not(:focus-visible),input:focus:not(:focus-visible),select:focus:not(:focus-visible),textarea:focus:not(:focus-visible){outline:none;}'
          + '@media (prefers-reduced-motion: reduce){*,*::before,*::after{animation-duration:.001ms !important;animation-iteration-count:1 !important;transition-duration:.001ms !important;scroll-behavior:auto !important;}}'
          + 'html[data-zr-a11y-hit="1"] button,html[data-zr-a11y-hit="1"] [role="button"],html[data-zr-a11y-hit="1"] a[href]{min-height:44px;min-width:44px;}'
          // 2026-12-25：原来还有一条 [class*="_iconBtn"], [class*="_btn"] 的类名兜底，但宿主现在用
          // `<hash>_button` / `<hash>_iconButton` 且都是原生 button（当前 DOM 197 个按钮命中 0 个），
          // 旧片段只剩 highlight.js 的 `lh-snippet__btn-label-*` 与一处 goal 图标按钮的虚假命中——
          // 删除它，避免「放大点击区」误伤代码高亮的 span。上面的 button/[role=button]/a[href] 已覆盖。
          // 2026-12-08 补：上面那条只认 button / [role=button] / a[href]，
          // 而插件自己的两个小控件是**原生 input** —— 滑杆 <input type=range>（盒高 16px、
          // 拇指 12px）与色板 <input type=color>（26×22）。它们原来不在 44px 兜底里，
          // 开关了「44px 点击区」对这两类毫无作用（实测：勾上之后滑杆还是 16px）。
          + 'html[data-zr-a11y-hit="1"] input[type="range"],html[data-zr-a11y-hit="1"] input[type="color"]{min-height:44px;min-width:44px;}';
        // Markdown 排版：只动节奏，不动字号体系（字号由 fontScale 那三条通路负责）。
        // 容器片段是 **_markdown**（宿主的助手 Markdown 组件）。
        // 2026-12-14 宿主改名后：CSS Module 从「_markdown_<hash>_<n>」变成「<hash>_markdown」，
        // 旧片段 _markdown_ 整段消失（markdown 排版与标题配色会静默失效）。
        // 去掉尾部下划线后 "_markdown" 对新旧两种命名都成立 —— 这也是本次适配的总原则：
        // **片段只取到命名的共有前缀，不把分隔符写死**。
        // 副作用：现在也会命中 trajectory 的 _markdownPayload / _markdownPreview（同族的
        // Markdown 容器，套同一套排版节奏是期望行为，不是误伤）。
        //
        // 踩过的坑：之前这里写的是 _prose —— 那是「工具详情 JSON 树」组件的 CSS-module 名
        //（宿主里是 _1h1PMq_prose），跟助手正文毫无关系；[class*="_prose"] 恰好匹配到它，
        // 于是「排版节奏」和「标题配色」两条全都打偏，界面上一点变化都没有。
        // 教训：15-host-text.js 那张表是**按 px 字号**抽的，而 Markdown 规则用的是
        // var(--dsw-font-markdown-*)（没有 px），所以它根本不会出现在那张表里 ——
        // 不能拿它当「哪个类名是正文容器」的依据。要判断得看宿主里
        // 「xxx_markdown h1{font:var(--dsw-font-markdown-h1)}」这样的规则。
        //
        // 标题字号**不在这里写**（0.7.11，2026-12-02 复核）：宿主给的是
        //   .xxx_markdown h1{font:var(--dsw-font-markdown-h1)}   特异性 (0,1,1)
        // 而这里写成 `h1{font-size:1.5em}`（(0,1,2)）会把它整条压掉。后果不是「字号不对」
        // 这么轻：16-font-scale.js 把 themes.mjs 的冻结副本解冻成
        //   var(--dsh-content-font-delta)
        // 的功夫，在 h1–h3 上**完全没生效**（em 跟的是父级 font-size，不是那个 token）。
        // 实测三家取值（themes.mjs 12 主题一致）：h1 21/30、h2 19/28、h3 18/26，全部 700。
        // 对照旧值 1.5/1.3/1.12em×14px = 21 / 18.2 / 15.68 —— h3 差了 2.3px，肉眼可见。
        // 所以：字号交回宿主 token，这里只留行高与 margin（那是宿主管不到的部分）。
        // 想要别的标题尺度走「Markdown 精细化 → 标题字号」，那是显式选择，不是默认覆盖。
        // 行高与段距两条轴，解码见 zrMdRhythm（纯函数，有无头断言）。
        const md = zrMdRhythm(pref);
        const mdCss = ''
          + 'html [class*="_markdown"]{line-height:' + md.lh + ' !important;}'
          + 'html [class*="_markdown"] p{margin-block:' + md.p + 'em;}'
          + 'html [class*="_markdown"] h1{line-height:1.25;margin:1.2em 0 .5em;}'
          + 'html [class*="_markdown"] h2{line-height:1.3;margin:1.1em 0 .45em;}'
          + 'html [class*="_markdown"] h3{line-height:1.35;margin:1em 0 .4em;}'
          + 'html [class*="_markdown"] ul,html [class*="_markdown"] ol{margin-block:' + md.gap + 'em;padding-inline-start:1.4em;}'
          + 'html [class*="_markdown"] li{margin-block:' + (md.gap / 2) + 'em;}'
          + 'html [class*="_markdown"] blockquote{margin-block:' + md.gap + 'em;padding:' + (md.pad - 2) + 'px ' + md.pad + 'px;}'
          + 'html [class*="_markdown"] pre{padding:' + md.pad + 'px;line-height:1.55;}'
          + 'html [class*="_markdown"] table{margin-block:' + md.gap + 'em;}'
        // 列表标记的行高：宿主写死 24px（.xxx_markdown li::marker{line-height:24px}），
          // 而上面把容器行高改成 1.5/1.7/1.9（21 / 23.8 / 26.6px）—— 紧凑档 marker 偏低、
          // 舒展档偏高，序号与首行基线错开。inherit 让它跟容器走。
          + 'html [class*="_markdown"] li::marker{line-height:inherit;}'
          // 嵌套有序列表：宿主用 `:where(ul,ol) ol{list-style-position:inside;padding-left:0}`
          // 做紧凑处理，代价是**换行的第二行顶格**（编号不再悬挂）。中文列表项多是整句，
          // 这个毛病在长条目上非常显眼。改回 outside 恢复悬挂缩进。
          // 特异性：这里 (0,1,2) > 宿主 (0,1,1)。
          + 'html body [class*="_markdown"] :where(ul,ol) ol{list-style-position:outside;}'
          // 断行：宿主完全没做。pretty 让浏览器避免末行孤字（中文段落末行只剩一个「的」很常见）；
          // 标题用 balance 让多行标题两边长度均衡。不支持的旧内核自动忽略整条声明。
          + 'html [class*="_markdown"] :where(p,li,blockquote){text-wrap:pretty;}'
          + 'html [class*="_markdown"] :where(h1,h2,h3,h4,h5,h6){text-wrap:balance;}'
          // 全角标点：宿主 body 已开 text-autospace（中英混排），但没开 text-spacing-trim。
          // space-first = 行首的全角标点（「（《）挤掉多余空白，行尾保留（行尾标点不该被裁）。
          // 只作用在文本块上，不碰 pre/code（等宽代码里的全角标点不该被挤）。
          + 'html [class*="_markdown"] :where(p,li,blockquote,th,td){text-spacing-trim:space-first;}'
          // 表格数字列：宿主只给了字体 token，没开等宽数字。对比表里的数字经常上下不对齐，
          // tabular-nums 让每个数字占同样宽度（对中文无影响，只影响数字字形）。
          + 'html [class*="_markdown"] :where(th,td){font-variant-numeric:tabular-nums;}'
          // 任务列表的勾选框：宿主把它画成 label-secondary（灰），和正文里的强调完全没有关系。
          // 勾上之后那块颜色本该是「已完成」的语义色，用主题品牌色才跟整套配色同源。
          // 特异性 html(0,0,1)+attr(0,1,0)+input(0,0,1)+attr(0,1,0) = (0,2,2)，压过宿主 (0,2,1)。
          + 'html [class*="_markdown"] input[type=checkbox]{accent-color:var(--dsw-alias-brand-primary);}';
        // 标题配色：宿主只给了 h1/h2/h4 的字体 token，没有颜色 token。
        // 所以这层由我们从「品牌色 + 正文色」推：soft 用 55/45 混，brand 用 80/20 混（混正文能保住对比度）。
        // 用 color-mix 而不是预先算 hex：主题换色、强调色、明暗切换时它自动跟着走，不用重算。
        const headCss = pref.mdHeading === 'follow' ? ''
          : (pref.mdHeading === 'brand'
            ? 'html[data-zr-mdhead="brand"] [class*="_markdown"] h1,html[data-zr-mdhead="brand"] [class*="_markdown"] h2,html[data-zr-mdhead="brand"] [class*="_markdown"] h3,html[data-zr-mdhead="brand"] [class*="_markdown"] h4,html[data-zr-mdhead="brand"] [class*="_markdown"] h5,html[data-zr-mdhead="brand"] [class*="_markdown"] h6{color:color-mix(in srgb,var(--dsw-alias-brand-primary) 80%,var(--dsw-alias-label-primary));}'
            : 'html[data-zr-mdhead="soft"] [class*="_markdown"] h1,html[data-zr-mdhead="soft"] [class*="_markdown"] h2,html[data-zr-mdhead="soft"] [class*="_markdown"] h3,html[data-zr-mdhead="soft"] [class*="_markdown"] h4,html[data-zr-mdhead="soft"] [class*="_markdown"] h5,html[data-zr-mdhead="soft"] [class*="_markdown"] h6{color:color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,var(--dsw-alias-label-primary));}');
        // 步骤过程组头的活动图标：宿主把它画成 color:inherit（跟着文字色走），
        // 所以想上语义色必须**给图标元素单独设 color**——它没有自己的颜色规则。
        // 宿主在图标 span 上留了稳定属性 data-step-process-icon，用它选中比猜类名可靠。
        // 活动类别（宿主共 13 种）：读类 / 写类 / 执行类 / 提问 / 思考 / 其余。
        // 步骤过程组头的活动图标：宿主把它画成 color:inherit（跟着文字色走），
        // 所以想上语义色必须**给图标元素单独设 color**——它自己没有颜色规则。
        // 宿主在图标 span 上留了稳定属性 data-step-process-icon，用它选中比猜类名可靠
        // （类名带构建哈希：BE0jCW_activityIcon）。
        //
        // 语义分三类（宿主共 13 种活动）：
        //   蓝＝在看（读文件/读图/搜索/抓网页）；琥珀＝在改或问你（写/改/计划/提问）；
        //   品牌色＝在想或在跑（思考/工具/命令/代码/子代理）。
        // 宿主**没有**信息蓝语义 token（link 等于品牌色），所以蓝取自原始调色板
        // --dsw-static-blue-*，并按明暗选档保证对底色 ≥3:1（图标属 UI 图形，走 1.4.11）。
        // 步骤过程组头的活动图标：宿主把它画成 color:inherit（跟着文字色走），
        // 所以想上语义色必须**给图标元素单独设 color**——它自己没有颜色规则。
        // 宿主在图标 span 上留了稳定属性 data-step-process-icon，按钮上有 data-process-activity。
        //
        // 配色方案（0.6.38 第一版失败的教训）：
        //   第一版用「品牌色 / 琥珀 / 蓝」，实测截图里 6 个图标全是同一个 #b5342a——
        //   因为卓尔的品牌色**本身就是红**，而最常见的 5 类活动全被分到品牌色，
        //   于是「语义色」退化成「一种颜色」。所以这一版**不再用品牌色**。
        //
        // 第二版：色相固定（紫=思考 / 蓝=执行 / 绿=查看 / 琥珀=改动与提问），
        // 亮度由 color-mix 混**主题正文色**决定：
        //   浅色主题正文是深色 → 混出的色变深（琥珀 500 实测在浅底只有 1.72:1，混完就有 4:1+）；
        //   深色主题正文是浅色 → 混出的色变亮。
        // 于是任何主题、任何明暗都读得清，同时保留色相；正文色是主题派生的，结果仍带主题气质。
        // 每条先写一次裸色值：浏览器不认 color-mix 时会回退到它（不会变成没颜色）。
        const TEXTMIX = 'var(--dsw-alias-label-primary)';
        const hueMix = function (token) {
          // 色相占 55%：实测 65% 时琥珀在浅底只有 2.87:1（门禁报红），
          // 55% 时最差 3.37:1，四个色相在明暗两档都 ≥3:1。
          return 'color:var(' + token + ');color:color-mix(in srgb,var(' + token + ') 55%,' + TEXTMIX + ');';
        };
        // 单步过程行（DSH 0.3.0-rc.5 起的结构）：上面的 data-step-process-icon /
        // data-process-activity 只存在于折叠的组头活动图标上；展开后的每一行
        // 由宿主的 DisclosureRow 渲染，行上只有 data-disclosure-row，图标放在
        // leading > iconIdle 里继承行文字色（label-tertiary），活动类型挪到了
        // 外层根的 data-variant / data-tool 上（think / read / search / bash /
        // write / edit / code / others）。所以组头规则一展开就失效、整列退回米黄。
        // 这里只认 data-* 契约（不碰带构建哈希的类名），作用域限定在对话流
        // [data-chat-flow-key]，且只命 header 正下方的行——展开体里的嵌套披露行
        // 不在选择器里，不会被一起染色。
        const procRowLeaf = '[data-disclosure-header="true"]>[data-disclosure-row="true"]>[class*="_leading"]>[class*="_iconIdle"]';
        const procRow = function (scope) {
          return 'html[data-zr-proc="1"] [data-chat-flow-key] ' + scope + ' ' + procRowLeaf;
        };
        const procCss = pref.procIconColor ? (
          'html[data-zr-proc="1"] [data-step-process-icon]{' + hueMix('--dsw-static-violet-400') + '}'
          + 'html[data-zr-proc="1"] [data-process-activity="thinking"] [data-step-process-icon]{' + hueMix('--dsw-static-violet-400') + '}'
          + 'html[data-zr-proc="1"] [data-process-activity="tools"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="commands"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="code"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="subagents"] [data-step-process-icon]{' + hueMix('--dsw-static-blue-500') + '}'
          + 'html[data-zr-proc="1"] [data-process-activity="read"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="readImage"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="search"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="webSearch"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="webFetch"] [data-step-process-icon]{' + hueMix('--dsw-static-green-500') + '}'
          + 'html[data-zr-proc="1"] [data-process-activity="edit"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="write"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="plan"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="questions"] [data-step-process-icon]{' + hueMix('--dsw-static-amber-500') + '}'
          // 单步过程行：色相与组头同一套（紫=思考 / 蓝=执行与工具 / 绿=查看与上下文注入 / 琥珀=改动与提问）。
          // 蓝在前、琥珀在后：ask_user_question / todo_write 的 data-variant 是 others，
          // 靠后面的 [data-tool=…] 规则以同特异性胜出，分到琥珀。
          + procRow('[data-variant="think"]') + '{' + hueMix('--dsw-static-violet-400') + '}'
          + procRow('[data-variant="read"]') + ',' + procRow('[data-variant="search"]') + '{' + hueMix('--dsw-static-green-500') + '}'
          + procRow('[data-variant="bash"]') + ',' + procRow('[data-variant="code"]') + ',' + procRow('[data-variant="others"]') + '{' + hueMix('--dsw-static-blue-500') + '}'
          + procRow('[data-variant="edit"]') + ',' + procRow('[data-variant="write"]') + ','
          + procRow('[data-tool="ask_user_question"]') + ',' + procRow('[data-tool="todo_write"]') + '{' + hueMix('--dsw-static-amber-500') + '}'
          // 上下文注入行没有 data-variant，只有固定的 context-injection 图标名，用它认领到「查看」绿。
          + procRow('') + ':has(>svg[data-icon="dsw-icon-context-injection-outline-regular"]){' + hueMix('--dsw-static-green-500') + '}'
        ) : '';
        // ---- Markdown 精细化（0.6.41）----
        // 宿主对助手正文（_markdown 容器）的规则实测：
        //   标题 h1-h3 margin 32px 0 16px；代码块**只有底色**（无边框无圆角）；
        //   表格**只有字体**（无边框无斑马纹）；引用块 2px 左边框 + 14px 内缩。
        // 这四处正是「看起来糙」的主要来源，而它们都可以只用**主题 token** 覆盖——
        // 颜色全部取自主题（border-l1/l2、bg-layer-1、brand-primary），
        // 所以明暗两档天然正确，不需要像上一版那样按明暗挑静态色档位。
        const MDC = ZR_MDC;
        // let 而不是 const：下面按开关逐段 mdFine += … 追加规则（const 追加会抛 TypeError）。
        let mdFine = '';
        if (pref.mdHeadSize === 'compact' || pref.mdHeadSize === 'clear') {
          // 标题字号策略。特异性 html body [class*="_markdown"] hN = (0,1,3)，
          // 压过「排版节奏」的 (0,1,2) 与宿主的 (0,1,1) —— 后者用 font 简写，
          // 简写只重置 font-* 与 line-height，不涉及 color，所以颜色我们另管。
          const hsz = pref.mdHeadSize === 'compact'
            ? [['h1', 1.24, 1.32], ['h2', 1.12, 1.34], ['h3', 1.04, 1.38], ['h4', 1, 1.4]]
            : [['h1', 1.62, 1.24], ['h2', 1.4, 1.28], ['h3', 1.2, 1.34], ['h4', 1.06, 1.38]];
          hsz.forEach((t) => {
            mdFine += MDC + ' ' + t[0] + '{font-size:' + t[1] + 'em;line-height:' + t[2] + ';}';
          });
        }
        if (pref.mdCode === 'line' || pref.mdCode === 'card') {
          mdFine += MDC + ' .md-code-block{border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);}';
          if (pref.mdCode === 'card') {
            mdFine += MDC + ' .md-code-block{background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1);}';
          }
        }
        // 规则与理由见 zrTableFineCss（首末列内边距要塞回去，否则内容贴着竖线）。
        mdFine += zrTableFineCss(MDC, pref.mdTable);
        if (pref.mdQuote === 'strong') {
          mdFine += MDC + ' blockquote{border-left:3px solid var(--dsw-alias-brand-primary);'
            + 'background:var(--dsw-alias-bg-layer-1);padding:8px 12px;'
            + 'border-radius:0 var(--dsw-radius-sm) var(--dsw-radius-sm) 0;}';
        }
        const nextCss = css + extra + bgCss + fxCss + brandCss + a11yCss + mdCss + headCss + procCss + mdFine;
        zrCommitCss(nextCss, extra, theme, pref);
        // 背景显示开关：标注当前是「空态」还是「会话中」，供上面的 CSS 选择器使用
        try {
          const rootEl = document.documentElement;
          // 无底图（含纯配色）时的状态钩子：live-state 的 L1 光环只在 bg="off" 时接替底纹呼吸。
          rootEl.setAttribute('data-zr-bg', bgUrl ? 'on' : 'off');
          rootEl.setAttribute('data-zr-bg-empty', pref.bgOnEmpty === false ? '0' : '1');
          rootEl.setAttribute('data-zr-bg-session', pref.bgOnSession === false ? '0' : '1');
          // ⚠️ **底图丢失的可见标记**（2026-12-01 真机坐实）。
          // 现象：pref 说「有底图」（source=image + key），但 IndexedDB 里那张图不在 ——
          //   换 origin（web profile 换端口 / 换浏览器 / 清站点数据）就会这样：
          //   pref 能从服务端镜像恢复，**图字节只在浏览器的 IndexedDB 里，恢复不了**。
          // 后果（比「底图没显示」更严重）：玻璃分支会铺一条空 url 的图并把主栏刷成 transparent，
          //   实测主栏 background-color 变成 rgba(0,0,0,0)，连主题底色都没了。
          // 现在：① 玻璃分支在缺底图时整体退到安全态（见 bgCssFor 里的 !bgUrl 早返回）；
          //   ② 这里打一个标记，面板据此**给用户看**一条提示 ——
          //   以前只有诊断日志里记一笔 bgUrl:""（真机 11-29 的记录就是空的），
          //   用户只看到「底图没了」，没有任何解释。
          // 标记值：'1' = 声明有底图但取不到；'0' = 正常（没有底图声明，或图在）。
          try {
            const declares = !!(specBg && specBg.source === 'image' && (specBg.key || specBg.keyLight));
            const missing = declares && !bgUrl;
            rootEl.setAttribute('data-zr-bg-missing', missing ? '1' : '0');
          } catch (e) { /* ignore */ }
          // A3：变量已经写完了，隔帧回读看有没有被别的插件盖掉（冲突只上报，不改行为）。
          try { scheduleConflictProbe(tokens); } catch (e) { /* ignore */ }
          const markState = function () {
            const empty = Boolean(document.querySelector('[class*="composerHero"]'));
            rootEl.setAttribute('data-zr-state', empty ? 'empty' : 'session');
          };
          // 状态标注与观察器只服务底图相关的 CSS（data-zr-state / bg 开关）；
          // 没开底图时它们纯属白付成本，直接跳过。
          // 关掉底图时还要把已经挂上的观察器断开：否则 AI 流式输出每 200ms 都会触发一次回调。
          if (!bgUrl && zrSkinObs) {
            try { zrSkinObs.disconnect(); } catch (e) { /* ignore */ }
            zrSkinObs = null;
          }
          if (bgUrl) markState();
          if (bgUrl && !zrSkinObs) {
            zrSkinObs = new MutationObserver(function () {
              clearTimeout(zrSkinT);
              zrSkinT = setTimeout(function () {
                markState();
                // 守卫：dsh-theme-palette 这类插件会用它自己的 <style> 覆盖同一批
                // CSS 变量，同优先级下后写者赢。检测到我们的 style 不在末尾就移回去，
                // 否则切主题后部分组件（右键菜单、悬停卡）会停在对方的配色上。
                try {
                  const el = document.getElementById(STYLE_ID);
                  const head = document.head || document.documentElement;
                  if (el && head && el.parentNode) {
                    const styles = head.querySelectorAll('style');
                    if (styles.length && styles[styles.length - 1] !== el) head.appendChild(el);
                  }
                } catch (e) { /* ignore */ }
              }, 200);
            });
            zrSkinObs.observe(document.body, { childList: true, subtree: true });
          }
        } catch (e) { /* 状态标注失败不影响主题 */ }
        document.documentElement.setAttribute('data-dsh-zhuoer', pref.theme + ':' + scheme);
        // 自定义主题的 marker 是它自己的 id，但 SHAPES / 边线这类「按主题特性」的规则
        // 要按它克隆的 base 生效，否则自定义一个 beacon base 的主题就拿不到灯塔那套提亮边线。
        document.documentElement.setAttribute('data-zr-base', effTheme);
        document.documentElement.setAttribute('data-zr-a11y-hit', pref.a11yHit ? '1' : '0');
        document.documentElement.setAttribute('data-zr-mdhead', pref.mdHeading || 'soft');
        document.documentElement.setAttribute('data-zr-proc', pref.procIconColor ? '1' : '0');
        // 硬边档判定：读计算值而不是看 pref —— 形状可能来自主题预设、半径缩放滑块
        // 或自定义锚点，只有算出来的 radius 才代表「这套主题真的是直角」。
        // 第三方控件（左侧栏分段 tabs）的圆角/边线只在 data-zr-sharp 下被接管。
        try {
          let radiusSm = '';
          try { radiusSm = getComputedStyle(document.documentElement).getPropertyValue('--dsw-radius-sm').trim(); } catch (e) { radiusSm = ''; }
          // 两道判据任一成立就接管第三方控件：显式勾选，或这套主题本身就是直角
          //（形状滑块选「直角」时 radiusScale=0，所有 radius token 变 0）。
          const sharp = pref.sharp === true || (radiusSm !== '' && parseFloat(radiusSm) <= 2);
          if (sharp) document.documentElement.setAttribute('data-zr-sharp', '1');
          else document.documentElement.removeAttribute('data-zr-sharp');
        } catch (e) { /* 读不到计算值就当非硬边，宁可不改 */ }
        // 探针与采样整段收进独立函数：report() 在生产里是空操作，但参数会先求值，
        // 只在 zrDebug() 下调用（审计 R1/R2）。
        if (zrDebug()) zrDiagProbe(decls, pref, scheme, tokens, bgUrl, css);
        try {
          // 自检口：控制台/自动化都能一眼看出 overrideTokens 这条路径是否真的生效了。
          window.__dshOpenclawSkin = {
            theme: pref.theme, scheme: scheme,
            tokens: Object.keys(tokens).length,
            overrideApplied: !!overrideApplied,
            version: PVERSION,
          };
          // 收进调试闸门：每次 apply 都打一行，生产环境属于噪声。
          if (zrDebug()) console.info('[zhuoer-theme] applied', pref.theme, scheme, Object.keys(tokens).length, 'tokens · overrideTokens', overrideApplied ? 'ok' : 'skipped');
        } catch (e3) { /* ignore */ }
        try { document.documentElement.removeAttribute('data-zr-apply-error'); } catch (e3) { /* ignore */ }
      } catch (e2) {
        // 以前整段静默：主题不落地、面板却显示新选中项，用户感知只是「点了没反应」。
        // 留一条控制台与 DOM 标记，排障时能直接区分「没应用」和「应用了但被覆盖」。
        const msg = String((e2 && e2.message) || e2);
        try { console.warn('[zhuoer-theme] applyTokens failed:', msg); } catch (e3) { /* ignore */ }
        try { document.documentElement.setAttribute('data-zr-apply-error', msg.slice(0, 200)); } catch (e3) { /* ignore */ }
        try { report({ phase: 'apply-failed', message: msg }); } catch (e3) { /* ignore */ }
      }
      return dispose;
    }

    // 样式提交（2026-12-07 从 applyTokens 抽出）：<style> 写入 + extra 定向表接管。
    // 输入只有「拼好的 CSS」与「extra 段」，不再与上游上百个局部变量纠缠。
    function zrCommitCss(nextCss, extra, theme, pref) {
      const styleEl = ensureStyle();
      if (styleEl.__zrCss !== nextCss) {
        styleEl.textContent = nextCss;
        // 照片采样是异步的：记住重算入口，采样回来后再算一遍（值稳定后不再触发）。
        zrReapply = function () { try { applyTokens(theme, pref); } catch (e) { /* ignore */ } };
        // 样式表写完后再量图标颜色：否则量到的是注入前的继承色。
        try { zrIconProbe(); } catch (e) { /* ignore */ }
        styleEl.__zrCss = nextCss;
      }
      // extra（菜单 / 代码块定向修正）最容易被别的插件压掉：各自 <style> 后插入就赢。
      // adoptedStyleSheets 排在文档样式表之后，同优先级稳定胜出；不支持的环境退回 <style>。
      try {
        if (document.adoptedStyleSheets && typeof CSSStyleSheet === 'function') {
          // A2：这张表不再挂 window（理由见文件头 zrExtraSheet 的声明处）。
          // 认领上一任闭包留下的表：同一文档里它还在，直接接管，避免重复注入。
          if (!zrExtraSheet || zrExtraSheet.__zrMark !== ZR_SHEET_MARK) zrExtraSheet = findZrExtraSheet();
          if (!zrExtraSheet) {
            zrExtraSheet = new CSSStyleSheet();
            try { zrExtraSheet.__zrMark = ZR_SHEET_MARK; } catch (e2) { /* ignore */ }
            document.adoptedStyleSheets = document.adoptedStyleSheets.concat([zrExtraSheet]);
          }
          // 缓存键 = 文本 + 宿主戳。只比文本会漏掉「文本没变但宿主换了」的情形
          // （宿主升级、切明暗都可能让同一段 extra 落到不同语境）。
          const zrExtraKey = extra + '|' + HOST_ASAR_STAMP;
          if (zrExtraKey !== zrExtraCached) {
            zrExtraSheet.replaceSync(extra);
            zrExtraCached = zrExtraKey;
          }
        }
      } catch (e) { /* 老 Chromium 没有 adoptedStyleSheets */ }
    }
    // 诊断探针（2026-12-07 从 applyTokens 抽出）：shadow 注入 + 一轮 report 采样。
    // 只在 zrDebug() 下调用——report 的参数会先求值，扫描与计算都不便宜（审计 R1/R2）。
    function zrDiagProbe(decls, pref, scheme, tokens, bgUrl, css) {
      // 同步注入 open shadow root（closed 的无法访问，只能靠继承）。
      // 全 DOM 扫描不便宜：只在 debug 下跑。生产路径靠 CSS 变量继承，
      // shadow host 拿不到的是个别组件，代价不值得每次 apply 都扫一遍。
      let shadowInjected = 0;
      try {
        for (const host of (zrDebug() ? document.querySelectorAll('*') : [])) {
          const sr = host.shadowRoot;
          if (!sr) continue;
          let s = sr.getElementById ? sr.getElementById(STYLE_ID) : null;
          if (!s) {
            s = document.createElement('style');
            s.id = STYLE_ID;
            sr.appendChild(s);
            shadowInjected++;
          }
          s.textContent = ':host, :host *{' + decls + '}';
        }
      } catch (e) { /* ignore */ }
      // 探针：底图到底有没有落到计算样式里。
      // 查的元素必须与实际挂载点一致：底图挂在 [class*="_centerCol"]::before 上
      //（见上面 bgCss），此前这里查的是 body::before —— 永远查不到，于是底图
      // 即使 404 也看不出问题。
      try {
        const bgHost = document.querySelector('[class*="_centerCol"]') || document.body;
        const bcs = getComputedStyle(bgHost, '::before');
        const styleEl = document.getElementById(STYLE_ID);
        report({
          phase: 'bg-verify',
          probeHost: bgHost === document.body ? 'body' : 'centerCol',
          beforeImg: String(bcs.backgroundImage || '').slice(0, 48),
          beforeOpacity: bcs.opacity,
          beforeContent: bcs.content,
          styleLen: styleEl ? String(styleEl.textContent || '').length : -1,
          bgImageLen: pref.bgImage ? pref.bgImage.length : 0,
          opaque: (function () {
            // 找出盖住底图的不透明大块容器
            const out = [];
            const vw = window.innerWidth, vh = window.innerHeight;
            for (const el of (zrDebug() ? document.querySelectorAll('*') : [])) {
              let cs;
              try { cs = getComputedStyle(el); } catch (e) { continue; }
              const m = String(cs.backgroundColor).match(/[\d.]+/g);
              if (!m || m.length < 4) continue;
              if (Number(m[3]) < 0.85) continue;
              const r = el.getBoundingClientRect();
              if (r.width * r.height < vw * vh * 0.25) continue;
              out.push({ tag: el.tagName, cls: String(el.className || '').slice(0, 36), bg: String(cs.backgroundColor).slice(0, 24) });
              if (out.length >= 6) break;
            }
            return out;
          })(),
        });
      } catch (e) { report({ phase: 'bg-verify-failed', message: String((e && e.message) || e) }); }
      // 探针：确认当前协议下能否取到主题底图（dsh-app:// 与 http:// 的路由行为可能不同）。
      // 只在换图后探一次：拖可见度/字号会高频 apply，同一个 URL 没必要反复发。
      if (bgUrl && zrBgProbedUrl !== bgUrl) {
        zrBgProbedUrl = bgUrl;
        try {
          fetch(bgUrl).then(function (resp) {
            report({ phase: 'bg-probe', url: bgUrl, status: resp.status, contentType: String(resp.headers.get('content-type') || '') });
          }).catch(function (err) {
            report({ phase: 'bg-probe', url: bgUrl, error: String((err && err.message) || err) });
          });
        } catch (e) { /* ignore */ }
      }
      report({ phase: 'applied', theme: pref.theme, scheme: scheme, mode: pref.mode, bgSource: pref.bgSource, bgUrl: bgUrl, bgStyle: pref.bgStyle, bgOpacity: pref.bgOpacity, dshPref: (function () { try { const t = theme.getTheme(); return t && (t.preference || t.mode || t.scheme); } catch (e) { return null; } })(), tokens: Object.keys(tokens).length, cssBytes: css.length, styleInDom: Boolean(document.getElementById(STYLE_ID)) });
      // 注入后实测：变量算出来的值 vs 元素真实渲染色，用来判断「变量生效但没被使用」还是「变量被覆盖」
      try {
        const rootCs = getComputedStyle(document.documentElement);
        const bodyCs = getComputedStyle(document.body);
        const sampleSelectors = ['[class*="sidebarCol"]', '[class*="sidebar"]', 'main'];
        const samples = {};
        for (const sel of sampleSelectors) {
          try {
            const el = document.querySelector(sel);
            if (el) {
              const cs2 = getComputedStyle(el);
              samples[sel] = { bg: cs2.backgroundColor, color: cs2.color, font: String(cs2.fontFamily).slice(0, 40) };
            }
          } catch (e) {}
        }
        let varCount = 0;
        for (const p of rootCs) if (p.startsWith('--dsw-')) varCount++;
        const styleEls = [...document.querySelectorAll('style')].map((s) => ({ id: s.id, len: (s.textContent || '').length }));
        // 逐层探变量：如果某个祖先容器上另有定义，组件读到的是那份
        const chain = [];
        let el = document.body;
        for (let d = 0; el && d < 5; d++) {
          try {
            const cs3 = getComputedStyle(el);
            chain.push({
              tag: el.tagName,
              cls: String(el.className || '').slice(0, 40),
              bgBase: String(cs3.getPropertyValue('--dsw-alias-bg-base')).trim(),
              fontBase: String(cs3.getPropertyValue('--dsw-font-family')).slice(0, 30),
              selfBg: cs3.backgroundColor,
            });
          } catch (e) {}
          el = el.firstElementChild;
        }
        report({ phase: 'chain', chain: chain });
        // 代码块探针：找出 DSH 实际用哪个变量画代码块底色
        try {
          // 穿透 shadow DOM 找 code/kbd，并记录所在根是否 shadow
          const visit = (rootEl, depth) => {
            const list = [];
            if (depth > 6 || !zrDebug()) return list;
            for (const el of rootEl.querySelectorAll('*')) {
              const tag = String(el.tagName).toLowerCase();
              const cls = String(el.className || '');
              if (tag === 'code' || tag === 'kbd' || /inline|code|tag/i.test(cls)) {
                const cs4 = getComputedStyle(el);
                list.push({
                  tag: tag,
                  cls: cls.slice(0, 60),
                  bg: cs4.backgroundColor,
                  color: cs4.color,
                  text: String(el.textContent || '').slice(0, 20),
                  inShadow: Boolean(el.getRootNode() && el.getRootNode().host),
                });
              }
              if (el.shadowRoot) list.push.apply(list, visit(el.shadowRoot, depth + 1));
              if (list.length > 10) return list;
            }
            return list;
          };
          const codes = visit(document, 0);
          // 是否存在 shadow host
          const shadowHosts = [...(zrDebug() ? document.querySelectorAll('*') : [])].filter((el) => el.shadowRoot).map((el) => String(el.tagName) + '.' + String(el.className || '').slice(0, 30)).slice(0, 5);
          report({ phase: 'shadow-scan', hosts: shadowHosts, codeCount: codes.length });
          // 全面扫描：iframe / shadow root 内部样式 / markdown 相关 CSS 规则
          try {
            const iframes = [...document.querySelectorAll('iframe')].map((f) => String(f.src || '').slice(0, 80));
            const shadowInfo = [];
            for (const host of (zrDebug() ? document.querySelectorAll('*') : [])) {
              if (!host.shadowRoot) continue;
              const sr = host.shadowRoot;
              const styles = [...sr.querySelectorAll('style')].map((s) => String(s.textContent || '').slice(0, 400));
              const hasCode = sr.querySelectorAll('code, kbd, [class*="code"]').length;
              shadowInfo.push({ host: String(host.tagName) + '.' + String(host.className || '').slice(0, 30), styleCount: styles.length, hasCode, styles: styles.slice(0, 2) });
              if (shadowInfo.length > 3) break;
            }
            const cssHits = [];
            // 全 CSSOM 扫描最贵（每条规则一次正则），只在排障时跑。
            for (const sheet of (zrDebug() ? document.styleSheets : [])) {
              let rules;
              try { rules = sheet.cssRules; } catch (e) { continue; }
              for (const r of rules) {
                const t = String(r.cssText || '');
                if (/markdown|inline|\bcode\b|kbd/i.test(t) && /background/i.test(t)) cssHits.push(t.slice(0, 220));
                if (cssHits.length > 12) break;
              }
              if (cssHits.length > 12) break;
            }
            report({ phase: 'deep-scan', iframes: iframes, shadowInfo: shadowInfo, cssHits: cssHits });
          } catch (e) { report({ phase: 'deep-scan-failed', message: String((e && e.message) || e) }); }
          report({
            phase: 'code-probe',
            varCodeBlock: String(rootCs.getPropertyValue('--dsw-alias-markdown-code-block')).trim(),
            varCodeBanner: String(rootCs.getPropertyValue('--dsw-alias-markdown-code-block-banner')).trim(),
            varTag: String(rootCs.getPropertyValue('--dsw-alias-markdown-tag')).trim(),
            els: codes,
          });
        } catch (e) { report({ phase: 'code-probe-failed', message: String((e && e.message) || e) }); }
        report({
          phase: 'verify',
          shadowInjected: shadowInjected,
          rootBgBase: String(rootCs.getPropertyValue('--dsw-alias-bg-base')).trim(),
          rootBrand: String(rootCs.getPropertyValue('--dsw-alias-brand-primary')).trim(),
          rootFontBase: String(rootCs.getPropertyValue('--dsw-font-base-16')).slice(0, 50),
          bodyBg: bodyCs.backgroundColor,
          bodyFont: String(bodyCs.fontFamily).slice(0, 50),
          varCount: varCount,
          samples: samples,
          styleCount: styleEls.length,
          ourStyleIndex: styleEls.findIndex((s) => s.id === STYLE_ID),
          styleEls: styleEls.slice(-4),
        });
      } catch (e) { report({ phase: 'verify-failed', message: String((e && e.message) || e) }); }
    }
