# 待办（backlog）

按「动它的风险」排序。每条写清判据与验收方式，免得下次打开又要重新判断该不该做。

> **状态可能过期，先看真源再采信。** 2026-11-28 发现三处散文状态落后于代码（视觉基线张数、
> 组件面进度、i18n 残留条数的性质），其中第一处直接导致评审把「已经做完的事」排成待办。
> 判断现况请按这个顺序查：① 代码/清单本身（`contracts/visual-baseline/manifest.json`、
> `contracts/i18n-baseline.json`、`package.json` 的 test 链）；② 对应计划文档里的「实施状态」
> 表；③ 本文件的散文（最不可靠，只当索引）。改完代码顺手把对应那条的状态改掉。
已结项的不删除，改成「已决定不做 + 理由」——被推翻的结论比空表更有用。

## 0. 未闭环索引（2026-12-07 全量审计复核，仍开着的 4 项）

| 项 | 位置 | 性质 |
|---|---|---|
| 内置 12 套线稿偏淡 | 本文件 §0d T1 末段「仍待办（素材活）」 | 素材重出，代码已修 |
| 首屏配色注入与官方 `webserver/index-inject` 的顺序约定 | 本文件 §0c R7（需真机） | 未验证的顺序假设 |
| 独立仓 `dsh-rightbar-quicknav` 的同步机制 | 本文件 §0b 末段「遗留的同步机制」 | 文档约定，非阻塞 |
| README 首屏 GIF | [`external-actions-2026-12-02.md`](external-actions-2026-12-02.md) E3b | 等作者出图 |

> 2027-01-02 新增一项，登记在 §11：数据目录声明的 profile 级覆盖缺口（暂时不做，等协议支持）。

## 0d. 0.7.7 玻璃批（2026-11-30）

依据 `docs/report-ui-appearance-glass-borrowing-2026-11-30.md`。
**已做**：侧栏真磨砂（`::before` 承载 `backdrop-filter`）、修 `hiddenInEmpty` 的双 `html` 死选择器、
新增玻璃层结构门 A1–A6。下面三条是**核实后明确不做**的，写下来免得下次重新论证：

| 编号 | 结论 | 理由（都来自本轮 asar 取证） |
|---|---|---|
| G5 接管 `--dsw-menu-backdrop-filter` | **不做** | 宿主把它定义在 `[data-menu-material]` **元素作用域**上，写在 body 上既不生效（元素自身声明优先），又会波及其他插件——本 profile 就有 5 处消费（archive-manager / automation / mnemon ×2）。 |
| G6 自持 fixed 背景层替换 `_frame` 底图 | **不做** | 上游那条路线要重验 Windows 顶栏打孔与右栏全屏两个宿主坑（它为这两个开了 issue #31 / #53）；本仓 `_frame` 锚定现在工作良好。只在 `_frame` 锚定失效时当备案。 |
| G7 拖动时冻结全局过渡 | **不做** | 本仓生成的 CSS 里只有开关滑块与面板元素带 transition，侧栏/卡片面没有过渡，拖滑块不会抖。 |

**两条给下次的提醒**：

1. 磨砂半径现在是 **5px**（2026-11-30 真机回调：复活时的 8px 被用户判「太重」）。它是主观档位：
   再改只动 `GLASS_BLUR_PX` 一处，改完 `verify-css-text --update` 重采基线。**不要为它开滑块**——
   这个数只影响侧栏一种面，开滑块会把「一个滑块 = 一整套玻璃」的叙事拆散。

### T1 纹理底图在玻璃模式下看不见（**已结案 0.7.8：磨砂判据用错维度 + 地板档位；素材偏淡另计**）

**现象**：主题**默认的线条纹理**底图，侧栏开通透度后**看不到底纹**。用户实拍：自定义主题（对话生成，青铜饕餮）侧栏一片平，内置主题（琥珀）正常。

**真因（代码级，与「图放错位置」无关）**：侧栏磨砂 `sideGlass` 的判据写成 `o.bgIsImage === true`，
它表示「图从哪来」（内置资产 / 自定义图片），而「该不该糊」取决于**素材类型** `bgKind`（photo / texture）。
对话生成的主题一律把 AI 画好的线稿存成 `bg: {source:'image', kind:'texture'}` —— 来源是 image、
类型是 texture，两者在这条路径上正好相反，于是线稿也被 5px 高斯糊了。

| | `bgIsImage` | `bgKind` | 磨砂 | 结果 |
|---|---|---|---|---|
| 琥珀（内置，`bgSource='theme'`） | false | texture | 不开 | 线稿看得见（用户说的「正常」） |
| 青铜饕餮（对话生成） | **true** | texture | **开了** | 糊成一片平（用户说的「没有」） |

模糊对 1px 宽、alpha ≤ 0.11 的细线是毁灭性的：线宽摊到 ~10px，幅度从 20-40 级掉到 1-2 级。

**修法**：判据改成 `bgIsImage === true && isTexture !== true`（只有照片才糊）。
门的覆盖缺口也一并补上：原 `texture+glass` fixture 的 `bgIsImage` 是 false，磨砂本就不开，
**对这条判据没有覆盖力**；新增 `chat-texture+glass` fixture 并做负向自证
（判据换回旧版 → 该 fixture 立即判红 A3，另两条仍绿）。

**另一处已修**：玻璃地板对纹理沿用照片那档（0.45）。改后纹理 0.30，侧栏保留量 0.385 → 0.490，
相对主栏 65% → 82%，墨差 8.8 → 11.2 级。依据与取值见 `src/20-tokens.js` 的 `GLASS_FLOOR_TEXTURE` 注释。
**（0.7.10 口径变更）** 这句里的比值只对当时的公式成立：可见度折进侧栏之后，侧栏保留量变成
`可见度 × 滑块比例 × (1−floor)`，同一组数下相对主栏恒为「滑块比例」（缺省 70% 档 = 70%，把滑块拉到 82 就是 82%）。
地板 0.30 没动，但钉住它的理由从「体感 80% 下界」换成「契约合成上限 0.7」，见 CHANGELOG 0.7.10。

**仍待办（素材活，与上面两条代码缺陷无关）**：内置 12 套线稿本身偏淡
（`bg-soft-zhuoer.webp` alpha 极值 45/255、墨像素 2.13%、最坏墨差 22.8 级，
按用户标定「19 级判不明显」它就在那一档）。代码修好 = 「能看见」；
要「够浓」必须重出素材，并重跑 `node scripts/measure-texture.mjs` 更新
`contracts/texture-luminance.json`（门会因 sha256/字节数变化判红，逼你重测）。

**配套量尺已上线（0.7.8）**：`scripts/lib/texture-ink.mjs` + `scripts/texture-report.mjs`
在真实渲染尺度（1390×869）量 `haze / solid / strokeRatio`，把「像笔触还是像雾」变成可读的数。
**重出素材时的目标值**（内置参考带，实测 22 张线稿）：haze 1.16–2.52%、solid 0.11–0.41%、
strokeRatio 4.5–25.5%。供参考的实测对照：

| | haze% | solid% | strokeRatio% | 判读 |
|---|---|---|---|---|
| `bg-dash`（琥珀，用户认可） | 2.05 | 0.26 | 12.5 | 笔触 |
| 青铜饕餮纹（AI 生成，报「看不见」） | 11.19 | 0.02 | 0.1 | 雾 |

四条已量化的改法（按收益排序），出处见 CHANGELOG 的「笔触 / 雾」量尺一节：
① **线宽按最终渲染尺寸标定**，不按画布像素——3200 画布要画 3.5–5.8px 才等价于 dash 在屏上的 2.3–2.9px；
② **少而浓 > 多而淡**：taotie 墨总量是 dash 的 2.3 倍却没有一条实线，减密度、加粗加浓既好看又能压体积；
③ **描边走渐变**做浓淡呼吸（dash 有 6 处渐变描边，taotie 每层固定 opacity）；
④ **主体不能只放正中**：`cover` 下侧栏只看到左 22%，实测那一条的峰值 alpha 只有中间的三分之一。

**已按这四条重出一版，结果留档（2026-11-30，`themes/bronze-taotie/gen-texture.py` v1→v2）**：

| | haze% | solid% | strokeRatio% | 判读 | 体积 |
|---|---|---|---|---|---|
| v1 深色 | 11.19 | 0.02 | 0.1 | 雾 | 50.4 KB |
| **v2 深色** | 7.93 | **1.86** | **23.4** | **笔触** | 25.6 KB |
| **v2 浅色** | 7.91 | **1.12** | **14.2** | **笔触** | 25.6 KB |

`solid` 0.02 → 1.86（93×），`strokeRatio` 0.1 → 23.4（比 dash 的 12.5 还高），体积同时降 49%。
**最大的杠杆是①+②一起改**：只调 opacity 或只调线宽都会让 haze 一起涨（实测中间版本 haze 反而升到 12.25）；
真正把「雾」压下去的是**把线总长砍到 dash 的量级**（v1 折合 61 条满宽线，dash 只有 6 条）——
v2 把满铺的雷纹地改成上下两条边饰带、隔列放，中间留白给兽面。

**可读性已复核**（同一把尺子，运行时 0.7 不透明度 + 深色 lighten）：
深色正文最不利 **7.47:1**（底色 14.2:1）、浅色 **8.46:1**（12.46:1），都远高于 AA 地板 4.5。
即「纹理加强」没有换来可读性代价。`haze` 仍高于内置参考带（7.9% vs 1.16–2.52%），
因为「边框 + 主纹」这个构图本来就比 dash 的六道波浪密；判读给「笔触」靠的是 `strokeRatio`。
没有为了压 haze 把纹样改成几根线——那就不是饕餮纹了。

**判据**：真机看**玻璃 0% / 50% / 100%** 三档，侧栏区域线稿要「看得见但不抢字」。
`verify:texture` 只判侵蚀预算、不判可见度，所以这条只能目视 + 上面那张实测表。

### B-2 全局「我的底图」也分深浅两张（**有意不做，等真需求**）

### B-2 全局「我的底图」也分深浅两张（**有意不做，等真需求**）
0.7.7 已让**自定义主题**的底图支持深色 / 浅色各一张（含照片，见 CHANGELOG §5）。
全局那张（设置 → 背景 → 我的底图，`pref.bgImage`）**仍然只有一张**，刻意没跟上，原因：

- 它现在是**一个 data URL 存在 pref（localStorage）里**。双图就直接多 2–2.5 MB，而 localStorage
  写满时是**静默失败**——这是本仓早就划过的红线（底图字节一律进 IndexedDB）。
- 要跟上，得先把全局底图迁到 IndexedDB 的 `img_xxx` 槽（自定义主题那套已经很成熟），
  再挂第二个槽。这是一次**动用户存档的迁移**，风险与收益都要单独评估。

**启动条件**：用户明确说要「不建主题、只想给自己日常那张底图分两态」；或全局底图因为体积问题
必须迁 IndexedDB（那时顺手一起做）。做的时候：迁移要能无损接上老 data URL（先写入 IDB 再清 pref），
`zrPickBgUrl` 直接复用，`test-bg-pair` 补两组全局用例即可。
2. 若将来要给输入框卡片也加磨砂：那张卡片里挂着向上溢出边界的斜杠菜单浮层（`[data-composer-overlay]`），
   挂在本体会把它裁成 0px——必须同样走 `::before`，并把浮层收到 `z-index:2`。新门 A1 会替你盯住前半条。

## 0c. 0.7.6 官方契约对齐批（2026-11-30）

依据 [`docs/official-alignment-2026-11-30.md`](official-alignment-2026-11-30.md)（逐项对照 + 真机验证）。
这一批**不是**代码审计，是「自顶向下读官方原文，反观实现形态」。

| 编号 | 状态 | 落点 |
|---|---|---|
| R1 快捷键迁官方 `ctx.shortcuts` | 已做（真机验收） | `src/17a-shortcut.js`（新）/ `19-quick-pick-mount.js`；命令 id `zhuoer-theme.quickPick` |
| R2 资源 URL 改文档相对 | 已做（真机验收） | `src/10-themes.js` 的 `ZR_ASSET_BASE`；`20-tokens.js` |
| R3 `official-requirements.md` 改用 asar 原文 | 已做 | 该文档 §0b + §1.1 第 8/9 条 + §1.2 补 3 条 |
| R4 bg/logo 迁官方 package-assets 通道 | 已做（真机验收） | `scripts/build-assets.mjs` / `sync-assets.mjs` / `src/09-assets.js`（生成物）/ `lib/assets/` |
| R5 设置入口从导航模块解耦 | 已做 | `src/26-settings-entries.js`（新）；`30-quicknav.js` 只留导航 |
| R6 pref 镜像向 Host settings 收敛 | **观察，不改码** | 见下 |

**R6 为什么不改（先记账，别到时候重新论证）**：

官方的偏好持久化在 `ui-theme` 命名空间，经 Host settings API 写入
（`dsh-client-ui-theme/README.zh.md`：「每次通过的变更经 Host settings API 写入」，
持久化边界由 `ui-settings` 的「Host 支撑的偏好」拥有）。本插件自建
`pref.json` 镜像 + `/api/pref` 端点，代价是**自己推导 profile 目录**
——0.7.5 的 P0（符号链接安装下写进全局目录、desktop 与 web 串味）就是这笔成本的账单。

但**现在不能改**，理由是能力不对等，不是懒：
1. 插件要存的东西（自定义主题数组、底纹图字节、字号档、时段主题、玻璃/品牌位）
   远超 `ui-theme` 那 7 个字段的 schema；
2. `ui-theme` 是**宿主自己**的命名空间，第三方插件往里塞自定义键会被它的
   Config schema 校验拒掉（未知字段不进入设置 schema）；
3. 底纹字节在 IndexedDB 里，本来就不能进设置文档。

**重新评估的条件**（满足任一再看）：宿主开放第三方插件注册自己的设置命名空间；
或 `ui-settings` 暴露「任意 JSON 偏好块」的通用面。

### R7 首屏配色注入与官方 `webserver/index-inject` 的顺序约定（**待做，需真机**）

**这不是本批 6 项之一**，是报告 §2.7 附带提出的、目前**没做**的一件：

现状是两家在同一个事件、同一个 `prepend` 位置给同一个 `body` 写背景色——官方
`bootThemeInjections` 与插件 [`index.js:924`](../index.js#L924) 都用
`table.push(..., { prepend: true })`，谁后执行谁赢，没有协调机制。
11-29 的真机记录（`docs/feedback-2026-11-29.md` E2/E4）
里「双向互不感知」的架构根因就在这里。

**为什么没做**：报告给的两种改法（读官方 Graph 的 batch 顺序 / 改成 CSS `calc()`
叠加而不是覆盖）都**必须真机验证**——`prepend` 的实际执行序取决于
client-modules 的装配顺序，静态读代码推不出来。而本轮已经证明「静态推断会骗人」
（快捷键 T1–T3、CDP T11）。

**启动条件**：再次出现首屏配色回退（白底/错色）的真机复现；或宿主改动
`index-inject` 的语义。做的时候先按 [`docs/live-verify.md`](live-verify.md) 起一次性
profile，用 `docs/boot-probe-2026-11-28.md` 的方法量首帧时间线，再决定改哪一侧。

## 0b. 0.7.5 真机复现批（2026-11-29 22:2x）

依据 `docs/feedback-2026-11-29.md`（真机 E1–E8 台账 + 分级 + 批次）。

| 编号 | 状态 | 落点 |
|---|---|---|
| P0 偏好镜像在符号链接安装下写错目录 | 已做 | `zrProfileName` 三级真源 / `zrResolveDataDir` / `zrMigrateLegacyGlobal` / `test-profile-dir.mjs` |
| P1 字号并轨（三角色真源归宿主） | 已做 | `src/16-font-scale.js` / `applyTokens` 入口 / `13-mode-sync` 字号指纹 |
| P1b markdown token 解冻 | 已做 | `zrUnfreezeFontDelta` / `zrUnfreezeFontTokens` / `test-font-unfreeze-all.mjs` |
| P1c 补齐 `--dsw-font-markdown-code*` 建模 | 已做 | `applyTokens` 的缺失补齐 |
| S1 token 契约改用宿主定义处精确对账 | 已做 | `scripts/verify-token-contract.mjs`（进 `verify:all`） |
| S2 主题速选 Cmd/Ctrl+K | 已做（**2026-11-30 改键**：Cmd/Ctrl+Shift+K，见 §0c） | `src/17-quick-pick.js` / `18-quick-pick-ui.js` / `19-quick-pick-mount.js` |
| 修 dev-sync 符号链接下 ERR_FS_CP_EINVAL | 已做 | `scripts/dev-sync.mjs` 的 `realpathSync` 判断 |
| **S3 组件面拆分（右栏导航独立成插件）** | **撤回（不该做）** | 见下 |

**S3 为什么撤回**（2026-11-29，经作者指出后回源码核实）：

右栏快捷导航**本来就是作者自己的独立插件** `dsh-rightbar-quicknav`（v0.3.9，仍在维护），
合并进主题插件是有明确技术理由的设计，不是技术债：

1. **一个 client bundle 只能有一个 factory 被 apply** —— 宿主 loader 只为 bundle 里声明的
   那一个插件 id 建实例，同一 `client.js` 里的第二个模块 factory 永远不会被调用。
   所以把导航 factory 体包成函数，在主题插件 `apply` 作用域里手动调用，共享同一个 `ctx` 与 React。
2. **降级隔离** —— 导航依赖的服务单独 `ctx.inject`，不塞进主题插件的 inject 列表，
   否则任一服务缺失会把整个主题插件拖成「不激活」。
3. **三态共享** —— 导航展开态与主题设置写同一个 `localStorage` key。

逐函数对比确认：14 个核心函数两边一致；仅独立仓有的 3 个（`navLang`/`serviceOf`/`t`）是被
zhuoer 全局版本替代；zhuoer 多出的 10 个全是集成层。**无功能丢失、无漂移。**
拆出去 = 让用户装两次 + 回到「第二个 factory 不被 apply」的原点，负收益。

**遗留的同步机制（该做，未做）**：独立仓若发 0.4.x 加功能，合并版不会自动跟。
合并版改过三处（版本号去重、语言/服务改吃 zhuoer 全局、三态 key 共享），**不能整文件覆盖**。
建议在 `src/30-quicknav.js` 顶部「并入自 … 0.3.9」旁边补一句「同步时保留哪三处本地改动」。

**已真机验收（2026-11-29 23:06 全部通过）**：

| 项 | 结果 |
|---|---|
| P0 镜像落点（web，22:55） | 修复前落全局；修复后落 `profiles/web/dsh-zhuoer-theme/` |
| P0 镜像落点（desktop，23:02） | `profiles/desktop/pref.json` 23:02:29 写入；全局停在 22:50:51 |
| `plugin-status` 的 dataDir/profile（desktop，23:01） | `dataDir=~\profiles\desktop\…`、`profile=desktop` |
| `plugin-status` 的 dataDir/profile（web，23:05） | `dataDir=~\profiles\web\…`、`profile=web` |
| 两 profile 写入隔离（23:06） | 三个目录时间戳互不干扰：全局 22:50:51 / desktop 23:02:29 / web 23:06:59 |
| 字号并轨复验（web，23:06） | `idle` → `scaled`(18/14/16) → `restored`(14/11/13)，`known` 全程为 1 |

## 0. 0.7.4 评审修订落地索引（2026-11-29）

依据 [`docs/review-2026-11-29.md`](review-2026-11-29.md)（三方独立评审 + 真机验证 §7）。
逐条改动与理由见 CHANGELOG 的「按独立评审报告逐条修订（M1–M9 / S1–S8）」一节。这里只留索引与**仍未做**的：

| 编号 | 状态 | 落点 |
|---|---|---|
| M1 重置告知 + 导出全部（含底图本体） | 已做 | `resetAll` / `exportAll` / `doImportAll` |
| M2 重置连镜像一起清 + 本地落 `savedAt` | 已做 | `zrClearPrefMirror` / `writePref` / `zrPrefShouldTakeRemote` |
| M2b 镜像按 profile 分目录 | 已做 | `zrProfileName` / `zrDataDir` |
| M2c 夹具门不许改用户偏好 | 已做 | `verify-host-fixture.mjs` 的 document-start 守卫 |
| M3 纯配色关掉主题自带底图 | 已做 | `zrEffectivePref` + `applyTokens` 入口 + 底图链整体跳过 |
| M4 两条 AI 生成路径合并 | 已做 | `/api/gen-theme` 走 `generateThemeSpec`；`extractAiTheme` 支持 dark |
| M5 注入 CSS 文本门（离线） | 已做 | `scripts/verify-css-text.mjs`（进 `verify:all`） |
| M6 对外口径对齐（7 端点 / 市场索引 / README / 页脚） | 已做 | `package.json` / `market/index.json` / README / i18n |
| M7 自动换主题：开启即生效 + 状态行 + 临时固定 | 已做 | `30-quicknav.js` 的 tick 进 listeners；`zrAutoNextBoundary` |
| M8 底图回收 + 启动读入上界 | 已做 | `deleteCustom` 两个槽位都删；`zrBgKeysToLoad` |
| M9 宿主依赖语义补齐 + 占位判红 | 已做 | `contracts/host-contract.json` 16 条；`verify-host-contract.mjs` |
| S1 镜像写入去抖 | 已做 | `zrPushPrefMirror` 400ms |
| S4 上限提示给主题名 + 说清排队 | 已做 | `panel.custom.dropped` |
| S6 `i18n/*.json` 出包 | 已做 | `package.json` 的 files/exports |
| S7 `TEXT_FLOOR` 补 8 条文字 token | 已做 | `12-theme-derive.js`；`test-derive.mjs` 断言 |
| S8 镜像来源在页脚可见 | 已做 | `zrPrefSource` / `panel.foot.fromMirror` |
| S5 窄屏视觉基线真采 + 完整性门 | **已做**（2026-11-29 19:05） | 9 张真采 + `verify-visual --integrity` 进 `verify:all` |

### S5 已做（2026-11-29 19:05）

9 张基线在一次性隔离 profile 上真采（尺寸与清单逐张对上），`settings-narrow.png` 带上自己的
`viewport: 360x780`。新增 `node scripts/verify-visual.mjs --integrity`：确定性检查 9 张齐全、
声明尺寸与 PNG 一致、无同 sha256 副本、视口依赖项必须自带 viewport —— 已接进 `verify:all`。
**像素比对仍不进 CI**（依赖运行环境，是人工对照工具）。

留一条给下次：`verify-visual`（像素比对）与 `verify:faults` 仍在 `verify:all` 之外，
发版前要手动各跑一次；`--strict` 会让「采集比源码旧」判红。


## 1. `applyTokens` 的 DOM 半边 —— 部分已拆（0.6.8）

**0.6.8 已做**：抽出三个纯 CSS 构造器（`extraCssFor` / `brandCssFor` / `bgCssFor`），
`applyTokens` 净减 53 行（约 589 → 539）。剩余部分仍是注入 / `MutationObserver` / `dispose` 的耦合体。

**这次没能真机验证的**：底图与品牌位两条路径（本会话没法触发），只有静态等价保证。

**0.6.9 补上了判据工具**：`verify:csssnap` 把注入的 CSS 文本逐字节对比（两态各 60,539 B），
偏移+上下文直接定位。它覆盖底图/品牌位这类「像素截不到」的路径，也覆盖 token 派生——
**动剩下的 DOM 半边之前，先跑它确认改动前后文本一致**（有意改动则重新采集基线）。

**原始描述**：

**现状**：`applyTokens`（`src/20-tokens.js:800-1866`）实测约 **1067 行**，整个文件 1867 行——原来这里写的「589 行 / 剩 450 行」已经不成立（2026-11-29 复核，差 2 倍）。按旧数字排期会严重低估。。已抽出三个纯函数：`applySurfaceFills`（表面填充五条）、
`applyElevations`（阴影三档）、`importantDecls`（!important 声明串）。剩下的是 450 行连成
一片的 CSS 文本构建 + shadow root 注入 + `MutationObserver` 生命周期。

**为什么停在这**：剩下的不是「长」是「耦合」——它持有 `document`、`window.__zrSkinObs`、
`dispose` 闭包，以及「宿主节点在不在 / 是不是首次注入」的运行时判断。拆它要同时改生命周期，
而这块代码历史上出过两次事故（0.3.3 界面冻结、0.4.1 字号只缩放正文）。

**判据**：拆完 `overrideTokens` 收到的对象必须逐 token 与拆前一致——用 `test-derive` 快照对比，
不靠肉眼看。**验收**：`npm test` 全绿 + 11 套主题明暗切换无闪烁 + 自定义主题保存即时生效。

## 2. 视觉回归门（`verify:visual`）—— 已落地（0.6.7）

**已实现**：`scripts/verify-visual.mjs`（自己解 PNG，`zlib` + 五种 filter，零依赖），
基线 `contracts/visual-baseline/`（当前 2 张：设置页明/暗，1264×771），判红阈值 0.10%。
**反例验证过**：把 `.zp-sec` 的 `gap` 从 12px 改成 14px、重采集后门变红（差异 5.19%/5.69%），
改回来再采就 0.000% 通过 —— 不是「写完就当能用」。

**覆盖面（2026-11-28 核对，以 `contracts/visual-baseline/manifest.json` 为准）**：已 **9 张**——
`card-*`(134×100) / `dialog-*`(359×270) / `editor-*`(392×771) / `settings-*`(559×693) /
`settings-narrow`(323×666)，明暗各一套。原文写的「编辑器抽屉、JSON 弹层、主题卡特写还没有基线」
是 0.6.7 当时的状况，之后已补齐——**这段过期描述直接误导过一次评审**（2026-11-28 有人据此
把「只有 2 张」当成现况，并把它排成「收益最高」的一条）。

**真正还缺的是「采集自动化」，不是基线**（另注：它 0.6.15 起被**撤出** `verify:all`，
因为同一实例零改动连截两次光态互差 2.301%，见 README「像素：比对不做门」——
一个自己会抖的门只会给安全错觉）。采集靠人工/agent 驱动，改完 CSS 后只有一行 WARN
（采集比源码旧），门看着是绿的、其实在比旧图。2026-11-28 把这条升级成可判红：`--strict` 下
过期即 FAIL，`--allow-stale` 显式放行；负向验证过（仓库当时就处于过期状态：默认退出 0、
`--strict` 退出 1、加 `--allow-stale` 回到 0）。

**还没做的**：一个「固定顺序 + 每步断言」的采集脚本（不引 Playwright 就得用 agent 浏览器）。
判据：同一天连跑两遍 9 张逐张 0.000%，换一天再跑仍 0.000%。在此之前，动过 CSS 的提交应先人工重采。

**真正的卡点是「已鉴权会话」，脚本本身不是瓶颈（2026-11-28 实测）**：agent 浏览器打
`http://127.0.0.1:8128/`（桌面宿主那个端口）只会拿到
`dsh web authentication required; reopen the URL printed by dsh web` —— 桌面宿主既不回显、
也不把带 token 的 URL 落盘，所以**没法从 agent 侧接手用户正在看的那个窗口**。

可行路线（本次实测走到第 3 步）：

1. 另起一个 web 实例拿带 token 的 URL：`dsh web --port 3099`
   （会打印 `http://127.0.0.1:3099/?token=…`；加 `--no-open` 可以不弹窗）
2. 用那个 URL 载入界面：1264×771 视口下主题正常生效（实测 body 背景 `#f4f1ec`，即浅色底）
3. 按固定顺序点进「设置 → 卓尔主题」，逐张截 `.zp-root` / 卡片 / 弹层（每步先断言再截图）
4. `node scripts/verify-visual.mjs --capture visual/current` 提升基线

**坑**：`--capture` 是按目录里的 PNG **重写一份 manifest**，只截一部分会把其余 7 张从清单里删掉。
要么 9 张一次截全，要么别往 `visual/current` 里放半套。

**2026-11-28 实测进度（3/9）**：`settings-light` / `settings-dark` 用上面这条路线重采，
与旧基线逐张 **0.000%**——说明换 origin（3099 而非桌面 8128）不影响面板像素。`settings-narrow`
等另外 6 张（editor/dialog/card 各两张 + 窄屏）仍未重采。

**2026-11-28 第二轮实测（2/9 逐张 0.000%，另 6 张未采）**：

| 图 | 结果 |
|---|---|
| `settings-light` / `settings-dark` | 重采后与旧基线 **0.000%**，可复现 |
| `card-light` / `card-dark` | 重采后 **1.194%**（两种明暗完全相同），差异全在 `y=93..99` 的**底部 7px 整宽条带**，`maxDelta=182`——不是抗锯齿级的抖动，**不提升基线** |
| `editor-*` / `dialog-*` / `settings-narrow` | 本轮未重采（`settings-narrow` 显示 0.000% 是因为比的是旧文件自身） |

**关于 card 那 1.194%：已定位，是我采错了条件，不是代码变了。**
`docs/live-verify.md` 的「六个必踩的坑」第 3 条写着：**指针要悬停会留 tooltip/悬停态，
点完必须把指针移到 (2,2) 再等约 1 秒**。我第一轮没做，指针停在卡片上 → `:hover{border-color:border-l3}`
与底部那条带被一起截进图里。按配方重采后 **card-light / card-dark 均为 0.000%**。

**结论（4/9 已复现，1 组已完成再基线，3 张未采）**：

| 图 | 结果 |
|---|---|
| `settings-light` / `settings-dark` | 0.000% |
| `card-light` / `card-dark` | 0.000%（按配方把指针移开后才对） |
| `editor-light` / `editor-dark` | **10.2% / 11.2%**——差异来自 `1f2b289` 给锚点行加的说明行（`.zp-ed-note`），属**有意的界面改动**，需要按流程重新采集该组基线 |
| `dialog-*` / `settings-narrow` | 本轮未采到（对话框定位/窄视口覆盖两步断了，见下） |

**2026-11-28 第三轮（收官）：9 张已按配方重采并提升基线**

- `settings-*` / `card-*` / `dialog-*`：与旧基线逐张 **0.000%**，字节未变（提升后 manifest 只换了
  两组哈希：dialog 与 editor）
- `editor-*`：**9.4% / 11.2% 的差异是有意改动**——`1f2b289` 给 8 个锚点行都加了 `.zp-ed-note` 说明行，
  抽屉里 8 行各多一行文字、下面整体下移。按流程重新采集，基线已更新
- `settings-narrow`：**未重采**。窄视口那张要求 `Emulation.setDeviceMetricsOverride` 到 360×780，
  实测设了但 `innerWidth` 回报 500（没生效），所以提升时用的是「与旧基线逐字节相同」的副本。
  **它的基线仍然是 11-27 那一版**，下次要单独补采

两个实现细节记一下，省下次摸索：`dialog-*` 的 359×270 是 **`.zp-json` 元素截图**，不是弹层外框
（外框 `.zp-ed` 是 1264×771 的全屏容器）；`editor-*` 的 392×771 是 **`.zp-ed-panel` 的可见区**。
点「导入 JSON」用选择器点不动，改按坐标点才打开。

**下次接着做要记住的三件事**：
1. 窄视口那张要 `Emulation.setDeviceMetricsOverride` 到 **360×780**，且必须在弹层**挂载前**设；
2. JSON 弹层这张：点「导入 JSON」后要断言 `textarea.zp-json` 存在再量它的 `[role="dialog"]` 外框
   （本轮连点两次都因为前面的 Escape 把设置弹层关掉了，`.zp-root` 已不在）；
3. `--capture` 是整目录提升，**9 张必须一次采全**才能提升；只采了一部分就提升会删掉其余条目。

**操作上踩到的两条**，下次别再踩：

1. **`Ctrl+Alt+,` 依赖页面焦点**：刷新后直接按它不会打开设置（dialog=0）。走
   「账号菜单 → 设置」这条点击链更可靠。
2. **每张截图前必须断言状态**，否则会截到「面板已被关掉」的聊天区——本轮就因此产出过两张
   差异 99.99% / 84.93% 的废图（基线未被污染，因为没调 `--capture`，但白跑一轮）。
   断言至少要查：`.zp-root` 存在、它的 rect 是预期值（x=444,y=78,w=559）、
   `getComputedStyle(document.body).backgroundColor` 等于目标明暗色。

**采集配方已钉住**（写进 README）：视口 1264×771 + 每步断言（`.zp-root` 存在、body 背景色轮询
到目标值）+ 钉滚动/失焦；**两遍独立采集 0.000%** 才算基线。设置页明/暗已通过。

**采集卡点（历史记录，仍成立）**：

- 打开编辑器要用**归一化文本**匹配：卡片文本是 `+` 换行 `新建主题`，精确匹配 hits=[]（实测）；
  改在 `.zp-root *` 里按 `textContent.replace(/\s+/g,"") === "新建主题"` 找，并对 
  `[aria-label="自定义主题编辑器"]` 断言 —— 浅色下成功，截图已拿到；
- **深色那次同样的点击没生效**（edOpen=false，截图与设置页同字节），说明还差一个状态变量；
- 结论：补特写需要**专门的采集脚本**（固定顺序 + 每步断言），手动点不行。

**旧记录**：

## 2b. 视觉回归门 —— 原待办描述

**现状**：没有。这是第 1、3 条都卡住的同一个原因：CSS 与布局的改动只能在真实界面里验证。

**为什么值得先做**：0.4.1 那次回归（只缩放正文、其余不跟）就是「看起来应该没事」造成的；
0.5.8 收敛刻度时刻意只动「明显不在刻度上」的值，也是因为同样没有基线可比。

**判据**：设置页 / 编辑器抽屉 / JSON 弹层 / 主题卡 × 明暗两套，共 6–8 张基线截图；
改完逐张 diff，非零差异必须能解释。**验收**：故意把一个 `gap` 改 2px 能让门变红。

## 3. `PANEL_CSS` 间距改成 4px 网格 —— 已决定不做

**结论**：面板的真实设计语言是 **2px 网格**（6/10/14/22/26 成规模出现且视觉成立）。
硬套 4px 要改 32 处、整块重排，收益只是「数字更好看」，还得配视觉回归才敢做。

**现在由门禁守住**：`verify:cssgrid`（`scripts/verify-css-grid.mjs`）要求
字号 ∈ {11,12,13,15,18,20}、圆角 ∈ {0,2,3,4,6,8,10,12,14,16,999}、
间距 ≥4px 必须是偶数、<4px 视为光学微调放行。实测 151 个值全部合规。

**不查 width/height**：42px 按钮、26px 关闭键是命中区尺寸，套网格只会把可点击面积改小。

## 4. 字体 4.63 MB —— 已量清，无裁剪空间

**实测**（`assets/fonts`，23 个 woff2）：

| 分类 | 体积 | 占比 |
|---|---|---|
| 3 个中文字形子集（sans 1.21 / serif 1.61 / kai 0.88） | 3.70 MB | 80% |
| 20 个西文文件（14 家族，含斜体） | 0.93 MB | 20% |

**没有一个是死文件**：西文家族分别被 `MONO_STACK`（JetBrains Mono）、`FONTS` 主题字体
（beacon→Atkinson、dash 聊天→Fraunces）、12 套风格预设（luxe→Fraunces、organic→Atkinson）
和自定义主题的字体选择器（Inter / Source Serif 4 / Fira Code / Geist Mono）引用。

**唯一能减的方向**：中文子集再压——但它已经按字符集子集化过（1.2 MB ≈ 3500 字），
再压需要构建期字体工具链，会打破「零构建、纯单文件 ESM」这个前提。**暂时不做。**

## 4b. 组件面（开关/标签页/弹层圆角/按钮过渡/焦点环）—— 规划见 [plan-component-surface.md](plan-component-surface.md)

**状态（2026-11-28 核对）**：五项里 **3 项已做、2 项已降级**，明细见
[plan-component-surface.md](plan-component-surface.md) 的「0b 实施状态」——弹层圆角 `a4452bc`、
开关形状与过渡 `2c9209b`、焦点描边 `d529543`；标签页指示条与按钮过渡降级不做（前者只有哈希
类名 + `aria-hidden`，没有稳定语义锚点；后者宿主 411 个按钮样式块里 39 个自带 transition，
整条覆盖等于换掉宿主的淡入淡出）。原文的「未开工」是 2026-11-26 规划当时的状况。

## 5. 插件页图标 —— 已修（0.6.4）

**结论**：宿主读的是 **`package.json` 的 `icon` 字段**。同族插件四人组（chronicle / pet /
rightbar-quicknav / theme-palette）写法一致：根目录 `icon.svg` + `"icon": "./icon.svg"` +
`files` / `exports["./icon"]` 各一条。

**怎么定的**：不是猜——先读这四个仓的清单再照抄。**0.6.2 那次判断是错的**（当时只查了
`src/` 与 `cordis.patch.yml`，没看 package.json，也没看隔壁仓）。

**现在由门禁守住**：`verify:host` 里加了包清单三件套检查——这类字段写漏**不报错**，
只会静默少一个图标，靠记性守不住。

**残留已结（0.6.6）**：设置页左侧「Zhuoer 主题」导航行的图标也做出来了。机制**不是** `register()`
的 `icon` 字段（那个无效），而是往 **`settings.section.icon` 槽**注册，且注册 `id` 必须等于分区 `id`；
宿主渲染时按 `renderSlot(..., { size, active }, { only: row.id, fallback: 齿轮 })` 调用。
真机验证：该行 `[data-slot="settings.section.icon"]` 里从 `<svg><use>` 齿轮变成我们的 `<img>`。

## 6. `.git` 元数据事故 —— 已有工具（0.6.3）

症状 / 证据 / 归因边界 / 修复命令全在 [`docs/git-integrity.md`](git-integrity.md)。

两条要记住的：① 不是本仓脚本造成的（canary 逐命令验过），也不必再手工重建——
`node scripts/git-doctor.mjs --fix`；② `git add -A` 会漏掉**等长改写**
（0.6.2→0.6.3、0.6.3→0.6.4 两次踩中），提交前一律 `git add -A && git add --renormalize .`。

## 7. 宿主选择器：结构锚点优先 —— 规则已入契约（2026-11-29）

**结论**：不搞一次性重构，改成一条长期规则 + 一个能看的数字。

规则写在 `contracts/host-contract.json` 的 `selectorPolicy` 里：新增或修改宿主选择器时，
能写 `[data-*]` / `role` / `aria-*` / `:has()` 就不写 `[class*=]`；类名只在没有稳定锚点时用，
且必须并联一条结构兜底。**放契约不放散文**——本文件开头自己就写了「散文最不可靠」。

**为什么**：类名是 CSS Modules 哈希，宿主换一次构建就可能变；`data-slot` / `role` /
`data-window-drag` 这类是宿主自己的契约。参照 `dsh-liang-skin` 的两处定位（都不认类名）：

- `svg:has(> g[clip-path*="badge"]) > rect[width="52"]`（头像徽标，按几何特征）
- `[role="dialog"][aria-modal="true"]:has(> header[data-window-drag] button[class*="_back"])`（账号页覆盖层）

**现在能看到**：`npm run verify:host` 汇总行会打印
「结构锚点占比 N%（M 条属性 / K 条宿主依赖）」。只打印、不进 exit code —— 它是方向不是单次门禁。

**判据**：新增 `[class*=]` 前先问「这条有没有稳定锚点」；能换就换，换完 `verify:host --update` 补语义。
**验收**：占比单调不降；替换过的点要在真机 DOM 里确认命中——`:has()` 命中的元素必须与类名命中的是同一个
（2026-11-28 核过一次这个前提，别默认它还成立）。

**没做的事**：没有把全部 `[class*=]` 一次性迁移（PTC 评审时测到 607 行，v0.6.24 口径，本轮未重测）。
收益是长期的，风险集中在选择器优先级，混在大改动里没法归因。

## 8. 宿主结构夹具回归 —— 已落地（选项 C，2026-11-29）

**缺口**：现有两层都不够。`smoke-panel` 是假 window + 假 React 的**渲染**冒烟（抓「渲染时炸」），
`verify:visual` 是需要真机 + 人工判读的截图基线。中间那层「给定一段宿主 HTML，注入后这些选择器
命中数 > 0」是空的。参照 `dsh-liang-skin` 的 `scripts/test-client-compatibility.mjs` +
`test-client-runtime.mjs`（假宿主页面 + playwright-core，还会模拟图片加载失败）；它的
`docs/compatibility-validation.md` 还明确写了「夹具绿 ≠ 真机绿」——这句话也值得照抄进本仓文档。

**卡点**：本仓 `package.json` 没有 devDependencies，加 `playwright-core` 等于给门禁引入新依赖，
与既有纪律冲突。两个选项：

| 选项 | 成本 | 价值 |
|---|---|---|
| A. 引 playwright-core，只对 3–5 个最易断的片段建夹具 | 一个新 devDependency + CI 要能跑浏览器 | 真断言，能抓「选择器语义变了但子串还在」 |
| B. 夹具 HTML + 自写匹配器（零依赖） | 要写一个最小选择器匹配器 | 只能近似，`:has()` 与组合选择器会失真 |
| C. 复用第 2 条已走通的路线：另起 `dsh web --port 3099` 拿带 token 的 URL，用 agent 浏览器的 CDP 注入后断言命中 | 零 npm 依赖；脚本要处理「已鉴权会话」 | **最接近真机**；缺点是只能在有宿主的机器上跑，进不了纯 CI |

**倾向 C**：本仓已经证明 `--port 3099` 那条路能拿到真实 DOM（第 2 条 3/9 的采集就是走它），
而 A 的浏览器依赖在离线/CI 里是新的不确定性。

**判据**：先回答「准不准加这一个 devDependency」，答案决定做 A 还是 B。
**验收（若开工）**：新脚本进 `npm test`，并做负向验证——把夹具里一个类名改掉，脚本必须变红。
不做负向验证的门等于没有门。

**落地（2026-11-29，选了 C）**：`scripts/verify-host-fixture.mjs`，零 npm 依赖
（CDP + Node 内置 `WebSocket` 与 `fetch`）。`npm run verify:host-fixture -- --url "…" --cdp-port 7650`。

- **断言集**：6 条关键类名片段（`_frame` / `_centerCol` / `_mainPanel` / `_root` / `sidebarCol` /
  `composerHero`）必须命中——这些是底图、侧栏竖线、字体继承、空态判空的挂载点，缺一条就**静默失效**。
  其余片段与属性只统计不判红：它们要「有消息 / 开了菜单 / 有按钮」才出现，拿它们当门只会得到一个随机红的门。
- **先断言主题已挂载**（`data-zr-base`）：不装本插件的 profile 上，宿主类名自始至终都在，
  直接统计会**假绿**。这条前置检查就是为了堵这个洞。
- **负向验证过**：`--selfcheck` 往判红集塞一条必然不存在的片段，退出码 1、报 `MISS 关键锚点缺失`。
- **不进口 `verify:all`**：它需要一台装着宿主且有 token URL 的机器，纯 CI 跑不了。没有 `--url` 时
  SKIP 并退出 0（三值语义，与 `verify:drift` 一致）。
- **真机实测基线**（2026-11-29，`dsh web --port 3099` + ego Chrome 7650）：空态页
  类名片段 12/36 命中、属性 7/16 命中，6 条关键锚点全中。这个数字**随页面状态变**（另一次用过的页面上是 17/36），
  不要拿它当进度指标——进度指标是第 7 条那个「结构锚点占比」。
- **已知边界**：只验「元素在不在」，不验「样式对不对」。像素层面仍然只有 `verify:visual` 那条人工路线。

## 9. 借 dsh-claude-style 的三条工程做法 —— 已落地（2026-11-29）

评估全文见 `docs/report-claude-style-borrowing-2026-11-29.md`。

### 9a 故障语料库（K1）

`faults/corpus.json` + `scripts/verify-faults.mjs`，命令 `npm run verify:faults`。

为什么：门绿只说明「这次没发现问题」，不说明「这个门还看得见问题」。断言被改松、选择器不再命中、
报错被吞掉——门从此永远绿，而没有东西会告诉你。做法是把历史修复中仍可逆转的缺陷写成文本补丁，
在临时副本里应用、按需重建、跑指定门，断言它变红**且报错指向这条缺陷**（只判退出码 1 会被
「门因为别的原因红了」骗过去）。

四条种子：`bundle-config-key`（插件页注册名写错）、`etag-304`（协商退化成永远 200）、
`host-fragment-renamed`（契约与代码对不上）、`feature-dangling-ref`（功能映射引用空气）。

三条护栏：① `find` 必须唯一，不唯一即报「语料已腐化」；② `corpus.minimum` 是下限，
删语料会让门自己红（删语料是让门变绿最快的捷径）；③ 副本不复制 `assets/`，所以依赖资源的门
（`verify:texture` / `verify:assets`）不进语料——它们会得到「因为缺文件而红」的假阳性。

不进 `verify:all`：每条要复制一次仓库 + 有的要重建产物，比 18.6 秒的常规链慢得多。它是「门的门」，
改动门或断言后单独跑一次。

### 9b 隔离记录的反向语义（K2）

`verify:texture` 现在对 `knownDebt` 双向判：恶化判红（原有）+ **已还清也判红**（新增）。
第二条的意思是「这条债不再越界了，删掉它」——否则白名单只增不减，过一阵就没人说得清哪条还有效，
门会一直绿着而台账里躺着已经不存在的问题。不自动删：那可能是纹理真改了，也可能是门被改松了，
删白名单要人确认。负向验证过（临时塞一条幽灵条目 → 红）。

### 9c 契约的功能反向映射 + 时序假设（K3）

`contracts/host-contract.json` 新增两段：

- `features`：功能 → 它依赖的片段/属性（`bg` / `sidebar-line` / `font` / `empty-state` / `chrome`）。
  `verify:host` 校验引用都真实存在——写了不存在的名字等于没登记。
- `timing`：时序假设，3 条（apply 早于 centerCol 挂载 / 底图 IndexedDB 异步读完要重算 /
  `data-zr-state` 依赖 `composerHero` 与 `_empty_` 同时在场）。时序和选择器一样是宿主契约的一部分，
  只是失败方式更隐蔽：不会红，只会静默不生效。

**与评估报告的偏离**：报告写的是「给 classFragments/attributes 逐条加 `features: []`」，
实际改成了顶层反向映射。理由：37 条逐条填的维护成本高于收益，而且 `verify:host` 真正要回答的是
「动这条会坏什么」——那是反查方向。这一点记在这里，免得下次以为漏做了。

### 9d 没做的：部件名层（K4）

终局形态是把 36 条类名子串收成一张「部件名 → 选择器」表，样式表读部件名而不是硬编码子串
（对应 dsh-claude-style 的 D3 + D101）。现在不做，理由：`verify:host` 已强制「新增片段必须登记」，
散落风险被门兜住；而引入一层间接会让 `verify:csssnap` 的逐字节快照更难读（快照里会全是插值后的选择器）。
等下次真正要动选择器面时再评估。

## 10. 借 dsh-wallpaper-engine 的四条 —— 已落地（2026-11-29）

评估全文见 `docs/report-wallpaper-engine-borrowing-2026-11-29.md`。

### 10a 扫描型门补正对照（W1）

`scripts/lib/scan.mjs` + `scripts/test-scan.mjs`。**这条补的是故障语料库（第 9a 条）的盲区**：

| | 回答的问题 | 失效表现 |
|---|---|---|
| `faults/` | 断言还有没有牙？ | 门对已知缺陷不红了 |
| `scan` 正对照 | 断言咬的是不是那个东西？ | 门**对任何东西都绿**，因为它读空了 |

故障语料变异的是被测源码；读取锚点自己漂了的话，语料变异后它仍然读空、仍然绿。两条合起来才闭环。
迁了 `verify:important` / `verify:globals` / `verify:dpi`，负向验证过（把 `strip()` 改成返回空串，
正对照立刻报红）。

### 10b 纯配色模式（W3）

一个开关关掉底纹 / 玻璃 / 品牌位，只留配色。借「玻璃可独立停用」的理念、不拆包。
在 `apply` 调用点覆盖，不动偏好本身——关掉后原设置立即回来。

### 10c 底图几何诊断（W4）

`<html data-zr-bg-fit>` 记 `natW / boxW / boxScale / winScale`。补的是「静态门槛（宽 ≥1600）
回答不了运行时真实放大倍数」这个洞。

### 10d 偏好镜像（W2）

`GET/POST /api/pref` + 客户端双写。冲突策略 `savedAt` 谁新用谁、**不做合并**（合并会让删掉的
主题复活）。端到端四条路径验过。

**没做的**：W2 的多端并发写没有真正的协调机制——两个实例同时改，后写的赢，前者的改动会在下次
拉取时被覆盖。这是刻意的：真做协调要引入版本向量，对「一个人多开一个 web 实例」这个场景不值。





### 10e 状态联动：延后的三项（2026-12-03）

报告 [docs/report-state-coupling-2026-12-03.md](report-state-coupling-2026-12-03.md) §9 的 4/5/6 项。
已落地的是 1 运行态呼吸、2 权限警示点、3 上下文压力、7 断线映射；下面三项**刻意没做**：

1. ~~项目色~~ **已改为「项目标记」并落地（2026-12-03）**：会话标题旁的文字标签，2 字缩略 +
   1px 色边框（9 个固定色相按 cwd 哈希分配，往正文色混以跟随明暗）。曾先做过形状徽标，
   后按用户反馈改成标签形态。
2. ~~计划 / 目标 / 团队状态点~~ **已落地（2026-12-03）**：改成标题旁的中性 chip（计划 / 目标 /
   团队），与项目标签同一个槽、同一个簇；不占工具行，没激活时不渲染。
3. **模型角标**：**不做**（2026-12-03 用户判定）：宿主对话框右下角已经显示当前模型，
   再挂一个角标是重复信息。这条从 backlog 移出——不是"没做"，是"不该做"。
4. ~~断线的信号源~~ **已解决（2026-12-03）**：`ctx.connection.state`（ConnectionStateSource）
   有 `getSnapshot()`/`subscribe()`，客户端可直接读；已接线为 `data-zr-offline` + 红色虚线描边。
   注意这是宿主说的「非 Remote」公开面，只该由负责恢复的消费方读——我们只读不改。

## 11. 数据目录声明的 profile 级覆盖缺口（2027-01-02，issue #11）—— **暂时不做，等协议**

**背景**：本仓按第三方协议 `dsh.dataDirs` 在 `package.json` 里声明了插件数据目录，
让备份 / 迁移工具能自动发现（CHANGELOG「未发布（2027-01-02）」那条；真源是 `index.js` 导出的
`DATA_DIRS_CONTRACT`，对账门是 `scripts/verify-data-dirs.mjs`）。声明落在
`$DSH_HOME/dsh-zhuoer-theme/`（**全局安装**那一路径），覆盖不到 profile 安装——
本插件 0.7.5 起按 profile 分目录（`$DSH_HOME/profiles/<profile>/dsh-zhuoer-theme/`），
而协议 §5.13 把 `profiles` 列为宿主控制面保留路径，插件不能认领（第三方校验器实测判
`reserved-dsh-path`）。

**结论：暂时不改存储布局。** 两条理由：

1. 改布局 = 放弃 0.7.5 起的按 profile 隔离（一次性测试 profile 的偏好流回日常实例，
   是当时真机 P0 的根因）。为「工具能发现」推翻隔离设计，代价与收益不成比例。
2. 协议侧本来就该先给 profile 级声明的口子——那是全生态的问题，不该由单个插件改布局去绕。

**触发条件**（满足其一就回来做）：协议支持 profile-scoped 声明（`dsh-data-dirs` 给了对应的
root 语义或保留清单豁免），或宿主提供官方「插件数据目录」服务接口。

**验收方式**（届时照着做）：

- `package.json` 增一条 profile 级 area（path 里的 `<profile>` 语义取决于协议最终口径）；
- `scripts/verify-data-dirs.mjs` 的两条断言要跟着改口径——「声明 ↔ 代码不符」与「命中保留路径」；
  代码侧 `DATA_DIRS_CONTRACT` 不变，声明侧变；
- 门禁绿 **且** 对方工具 `dcm doctor` 绿，双条件才算数（后者是真实消费路径，只认已安装插件）。

**已就绪的部分**：真源（`DATA_DIRS_CONTRACT`）与对账门都已到位，补声明只是加一个 area，
不必再动任何存储逻辑——这也是当初把布局抽成契约的原因。
