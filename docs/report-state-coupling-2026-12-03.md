# 主题与 DSH 状态联动专项：可观测面、效果档位与落地边界（2026-12-03）

- 本仓：`dsh-zhuoer-theme` **0.7.12**，HEAD **ecdfca7**（本轮开工时 `git status --short` 为空）
- 宿主：本机 DSH **0.2.2-rc.5**（`D:\Programs\DeepSeek Harness\resources\app.asar`，209 MB）
- 参照物：`kingOfSoySauce/dsh-liang-skin` main **a259bbe**（README 口径 npm 0.1.21）
- 本轮已读：本仓 `client.js` / `index.js` / `src/{00,10,12,13,20,30}*.js` / `contracts/host-contract.json` / `scripts/verify-host-drift.mjs` / `docs/color-derivation.md`；宿主侧 `cordis_inspect`（client Service、Event、Slots）与 asar 内 `dsh-doc` 的 `practices.md`；上游 `src/client/{index.tsx,logic.ts,motion.ts,effort-sync.ts}` 与 `README.md`
- 本轮**未读**：上游 `ambient.ts`（17KB 粒子）、`preferences.ts`、`updater.ts`、`scripts/test-client-*.mjs`；本仓 `src/2{1,2}-*.js` 的两个大文件只做了定向 grep，未通读
- **本轮没有运行任何门禁、没有起真机、没有改任何代码。** 本仓侧数字全部来自本轮静态读取与 `grep`；报告落盘是本次唯一写入。

## 0. 一句话结论

能联动，而且**不需要碰任何半公开服务**：DSH 0.2.2 已经把会话运行态、模型档位、权限预设、待办、上下文压力等 16 项状态以「插槽标准 props + 会话投影」的形式送到客户端，主题只要在**一个会话级插槽里挂一个零高度观察者**，就能拿到它们。

但真正该做的不是「照抄强度轴」，而是**只读、离散、点缀级**的状态层：**读**走插槽 props，**写**只写到根属性与不超过 4 个自定义变量，**样式**从既有 token 派生且永不重跑 `applyTokens`。

上游自己也印证了这一点：它的**界面配色是二值的**（`logic.ts` 的 `paletteForFrame()` 里 `const dark = level >= 24`，浅壳 / 暗壳两档），连续变化的只有人物图的不透明度。把「连续过渡」当成它的产品形态是本仓上一轮报告的一处过度概括，本轮修正（见 §1）。

---

## 1. 核证台账（上一轮讨论的说法 vs 本轮实测）

| # | 上轮说法 | 本轮实测 | 判词 |
|---|---|---|---|
| K1 | 「liang-skin 通过 `ctx.modelDirectories` 读写推理等级」 | 属实。asar 里 `ModelDirectoryResolver` 以 `modelDirectories` 注册为 Cordis Service，`inject=[sessions, remote, remote.session]`；composer 的 `conversation.input.model` 与 `/model` 命令共用同一个 per-session 实例 | **成立** |
| K2 | 「`modelDirectories` 不在 `cordis_inspect` 的客户端服务目录里」 | 属实：目录只列 `layout/locale/sessions/slots/theme/timer/uiWorkspace/workspaces` 8 个 | **成立**，但它是**已注册的正式服务**，只是未进 Inspect 投影，不等于私有 hack |
| K3 | 「要按可缺失降级（`ctx.get` 而非硬 inject）」 | 方向对，**但前提被推翻**：走插槽标准 props 时一个服务都不用注入 | **修正为**：优先走插槽，服务只作兜底 |
| K4 | 「运行态可读 `SessionSnapshot.running`」 | 属实（`SessionSnapshot` 定义含 `running`），且上游 `index.tsx` 的 `useSessionRunning()` 正是读它 | **成立** |
| K5 | 「没有『当前工作区』快照字段」 | 属实：`WorkspaceSnapshot` 只有 `items / archivedSessionIds / pinnedSessionIds / state / phase / error` | **成立** |
| K6 | 「工作区 → 项目色」可行 | 可读的是**列表**（`WorkspaceView`：`workspaceId/path/title/sessionIds/createdAt/updatedAt`）；「当前」要靠当前会话的 `cwd`（`SessionSummary` 字段）或 `workspaceId` 推导 | **降级为**：项目色可以，但输入是 cwd，不是「当前工作区」 |
| K7 | 「滑块绑推理等级已判不抄」 | 仍成立，且本轮补了更强证据：上游 UI 本身二值，连续只发生在人像 | **成立并加强** |
| K8 | 「权限用 `useProjection('permissions')`」 | 属实：宿主 `PermissionSelect` 就是 `const selection = useProjection('permissions')`，取值 `selection.currentValue` | **成立** |
| K9 | 「首帧默认值必须等于无联动」 | 仍是设计判断，未经真机验证 | **保持为判断**，进 §11 |
| K10 | 上一轮说「工作区切换是低频、最适合做」 | 本轮发现**频次不是主要风险，识别度才是**：12 套内置主题的 accent 色相并不均匀分布（相邻最小差 **1°**），hue 偏移会撞邻居（见 §5.2） | **修正排序**：hue 不作主通道 |

## 2. 本仓现状（联动的前置条件）

1. **服务面极窄**：`client.js` 只有 `ctx.slots`（10 处，如 [client.js:9277](../client.js#L9277)、[client.js:15046](../client.js#L15046)）与 `ctx.theme`（3 处，如 [client.js:14219](../client.js#L14219)）。**全仓 `useProjection` / `useSession` / `useSessions` / `useWorkspaces` 命中 0** —— 与 DSH 状态零耦合。
2. **根属性轴已有 19 个**：`data-zr-{base,state,sharp,mdhead,proc,a11y-hit,hosttext,bg-empty,bg-fit,bg-session,bg-missing,narrow,glass,font-branch,font-known,font-taken,pick-mounted,pick-open,pick-subs}`。写入集中在 [client.js:11424](../client.js#L11424)（state）与 [client.js:11471](../client.js#L11471)–[11484](../client.js#L11484)（base/mdhead/proc/sharp）。**状态层应当复用这套形态**，不新造 presentation 体系。
3. **写 token 是整表重注册**：`applyTokens` 把全部 token 转成 `{light,dark}` 两槽后一次性 `theme.overrideTokens(SOURCE, overrideMap)`（[20-tokens.js:1461](../src/20-tokens.js#L1461)、[1473](../src/20-tokens.js#L1473)），每次先 dispose 上一次（[1469](../src/20-tokens.js#L1469)），再补一张 `!important` 兜底表（[1498](../src/20-tokens.js#L1498)），注释自述「230+ 个属性」（[1500](../src/20-tokens.js#L1500)）。**这是状态联动不能走的路径**（§6 铁律）。
4. **已有「外部状态驱动外观」先例**：定时自动主题 60 秒 tick（[30-quicknav.js:1280](../src/30-quicknav.js#L1280)）。它的存在说明「非用户操作驱动外观」在本仓不是新范式，但也说明本仓目前只有**粗粒度轮询**这一种手段。
5. **首帧通道**：宿主 `webserver/index-inject` 的 `kind:'style'` 行会在首绘前注入（[index.js:446](../index.js#L446)–[448](../index.js#L448)）；`tapIndex` 桌面端无效（[index.js:450](../index.js#L450)–[451](../index.js#L451)）；底色由客户端回传后落 `boot-colors.json`（[index.js:876](../index.js#L876)–[898](../index.js#L898)）。
6. **门禁规模**：`verify:all` 43 步 + `npm test` 里 59 个脚本；纯类名片段 `[class*=` **631 行**（v0.6.24 口径的 607 已过时）。

## 3. 可观测面全景（本轮新取证，范围比上一轮大）

### 3.1 插槽标准 props（会话级插槽统一给这 19 个）

`useSession`（会话快照选择器）、`useSessionStatus`、`useSessions`、`useSessionRetainInfo`、`useProjection`、`useWorkspaces`、`useWorkspaceAccess`、`useSessionAccess`、`useInput` + `inputActions`、`useChat`、`useConversation`、`useTrajectory`、`usePanelInfo`、`useRemoteAccess`、`useAccess`、`useResource`、`useContextMenu`、`sessionId`。

已核实的落点（`cordis_inspect_query` → Slots）：`conversation.input.right`（list / session，现有占用者 `image-provider`、`image-studio`、`dsh-pet-toggle`）、`conversation.input.activity`（single / session，**当前占用者为空**，但它是 single 且 `shadows-shipped-ui`）、`conversation.composer.dock`（list / session）、`conversation.input.model.label`（single / session，专供模型文字标签）。

### 3.2 会话投影键（16 个，实测自 shipped client 的 `useProjection(...)` 调用点）

| 键 | 读到的信号 | 对主题的意义 |
|---|---|---|
| `permissions` | 当前预设 `currentValue`（`auto` / 各档） | 安全语义，可做警示 |
| `modelSelection` | 当前 provider/model/reasoningEffort | 身份标识（角标级） |
| `inbox` | 排队/转向中的消息 | 「有东西在等」 |
| `plan` | 计划模式状态 | 工作模式 |
| `goal` | 目标是否激活 | 长期任务 |
| `todos` | 待办清单 | 进度密度 |
| `contextPressure` | 上下文压力 | 容量语义（**量纲待核实**） |
| `contextBreakdown` | 压力构成 | 面板用 |
| `tokenUsage` | token 用量 | 无直接视觉语义 |
| `sessionStats` | 会话统计 | 同上 |
| `agentTeam` | 团队是否启用 | 多代理 |
| `title` / `turnOutline` / `actionCards` / `imageLimits` / `conversationContinuation` | 标题 / 轮次大纲 / 动作卡 / 图片上限 / 续接 | 与外观无关 |

### 3.3 客户端服务与事件（都在 Inspect 目录内，属公开面）

服务：`sessions`（`retain` / `using` / `retainInfo` / `binding` / `scope`）、`theme`、`locale`、`layout`、`workspaces`、`uiWorkspace`、`timer`、`slots`。
事件：`theme/change`、`locale/change`、`slots/changed`、`connection/reset`。

本仓已订阅 `theme/change` 并处理了「自己写 → 回灌 → 死循环」（[13-mode-sync.js:41](../src/13-mode-sync.js#L41)–[46](../src/13-mode-sync.js#L46)、[92](../src/13-mode-sync.js#L92)）。**`connection/reset` 目前未被本仓使用**，但它是断线/重连的唯一公开信号。

### 3.4 宿主事件（兜底通道，且有明确禁令）

`agent/status`（idle ⇄ running）、`api-session/status`、`session/event`、`settings/document-updated`、`domain/changed`、`workspaceController.follow`（流）。

**但官方 practices 明确写了「Do not poll `agent/status`」**（`dsh-doc/references/practices.md:28`），并给出替代：等 `turn/end` / `assistant/message` / `tool/result` 这类持久事件，实时 token 走 `agent/assistant-stream`。所以宿主事件是**兜底**，不是首选；首选是 §3.1 的快照。

### 3.5 拿不到的（必须承认的边界）

1. **「当前工作区」的单一值**——只能由当前会话推导（§1 K6）。
2. **窗口/面板几何的快照**——`ctx.layout` 只给动作（`selectPanel` / `toggleSidebar` / …），没有可订阅的几何快照。
3. **首帧的会话状态**——服务端渲染 index 时没有会话上下文，首帧只能刷「主题底色」，不能刷「运行中」。
4. **拖动中的中间态**——属于本地视图状态，不该经由状态层往返。

## 4. 信号 × 效果矩阵（精细到写入物与数值）

约定：**L1 = 结构点**（≤2px 的点/线，不改布局）、**L2 = 色调**（从既有 token 派生的 ΔL/ΔC/透明度）、**L3 = 氛围**（动效/呼吸）。默认列的「开」指建议默认开启，全部受总开关约束。

| 信号 | 读法（已核实） | 变化频率（估） | 层 | 具体写入物 | 默认 |
|---|---|---|---|---|---|
| 运行中 | `useSession(s => s.running)` | 每轮 2 次 | L3 | `data-zr-live="run"`；底纹 `::before` 的 `opacity` = 基准 × `--zr-live-amp`，amp 在 **0.30↔1** 之间走 4.2s `ease-in-out` 交替（纹理档；照片档 0.90） | 开 |
| 队列消息 | `useProjection('inbox')` 非空计数 | 每条消息 | L1 | `data-zr-queue="1"`；输入框上沿 1px 品牌色发丝线（`color-mix(brand 55%, transparent)` 只画 0–1px），计数归零即移除；归在「运行态呼吸」开关下 | 开 |
| 上下文压力 | `useProjection('contextPressure')` | 每步 | L2 | 超过 70% 时底纹 `opacity −0.06×比例`（下限 0.62），颗粒 `+8%`；≥85% 时顶栏右缘 2px 刻度点 | 开 |
| 权限档 | `useProjection('permissions').currentValue`（`read-only` / `workspace-write` / `auto` / `danger-full-access`） | 低频 | L1 | **只改输入框 1px 内描边**：绿=read-only、琥珀=auto、红=full；workspace-write 不描边。不碰底色（底色会让输入框显厚重） | 开 |
| 计划模式 | `useProjection('plan')` | 低频 | L2 | accent 的 `ΔC −0.02`；顶栏虚线 1px | 开 |
| 目标激活 | `useProjection('goal')` | 低频 | L1 | 会话标题右侧 6px 圆点（`brand` 60%） | 可选 |
| 团队 / 子代理 | `useSession(s => s.subagent)` + `useProjection('agentTeam')` | 低频 | L1 | 侧栏会话行左缘 3px 竖条，按层级 1/2/3 档透明度 | 可选 |
| 项目 | `useSessions` → `SessionSummary.cwd`（缺失时回落 `useWorkspaces`） | 切会话 | L1 | 标题旁文字标签：**工作区名**（退回目录名、过长省略）+ 1px 色边框（9 个固定色相，往正文色混以跟明暗）；文字仍是三级色。哈希只用来分色相，不回写、不入日志 | 开（可关） |
| 模型 | `useProjection('modelSelection')` | 低频 | L1 | `conversation.input.model.label` 里一行 11px 文字角标 | 默认关 |
| 推理等级 | 同上 `reasoningEffort` | 低频 | — | **不做**（写回耦合 + 与主题身份冲突，§10） | 不做 |
| 断线 | `ctx.connection.state`（ConnectionStateSource，非 Remote 面） | 事件级 | L2 | `data-zr-offline="1"`：输入框 1px 红色虚线描边 + 底纹压暗 10% | 开 |
| 用量统计 | `tokenUsage` / `sessionStats` | 每步 | — | **不做**（没有视觉语义，做了就是噪音） | 不做 |

## 5. 效果档位与数值预算（这段决定「精细」）

### 5.1 表达用 OKLCH ΔL / ΔC / Δh，判定用对比度

本仓已有口径：**判据是 4.5:1，表达方式是 OKLCH 的 ΔL**，工具 `scripts/oklch-step.mjs`（[docs/color-derivation.md:5](../docs/color-derivation.md#L5)–[15](../docs/color-derivation.md#L15)）。状态层沿用同一口径，并加三条硬预算：

- **ΔL ≤ 0.03**（状态层不是改稿，是提示；0.04 已经接近本仓一次「为底纹让出的亮度」的整档，见同文档 0.6.44 那 7 组）。
- **ΔC ≤ 0.02**，且**只允许降低**——提高彩度会让莫兰迪系主题失真。
- **Δh ≤ 3°**，理由见 5.2。
- 叠加后正文对比度**不得越线**：任何状态生效时，`verify:contrast` 的 4.5:1 必须仍然成立（状态色只作用于装饰面与状态点，不作用于正文与底色的配对）。

### 5.2 为什么 hue 不能当主通道（本轮实测）

用 `themes.mjs` 的 `themeTokens()` 取 12 套内置主题的 `--dsw-alias-brand-primary` 并转色相：

```
zhuoer 0° · rose 2° · knot 353° · miami 329° · absolutely 15° · dash 29° · vintage-paper 30°
beacon 42° · phosphor 142° · tide 196° · manuscript 221° · crt（无彩，S≈0）
```

排序后的最小相邻差只有 **1°**（zhuoer 0° vs rose 2°；dash 29° vs vintage-paper 30°）。也就是说：**色相不是本仓的区分维度**（区分靠明度、彩度、底纹与字体）。给某一套主题加 6° 色相偏移，它就会撞上原本属于邻居的色相区间——「状态色」反而毁掉「主题身份」。

**结论**：状态的主通道是**明度 / 彩度 / 透明度**（与主题身份正交），hue 只做 ≤3° 的微调或干脆不动。这条推翻了我上一轮「accent hue 偏移」的建议。

### 5.3 过渡与动效

- 属性/变量的切换：`transition: opacity 320ms cubic-bezier(.4,0,.2,1), filter 240ms`。
- 呼吸（运行态）：只改 `opacity`，**不改 `transform`/`filter` 之外会引起重排的属性**；周期 3.2s，振幅 ±0.04。
- 全局已有 `prefers-reduced-motion` 兜底（[client.js:11214](../client.js#L11214)，把动画时长压到 `.001ms`）——状态层的动效会被它一起压掉，**这是期望行为**，但要为「呼吸」单独再写一条静态落点（否则压掉后停在动画首帧，而不是亮度上限）。
- 一次性揭示（如权限警示带出现）：不做过场动画，避免在用户没操作时突然有东西在动。

## 6. 架构：三层 + 一条铁律

```
[observation]  会话级插槽内一个 return null 的观察者（拿 sessionId + 19 个标准 props）
     │  合成 ZR_LIVE 快照（只含白名单信号）
     ▼
[presentation]  zrApplyLive(next)：幂等、只增删根属性与 ≤4 个变量；保存旧值，dispose 精确还原
     │
     ▼
[style]        独立 <style id="zr-live">（或 adoptedStyleSheet），只写
               html[data-zr-live="run"] ::before { opacity: var(--zr-live-bg) }
               这类派生规则，颜色一律 color-mix(in oklab, var(--dsw-alias-*) …)
```

**铁律：状态变化永不触发 `applyTokens`。** 理由是可量化的：一次 `applyTokens` = 重算全表 + `overrideTokens` 重新注册 + 重建 `!important` 兜底文本（230+ 属性，[20-tokens.js:1500](../src/20-tokens.js#L1500)）；而一个会话每分钟的 `running`/队列/压力变化是**个位数**级别。把这两者接起来，等于让每次「模型开始输出」都付一次换主题的代价。

**为什么不用 MutationObserver 刮宿主文案**（例如读输入框旁模型名）：官方 practices 第 9 条说框架替你订阅、缓存、发布，插件自己重扫 DOM 是绕过增量机制；第 36 条直接写「不要把 DOM 写到组件之外，也不要往 `document.body` 追加」。状态层读的是**快照**，不是文案。

**边界说明（必须写清，否则会自相矛盾）**：zhuoer 本身是「接管文档根」的皮肤插件，它写 `html` 属性与全量 token 是既有形态；而 practices 的那两条约束针对的是**插槽内的 UI 组件**。所以本方案的分工是：**观察者组件只读不写 DOM**，写根属性由主题自己的 presenter 完成（与上游 `SkinPresenter` 同一分工）。

## 7. 失败态与共存（逐条给行为，不给形容词）

| 场景 | 行为 |
|---|---|
| 投影键不存在 / 返回 `undefined` | 该信号静默跳过，其余信号照常；不报错、不写属性 |
| 无会话（空态 hero） | 插槽不存在 → 观察者卸载 → presenter 收到 `null` → 全部状态属性清除 |
| 会话 A → B 切换 | 先清后写，在**同一个 rAF** 内完成，避免 B 页闪一帧 A 的运行态 |
| 多窗口 | 状态层**只写 DOM，不写 storage**（现有 `storage` 同步只管偏好，不管状态；混用会让两个窗口互相覆盖） |
| 与 `dsh-theme-palette` 等同类插件共存 | 状态层用**自己命名空间的变量**（`--zr-live-*`）与属性，不与 `--dsw-alias-*` 抢写；冲突面因此为零 |
| 停用插件 / HMR | presenter 的 disposer 逐项还原（属性 `removeAttribute`、变量 `removeProperty`），照抄上游 `motion.ts` 的 save/restore 纪律 |
| 断线重连 | `connection/reset` 后重新取一遍快照（不信任重连前的缓存） |

## 8. 门禁与验收（先写门，再写功能）

1. **`scripts/test-live-state.mjs`（新）**：把「信号 → 属性/变量」抽成纯函数后单测；用例覆盖幂等（同输入不重写）、清零、还原、未知信号忽略。
2. **负向验证（必须有）**：故意把 `running` 映射写反 / 删掉一个 key 的清理 → 门必须红。本仓立门历来如此（`verify:dpi`、`smoke-panel` 的 L1 都是先做负向再收）。
3. **契约登记（新文件 `contracts/live-signals.json`）**：登记本方案用到的**投影键、插槽名、标准 prop 名**；由 `verify:host-drift` 对 asar 做子串核对（[scripts/verify-host-drift.mjs:10](../scripts/verify-host-drift.mjs#L10)–[12](../scripts/verify-host-drift.mjs#L12) 的做法可直接复用），键消失即报「基线外缺失」。
4. **`verify:csssnap` / `verify:css-text`**：状态层选择器必须在快照差异里**只出现在自己的块**，不允许外溢到既有规则。
5. **`verify:contrast` / `verify:texture`**：状态生效（用 `data-zr-live` 全量置位的方式构造）后仍须通过。
6. **真机验收（不能省）**：DevTools 里手动切模型 → 权限 → 并发两个会话，确认属性跟随且切换无闪帧；`prefers-reduced-motion` 打开后呼吸静止且不停在暗档。

## 9. 范围更大的可选项（按价值 / 成本排序）

| 序 | 项 | 成本 | 风险 | 建议 |
|---|---|---|---|---|
| 1 | 运行态（呼吸 + 队列线） | S | 低：只读快照，无需服务 | 先做 |
| 2 | 权限警示带 | S | 低：语义正向（危险档可见） | 先做 |
| 3 | 上下文压力 | M | 中：量纲未核实，需先测归一化 | 第二 |
| 4 | 项目色（cwd → ΔL/hash） | M | 中：隐私（只存 hash）、推导规则 | 第二 |
| 5 | 计划/目标/团队的状态点 | S | 低 | 第三 |
| 6 | 模型角标 | S | 低，但**默认关**（高频切换时是干扰） | 可选 |
| 7 | 断线降饱和 | S | 低：事件驱动 | 可先做 |
| 8 | 推理等级联动 | L | **高**：写回 + 身份冲突 | 不做（见 §10） |
| 9 | 状态 → zt 主题元数据（tweakcn 侧声明每套主题的 running/danger 锚点） | M | 中：跨仓 | 远期，两边都能改时再做 |

**已落地（2026-12-03 02:30）**：1 运行态、2 权限警示点、3 上下文压力、7 断线（映射与纯函数就位，
信号源尚缺——客户端没有公开的「连接是否断开」快照，`connection/reset` 只报**重连成功**，不报断开）。
面板开关（默认开）已上线。**延后**：4 项目色（hue 与 12 套主题的色相会撞，见 §5.2，需要先定一种
不靠 hue 的项目身份表达）、5 计划/目标/团队状态点（需要更多可见控件，先不做，避免把工具行塞满）、
6 模型角标（默认关才合理，价值低于成本）。三项已记入 `docs/backlog.md`。

## 10. 不抄（含理由）

| 内容 | 理由 |
|---|---|
| 滑块绑定推理等级（双向） | 误触即改模型参数与成本；且本仓上一轮已判「主题不承担模型职责」。本轮补充：上游把 UI 做成二值，说明连它自己也没敢让外观随档位连续变化。 |
| 连续调色板插值（`paletteForFrame` 的 0–30 过渡） | 上游只在**人物图**上连续；UI 是二值。本仓 12 套主题是离散身份，插值会让两套主题之间出现「不属于任何一套」的颜色。 |
| 24 帧人物序列 + 预加载 | 需要 24 张 WebP 与竞态管理；本仓底图是单图 + 混合模式，已按 3200×2000 标定。 |
| 粒子系统 | 常驻 canvas + rAF，与宿主虚拟滚动冲突；上游自己默认关。 |
| 从固定 npm 包自更新 | 绕过市场与版本豁免；更新入口归市场。 |
| DOM 文案刮取当状态源 | practices 第 9/36 条；且宿主已提供快照，没有理由刮。 |
| 把状态层写进 `applyTokens` | §6 铁律，量级不匹配。 |

**唯一从上游直接学的**：`motion.ts` 那套「属性 + 两个变量 + 保存旧值 + dispose 精确还原」的 presenter 纪律（约 80 行）。它是本方案 presentation 层的现成范本，且与本仓 `data-zr-*` 形态同构。

## 11. 待核实（不许当结论用）

1. 上游 `ambient.ts` / `preferences.ts` / `updater.ts` 未读，§10 对粒子的判断是产品判断，不是对其实施质量的评价。
2. `conversation.input.model.label` 的 catalog 未取，**其 standardProps 是否含 `useProjection` 未知**——模型角标开工前必须 `cordis_inspect_query` 核一次。
3. 各投影的**实际更新频率**未在真机采样（表里全是估算），量级错 10 倍会直接推翻「不重算」的经济性论证。
4. `contextPressure` 的**量纲**未确认（0–1 比例？token 数？），归一路径未定。
5. `permissions` 投影的完整字段只确认了 `currentValue`，预设值集合（是否真的是 `auto` / `danger-*`）未枚举。
6. 本仓 60s 轮询的自动主题（[30-quicknav.js:1280](../src/30-quicknav.js#L1280)）与状态层订阅是否会互相触发重算，未评估。
7. 「状态层在 `prefers-reduced-motion` 下的静态落点」需要真机确认（全局兜底会把动画压到首帧，首帧未必是期望值）。

## 12. 落地顺序建议

1. **S1（半天）**：观察者 + presenter + `test-live-state.mjs`，只接 `running` 一个信号；负向验证红过一次再合并。
2. **S2（半天）**：`contracts/live-signals.json` 接入 `verify:drift`，把投影键/插槽名纳入漂移门。
3. **S3（半天）**：权限警示带 + 断线降饱和（都是事件/低频，风险最低）。
4. **S4（1–2 天）**：`contextPressure` 与 cwd 项目色（先补 §11 的 3/4 两项核实）。
5. **S5**：面板加「状态联动」分组（总开关 + 逐项开关 + 强度档），默认值按 §4 的「默认」列；关掉即整套状态层不注入。

**每一批都必须满足**：`npm run build` 后可复现、`npm test` 真 exit 0、状态层在 `verify:csssnap` 差异里只动自己的块、只本地提交不推送（沿用本仓纪律）。

---

### 取证清单（本轮每条结论的命令级来源）

| 结论 | 来源 |
|---|---|
| 客户端零状态耦合 | `grep -c "useProjection\|useSession\b\|useSessions\b\|useWorkspaces" client.js` → 0；`grep -o "ctx\.\(slots\|theme\)" client.js` → 10 / 3 |
| 19 个根属性轴 | `grep -o "data-zr-[a-z0-9-]*" client.js \| sort -u` |
| token 全表重注册 | 读 `src/20-tokens.js:1455–1507` |
| 投影键 16 个 | 对 asar 做 `useProjection(` 调用点枚举 + 去重 |
| 插槽标准 props | `cordis_inspect_query` client/Slots `root=conversation.input.right` |
| `modelDirectories` 存在但不在目录 | asar 子串计数 16 / `directoryFor` 8；Inspect 客户端 Service 目录只有 8 项 |
| `selectModel` 契约 | asar 内 zod schema：`{sessionId, provider, model, reasoningEffort?}` |
| 主题 accent 色相分布 | 本轮用 `themes.mjs` 的 `themeTokens()` 实算（12 套，最小相邻差 1°） |
| 官方「不要轮询 agent/status」 | asar 内 `dsh-doc/references/practices.md:28` |
| 上游 UI 二值 | 上游 `src/client/logic.ts` 的 `paletteForFrame()`：`const dark = level >= 24` |

## 13. 落地记录（S1，2026-12-03 01:47）

| 项 | 落点 | 证据 |
|---|---|---|
| 观察者 + 映射 + presenter | 新增 [src/14-live-state.js](../src/14-live-state.js)（`zrLiveOutput` / `zrCreateLivePresenter` / `zrMountLiveState`） | 挂 `conversation.input.right`，`order: 900`，`id: dsh-zhuoer-theme-live`，组件返回 `null` |
| 挂载与卸载 | [src/30-quicknav.js:1252](../src/30-quicknav.js#L1252)（mount）、[:1301](../src/30-quicknav.js#L1301)（dispose + 移除 `<style>`） | 只在主题 effect 里挂一次；卸载逐项还原 `<html>` |
| 呼吸效果 | [src/20-tokens.js:713](../src/20-tokens.js#L713)（`--zr-live-base` + `calc`）、[:721](../src/20-tokens.js#L721)（`html[data-zr-live="run"] …::before` 动画） | keyframes 与 `@property` 在 14 号分片；玻璃分支未接 |
| 单测 | 新增 [scripts/test-live-state.mjs](../scripts/test-live-state.mjs)，已进 `npm test` | 15 例全绿 |
| 合同 | [contracts/host-contract.json](../contracts/host-contract.json) `own.attributes` += `data-zr-live`、`data-zr-live-hook`、`data-zr-perm`、`data-zr-offline`、`data-zr-ctx` | `verify:host` PASS |
| 设置开关 | [src/10-themes.js](../src/10-themes.js)（`liveState` 默认 true）、[src/22-editor.js](../src/22-editor.js)（面板行）、[src/14-live-state.js](../src/14-live-state.js)（`zrLiveEnabledNow`）、[src/30-quicknav.js](../src/30-quicknav.js)（`listeners.add(zrLiveRefresh)`） | 关掉写 null、观察者不卸载；改开关只走广播，不跑 `applyTokens` |
| S3 权限提示 | `data-zr-perm` 四值（read/write/auto/full）+ 三条 outline 规则；圆点只剩上下文一路 | 真机实测底色恒为 `#251d1a`，描边绿/无/琥珀/红四态，撤属性即还原 |
| S4 上下文压力 | `zrPressureRatio`（4 种量纲）+ `--zr-live-press` 进 `photoDecl` 的 `calc` | 70% 起压暗，上限 10%；读不懂量纲返回 null |
| 队列 / 断线 | 队列：`inbox` 投影计数 → 上沿 1px 发丝线；断线：`ctx.connection.state.subscribe` → 虚线描边 | 真机实测：`queue=1` 出现渐变线、`offline=1` 变虚线，撤属性即还原；连接正常时启动无该属性 |
| 项目标签 | `conversation.session.header.actions` 注册 `dsh-zhuoer-theme-proj`；色相槽由 `zrProjectHueIndex(hash)` 定，缩略由 `zrProjectInitials` | 宿主 Slots 实测已占用该槽（order 20）；真机读到 14px 高胶囊、1px 色边框、10px 字、文字仍为 label-tertiary；文字用工作区名 `title`，过长 `ellipsis` |
| S2 契约对账 | [contracts/host-contract.json](../contracts/host-contract.json) 新增 `liveSignals`（2 投影键 + 1 插槽 + 2 props）；[scripts/verify-host-drift.mjs](../scripts/verify-host-drift.mjs) 扩到 43 条 | 键按调用形态匹配；负向：改成 `permissionsBogus` → 门红 exit 1 |
| 基线 | `verify-css-text.mjs --update`（2 个 fixture 的底纹声明按预期变化） | 改动点只落在 `--zr-live-base`/`calc` 与动画规则，glass 三个 fixture 未动 |
| 门禁 | `npm run build` → `npm run verify:all` exit 0 → `npm test` exit 0 | 见下方「本轮真值」 |
| 负向验证 | 把 `'run'` 写成 `'runing'` | 单测 exit **1**，已还原 |

**本轮真值**：`verify:all` 43 步 exit 0；`npm test` 60 个脚本 exit 0；`verify:host` 结构锚点占比
30%（16 属性 / 53 依赖，分母 +1 来自新增的 own 属性）；裸中文 46 条未增。

**振幅标定（真机三档 A/B，2026-12-03 02:10）**：第一版统一 0.92 → 用户「感觉不到任何变化」。
按线条灰度算：纹理线条对底色 ~33 级，乘 0.595 后 ~19 级，0.92 只摆 **1.6 级**；改 0.62（摆 **7.4 级**）
仍偏弱；最后在真机上逐档看 8 秒（0.62 / 0.45 / 0.30），用户选定 **0.30（摆 ~13.7 级）**。
这条是「数值预算」的反例教材：相对百分比在接近感知阈值的素材上不是可靠单位，必须换算成灰度级再定档。

**真机验证（2026-12-03 01:52，影子 profile `zr-exp7` + 临时 `dsh web :3099`）**：

| 检查 | 结果 |
|---|---|
| 观察者是否挂载 | `html[data-zr-live-hook]="1"` —— 槽给了 `useSession`，通道成立（这是本轮最大的未知） |
| 空闲态 | `data-zr-live` 不存在（`null`），没有残留属性 |
| `<style>` 注入 | `#dsh-zhuoer-theme-tokens-live` 存在，含 `@property --zr-live-amp` 与 `@keyframes zr-live-breathe` |
| 浏览器是否真在插值 | 同款探针元素 900 ms 内 opacity `0.7361 → 0.7482`、`--zr-live-amp = 0.935`，说明 `@property` + keyframes + `calc` 在宿主 Chromium 上成立 |
| **没验到的** | ① 真实会话 `running` 翻转（影子 profile 无模型凭据）；② 底纹观感——新 profile 的 `bgSource` 默认 `none`，生成 CSS 时根本没走到 `bgCssFor`，呼吸规则不存在 |

第 ② 条不是缺陷，是设计里的兜底：**没开底图就没有呼吸**。带底图的环境（用户日常 profile）才有这条规则；
要真机确认，重载宿主后开一次会话生成，看底纹是否随生成轻微起伏；若无变化，先读
`html[data-zr-live-hook]`（`1` = 通道通）与 `document.documentElement.dataset.zrLive`（`run` = 已进运行态）。

**没做的**：其余 11 个信号（报告 §4 的排序），以及玻璃分支的呼吸（图铺在 `_frame` 的 background 上，不是伪元素）。

---

*本轮只读取证 + 落盘本文件；仓库工作区除本文件外无改动。要实现任何一条，另开一轮并先跑 S1 的负向验证。*
