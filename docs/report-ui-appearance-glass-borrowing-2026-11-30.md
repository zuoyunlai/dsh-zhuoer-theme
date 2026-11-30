# dsh-zhuoer-theme 借鉴评估：dsh-ui-appearance 的玻璃实现（2026-11-30）

- 本仓版本：**0.7.6**
- 参照物：[TQSY114514/dsh-ui-appearance](https://github.com/TQSY114514/dsh-ui-appearance)，HEAD `2f6590c`（2026-11-30 读），MIT
- 已读原文：`README.md`、`AGENTS.md`、`CHANGELOG.md`、`src/appearance-settings.ts`、`src/client/{applier.ts, tokens.ts, index.ts}`、`tests/browser/css-regression.browser.spec.ts`；副本落在 `.tmp-inspect/dsh-ui-appearance/`（`.gitignore` 里 `.tmp-*` 已忽略，不进版本库）
- **未读**：`AppearanceCustomizerRow.tsx`（32KB，只看了滑块行 781-787）、`image.ts` / `*-store.ts` / `blob-db.ts` / `url-load.ts`、`tests/applier.client.spec.ts`（49KB）、`tests/tokens.client.spec.ts`（48KB，只按关键字读）
- **本轮未运行上游测试、未起真机、未改动本仓任何代码。** 本仓侧数字全部来自本轮静态读取与 grep。

## 0. 一句话结论

上游把「玻璃」当成**组件级几何问题**处理——真 `backdrop-filter` 只许挂在 `::before` 伪元素上，永不挂容器本体；本仓把玻璃当成**合成问题**处理——每块面自铺一张与视口对齐的 fixed 底图再压半透明染，全仓 `backdrop-filter` 用 0 次。

这个差异让上游顺手给出了本仓 [README.md:206](README.md#L206) 那条硬限制的反例：「`filter`/`backdrop-filter` 会让元素成为 `position: fixed` 后代的包含块」——**只对元素本体成立，对伪元素不成立**（伪元素没有后代）。最该借三件：① `::before` 承载 + 子层提升的打法；② 把「谁都不许把 blur 挂到容器本体」做成可执行负向门；③ `inset:-48px` 外扩、`transparent` 短路这类小硬约束。

## 1. 两边玻璃模型的对照（先对齐事实）

| 维度 | dsh-ui-appearance | 本仓 0.7.6 | 证据 |
|---|---|---|---|
| 底图落点 | 自插 `#dsw-appearance-bg`，`position:fixed; inset:-48px; z-index:-1` | 玻璃模式铺在 `_frame` 自身 `background-image` | [applier.ts:106-113](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L106-L113) / [20-tokens.js:735-737](../src/20-tokens.js#L735-L737) |
| 打孔 | 有媒体时把 `--dsw-alias-bg-base` 打成 `transparent` | 不靠打孔（图在 frame 上，列自己退透明） | [tokens.ts:594-596](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/tokens.ts#L594-L596) / [20-tokens.js:742-744](../src/20-tokens.js#L742-L744) |
| 玻璃载体 | **真 `backdrop-filter`，挂 `::before`**（侧栏 484-492、输入框卡片 525-534、卡片/气泡/代码块 560-567） | 0.7.6 时 0 次（`GLASS_BLUR_PX` 唯一引用在注释里）；**0.7.7 起侧栏补了一层真磨砂**，卡片仍无（见 §7） | [applier.ts:484-497](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L484-L497) / [20-tokens.js:348](../src/20-tokens.js#L348)、[808](../src/20-tokens.js#L808) |
| 面透明度的实现 | 六路独立 alpha 滑块 → 烘 `rgba()` 令牌 | 「面积越小越实」系数表自动分档（大 1.00 / 中 1.15 / 小 0.40 / 斑马 1.60），每面再自铺 fixed 底图 | [tokens.ts:841-905](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/tokens.ts#L841-L905) / [20-tokens.js:612-646](../src/20-tokens.js#L612-L646) |
| 可读性下限 | 固定档位 + 气泡/按钮局部反色（WCAG 反解） | **按图按模式反解 floor**：侧栏那一竖条的亮度决定滑块上限 | [README「工作原理」](https://github.com/TQSY114514/dsh-ui-appearance#工作原理) / [20-tokens.js:352-386](../src/20-tokens.js#L352-L386) |
| 模糊与背景解耦 | 是：`--dsw-appearance-glass-filter` 只管 UI 面，`backgroundBlur` 只管底图 | 不存在模糊开关（唯一变量是侧栏通透度） | [applier.ts:673-679](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L673-L679) |
| 菜单/浮层 | 接管 `--dsw-menu-backdrop-filter`，dispose 时 `removeProperty` | 只兜菜单底色，滤镜归宿主 | [applier.ts:986](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L986) / [20-tokens.js:1258-1263](../src/20-tokens.js#L1258-L1263) |
| 门禁 | 浏览器里读 computed style：**本体 `none`、伪元素含 blur** | 文本哈希门 / important 台账 / 视觉基线，**没有一条断言 blur 挂在哪** | [css-regression.browser.spec.ts:415-426](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/tests/browser/css-regression.browser.spec.ts#L415-L426) |

## 2. 该抄（按价值排序）

> 本节按 **0.7.6 现状**写；B1–B4 的落地结果与门禁实况见 §7，核实结论见 §6。

### G1 `::before` 承载 `backdrop-filter` + 子层提升 —— **真缺口，且直接推翻本仓 README 的硬限制③**

- **上游做法**（三处同构，侧栏最值得看）：

  ```css
  /* 容器只拿 position，不拿 filter */
  :is(#root, body) :is([class*="_sidebarCol"], [class*="sidebarCol" i]) { position: relative; }

  :is(#root, body) :is([class*="_sidebarCol"], [class*="sidebarCol" i])::before {
    content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 0;
    backdrop-filter: var(--dsw-appearance-glass-filter, none);
    -webkit-backdrop-filter: var(--dsw-appearance-glass-filter, none);
  }
  /* 穿透 display:contents 的 data-slot 包裹层，把内容抬到模糊层之上 */
  ... > :not([data-slot])          { position: relative; background: transparent !important; }
  ... > [data-slot] > *            { position: relative; }
  ```
  （[applier.ts:476-501](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L476-L501)；输入框卡片同构，且把 `[data-composer-overlay]` 单独留 `z-index:2`，[applier.ts:522-542](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L522-L542)）

- **为什么这条对卓尔主题成立**：本仓玻璃模式下，**侧栏与主栏都是「只铺半透明底色、透出 `_frame` 那张图」的面**（侧栏 [20-tokens.js:745](../src/20-tokens.js#L745)、主栏 [743](../src/20-tokens.js#L743)），所以两者都能在不改合成公式的前提下拿到真磨砂。**卡片 / 气泡 / 表格不行**——它们走 `surfRule` 自铺同一张 fixed 底图（[20-tokens.js:639-646](../src/20-tokens.js#L639-L646)），背后已经被自己画的那张图盖住，挂 blur 只会模糊别人的东西、看不见自己的，**无收益**。
- **先只做侧栏**：主栏还叠着底部 S 形压暗曲线、座位区渐变与照片限幅（509-543、565-569），一次动三样说不清是谁的效果；侧栏只依赖 `glassAlpha` 一个变量，A/B 干净。
- **必须一起搬的三个坑**（上游写在 [AGENTS.md:68-71](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/AGENTS.md#L68-L71)）：
  1. 不能挂容器本体：会变 `fixed` 包含块（把 Windows 桌面端标题栏按钮锁进侧栏），且会成 CSS Backdrop Root，把向上溢出边界的斜杠命令浮层裁成 0px。
  2. 宿主 `div[data-slot="sidebar"]` 是 `display: contents`，直接子选择器穿透不了，必须 `> :not([data-slot])` + `> [data-slot] > *` 两条一起写。
  3. 内层 `_root` 的重复底色要打孔——本仓 [20-tokens.js:744](../src/20-tokens.js#L744) 已经做了，属于「已对齐」。
- **本仓特有的两个坑（上游没有，必须写进代码注释）**：
  - **a. `hiddenInEmpty` 会顺手关掉新伪元素。** [20-tokens.js:769](../src/20-tokens.js#L769) 的 `hiddenInEmpty('html ' + sideSel)` 生成的正是 `… <sideSel>::before{display:none}`。新的玻璃 `::before` 会被它一起命中。两种口径二选一，代码里必须写明：
    - 口径甲（推荐）：**底图关掉 → 毛玻璃也关**，语义自洽，零改动；
    - 口径乙：底图关、磨砂留，则要给玻璃层单独一条恢复规则（`backdrop-filter` 依旧生效），并补一条测试。
  - **b. 顶栏带占着 `[class*="_frame"]::before`。** [20-tokens.js:1374-1385](../src/20-tokens.js#L1374-L1385) 用 `z-index:2` 画 Windows 顶栏带。玻璃层挂在**侧栏**上，不冲突；但验收时要确认顶栏带仍压在模糊层之上（它是 `_frame` 的子元素，层级天然在上）。
- **最小 A 版修法**（不新增设置项、不新增滑块）：
  1. 在玻璃分支（[20-tokens.js:745](../src/20-tokens.js#L745) 之后）加 `sidebarCol{position:relative}` + `::before` 玻璃层 + 两条子层提升；
  2. 模糊半径复用**现有死常量** `GLASS_BLUR_PX`（[20-tokens.js:348](../src/20-tokens.js#L348)，现在只在注释里被引用）——它是「8px + saturate(110%)」的旧口径，复活即可，不需要新配置；
  3. `glass <= 0` 已有早返回（[20-tokens.js:571-572](../src/20-tokens.js#L571-L572)），所以「滑块 0 = 与没有这功能逐像素一致」这条承诺不受影响。
- **风险**：① `backdrop-filter` 与每面 `background-attachment: fixed` 同窗共存有光栅成本（fixed 背景本身就贵），必须做一次滚动帧率对比；② 桌面端窄屏抽屉的 `z-index` 层级；③ 侧栏内若真有 `position:fixed` 元素，子层 `position:relative` 可能改变其定位参照——**这条要真机确认，不是读代码能定的**。
- **验收**（按本仓纪律）：隔离宿主三形态（桌面端 / Web / 折叠侧栏）先过；computed style 断言 `sidebarCol.backdropFilter === 'none'` 且 `::before` 含 `blur(`；负向：把规则挪到本体，断言必须变红。

### G2 把「玻璃只许长在伪元素上」做成可执行负向门 —— **真缺口，成本最低**

- **上游做法**：浏览器里直接量两个东西——本体 `backdropFilter` 必须是 `none`，`::before` 必须含 `blur(12px)`（[css-regression.browser.spec.ts:415-426](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/tests/browser/css-regression.browser.spec.ts#L415-L426)）。这就是把踩过的坑变成不会回归的断言。
- **本仓现状**：门全是**文本/哈希门**——`verify-css-text`（固定 fixture + 逐字节基线）、`verify-important` 台账、`verify-css-snapshot`、`verify:visual` 截图。**没有一条断言说 `backdrop-filter` 出现在哪个选择器上**；grep 全文，`backdrop-filter` 只有 [20-tokens.js:808](../src/20-tokens.js#L808) 一处，还在 `/* 旧实现（保留参考） */` 注释块（774-822）里。
- **修法**：`scripts/verify-glass-layer.mjs`，输入用 `verify-css-text` 同一套 fixture 生成的 CSS 文本（不起浏览器、不加依赖），断言三条：
  1. 每条含 `backdrop-filter` 的规则，选择器必须以 `::before` 结尾；
  2. 该规则必须同时含 `position:absolute`、`inset:0`、`pointer-events:none`；
  3. 任何 `[class*="sidebarCol"]` / `[class*="sidebarSurface"]` / `_card` 的**本体**规则里出现 `backdrop-filter` → 直接红。
- **自证**：沿用 `verify-css-text.mjs --mutate` 的纪律（脚本头注释已写明这是「故意改坏 1 个字节，证明门会红」）；新增 `scripts/test-glass-layer-gate.mjs`：把 blur 写到本体 → 必须 exit 1；恢复 → exit 0。**不做负向验证的门等于没有门。**
- **为什么值得**：本仓 README:206 当年就是被「filter 会变包含块」这件事说服、才放弃模糊的。没有门守着，下一个想加磨砂的人会再踩一遍，然后第二次放弃。

### G3 若要给底图加模糊：`inset:-48px` 外扩 —— **观察项**

- **上游做法**：模糊层 `inset: -48px` 且 `filter: blur(...)`，注释写明「给 blur 留余量，边缘不会露出透明渗色」（[applier.ts:106-127](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L106-L127)）。
- **本仓现状**：玻璃模式底图挂在 `_frame` 的 `background-image`（[20-tokens.js:735-737](../src/20-tokens.js#L735-L737)），**background-image 没法单独 blur**，要模糊必须换成图层。真到那一步，抄 `-48px` 这个数。
- **现在不抄**：本仓没有「背景模糊」滑块；加它会把「侧栏通透度」这个单变量叙事（[README.md:205](README.md#L205)）变成二维，和「一个滑块 = 一整套玻璃」的定位冲突。

### G4 hover 令牌的全量烘焙清单 —— **要核对，不是缺陷**

- **上游做法**：半透明下 `-hover`、`-hover-solid`、`-ghost-active-hover`、`-floating-hover`、`-nav-item-hover` 全部烘 alpha，并写成硬规则「绝不能在半透明下留静态 hex」，否则鼠标滑过会闪成实心水泥块（`hover snapped opaque`）（[tokens.ts:586-591](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/tokens.ts#L586-L591)、[894-901](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/tokens.ts#L894-L901)、[AGENTS.md:61-64](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/AGENTS.md#L61-L64)）。
- **本仓现状**：玻璃分支只改写 `-hover` 与 `-active`（[20-tokens.js:607-610](../src/20-tokens.js#L607-L610)）；`-hover-solid` 明确保留不透明，i18n 文案写的是「不透明悬停底（压住下层）」（[05-i18n.js:383](../src/05-i18n.js#L383)）。
- **判词**：这是**语义差异，不是 bug**。唯一要核对的是一件事——玻璃模式下有没有哪个宿主面读 `-hover-solid` 却处在半透明面上。本轮**未能取证**（宿主 CSS 在 `app.asar` 内，没解包）→ 见 §6。

### G5 菜单/浮层滤镜变量：接管要付跨插件代价 —— **观察项，先不做**

- **上游做法**：在 `body` 上写 `--dsw-menu-backdrop-filter`，dispose 时 `removeProperty` 还原（[applier.ts:673-679](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L673-L679)、[986](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L986)）；CHANGELOG 说宿主给浮层写死 `blur(40px) saturate(150%)`，小面板一直糊。
- **本机取证**：`--dsw-menu-backdrop-filter` 在本 profile 被 **5 处消费**——`dsh-archive-manager`、`dsh-automation`、`dsh-mnemon`、`dsh-mnemon-source-memory-spaces`（`client.js` + `page.module.css:622`），用法都是 `var(--dsw-menu-backdrop-filter, blur(16px))` 兜底。
- **判词**：覆写它是**全局副作用**，会把别人的浮层一起改糊。本仓「不碰别人组件」的纪律下不抄；真要做，只能在玻璃开且纯配色关时写、关闭时成对 `removeProperty`，并且先记 backlog 观察一轮。

### G6 自持背景层（`#dsw-appearance-bg`）—— **不抄，登记为备案**

- **上游做法**：自插一个 `position:fixed; inset:-48px; z-index:-1` 的图层，只在有媒体时打孔 `--dsw-alias-bg-base`；注释把「绝不给 `#root` 赋 `position`/`z-index`」的理由写得极清楚：任何 `z-index` 都会把固定浮层锁进 `#root` 的层叠上下文，于是第三方 `z-index:40` 的面板能压过 DSH 自己的设置弹窗（`z-index:1000`）（[applier.ts:87-98](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L87-L98)）。
- **本仓现状**：底图在 `_frame`，靠结构锚定 `[class*="_frame"]:has(> [class*="sidebarCol" i])` 认出真 AppFrame（[20-tokens.js:592](../src/20-tokens.js#L592)）；`[data-windows-titlebar] _frame::before` 已被本仓用于画顶栏带（1374-1385）。
- **判词**：这正是本仓 skill 里「插件自插 absolute 图层」的成熟版，但本仓 `_frame` 路线现在工作良好，换路线要重验顶栏打孔与右栏全屏——上游为此踩了 Issue #31 / #53 两个坑（[applier.ts:160-178](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L160-L178)、[179-211](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L179-L211)）。**不抄**，只在 `_frame` 锚定失效时当备案。

### G7 滑块拖动时冻结全局过渡 —— **观察项，价值低**

- 上游 `body:has(input[type="range"]:active) *` 冻结过渡，保证拖滑块时 60fps（[applier.ts:234-239](https://github.com/TQSY114514/dsh-ui-appearance/blob/main/src/client/applier.ts#L234-L239)）。
- 本仓生成 CSS 里只有开关滑块（[20-tokens.js:1404](../src/20-tokens.js#L1404)）和面板元素带 transition，侧栏/卡片面没有过渡，抖动面小。记 backlog 即可。

## 3. 已对齐（只登记，不动）

| 上游做法 | 本仓对应 | 证据 |
|---|---|---|
| 用 `data-*` 属性做条件分支（`data-dsw-has-bg` / `data-dsw-translucent-surface`） | **更细**：多轴 `data-zr-state` / `data-zr-bg-*` / `data-zr-base` | [20-tokens.js:1285-1291](../src/20-tokens.js#L1285-L1291) |
| 内层重复底色打孔（`_root` / `SidebarRoot`） | 已做 | [20-tokens.js:744](../src/20-tokens.js#L744) |
| 半透明 hover 令牌烘焙 | 已做（`-hover` / `-active`） | [20-tokens.js:607-610](../src/20-tokens.js#L607-L610) |
| 可读性反解 | **更严**：按侧栏那一竖条逐像素扫档解 floor；上游是固定滑块 + 局部反色 | [20-tokens.js:352-386](../src/20-tokens.js#L352-L386) |
| 诊断可复制 | **更强**：`<html data-zr-glass>` / `data-zr-bg-fit` 结构化 JSON，上游是 console 日志 | [20-tokens.js:1278](../src/20-tokens.js#L1278)、[394-425](../src/20-tokens.js#L394-L425) |
| 卸载还原 | 本仓是纯 CSS 注入 + 偏好关闭早返回，无需 dispose 清单 | [20-tokens.js:571-572](../src/20-tokens.js#L571-L572) |
| `:where()` 零特异性祖先限定（避免 `#root` ID 压过深色规则） | 本仓未用 `:where`，但用 `html` 前缀 + `[style*="--dsw-alias-"]` 抬档解同题 | [20-tokens.js:648-651](../src/20-tokens.js#L648-L651) |

## 4. 不抄（含理由）

| 内容 | 理由 |
|---|---|
| 六路独立透明度滑块（面板/侧栏/设置弹窗/菜单/输入框/代码块） | 本仓是「一个滑块 = 一整套玻璃」的单变量叙事（[README.md:205](README.md#L205)），六滑块会把「观感一致」变成用户自己调出来的不一致；本仓的面积分档（[20-tokens.js:612-624](../src/20-tokens.js#L612-L624)）已经自动承担同一职责。 |
| 背景视频（MP4/WebM，200MB IndexedDB） | 编解码错误闭环 + GC + 200MB 配额，与「配色主题」定位无关。 |
| WCAG 反解公式（`a11yLabelStep`） | 本仓求解器按「最不利像素」扫档，比公式反解更保守；换过来是回退。 |
| 自持 fixed 背景层替换 `_frame` | 见 G6：要重验顶栏打孔与右栏全屏两个宿主坑。 |
| 6 角色取色器 + 配色 JSON 导入导出 | 本仓已有 12 套主题 + 自定义编辑器，入口与职责不同。 |
| 挂载浏览器级 CSS 回归（playwright-core） | 本仓零 devDependencies 纪律（见 `report-liang-borrowing-2026-11-29.md` §L4 的结论）；G2 用文本断言就能覆盖同一条约束，性价比更高。 |

## 5. 建议落地顺序

| 批次 | 内容 | 验证 | 量级 |
|---|---|---|---|
| B1 | **G2 门**：`verify-glass-layer.mjs` + `test-glass-layer-gate.mjs` 负向自证，接进 `verify:all` | 门 exit 0；故意改坏 → exit 1 | 半天 |
| B2 | **G1 A 版**：只在侧栏加 `::before` 磨砂，复用 `GLASS_BLUR_PX`，不新增滑块 | 隔离宿主三形态 + computed style 断言（本体 none / 伪元素 blur）+ 滚动帧率对比 | 1 天（含验证） |
| B3 | **G4 核对**：`-hover-solid` 是否出现在玻璃面内 | 解包 `app.asar` 的宿主 CSS 后 grep；只核对语义，不改 | 1 小时 |
| B4 | **口径 a 决策**：底图关闭时毛玻璃是否一起关 | 写进代码注释 + 一条断言 | 半小时 |

G5 / G6 / G7 进 `docs/backlog.md`，不排期。每批独立可回滚，改完只本地提交、不推送（沿用本仓纪律）。

## 6. 核实结果（2026-11-30 当日解包宿主取证）

解包方式：`node scripts/asar-extract.mjs list|cat|grep …`（读 `D:/Programs/DeepSeek Harness/resources/app.asar`，只读）。

| 待核实项 | 实测结论 | 证据 |
|---|---|---|
| 宿主侧栏内是否有 `position: fixed` 元素 | **没有**。`.sidebarCol` 是 grid item（`overflow:hidden`，不设 position）；Windows 标题条是 `.frame::before`（`position:absolute; inset:0 0 auto; height:titlebar-height` + `-webkit-app-region:drag`），**挂在 frame 上、不在侧栏内**。侧栏唯一的定位接管来自抽屉态 `.frame[data-sidebar-drawer] .sidebarCol{position:absolute; z-index:71; transform:translateX(…)}` | `@deepseek-ai/dsh-client-ui-layout/src/client/AppFrame.module.css` 的 `.sidebarCol`(60-67) / `[data-windows-titlebar] .frame::before`(41-48) / 抽屉(287-309) |
| `-hover-solid` 的宿主消费面 | **确为「压住下层」语义，且用在照片上方**：chat `.older button` 常驻底色、chat `.compactionButton:hover`、conversation `.add:hover`（输入框加号）、attachment `.arrow:hover`（图片轮播悬停箭头）。定义为 `--dsw-static-neutral-bluish-75/800` | `dsh-client-ui-chat|conversation|attachment/lib/client.js` 内联 CSS；`dsh-client-ui-theme/lib/client.js` 的 token 表 |
| `--dsw-menu-backdrop-filter` 是否由宿主定义 | **是，但定义在元素作用域上**：`[data-menu-material]{ --dsw-mask-blur:none; --dsw-menu-backdrop-filter:blur(40px) saturate(150%) }`。所以「写在 body 上接管」既不生效（元素自身声明优先），又会波及其他插件（本 profile 5 处消费） | `dsh-client-ui-theme/lib/client.js`；本机 `node_modules` 里 archive-manager / automation / mnemon ×2 的 `var(--dsw-menu-backdrop-filter, …)` |
| 玻璃分支里 `hiddenInEmpty('html ' + sideSel)` 是否有效 | **无效（死规则）**：生成 `html[attr] html :is(…)::before`，html 不可能是 html 的后代。实测玻璃模式注入 CSS 里死规则 **1 条**（两段选择器），就是它 | 本轮实测：`zrSplitRules` 扫出 deadRules=1；已由新门 A6 钉住 |

仍未核实（保持"不许当结论"）：

1. **上游自定义器交互**（拖动冻结、滑块实现）只读了 781-787 附近，未读全 32KB。
2. **`backdrop-filter` 与 `background-attachment: fixed` 同窗的真实帧率**未测；G1 的「性能风险」仍是推导。
3. **真机三形态观感**（桌面端 / Web / 折叠侧栏）：本批只做到结构合规 + 门禁全绿。**2026-11-30 14:00 补**：Web 形态已真机读到真值——`getComputedStyle(sidebarCol, '::before').backdropFilter === 'blur(8px) saturate(1.1)'`（用户控制台实拍）。桌面端与折叠侧栏两种形态、以及 8px 在照片上的观感仍未验。

## 7. 落地记录（2026-11-30，同日实施 0.7.7）

| 批次 | 状态 | 落点 | 验证 |
|---|---|---|---|
| **B1** 玻璃层结构门 | **已落地** | 新增 [`scripts/verify-glass-layer.mjs`](../scripts/verify-glass-layer.mjs)（A1–A6，读真实 `applyTokens` 产物）＋ [`scripts/test-glass-layer-gate.mjs`](../scripts/test-glass-layer-gate.mjs)；`verify:all` 加 `verify-glass-layer`，`npm test` 加负向用例；`package.json` 加 `verify:glass` | 改前先跑：**红**（A3 照片下无玻璃层 + A6 死选择器）；改后绿。负向五种坏法各判红一次，`--css` 喂坏文件 exit 1 |
| **B4** 修死选择器 | **已落地** | [`src/20-tokens.js`](../src/20-tokens.js) 玻璃分支 `hiddenInEmpty(sideSel)`（删掉多余的 `'html ' +`），代码内注释点名「再叠一层 html 就是永不命中」 | 门 A6 绿；`verify-css-text` 重采后逐字节一致 |
| **B2** 侧栏真磨砂 | **已落地（结构层面）** | [`src/20-tokens.js`](../src/20-tokens.js) 玻璃分支新增 `sideGlass`：`::before{position:absolute;inset:0;pointer-events:none;z-index:0;backdrop-filter:blur(5px) saturate(110%)}` + 两条子层提升；只在 `bgIsImage` 时生成；**不新增滑块、不抬 `!important`**。半径 8px → **5px**（真机回调，见下） | 门 A1/A2/A3/A4 绿；`verify:important` 棘轮仍 162；`npm test` exit 0 |
| **B3** `-hover-solid` | **核实完成，不改** | — | 证据见 §6：它用在图片轮播悬停箭头上，换半透明会看不清；维持「不透明悬停」语义 |
| **G5** 菜单滤镜接管 | **明确不做** | — | 元素作用域定义 + 5 处第三方消费，代价大且原方案无效 |
| **G6** 自持背景层 | **明确不做** | — | `_frame` 锚定工作良好；换路线要重验顶栏打孔与右栏全屏 |
| **G7** 拖动冻结过渡 | **不做** | — | 本仓面层没有 transition，只有开关滑块有，抖动面小 |

- 版本：**不动（仍 0.7.6）**。CHANGELOG 记为「0.7.7（待发版）」——`market/index.json` 的版本表与 npm 的 `publishTimestamp` 都是「已发布」的证据，本地改代码不能替它们造数；发版时再一起 bump `package.json` / `PVERSION` / README 两处 / 市场索引。
- 门禁实况：`node build.mjs` exit 0；`verify-css-text --update` 重采 **4** 个 fixture（新增 `glass-photo`——原来 3 个 fixture 的 `sidebarGlass` 全是 0，整段玻璃 CSS 从没进过逐字节快照，这是本轮顺带补掉的覆盖洞）；`npm test` **exit 0**（`verify:all` 40 项 + 46 个测试脚本，含新门）。
- 本轮**只做本地改动 + 本地提交**，没有 dev-sync、没有推送。原因是 `dev-sync` 会把新 CSS 推进用户正在用的 profile，而观感（磨砂强度 8px 是否合适）还没人看过——先让你在窗口里看一次再决定同步与推送。
- **同步记录（2026-11-30 14:00）**：两个 profile（desktop / web）都是**符号链接安装**（`node_modules/dsh-zhuoer-theme` → 工作区），`dev-sync --apply` 报「无需同步，改源码即生效」；刷新客户端 bundle 后实拍读到 `::before` 的 `backdrop-filter = blur(8px) saturate(1.1)`，Web 形态确认生效。未推送远端。
- **观感回调（2026-11-30 14:0x）**：8px 当场被判「太重了」——它是 0.7.1 注释里的旧值，本批复活前从没在任何真机上过眼。降到 **5px**（`GLASS_BLUR_PX` 一处），重采基线，门禁仍全绿。**不给它开滑块**：只影响侧栏一种面，开滑块会把「一个滑块 = 一整套玻璃」拆散。

## 8. 抓取方式记录（环境限制，留档省一次摸索）

- 本会话沙箱内 `git clone` 失败（msys 命名对象被拒）；`Invoke-WebRequest` 与 `curl.exe` 均 TLS 失败（`SEC_E_NO_CREDENTIALS`）；`node:https` 直连被 RST（该网络需要走 7890 代理）。
- 可行路线：ego-browser 的 `ego_script` 里 `await fetch.server(url)`（返回字符串 body）+ `import('node:fs')` 落盘，一次循环抓完 15 个文件。
- 顺手踩到：会话临时目录 `%TEMP%\dsh-11YGLT` 被清掉后，Windows ACL 沙箱后端直接拒绝执行任何 shell（报 `--temp is not an existing directory`）；用 `write` 工具在该路径建一个占位文件即可恢复。
