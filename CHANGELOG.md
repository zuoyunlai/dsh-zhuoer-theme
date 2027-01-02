# CHANGELOG

按时间倒序。每条都写「为什么改」，而不只是改了什么。

**约定**：`docs/` 下的借鉴报告（`report-*-borrowing-*.md`）与反哺报告（`feedback-*.md`）只在本机留存、不入库；文中出现这两类路径时指本地文件，仓库里没有。

## 0.7.42（2027-01-02）· 数据目录按 `dsh.dataDirs` 协议声明（issue #11）

**背景**：社区的 `dsh-config-manager` 等备份 / 迁移工具提出（issue #11）：插件若在 `package.json` 里声明自己的持久化数据目录，工具就能自动发现这些数据，不必各自硬编码路径。核对后确认可行且无副作用——声明是**纯静态元数据**，宿主（DSH 本体）目前并未实现该协议（`app.asar` 全文检索 `dataDirs` 命中 0），宿主自己的 `dsh-package-manifest` 明确写着「兼容性仅作声明」、加载器不校验 `package.json` 里 `dsh` 对象的未知键（本仓已在用 `capabilities` / `disclosure` 等键）。所以这份声明只对第三方工具生效，**不改变宿主行为，也不授予任何额外权限**。

**改动**
- **声明**：`package.json` 新增 `dsh.dataDirsVersion: 2` 与 `dsh.dataDirs`（`root: "dshHome"`，`path: "dsh-zhuoer-theme"`）。配置白名单 `pref.json` / `last-theme.json` / `boot-colors.json` / `user-images.json`；子区 `textures/`（AI 生成底纹）与 `user-images/`（用户上传底图）单列为 `role: "assets"`；排除 `*.tmp`（原子写临时文件）、`*.log` 与 `*.log.*`（诊断 / 留痕日志及其轮转档）。运行时状态文件 `plugin-status.json` / `tool-status.json` 不进白名单。
- **真源**：`index.js` 新增导出的 `DATA_DIRS_CONTRACT`（目录名、子目录、用户数据文件、运行时状态文件、临时文件后缀、日志文件），实际落盘目录名 `STATUS_DIR` 改为由它派生——声明与代码从此只有一处真源。
- **门禁**：新增 `scripts/verify-data-dirs.mjs`（`npm run verify:data-dirs`，已接入 `verify:all`）：声明 ↔ `index.js` 真实落盘布局**双向**对账（新增用户数据文件却没进白名单 → 红；目录名漂移 → 红），并按协议核对保留路径（§5.13 的 `profiles` 等）、`id` 全树唯一、`label` 必须含 `en`。
- **文档**：README 中英「隐私」节、SECURITY.md「本机落盘」节、`docs/engineering(.en).md` 门禁表同步。

**已知边界（这条例外要说清楚）**：协议 §5.13 把 `$DSH_HOME/profiles` 列为宿主控制面保留路径，插件**不能**声明 `profiles/<profile>/dsh-zhuoer-theme/`（用第三方校验器实测判 `reserved-dsh-path`），因此这份声明只覆盖**全局安装**那一路径；profile 安装时数据仍在宿主控制面路径下，不在声明覆盖范围内。协议若将来支持 profile 级声明，再补一条即可（届时 `verify:data-dirs` 会指出该补什么）。

**验证**：`node scripts/verify-data-dirs.mjs` exit 0；第三方校验器（`dsh-data-dirs` v1.2.0）`validate package.json --json` 与 `--strict` 均 `ok: true`、0 error / 0 warning；负向自证四种漂移（白名单少一项 / 目录名漂移 / 声明保留路径 / 代码新增未登记的 json 写入）全部让门禁 exit 1；`npm run verify:all` exit 0；`npm test` exit 0。

## 0.7.41（2026-12-30）· 编辑器移除 AI 生成，设置面板增加用法提示

**背景**：新建 / 编辑主题抽屉里的「AI 与取色 → AI 生成」默认折叠，能力又与对话框生成重复（同一套 `theme-gen.js` 提示词与解析），却额外维护 `/api/gen-theme` + `/api/nonce` 两条会消耗模型额度的端点、限流与客户端状态。本轮按约定只保留对话框生成（`zhuoer_theme_generate` 工具 + 预览卡），编辑器只留本地图片取色；并在设置页顶部加常驻「用法提示」，让用户知道可以直接在 DSH 对话框里生成主题，以及 Ctrl/⌘+Shift+K 主题速选可在宿主里重绑。

**改动**
- **编辑器**：`src/22-editor.js` 删除 AI 生成的状态 / 处理 / JSX（prompt、生成、预览、填入 / 丢弃），第 5 段改名「图片取色」（新增 `panel.ed.pickSection/pickNote/pickShow/pickHide`；删除 `panel.ai.*`、`panel.ed.ai*`、`panel.ed.generate/generating/drop/toolsShow/toolsHide` 共 14 个 i18n 键）；`.zp-ed-ai` → `.zp-ed-pick`、`toolsOpen` → `pickOpen`。图片取色保留（本地 6 主色，不调模型）。
- **死代码**：删除仅服务编辑器 AI 的 `ZR_DWELL_MS` / `zrDwellDelay` / `zrIsStaleNonce`（`src/00-core.js`）与 `cleanAiLabel` / `extractAiTheme`（`src/12-theme-derive.js`）；删除测试 `test-dwell` / `test-nonce` / `test-gen-parity` / `test-gen-ratelimit`，`test-pure-functions` 去掉 `zrGenThemeRateLimit` 用例；`test-pack-closure` 的 index.js 直连清单去掉 `theme-gen.js`（改由 `theme-tool.js` 传递引入）。
- **服务端**：`index.js` 删除 `/dsh-zhuoer-theme/api/gen-theme`、`/api/nonce` 路由与 `sessionNonce`/`makeNonce`/`zrGenThemeRateLimit`、`theme-gen.js` import；`package.json` 的 `dsh.disclosure.endpoints` 去掉两条、description 去掉「AI 生成」；`scripts/test-routes.mjs` API 清单 9 → 7。`theme-gen.js` / `theme-tool.js` / `25-chat-card.js` 保留，对话框生成链路不变。
- **设置面板提示**：`src/22-editor.js` 头部插入 `.zp-tips` 常驻提示（标题 + 对话框生成 + 按图生成 + 主题速选快捷键），`src/21-panel.js` 加配套样式；8 语 i18n 新增 `panel.usage.title/chat/image/shortcut`，`sync-i18n` 回填（键 576 → 570：删 14、加 8）。快捷键提示按宿主 0.4.0-rc.2 的真实入口写：按 Ctrl+/（⌘+/）打开快捷键速查，或在 设置 → 通用设置 → 交互与快捷键 点「编辑快捷键」（没有「键盘快捷键」这个设置项）。
- **文档 / 基线**：README 中英、SECURITY.md、docs/engineering(.en).md 同步；`contracts/text-snapshot/{zh,en}.json` 重采（361 条）；`docs/engineering(.en).md` 的文案计数按真值 361 更新；`docs/ai-theme-plan.md` 等历史设计文档保留原样。
- **视觉基线（§2b）**：面板 / 抽屉 / 弹层外观改了，按 §2b 在一次性 profile（`zr-cap`，`--from-default-profile web` + 本仓 `file:` 依赖）重采 9 张：`contracts/visual-baseline/` 全量更新（`settings-light/dark` 559×693、`settings-narrow` 323×666、`editor-light/dark` 392×771、`dialog-light/dark` 359×270、`card-light/dark` 134×99）；`contracts/css-snapshot/` 两态注入 CSS 重采（**65,759 / 65,787 B**，深 / 浅）；`docs/images/panel-{light,dark}.png` 同步（60,836 / 60,828 B）。`card-light.png` 与 `dialog-light.png` 与旧基线**逐字节相同**，说明其余差异都来自本轮改动而不是采集漂移。

**验证**：`node build.mjs` exit 0（client.js 1028127 字节）；`npm run verify:all` exit 0；`npm test` exit 0（523 `OK` / 54 `PASS` / 0 `FAIL` / 2 条既有 WARN：纹理已知负债、宿主 asar 版本提醒；末尾 `node --test` 21 pass）；`verify:claims` 真值 strings=361 / bareChinese=44；`verify:visual` 9 张差异 **0.000%**、`verify:csssnap` 两态逐字节一致、`shot-docs --check` OK。

**采集口径（写在这里，下一个人照着做）**：宿主外观在本机的一次性 web 实例里**切不到显式浅色 / 深色**（`设置 → 通用设置` 的三张外观卡点了没反应，`data-ds-theme-source` 恒为 `system`），因此深色截图改用 CDP `Emulation.setEmulatedMedia` 的 `prefers-color-scheme: dark` 模拟，浅色用 `light`。**副作用**：插件的明暗三态取的是**宿主偏好**（`跟随系统`），所以深色截图里**主题卡预览仍渲染浅色色板**（面板外框是深的），与旧基线（显式深色 → 预览也是深色）在这点上不同——这是采集环境决定的，不是本轮改动。若要回到旧口径，需要一台能切显式深色的宿主。

**未做**：没有做多显示器 / 高缩放回归；没有在真实会话里跑对话生成与按图生成的端到端回归（0.7.40 已验过同一链路，本轮只改了入口位置）。

## 0.7.40（2026-12-30）· 注意力中心：仲裁、待答提示与无底图光环

**背景**：状态联动已有六路提示各自生效（呼吸、队列线、权限描边、压力压暗/红点、断线、事实标签），但同一时刻可能多处同时在动，视线没有主次；上下文压力在 70% / 85% 阈值附近来回波动时提示还会抖。本轮把「注意力中心」第一批落地：统一仲裁、迟滞与聚焦收束；并补上此前标注为「待核实」的「等你回应」信号——宿主 0.4.0-rc.1 的 `userQuestions` 投影（`active` / `settled`）可由标准 `useProjection` 读取，不再靠猜。不改观感基调、不新增开关或文案键。

**改动**
- **仲裁**：`src/14-live-state.js` 新增纯函数 `zrAttention(attrs, state)` 与根属性 `data-zr-attn`，优先级 断线（`offline`）> 等你回应（`ask`）> 危险权限（`perm-danger`，仅 `auto` / `full`）> 压力高（`ctx-hi`）> 压力轻（`ctx-warn`）> 队列（`queue`）> 运行（`run`），静默不写；逐项开关关掉的那一路不参与仲裁，项目 / 计划 / 目标 / 团队事实标签不进梯子。
- **让位**：队列脉冲只在 `data-zr-attn="queue"` 时播放，更高级信号在场时退回静态短线（`src/14-live-state.js`）；非玻璃底纹在 `data-zr-live="run"` 且 `data-zr-attn` 非 `run` 时 `animation:none`（`src/20-tokens.js`）。
- **收束**：`[data-composer-seat]:focus-within` 时队列脉冲停止、静态 64px 短线保留；`prefers-reduced-motion` 的静态兜底随仲裁后的选择器同步更新。
- **迟滞**：新增纯函数 `zrCtxLevel(p, prevCtx)`（70% 进 warn / 65% 退；85% 进 hi / 80% 退），presenter 把上一份 attrs 传给 `zrLiveOutput`，压暗值随有效档位而不是原始阈值；直接调用（无 prev）仍按原阈值。
- **等你回应**：`LiveObserver` 读 `useProjection('userQuestions')`，用纯函数 `zrPendingQuestionCount(v)` 取 `active` 长度（读不懂 = 0，不猜）；非空时 `data-zr-attn="ask"`，输入框卡片内短线以同一节奏呼吸（与队列线共用同一条背景图短线），直到回答 / 跳过 / 超时使 `active` 清空；聚焦输入框不收起（打字 ≠ 回答问题）；断线在它之上。按宿主类型，`active` 正是「仍可回答的计时提问」（running 或 agent 已继续但仍可补答的），不是已结算的 `settled`。
- **无底图 L1 载体**：纯配色 / 无底图时底纹呼吸不存在，`applyTokens` 在根上写 `data-zr-bg`（`on` / `off`）；当 `data-zr-bg="off"` 且 `data-zr-attn="run"` 时，composer 卡片的 `::before` 画一圈品牌色外阴影环 + 光晕，并沿用 `zr-live-breathe` 的 4.2s 呼吸（`opacity` 0.45↔1），有更高注意力时让位。通道取证（真实宿主页）：`outline` 归权限 / 断线、`box-shadow` 归宿主 `var(--dsw-elevation-soft)`，composer 卡片 `::before` 空闲（computed `content:none`，宿主只用 `::after` 画 workspace 虚线）；光环无底色不盖字、`pointer-events:none`、`absolute+inset:0` 不参与布局；reduced-motion 静态 0.6。
- **契约 / 基线**：`contracts/host-contract.json` 的 `own.attributes` 加入 `data-zr-attn` 与 `data-zr-bg`，`liveSignals.projections` 加入 `userQuestions`；`contracts/css-text-baseline.json` 重采（`base` / `full-photo` 两个 fixture 增加底纹让位规则）；`client.js` 重建。
- **测试**：`scripts/test-live-state.mjs` 增加仲裁 13 例 + 迟滞 12 例（含 presenter 连续 set 时迟滞生效）+ 待答 13 例 + 无底图光环 3 条 CSS 自守，以及队列仲裁 / focus-within 收束 / 待答线 / 底纹让位自守。

**验证**：`node scripts/test-live-state.mjs` exit 0（仲裁 13 / 迟滞 12 / 待答 13 / 无底图光环 3 例全绿）；`node build.mjs` exit 0；`verify:host-drift` 契约片段 47（`userQuestions` 投影命中，无新增缺失）；全量 `npm test` exit 0（527 `OK` / 54 `PASS` / 0 `FAIL` / 2 条既有 WARN：纹理已知负债、宿主 asar 版本提醒；末尾 `node --test` 21 pass）。真实宿主页（agent browser 新开 `http://127.0.0.1:10711`）实测：`data-zr-live-hook="1"`、`#dsh-zhuoer-theme-tokens-live` 含 `data-zr-attn="ask"` 规则；刷新后该页显示 `data-zr-bg="on"`、`data-zr-live="run"`、`data-zr-attn="perm-danger"`（仲裁在真实会话生效）；临时置 `data-zr-bg="off"` + `data-zr-attn="run"` 读 composer 卡片 `::before`：`content:""`、`position:absolute`、`border-radius:4px`、`pointer-events:none`、`animation: zr-live-breathe 4.2s`、`opacity:0.45`、品牌色环 + 18px 光晕；切回 `perm-danger` 后 `content:none`（让位）；截图目检光环可见且不压字。该页此前还实测：队列失焦 → `zr-queue-pulse`，队列 + `:focus-within` → `none` / 静态 `64px 2px`，待答（ask）聚焦 / 失焦都 → `zr-queue-pulse`，队列 + `data-zr-attn="ctx-warn"` → `none` / 静态 `64px 2px`（属性已还原）。宿主 profile 的安装副本是指向本仓库的符号链接，`client.js` 与仓库哈希一致；改动生效只需刷新窗口。

**边界**：本轮只收拢既有视觉并复用输入框短线通道，不新增独立视觉元素；未在真实会话里做 running → 队列 → 压力 → 断线 → 待答的连续真机切换；`awaiting-approval` 只出现在 Cordis 插件运行状态里，不是会话级「待批准」投影，故未接入；待答没有独立开关（聚焦/断线/开关规则见上），留待总开关批次。

## 0.7.39（2026-12-29）· DSH 0.4.0-rc.1 兼容性快照刷新与真机回归

**背景**：本机桌面端已升级到 DSH `0.4.0-rc.1`（`app.asar` 248,395,180 B）。`0.7.38` 的 `engines.dsh` 与 peer 走廊均已含 `0.4.0-*`，本机实测加载生效；官方升级指南（v0.4.0-alpha.1/2/3）没有命中主题插件的 token、CSS、slot 或接口。本批只刷新仍停在 `0.3.0-rc.5` 以前的宿主兼容快照，不改主题渲染逻辑；版本号只在发版时统一升。

**改动**
- **宿主字号表**：`npm run gen:hosttext` 重抽，含 `_auxiliary` / `_details` / `_actionDiagnostic` 等 0.4.0-rc.1 新界面规则；[src/15-host-text.js](src/15-host-text.js) 与 [client.js](client.js) 的宿主指纹从 `245020499` 更新为 `248395180`，随后 `node build.mjs` 重建。
- **宿主契约门禁**：`contracts/host-contract.json` 的 `verifiedAgainst` 更新为 `248395180 / 2026-12-28`；`contracts/host-drift-baseline.json` 宿主指纹同步，46 个契约片段命中 42、缺失 4 条均为既有基线（无新增缺失）。
- **门禁误报修复**：[scripts/verify-host-contract.mjs](scripts/verify-host-contract.mjs) 在扫描 `client.js` 前剔除生成的 `HOST_TEXT_RULES` 块——新字号表里有一条宿主自己的 `[class*="_auxiliary"][data-plugin-models]` 规则，原逻辑把其中的 `[data-plugin-models]` 误报成插件新增的宿主属性依赖。
- **快捷键占用快照**：在 DSH `0.4.0-rc.1` 真机 web 运行时读 `ctx.shortcuts.catalog` 重采（ego Chrome CDP），快照 21 → 23 条：新增 `dsh-context.open`（`Ctrl+Alt+X`）与 `design-studio.palette`（`Ctrl+Shift+J`），无删除、旧键位不变；`zhuoer-theme.quickPick` 无冲突，宿主 `session.search`（`Ctrl+Alt+K`）实测未被抢占。
- **语义锚点清单**：在 0.4.0-rc.1 的同一桌面宿主页面上合并「新会话页 30 个 + 已有会话页 56 个」`[data-slot]` 去重得 61 条（旧 47），`hostVersion` → `0.4.0-rc.1`；插件实际引用的 4 个锚点（`conversation.input.dock` / `main` / `sidebar` / `sidebar.brand.mark`）全部命中。

**验证**
- 实时页面：`data-dsh-zhuoer`、`data-zr-base`、`data-zr-proc` 与四个 `dsh-zhuoer-theme-*` 样式表已挂载，主题 token 生效；已有会话页上 `data-chat-flow-key` 151 个、`data-disclosure-row` 129 个、`[data-conversation-scroll]` 1 个、`[data-composer-seat]` 1 个、`[data-conversation-tabs]` 1 个。
- 真机门：`verify-host-fixture` PASS（主题已注入，6 条关键锚点全中；空态页类名片段 19/38、属性 10/28 命中）；`verify-shortcut-claim` PASS；`verify-host-contract --strict`、`verify-host-drift`、`verify-shortcut-defaults`、`verify-anchors` 均 exit 0。
- 交互补测：失焦后按 `Ctrl+Shift+K` 主题速选以 `role=dialog` 打开（`data-zr-pick-open=1`），`Esc` 关闭归 0；设置 → Zhuoer 主题面板渲染 `.zp-root`（4 个分区「配色主题 / 风格预设 / 自定义配色 / 全局偏好」、25 张主题卡、90 个按钮、25 个输入控件，559×3873），关闭后卸载。`tool-status` 为 `tool-registered`（`zhuoer_theme_generate`）；0.4.0-rc.1 宿主 `llm` 服务仍提供 `stream(options: GenerateOptions)` 与 `text-delta` / `finish` chunk 形态。
- 隔离实例编辑器补测：用 `DSH_HOME=<临时目录>` 起一次性 `web` profile（`zr-verify`，安装本仓库 `file:` 依赖）并打开 0.4.0-rc.1；设置 → Zhuoer 主题 → 点「+ 新建主题」后编辑抽屉 `.zp-ed-panel` 渲染（392×771、24 个输入控件 / 26 个按钮 / 实时预览区）；改名为「冒烟测试主题」并点「保存」后抽屉关闭、列表出现对应自定义主题卡（`cmy78sqfa`）且 `pref.json` 落盘；另验证改名为「取消测试」后点「取消」→「放弃改动」不生成卡、不写 `pref.json`、主题回退 `zhuoer:light`；保存「删除测试主题」后两次确认删除（第二下按钮显示「再点一次删除」）卡片回到 13、主题回退 `zhuoer:light`；「导入 JSON」弹层可打开（`textarea.zp-json` 359×270，关闭 / 导入按钮）并关闭。再保存「导出导入测试」后点「导出 JSON」，弹层回显完整 JSON（373 字符，含 `label` / `base` / `light` / `dark`）；把该 JSON 改成 `id=cimporttest01`、`label=导入测试主题` 后经「导入 JSON」提交，弹层关闭、卡片 14→15、`导入测试主题` 出现且成为当前主题（`cimporttest01:light`），`pref.json` 同时包含导出源与导入主题。该实例已停止并清理，未触碰桌面 profile 偏好。
- 视觉 / 注入 CSS 基线重采：在同一隔离 0.4.0-rc.1 web profile 重采 9 张图（settings-light/dark 559×693、settings-narrow 323×666、editor-light/dark 392×771、dialog-light/dark 359×270、card-light/dark 134×99）；`contracts/visual-baseline/` 与 `docs/images/panel-{light,dark}.png`（559×676）更新，`scripts/shot-docs.mjs` 的 EXPECT 宽度 564→559、328→323；`contracts/css-snapshot/` 两态注入 CSS 重采（64386 / 64358 B，当前实现新增 `.zp-zt*` 等规则、去掉旧过程图标规则）。`verify:visual` 9 张全部 0.000%，`verify:csssnap` 逐字节一致。
- 桌面原生标题栏核验：用户提供 DSH Desktop 窗口截图（1198×331）采样，标题栏行 y=8..70 在 x=950..1190 恒为 `#EEEADF`，右上最小化 / 最大化 / 关闭按钮区与相邻顶栏同色、无硬边或断线；y=80 以下进入应用区 `#F5F1E6`（正常分区边界）。
- 编辑器子功能补测：隔离 profile 中「用我的照片」→ 深色（主图）上传 64×64 测试 PNG，出现缩略图且无报错、进入未保存状态；同一实例上传测试图取色得到调色板（`#8b788b` 等），点「填入当前主题」后底色十六进制从 `#f4f1ec` → `#eee7ee`。主 profile 中编辑器「AI 与取色 → 生成」输入「极简浅灰测试，无底纹」，约 6.0s 返回「素灰极简」预览（含锚点与「填入当前主题 / 丢弃」），未填入、未保存；关闭编辑器并放弃改动后活动主题仍为 `ztheme-vintage-paper:light`。隔离 profile 无登录时编辑器 AI 返回 `theme-parse-failed:empty`（环境无凭据，非插件回归）。
- AI 生成实跑：在 0.4.0-rc.1 真机调用 `zhuoer_theme_generate`（`style=极简中性配色`、`texture=no`），宿主模型返回「中性灰冒烟测试」主题 spec（含 light/dark 锚点与 `contrastGate.ok=true`），只生成预览卡、不自动应用，也不写入主题偏好。
- 全量：`npm test` exit 0（729 `OK` / 54 `PASS` / 0 `FAIL` / 1 条既有纹理对比度负债 WARN；末尾 `node --test` 21 pass）。

**边界**：AI 生成（工具与编辑器内）均只停在预览、未应用到主题偏好；编辑器内底图上传与图片取色在隔离 profile 验证；未做长时间 / 多显示器回归。

## 0.7.38（2026-12-26）· issue #9：发布包补回 themes.mjs，并给 verify-pack 加运行时闭包对账

**背景**（GitHub issue #9，报告者 Lartorias；同作者 PR #10）：0.7.36 / 0.7.37 的 npm 包与 GitHub 安装都缺 `themes.mjs`——`index.js` 第 12 行静态导入 `./themes.mjs`，但 `package.json` 的 `files` 白名单漏了它。宿主加载报 `ERR_MODULE_NOT_FOUND`，插件行 `enabled: true` 但 `fiberPhase: null`，主题不生效；用户从已修好版本走廊的 0.7.35 升到 0.7.36 后即踩中。报告者核对 npm registry 的 `dist.fileCount = 71` 与 GitHub 安装解出的文件数一致，说明 npm 包同样缺文件。

**改动**
- **白名单**：`package.json` `files` 加 `"themes.mjs"`（采纳 PR #10 的修复；本机实打 tarball 从 71 → 72 个文件，`dist.fileCount` 应为 72）。
- **快照**：`contracts/pack-files.json` 重采，补入 `themes.mjs`（71 → 72）。
- **门禁**：`scripts/verify-pack.mjs` 在比对快照**之前**新增两道对账（共用 `scripts/lib/pack-closure.mjs` 纯函数）：① 包内每个 `.js/.mjs/.cjs` 的相对导入（静态 import / 重导出 / 副作用导入 / 动态 `import()` / `require()`，注释里的不算）都必须在包清单里找得到目标；② `package.json` 的 `main` / `exports` / `dsh.bundle.patch` / `icon` 声明的文件都必须进包。闭包红了直接 exit 1，且**不允许 `--update`**——0.7.36 的快照正是从缺文件的清单 `--update` 出来的，旧门「实际清单 == 快照」因此一直是绿的，钉不住「装的文件够不够跑」。
- **测试**：`scripts/test-pack-closure.mjs`（14 例）挂进 `npm test`：合成夹具覆盖直接 / 传递缺文件、入口缺失、注释误报；并用真实仓库数据还原「71 文件、缺 themes.mjs」的旧清单，断言新对账**只**报 `index.js → ./themes.mjs`，当前 72 文件清单无问题；另在干净临时目录里实跑 `import()`，证实缺文件时确实报 `ERR_MODULE_NOT_FOUND`。

**实测（2026-12-26，本机 Node v26.13.1 / npm 11.20.0）**
- 修复前：`npm pack` 解出 `dsh-zhuoer-theme@0.7.37` → 71 个文件、无 `themes.mjs`；干净目录 `import('./index.js')` → `IMPORT_FAIL ERR_MODULE_NOT_FOUND Cannot find module ...\themes.mjs`（与 issue 描述一致）。
- 修复后：本机 `npm pack` → 72 个文件、含 `themes.mjs`；解包后干净目录 `import('./index.js')` → `IMPORT_OK`，导出 15 个符号（`apply` / `name` / 资源与数据目录 helper 等）。
- 门禁红绿对照：重采快照前 `verify-pack` 报 `FAIL 包清单与快照不一致（快照 71 / 实际 72）ADDED themes.mjs`（闭包已放行 72 文件）；重采后 `OK 发布包清单：72 个文件与快照一致，无源码/构建物混入`；`test-pack-closure` 14 / 14 通过。

**验证边界**：本机只验证了发布包解包后的 Node 入口 import 与全部仓库门禁；未在 DSH `0.4.0-alpha.1` 桌面端独立复跑插件激活与主题渲染（issue/PR 报告者已在 0.4.0-alpha.1 上用「补回 themes.mjs 的 0.7.36」实测 `endpoint-mounted` 且主题生效）。本批只改打包清单、门禁与文档，未动任何主题渲染 / token / CSS，视觉与注入 CSS 基线沿用上一版、无需重采。

**验收**：`npm test` exit 0 / 527 OK / 0 FAIL / 2 条 WARN，末尾 `node --test` 21 pass；轻门禁五连 exit 0；`verify:release` 工作区 == HEAD。

## 0.7.37（2026-12-26）· Ztheme 2026-12-26 更新适配：字体保真

**背景**：ztheme 2026-12-26 批次（44bf29f8 等）新增公共令牌 `border-width`（默认 1px；neo-brutalism / pixel-hellfire 3px；bubblegum / retro-arcade 2px）并写入 registry 的 `cssVars.theme`；站点组件统一改读主题令牌。对照我们 0.7.34 的导入转换器（与 tweakcn CLI 同源，CLI 自 12-17 未再动）复核保真边界。

**改动**
- **字体保真（ztheme-import.js `resolveFont`）**：此前非 14 个随包字体一律回落 Inter，导致 pixel-hellfire 的 Oxanium、bubblegum 的 Poppins、粗野宣言的栈全部丢失。现在：① 作者首选族名**始终保留**——随包的直接写；不认识的写成「作者族, 随包兜底族」（本机装了就用作者字体，没装才回落），兜底族按栈尾 generic 选（serif→Lora，monospace→Geist Mono，其余→Inter）；② CSS 通用族关键字（ui-sans-serif / system-ui 等）不占作者位，直接映射到随包族（neo-brutalism 的 `ui-sans-serif, sans-serif` → Inter）；③ 系统实族（Georgia、Courier New）保留在兜底族前。
- **测试**：`test-ztheme-import.mjs` 字体用例 5 → 9 条（随包透传 / 未知族接兜底 / serif+mono 兜底 / 通用关键字 / 系统实族 / 空栈），全过。

**实测（2026-12-26 真站 registry）**：pixel-hellfire → font `Oxanium, Inter` / radiusScale 0 / border-width 3px；neo-brutalism → `Inter` / 0 / 3px；retro-arcade → `Inter` / 0.25 / 2px；bubblegum → `Poppins, Inter` / 0.4 / 2px。标题、id、base 选择、锚点映射均不受新字段影响。

**保真边界（DSH 令牌面决定，非转换遗漏）**：
- `border-width`：DSH 宿主没有全局边框粗细令牌（只有固定 1px 与仅显式读者使用的 `--dsh-hairline-width`），插件注入面无法不靠广泛覆盖宿主组件边框来还原 3px/2px，暂不承接；需要时应在插件侧新增按主题生效的边框粗细机制（另一项功能）。
- `shadow-*`（偏移/模糊/透明度/13 档）：DSH 自有 elevation 刻度，custom spec 白名单只收 hex，承接不了。
- `font-mono` / `font-serif`：DSH 代码字体归宿主设置，spec 只有 body/chat 两个槽位，已映射 font-sans → body/chat。
- `letter-spacing` / `spacing` / `tracking-*`：DSH 无对应字号/字距/间距令牌面。
- `sidebar-*` 家族：DSH 侧栏底色由插件按底色与标题栏现算，无独立映射槽位。

**验收**：`node scripts/test-ztheme-import.mjs` exit 0（37 项全过，含真实 `sanitizeCustomSpec` 校验与 224 token 派生）；真站 4 例取样通过；`npm test` exit 0 / 510 OK / 0 FAIL / 2 WARN（1 条既定纹理负债 + 1 条采集时间提醒），`node --test` 21 pass。轻门禁五连 exit 0。本批只改转换模块 + 测试 + 文档，未动面板与注入 CSS，视觉 / CSS 基线沿用上一版。
## 0.7.36（2026-12-26）· 玻璃增强：磨砂门控 + 输入框 / 插件页 / 插件市场 / 论衡开工台

> 本组改动先在实验分支 `exp/glass-composer` 上验证、并入 main，再随 0.7.36 发布。以下依次为：输入框磨砂、插件页顶栏、dsh-market 头部、论衡开工台，以及本次一并发布的磨砂门控。

**背景**：反哺评审核实——输入框背后是 `_centerCol::after` 的 170px 色带（底端 0.95 主题底色），直接加 `backdrop-filter` 只能糊一层近实色；宿主 `data-composer-card` 在本机 app.asar 命中 20 处，可作稳定锚点（已登记进 `contracts/host-contract.json`）。

**改动**
- `src/20-tokens.js`：`frostOn` 时新增 `[data-composer-card]` 磨砂原型——`position:relative;isolation:isolate` + 半透明底色 `rgba(base,0.66)` + `::before` 垫层（`z-index:-1; pointer-events:none; border-radius:inherit; backdrop-filter:blur(3px) saturate(110%)`）；底图关闭时随 `hiddenInEmpty` 同关（只在 `frostOn` 时发）。
- 同一批：玻璃照片 session 态把 `_centerCol::after` 色带减弱（0→0.03→0.12→0.24），让输入框背后的壁纸重新可见。
- `scripts/verify-glass-layer.mjs`：A4 允许集加 `[data-composer-card]`；`scripts/test-glass-layer-gate.mjs` 照片玻璃规则数 3→4。
- `contracts/host-contract.json`：登记 `data-composer-card` 语义与失效后果。
- `contracts/css-text-baseline.json`：`glass-photo` 夹具重采（56814→57540 B），其余 5 个 fixture 不变。

**未验证 / 已知代价**：无真机视觉验证（未在宿主界面截图或 A/B）；`isolation:isolate` 把胶囊内就地菜单的 z-index 圈在胶囊里；垫层把胶囊提到普通流之上，可能压住同区通知；色带减弱后滚到底部的正文在输入框上方缝隙可能更明显。这些都是原型要付的账。

**验收**：`node build.mjs` 23 分片 1006.3 KB；`npm test` exit 0（706 OK / 0 FAIL / 1 WARN 已知纹理负债；node --test 21 pass）；`verify-important` 122≤124；`verify-glass-layer` photo 4 条 / texture 0；`test-glass-layer-gate` 全过；`verify-host-contract` / `verify-host-drift` / `verify-anchors` 全过。

### 追加 · 插件页 / 设置页顶栏去实色（2026-12-26）

**现象**（用户实拍）：玻璃模式下从左侧栏点「插件」，主栏顶部约 130px 是一条实色黑带。
**根因**（真机 DOM + 宿主 CSS 核到）：宿主 plugin-page 模块的 `.pageBar[data-natural]::before` 写 `background: var(--dsw-alias-bg-base)`（不透明）；主题玻璃只重发了 layer-1/2 / hover/active，没动 `bg-base`，也没碰这条 `::before`。
**改动**：`src/20-tokens.js` 新增 `pageBarGlass`（`frostOn` 时）：`html:not([data-zr-state="empty"][data-zr-bg-empty="0"]):not([data-zr-state="session"][data-zr-bg-session="0"]) [class*="_pageBar"][data-natural]::before` → `background: rgba(base, 1−imgOpacity)`（与主栏 overlay 同一档）+ `blur(3px) saturate(110%)`，并重申 `position:absolute;inset:0 0 auto;pointer-events:none` 让规则自足（满足 A2）；底图关闭时 `:not()` 不命中，宿主实色自动回来。`scripts/verify-glass-layer.mjs` 的 A4 放行该选择器；`scripts/test-glass-layer-gate.mjs` 照片规则数 4→5；`contracts/host-contract.json` 登记 `_pageBar` / `data-natural`；`contracts/css-text-baseline.json` 只重采 `glass-photo`（57540→57870 B）。
**验收**：`node build.mjs` 23 分片 1006.8 KB；`npm test` exit 0（706 OK / 0 FAIL / 1 WARN 已知纹理负债；node --test 21 pass）；`verify-important` 122≤124；`verify-glass-layer` photo 5 条 / texture 0；`verify-host-contract` / `verify-host-drift` 全过。

### 追加 2 · dsh-market 插件市场头部去实色（2026-12-26）

**现象**（用户实拍）：玻璃模式下插件页的「插件市场」标签，主栏上半部（市场标题条 + 标签/搜索/分类行）是一整块实色（#0a0a0a）。
**根因**（实机 DOM + 市场文档）：市场头部 `.stickyHead` / `_head` / `_cats` 的背景是 `var(--dshm-sticky-bg, var(--dsw-alias-bg-base,#fff))`；zhuoer 玻璃没有设置市场的两个变量 → 回退到不透明 `--dsw-alias-bg-base`。dsh-market 的 `THEMING.md`「The transparent-base contract」明确：壁纸主题应设 `--dshm-sticky-bg` / `--dshm-stuck-bg`，吸顶行 `[data-dshm-stuck="true"]` 可挂 backdrop-filter。
**改动**：`src/20-tokens.js` 新增 `marketGlass`（`frostOn` 且底图未关时）：`[data-dsh-market-root]{--dshm-sticky-bg:transparent;--dshm-stuck-bg:rgba(base, 1−imgOpacity)}`（非吸顶时头部透明，直接透出主栏 overlay + 壁纸）；`[data-dsh-market-root] [data-dshm-stuck="true"]{backdrop-filter:blur(3px) saturate(110%)}`（吸顶时轻磨砂）。只用市场文档承诺的稳定钩子，不碰哈希类名；底图关掉时 `:not()` 不命中，市场恢复实色。
**门禁例外**：`verify-glass-layer` A1/A2/A4 与 `verify-host-filter` 对各一条「市场吸顶行元素级 blur」放行（必须带 `[data-dsh-market-root]` 根前缀；不带根仍判红，`verify-host-filter` 增 2 条自证）；`contracts/host-contract.json` 登记 `data-dsh-market-root` / `data-dshm-stuck`（第三方 dsh-market 的钩子，非宿主 DOM）；`css-text-baseline` 只重采 `glass-photo`（57870→58322 B）。
**验收**：build 23 分片 1007.3 KB；`npm test` exit 0（708 OK / 0 FAIL / 1 WARN 已知纹理负债；node --test 21 pass）；`verify-important` 122≤124；`verify-glass-layer` photo 6 条 / texture 0；`verify-host-filter` 6 fixture 0 处本体 filter（含 2 条新自证）。

### 追加 3 · 论衡开工台（conversation.input.dock）底色透明度（2026-12-26）

**现象**（用户实拍+提问）：对话框上方的「论衡开工」工作台条子（`wbWrap` 卡片）在玻璃模式下是实色 `rgb(21,19,19)`。
**根因**（实机 DOM + 论衡 `lib/client.js` 源码）：论衡 `S.wbWrap` 用内联 `background: var(--dsw-alias-bg-layer-1, #ffffff)`；宿主对任何 `[style*="--dsw-alias-"]` 的元素都重刷一遍令牌（不透明 layer-1），zhuoer 玻璃只把 layer-1 的半透明值挂在 html/body → 卡片自身命中宿主规则 → 令牌回到不透明 `#151313`（实测：槽位容器上 token 已是 `rgba(21,19,19,0.935)`，但卡片自身 computed 是 `#151313`）。
**改动**：`src/20-tokens.js` 新增 `lunhengGlass`（`frostOn` 且底图未关）：以宿主 slot 契约 `[data-slot="conversation.input.dock"]` + 论衡插件标识 `[data-plugin="lunheng-article-pipeline"]` 定位卡片（`> div > div`，当前论衡 DOM：dock → wrap）；`position:relative;isolation:isolate` + 在子树重钉 `--dsw-alias-bg-layer-1: rgba(layer1Rgb, 0.45) !important`（同色系更透、比侧栏实）+ `::before` 垫层（`z-index:-1; pointer-events:none; border-radius:inherit; backdrop-filter:blur(3px) saturate(110%)`）；底图关闭时 `:not()` 不命中。`isolation` 的已知代价同输入框实验（就地浮层 z 序被圈在卡片内）。
**门禁/契约**：`verify-glass-layer` A4 放行该选择器（仍走 `::before`，A1/A2 常规通过）；`test-glass-layer-gate` 照片玻璃规则 6→7；`contracts/host-contract.json` 登记 `data-plugin`（slot 条目归属标记）；`css-text-baseline` 只重采 `glass-photo`（58322→59009 B）。
**验收**：build 23 分片 1007.9 KB；`npm test` exit 0（708 OK / 0 FAIL / 1 WARN 已知纹理负债；node --test 21 pass）；`verify-important` 123≤124；`verify-glass-layer` photo 7 条 / texture 0；同宿主 agent 浏览器新会话实测：卡片 computed `background-color: rgba(21,19,19,0.45)`、token `rgba(21,19,19,0.45)`、`::before` `content:""` + `backdrop-filter blur(3px) saturate(1.1)` + `z-index:-1`、卡片 `position:relative;isolation:isolate`（该页 glass 42 / vis .55）。

### 磨砂门控 · 面已不透明时不再挂 backdrop-filter

**背景**：借鉴 `dsh-any-background` 的玻璃机制时核实到——`sideGlass` / `rightGlass` 只判 `glass>0 && 照片`，不看可见度；`bgOpacity=0` 时 `paneAlpha` / `rightAlpha` 已回落到 1（左右栏全不透明），`backdrop-filter` 成为视觉空操作，却仍让合成器为整列做光栅化。对方上游 v0.5.6 的同款规则是 `opacity >= 1 ? 0 : blur`（`wallpaper.ts:3008-3015`，issue #36）。

**改动**：`src/20-tokens.js` 玻璃分支新增 `frostOn = bgIsImage && !isTexture && vis>0 && paneAlpha<0.999`，`sideGlass` / `rightGlass`（含右栏 `[data-sidebar-right-guide]`）统一用它门控；不改 alpha 公式与其余玻璃/非玻璃规则，现有 6 个注入 CSS 夹具文本不变。`scripts/test-glass-layer-gate.mjs` 增 `bgOpacity=0` 断言：0 条 `backdrop-filter` 规则；`photoCss` 对照组仍含 `backdrop-filter`。

**未做 / 边界**：本批不含 CSS 变量化拖动、内容面去自铺底图；输入框磨砂、插件页顶栏、dsh-market 头部、论衡开工台四块玻璃增强见上节（已并入 main，属实验性外观，真机反馈再调）。报告属 `docs/feedback-*.md`（本机留存）。

**验收**：`node build.mjs`（23 分片，1005.3 KB）→ 全量 `npm test` exit 0（706 OK / 0 FAIL / 1 WARN=已知纹理负债；末段 node --test 21 pass / 0 fail）；`verify:css-text` 6 fixture 逐字节一致（基线未重采）、`verify:glass-layer` photo 玻璃 3 条 / texture 0、`verify:important` 120≤124、`verify:host-filter` 0 处本体滤镜。

## 0.7.35（2026-12-26）· issue #8：放宽 DSH 版本走廊，放行 0.4.0-alpha.1

**背景**（GitHub issue #8，报告者 Lartorias）：DSH Desktop `0.4.0-alpha.1`（npm `@deepseek-ai/dsh` 的 `alpha` 标签，2026-12-23 发布）下安装 `0.7.32`，插件被宿主以 `incompatible-version` 拒绝加载：`enabled: true` 但 `fiberPhase: null`、`rows: []`，主题不生效；当时 npm 最新与仓库 main 都还是 `0.7.32`。宿主兼容评估器走 `semver.satisfies(runtimeVersion, range, { includePrerelease: true })`，而 `package.json` 的声明线与安装走廊上界停在 `<0.4.0-0`，任何 `0.4.0-*` 预发布都不满足。之后发布的 `0.7.33` / `0.7.34` 未触及版本范围，本版一并修掉。

**改动**
- **版本走廊**：`package.json` 的 `engines.dsh`、`dsh.compatibility.dsh` 与三个 `peerDependencies`（`@deepseek-ai/dsh`、`@deepseek-ai/dsh-client-ui-theme`、`@deepseek-ai/dsh-client-ui-settings`）的 0.2+ 分支统一从 `>=0.2.0-0 <0.4.0-0` 放宽为 `>=0.2.0-0 <0.5.0-0`（peer 保留 `>=0.1.2-rc.1 <0.2.0` 安装走廊）。上界继续带 `-0`，把 `0.5.0-*` 预发布挡在外面；0.2 / 0.3 系列兼容声明不变。报告者建议的补丁漏了 `@deepseek-ai/dsh` 这个 peer，照抄会过不了 `verify:version` 的「每条 peer 必须包含声明线」断言；本轮三条 peer 一次改全。
- **市场索引**：`market/index.json` 头部新增 `0.7.35` 条目，其 `engines.dsh` 写新走廊；`0.7.34` 及更早条目保持发版当时的原值不改。README 中英版本行、两条安装命令与索引条数（43 → 44）同步。
- **版本载体**：`package.json` 版本号 `0.7.34` → `0.7.35`（报告者举例的 `0.7.33` 已发布，不能再用）；`src/00-core.js` 的 `PVERSION` 同步并用 `node build.mjs` 重建 `client.js`（23 个分片，1005.2 KB）。未改任何主题渲染逻辑、token 或 CSS，视觉与注入 CSS 基线无需重采。

**证据与边界**：报告者把自己的 `0.7.32` 副本只改 `package.json`（其余 69 个文件 SHA-256 一致）后用本地路径装入 `0.4.0-alpha.1`，实测 `enabled: true`、`fiberPhase: "active"`、`plugin-status.json` 为 `endpoint-mounted`；客户端 `applyTokens` 成功执行并回写 `boot-colors.json`。他同时说明未逐项回归主题编辑器、AI 生成、底图、系统字体扫描，也未做视觉截图。本机当前宿主是 `0.3.0-rc.5`，本轮没有独立在 `0.4.0-alpha.1` 上复跑加载；因此只声明确认「报告者在 0.4.0-alpha.1 上验证了插件加载与主题注入」，不宣称 0.4.x 全功能已回归。宿主契约/字号/快捷键等快照仍对应 `0.3.0-rc.5`，本轮未刷新。

**验收**：`node build.mjs` 重建 `client.js`；`verify-version`（版本号一致：0.7.35）、`verify-market-index --strict`（1 个插件 / 44 个版本）、`verify-claims`、`verify-readme`、`verify-build` 全 exit 0；全量 `npm test` exit 0 / 504 OK / 0 FAIL / 1 WARN（仅既定纹理负债），末尾 `node --test` 21 pass / 0 fail。

## 0.7.34（2026-12-25）· 从 Ztheme 分享链接导入主题

**背景**：ztheme（tweakcn）站点已上线（此前「面板里从 Ztheme 导入」按 2026-12-01 的台账暂停，等的就是这个）。`/r/themes/<slug>` 公开 registry 与分享页都可用；tweakcn 仓里 `scripts/ztheme-to-dsh.mjs` 的转换链路已验证过。本批把这条链路搬进插件：面板常驻输入框贴链接 → 宿主代理抓取转换 → 走既有 sanitize 落库。

**改动**
- **转换模块 `ztheme-import.js`（新增，纯函数）**：tweakcn CLI 的无副作用形态——自包含的 oklch→hex 色彩数学（插件坚持零依赖，不复用 culori）、锚点映射（底/文字/边框/品牌/危险/彩底文字直映，次色/警告/成功按色相从 secondary/accent/chart 推断）、面层同向修补与深色阶梯（4/8/12/16%，与插件 `DEPTH_LADDER` 镜像，测试有对账门）、卡片族跟随作者 card、字体白名单回落 Inter、圆角认 rem 与 px（CLI 只认 rem，`0px` 会被当默认——直角主题就此失真，这里修正）。不搬 CLI 的 `--aa-shift` / `--tint-white`（两者本来就是 opt-in，面板默认不开）。
- **宿主端点 `GET /dsh-zhuoer-theme/api/ztheme-import?url=<分享链接>`**：`parseZthemeShareUrl` 只认 ztheme.com.cn 的 `/themes/<slug>` 与 `/r/themes/<slug>` 两种形态（不做任意 URL 代理）；抓 registry（2 MB 上限）+ 分享页 `<title>`（400 KB 上限，超时各 10s），转换后返回 spec。`isOwnClient` 来源校验 + 3 秒速率限制。只回「已发布」的公开主题，404 统一按「链接有误或未发布」处理（公开面不区分「不存在」与「无权看」，与站点口径一致）。
- **面板**：配色主题区「导入 JSON」旁常驻 `zp-zt` 输入框 + 「导入」按钮；说明行带示例链接（`pixel-hellfire`，新标签页打开）；错误红字不清输入。客户端先做 URL 形态轻校验，再走与 AI/JSON 导入同一条 `sanitizeCustomSpec` → 24 套上限 → `set` 落库链路；`id = ztheme-<slug>`，同一链接再导入覆盖更新；成功后清空输入并屏读播报主题名。**主题名一并带过来**：取分享页 `<title>` 第一段剥掉「| Ztheme」后缀（如「焰芯像素」），取不到回落 registry name / slug。
- **i18n**：`panel.zt.*` 12 条 × 8 语；文案快照重采（351 → 356 条）。
- **包契约**：`package.json` `files` 加 `ztheme-import.js`，`disclosure.endpoints` 加新端点，`test` 链挂 `test-ztheme-import.mjs`；包清单快照重采（70 → 71 个文件）。
- **测试 `scripts/test-ztheme-import.mjs`（新增）**：色彩原语（oklch 两端/往返/WCAG）、链接解析（含外站与子域伪造拒绝）、合成 registry 端到端（label 剥站点后缀、`0px` → radiusScale 0、全值 #rrggbb），以及最强的一条——从 `client.js` 抠出真实 `sanitizeCustomSpec` + `buildCustomTokens`，证明转换结果通过校验并派生出完整 224 token 表（手法与 tweakcn CLI 的 runVerify 相同）。

**基线**：本批给配色主题区加了一条常驻输入框 + 一行说明（`zp-zt` / `zp-zt-in` / `zp-zt-link`），面板高度会变。视觉 9 张与注入 CSS 字节基线**未重采**（需真机宿主界面；`verify-visual --integrity` 与 `verify-css-snapshot` 的 token 指纹判据仍绿——注入的 222 个 token 未动，新增的只是 .zp- 面板规则）。下次真机重采（docs/live-verify.md）时一并覆盖。

**验收**：`node scripts/test-ztheme-import.mjs` exit 0（33 项全过）；真站端到端（WSL node 实抓 `pixel-hellfire`）：label=焰芯像素、id=ztheme-pixel-hellfire、base=dash、radiusScale=0、深浅两表共 33 个锚点、11 条转换决策；`verify:all` exit 0（文案快照与包清单快照已重采，`docs/engineering{,.en}.md` 字符串计数 351 → 356 回填）；全量 `npm test` exit 0（末尾 `node --test` 21 pass / 0 fail；既定纹理负债 WARN 1 条不变）。`test-routes` 的 API 路由清单 8 → 9 条（双装配回归覆盖新端点）。**真机待办**：面板多出一条输入行 + 说明行，真机重采视觉/注入 CSS 基线时一并覆盖（本轮 `verify:visual --integrity` 仍绿，注入 token 未动）。

### 真机修复 · ztFetchText 误 cancel 已消费的流导致宿主崩溃

**现象**（2026-12-25 真机，用户首次点「导入」即复现）：面板显示「抓取失败」，随后 DSH 整体崩溃弹窗 `dsh: fatal load failure: TypeError [ERR_INVALID_STATE]: Invalid state: ReadableStream is locked at InternalReadableByteStream.cancel … at ztFetchText`。

**根因**：`ztFetchText` 在 `await res.text()` 读完响应后又调了一次 `res.body.cancel()`。undici 里流已被 `text()` 消费/锁定，此时 `cancel()` 产生一个**被拒绝的 Promise**；调用处没有接住它，就成了 unhandled rejection——宿主按严格未处理拒绝策略直接终止进程。面板看到的「抓取失败」其实是宿主崩溃导致请求悬空后的客户端兜底文案，不是网络问题。

**修法**：删掉这行 `cancel()`（`text()` 已经把流读干净，收尾本来就是多余的），并在原位留注释说明「读完后不要再 cancel」防止回归。修复后用假 webServer + 真 fetch 直接调 handler 复验：`kodama-grove` → HTTP 200、label=林间木灵、id=ztheme-kodama-grove、base=vintage-paper、浅色 17 个锚点。

**验收**：`node --check index.js`、`test-ztheme-import.mjs`、`test-routes.mjs` 全 exit 0。

### 整体复核 · 两处体验修正（0.7.33 之后的第二轮自查）

逐文件重读三处改动 + 错误路径模拟（假 ws + 真 fetch 直调 handler）后修掉两处、确认其余无恙：

1. **覆盖更新丢底图**：再导入同一链接时服务端 spec 只有色板，整体替换会抹掉用户给这套主题绑的底图引用（「重新导入一次，底图丢了」）。改为覆盖时沿用旧 `bg`（`source` 为 image/theme 时保留）。
2. **无效请求占限流窗口**：限流戳原本打在 URL 校验之前——连贴两次错链接，第二次会看到误导性的「网络不通」而不是「不是 Ztheme 链接」。打戳挪到 slug 校验通过之后，无效请求不占窗口；真实抓取仍 3 秒一次。

错误路径模拟实测：无 `x-zhuoer-client` 头 → 403；外站与非主题路径 → 400 `invalid-url`；不存在/未发布 slug → 404 `not-found`；正常链接 → 200 带完整 spec；紧接的第二次真实抓取 → 429。全量 `npm test` exit 0（`node --test` 21 pass / 0 fail）。

## 0.7.33（2026-12-25）· DSH 0.3.0-rc.5 兼容修复与历史选择器清理

本批把 0.7.32 之后累积的五个批次一次发布（明细见下面五个小节）：

- **单步过程行图标恢复语义色**：宿主 0.3.0-rc.5 把展开后的过程行改由 `DisclosureRow` 渲染，旧选择器只覆盖折叠组头；按 `data-variant` / `data-tool` / 图标名把紫/蓝/绿/琥珀四色相接回单步行。
- **兼容性巡检**：静态对账 + 重启后的 9086 在线实测，除单步图标外未发现新的静默失效；重抽宿主字号表（614 条规则不变，仅宿主指纹变为 `245020499`）。
- **清理 5 个历史失效的宿主选择器**：删掉死的 `_btn` / `_iconBtn` / `_empty_` / `_card_`，`_header_` 改为兼容新旧命名的 `_header`；契约类名片段 41 → 37，结构锚点占比 36% → 38%。
- **补上宿主自身的 peer 走廊声明**：`peerDependencies` 增加 `@deepseek-ai/dsh`，与 `engines.dsh` / `dsh.compatibility.dsh` 同源。
- **词典死键清查**：`verify:keys` 判据补齐到赋值形 / 模板串 / 注释剥离后的字面量，删掉 2 个真死键（565 键 × 8 语）；`npm test` 当时 672 OK / 53 PASS / 0 FAIL / 1 WARN。

**版本载体**：`package.json`、`src/00-core.js` 的 `PVERSION`、重建后的 `client.js`、`README.md` / `README.en.md`（版本行、两条安装命令、市场索引条数 41 → 42）、`market/index.json` 头插 `0.7.33`、本文件。

**基线**：`contracts/css-text-baseline.json` 6 个 fixture 已按本批 CSS 重采（base 46,622 B 等）；`contracts/css-snapshot/plugin-{light,dark}.css` 在重启后的新 bundle 宿主上按与上版相同的 `zhuoer` 默认偏好重采 → **68,215 B（浅）/ 68,187 B（深）**，与旧基线的差异只有本批预期的三处（删 `_card_`、删 `_btn` 兜底行、新增 10 条单步过程行规则）；`docs/engineering{,.en}.md` 的字节数已回填；`contracts/host-contract.json` 已标 `verifiedAgainst = 245020499 / 2026-12-25`；9 张视觉截图不重采：本轮只改了过程行图标、点击区兜底与卡片眉头透底规则，没有改 9 张基线覆盖的面板 / 抽屉 / 对话框外观（采集 profile `zr-exp7` 的 `bgSource` 为 `none`，这两条卡片透底规则不生效），`verify-visual --integrity` 仍全绿。

**验收**：`npm test` exit 0（880 行日志：470 OK / 53 PASS / 0 FAIL / 1 条既定纹理负债 WARN，末尾 `node --test` 21 pass / 0 fail）；`verify-version` / `verify-market-index` / `verify-claims` / `verify-readme` / `verify-build` / `verify-css-text` / `verify-csssnap` / `verify-important` / `verify-syntax` / `shot-docs --check` 全部 exit 0。

### 清理 5 个历史失效的宿主选择器

**背景**：兼容性巡检顺手发现 5 个宿主改名后已失效的选择器（`_btn` / `_iconBtn` / `_empty_` / `_header_` / `_card_`）。它们不是 0.3.0-rc.5 新引入的，之前靠兜底规则没出可见故障，但属于同一类「宿主改类名 / 组件名 → 主题规则静默空转」。用户要求一并修订完。

**改动**
- **可访问性 44px 点击区**：删掉 `[class*="_iconBtn"], [class*="_btn"]` 这条类名兜底。宿主现在是 `_button` / `_iconButton` 且都是原生 `<button>`（当前页 197 个按钮、`[class*="_btn"]` 命中 0），原有 `button, [role=button], a[href]` 已完整覆盖；旧 `_btn` 的 4 次 asar 命中全是 highlight.js 的 `lh-snippet__btn-label-*`，保留只会误伤代码高亮 span。`input[type=range|color]` 兜底不变。
- **空态判定**：`isEmptyState` 与 `markState` 两处去掉死的 `[class*="_empty_"]`，只留 `[class*="composerHero"]`（新版类名 `an3WzG_composerHero`，2026-12-25 新会话页实测命中 1；`_empty_` 是旧 `_empty_<hash>` 命名的残留，在线命中 0）。
- **卡片圆角 / 卡片眉头**：去掉冗余的 `[class*="_card_"]`（旧启动页类 `_card_so0he_24` 本身含 `_card`，`_card` 规则已覆盖）；`[class*="_card"] [class*="_header_"]` 改为 `[class*="_card"] [class*="_header"]`——片段不带尾下划线同时兼容旧命名 `_header_<hash>_<n>` 与 0.3.0-rc.5 的 `<hash>_header`。在线 DOM 实测：旧 `_header_` 命中 0，新 `_header` 命中 2（`twcAya_header` 代码块眉头）；玻璃 fixture 下这条 surfRule 已能正常生成，`[data-code-block-banner]` 与卡片首子元素兜底保留。
- **契约与基线**：`contracts/host-contract.json` 删除上述 5 个旧片段/旧项、新增 `_header`，`empty-state.uses` 去掉 `_empty_`，时序假设「判空依赖 composerHero 与 _empty_」改为「依赖 composerHero」；类名片段 41 → 37，结构锚点占比 36% → 38%。`contracts/css-text-baseline.json` 6 个 fixture 重采（base 46785 → 46622 B 等），`verify-important` 计数 120 ≤ 基线 124，`client.js` 重建（996.4 → 996.2 KB）。`host-drift-baseline.json` 的 4 条保留不动：`sidebarSurface` 是桌面壳专属、`shell-segmented`/`shell-tabs-wrap` 是 dsh-st 插件运行时类名、`_pane ` 带尾随空格是故意用来排除 `_panel`/`_panelBody` 的写法，三都不是失效项。

**验收**：`verify-build` / `verify-host-contract`（37 类名片段 + 23 属性）/ `verify-host-drift` / `verify-host-hooks` / `verify-css-text`（6 fixture 逐字节）/ `verify-important` / `verify-themes` / `verify-version` / `test-boot-surface` / `test-a11y` 全 exit 0；`verify-syntax` 本体在沙箱内报 `spawnSync EPERM`（环境限制，不是语法错误），5 个服务端文件逐文件 `node --check` 全部 exit 0（本次未改服务端文件）。**桌面端需再重启一次才装载新 client.js**；未 bump 版本、未提交。

### 0.3.0-rc.5：单步过程行图标恢复语义色

**背景**：用户反馈「图标原先有语义颜色，现在没有了」。现场核对：用户实时 localStorage（桌面端 origin `dsh-app://app`）里 `procIconColor: true`、主题是「墨韵宣纸」暗色（`savedAt` 2026-12-23T15:00:23Z），设置并未被关掉。宿主 0.3.0-rc.5（安装包 mtime 2026-12-23 16:49）改了过程行结构：`data-step-process-icon` / `data-process-activity` 只剩折叠的组头活动图标在用，而且组头一展开，宿主 CSS 就把 `.activityIcon` 淡出换成 chevron；展开后的每一行改由 `DisclosureRow` 渲染，行上只有 `data-disclosure-row`，图标在 `leading > iconIdle` 里继承行文字色（`--dsw-alias-label-tertiary`）。墨韵宣纸暗色的 `label-tertiary` 折算为 `#c2b18f`（rgb 194,177,143），和用户截图里所有图标的实测像素值一致——所以是主题的旧选择器只覆盖组头、不覆盖单步行，不是颜色变量或主题开关的问题。日志证据：agent 浏览器同宿主下 1 个 `[data-step-process-icon]`（组头），209 个 `[data-disclosure-row]`（单步行）没有活动属性；单步行实测 `color: rgb(194,177,143)`。

**改动**
- `src/20-tokens.js` 的 `procCss` 在原有组头规则之外新增单步过程行规则：只认宿主 data-* 契约——`[data-chat-flow-key]`（作用域限定对话流）、`[data-disclosure-header="true"]>[data-disclosure-row="true"]`（只命组头正下方的行，展开体里的嵌套披露行不受影响）、`[class*="_leading"]>[class*="_iconIdle"]`（只染图标，不染文字与 hover chevron），再按宿主 `data-variant` 分色：think→紫、read/search→绿、bash/code/others→蓝、edit/write→琥珀；`ask_user_question` / `todo_write` 的 variant 是 others，用后面的 `[data-tool=…]` 规则以同特异性分到琥珀；上下文注入行没有 `data-variant`，按 `svg[data-icon="dsw-icon-context-injection-outline-regular"]` 分到「查看」绿。色相与混色比例复用同一 `hueMix`（55% 色相 + 45% 主题正文色），明暗两档对比度仍 ≥3:1。
- `scripts/verify-host-hooks.mjs` 增加 5 条宿主钩子核对：`data-chat-flow-key` / `data-disclosure-header` / `data-disclosure-row` / `data-variant` / `context-injection-outline`，下次宿主改结构会先红，而不是静默退回米黄。
- 重新构建 `client.js`；`contracts/css-text-baseline.json` 的 6 个 fixture 按新注入 CSS 重采（base 46785 B 等）。

**验收**
- `node scripts/verify-syntax.mjs` 在沙箱里对 5 个服务端文件报 `spawnSync … EPERM`（沙箱内起子进程被拒，非语法错误）；逐文件直接 `node --check` 全部 exit 0。
- `node scripts/verify-host-hooks.mjs` exit 0；`node scripts/verify-css-text.mjs` exit 0（6 个 fixture 逐字节一致）。
- 在正在运行的 DSH 0.3.0-rc.5 页面上（agent 浏览器、真实「墨韵宣纸」暗色 + `data-zr-proc="1"`）注入重建后 client.js 实际生成的那 5 条单步行规则，量到：上下文注入绿 rgb(125,212,150)、思考紫 rgb(198,180,236)、工具/运行蓝 rgb(139,175,233)、读取/搜索绿、写入/编辑琥珀 rgb(241,190,104)，每条 SVG 的计算 color 与包裹 span 一致；截图确认列表里紫/蓝/绿/琥珀四色相恢复。组头折叠态仍由原有 `[data-step-process-icon]` 规则着色，未改动。
- 附带发现（本次未改）：用户实时 localStorage 的 `savedAt` 是 2026-12-23，而宿主端镜像 `profiles/desktop/dsh-zhuoer-theme/pref.json` 停在 2026-12-18（浅色 dash），说明桌面端 `dsh-app://app` origin 的偏好推送已有一段时间没落到镜像；这是另一个同步问题，与图标变米黄无关，待单独排查。
- 未 bump 版本、未提交。

### 0.3.0-rc.5 兼容性巡检：除单步图标外没有新的静默失效

**背景**：修完单步过程行图标语义色后，继续排查「宿主升级导致主题某条规则静默够不着」的同类问题。宿主里的升级指南只到 `v0.3.0-rc.2`（描述 rc.2→rc.3），没有覆盖 rc.3→rc.5，只能按主题依赖面逐项实测。

**静态对账（对 rc.5 的 app.asar，245020499 B）**
- `verify-host-contract`：41 个类名片段 + 23 个属性全部有登记且与代码一致；`verify-host-drift`：45/49 命中，缺的 4 个（`sidebarSurface` / `shell-segmented` / `shell-tabs-wrap` / `_pane `）都是基线里早已记账的旧项，没有新增缺失。
- `token-surface`：宿主 461 个 `--dsw-*` 名字，我们建模 224 个；9 个宿主多出项全是已登记理由（静态色/别名/固定渐变等），未解释缺口 0、幽灵 0。`verify-token-contract`：454 个定义、豁免 232、待解释 0。
- `gen:hosttext` 重抽：614 条字号规则一条没变，变的只有宿主指纹 `HOST_ASAR_STAMP`（`244857701` → `245020499`）；`contracts/host-contract.json` 的 `verifiedAgainst` 同步改为 `245020499 / 2026-12-25`。重新构建 client.js 后 `verify-css-text` 6 个 fixture 仍逐字节一致。

**在线的 rc.5 页面实测（重启后的 127.0.0.1:9086，agent 浏览器，dash 浅色）**
- Markdown：`GRA1Wq_markdown ×4`，`.md-code-block ×3`、`[data-code-block-banner] ×3`、表格 5 个、标题 9 个；计算样式：代码块 `1px solid` 边框、表格 `border-collapse: collapse` 且有描边、h2 取品牌混色、段落行高 26.6px —— `_markdown` / `data-code-block-banner` / `bannerWrap` 仍在。
- 账号菜单：`[role=menu]` 背景 `rgb(230,224,218)` = 主题 `--dsw-specific-menu`；设置 → 左侧「Zhuoer 主题」入口在，面板正文（恢复默认设置 / 构建 0.7.32）正常渲染。
- 主题速选：`data-zr-pick-mounted=1`，焦点在 body 时按 `Ctrl+Shift+K` 后 `data-zr-pick-open=1`、`.zp-pk-mask` 打开且焦点落到 `.zp-pk-in`（输入框内按设计让路）。
- 品牌位：`#dsh-wordmark-badge-clip` 在，外层 svg 已铺上 `/plugins/dsh-zhuoer-theme/assets/logo/zhuoer-…`；当前会话行：品牌色 3px inset 竖条 + 28% 底染 + 标题 600；右侧快捷导航 `.dsh-rqn-rail` 挂在 `.an3WzG_tabs` 行、3 个条目。
- 右栏：`[data-rightbar-col]` 在；`qBtc6G_pane` 被 `[class$="_pane"]` 兜底命中并按主题底色上色；新开空标签页出现 `qBtc6G_emptyTabHost`（命中 `_emptyTabHost` 规则）。`data-sidebar-right-guide` 在新版的空标签页里不再渲染（现在只显示「空面板」），但空态玻璃由 `_emptyTabHost` 规则接住，不是断点。
- 新会话空态：`composerHero ×1`（`an3WzG_composerHero`）命中，空态判定仍成立。
- 单步过程行图标：按新规则已恢复紫/蓝/绿/琥珀四色相（详见上一条）。

**顺手发现的历史残留（不是 rc.5 引入，已在本轮后一条『清理 5 个历史失效的宿主选择器』中修订）**
- `_btn` / `_iconBtn`：当前 197 个 `<button>` 里命中 0 个 —— 宿主现在用 `_button` / `_iconButton`（`_btn` 的 4 次 asar 命中全是 highlight.js 的 `lh-snippet__btn-label-…` 虚假命中，`_iconBtn` 只剩 GoalCommandInputView 一处）。该条只是「放大点击区」的类名兜底；同组规则里的 `button,[role=button],a[href]` 已覆盖所有原生按钮，且用户当前 `a11yHit=false`，所以不造成现实失配；但它属于同一类 hash 漂移漏网。
- `_empty_` / `_header_` / `_card_`：带尾下划线，匹配的是宿主改名前的 `_local_hash_n` 形态；当前 `<hash>_local` 形态下在线命中 0。三处都有现役兜底：空态用 `composerHero`、代码块眉头用 `[data-code-block-banner]`、卡片用 `_card` 与首子元素规则，所以没有可见缺口。
- `sidebarSurface` / `shell-segmented` / `shell-tabs-wrap`：`host-drift-baseline.json` 里原本就记着的 3 项缺失（另加 `_pane ` 的 `_pane$` 兜底），与本次无关。

**验收**：`verify-host-contract` exit 0（指纹已 mark，不再 WARN）、`verify-host-drift` / `verify-host-hooks` / `verify-build` / `verify-css-text` / `token-surface` / `verify-token-contract` 均 exit 0。没有新增功能代码改动（只重生成指纹与重采契约标记）；未 bump 版本、未提交。附带仍未闭环的独立问题：桌面端偏好镜像 `pref.json` 仍停在 2026-12-18（实时 localStorage 是 2026-12-23），非本次 DOM 兼容巡检范围。

### 补上宿主自身的 peer 走廊声明

**背景**：`peerDependencies` 里一直只有两个宿主 UI 包（`dsh-client-ui-theme` / `dsh-client-ui-settings`），宿主 `@deepseek-ai/dsh` 本身没有 peer 声明。三处版本门因此只齐了两处：`engines.dsh` 与 `dsh.compatibility.dsh` 一致，第三处永远是空的。宿主在 0.2.1-alpha.4 之后只读 `engines.dsh`，所以这不是运行期故障；但 npm 与第三方工具（如 `dsh-standards` 的 `DSC-02`）只读 peer 范围，读到空等于「任意版本都满足」——版本走廊在这条通道上无人兜，一旦哪天为了兼容旧线临时摘掉 `engines.dsh`，就彻底没有门了。这不是新判断：`dsh-plugin-guide` 的声明面自查（A6）报的就是这一条，报了很久。

**改动**
- `package.json` 的 `peerDependencies` 增加 `"@deepseek-ai/dsh": ">=0.1.2-rc.1 <0.2.0 || >=0.2.0-0 <0.4.0-0"`，与既有两个 UI 包**共用同一条走廊**（0.1.x 只在安装走廊、0.2+ 才是声明线），不引入新口径。
- 不加 `peerDependenciesMeta`：仓库此前没有这个字段，只给宿主一项标 `optional` 会变成孤例，反而更难解释；走廊本身已经足够宽。
- `SECURITY.md`「依赖与供应链」由「只声明两个宿主 UI 包」改为「宿主本身与两个宿主 UI 包，范围与 `engines.dsh` 同源」，否则该句会变成假陈述。
- `scripts/verify-version.mjs` 未改：它的判据是「每个 peer 范围必须包含声明线」，新条目天然满足，门不需要为改动让路。

**验收**：`verify-version` exit 0（三处同源 + 走廊 ⊇ 声明线）；`verify-syntax` / `verify-claims` / `verify-readme` 三个受影响的门 exit 0；`dsh-plugin-checklist` 的 A6 由 WARN 转 PASS（并标注「走廊比声明线宽，属于有意设计」）。未改任何渲染代码，未 bump 版本。

### 词典死键清查：165 个「未用键」里只有 2 个是真的

**背景**：`verify:keys` 一直报「词典里没用到的键 165 个」。清查后发现**只有 2 个是真死键**，其余 163 个是门禁自己的判据盲区误判——它们都通过三种间接写法在用：

1. **先拼进变量再 `t(key)`**：`22-editor.js` 的 `zrTokenNote`（`const key = 'tok.' + slug; t(key)`）—— 159 条 `tok.*`；
2. **模板字符串**：`21-panel.js` 的 `` t(`panel.tag.${tagId}`) `` —— 3 条（暖色 / 冷色 / 中性）；
3. **键以字面量出现在别处**：`18-quick-pick-ui.js` 的分组表（`{ theme: 'pick.group.theme', … }` 之后再 `t(key)`）与 `30-quicknav.js` 传给 `zrRegisterLocale` 的键数组 —— 4 条。

**改动**
- `scripts/verify-keys.mjs` 补三条判据（赋值形 / 模板字符串 / **剥掉注释后**的字面量），并加**判据自检**：`tok.`、`panel.tag.` 必须被识别成动态前缀，`pick.group.theme`、`rail.anchorLabel` 必须经字面量路径命中；任一条失效直接 FAIL —— 否则判据被改坏时那些键只会退回 WARN，门静默失效。
- 删掉两个真死键：`rail.empty`、`pick.key`（右侧快捷导航改版后遗留的提示文案）。8 语各删 2 条 → **567 → 565 键**，`sync:i18n` 重建内联块。
- **负向验证**：临时把「赋值形」正则改成恒不匹配，门确实报 `FAIL 间接引用判据失效（动态前缀没被识别）：tok.` 并把 156 条打回未用清单（exit 1）；恢复后 exit 0。

**验收**：`npm test` exit 0 —— 883 行：672 OK / 53 PASS / 0 FAIL / **1 条 WARN**（只剩纹理已知负债；原先那条「词典里没用到的键 165 个」消失，OK 多了两条动态前缀校验）。`verify-i18n` 8 语 × 565 键全对齐。`test-token-notes` 仍然钉住 `tok.*` 三件事（每个 token 有说明 / 无孤立键 / 8 语键集一致），所以这次不是「把门放宽」，而是把判据补齐到代码的实际写法。客户端 996.0 → 995.3 KB。
## 0.7.32（2026-12-18）· issue #7：字体三档（宿主优先 / 侧栏独立 / 系统字体）

**背景**：issue #7（magicyuuu，2026-12-17）要「除了插件自带字体，还要能读系统字体，且侧边栏 / 正文 / 代码分开配」。查证后不是缺功能：宿主外观设置本来就有三档字体族（正文 / 代码 / 终端，自由文本、可填系统字体名），由 `theme-presenter.ts` 写到 **body 行内**的 `--dsh-font-family-<role>`（留空是 removeProperty，不是写空串）；**是主题把它们全压死了** —— 主题把族名写死进 54 个 `--dsw-font-*` token 并以内联样式写到 body，`var()` 链在 body 上就被替换成字面量。真机实测：把 `--dsh-font-family-text` 设成 Georgia，`font:var(--dsw-font-s-14)` 与 `font-family:var(--dsw-font-family)` 两种探针的计算值都纹丝不动。**代码字体反而是好的**：主题没有 code token，宿主自己的 `--dsw-font-markdown-code*` 定义为 `var(--ds-font-family-code)`，实测改 `--dsh-font-family-code` 立即生效（上一轮的评估把这一条判错了，已更正）。

**改动**
- **A · 尊重宿主**：新增 `zrFontTail` / `zrDeferFontFamily`（`10-themes.js`），在 `applyTokens` 收尾把每个 font token 的族名尾巴换成 `var(--zr-font-ui-final)` / `var(--zr-font-chat-final)`（两条「最终族名」变量，见下面中文那条），token 值反而比改造前更短。链序是**宿主 > 插件 > 主题**：外观里填的系统字体必须压得过主题，否则用户「填了没反应」的正是这条。品牌位（`--dsw-font-family-brand`）与已是 `var()` 形态的 code token 不参与。
- **A · 收敛旧通路**：删掉面板「界面字体」那条 `:root{--dsw-font-family:…!important}` + 四条 `html body [class*="_root"]` 的 `font-family !important` 兜底。它只对「自己没声明字体」的元素生效，而绝大多数文字走的是 `font: var(--dsw-font-s-14)` 这类简写（族名烘在里面），表现为「选了大字只有侧栏变了」。现在统一走 token 的 var() 链，覆盖率不再取决于元素有没有自带声明。`verify:host-contract` 随之少 2 条片段（`_msg` / `_content` 不再被引用），`features.font` 的依赖面改为 `_root` + `sidebarCol`。
- **B · 侧栏独立档**：新增偏好 `sidebarFont` 与纯函数 `zrSidebarFontCss`。宿主的字体模型里没有「侧栏」这一档，只能生成一条作用域规则，且**两件事都要有**（各踩过一次「设了没反应」）：① `font-family` 直接压在侧栏容器上 —— 宿主侧栏文字是从 body **继承**的，只重声明 token 不动这层，一个字都不会变；② 非 markdown 的 font token 一起重声明 —— 键帽这类确实读 token 的元素靠它。栈只写一次、token 写 `前缀 + var(--zr-font-sidebar-stack)`（约 1.5 KB）；`sidebarFont` 为空时不发这段规则（零开销）。作用域锚点与侧栏竖线共用 `:is([class*="sidebarCol"],div:has(> [data-slot="sidebar"]))`。
- **C · 系统字体**：面板「排版 → 字体」加「扫描系统字体」，用 Local Font Access（`queryLocalFonts()`）枚举本机族名并入下拉。三种失败（不支持 / 被拒 / 拿不到）分别给实况文案；**加了 6 秒超时** —— 真机上这个 Promise 可以一直挂起而不 reject，按钮会永远停在「扫描中…」（本轮就复现到了）。另加 `zrFontExists()`（canvas 宽度比对）判断已选/手填的族名在本机是否真实存在，不存在时提示「会回落到主题字体」，不再静默回落。自定义主题编辑器的两个字体下拉共用同一个选项源。
- **C · 中文族名单独一组置顶**：`localeCompare` 会把「微软雅黑 / 宋体 / 等线」和 Inter、Lora 混排，中文用户扫完系统字体后还得在几十条拉丁族名里找。现在下拉用原生 `<optgroup>` 分两组：**中文字体**（置顶）+ **其他系统字体**；组内中文按 `zh-Hans` 拼音序。识别用两条判据、宁漏不误判：族名含汉字/全角标点，或命中拉丁转写白名单（Microsoft YaHei / SimSun / PingFang / Source Han / Noto Sans SC / Sarasa / LXGW / WenQuanYi …）。**刻意不收** Yu Gothic / Meiryo / Malgun Gothic 这类日韩专有族——它们不是中文字体，收进来分组就失去意义。`Select` 组件为此扩了一个可选 `groups` 参数（`options` 平铺 + `groups` 分组并存，历史值兜底项与 `known` 判定把两段合起来算）。
- **中文兜底（这轮补的真缺陷）**：`var(--dsh-font-family-text, 主题栈)` 里的主题栈**只在宿主留空时**生效。用户在外观里填的是纯西文字体（Consolas 这类）时，中文就没有随包字形可用，会掉到浏览器默认 CJK。用 canvas 墨迹度量取证（CJK-only 的 `actualBoundingBoxAscent/Descent` 与候选族名逐一比对）：修前匹配 `Microsoft YaHei`（系统默认），修后匹配 `Zhuoer Serif SC`（随包衬线子集）。修法与宿主自己 `base.css` 同招 —— 把兜底栈**再接一次到尾部**：`var(--dsh-font-family-text, <链>), <兜底栈>`；设了 → 用户字体在前、主题栈兜底（重复项被字体匹配忽略），没设 → 栈写两遍等价于一遍。为了不把这 90 字符的栈在 54 个 token 里各写一遍，改成只写两个「最终族名」变量（`--zr-font-ui-final` / `--zr-font-chat-final`），注入 CSS 反而从 63,614 B 降到 44,258 B（base fixture，−30%）。侧栏那条作用域栈同样追加一次。
- **中文兜底（插件侧，A 顺带修好的）**：旧的面板「界面字体」把族名拼成 `"X", -apple-system, …, sans-serif` 直接下发，**没过 withCJK**，所以自选字体的中文落到系统默认（与主题自带用字不一致）；现在统一走 `withCJK(zrFontStack(…))`，选任何字体都保留随包中文子集。
- **i18n**：新增 12 键 × 8 语（扫描 / 系统标记 / 宿主优先 / 缺字体 / 侧栏行 / 跟随全局），`panel.type.fontHint` 改写；`panel.type.sidebarPh` 只给侧栏那一行用。
- **测试**：新增 `scripts/test-font-family.mjs`（已接线 `npm test`）：链序与括号配平、最终族名末尾再追加一次兜底栈（中文兜底）、品牌与 code token 例外、侧栏规则两要素与侧栏栈的兜底尾巴、族名净化（花括号/分号/反斜杠）、中文族名识别与分组（含拼音序与「已在随包列表里的跳过」）、以及**全量 12 套主题 × 两态 1320 条 font token** 改造后结构完好。

**验收**：`npm test` exit 0（884 行日志：670 行 `OK` / 53 行 `PASS` / 0 行 `FAIL` / 3 条存量 `WARN`；末尾 `node --test` 21 pass / 0 fail），`verify:all` exit 0。新增用例 `test-font-family` 62 条断言全绿（含 21 条中文族名识别正/负例与 6 条分组断言）（含「全量 12 套主题 × 两态 1320 条 font token 改造后结构完好」）。基线随真实改动重采：`contracts/css-text-baseline.json`（6 个 fixture，base 63,614 → 44,258 B 等）、`contracts/text-snapshot/{zh,en}.json` 331 → 351 条（新增 12 键），`docs/engineering{,.en}.md` 的对外数字同步 331 → 351，`contracts/host-contract.json` −2 片段（`_msg` / `_content`）且 `features.font.uses` 改为 `_root` + `sidebarCol`。视觉基线未重采：`verify-visual` 9 张仍 0.000%（默认设置下字体与旧版逐字相同，只是族名换成了 var() 链）。**真机实测（本轮 web 实例）**：`--zr-font-ui` 存在时 `--dsw-font-s-14` 解析为 Inter；把它压成 `initial` 后解析为主题栈（Lora）；再注入 `--dsh-font-family-text: Georgia` → `14px/22px Georgia`，撤销后回到原值。侧栏字体设为 Lora 时容器与子文字均为 Lora、body 仍是 Inter，改回「跟随全局」后那条作用域规则**整条消失**（零开销路径确认）。中文兜底同上法取证：注入 `--dsh-font-family-text: Consolas` 后，token 变成 `Consolas, "Libre Baskerville", "Lora", Georgia, "Zhuoer Serif SC", …`，CJK 墨迹度量由「Microsoft YaHei」变为「Zhuoer Serif SC」。

**§2b 基线（本轮已真机重采）**：在隔离 profile `zr-exp7`（`dev-sync --apply` 装入 0.7.32 bundle）+ 固定端口 12987 的宿主实例 + 自建无头 Chrome CDP 上重采了两类基线。

- **注入 CSS**：按 `docs/live-verify.md` 的口径（`style` 文本过滤 + `adoptedStyleSheets`，按 DOM 序拼接）采两态 → `plugin-light.css` **64,045 B**、`plugin-dark.css` **64,017 B**（旧基线 79,881 / 79,853），少掉的那 ~20% 与 A 把 54 个 font token 换成两条 final 变量对得上；`docs/engineering{,.en}.md` 的字节数已回填。
- **9 张截图**：`settings-{light,dark}` 564×693、`settings-narrow` 328×666、`editor-{light,dark}` 392×771、`dialog-{light,dark}` 359×270、`card-{light,dark}` 135×100；`shot-docs.mjs` 的 `EXPECT` 随之 559→564、323→328（rc.3 下设置面板与窄栏宽了 5px），`docs/images/panel-{light,dark}.png` 重出。

采图过程踩到并修掉三个坑，都记下来：① **ego 浏览器的 `Emulation.setDeviceMetricsOverride` 不生效**（页面固守 3846×1973，窗口还报 minimized），只能自建无头 Chrome（`--window-size=1264,771` 精确生效）；② **`el.click()` 打不开宿主设置面板**，必须走 `Input.dispatchMouseEvent` 真鼠标事件，且点击后要等 dialog 挂载（曾误判成「面板不可用」）；③ **深色不能靠写 localStorage 的 `mode`**——偏好镜像 `<profile>/dsh-zhuoer-theme/pref.json` 在加载时把它覆盖回旧值，采出来的深浅两张**字节完全相同**，正是 `shot-docs.mjs` 注释里警告的那类假绿。最终改为在面板里点「深色」，并在脚本里加了一条「深浅两张字节相同即报错」的自证；那一次它确实报错拦住了，没把错的深色图写成基线。

重采后：`verify:visual` 九张全部 `0.000%`、`verify:csssnap` 两态逐字节一致、`shot-docs --check` 通过、`verify-visual --integrity` 通过。
**未验证**：`queryLocalFonts()` 只在**可见窗口**里可用 —— 本轮自动化浏览器（DSH 页与 example.com 都试过）拿到的是 `SecurityError: Page needs to be visible`，因此「扫描成功后系统字体真的进了下拉、并且选它确实换字」这一步只能在真实窗口里复看。插件侧已把失败路径、超时收口与「本机没有这个族名」都做成可见文案，不会静默失败。
## 0.7.31（2026-12-17）· 加「关于 / 反馈」入口（设置面板页脚 + README 一行）

**背景**：`docs/review-2026-12-02.md` §4 早先就提过「设置面板页脚加一行非侵入的 GitHub ★ / 反馈链接」，理由是「npm 直装用户全程不经过 GitHub，产品里没有任何东西给用户一个去仓库的理由」。那条建议一直停在建议层没落地；本次连同两处落点一起做。设计边界是：**不做弹窗、不做常驻横幅、不出现在主界面**，文案按「关于 / 反馈」写，★ 只是顺带——主题插件是每次打开 DSH 都在眼前的东西，任何常驻位都会被记成广告。

**落点取证（为什么先实测再动手）**：宿主插件详情页不是插件渲染的，它读 `locale/*.json` 的 `meta.title` / `meta.description`，详情文档取 `meta.detail`，**没有就到 README**。本插件 8 个 locale 的 `meta.detail` 全空，所以那个页面显示的就是 `README.md` 正文。在真机 web 实例（`127.0.0.1:5829`）实测两件事：**绝对链接保留为可点链接**（宿主自动补 `target=_blank` + `rel=noopener noreferrer`），**相对链接被降级成纯文本**（`[English](README.en.md)` 在那页上是死字），相对图片则被宿主改写成 `/api/plugin-manager/detail-file` 代理 URL 后正常显示。由此两处落点各自成立：README 一行**同时覆盖 GitHub 仓库页与 DSH 详情页且零 i18n 成本**；设置面板页脚一行覆盖真正的日常高频入口。

**改动**
- **README 中英各加一行**（第 7 行 wiki 之后，绝对 URL）：★ 与 issue 并列，前提写清楚——不收钱、无账号、无遥测，所以作者这边收不到任何反馈，★ 决定别人愿不愿意试、issue 决定改不改得动。刻意不写成「求星」，因为 ★ 不参与任何分发（awesome 主榜是人工 triage 收录，npm 直装也不经过 GitHub），它只是仓库页上的社交证明；真正缺的是 issue。
- **设置面板页脚**：新增 `.zp-foot-links` 行，一个 `GitHub ★` 链接（复用 `.zp-btn`，新增 `.zp-btn-a` 只去掉 `<a>` 默认下划线）+ 一句 `panel.foot.star`。链接走绝对 URL、`target="_blank"` + `rel="noopener noreferrer"`。
- **i18n**：新增 2 键 × 8 语（`panel.foot.repo` / `panel.foot.star`），`npm run sync:i18n` 重生成内联块；`panel.foot.repo` 八语同值（`GitHub ★`，符号不译），只有 hint 分语。
- **顺带修正**：`locale/ja.json` 与 `market/index.json` 的 `ja` 描述原本仍是**中文**（日语用户在插件页看到的第一段说明是中文），一并改写成日文。

**验收**：`npm test` exit 0（21 套件全过）；`verify:all` exit 0。`verify:text` 文案快照重采 329 → 331 条（新增的就是页脚那 2 条文本，条数差 +2 与索引位移一致），`docs/engineering.md` / `.en.md` 的对外数字同步为 331，否则 `verify:claims` 判红。真机面板实测：页脚新行 883×28 px 单行排布、链接 81×28、`text-decoration-line: none`、无横向溢出。

**视觉与注入 CSS 基线**：注入 CSS 未变——`verify:csssnap` 逐字节一致（79,853 / 79,881 B），因为改的是面板内部 `.zp-*` 样式，不碰注入到宿主的 token CSS。9 张视觉基线**本轮未重采**，两个原因都记下来：① 改动只在 `.zp-root` 文档流**末尾**加一行（面板总高 3,351 px，页脚占最末 83 px），而基线裁剪区只取顶部 693 px，两者不重叠；② 更根本的是那份基线**本来就过期**——它采于 2026-11-27（`contracts/visual-baseline/labels.json` 的 `capturedAt`），0.7.21–0.7.30 连续十版都没重采，而宿主升到 `0.3.0-rc.3` 后设置面板在同一 1264×771 视口下宽度已由 559 变成 883（本轮在隔离 profile `zr-exp7` 实测）。所以 `verify:visual` 现在报的 `0.000%` 是「旧 current 图 vs 旧基线」，不代表当前渲染。重采要连带重定 `shot-docs.mjs` 的 `EXPECT` 尺寸并重出 `docs/images/`，属于一次独立的基线整体刷新，不塞进这个提交。

**未验证（如实记下）**：详情页正文是宿主**加载插件时**读入的，工作区 README 改完后当前会话的详情页仍显示旧文；`%USERPROFILE%\.dsh\profiles\{web,desktop}\node_modules\dsh-zhuoer-theme` 都是指向工作区的符号链接、磁盘上已是新内容，需重载插件或重启 DSH 才在详情页可见。

## 0.7.30（2026-12-17）· DSH 0.3.0-rc.3 兼容性快照刷新

**背景**：本机桌面端已升级到 DSH `0.3.0-rc.3`（`app.asar` 244,850,868 B）。运行时实测 `0.7.29` 已加载生效：`Runtime.getVersion` = `0.3.0-rc.3`，桌面 profile 的 `dsh-zhuoer-theme` 条目 `enabled: true` 且无 `error`；真机 DOM 上 `data-dsh-zhuoer`、`data-zr-base`、`data-zr-glass` 与四个 `dsh-zhuoer-theme-*` 样式表都在，按 `Ctrl+Shift+K` 能打开主题速选。`engines.dsh` 已是 `>=0.2.0-0 <0.4.0-0`，rc.3 无需再动版本走廊；宿主升级指南中与本次升级相关的一节只有 Chat 工具与 Computer Use 默认项，不触及主题的 token、CSS、slot、快捷键或接口。本次只刷新宿主相关快照，不改主题渲染逻辑；发版 0.7.30 只做版本载体与发布流水线。

**改动**
- **宿主字号表**：`npm run gen:hosttext` 基于 rc.3 宿主重抽，613 → 614 条类名→px 规则：唯一新增 `[class*="_lead"],[class*="_hint"]` → 13px（宿主新的提示/引导文字，纳入界面文字缩放）；无删除、无改值。`src/15-host-text.js` 的宿主字节指纹同步改为 244,850,868，重建 `client.js` 只多这一条规则并改 `HOST_ASAR_STAMP`。
- **宿主契约指纹**：`contracts/host-contract.json` 的 `verifiedAgainst.asarBytes` 244,547,552 → 244,850,868、`date` → 2026-12-17；片段清单不变（41 个类名 + 17 个属性在 rc.3 中全部命中；`verify-host-drift` 49 片段中 45 命中、4 条基线已知缺失，无新增缺失）。
- **快捷键占用快照**：在升级后的真实桌面实例（DSH rc.3，web 运行时 + ego Chrome CDP）读取 `ctx.shortcuts.catalog`，19 → 21 条：新增 `browser.new`（`Ctrl+Alt+T`）与 `inspector.toggle`（`Ctrl+Shift+.`），无删除、已有条目键位不变。插件 `zhuoer-theme.quickPick`（`Ctrl+Shift+K`）仍在官方目录且无冲突；宿主 `session.search`（`Ctrl+Alt+K`）实测未被抢占。快照的 `verifiedAgainst.asarBytes` 同步为 244,850,868。
- **语义锚点清单**：在隔离 web profile `zr-rc3-verify`（DSH `0.3.0-rc.3`）首屏默认会话页重采，47 个 `[data-slot]` 与 rc.2 快照逐一相同（无增删），只更新 `hostVersion` → `0.3.0-rc.3` 与采集指纹。另在桌面端已有会话的页面上观察到条件挂载的 `conversation.input.model.label`（默认空态不出现，插件不引用该锚点）。

**验收**：`npm test` exit 0（日志 467 行 `OK` / 53 行 `PASS` / 0 行 `FAIL` / 2 条既有 `WARN`：已知纹理对比度负债 1 项、词典未用键 165 个；末尾 node --test 21 pass / 0 fail）。定向门禁 `verify-host-contract --strict`、`verify-host-drift`、`verify-shortcut-defaults`、`verify-anchors`、`verify-host-filter`、`verify-build`、`verify-version`、`verify-market-index --strict` 全部 exit 0；`verify-shortcut-defaults` 报「快照新鲜 244850868 B」。真机走查：`verify-host-fixture` 对 rc.3 桌面实例 PASS（主题已注入，`data-zr-base=vintage-paper`，6 条关键锚点全中）；`verify-shortcut-claim` 对 rc.3 桌面实例 PASS（插件命令已进官方目录、无冲突，宿主 `session.search` 未被抢占）。视觉与注入 CSS 基线未重采：未改渲染逻辑、token 或面板 CSS，只读复验 `verify-css-snapshot` 两态 79,853 / 79,881 B 逐字节一致。

## 0.7.29（2026-12-16）· 启动画面不再被玻璃卡片规则铺上底图

**现象**：用户实拍 DSH 启动过程：HARNESS 字标 / 转圈 / `Loading plugins…` 外面多出一个 28px 圆角方块，方块里透出主题底纹（线稿或照片），HARNESS 字标背后还多叠了一条底色。

**根因**：宿主 `dsh-web-frontend` 的启动页 DOM 是
`[data-dsh-boot] > div._card_so0he_24 > (div._wordmark_so0he_31, div._spinner_so0he_45, div._hint_so0he_39)`。
卡片类名 `_card_so0he_24` 也含 `_card`。主题插件 apply 之后、其余插件尚未全部 active 时，启动 DOM 仍在页面上：
`bgCssFor` 的通用玻璃面规则 `html [class*="_card"]:not(…浮层…)` 给它铺上 `linear-gradient(底色) + url(底图)`（`background-attachment:fixed`），
`html [class*="_card"] > :first-child` 又给第一个子元素 HARNESS 字标再铺一层；通用圆角规则 `[class*="_card"],[class*="_card_"]` 把卡片裁成 28px 圆角，
于是出现「转圈的方块里装着图片」。这是同一类 `_card` 误伤（前两次：设置面板账号卡片、卡片眉头）的第三处受害元素。

**修法**：`src/20-tokens.js` 里三条以 `_card` 为根/祖先的玻璃面规则（卡片本体、内部 `_header_`、第一个子元素）以及卡片圆角规则，
统一追加 `:not([data-dsh-boot] *)`，排除宿主启动页整棵子树。`[data-dsh-boot]` 是宿主写在启动页根节点上的稳定标记（不随 CSS Modules hash 变），
不用 `_boot_so0he_3` 这类会随宿主升级漂移的类名。启动页的底色（首屏 `body` 主题色）与字号（`15-host-text.js` 的 `_so0he_31/39`）不受影响。

**验证**：新增 `scripts/test-boot-surface.mjs`（已接入 `npm test`）：用 `glass-texture` / `glass-photo` 两份真实产出的玻璃 CSS，
逐条检查会命中启动页类名子串且写 `background-*` / `border-radius` 的规则必须带 `:not([data-dsh-boot] *)`；负向把排除去掉后必须报出 ≥3 处泄漏（证明门会红）。
离线复现页（宿主真实启动 DOM + 宿主启动 CSS + 主题注入 CSS）在 Chromium 实测：修前卡片 `background-image: linear-gradient(...), url(...)`、`border-radius:28px`、字标同样有 `background-image`；
修后卡片与字标 `background-image:none`、`border-radius:0px`，根节点底色保持主题深色。`contracts/css-text-baseline.json` 随 CSS 改动重采（6 fixture）；
`contracts/host-contract.json` 登记 `[data-dsh-boot]` 属性（16 → 17 条属性锚点，说明用途与缺失后果）。
**发布收口（0.7.29）**：六类版本载体一次改全——`package.json`、`src/00-core.js` 的 `PVERSION`、重建后的 `client.js` 三方为 `0.7.29`；中英 README 的当前版本行、两条安装命令、市场索引条数（37 → 38）同步；`market/index.json` 头插 `0.7.29`（只改 `version` 与 `publishTimestamp`，其余字段逐字沿用头条）；`CHANGELOG.md` 的未发布段改名为 `0.7.29`。

**§2b 收口**：本轮改了注入 CSS 的卡片规则，在隔离的 `zr-exp7` profile（`dev-sync --apply` 装入 0.7.29 新 bundle）+ 固定端口 12987 的宿主 web 实例 + 无头 Chrome CDP 上重采两态运行时注入 CSS：`contracts/css-snapshot/plugin-light.css` = 79,881 B、`plugin-dark.css` = 79,853 B（按 `docs/live-verify.md` 的 `style` 过滤口径按 DOM 序拼接）。重采时发现 `verify-css-snapshot.mjs` 的 token 校验还停在 0.7.20：没有纳入 0.7.26 起在注入前重建的两族 token（`--dsw-alias-bg-document-selection` 与 5 个 `--dsw-alias-bg-mask-*`），于是新基线会误报 6 个 token 漂移；已把 `zrNormalizeDocumentSelection` / `zrNormalizeOverlayMasks` 从 `client.js` 原样取出、按 `applyTokens` 同序做归一值校验（不是放行），`verify-css-snapshot --strict` exit 0，`docs/engineering{,.en}.md` 的字节数回填为 `79,853 / 79,881 B`。9 张面板 / 抽屉 / 弹层截图**未重采**：本改动只命中 `[data-dsh-boot]` 启动页（不在 9 张截图覆盖面内），面板视觉与 token 未动，`verify-visual` 九张仍全部 0.000%、`shot-docs --check` 9 张通过；在宿主 rc.2 上强制重采面板会混入 5px 级宿主改版漂移，与本次修复无关。

**验收**：`npm test` exit 0（最终日志 812 行：291 行 OK / 53 行 PASS / 0 行 FAIL / 0 SKIP；2 条 WARN 均为存量提醒——纹理对比度已知负债、165 个未用词典键）；`verify-version` = `0.7.29`、`verify-market-index` = 38 个版本、`verify-claims` / `verify-readme` / `verify-build` 全 0；`verify:csssnap --strict` 两态逐字节一致、`verify-visual` 0.000%。

## 0.7.28（2026-12-15）· 右侧快捷导航改为视图标签行最右的行内图标组

**背景**：宿主 0.3.0-rc.2 重启后出现的恢复卡挂在 `shell.overlay`，按 `right:16px` 贴整窗右缘；主题自己的快捷导航竖条（同为 `position:fixed;z-index:900`）也占着这条右缘，于是竖条压在恢复卡上，把“关闭”和行尾按钮盖住。冲突不是靠调高谁的 `z-index` 能解决的——两个独立浮层在抢同一块地。

**改动**
- **挂载点**：快捷导航从 `shell.overlay`（id `dsh-rqn-rail`，order 300）迁出。仍注册在宿主的 `conversation.session.header.utilities` 插槽（`order: -20`）作为稳定锚点，但内容通过宿主 `react-dom` 的 `createPortal` 驻进会话标题下方的视图标签行（`.tabs`，以 `[data-conversation-tabs]` 定位）：在行末挂一个 `dsh-rqn-tabs-seat` 真实子项，`margin-left:auto;margin-right:-16px` 靠最右并伸出标签行内容区、对齐宿主右栏开关（headerCorner）的右缘（骨架里 headerCorner 有 `margin-right:-16px`，否则看着比顶栏最右图标差一截）、与 `.tab` 同高同基线；标签行出现/消失时自动重挂（MutationObserver 去抖）。宿主不渲染标签行（单视图会话）或拿不到 `react-dom` 时，退回 utilities 行内渲染，不报错、不消失。它是真正的行内 flex 项，不再是 `position:fixed` 的浮条；恢复卡（`top: chrome+84px`）与 header 底边（约 `chrome+76px`）不再重叠。（取证：宿主 `ConversationSession.tsx:214-262`；`ConversationRoot.module.css:184-190`；标签行几何：`.tabs` flex、`margin-top:10px`、无插槽；headerCorner `rect [1224,11,28,28]` 右缘 1252 vs `.tabs` 右缘 1236，差 16px 由本改动补平）
- **形态**：横向 `role="toolbar"`，按钮 28px、透明底、无竖条容器/边框/阴影；hover 与焦点用 `--dsw-alias-interactive-bg-hover` / `--dsw-alias-label-primary`，提示气泡改用宿主 `--dsw-alias-tooltip-bg` / `--dsw-alias-tooltip-label`。旧的宿主展开按钮几何查找（`findToggleEl` / `RAIL_W`）与气泡底色派生 `zrTipBaseRgb` 整段删除；`20-tokens.js` 里 `rqn-rail` 与侧栏同档的玻璃规则一并撤掉。
- **三档语义**：`off` 不渲染；`three` 收起只露前 3 项，鼠标或键盘焦点进入时在**同一行内**向左展开到前 8 项（视觉顺序把展开项放左、常驻 3 项放右，所以已有图标原地不动、只是往左的空白里长出来）；总数超过 8 时出现 `…` 按钮，点击打开剩余项的短暂菜单（`aria-haspopup="menu"`；Escape / 外部点击 / resize 关闭；点项直达）。`all` 仍全部常驻。切片规则收成纯函数 `zrQuicknavSlice(mode, expanded, total)` 供门禁单测。
- **点击直达不变**：仍是 `goTab` → `sidebarRight.openTab(kind)`；不新增中间弹层。无可用标签时不渲染空文案（旧竖条的“无可直达标签”占位不再出现在工具条里）。
- **收尾视觉**：去掉 `…` 右侧的尾部竖线；`dsh-rqn-tabs-seat` 加 `margin-right:-16px` 对齐 headerCorner（顶栏最右图标）的右缘；设置面板说明与 `三个常驻 · 悬停展开` 文案同步 8 语。
- **文案与测试**：8 个语言词典新增 `rail.more`，更新 `panel.qn.note`（改为“会话标题下方、视图标签行最右端”）与 `panel.qn.optThree`（“三个常驻 · 悬停展开”）；`scripts/test-rqn.mjs` 由旧的“竖条与侧栏同档透明 + 气泡底色回落”三条关系改写为行内槽位 / 切片 / 静态结构 / 竖条玻璃规则已撤四组断言；`contracts/host-contract.json`、`contracts/css-text-baseline.json`、`contracts/text-snapshot/{zh,en}.json`、`contracts/i18n-baseline.json` 随真实改动重采。

## 0.7.27（2026-12-15）· DSH 0.3.0-rc.2 兼容性修订与宿主快照刷新

**背景**：本机桌面端已升级到 DSH `0.3.0-rc.2`（`app.asar` 244,547,552 B）。运行时实测 `0.7.26` 已加载生效（宿主工具注册、Web 端点挂载、客户端 `--zr-*` 令牌都已到位），但版本走廊上界仍是 `<0.3.0`——宿主兼容判定用 `semver.satisfies(runtimeVersion, range, { includePrerelease: true })`，所以 rc 预发布能过、`0.3.0` 正式版会被 `engines.dsh` 拒载；字号表、宿主契约指纹、快捷键与锚点快照也停在旧宿主。本次只修订这些声明与快照，不改主题渲染逻辑；发版 0.7.27 只做版本载体与发布流水线。

**改动**
- **版本走廊**：`package.json` 的 `engines.dsh`、`dsh.compatibility.dsh` 与两个 `peerDependencies` 的 0.2+ 分支统一从 `>=0.2.0-0 <0.3.0` 放宽为 `>=0.2.0-0 <0.4.0-0`（peer 保留 `>=0.1.2-rc.1 <0.2.0` 安装走廊）；`market/index.json` 的当前版本 `0.7.26` 条目同步，历史版本条目不回改。**为什么上界写 `<0.4.0-0` 而不是 `<0.4.0`**：宿主的 `includePrerelease` 会把 `<0.4.0` 下的 `0.4.0-rc.*` 也放进来；实测 `<0.4.0-0` 接受 `0.3.0-rc.2` / `0.3.0` / `0.3.1`，拒绝 `0.4.0-rc.1` 与 `0.4.0`。
- **宿主字号表**：`npm run gen:hosttext` 基于当前 rc.2 宿主重抽，613 条类名→px 规则与旧表逐条一致（新增 0 / 删除 0 / 变化 0）；`src/15-host-text.js` 只有两行宿主字节指纹改变，重建后的 `client.js` 只有一行 `HOST_ASAR_STAMP` 改变。
- **宿主契约指纹**：`contracts/host-contract.json` 的 `verifiedAgainst.asarBytes` 243,496,048 → 244,547,552，`date` → 2026-12-15；`verify:host-contract --strict` 不再报宿主已换。
- **快捷键占用快照**：在隔离 web profile（rc.2）+ 真机 CDP 用 `verify-shortcut-claim.mjs --write-contract` 重采，18 → 19 条：宿主新增 `session.toggleRead`（`Ctrl+Shift+U`），旧快照漏了它；插件 `zhuoer-theme.quickPick`（`Ctrl+Shift+K`）仍在官方目录且无冲突，宿主 `session.search`（`Ctrl+Alt+K`）实测未被抢占。
- **语义锚点清单**：用同一隔离实例重采默认会话页 `[data-slot]` 全集，44 → 47 个：新增 `conversation.input.placeholder`、`settings.notice`、`sidebar.panellist.trailing`，无删除；`hostVersion` 记 `0.3.0-rc.2`。

**验收**：`npm test` exit 0（日志 443 行 `OK` / 53 行 `PASS` / 0 行 `FAIL`；2 条 WARN 分别是已知纹理负债与「采集时间早于 src」提醒）；定向门禁 `verify:host-contract --strict`、`verify:host-drift`、`verify:shortcut-defaults`、`verify:anchors`、`verify:scale`、`verify:token-contract`、`verify:build`、`verify:version`、`verify:market --strict`、`verify:claims`、`verify:readme` 全部 exit 0。真机走查（隔离 `web` profile + headless Chrome CDP，用完即删）：`verify-host-fixture` 确认主题已注入且 6 条关键锚点全中；内置 `tide` 浅色/深色切换、设置面板、会话页、右栏入口卡片渲染正常；设置弹窗遮罩保持半透明（暗色实测 `AnXs9G_mask` 背景 `rgba(0,0,0,0.5)`，背后会话列表可见）。范围限制：隔离实例是 web 形态，未对 Electron 独占的桌面端原生标题栏/窗口按钮区做像素级复检；实际桌面端仅确认为运行时已挂载。

## 0.7.26（2026-12-15）· issue #6：弹窗/看图/拖放遮罩保持半透明

**现象**（用户 Rosilliang 报，DSH 0.3.0-rc.1 Desktop + 本插件 0.7.24）：内置浅色 `tide` 下打开设置
（或任意模态/图片查看器/右栏抽屉遮罩），背后会话列表与正文整屏消失，只剩对话框浮在一块纯色上；
自定义主题（base `tide`，底色 `#eef4fa`）同样复现，拖「遮罩浓度」只会在浅蓝↔白之间变，永远不透明。
禁用插件即恢复宿主的半透明黑压暗。

**根因**：宿主对 5 个 `--dsw-alias-bg-mask-*` token 的契约是**半透明覆盖层**（app.asar 取证：
`dsh-client-ui-theme/lib/client.js` 明暗两套主题；宿主 README 原文「模态遮罩保留黑色半透明填充，不模糊背景」）：

| token | 浅色 | 深色 |
|---|---|---|
| `mask-1` | `#0000003d`（24%） | `#00000080`（50%） |
| `mask-2` | `#0000001f`（12%） | `#0003`（4 位 hex = 20%） |
| `mask-3` | `#0000007a`（48%） | `#0000007a`（48%） |
| `mask-photo` | `#000000e0`（88% 近黑） | `#000000e0`（88% 近黑） |
| `mask-drop` | `#ffffffb3`（白 70%） | `#272730b3`（`#272730` 70%） |

宿主设置面板 `.mask`、模板基件 `.mask:after`、图片查看器 `.mask`、侧栏抽屉 `.drawerMask` 都只是
`background: var(--dsw-alias-bg-mask-1)` 的读者。我们 12 套 × 明暗 = 24 组却把这 5 个 token 全写成了
不透明 hex（vintage-paper 的 `mask-1/2/3/photo` 虽是 rgba，但浓度 0.6/0.8/0.92/0.4 既不符合宿主的
强弱层级、photo 反而更淡）；注入走 `importantDecls(tokens)` 的 `!important`，于是压过宿主，
浅色主题盖上的实色与页面底只差一档明度 = 整屏纯色。自定义主题走同一条派生链（`applyGroup` → `veilMember`
对 hex 只改明度、产出的仍是 hex），浓度滑块也只改明度不碰 alpha，所以滑块永远得不到透明。

**修法**：在注入前的归一化链里统一重建这 5 个 token（`src/08-color.js` 的 `zrNormalizeOverlayMasks`，
在 `zrNormalizeDocumentSelection` 之后接线）：内置 / 自定义 / autoDark 全走同一条路，
一律按宿主同源的 rgba 取值（见上表）；自定义主题的 `veilStrength` 乘在 **alpha** 上并夹到 1，
不再乘在明度上。`mask-1/2/3` 恢复三级强弱信号，`mask-photo` 恢复压掉背景的近黑暗场，
`mask-drop` 也改为带 alpha 的拖放遮罩。

**为什么不保留主题色相（像 vintage-paper 那样用主题底色的 rgba）**：浅色幕布的 RGB 本就与页面底
只差一档，即便带 alpha 也压不住又显得像换了整屏底色；读图遮罩需要的是近黑暗场而不是浅灰纸面。
遮罩层统一用宿主同源的黑幕/洗淡，主题身份由 bg-base、文字与品牌色承担。
这与 issue #5 选「注入前归一化、不改 themes.mjs 的 24 组数据」是同一条思路。

**改动**
- `src/08-color.js`：新增 `zrNormalizeOverlayMasks`（含宿主取证与取舍注释）
- `src/20-tokens.js`：归一化链接线；浓度取当前自定义主题的 `veilStrength`
- `scripts/test-overlay-masks.mjs`（新，247 例）：24 组内置主题的真实注入 CSS + 6 fixture +
  自定义主题/浓度 0.5×/1.8×/2×/autoDark + 归一化语义（旧 rgba 也重建、幂等、非法倍率回默认、
  越界夹取、缺 token 补齐、三级彼此不同）+ **负向自证**（摘掉归一化调用后 5 个 token 全退回实色 hex）
- `contracts/css-text-baseline.json`：六个注入 fixture 重采（base 57112 B 等）
- `theme-gen.js`：AI 生成提示不再建议覆盖 `bg-mask-*`（该族由插件统一生成）
- README 中英：遮罩浓度行改为「幕布一律半透明 rgba，倍率改的是 alpha，1× 与宿主默认一致」
- `docs/engineering.md`：覆盖层一节补遮罩族的宿主契约、归一化与回归位置

**验收**：`npm test` exit 0 / 0 FAIL / 2 WARN（既有已知负债）；新增用例 247 例全过；
注入实测 `zhuoer/light`：`mask-1/2/3/photo = rgba(0,0,0,0.24/0.12/0.48/0.88)`、
`mask-drop = rgba(255,255,255,0.7)`；自定义 `tide/#eef4fa` 不再输出 `#b0c6dc`。
未做可视化真机复检：本次以宿主 asar 定义/消费方源码取证 + 真实注入路径的逐字节断言为准。

## 0.7.25（2026-12-14）· 右栏遮罩三层叠加 / 浮层图底 / 底图单源 / 玻璃口径

这一版的主体是**玻璃模式**的一串修复，其中第一条是真正的 bug，其余是设计与口径的重做。

### 右栏出现「实色块」：`[class*="_pane"]` 误命中 `_panel`，三层遮罩叠加

用户多轮实拍：右栏看着比左栏实得多，里面像是塞了一张图片。遍历右栏子树（只挑
`background` alpha>0 且面积>200×100 的元素）拿到实证：

```
acoR2W_panel               rgba(26,18,16, 0.216)
acoR2W_panelBody           rgba(26,18,16, 0.216)
qBtc6G_tabHost qBtc6G_pane rgba(26,18,16, 0.216)
```

三层各叠一次，复合 `1−(1−0.216)³ ≈ 0.52`，而左栏只有一层 0.30 —— 右栏当然更实。
根因是选择器写宽了：`_panel` 的内部含 `_pane` 子串，`[class*="_pane"]` 把
`panel` / `panelBody` 一起命中。改成 `:is([class*="_pane "],[class$="_pane"])`
（要求 `_pane` 后面是空格，或 class 属性以它结尾），右栏只剩一层，与左栏完全一致。

**教训**：用子串匹配宿主的 CSS Module 类名，极易误命中同前缀的兄弟类名。
这是本版第二次栽在「片段太宽」上（上一次是分隔条的 `ivider`）。

### 浮层/弹窗内的卡片被铺上整张底图

玻璃模式有一条通用「自铺底图面」规则 `surfRule('[class*="_card"]')`，本意是让对话里的
卡片/代码块也透底图。但设置面板同样用 `_card` 命名，于是账号卡片（头像那一行）被铺上了照片。
给 `[role="dialog"]` 与 `_overlay` 内部加排除；卡片本体的 `_header_` 与 `> :first-child`
两条同族规则也要一起排（只排一条会让「卡片变实、头像仍是图底」）。

### 底图改成单源：只铺 `body`，`frame` 透明

用户提出的架构：「三栏填同一张图，拖动宽度时像素对齐」。
此前是 `frame` 铺一份 + `body` 铺一份，两份的 `cover` 基准不同（前者按自身尺寸、
后者按视口），拖动栏宽时 `frame` 重新缩放 → 接缝对不上。
现在只有 `body` 铺图（`fixed`/`cover`，定位区域永远是视口），`frame` 透明，
三栏各自只负责半透明遮罩 —— 拖任何一栏，图都不动一个像素。

### 玻璃遮罩改由滑块线性控制 + 右栏真磨砂

- 左右栏遮罩原取 `glassAlpha`，受「照片档地板 floor=0.7」约束（门禁要求 alpha ≥ 0.7），
  滑块几乎无手感、观感就是实色。改为 `alpha = 1 − 玻璃×可见度×1.35`（钳 [0.12,1]），
  浅色另有下限 0.45（浅色照片偏亮、深色正文对比不足）。
- 右栏补上与侧栏同款的真磨砂：`backdrop-filter` 挂 `::before`（挂本体会有 Backdrop Root
  与包含块两个坑），强度 3px（用户定稿：14px/8px 都嫌糊）。「开始」面板的引导区
  `[data-sidebar-right-guide]` 另挂一层同款。
- 入口卡片用不透明的 `layer-1` 纯色底（0.92），与磨砂背景形成层次。

### 对话列宽：插件不再覆盖

宿主的默认值是 `var(--dsh-chat-user-width, clamp(680px, 列宽×.64, 880px))` ——
不设该变量时宽度自适应、由宿主居中。插件此前一直覆盖它（从「对话宽度」输入框上线起），
由此引出过两次严重故障：

- 写成 `min(100%, N)`：容器宽度依赖该变量 → 百分比循环解析成 0 → **正文塌成一条竖排**；
- 写成 `calc(var(--dsh-conversation-column-width) − 176px)`：该变量 `inherits:false`，
  正文元素取不到 → 整条 calc 失效 → 同样塌。

本版起**默认不再覆盖**，宽度交还宿主（用户在设置里填的值由宿主偏好键生效）。
门禁 `test-chat-width` 的判据同步改为「不覆盖，或覆盖时必须合规」，并保留
「固定像素 = 拖不动」的负向判据。

### 底部色带改由 `_centerCol::after` 覆盖层承担

色带既要有整列宽、又要能盖住滚动到底部的内容 —— 这两件事原先都压在 `composerSeat` 的渐变上，
而它的宽度 = 内容列宽。把它设 `none` 后第二个职责也没了（滚动内容从输入框下方缝隙露出来），
把渐变改画在 `_centerCol` 背景上则盖不住内容（背景在内容之下）。
最终用 `_centerCol::after`（absolute、整列宽、z-index 1、pointer-events none、底部 170px 渐变）：
滚动内容在 0 层、`composerSeat` 是 z-index 9，覆盖层正好落在两者之间 ——
色带铺满整列、滚动内容被遮住、输入框不被压暗，三者同时成立。

### 上下文刻度预览卡：贴回刻度右侧

用户反馈点击/悬停左侧上下文刻度出现的预览卡跑到中间。实测它是 `xxx_preview`，
绝对定位在刻度容器 `xxx_frame`（宽 28）里；但还有一条同为 `!important` 的规则
`html nav[class*="_frame"] > [class*="_preview"] => translateX(calc(100% + 48px))` 把它又推走
（300 + 48 = 348px，正是实测的 `matrix(…,348,0)`）。用更高特异性的 `html body nav…` 覆盖为
`transform:none; left:32px`（刻度宽 28 + 4 间距），卡片回到刻度右侧。

### 顶栏：恢复实色 + tab 导航去掉底色

- 顶栏条（`_frame::before`）保持 **实色**：左段 `--zr-topbar-band: var(--zr-topbar-fill)`、
  右端收敛到 `--zr-btn-fill`（原生按钮区同色）。中间试过把它改成 rgba 半透明、再试整条透明，
  用户最终定稿：「顶栏还是改为之前的实色」。
- tab 导航（对话/轨迹/画廊…，宿主 `an3WzG_tabs`）不再被 `surfRule('[class*="_tabs"]')` 铺半透明底，
  只保留选中/悬停态（`_indicator`、`[aria-selected]`、`:hover`）—— 与「原版默认顶栏」一致。
### 其它

- 去掉侧栏/右栏在浅色下的 `text-shadow`（用户要求：可读性由遮罩底承担，不靠阴影）
- `!important` 基线 122 → 124：新增的两处都在刻度预览卡那条规则上（`left` 与 `transform`，
  两者都需压过宿主的 `!important`），已按棘轮门规矩写明理由并同步 `docs/engineering*.md`
- 清理了十几轮迭代遗留的大段过时注释（宽度段约 3KB、居中段 35 行）
### 收口

- `!important` 棘轮 122（基线 123，未升）
- 新增/更新用例：`test-rightbar-glass`（20 例）、`test-chat-width`（31 例）、
  `test-glass-layer-gate`（玻璃规则 3 条）、`verify-glass-floor` ⑦ 口径
- 契约：44 → 42 片段（移除 `_composerStack` / `_scrollBody`，新增 `_overlay` / `_markdown` /
  `_composerSeat` 等，逐条写明失效后果）
### 右栏白底 + 聊天不居中（真机反馈，宿主改名适配引入的两处回归）

用户实拍两处：① 右侧边栏打开后**白底**，与周围米色主题不搭；② 打开右栏后**中间聊天不居中**。
两处都出在改名适配「把片段放宽」的那一步，且都不报错。

**① 右栏白底**：玻璃模式那条规则原来把 pane 写死成宿主旧版那张纸 `rgb(240,241,234)`。
旧宿主的 pane 确实写死那个色，所以「同色降到 85%」当时是对的；新宿主改成了
`.tabHost:not(.float), .emptyTabHost{ background: var(--dsw-alias-bg-base) }`（跟着主题走），
此时再写字死白纸就等于给右栏强行刷一层比主题更亮的色 —— 用户那套自定义主题
`bg-base=#ebe5d5`，刷成 `#f0f1ea`，整块右栏白一截。
修法：两个明暗分支都取**当前主题的 bg-base**（`baseRgb`），与宿主完全同源。
这条规则此前长期是死的（旧片段 `_pane_` 在新宿主匹配不到），片段修好后才「复活」成白块。

**② 聊天不居中**：分隔条曾用「共有段」`ivider` 一条通吃主布局 `divider` 与 dock 内
`tabLayoutDivider`。但宿主里**还有两个**名字含 Divider 的元素：聊天流的 `runningDivider`
（宿主写的是 `position:absolute`）与工具面板的 `ioDivider`。我们那条
`[class*="ivider"]{position:relative}` 特异性 (0,1,1) 压过宿主的 (0,1,0)，
把 `runningDivider` 从 absolute 改成 relative —— absolute 脱离文档流、relative 不脱离，
聊天流里凭空多出占位，内容随之偏移。
修法：改成**显式两个片段** `[class*="_divider"],[class*="_tabLayoutDivider"]`，只认真正要接管的两条拖拽分隔条。

**这一轮教训**：改名适配的正确姿势是「片段取到命名的共有前缀」，但**共有前缀必须是语义边界**；
`ivider` 跨过了 `Divider` 与 `runningDivider` 的语义边界，于是把不相干的元素也吸了进来。
另外「长期失灵的规则被修好」这件事本身需要复核：它现在的宿主前提可能早就变了（本条 ① 正是如此）。

**验收**：新增 `scripts/test-rightbar-glass.mjs`（9 例）——玻璃 fixture 里 pane 底色必须等于
当前主题 bg-base、且不含旧的 `240,241,234`；分隔条两个片段必须命中 `divider`/`tabLayoutDivider`、
且**不命中** `runningDivider`/`ioDivider`；产物里不许再有宽泛的 `class*="ivider"`。
该用例做变异自证：把 `ZR_DIV` 改回 `ivider` 后「不命中 runningDivider」这条立刻红。

### PDF 选区被实色盖住（issue #5）

**现象**（用户 Rosilliang 报，DSH 0.3.0-rc.1 + 本插件 0.7.23）：在任意 PDF 里拖选文字，
选区变成一整块**不透明**实色块，下面的正文完全看不见；禁用插件后恢复成半透明、可读。

**根因**：`--dsw-alias-bg-document-selection` 在宿主那边的契约是**半透明覆盖层**，
明暗两态都定义成 `color-mix(in srgb, var(--dsw-static-blue-500) 40%, transparent)`
（app.asar 取证：`dsh-client-ui-theme/lib/client.js` 的 `body` 与 `body[data-ds-dark-theme]`）。
而 PDF 预览把页面画在 canvas 上，DOM 里只叠一层**文字透明**的选区层：

```css
/* dsh-client-ui-sidebar-documentpreview/lib/client.pdf.js */
.text ::selection{ background: var(--dsw-alias-bg-document-selection); color: #0000 }
```

`color:#0000` 意味着「选区里没有自己的字，靠底下画布透出来」。所以底一旦不透明，就等于
在正文上盖了一块实心板 —— **选中即失明**。

我们 12 套 × 明暗 = 24 个值全都是 6 位实色，而注入走 `importantDecls(tokens)` 的 `!important`，
压过宿主的值；自定义主题同样中招（`buildCustomTokens` 走 `applyGroup(shift)` 从 base 派生，
派生的仍是实色）。**这套环境里唯一改写这个 token 的就是本插件**。

**修法**：在 `applyTokens` 里、tokens 组装与其它归一化之后，统一重建这个 token
（`08-color.js` 的 `zrNormalizeDocumentSelection`）：取当前主题的品牌色，按宿主同一条契约
叠成 40% 覆盖层。内置 / 自定义 / autoDark 走同一条路，`!important` 与 `overrideTokens`
两条通道拿到的都是半透明值。品牌色缺失时**删掉这个 token**，让宿主那条半透明蓝生效 ——
永远好过我们写实色。

**为什么不直接给 24 个调色板值加 alpha**：那些实色本身就是「已经向页面底色混合过」的浅色，
再乘 40% 在浅色主题下几乎看不见（tide/light `#dce6eb` → 叠白底后基本等于白），
深色主题的值乘 40% 则是灰块。按品牌色重建才能既是半透明、又属于当前主题。

**为什么是 40%**：与宿主一致，且算过——白底黑字 PDF 上、24 组品牌色，被选区盖过的正文对比度
**最低 6.10:1、中位 7.59:1**；抬到 50% 时 `crt/dark` 掉到 4.23，所以不抬。

**同一类问题的排查（顺手做完了）**：把宿主所有「定义为含 transparent」的 alias token 都点了名
（共 5 个），另外四个 —— `card-tile-fill`(50%) / `label-shimmer`(30%) /
`onboarding-card-fill`(80%) / `onboarding-checkbox-border`(20%) —— 逐个核了消费方，
它们都叠在**我们自己的表面**上（文件卡片、shimmer 文字、引导卡与勾选框），
实色只是「把合成结果写死」，不会遮挡外部内容，因此**刻意保持实色**，不在这批改。

**验收**：新增 `scripts/test-document-selection.mjs`（18 例）——
① 真实注入 CSS 里该 token 必须是 `rgba(…,0.4)` 而不是 hex，且取自当前主题品牌色；
② 六个注入 fixture 全覆盖；③ 归一化语义（已是半透明不动 / 品牌色缺失删 token / 非 6 位 hex 也删）；
④ 24 组可读性地板 ≥ 4.5；⑤ **负向自证**：把归一化调用摘掉后，同一条注入路径拿到的是
`themes.mjs` 里那个实色 hex —— 证明这条门确实是靠归一化才绿的。
`npm test` exit 0 / 441 OK / 0 FAIL / 2 WARN；注入 CSS 六 fixture 重采。

## 0.7.24（2026-12-14）· 宿主改名适配 + PDF 选区半透明 + 右栏白底与分隔条收窄

### 宿主 CSS Module 改名适配

**为什么改**：DSH 把 CSS Module 的类名从「`_name_<hash>_<n>`」改成了「`<hash>_name`」。
我们一直靠 `[class*="_markdown_"]` 这类**子串**选择器认宿主，而旧子串里的**前后两个下划线**在新命名里不存在
——`GRA1Wq_markdown` 里既没有前导 `_markdown_`、也没有尾部下划线。后果是**静默失效**：
不报错、不白屏，界面上只是少一块东西（markdown 排版节奏与标题配色、分段标签透明化、
右栏玻璃、拖拽分隔条高亮全部不生效）。这是 0.7.22 就记下的债，本批结清。

**做法**：只去掉片段的**尾部下划线**，不重写选择器：

| 旧片段 | 新片段 | 为什么这样最省 |
|---|---|---|
| `_markdown_` | `_markdown` | 新名 `hash_markdown` 含 `_markdown`；旧名 `_markdown_hash_n` 也含 → 一个片段同时兼容新旧宿主 |
| `_tabs_` / `_indicator_` | `_tabs` / `_indicator` | 同上 |
| `_pane_` | `_pane` | 同上；额外加 `:not([class*="_paneBody"])`，因为新宿主多了内层 `_paneBody`，不排除会让内外两层各刷一遍底，玻璃模式下不透明度复合、底图被压两次 |
| `_emptyTabHost_` | `_emptyTabHost` | 同上 |
| `ivider_` | `ivider` | 同上（`_divider` 与 `_tabLayoutDivider` 的共有段仍成立） |

**总原则**：片段只取到命名里的**共有前缀**，不把分隔符写死。这样宿主下次再换命名风格时，
失效面从「整块样式」缩到「一个分隔符」。

共 48 处选择器（`src/20-tokens.js` 一个文件）+ 6 条契约条目 + 1 个门禁脚本（`verify-markdown-css.mjs`
把 `_markdown_` 写死了，不改它会在适配完成后假红）。

**验收**
- 真机（一次性 profile `zr-v24`，端口 14077，装的就是本仓构建）：
  `[class*="_markdown"]` 命中 **11** 处（首个 `GRA1Wq_markdown`，与 asar 里预测的一致）、
  `_tabs` 1、`_pane` 21、`_paneBody` 1、`_emptyTabHost` 1、`sessionRow` 3；
  并且规则**确实生效**——注入 `line-height:1.7`，实测段落 `14px × 1.7 = 23.8px` 吻合。
- `verify:host` 契约 39 片段 + 16 属性对账 PASS；`verify:host-drift` 从「缺失 10 条记账」
  收敛到 **4 条**（`--update-baseline` 把已修好的 6 条移除；剩下 4 条是 dsh-st 外部插件的类名）
- `verify:markdown-css` PASS（含「宿主侧 `hash_markdown h1{font:var(--dsw-font-markdown-h1)}`」这条反向确认）
- `verify:css-text` 六个 fixture 重采后逐字节一致；`npm test` **exit 0 / 440 OK / 0 FAIL / 2 WARN**
  （WARN 从 3 降到 2：`_markdown_` 改名那条告警消失了）
- `!important` 棘轮仍 121

**未做**：`visual/current` 9 张截图与 `visual/css-current` 运行时快照仍是 0.7.20 采集。
它们按 `docs/official-requirements.md` §2b 属「真机手工采集」，不在 `verify:all` 硬判据里；
本批以「真机 DOM 命中 + 计算样式吻合」替代，并在下批发版前重采。

## 0.7.23（2026-12-14）· issue #3 / #4 修订（对话列宽 + 会话选中态）

两条都来自用户在这个仓库上提的 issue（#3 拖不动、#4 认不出当前会话；#2 是 #4 的重复）。
两条的共同点：**都不报错**——界面只是「拖不动」和「看着没选中」，静态门、渲染冒烟、
像素度量全都不响。所以两条的修法都先补一条**能红的判据**，再改代码。

### #3 对话列宽：改走宿主自己的偏好通道，删掉 `!important` 的样式表注入

**为什么改**：真机现象是「鼠标移到对话列右缘，光标变 `col-resize`，但按住拖不动」。
根因是**优先级打架**而不是拖拽逻辑坏了：宿主 `dsh-client-ui-conversation` 的拖动
（`onDrag` / `publishWidths`）写的是**内联** `--dsh-chat-user-width`，而插件用一条
`[style*="--dsh-conversation-column-width"]{… !important}` 的样式表规则去盖同一个变量。
按 CSS 层叠，样式表的 `!important` **赢过内联的非 `!important`**，于是宿主每写一次就被
压回 920px —— 表现就是「跟手但回弹」。查过宿主全部 `.css` / `.js`：宿主侧对这个属性
**从未**用过 `!important`，所以这条 `!important` 没解决任何真实冲突，只制造了
「用户的直接操作赢不过插件默认值」这一种新冲突。

**做法**：不再碰那个变量，只写**宿主自己的**偏好键
`localStorage['dsh.conversation.contentWidth']`——宿主本来就有一整套机制：
`readWidthPreference()` 读它、`resolveContentWidth()` 按它算、`onCommit` 在拖动结束时落盘。
插件这一侧：
- 面板提交 = 写宿主键（空 = 删键，交还宿主的自适应公式）；拖动改的是同一个键，
  所以「拖完面板里的数字也跟着变」；
- 宿主键有值就以它为准（**插件不覆盖用户拖出来的值**）；宿主键没有、插件自己那份有值
  （换 origin / 清过站点数据后由偏好镜像带回）才补写；
- 改完立刻生效靠**写内联**（宿主只在容器尺寸变化时重算），公式与宿主逐字一致
  `min(max(w,640), max(640, 列宽−176))`，写的是内联、不带 `!important` —— 拖动时后写者赢，
  两边不会再互相压。
- 顺带修掉一个**口径自相矛盾**：`CHANGELOG 0.6.21` 写「留空 = 自适应（完全不注入规则）」，
  而面板文案写「留空 = 默认 920px」，代码跟的是后者（`chatWidth` 默认 0 → 三元永远落到 920）。
  现在两者统一成「留空 = 跟随宿主自适应」，8 种语言的提示同步改。

**验收**：`scripts/test-chat-width.mjs`（32 例）。负向三条是重点：注入 CSS 里**不许再出现**
`--dsh-chat-user-width`、产物里**不许有**该变量的 `!important` 声明、且这条判据自带
「旧写法仍能被识别」的自证。正向覆盖：宿主键优先 / 缺失时补写 / 清空即删键并摘残留内联 /
四条夹取边界（1400 列放下 800 原样、700 列把 1600 夹到 640、低于下限 300 夹到 640、
超上限 1900 按列宽收窄到 1824）/ 容器没量到宽不动手 / `localStorage` 抛异常不炸。

### #4 侧栏「当前会话」：加一条不依赖底色的信号

**为什么改**：宿主的 `.sessionRow:hover` 与 `.sessionRow.selected` 用的是**同一个** token
（`--dsw-alias-interactive-bg-hover`），选中态**天生不可能**靠底色区别于悬停。而该 token
对本插件 24 组主题（12 套 × 明暗）的侧栏底色只有 **1.00–1.20:1，0/24** 达到 WCAG 非文字
组件 3:1 门槛（按 `applySurfaceFills` 的真实算式复算，即侧栏底 = 4% label-primary + 96% bg-base）。
更糟的是插件里唯一那条会话行规则在**玻璃分支**里，而玻璃分支要求 `sidebarGlass > 0`
**且**有底图（两处早返回），**默认配置下是零覆盖**——这不是新需求，是 0.7.12 给分段控件
修过同一类问题（改成品牌色下划线 + 字重）之后的漏网点。

**做法**：沿用同思路，加两条都不依赖底色的信号：
- 左缘 **3px 品牌色竖条**：`--dsw-alias-brand-primary` 对侧栏底 **24/24 ≥ 3:1**
  （最低 3.78:1「卓尔 深色」，最高 15.38:1），足以独立承担门槛；
- 标题 **600 字重**：给色觉障碍下的第二信号。
- ⚠️ 用 `box-shadow: inset` 画，**不用 `::before` 竖条**：宿主拖拽排序的插入标记恰恰复用了
  `.sessionRow.dropBefore::before` / `.dropAfter::after`，抢伪元素会把排序提示弄丢；
  inset 阴影还不需要新增 `position:relative` 定位上下文。选择器并联
  `:is([class*="selected"],[aria-selected="true"])`（类名换哈希时靠 `aria-selected` 兜底）。
- 这条落在 `extraCssFor()`（本来就在注入的 tokens 表里），所以**默认态就有覆盖**，
  且被 `verify:css-text` 的逐字节快照看住。

**验收**：`scripts/test-session-selected.mjs`（23 例）。① 用仓库自己那道门的注入路径，
**默认 fixture**（glass 0 + 主题底纹）里必须抓到竖条与字重——这正是原缺陷的漏网点；
② 四个有底图的 fixture（含玻璃两态）也必须有；③ 负向：不许对会话行用 `::before`/`::after`、
选中行规则里不许再有 `background-color`；④ **24 组现算**竖条 ≥ 3:1 全部达标、最低 ≥ 3.7
（余量档，防「刚好卡线」）；⑤ 契约三件套（`sessionRow` / `selected` / `title`）必须登记且
无 TODO 占位。另做了**变异自证**：把竖条规则从 `src` 删掉、重建产物后该用例确实 exit 1。

**第二轮（同日真机反馈「竖条有了，但底色不明显」）**：只有竖条 + 字重时，整行的面积感没变，
扫视列表仍然偏弱——所以补第三信号**品牌底染**。两个实现约束决定了它必须用内阴影：
玻璃模式会给同一个元素写 `background-color:transparent !important; background-image:…`，
在那里改底色要么被压掉、要么把底图盖死；内阴影画在背景之上、内容之下，两种模式都生效。
强度 28% 是扫出来的：对 24 组主题取 24%–30%，28% 是「标题文字对底染仍 ≥ 4.5」的最大值
（最低 4.62；30% 时 crt/dark 掉到 4.33），此时选中行对未选中行的对比中位 **1.57**（最低 1.35），
而宿主原本只有约 1.05。同时留一条降级声明：不支持 `color-mix` 的老引擎用中性 18% 灰染。
用例从 23 例扩到 **32 例**，新增的断言把这次标定钉死：底染必须是 28%、必须先降级后增强、
竖条必须排在底染之前（先画的在上，不被底染糊掉），并**按真实色值复算**「选中 ≥ 1.30」与
「标题 ≥ 4.5」两条地板——以后改主题或改强度，越过任一条都会红。

### 门禁与体积

`npm test` 全量 **exit 0**（440 条 OK / 3 条 WARN / 0 FAIL，68 步；3 条 WARN 都是宿主侧已知项）。
`!important` 棘轮 **123 → 121**（净减 2：删掉那条样式表注入）。条数没变、体积 972 KB
（预算 1050 KB）；注入 CSS 六个 fixture 全部重采（`verify:css-text --update`）、文案快照
zh/en 329 条重采（`verify:text --update`）。契约里 `sessionRow`/`selected` 的 `usedFor`
按新用途改写、新增 `title` 一条，宿主指纹按本机 asar 重记（`verify:host --mark`）。
**未动 `package.json` 版本号与 `PVERSION`**（按发版纪律攒批）；`verify:css-snapshot` 的
`visual/css-current` 是**真机采集项**，属发布前手工清单，本轮未重采（它是人工对照、不做 CI 判据）。

## 0.7.22（2026-12-13）· 火山引擎兼容：工具参数改成标准 JSON Schema

**为什么改**：真机上「火山引擎」模型**每一轮**都起不来，400 只报一句
`tools.144.function.parameters must be a JSON Schema of type object`，看起来像模型供应商的配置错，
实际是本插件的工具定义不合规。取证：失败会话的 `request/header` 里 145 个工具、其余 144 个的
`parameters` 都是 `{type:'object',properties:…}`，只有 `zhuoer_theme_generate` 是裸属性映射
（`style` / `texture` 上带 `required: true`，没有顶层 `type`）。

**为什么只有火山引擎炸**：宿主把 `ToolSchema.parameters`（类型就是 `Record<string, unknown>`）原样
透传给模型适配层，方言 → JSON Schema 的归一化只在 `@deepseek-ai/dsh-tools` 的 `defineTool` 里发生；
本插件为了不依赖那个包走裸注册，于是方言原样进了请求体。DeepSeek 官方接口对这种形态是容忍的，
火山引擎 Ark 严格校验，一个工具不合规就把**整个请求**连同其余 144 个工具一起拒掉——所以表现成
「换个模型就整轮失效」，而不是「这个工具调不动」。

**改了什么**
- `theme-tool.js` 新增导出纯函数 `parametersSchema(properties)`：属性级 `required: true` 提升为
  顶层 `required: [...]`，并补上 `type: 'object'`；注册时用 `parameters: parametersSchema({…})`。
- `scripts/test-chat-tool.mjs` 第 7 组回归：断言 `parameters.type === 'object'`、`style` / `texture`
  在顶层 `required` 数组里、属性节点不再带 `required`、`parametersSchema` 的空/混合两种输入。
- `docs/engineering.md` §宿主契约 记下这条口径：**工具参数必须自己归一化成标准 JSON Schema**。

**同一批的门禁卫生**（不修就发不出去，且都是「本机红、CI 绿」那类）
- `contracts/host-drift-baseline.json`：本机 DSH 升级后宿主改了 CSS Module 类名，`_pane_` /
  `_tabs_` / `_indicator_` / `_emptyTabHost_` / `_markdown_` / `ivider_` 六个片段消失，
  按 drift 门的设计逐条记账（每条带原因），不是把门关掉。
- `scripts/verify-markdown-css.mjs`：同一处缺失不再被 drift 门与本门各报一次——已记账的
  `_markdown_` 缺失降级为 WARN，**未记账的仍是 FAIL**，宿主侧 h1 容器断言在有片段时照旧生效。
- `scripts/test-pure-functions.mjs`：`zrProfileFromEnv(null)` 断言前先摘掉本机真实的
  `DSH_PROFILE`。实现里 null 会兜底读 `process.env`，于是在宿主（`DSH_PROFILE=desktop`）里跑
  拿到 'desktop'、在 CI 上却通过——同一条断言两种结果，问题在测试没隔离环境。
- `scripts/verify-token-contract.mjs` 与 `scripts/token-surface.mjs`：宿主升级新增的三个 alias
  （`--dsw-alias-appearance-selected-fill` / `-selected-border`、`--dsw-alias-bg-presentation-stage`）
  两道门都按宿主定义处逐条核对后登记理由——`selected-fill` 指向的
  `--dsw-alias-button-ghost-active-fill` 我们本来就在建模，着色自动跟随；另两个是宿主写死的
  `--dsw-static-neutral-*` 静态色，建模也改不了，留给 0.7.23 评估是否接管。

**教训**：宿主的 `ToolSchema.parameters` 是 `Record<string, unknown>`，**没有运行时校验**兜底；
「官方接口能跑」不等于「schema 合规」——换一个严格的 OpenAI 兼容供应商，缺 `type: 'object'`
会让整轮 400，且错误信息里只给工具下标，不给工具名。

**已知问题（本版不修，已记账）**：本机 DSH 升级后宿主 CSS Module 类名从「语义名_哈希」改成
「哈希_语义名」（例如 `_095geW_indicator`、`qBtc6G_emptyTabHost`），`_pane_` / `_tabs_` /
`_indicator_` / `_emptyTabHost_` / `_markdown_` / `ivider_` 六个片段不再出现——右栏玻璃、分段标签、
滑块与 markdown 局部样式会静默失效。`verify-host-drift` 已按设计把这六条记进
`contracts/host-drift-baseline.json`（逐条带原因），选择器适配与注入 CSS / 视觉基线重采留
**0.7.23**：本版只修工具 schema，不把视觉改动混进来。

## 0.7.21（2026-12-11）· 全面审计修订 + i18n 紧凑格式优化

**为什么改**：对插件做了一次全面审计（报告是本机台账，不入库），发现七类问题：速率限制缺失、
类型文档不足、空 catch 无门禁、i18n 与客户端体积无预算、编辑器配置不统一。同时 i18n 占客户端
体积 31%（302 KB / 970 KB），按语言拆包受限于运行时切换无法实施，改为紧凑格式（并行数组）。

**审计修订（批 A–G）**
- **gen-theme 速率限制**：5 秒滑动窗口，防同源脚本高频烧模型额度（`index.js`）。
- **JSDoc 类型文档化**：`ZrPref`（40+ 字段）、`ZrCustomSpec` / `ZrCustomBg`（自定义主题结构）。
- **.editorconfig**：统一编辑器设置（2 空格、UTF-8、LF、trim trailing whitespace）。
- **空 catch 棘轮门禁**：257 处基线，只减不增（`verify-catch-audit.mjs`）。
- **i18n 体积门禁**：200 KB 基线（`verify-i18n-budget.mjs`）。
- **客户端体积门禁**：1050 KB 基线（`verify-client-budget.mjs`）。

**i18n 紧凑格式优化**
- 从嵌套对象改为并行数组（`I18N_KEYS` + `I18N_ZH` / `I18N_EN` / ...）。
- `src/05-i18n.js` 从 302 KB 降到 176 KB（省 42%）。
- `client.js` 从 1096 KB 降到 970 KB（省 126 KB）。
- `sync-i18n.mjs` / `verify-keys.mjs` 适配紧凑格式。

**测试基础设施**
- 纯函数测试套件（21 项，`node:test`）。
- gen-theme 速率限制测试（9 项断言）。
- 所有门禁通过，无回归。

## 未发布（2026-12-08）· 发版纪律补一条实测口径

**为什么改**：0.7.20 发版时，CI 在 12:04:52Z 就打印了 `+ dsh-zhuoer-theme@0.7.20`，而 npm 到
12:17:09Z 才真正可读 —— 中间那 12 分钟里精确版本端点一直 404、`dist-tags` 还指上一版。当时那条
判断链（「三条判据未齐 → 可能是 2FA 待批 → 考虑回滚市场索引」）是错的，差点把一次成功的发布
当成失败处置；真正的原因只是 npm 侧的处理期。

- `docs/engineering*.md` 的「发布后核对」补到**四条判据**：精确版本端点 200 / `time[<version>]`
  已有时间戳 / `_npmUser` 是 `GitHub Actions` 且带 `slsa.dev/provenance/v1` / `dist.shasum`
  与 CI 日志里的 `npm notice shasum` 一致。
- 写明那 12 分钟是**处理期**，既不是 2FA 待批也不是 CDN 缓存：正确动作是等；15 分钟内没齐也
  别碰 tag、市场索引或 README 版本串。
- 附复核方式：npmmirror 基本同期跟上，用本机默认 registry 跑 `npm view <包名> version` 就能
  验「装机侧能不能读到」。

## 0.7.20（2026-12-08）· UI/UX 反哺修订（批 A–H）

> 本版同时包含 2026-12-07 那批「借鉴/反哺报告改为本地留存，不再入库」（见下一节）——
> 它提交在 0.7.19 之后，此前一直挂着「未发布」。

**为什么改**：用 UI/UX Pro Max 规则集审了一轮（报告是本机台账，不入库），结论是骨架已高于插件通用
建议，缺口集中在四处「说了但没做全」：**口径**（README 与门禁把 1569 组整体写成 ≥4.5，实际有 37 组
宿主组件文字按 3.3 放行）、**模态完整性**（速选声明了 `aria-modal` 却没有 Tab 环、关闭不归还焦点）、
**命中区**（44px 兜底只认 `button`，而滑杆与色板是原生 `<input>`，勾上也不生效）、**刻度门的扫描面**
（全仓的 10px 恰好都落在它不扫的两个分片里）。八批按「先改说法、再改行为、最后改颜色」排，
凡行为应不变的改动都做 A/B，机制类改动补「删掉调用点就变红」的负向自证。

**口径（批 A / C）**
- README 中英与 `verify:contrast` 末行：不再把 1569 组整体写成 ≥4.5，按真实地板描述；
  `docs/engineering*.md` 的「43 步 / 61 个测试文件」校正为 **46 / 63**（同日补的 a11y 用例 +1）。
- 宿主组件面地板 **3.3 → 4.5**：12 套内置主题把四族墨色（推荐徽标 9 组 / 业务 chip 9 / 成功条 12 /
  警告条次级文字 7）按各自色相压深或提亮，共 37 个 token（`themes.mjs`），实测最低 **4.51:1**。
- 新增机制层 `zrNormalizeHostChips`（`08-color.js`，注入路径调用）：**自定义主题**与将来新增的主题
  按锚点现算时会掉到 4:1 以下，由它兜住。A/B：24 组内置主题 token 改动 **0**；一条亮绿锚点的自定义
  主题成功条 **2.04 → 4.53**。配对清单收敛成一份（`ZR_HOST_CHIP_PAIRS`），门禁直接引用，不再两边各写。
- 台账 1569 组按新实测重采，只升不降。

**可访问性（批 B / D / E）**
- 速选弹层复用编辑器的 `useModalA11y`：打开即聚焦、Tab 在面板内循环、Esc 关闭、卸载时归还焦点；
  搜索框补 `:focus-visible`（此前 `outline:none` 且无替代，WCAG 2.4.7）。
- 胶囊单选组补齐 ARIA radio 的键盘约定：右/下 +1、左/上 −1（两端环回）、Home/End、roving tabindex；
  映射抽成纯函数 `zrPillsNextIndex`，并删掉与实现相反的那句过期注释。
- 44px 点击区兜底扩到 `input[type="range"]` / `input[type="color"]`：此前只认 button / [role=button] /
  a[href] / `_btn` 类，勾上「44px 点击区」后滑杆仍是 16px 高、色板仍是 26×22。
- 控件边界改用 `label-tertiary`（1.4.11 要求 ≥3:1）：`border-l2` 对底色实测只有 1.14–1.42，输入框 /
  下拉 / 色板 / 速选搜索框几乎没有边界。**不抬 `border-l2` 本身** —— 它是宿主整套细线语言，
  抬到 3:1 会把整个界面变成边框画布。

**界面与体积（批 F / G / H）**
- 10px 字号清零（键帽提示、色卡标签与十六进制、实时状态 chip / 项目徽章 → 11px）；刻度门扫描面从
  4 个分片扩到 **7 个**（补 14 / 18 / 25），并修掉它把 `border-radius:50%` 当成裸 px 去比圆角刻度的
  解析漏洞（纳 14-live-state 时踩到，否则每轮都会假红一次）。
- 速选遮罩 32% → 42%；浮层阴影改用 `var(--dsw-elevation-prominent)`，不再写死 rgba。
- 体积门在 95%（1,092,500 B）提前 WARN：还能发布，但下个功能该先算体积账。

**验收**：`verify:all` 全量 **exit 0**（73 条 OK / 3 条 WARN：体积 97.6%、纹理已知负债 1、词典未用键 164，
含 `verify:syntax` / `verify:faults` / `verify:pack`）；其中对比度 1569 组无回退、组件面 ≥4.5、控件边界 ≥3；
CSS 文本 6 场景逐字节、csssnap 两态各 **78,744 B** 逐字节；刻度门 7 文件 311 值；体积 **1,122,124 B**
（余量 27,876）。`scripts/test-a11y.mjs` 新增（方向键映射 14 条 + 接线断言 9 条，其中 5 条做过变异自证）。

## 未发布（2026-12-07）· 借鉴 / 反哺报告改为本地留存，不再入库

**为什么改**：`docs/` 下的借鉴报告与反哺报告是写作过程的台账，不是插件运行时、也不参与任何门禁
（既不在 npm 包的 `files` 白名单里，也没有任何 `verify:*` 依赖它们）。把它们留在公开仓库里只会让
评审记录与工程文档混在同一目录，并持续增加 diff 噪音。约定：这两类报告只在本机留存，
仓库只保留被 README 或门禁引用的工程文档。

- 移出仓库（`git rm --cached`，本地文件原样保留）：5 份借鉴报告（`report-*-borrowing-*.md`）
  与 3 份反哺报告（`feedback-*.md`）。
- `.gitignore` 加两条规则，此后新写的同类报告默认不入库。
- 指向这些报告的 Markdown 链接改为纯文字引用：`CHANGELOG.md` 3 处、`docs/backlog.md` 5 处、
  `docs/official-alignment-2026-11-30.md` 6 处、`docs/review-2026-12-02.md` 1 处；
  `docs/engineering*.md` 的目录树不再列出它们。

## 0.7.19（2026-12-07）· 全量审计修订（批 1–6）

**为什么改**：2026-12-07 的全量审计给出 77/100，问题不集中在单点，而是「文档口径、编辑器状态、
构建完整性、测试/CI、安全边界、结构可维护性」六条线各自有洞。六批全部落地；凡行为应当不变的
改动都用可观察输出做 A/B，安全与状态机改动补回归用例——不以「看起来对」收口。

**安全（批 5）**
- user-image 上传的 SVG 复用 `zrValidateSvg`：带 `script` 直接 400 且不落盘；SVG 响应补
  `CSP default-src 'none'; sandbox` 与 `nosniff`。
- `sendJson`/`sendEmpty` 统一 `x-content-type-options: nosniff`。
- `generateThemeSpec` 加 `Promise.race` 硬超时（默认 60 s，`code=timeout`），端点回 504，
  此前上游挂死会一直占着请求。挂死流用例已进 `test-gen-retry`。

**编辑器状态机（批 2）**
- 新建/复制/预设改为 draft-only：只有「保存」才写 `customThemes`，取消即丢弃。
- `writePref` 返回 `{ok,error}`，失败走 8 语文案（此前静默失败，用户以为已保存）。
- 取消还原首次模式；`draftRef` 对账异步回写；`applyTokens` 外层异常写 DOM 标记。

**构建与测试（批 3/4）**
- 剥注释器改词界判定：补 `return /.../`、`xreturn / y`、`a.in / 2` 三类构造，19 条断言。
- 分片拼接补行尾换行与 `#region` 锚点行映射，`client.js` 行号仍等于 `src/` 行号。
- 新增 `verify:pack`（70 文件快照）、`verify:test-manifest`（脚本接线与断言计数）、
  `verify:budget`（client.js ≤ 1,150,000 B）；`test-routes` 改独立 `DSH_HOME` 并断言
  31 条路由；CI 矩阵 ubuntu+windows × node 22/24；`coverage:src` 接入。

**结构与性能（批 6）**
- `apply` 实体从 22-editor 抽到 `23-runtime.js`（22 只留薄接线；实体横跨 25/26、由 30 收口，
  分片序必须排在 25/26 之前）。
- `applyTokens` 不做四段硬拆，只抽两块边界干净的：`zrCommitCss`（样式写入 + extra 表接管）
  与 `zrDiagProbe`（shadow 注入 + report 采样）；1,244 → 1,034 行，局部变量 149 → 110。
- 诊断采样收进 `zrDebug()`；底图探针按 URL 去重；IndexedDB 预载改 `getAllKeys` → 按引用
  `idbGetMany`；关底图即断开 `MutationObserver`；编辑器宽度首帧缓存。

**验收**：`npm test` 与 `verify:all` 均 exit 0；注入 CSS 6 个场景 + `plugin-{light,dark}.css`
与基线逐字节一致（token 代码重构未改变输出，故不重采 CSS 基线）；`client.js` 1,119,232 B
（预算余量 30,768，23 分片）；真机一次性 profile 复核设置面板/编辑器抽屉/快捷导航/token 覆盖，
开调试闸门后探针 24 条上报、失败 0。未做的三项（`applyTokens` 四段硬拆、i18n 六语生成、
CHANGELOG 瘦身）理由见 `docs/audit-2026-12-07.md` §11。

## 0.7.18（2026-12-06）· 反色小面板的文字看不清（tooltip / toast）

**现象**：侧栏会话行把鼠标移到「归档」图标上，弹出的提示气泡「文字和底色对比太弱，看不清楚」（用户实测）。
最初只按 token 对比度查，浅色复现后才发现是**两层**问题叠在一起：一层是玻璃面规则的类名撞车（主因，浅色致命），
一层是反色 token 的字底分叉（次因，深色致命）。

**主因：玻璃面规则命中了提示气泡。** 宿主的提示气泡与聊天气泡共用 `_bubble` 类名前缀：

- `._bubble_gm1ra_1` —— 提示气泡（`role="tooltip"`，`background: var(--dsw-alias-tooltip-bg)`、`color: var(--dsw-alias-tooltip-label)`）
- `._bubble_1sgyj_1` —— 聊天消息气泡（`background: var(--dsw-specific-bubble)`）

插件为了让聊天气泡透出底图，写了一条 `html [class*="_bubble"]{background-color:transparent !important; background-image:…}`。
`[class*="_bubble"]` 把**提示气泡也一起接管**了：底色被换成「半透明底色 + 底图」，字仍是 `tooltip-label`。
深色主题里这层半透明底还是深的，白字勉强压得住；**浅色主题里底色变浅，白字直接浮在侧栏上**
（2026-12-06 用户浅色截图取证：气泡区域没有底色，白字笔画只有 ~180 亮度，等于 1.4:1）。
修法：`[class*="_bubble"]:not([role="tooltip"])`——按 role 排除，聊天气泡不受影响。

**次因：反色 token 的字与底分叉。** 宿主的提示气泡与 toast 是「跟正文相反的深色小面板」，
底跟着底色平移、字却抄自主题源，两边一旦分叉就整片读不出。

**取证**（app.asar 里的宿主 CSS，不是猜的）：

- `[role="tooltip"] { background: var(--dsw-alias-tooltip-bg); color: var(--dsw-alias-tooltip-label) }`
- `._key_ { background: var(--dsw-alias-tooltip-key-bg) }` —— 同一块底上的快捷键小块
- `._toast_ { background: var(--dsw-alias-toast-bg); color: var(--dsw-alias-toast-label) }`，动作按钮 `color: var(--dsw-alias-toast-action)`

`12-theme-derive.js` 的 `ANCHOR_GROUPS` 把 `--dsw-alias-tooltip-bg` 放进「跟着底色走」那一组，
而 `--dsw-alias-tooltip-label` **不在任何地板表里**（注释写的是「跟的是 tooltip-bg」，但没有一条门量过它）。
于是 9/12 套深色主题把 tooltip 字写成了浅色主题的墨色：

| 主题/态 | 字 on 底 | 比值 |
| --- | --- | --- |
| rose/dark | #3f2224 on #333140 | 1.13:1 |
| miami/dark | #3c0a24 on #2e293a | 1.19:1 |
| crt/dark | #111111 on #232423 | 1.21:1 |
| dash/dark（用户当前主题的 base） | #1a1210 on #352b28 | 1.34:1 |
| absolutely/dark | #241f1b on #363634 | 1.35:1 |

顺带扫出两处同源问题：**键帽** 20/24 套只有 1.0–1.3:1（浅色主题把给浅底配的浅色键帽放到了深气泡上）、
**浅色主题的 toast 动作** 1.17–1.30:1（深色动作字压在反色的深 toast 上，如 dash/light #8a512c on #625244 = 1.17）。

**修法**：不写回 `themes.mjs` 的九张表——自定义主题会按 base 再抄一遍，抄了就再断。
新增 `08-color.js` 的 `zrNormalizeInverseSurfaces()`，在注入前（与语义色阶梯同一位置）把三对钉到 4.5:1：

1. 原色已达标 → 一个字节都不动（保住每套主题自己的暖/冷调）；
2. 不达标 → 先用该主题的 `label-primary`（它本来就是「反色面上的字」）；
3. 还不达标 → **保色相**抬/压明度（不换成纯白纯黑，免得所有主题的提示都长一个样）。

键帽单独一条：塌了要改**键帽底**、不能改字——第一版改字把已经合格的「字对底」又破坏了一次
（浅色主题实测 6.57 → 1.67，当场回退）。

**门禁**：`verify:contrast` 新增 **7 对**（反色面 4 + 悬停卡 3）×（内置 24 态 + 预设 12×3 base×2 态），台账 **897 → 1569 组**，
并补一条接线断言（函数在但没接进注入路径 = 红）——这是「语义色阶梯」那条教训的直接复用。
`verify:css-text` 加一条**类名撞车哨兵**：凡是以 `_bubble` 起头的选择器必须排除 `[role="tooltip"]`，
否则判红——这条是用户浅色复现后才能写出来的，它锁住的是「玻璃规则别再去接管提示气泡」这件事本身，
而不是某个具体色值。`verify:css-snapshot` 把四个反色 token 归入「注入时现算」白名单并按归一化真值对账，基线按真实实现重采。

**影响面**：内置 12 套 ×2 态、预设 12 套 ×3 base ×2 态全部 ≥ 4.5:1；键帽与 toast 动作一并修好。
用户当前自定义主题「墨韵宣纸」（base=dash）的 tooltip 字由 #1a1210 变为 #ece6da（1.30 → 11.2:1）。
对照图：深色 `docs/images/tooltip-contrast-2026-12-06.png`、浅色 `docs/images/tooltip-contrast-light-2026-12-06.png`（同一份宿主 CSS 规则，只换 token / 规则）。

**同日第二轮：悬停卡三档文字也抬到 4.5:1。** 悬停卡是**普通面**（浅色主题里就是最浅那张卡），
旧地板表只量 `bg-base` 上的字，量不到卡面。实测第三档（时间戳/角标）**20/24 态不达标**：
浅色最差 2.77（zhuoer/light `#908b83` on `#ebe8e3`）、深色 3.38（zhuoer/dark `#72727b` on `#1f2126`），
第二档 zhuoer/light 4.46 也差一点。新增 `zrNormalizeHovercardInk()`：**分档定目标**（primary ≥4.5、
secondary ≥5.5、tertiary ≥4.6），**保色相抬/压明度**而不是拿 `label-primary` 兜底——后者会让三档塌成同一个字色。
为什么不是统一 4.5：先按 4.5 统一处理过一版，结果浅色下 secondary 4.46→4.52、tertiary 2.77→4.52，
两档几乎同色、层次丢了（用户当场指出）。现在 zhuoer/light 是 8.97 / 5.50 / 4.60 三档，差距看得见。
门禁里同时钉「层次」：当两档**都是引擎抬上来的**时，要求 secondary − tertiary ≥ 0.4；
主题原本就把 tertiary 定得比 secondary 强的那些组合（vintage-paper 系预设）不硬掰——引擎只抬不压。

修这一条时顺带抓到抬亮函数的一个端点写反：`zrLiftInk` 的二分初值写成 `lo=原色 / hi=0`，
压暗方向每轮都往更黑走，最后把文字推成**纯黑**（比值达标、层次塌掉）。修正后
zhuoer/light 的 secondary/tertiary 是 `#6d6860` / `#6d6861`（4.52:1），不再是没描述的黑。
台账里有 4 处 `vintage-paper/light` 预设的 toast 动作从 20.5:1 变成 4.5x —— 原来那个 20.5 就是纯黑，
属于**有意改动**，已按台账流程重采并在提交信息里说明。

**顺带扫了、这次没动的**（同一轮排查的真实产出，避免下一轮重扫）：

- **悬停卡第三档文字**：已在同日第二轮抬到 4.5:1（见上），不再是缺口。
- 语义色阶梯（警告条 / 推荐徽标 / 规划 chip）此前已由 `zrNormalizeSemanticLadder` 兜住，本次按宿主真实 CSS 配对复核**无新缺口**。
- 按键帽 / toast 动作的同类扫描口径已并入 `verify:contrast`，以后这两族塌了会直接判红，不用等用户报。

## 0.7.17（2026-12-03）· 全仓语法现代化 + 审计修订

本版两批：①全仓语法现代化与重复样板收敛（只改写法，输出逐字节不变）；
②2026-12-03 全量审计（8.5/10）后的四条修订。版本号在此刻一次升到位。

**一、重构（只改写法，输出逐字节不变）**：23 个源文件 + 构建产物，净 −216 行。
抽公共 helper 消除重复样板（`zrPost`/`zrParseRgba`/`idbTx`/`paletteNearest`/`zrFinishTokens`/
`sendJson`/`sendEmpty`/`zrRegisterSlot`/`zrErrSlice` 等 20 余处），`var` 208 → 12
（残留 1 处被测试正则钉住 + 11 处在「旧实现」块注释里），`forEach(function)` 68 → 0。
等价性不是靠眼睛看的：从 `HEAD~1` 取重构前的 `client.js` 与新版对拍 **682 例**
（derive 区 230 + 颜色/autoslot/mergePref 452），输出逐字节相同；注入 CSS 与 6 组基线一致。

重构里试过又**回退**的一处：data URL→Blob 曾改成 `Uint8Array.from(bin, cb)`，实测 3 MB 图
19.7 → 613 ms（慢 30 倍，同步阻塞启动预载），已改回手写字节循环。写法更「现代」不等于更好。

**二、审计修订（2026-12-03 全量审计，8.5/10）**：

- **P2 断线检测整条功能静默失效**：`14-live-state.js` 原来写
  `ctx.connection || ctx.get('connection')`，而 `ctx.<service>` 未 inject 时直接访问会抛、
  `||` 在左值抛错时根本不求值右侧 —— 回退分支是死代码，`conn` 恒为 undefined，
  「断线虚线」从未生效过。改成两段式（先 `ctx.get`，空再 try 属性），与 `index.js` 同一套写法。
- **P2 两道元门未接线**：`test-scan.mjs`（扫描器自检）与 `test-chat-tool.mjs` 一直存在但不在
  `npm test` 链里 —— 扫描器是整套扫描型门的地基，它坏了门就会假绿。已放到 `npm test` 最前面。
  （另两个未接线的脚本是**有意排除**：`verify-shortcut-claim` 需真机、`check-i18n-length`
  是诊断报告不设退出码。）
- **P3 profile 名放行 `.` / `..`**：能过字符白名单，但会让 `profiles/<name>` 折叠成上一级目录。
  已排除，并补两条断言锁住。
- **P3 首拉兜底定时器不回收**：4 秒的 `zrPullSettleTimer` 不在 dispose 链里，卸载后仍会触发
  一次镜像写入。已存模块变量并在 dispose 里 `clearTimeout`。

## 0.7.16（2026-12-03）· 文案对齐 + 队列提示线独立开关

本版两笔：把面板/README 的说明追平实现（权限四档描边、项目标签、开关数），
以及把队列提示线从「运行态呼吸」里拆出来、成为第 6 个独立开关。只改文案与开关，不动数据格式。

**队列提示线拆成独立开关**：原来它跟「运行态呼吸」共用一个开关（同属「有活动」），
用户问「没有开关吗」后拆开——现在「状态联动」是 **6 个开关**：运行态呼吸、队列提示线、权限提示、
上下文压力、项目标记、计划/目标/团队。`liveQueue` 默认 true，老存档按 `liveState` 迁移。



这轮功能改得快，面板上的三处说明和 README 的「功能一览」还停在旧版：
- 权限：仍写「自动/全放时出现琥珀圆点」，实际已改成四档**输入框描边**（绿/无/琥珀/红）；
- 项目：仍写「形状徽标 + 2 字缩略」，实际是**工作区名 + 色边框**；
- 运行态呼吸：只说底纹起伏，没提队列线也归这个开关；
- README「功能一览」那一行还写着「上沿 1px 发丝线」和「三项开关」，实际是 5 个开关。

处理：8 门词典同步改写；README 把「功能一览」那行收成一段摘要、把细节交给「状态联动」一节
（避免两处各写一份、以后又漂）；并明确「5 个开关 ≠ 上表 7 行」——队列线跟呼吸共用一个。

## 0.7.15（2026-12-03）· 品牌位两处修正 + 队列提示线呼吸

本版三笔修正：品牌位不再残留左侧鲸鱼、品牌图按宽高比分档铺法（宽图撑满）、
队列提示线改为 2.4 s 宽度呼吸。都不改数据格式，升级后即时生效。


**品牌位**：宿主徽标是**两段** svg —— 左侧鲸鱼（`[data-slot="sidebar.brand.mark"]`）+ 右侧字标
（含 `#dsh-wordmark-badge-clip`）。原实现只替换字标，上传纯文字图后鲸鱼还在（真机反馈）。
现在同时隐藏 mark 里的 svg。注意不能对 `[data-slot="sidebar.brand.mark"]` 本身写 `display:none`：
它是 `display:contents` 的内联样式，普通声明压不过；而隐藏它内部的 svg 不需要 `!important`
（svg 没有内联样式），也就不动棘轮计数。

**品牌图铺法**：按**宽高比**分两档 —— 宽图（≥4:1，典型是图标+字标或纯字标）用 `100% auto`
撑满可用宽度；方图/竖图（主题自带 Z、方形 logo）用 `contain`，24×24 不放大。
不能统一用 `cover`：真机实测方图会被放大到只剩一角；也不能统一 `contain`：宽字标填不满。
比例在运行时量一次（`Image.onload`），写进 `--zr-brand-size`，CSS 侧只读变量。

**队列提示线**：改为 2.4 s 宽度呼吸（32↔120px，`ease-in-out`）。0.7.14 里它只是静态出现，
用户在真机确认「看到了」之后要求有动态。

实现注意：`background-image` 不能做透明度动画，但**背景尺寸**可以——所以渐变改成纯色，
由 `background-size` 的宽度变化表达呼吸（原来写成「0–64px 实色 + 透明」，动画到 120px 时
可见部分仍只有 64px，等于没动）。`prefers-reduced-motion` 下显式静态化到 64px：
全局兜底只会把动画压到 1ms/1 次、停在关键帧末端 32px，那样偏短。

## 0.7.14（2026-12-03）· 队列提示线不再与边框重合

0.7.13 里那条「队列发丝线」画在卡片上沿 1px，而宿主卡片 border:0 —— 它正好压在权限描边
（outline, offset:-1px）下面，两者重合，真机上看不出来。现在改成卡片**内部**一段 64×2 的短横线
（距顶 10px、距左 16px），与四周边框脱开；用背景图定位实现，不占用宿主已经挂着的 ::after
（那张卡有 `_cardWorkspaceTrigger`，其 ::after 是 inset:0 的装饰层）。

## 0.7.13（2026-12-03）· 状态联动：7 路信号 + 项目标签 + 状态簇

这一版把「主题与 DSH 状态联动」从零做到 **7 路**：运行态呼吸、权限描边、上下文压力、
队列发丝线、断线虚线、项目标签、计划/目标/团队状态簇。全部只读——零服务注入、不写存储、
不调模型；5 个独立开关默认全开。设计取证、核证台账与三轮真机修正见
[docs/report-state-coupling-2026-12-03.md](docs/report-state-coupling-2026-12-03.md)。

下面的记录按批次倒序保留（同一版里攒的几批）。


设计取证见 [docs/report-state-coupling-2026-12-03.md](docs/report-state-coupling-2026-12-03.md)。
这是「主题与 DSH 状态联动」的第一刀，只接**一个**信号，目的是先把通道打通并立门。

**读**：会话级插槽 `conversation.input.right` 里挂一个返回 `null` 的观察者，用插槽标准 props 的
`useSession(s => s.running)`（`src/14-live-state.js`）。不注入任何宿主服务——服务缺席会让整个
主题插件不激活，代价太大；也不用 MutationObserver 刮界面文案（官方 practices 明确说框架负责订阅）。

**写**：presenter 只写 `<html data-zr-live="run">`，幂等、同值不重写、`dispose` 逐项还原旧值
（纪律照抄 dsh-liang-skin 的 `motion.ts`）。**不调用 `applyTokens`**：那是整表重算 +
`overrideTokens` 全量重注册，而 running 每轮才变两次。

**效果**：非玻璃分支的底纹 `::before` 把不透明度拆成「基准 × 呼吸系数」
（`opacity:calc(var(--zr-live-base,0) * var(--zr-live-amp,1))`），运行中挂 4.2 s 呼吸。
振幅**按素材类型分档**（`--zr-live-amp-low`）：线稿纹理 **0.30**、照片 0.90。
这档是真机 A/B 出来的，不是拍脑袋：第一版统一 0.92 → 用户「感觉不到任何变化」
（纹理线条对底色只有 ~33 级，乘 0.595 后约 19 级，0.92 只摆 1.6 级，低于慢变化感知阈值）；
改 0.62（摆 7.4 级）仍偏弱；最后让用户在 0.62 / 0.45 / 0.30 三档里逐档看 8 秒，
选定 0.30（摆约 13.7 级）。呼吸**只动自定义属性**（`@property` 注册后才会插值），
所以不需要新增 `!important`（棘轮门不变）；`prefers-reduced-motion` 下全局兜底会把它压成静止。
玻璃分支的图铺在 `_frame` 与 16 个面上、不在伪元素上，**本版不接**，留到后续批次。

**门**：新增 `scripts/test-live-state.mjs`（映射 8 例 / 幂等 3 例 / 还原 2 例 / 失效 1 例 /
纯净 1 例），已进 `npm test`；负向验证做过一次——把 `'run'` 打成 `'runing'`，门红 exit 1。
`contracts/host-contract.json` 的 `own.attributes` 补了 `data-zr-live` 与 `data-zr-live-hook`
（后者供真机判断「挂载了但没有 useSession」这种半死状态）。

**设置开关**：面板新增「状态联动」分组，**三项独立开关**（运行态呼吸 / 权限提示点 / 上下文压力），默认全开。
关掉某一路时 presenter 只对那一路写 `null`（底纹或圆点回到静态），观察者**不卸载**——再打开不需要重挂插槽。
老存档里只有一个 `liveState` 的，它为 `false` 时三项都关（迁移在 `normalizeSpec`）。开关走既有广播
（`listeners.add(zrLiveRefresh)`），不触发 `applyTokens`；圆点的显隐还会即时重渲染，不用等下一次状态变化。

**S3 权限边框**：权限档只改输入框的 **1px 内描边**，不碰底色——加底色在真机上显厚重，已撤回。
四档：`read-only` 绿 / `workspace-write` 不描边（正常）/ `auto` 琥珀 / `danger-full-access` 红。
宿主 composer 卡片本体 `border:0`，可见的边其实是 `box-shadow` 的 elevation 描边，所以用 `outline`
（不参与布局、不替换 elevation 阴影），`offset:-1px` 画在内侧；颜色取 `state-success/warn/error` 语义 token，
70% 混合透明以贴合主题。真机实测：底色恒为 `#251d1a`，四态描边为绿/无/琥珀/红，撤属性即还原。
上下文压力的红点保留（工具行只剩这一路）。

**S4 上下文压力**：压力 ≥70% 起把底纹再压暗（`--zr-live-press`，0.06→上限 0.10，
线性进 `photoDecl` 的 `opacity:calc(base * amp * (1 - press))`）。压力归一支持
`0..1` / `0..100` / `{ratio}` / `{pressureTokens, contextWindow}` 四种形态，读不懂返回 null 不猜。

**S3b 队列 / 断线**：
- 队列：`useProjection('inbox')` 非空时输入框上沿画一条 1px 品牌色发丝线（只画 0–1px，不动底色），
  计数归零即撤。归在「运行态呼吸」开关下——两者同属「有活动」，不为它再单开一个开关。
- 断线：读 `ctx.connection.state`（客户端公开但非 Remote 的面，宿主文档说只有负责恢复的消费方才直接读），
  `subscribe` 后把 `offline` 合进状态；断线时输入框转 1px 红色虚线 + 底纹再压暗 10%。
  拿不到 connection 面时静默跳过，不影响其余信号。
  真机实测：启动时连接正常 → 无 `data-zr-offline`；强制置位 → 虚线；撤掉即还原。

**项目标记（标签形态）**：会话标题旁一个文字标签——显示**工作区名**（无标题退回目录名，过长 `ellipsis` 到 150px）+ 1px 色边框，
形态照宿主的 chip。边框色取自 **9 个固定色相**，按 `hash(cwd)` 分配，再往主题正文色混 40%——
这样色相负责"是哪个项目"，亮度跟着主题明暗走，浅色/深色两边都有足够对比；标签文字仍用三级色，
不引入第二种文字色。
两轮真机反馈定型：形状徽标 → 文字标签（2 字缩略）→ 直接显示工作区名。前两版都太"密码"：
用户要的是"一眼知道这是哪个项目"，不是先记一套符号表。哈希只用于分配色相（cwd 先规范化：Windows 小写、去尾斜杠），不回写、不入日志；
`aria-label` 只给目录名。`SessionSummary.cwd` 是可选字段，缺失时回落 `useWorkspaces` 的
"sessionIds 含当前会话"的工作区 path——否则徽标会静默不出现。默认开，「状态联动 → 项目标记」可关。

**面板分组修正**：「状态联动」原先被嵌在「排版」分组里（`h(PrefGroup...)` 插错位置，
视觉上跟着排版走）。现在与 排版 / Markdown 精细化 / 强调色 同级，独立成组。

**状态簇（计划 / 目标 / 团队）**：标题旁出现对应小标签，与项目标签同一个簇（`zp-proj-cluster`）。
中性 chip：1px 边框取 `label-tertiary` 45% 混合，10px 字；**没激活时完全不渲染**，不占位也不闪。
读取：`useProjection('plan')` / `('goal')` 有值即激活（`undefined` 是「未加载」，不等于关）；
团队用 `agentTeam.enabled` 或 `useSession(s => s.subagent)`。新开关「状态联动 → 计划/目标/团队」。

**S2 契约对账**：`contracts/host-contract.json` 新增 `liveSignals` 段（2 个投影键 +
1 个插槽名 + 2 个标准 props），`verify:host-drift` 把它们和类名片段一起对**本机 app.asar**
做子串匹配（契约条目 38 → 43）。投影键必须按**调用形态**匹配（`useProjection(`permissions`)`，
三种引号都试）——裸键名在宿主里到处都有，等于没检查。负向验证：把键改成 `permissionsBogus`，
门立刻红「新缺失 → 权限点不再出现」。

**已验证（真机，2026-12-03 01:52）**：在 `zr-exp7` 影子 profile 上起了一个临时 `dsh web`（3099），
浏览器实测 `html[data-zr-live-hook]="1"`（观察者确实挂上、槽确实给了 `useSession`）、
空闲时 `data-zr-live` 不存在；再用一个同款探针元素验证 `@property` + keyframes + `calc` 在宿主
Chromium 里真的在插值（900 ms 内 opacity 0.7361 → 0.7482，`--zr-live-amp` = 0.935）。
**仍未验的**：真实会话 `running` 翻转（影子 profile 无凭据，跑不了模型），以及底纹本身的观感——
新 profile 的 `bgSource` 默认是 `none`，所以呼吸规则那天根本没被生成；要在**装了底图**的环境里看。

## 0.7.12（2026-12-02）· 宿主组件「底和字同色」修复

用户实测三处看不清（换模型的提示、对话里的选择确认框、插件市场的「使用中」标签），
顺着查下去发现是**同一个根因**，且波及面远大于三处。

**根因**：宿主的语义色是**三级阶梯**（`-primary` = 500 级实色、`-secondary` = 400 级、
`-tertiary` = **100 级极淡底**），组件普遍写成 `background: var(…-tertiary); color: var(…-primary)`
—— 一级当底、另一级当字。本插件原先把三级都算成同一个饱和色，于是「底和字同色」。

全量扫了 61 个宿主 ui 包的 CSS 规则（同一规则内既有字色又有底色的配对），
在 12 套主题 × 两态上算对比度，**13 个可见面坍成 1.00–2.21:1**：

| 面 | 配对 | 最差 |
|---|---|---|
| 侧栏版本号徽标 | `label-primary-inverted` on `label-primary` | 1.00 (24/24 主题) |
| 警告条（选择确认框 / 插件管理 / 市场 / 沙箱提示） | `state-warn-primary` on `state-warn-tertiary` | 1.00 (22/24) |
| 轨迹上下文 / diff 新增行 | `state-success-primary` on `state-success-tertiary` | 1.00 |
| 工具琥珀标记 | `state-warn-label` on `state-warn-tertiary` | 1.00 |
| **「推荐」徽标** | `button-info-fill` on `specific-sidebar-nav-item-active-accent` | 1.00 |
| 「预览版」徽标 | `label-primary-bluish` on `state-business-tertiary` | 1.01 |
| 规划 chip / 用户气泡 | `state-business-primary` on `state-business-tertiary` | 1.17 |

**修法**：注入前统一按宿主的本意重建阶梯（`src/08-color.js` 的 `zrNormalizeSemanticLadder`）：
`tertiary` = 12% 淡底、`secondary` 仅在塌成与 `primary` 同值时重算、
`active-accent` = 14% 淡底、`label-primary-inverted` = `bg-base`。

**校准**：宿主自己的同一组配对是 **1.99 / 2.58 / 2.09 / 3.60:1**（amber-500 on amber-100 等），
修后本插件为 **3.61–5.5:1**，处处不低于宿主。因此这道门的门槛定在 3.3，而不是正文的 4.5
——比宿主更严，但不至于把徽标逼成一张白纸。

**门禁**：`verify:contrast` 台账 681 → **897 组**（新增 9 组宿主组件面 × 24 个主题态）。
**负向自证踩到一个真问题**：第一版检查是在脚本里自己调归一化函数再算，把调用从
`src/20-tokens.js` 删掉后门**照样绿**——「函数存在 ≠ 被调用」。已补接线断言
（client.js 里必须有 `zrNormalizeSemanticLadder(tokens)`），删调用当场变红。

**一个证明改不了的**：「当前选择不明显」里的勾选框（`label-primary-foreground` on `label-primary`）
在 2 个暗色主题是 1.63–1.89:1。这不是漏改——宿主这个 token 同时兼任「勾选框的勾」和
「主按钮的文字」，而暗色主题要让正文 ≥4.5 就得让 `label-primary` 够亮，白勾就必然看不清
（数学上无解：亮度 ≥0.19 的填充上白色最多 4.4）。宿主能成立是因为它暗色主题用**浅色 brand**。
要修得改暗色主题的主按钮配色，属产品取舍，留给作者定。

## 0.7.11（2026-12-02）· 评审反哺修订 R-01…R-13 + 真机采样批

依据 [`docs/review-2026-12-02.md`](docs/review-2026-12-02.md)（综合评审：市场坐标 + D1–D7 缺陷 + 三时间窗战略），
逐批修订与核实台账见 [`docs/revision-2026-12-02.md`](docs/revision-2026-12-02.md)。

**这批里有什么**（十三批）：

| # | 批次 | 一句话 |
|---|---|---|
| R-01 | 榜单台账更正 | 主榜 PR 实际已于 11-25 合并，台账一直写「仍开着」 |
| R-02 | `SECURITY.md` 端点表 4 → 8 | 补上漏掉的五个端点，并正面回应「无 DSH 访问检查」那条备注 |
| R-03 | issue 模板 + 外部动作清单 | 报障要带主题名与版本，省一轮来回 |
| R-04 | README 安装示例 + 门禁 | 示例版本停在 0.6.17；门禁现在钉住「示例 = package.json」 |
| R-05 | main 分支 CI | 此前只有 tag 触发，57 个测试只在发版那一刻跑 |
| R-06 | 版本走廊两级化 | `engines.dsh` 补上 peer 扩线那次的漏改；`verify:market` 不再要求改写历史条目 |
| R-07 | 右侧导航新装默认 `off` | 老存档保持原样，不替用户改外观 |
| R-08 | 首次运行引导条 | 装完静默换肤的问题，第一次开面板时说清楚 |
| R-09 | 主题卡色温标签 | 先只进 title；真机采样后发现浅色模式下 12 张卡几乎一色，**升级为可见** |
| R-10 | 出包剥注释 | `client.js` 1,317.2 → 1,050.1 KB（-20.3%），行号不变 |
| R-11 | 收口 | 全量门禁 + 可复现构建 + 体检 |
| R-12 | 真机采样 | 夹具门真机跑通；R-08 / R-09 行为取证；README 里那句「标签只进 title」被真机推翻 |
| R-13 | README 瘦身 | 工程细节搬进 `docs/engineering*.md`，README 524 → 356 行（-32%） |

### 底图存储的两条路径与镜像上限（2026-12-02 补修）

用户问「底图本体是不是只在 IndexedDB、不随镜像同步」，查下来这句话对**两条路径都不成立**，
而且顺带挖出一个静默失败：

- **每个自定义主题绑的图**：IndexedDB 主存 + 0.7.9 起宿主 `user-images/` 副本 + 启动回补，换浏览器不再丢；
- **全局背景底图**：它是偏好字段 `pref.bgImage`（data URL，压到最长边 1280 / JPEG 0.72），
  本来就随 `pref.json` 镜像走；
- **修掉的静默失败**：`/api/pref` 有 512 KiB 上限，超了回 **400** 且不写盘，而客户端只有
  `.catch`（只吃网络错误）、**不看响应码** —— 于是「镜像没同步上去」完全没有提示。
  现在服务端把「超限」与「坏体」分开（**413** vs 400），客户端发之前先量 UTF-8 字节、
  超限就不发这个必败请求，并在面板页脚显示提示（`panel.foot.mirrorTooBig` / `mirrorFailed`，8 语）。

**视觉基线已重采**（改过面板视觉的必做项）：`settings-light/dark`、`card-light/dark` 四张在
一次性 profile（`zrv-1211`，主题 卓尔·朱砂，视口 1264×771）上真采；`editor-*` / `dialog-*` 与
`settings-narrow` 五张本次未涉及、逐字节沿用（前四张已核对 sha1 相同）。
`settings-narrow` 仍停在 11-27 那一版 —— 窄视口的 `Emulation.setDeviceMetricsOverride` 在本机
始终不生效（`innerWidth` 回报 500），与 `docs/backlog.md` 记录的历史卡点一致。

- **R-01 榜单台账更正**：主榜 PR #18583 实际 **2026-11-25 19:42 UTC 已合并**（本仓 `catalog-submissions.md` §五 一直写「仍开着，未收录」）。合并时间与下载量 3 倍跳升吻合。同时记下榜单条目里 reviewer 加的中英双语安全备注，并删掉 `:86` 那一行被 `\n` 字面量压坏的重复章节。
- **R-02 `SECURITY.md` 正面回应安全备注**：端点表从 4 条补齐到 **8 条**（原表漏了 texture / user-image / last-theme / pref / boot-colors），并新增「同源校验」定义与「这为什么不等于 DSH 访问检查、为什么够用」两段。
- **R-03 issue 模板 + 外部动作清单**：新增 `.github/ISSUE_TEMPLATE/bug_report.md`；`docs/external-actions-2026-12-02.md` 备好榜单 description 修正文本与 `gh repo edit` 命令（**外部写动作未执行**，由作者本人跑）。
- **R-04 安装示例版本 + 门禁**：两份 README 的固定版本示例 `0.6.17` → `0.7.10`；`verify:readme` 加断言「示例版本必须等于 `package.json`」（`@latest` 豁免）。负向自证：改前 4 条 FAIL → 改后绿。
- **R-05 main 分支 CI**：新增 `.github/workflows/ci.yml`（push main / PR / 手动跑 `npm test`）。此前唯一 workflow 只认 tag，「main 始终可发布」没有任何东西证明。
- **R-06 宿主走廊两级策略**：`engines.dsh` 与 `dsh.compatibility.dsh` 从 `>=0.2.2-0` 扩到 **`>=0.2.0-0 <0.3.0`**（与 peer 扩线那次漏改的同步）；`verify:version` 加断言「声明线两处逐字相同、peer 安装走廊 ⊇ 声明线」。**连带修正 `verify:market`**：它原来把索引里 19 个历史条目全和当前 `package.json` 比——改走廊就要求改写历史条目，那是在伪造 npm 上不存在的口径；改成只对账当前版本那条，漂移默认 WARN、`--strict` 判红。
- **R-07 右侧导航默认改 `off`，老存档兜底**：新装不再默认多一条导航栏；但**老存档（有存档、从没存过 `quicknav` 键）保持 `three`**——否则升级后导航栏静默消失，等于替用户改外观（与 0.6.28「老数据不迁移」同一原则）。解码抽成纯函数 `zrQuicknavDecode`，新增 16 条断言含负向自证。
- **R-08 首次运行引导条**：`pref.introSeen` + 面板顶部一条可关闭的说明（「卓尔主题已经接管了配色，当前是 X；想换点下面，想关掉用『恢复默认设置』」），8 语种 `{reset}` 占位符跟随语言走。`resetAll` 后归零、再出现一次——重置等于回出厂，符合事实。
- **R-09 主题卡可检索性（降级版）**：`zrTempTag(tk)` 从**主题自己的品牌色**现算「冷/暖/中性」（暖 8 / 冷 3 / 中性 1），拼进卡片 `title` 并**新增 `aria-label`**（原来卡片只有可见文字、没有无障碍名）；分段控件可见标签「模式」→「明暗」，直击「被误读成主题选择器」。**主动删掉对比度维度**：12 套实测全 ≥ 8.91，标签对谁都是「高对比」，不区分就是噪音。可见副标题 + 筛选器需要真机重采视觉基线，留待下一轮。
- **R-10 `client.js` 剥注释出包，省 20.3%**：新增 `scripts/lib/strip-for-build.mjs`（保正则 / 保模板串 / **保行号**，`:line` 堆栈仍可对到 `src/`），`build.mjs` 默认剥、`--keep-comments` 留调试口。实测 1,317.2 → **1,050.1 KB**。三个坑：① 正则开头斜杠漏写会被 `node --check` 抓住；② `// #region` 是 **10+ 个脚本**的锚点，必须原样保留；③ 行尾空白 trim 要**字符串感知**（模板串里的 CSS 不能动）。新增 `test-strip-for-build.mjs` 16 条断言。
- **另（市场展示，非代码）**：新增根目录 `screenshots.json`（4 张已在库里的位图），DSH 插件市场的详情页按它展示商店式截图。机制是**主榜构建时按作者仓库 HEAD 探活**，所以这个文件提交后还要推送到 GitHub 才生效。
- **R-12 真机采样批**：拿到用户的 3080 web 实例后把「必须真机」的三件做完 ——
  `verify:host-fixture` 真机跑通（6 条关键锚点全中）；R-08 引导条 / R-09 标签与「明暗」改标签在真机上取证；
  并把色温标签从「只进 title」升级为**卡内可见**（真机截图暴露：浅色模式下 12 张卡缩略图底色几乎一色）。
  两处试错：`gap:5px`/`font-size:10px` 被 `verify:cssgrid` 判红（改 6px/11px）；
  `align-items:baseline` 让卡片从 100 涨到 101（改 center + line-height:1.2，实测 99.59）。
  **视觉基线 card-* 因此变旧**，按发版流程真机重采。
- **R-13 README 瘦身**：把门禁与验证 / 宿主契约 / 目录结构 / 发布四段（176 行）搬到
  `docs/engineering.md` 与 `docs/engineering.en.md`，README 524 → 356 行（-32%）。
  `verify-claims` 的 10 条锚点跟着迁移；顺带发现 **README 的链接检查历史上只查图片不查链接**，
  于是「搬进 docs/ 后 docs/xxx.md 变成 docs/docs/xxx.md」这种断链能一路绿到底 —— 已修链接、
  并把工程文档的检查改成图片与链接都查（负向自证过）。
- **另（文档，非代码）**：新增 GitHub Wiki 使用手册（11 页：安装升级 / 第一次使用 / 面板导览 / 自定义主题 / AI 生成 / 底图与玻璃 / 字号与排版 / 常见问题 / 安全与隐私），中英 README 头部各加一行互链。

### 外部队列（2026-12-02 已执行）

- **主榜条目 PR**：[#20462](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/20462) —— 在平台那句 `Its HTTP routes have no DSH access check…` **之前**补了一句同源校验事实，披露句原样保留。
  **为什么不是「删掉那句」**：入库实测发现它是平台策略（`data/plugins/` 下 **791 个条目**都带，主榜 HEAD 提交名就叫 `post-merge route access disclosure for #20440 round 3`），删掉会被重新加回。先例 `lalalawang__dsh-quit-restart.yml` 用的就是「防护句 + 披露句」的写法。


## 未发布（2026-12-02）· Markdown 排版精细化：7 条纯 CSS，零新增设置项

**这批里有什么**：把助手正文的排版从「宿主默认 + 三档密度」推进到「宿主 token 为真源 + 7 条微排版补位」。
复核见 `docs/feedback-2026-12-02.md`（含上一轮讨论稿被推翻/降级的 3 条）。

- **标题字号交回宿主 token**（这批唯一的结构修复）：此前 `h1{font-size:1.5em}`（特异性 (0,1,2)）把宿主的 `h1{font:var(--dsw-font-markdown-h1)}`（(0,1,1)）整条压掉，于是 16-font-scale 的解冻成果在 h1–h3 上**没生效**。实测三家 token（`dsh-client-ui-theme` + `themes.mjs` 冻结副本，12 主题一致）：h1 21/30、h2 19/28、h3 18/26，全部 700；旧的 em 折算 21 / 18.2 / **15.68** —— h3 差 2.3px。现在只保留 line-height 与 margin，标题字号随宿主字号设置一起走。
- **列表标记行高跟随**：宿主把 `li::marker` 行高写死 24px，而密度档把容器行高设成 21 / 23.8 / 26.6px —— 紧凑档 marker 偏低、舒展档偏高。改 `line-height: inherit`。
- **嵌套有序列表恢复悬挂缩进**：宿主用 `list-style-position: inside`（+ `padding-left:0`、`ol li p{display:inline}`）换紧凑，代价是长条目的换行第二行顶格。中文列表项多是整句，这个毛病很显眼。
- **断行**：`text-wrap: pretty`（正文 p/li/blockquote）、`balance`（h1–h6）。宿主完全没设过；不支持的旧内核自动忽略。
- **行首全角标点挤压**：`text-spacing-trim: space-first`，只作用于文本块（不碰 `pre`/`code`）。宿主 body 已开 `text-autospace`（中英混排），但没开这条。
- **表格等宽数字**：`th/td{font-variant-numeric: tabular-nums}`。宿主只给了表格字体 token，对比表里的数字列上下不对齐。
- **任务列表勾选框跟随品牌色**：宿主把 `input[type=checkbox]` 的 `accent-color` 写成 `label-secondary`（灰），勾上之后那块颜色与整套配色无关。改成 `--dsw-alias-brand-primary`。

**门禁**：`scripts/verify-markdown-css.mjs` 增加 7 条**存在性断言** + 1 条**反向断言**（禁止再给 h1–h3 写 `font-size`），并做过一次真实负向自证：删掉 `text-wrap` 规则 → 门变红（`缺了正文断行（text-wrap:pretty）`）→ 还原 → 复绿（文件 sha256 前后一致）。基线与快照：CSS 文本基线（6 个 fixture）与文案快照（zh/en 各 283 条）按有意改动重采；CSS 快照只覆盖 token 与面板 CSS，重采后字节未变。

**复核后撤回的 3 条**（原讨论稿的主张，本轮实测不成立）：

| 主张 | 实测 | 处置 |
|---|---|---|
| 正文容器没有行宽上限，是最大杠杆 | 列宽由 `--dsh-chat-user-width` 控制，插件**默认写 920px**（= 宿主自身上限），面板可调 640–1600 | 撤回，不新增 measure |
| `hr{height:.5px}` 在 1x 屏不稳，应改 1px | 未验证的推测；0.5px 在 DPR2 正好 1 设备像素，改 1px 反而变 2 设备像素 | 不改 |
| 行内 code 被 `.875em!important` 压死，代码字号通路对行内代码失效 | `--dsh-code-font-delta` 宿主真有定义（`dsh-client-ui-theme/lib/client.js`）；`.875em` 是刻意让行内代码跟随正文（14px→12.25px），块级才是 11px | 不改，抢 `!important` 会引入「行内代码不再跟正文缩放」的回归 |

**版本号**：这批**不升** `package.json` / `PVERSION`（0.7.10 仍是 npm 上的发布版本）；升版本与 `market/index.json` 留到真正发布那一刻。

### 追加（2026-12-02）：排版节奏拆成「行高 / 段距」两条独立轴

**起因**：三档把行高与段距绑死，「行高舒展 + 段距标准」这种组合表达不出来 —— 这是设置项粒度问题，
比再加一种元素样式更接近「精细化」的本意（上一版报告 §5 就把它列为 backlog）。

**改动**
- `mdDensity` → `mdLineHeight` + `mdParaGap`（各自 紧凑 / 标准 / 舒展）。行高只改正文行距；
  段距同时管段落、列表、引用、表格的间距与内边距 —— 它们本来是一套尺度，拆成三个独立数字只会自相矛盾。
- 解码抽成纯函数 `zrMdRhythm(pref)`：面板、CSS、测试读同一份真源，不再各算一遍。
- 面板从一行变两行（「行高」「段距」），文案 8 语种同步；词典 518 → 521 键。

**迁移**（旧存档不能有视觉回归）
- 旧存档只有 `mdDensity` → 两条轴都按它落地；对角三条与解耦前**逐字段相等**
  （1.5/0.45/0.2/10 · 1.7/0.7/0.4/12 · 1.9/1.0/0.6/14）。
- 只写了一条新轴时，另一轴才继承旧档；两轴都写了非法值 → 退回 normal，**不把脏值当迁移信号**。
- 原型链上的名字（`toString` / `constructor`）不会被当成档位（`hasOwnProperty` 判定）。

**验收**：新增 `scripts/test-md-rhythm.mjs` 8 例（已挂进 `npm test`）——三条对角线、旧档迁移、
两轴独立、新键优先、脏值退回、非法入参、返回形状、gap/pad 随段距同向。
`verify:all` exit 0；文案快照 277 → 283（面板多一行）；README 中英补「Markdown 节奏」一行，
文案条数口径与词典条数（504 → 521）一并改齐（`verify:claims` 会红）。

## 0.7.10（2026-12-01）· 底图可见度成为全局乘数 + 右侧快捷导航同档

**这批里有什么**（两条反馈、同一个根因：玻璃这条链上「谁乘谁」没定清）：

- **底图可见度折进侧栏与所有玻璃面**：可见度从「只作用于主栏」变成**全局乘数** —— 侧栏、卡片、气泡、标签、斑马纹、右栏一律 `α′ = 1 − (1−α)×vis`。修掉「可见度 20% 时侧栏仍透、可见度 0 时主栏纯色而侧栏还透线稿」的反转；`verify-glass-floor` 门重写成**比例不变式 + 负向自证**（旧的「侧栏 ≥ 主栏 80%」在可见度折进来之后不可满足，已删）。
- **右侧快捷导航**（本插件自己画的 `dsh-rqn-rail`）：竖条档位从「小控件」改成与侧栏**同档**（此前只透约 16% 图像，看着像实色）；悬停气泡的底色派生补了 α 判定 —— 竖条为透出底图被压成透明时，旧派生会算成**纯黑**。新增 `scripts/test-rqn.mjs` 把「同档」「不再纯黑」都变成断言。

两条都是用户在真机上撞到、附 DOM 或截图报上来的；下面的小节各自留了取证与数值。

**发版口径**（`docs/official-requirements.md` 2b 清单逐条判定，结论按证据写）：

| 触发条件 | 判定 | 证据 |
|---|---|---|
| 改了面板/抽屉/弹层的视觉 | **不需要重采** | 两条改动文案在面板里的位置：`glassHint` 实测 `y≈1834`（559 宽布局；1264 宽布局对应约 `y≈1400+`），而基线只覆盖面板**顶部 693px**；四个被采区域（面板顶部、主题卡、编辑器抽屉、导入弹层）本次 DOM/CSS 一行未动。面板**总高**确实变了（3118），但它不在任何基线的像素里 —— 下次真机重采会显形，那不是本次改动造成的差异 |
| 改了 token 或面板 CSS | **不需要重采** | `verify:csssnap` 六份逐字节一致：玻璃规则只在 `sidebarGlass>0` 时生成，而快照口径是默认态；面板 CSS（`.zp-*`）本次未改 |
| 换了底纹图 / 改了底色 | 不涉及 | 没换图也没动底色；`verify:texture` 绿 |
| 升级过 DSH | 不涉及 | 宿主未升级；`verify:drift` 绿 |

版本号按「只在发布这一刻升一次」改到位：`package.json` / `src/00-core.js` 的 `PVERSION` / README 中英 / `market/index.json` 的 0.7.10 条目（19 条）。

### 可见度折进侧栏与所有玻璃面

**起因**（用户原话）：「全局偏好中的背景地图设置似乎有些冲突：比如我调整了底图可见度，左侧栏设置了透明度，这个底图可见度对左侧栏并不生效。」——不是错觉，是两个滑块在算两条互不相干的颜色。

**根因**：主栏那一层压底色是 `1 − 可见度 × 照片上限`（`src/20-tokens.js` 的 `_centerCol` 规则），
侧栏那一层是 `1 − 滑块/100 × (1 − 地板)`（`zrGlassBaseAlpha`），**后者里没有可见度**。
于是：

| 可见度 | 主栏保留量 | 侧栏保留量（滑块 70%，纹理地板 0.30） | 比值 |
|---|---|---|---|
| 85%（缺省） | 0.595 | 0.49 | 82% |
| 20% | 0.14 | 0.49 | **350%** |
| 0% | 0 | 0.49 | 主栏纯色、**侧栏仍透线稿** |

同一份病灶还广一层：玻璃模式下卡片 / 气泡 / 标签 / 斑马纹 / 右栏都是**自己铺一张 100% 的 url 图**
再压半透明底色（`surfRule`），这张图同样不乘可见度 —— 可见度拉到 0 时主栏干净了，卡片和气泡里的底图还在。
门也没抓住：`verify-glass-floor` 把 `VIS_DEFAULT = 0.85` 写死，只在缺省可见度下验关系，换任何 vis 都不覆盖。

**修法**：把「可见度是底图强度的全局乘数」落成一条折叠规则 —— **每个面只决定自己让出多少底色，
让出的量再乘可见度**：`α' = 1 − (1 − α) × vis`（等价于在面的底色与底图之间插一层 `rgba(bg-base, 1−vis)`，
但少一层合成、少一份光栅）。实现上是**一个源头 + 一个特例**：

- 侧栏：`zrGlassBaseAlpha(glass, floor, vis)` 内部折可见度 → `layer1/2`、卡片、小控件、斑马纹、表头、
  悬停令牌全部由 `(1 − glassAlpha)` 派生，自动继承同一个 vis 因子（这就是「一处接上、整条链都对」的原因；
  各处再单独乘一遍就是双乘）。
- 右栏 `_pane_`：0.85 是唯一不派生自 `glassAlpha` 的实度（它写死的是宿主那张纸），单独走 `zrFoldVisAlpha`。
- 主栏 `_centerCol` 的压底色**不折**（它本来就含 vis）。
- `<html data-zr-glass>` 诊断补 `vis` 与 `glassAlpha`：Console 里一眼能看出两个滑块是否同步。

**默认观感会变淡一档，这是有意的**：缺省 85% 时侧栏保留量 0.49 → 0.4165，即从「主栏的 82%」变成
恒定的「滑块比例 × 主栏」（70% 档 = 70%）。想回到今天的手感把「侧栏通透度」从 70 拉到 82。
纹理地板 0.30 **没动**，但钉住它的理由换了：0.7.8 是「侧栏 ≥ 主栏 80%」反推 0.32 取 0.30；
现在由契约上限钉住 —— `可见度 100% + 滑块 100%` 时保留量 = `1 − floor` 必须 ≤ 0.7 → `floor ≥ 0.30`。
原来那条 80% 体感下界在可见度折进来之后不可满足（比值上限就是滑块比例本身），已从门里删掉。

**门的重写**（`scripts/verify-glass-floor.mjs`，6 条公式关系 + 4 条 CSS 级）：
② 改成**比例不变式**（`vis ∈ {0.2, 0.5, 0.85, 1}` 下侧栏÷主栏恒为滑块比例，极差 < 0.001）；
③ **负向自证**（把旧公式代回去，比值必须从 0.82 漂到 3.5、且 vis=0.2 时 > 1，门要判红）；
④ `vis=0 ⇒ 两栏保留量都为 0`；⑤ 任意 vis / 滑块下保留量 ≤ `1−floor`；⑥ 对可见度单调；
⑦/⑧ CSS 级：侧栏 alpha 必须等于折叠后的值、且与未折的旧值不同；`vis=0` 时侧栏与**全部 18 个自铺面**
的底色 alpha 必须都是 1（这条在旧实现上必红）。

**基线**：三份玻璃 fixture 的注入 CSS 重采（`glass-photo` 11 条 / `glass-texture` 23 条 / `glass-chat-texture` 22 条）
——逐条核过，**只有 alpha 数字变化，无规则增删**（照片那条另有 `toFixed(2)→(3)` 带来的第三位小数位移）。
面板文案快照 4 条（zh/en 各 2）。**未重采视觉基线**（`contracts/visual-baseline/settings-*.png`）：
这次改的是两条提示文案，面板因此会长高一点（文案快照已重采并逐条一致，面板 CSS 未变、逐字节相同），
像素基线按发版流程在真机上一起重采。

**文案**（8 语）：`panel.bg.glassHint` 改成「侧栏透出的底图量 = 可见度 × 本滑块」；
`panel.bg.note` 原来写「只铺主栏，左栏与输入框保持主题实色」——玻璃开了以后这句就是错的，改成
「主栏与左栏共用一张底图；左栏透出多少由侧栏通透度决定，输入框保持主题实色」。

### 0. 右侧快捷导航：竖条跟着侧栏一起透 + 悬停气泡不再算成纯黑

**现象**（同日第二条反馈，附 DOM）：浅色模式下悬停「上下文」图标，信息框是**纯黑底**；
另外「快捷导航的底色透明度，侧栏设了透明它不跟」。

**取证**：这块 DOM 是**本插件自己**的 —— `30-quicknav.js` 渲染的 `dsh-rqn-rail`
（`role="toolbar" aria-label="右侧栏快捷导航"`），底色写成内联
`background: var(--dsw-alias-bg-base, #1b1c1f)`。所以两条都能直接改，不必迁就第三方。
（排查过程记一笔：前四轮探针全打偏 —— 坐标落在聊天列、`上下文` 标签先命中左栏宿主的
`wtg9ga_panelList`、最后一次悬停的是正文。教训：**先用类名反查归属**比「猜位置/猜标签」可靠。）

**两条根因**：

1. **气泡黑底**：气泡底色是**从竖条的计算底色派生**的（`tipStyle()` 读
   `getComputedStyle(rail).backgroundColor`，再往黑/往白偏 8%）。玻璃模式给竖条的
   `background-color` 压了 transparent（要透出底图），派生读到的就是 `rgba(0,0,0,0)`
   → rgb(0,0,0) → **纯黑**；深色下也只有 rgb(25,25,25)。非玻璃模式它是正常浅色 ——
   这是玻璃功能的自伤，不是设计。
2. **竖条不跟侧栏**：它原来走「小控件档」（α = 1−(1−α侧栏)×0.40，下限 0.55；
   62% 滑块时 α≈0.85），只剩约 16% 图像，肉眼就是实色。

**修法**：

- 竖条档位改为**大档**（= 侧栏本体的 `glassAlpha`），与侧栏同源：
  保留量 = vis × 滑块比例 × (1−floor)。62% 滑块下 α 从 0.852 → 0.631。
- 气泡底色派生加 α 判定：α < 0.5 视为「没有颜色」而不是「很深的颜色」，
  回落到 `--dsw-alias-bg-layer-2`（`zrTipBaseRgb`，支持 hex / rgba）。轨道不透明时行为与改动前一致。

**门**：新增 `scripts/test-rqn.mjs`（已进 `npm test`）——① 注入 CSS 里竖条与侧栏 alpha
**必须相等**（这就是用户要的「跟」）；② 负向自证：旧的小控件档算出的 alpha 必须不同；
③ 底色回落 6 条单测（透明→tint、rgba 令牌、不透明轨道、α 分界、`#rgb`、全不可解析→null），
其中「旧实现（忽略 α）在同一输入下就是纯黑」本身作为负向断言。

**基线**：三份玻璃 fixture 的注入 CSS 各差 2 条规则（就是这两条竖条规则，alpha
0.864/0.852/0.826 → 0.659/0.631/0.566），规则数与字节数不变。

**没动的**：照片那档地板仍是 0.45 且仍由求解器逐图反解（只是现在整体再乘可见度）；
`backdrop-filter` 的挂法、`background-attachment: fixed` 的取值、六档面积分档系数全部不变。

## 0.7.9（2026-12-01）· 关系档位 + 底图链路收口（A2 / 回补 / 换 origin）+ 审计收口

**这批里有什么**（按主题归并；每条在小节标题里都有「为什么」）：

- **关系档位**（0）：`surfaceSep` 层次分离 / `veilStrength` 遮罩浓度两个倍率，1× 与改动前逐字节相同；0c 把宿主死 token 从覆盖率缺口里剔除。
- **幕布与底纹观感**（0b / 0e / 0f / 0g / 0h）：浅色幕布被压成近黑、底纹归一化上限跟着设备像素走（4K 不再被拉 1.2×）、底图默认居中、编辑器加「素材类型」、侧栏磨砂 5px → 3px。
- **安全与门禁**（0j / 0k / 0l / 0m / 0t）：字体族名白名单堵掉唯一一条真实 CSS 注入面；`!important` 棘轮剥注释后重定基线；README 硬限制③ 改写并新增「宿主本体 filter」负向门；README 六处数字对齐并纳进 `verify:claims`。
- **底图性能**（0n / 0s）：上传端降采样到 2560 边 + WebP 0.92；运行期改走 `blob:` 短地址，玻璃模式下注入 CSS 从 76 MiB 降到 63 KiB。
- **底图链路（本批主线）**（0u / 0v / 0v-2）：底图丢失时不再露白、给 8 语提示；**A2** 把上传的底图额外写一份到宿主 `user-images/`，换 origin 不再丢图；换 origin 时偏好镜像被默认值冲掉的 P1 一并修掉（全新 origin 直接采纳镜像 + 首拉闸门）。
- **审计收口**（0v-3）：`importantDecls` 纵深断言、注入 CSS 体积上限、审计文档 10 处节号指向修正、P3-2 清理 9.57 MB。
- **真机裁决**（0p / 0w）：`background-attachment: fixed` 的光栅化代价实测后**保留 fixed**，那个开关做了又撤 —— 记录在案，避免下次重开。

**发版前按清单重采了基线**（本批改了面板视觉：关系档位两个滑块、素材类型控件、侧栏磨砂 5→3px）：
9 张视觉基线（`contracts/visual-baseline`，其中 5 张真有像素差异：settings-light 1.83%、editor-light 4.38%、
editor-dark 13.06%、card-light 2.25%、settings-narrow 0.22%，另 4 张 0.000%）、两张 docs 面板图
（`docs/images/panel-*.png`）、面板 CSS 快照（`contracts/css-snapshot`：68,486 / 68,491 → **71,806 / 71,806 B**）。
采集口径：一次性 profile `zr-verify`（`dev-sync --apply` 推本仓构建）+ 真实宿主，`<style>` 里匹配
`/.zp-|dsh-wordmark-badge-clip|--zr-/` 的文本 + `document.adoptedStyleSheets` 的 `cssText`，按 DOM 序用 `\n` 拼接。
**口径变化一处**：这次的快照多出 2,070 B 的 `.zp-pk-mask{…}`（取色浮层样式，`<style id="…-tokens-pick">`）——
旧基线（0.6.44）采集时它还没进 DOM；按「所有匹配的 style + adopted，按 DOM 序」这条口径，它本来就该在内。

### 0. 为什么加档位，而不是第 9 组锚点

起因是一个问题：「8 组锚点会不会太少、要不要扩充？」先把覆盖率摆出来再答（`npm run coverage`）：

| 分类 | 数量 | 说明 |
|---|---|---|
| 跟锚点走 | 156 | 8 组（底色 87 / 文字 24 / 边框 11 / 品牌 16+4 / 危险 4 / 警告 4 / 成功 6） |
| 结构项 | 59 | 字体、圆角、阴影，各有独立设置 |
| 有意不跟 | 7 | 反色文字、恒白/恒黑、toast 反色面、现算的侧栏底 |
| 真缺口 | 2 | 见下：其实是宿主的死 token |

结论：**瓶颈不在颜色槽位**。加一组锚点的固定成本是 8 语言 i18n + token 说明门 + 12 套预设
（每套只填 7 个锚点）+ AI 提示词 + 679 组对比度台账 + 两份 CSS 快照 + 视觉基线，换来的只是一个色值；
而一个 key 只能属于一组，拆组等于把 148 个成员重新分区。真正调不动的是**关系**：

- 卡片与页面的分离度：底色组整体 shift，浅色主题连层次地板都没有（`enforceDepth` 只对 dark 生效），
  底色一提亮，卡片与页面就糊成一片；
- 遮罩浓度：`veilMember` 把明度硬夹在 6%–12%，只借色相，浓度不可调。

所以这一版加的是两个**倍率**，不是第 9 个色：`surfaceSep`（层次分离）、`veilStrength`（遮罩浓度），
各 0.4×–2×，缺省 1×。1× 与改动前逐字节相同（12 套内置主题 × 明暗实测 0 漂移），老存档不迁移。
深色的 4/8/12/16% 阶梯跟着倍率一起缩放 —— 否则用户把层次调平、地板又把它抬回去，旋钮就成了摆设。

**第一版踩的坑**：调用方只对「给了锚点的组」调 `applyGroup`，于是「只拉档位、底色一个字没写」时整组被
跳过 —— 拖滑块毫无反应（实测：只把遮罩浓度拉到 1.8×，幕布明度一点没变）。补了 `applyKnobPass`，
在底色没被改时显式按「锚点=原值」走一遍；`test-derive` 的两条断言（只调档位也生效）守着它。
另一处细节：档位缩放用单独的 `sepMember`（只改明度差、保留成员自己的色相饱和度），
不能复用 `shiftMember` —— 后者为了「换色相」会把成员的饱和度拉到底色锚点的 0.9 倍，把灰卡片染彩。

### 0b. 幕布跟随的两处缺陷（顺手修的，A 批）

1. **浅色主题的幕布被压成近黑**。旧实现把明度硬夹 6%–12%，对深色大致等价，对浅色是错的：
   `dash/light` 的 `bg-mask-1` 是 `#bcb7b3`（L≈0.74，比底色暗一档的浅灰），夹到 0.12 后派生出来是
   `#0f1f2e` —— 浅色界面上弹窗一开整屏发黑，与「只改底色、其余跟着走」的用户直觉相反。
   实测（`buildCustomTokens({base:'dash', light:{'--dsw-alias-bg-base':'#eef4fa'}})`）：
   旧输出 `#0f1f2e`，新输出 `#b0c6dc`。改成「相对底色」：方向沿用 base 主题，幅度 = base 差值 × 浓度，
   保底 0.04（内置主题的幕布大多只比底色暗 2%，不保底的话浓度滑块在小差值上完全没反应）。
   暗幕保留原来的饱和度兜底（近黑会把饱和度读成中性黑），浅幕反过来沿用 base 的低饱和，否则浅灰幕发彩。
2. **rgba 形式的幕布一个像素都不跟**。陈纸（vintage-paper）明暗两套的 `bg-mask-*` 是
   `rgba(245,241,230,.6)` 这种「底色的半透明版」，而 `hexHsl` 只认 `#rrggbb`，旧 `veilMember`
   直接原样返回 —— 覆盖率把它记成 COVERED，实际没跟。现在单独解析 rgba：alpha 是设计好的浓度
   （浓度滑块乘上去），RGB 跟新底色走。

### 0c. 覆盖率不再把「宿主的死 token」记成缺口

`--dsw-linear-gradient-think` / `--dsw-linear-think-select` 一直是 HOLE。2026-11-30 扫 app.asar 全文：
各 6 处出现，全部是 `body{…}` / `body[data-ds-dark-theme]{…}` 上的定义，`var(…)` 引用 **0 处** ——
宿主自己都没消费，派生它们不会有任何像素变化。改登记进 `scripts/coverage-report.mjs` 的 EXEMPT 并附证据，
`npm run coverage` 现在 HOLE=0、退出码 0。将来宿主真引用它们时 `token-surface` 的 C 类会先红，那时再补派生。

### 0d. 验证

- `scripts/test-derive.mjs` 新增 6 条断言：缺省即身份、分离度单调、只调档位也生效（防「锚点没变就跳过」）、
  浅色幕布仍是浅灰、rgba 幕布跟随、浓度单调（含只拉浓度不动锚点）；
- 新增 `scripts/test-relations.mjs`（已接进 `npm test`）：档位合法化 5 条 —— 缺省 1、合法值原样保留、
  越界/非法类型回落 1、sanitize 往返逐 token 相同、档位真的进到引擎里；
- `npm run coverage` HOLE=0、退出码 0；`npm test` exit=0（`verify:all` 全门 + 全部 test 脚本）。

### 0e. 底纹归一化上限跟着窗口设备像素走（4K 屏不再被拉 1.2×）

**起因**：4K 屏（3840×2160 @150%）上，最大化窗口 = 2560 CSS × 1.5 = **3840 设备像素**，而归一化
上限是 3200 —— 3200×2000 的底纹被 cover 拉 **1.2×**，线宽变粗、细纹发软。这不是「素材不够」，
是上限按 1600 校准素材 ×2 定死的，没跟上 4K 设备宽。

**改法**：上限改成 `zrTexNormEdge()` —— 取「**屏幕**设备像素宽」（`screen.width × devicePixelRatio`，
窗口可缩、屏幕不能，否则在小窗口里换一次底图就会把 4K 压成 3200 并缓存下来，之后最大化仍是 1.2×），
不足 3200 仍是 3200（小屏不为 4K 付内存与编码时间），超过就抬到屏幕宽，封顶 4096。

**实测（本机 4K + 150%）**：窗口 1970 CSS（未最大化）→ 设备 2955 → 3200 的图 0.92×（不放大）；
最大化 2560 CSS → 设备 3840 → 3200 的图 **1.20×**、3840 的图 **1.00×**。
代价：3840×2400 的底图重编码后 PNG 5.55 MB（3200×2000 是 3.08 MB，实测）、像素缓冲 25.6 → 36.9 MB、
编码约 1 → 1.5–2 秒；只在**真正触发重编码**时付（底色已等于 bg-base 的图仍是 no-op、原图保留）。

同时把生成口径写进工具提示：不再只说「≥1600」，给出「最大化 4K 屏 → 3840×2160、16:9」，
并说明 cover 会裁 15–20%（方图丢 ~45%）。

### 0f. 底图默认居中（`50% 0` → `50% 50%`）

**为什么**：`cover` 在宽窗口上只裁上下，而**顶部对齐 = 只裁底**。3200×2000（1.6）铺在 1.95 的窗口上，
底部 19% 直接消失——构图里的下半截（水线、留白、签名）全没了，用户拿它和「生成的那张图」比，
自然觉得不是一个东西。插件要有普适性：低分屏、窄窗口、非 16:9 的窗口都会裁，居中至少上下各让一半。

**改动**：7 处活代码的 `background-position` 一起改 —— frame 两条分支、玻璃自铺三条（`background-attachment:fixed`
的面必须与 frame 同源，漏一处就是「玻璃面板里的底图和外面错位」）、照片伪元素、markdown 表格 th/td 自铺。
`/* 旧实现 */` 注释块里的那份保持原样（它是历史参照，不是活代码）。

**一个更正**：上一版我说 `zrSolveGlassFloor` 要补 `dy`。复查代码后**不需要**——它只取侧栏那几列，
纵向上按整图高度保守采样（`for y 0..S`），锚点改居中不影响它的结果。

**验收**：5 个 fixture 的注入 CSS 与基线差异正好只在这几处 → `verify-css-text --update` 重采后逐字节一致；
`npm test` exit 0。

### 0g. 编辑器加「素材类型」：位图线稿不再被当成照片糊掉

**现象**（用户实测）：AI 出的青花瓷 webp 经编辑器上传后，左侧栏糊成一片大团块。
控制台 `getComputedStyle(sidebarCol, '::before').backdropFilter` 返回 `blur(5px) saturate(1.1)` ——
是照片分支的磨砂。同一张图走**对话生成**（`kind:'texture'`）侧栏是清晰的。

**根因**：`zrKindForDataUrl` 只把 **SVG** 判成纹理，**任何位图一律 photo**（0.7.8 的取舍，
见 `test-bg-kind.mjs` 的注释：位图自动判 texture 一旦误判，`lighten` 会把整张照片吃掉，
那个失败比「线稿被糊一层」更严重）。所以「矢量不糊、位图必糊」不是模糊算法不同，
是判定只认 SVG —— 而 AI 出图恰好都是位图。

**为什么不加自动判定**：夜景、扫描件这类图的直方图同样长成「平底 + 稀疏亮部」，
阈值化必然误判；误判的代价是整张图消失，比侧栏糊更难看。

**做法**：底图段加一行「素材类型：线稿 / 照片」，用户自己点名，两个槽各记各的（`kindLight`）。
切换即刻生效（预览即应用），不用重新上传。

### 0h. 侧栏磨砂 5px → 3px

用户点名。半径是**主观档位**、不是可推导的量：0.7.1 写的 8px 从未真机上过眼；0.7.8 真机（Web 形态）
第一次看到效果后判「太重了」降到 5px；今天再看照片档仍偏糊 → **3px**。

**代价与边界**：3px 让背景细节保留更多、「糊成一块」减轻，代价是文字后面更"忙"。
`zrSolveGlassFloor` 算的是**原图**最不利像素、不建模模糊半径，所以它不会因为半径变小而自动补不透明度 —
觉得字难读就去动「侧栏通透度」，不要又把半径加回去。

**对线稿无影响**：纹理档本来就不加磨砂（见 0g 的素材类型），这次只动照片档。

**验收**：只有 photo+glass 那一个 fixture 的注入 CSS 变了 → `verify-css-text --update` 后逐字节一致；
`verify:glass-layer` 三组仍绿（texture / chat-texture 的玻璃规则数 = 0）；`npm test` exit 0。

### 0j. 字体族名白名单：堵掉唯一一条真实 CSS 注入面

**起因**（审计 `docs/audit-2026-11-30.md` · P1-1）：自定义主题的 token 值有 hex 白名单、键名有白名单，
**字体族名却只裁长度**。它随后被 `swapFamily` 换进 `--dsw-font-*` 的族名段，再由 `importantDecls`
拼成样式表文本赋给 `styleEl.textContent` —— 于是族名里夹一个右花括号就能提前闭合声明所在的规则块，
生成一条真规则。`SECURITY.md` 当时写的是「写入路径是 CSSOM 的 `setProperty()`……**插件从不把这些值拼进
`<style>` 文本**」，与实现正好相反：token 是**拼进文本**的。

- `src/12-theme-derive.js`：`sanitizeCustomSpec` 的 `font.body` / `font.chat` 改**白名单逐字筛** ——
  只保留非 ASCII（中文族名）、字母数字与空格 / 逗号 / 句点 / 下划线 / 连字符，上限 80 字符。
- `src/10-themes.js`：`swapFamily` 加**第二道闸**，抹掉花括号、分号、尖括号与反斜杠 ——
  上游白名单漏了也不至于生成新规则（宁可退化成一条无效的 font-family）。
- `SECURITY.md`：那条防护描述按实现改写，不再宣称一件不成立的事。

**验证**：新增 `scripts/test-font-inject.mjs`（18 项断言，已接入 `npm test`）：6 个载荷净化后
结构字符归零、中英文族名与逗号连字符不误伤、`swapFamily` 第二道闸有效。

### 0k. 三道门与两条注释收口

**① 故障语料修好并挂进 CI**（审计 P2-2）：`faults/corpus.json` 4 条里 2 条已腐化 ——
`bundle-config-key` 还指着 `src/30-quicknav.js`（0.7.6 把注册搬到了 `src/26-settings-entries.js`），
`feature-dangling-ref` 的 `find` 还是契约里 `uses` 数组的单行写法（已改成多行）。
更关键的是这道「证明门还活着」的门**不在 `verify:all` 里**——一道不自动跑的自检门等于没有。
现在语料修好、`verify:faults` 进 `verify:all`（实测 5.7 秒），4 条全部让对应门按预期变红。

**② `!important` 棘轮口径对齐 + 抬高要留理由**（审计 P2-1）：
门自己的注释写「只数插件注入的 CSS 文本，不数注释」，实现却是 `client.js` 全文正则 ——
162 处里 11 处落在注释里。现在先 `stripComments` 再数（计数 162 → **123**，基线同步收紧到 123），
口径与注释终于一致。`--update` 改成**只许收紧**；要抬高必须 `--raise-to N --reason "…"`，理由写进基线文件。
背景：2026-11-29 一天内基线被抬了 27 次（77 → 162），等于这道刹车被自己拆了。

**③ `verify:texture --accept-debt` 不再吞掉当次其它失败**（审计 P2-4）：
原先 `fresh.length > 0` 时无条件 `exit(0)`，把本次累加的其他违约一起静默接受；
现在记完债仍按 `bad` 决定退出码。

**④ 零碎两条**：`zrMirrorTimer`（`10-themes.js`）终于有人清了 ——
`plugin_doctor` K3 的五条里唯一真的一条；`src/22-editor.js` 那句「1280 宽的图」注释是错的
（上传不做重编码也不缩放），按事实改写。`docs/audit-2026-11-28.md` 顶部加一行指向现行基线真源。

### 0l. README 硬限制③ 改写 + 新增「宿主本体 filter」负向门

**起因**（审计 P2-6）：README 那条「`filter` / `backdrop-filter` 挂到元素**本体**才会让它成为
`position: fixed` 后代的包含块」——**只对本体成立，对伪元素不成立**。本仓此前把它读成「一律不能挂 blur」，
于是整条否决了真磨砂；`dsh-ui-appearance` 与 `tianlight` 两家独立实现都走 `::before` 路线，
后者还把它写成了自己的契约并配了回归门。

- `README.md` / `README.en.md`：③ 改写为「只判本体」，并指出这条口径现在由门守着。
- 新增 `scripts/verify-host-filter.mjs`（**进 `verify:all`**）：注入 CSS 里任何含
  `filter` / `backdrop-filter` 的规则，选择器若不以 `::before` / `::after` 结尾即红；
  含 6 条负向自证（把 filter 挂本体必须被识别出来），否则门是空转的。
- 当前 6 个 fixture 全部通过：注入 CSS 里唯一的 blur 挂在
  `html :is([class*="sidebarCol"] i],[class*="sidebarSurface" i])::before` 上。

### 0m. README 六处数字对齐 + 把它们纳进 `verify:claims`

**起因**（审计 P2-3）：README 里六个「用户会照着做决定」的数字全部失真过，而 `verify:claims` 一条都没查：

| 口径 | 旧值 | 真值 |
|---|---|---|
| `npm run build` 拼接分片数 | 18 | **21** |
| CSS 快照字节（两态） | 60,049 | **68,486 / 68,491** |
| 编辑器抽屉宽 | 352px | **392px**（可拖 320–640） |
| 市场索引版本数 | 14 条 | **17 条**（最新 0.7.8） |
| 对比度台账组数 | 679 | **681**（同一份 README 里另一处写的就是 681） |
| `!important` 基线 | 78 / 77 | **123** |

现在六项都进了 `verify:claims` 的 `expect()` 清单（分片数现算、字节读 `contracts/css-snapshot/manifest.json`、
抽屉宽从 `src/00-core.js` 的 `ZR_ED_W_DEFAULT` 正则抽、版本数读 `market/index.json`、
组数读 `contracts/contrast-baseline.json`、基线读 `contracts/important-baseline.json`）——
再失真就红，而不是等下一次审计发现。

### 0n. 底图上传端降采样：3 MiB 的照片进库后只剩 ~0.4 MiB

**起因**（审计 `docs/audit-2026-11-30.md` · P1-2 的第二半）：`handleBgFile` 原先**原样入库**——
`IMG_MAX_BYTES = 3 MiB` 只拦文件大小，不缩放也不重编码。于是「3 MiB 上限」不是「存进去 3 MiB」，
而是「存进去 3 MiB 的**原图**」（base64 后 4 MiB）。玻璃模式下这张图会被写进注入 CSS 约 19 份
（0q 已把那 19 份换成短地址，但**库里那份原图**仍然是每个用户几十 MB 的常驻数据，
导出/备份也会把它整个带走）。

- `src/11-palette.js`：新增 `zrDownscaleImage(dataUrl, maxEdge)` ——
  位图经 canvas 降采样到最长边 **2560** 并重编码为 **WebP 0.92**；
  **SVG 原样保留**（canvas 会把矢量变成位图，`25-chat-card.js` 里那条分辨率优势会当场归零，
  而且 `data:image/svg` 前缀是 `zrKindForDataUrl` 判 texture 的依据，不能丢）；
  解码失败 / 浏览器不支持 WebP 编码 → **返回 null 退回原图**，宁可多占一点体积也不让图丢了。
- `src/22-editor.js`：`handleBgFile` 改为先降采样再入库；**缓存与库存的是同一份字节**
  （原先缓存放的是原始 `File`，入库放的是 data URL，两者会不一致）。
- `SECURITY.md`：那条「上传后一律经 canvas 重编码」的描述按**三条入口各自的真实行为**改写 ——
  品牌位 512px PNG、全局底图 1280px + JPEG 0.72、自定义主题底图 2560px + WebP 0.92；
  并补上「底图输入接受 `image/*`（**含 SVG**），SVG 只经 CSS `url()` / `<img>` 引用、绝不内联进 DOM」
  ——原写法「只接受 png/jpeg/webp、不接受 SVG」只对品牌位成立。

**验证**：新增 `scripts/test-bg-downscale.mjs`（11 项断言，已接入 `npm test`）：
SVG 不重编码且根本不建 canvas、位图裁到 2560×1920、输出是 webp 0.92、比 maxEdge 小的图不放大、
解码失败 / 不支持 webp / 非图片串都返回 null。负向自证：把 SVG 分支改成不生效，该用例立刻红两条。

**仍未验**：真实上传端到端（降采样在真浏览器里的画质与耗时）。本机没跑安装态；
另外 `toDataURL('image/webp')` 在 Chromium 上可用，但 Electron 版本差异未验——不支持时按设计退回原图。

### 0o. 审计 A.5 补测：真实 DOM 规模下的重算（结论修正）

用**真实注入 CSS + 206 个 DOM 节点**（40 张卡片 + 60 个气泡 + 侧栏 + 标签栏 + 浮动条）重测 A.4：

| CSS 文本 | 赋值（解析） | 强制重算 |
| --- | --- | --- |
| 62.5 KiB（改造后：blob 短地址） | 0.8 ms | **2.0 ms** |
| 76.1 MB（改造前：data URL × 19） | **400.6 ms** | 33.5 ms |

**结论修正**：A.5 原先担心「真实 DOM 更大，重算那 58 ms 会跟着涨」——**实测不会**。
76 MB 那一档的成本几乎全在 **CSS 解析**（400 ms，与 DOM 规模无关），之后的强制重算只有 33 ms。
即「这一档的代价是解析样式表，不是重排页面」。

**滚动帧率在本环境测不出来**：同一台浏览器上，空白页、**完全不动**、不施加任何 CSS 时，
rAF 间隔稳定在 **1000 ms**（1 Hz，典型后台页节流）——这台浏览器没有在真正合成画面，
量到的滚动数字都是环境产物。（顺带纠正一个差点写进报告的假数：早期一轮量到 p50 16.7 ms，
是因为页面已滚到底、没有东西要重绘，不是「60 fps 很流畅」。）
要真正回答「`background-attachment: fixed` 的 19 个面滚动时贵不贵」，只能在真实 Electron 客户端里量。

### 0p. 审计 A.6 补测：`background-attachment: fixed` 的真实光栅化代价（真客户端实测）

**先纠正 0o 结尾那个判断**：不是「只能在 Electron 里量」，而是**量错了指标**。

rAF 间隔**量不到**这件事：rAF 回调在主线程上按 vsync 触发，
而 `fixed` 背景的代价发生在**合成器线程**（每次滚动都重新光栅化固定背景），两者互不阻塞。
于是「玻璃开」与「整页 `blur(20px)`」的 rAF p95 都是 16.8 ms —— **看起来毫无代价，那是错觉**。
（同步 style+layout 指标同样量不到：各变体 0.10–0.13 ms/帧。）

**正确量法**：直连 Chrome 自己的 CDP，用 `Tracing` 抓 `RasterTask` 与 `Commit`。
脚本留在 `scripts/measure-glass-raster.mjs`（合成页）与 `scripts/measure-glass-raster-real.mjs`（真客户端）。

**合成页**（真实注入 CSS + 真实底纹 + 205 节点）：

| CSS | RasterTask 次数 | 总耗时 |
| --- | --- | --- |
| 玻璃关 | 98 | 4.7 ms |
| 玻璃开（`fixed`） | **313（3.2×）** | **11.0 ms** |
| 玻璃开（`scroll`，只改这一个词） | 98 | 4.9 ms |
| 整页 `filter: blur(18px)`（敏感度对照） | 99 | 5.7 ms |

**真客户端**（`127.0.0.1:3080` 的 web profile，插件已装，5518 节点，两轮）：
`fixed` 645 / 489 次 RasterTask，`scroll` 436 / 403 次 → **+21% ~ +48%**。

**结论**：① 玻璃模式确实有真实光栅化代价；② **元凶是 `background-attachment: fixed` 本身**
（不是底图、不是 blur、不是 tint）——只把 `fixed` 改成 `scroll`，RasterTask 立刻回到基线；
③ 敏感度对照证明这不是错觉：`blur(18px)` 对 RasterTask 毫无影响，而 `fixed` 涨到 313；
④ **绝对值会抖、比值才可信**（真客户端「还原」组一度比首轮还高），判读一律用同轮内相对比值。

**两个前置坑（都踩过）**：Chrome 窗口被 DSH 桌面端遮住时 rAF 被降到 1 Hz，
而 `document.visibilityState` 仍是 `visible`，单看它查不出来。

**对选型的影响**：A.3 的「按素材分派」现在有了硬依据，但方向要改 ——
`fixed` 的代价与**带图的面数量**成正比（19 个面各一个独立光栅化任务），
所以「减少带图的面」比「换掉 fixed」更可能是有收益的那条路。观感 A/B（接缝）未做。

### 0s. 底图改走 blob 短地址：玻璃模式下不再把整张图写进样式表 19 次

**起因**（审计 `docs/audit-2026-11-30.md` · P1-2 / 附录 A.4）：玻璃模式下每个「面」都要自铺一张与视口对齐的底图——
这是「半透明只透出紧挨着它下面那一层」的唯一正解；代价是同一张图的**地址文本**被写进注入 CSS **19 次**
（`glass-photo` fixture 实测计数）。用户上传的底图是 data URL，3 MiB 的图 → base64 4.0 MiB × 19 = **76 MiB 样式表**；
在 Chromium 里实测**首次解析 366 ms + 强制重算 58 ms ≈ 0.42 s**，渲染进程另多占约 73 MB 堆。

**改法：只动运行期，不动存库格式。** IDB 里仍存 data URL——导出、备份、老数据零迁移、零丢失风险；
只在「进内存缓存」这一步换成一个几十字节的 `blob:` 地址。成本模型于是从「图有多大 × 份数」变成「几十字节 × 份数」。

- `11-palette.js`：新增 `zrDataUrlToBlob` / `zrBgCacheSet` / `zrBgRevoke` / `zrBgRevokeAll` / `zrBgPrune` / `zrBgMimeOf`；
  预载与备份导入都走 `zrBgCacheSet`；删除、重置、缓存淘汰时撤销地址并清 mime 表（别让 blob 常驻）。
- `22-editor.js`：上传时直接用 `File` 建对象地址（**连一次 base64 都不做**）；换图、删图、重置同步撤销。
- `25-chat-card.js`：对话生成的两张底纹同样走短地址。
- `zrKindWithHeal` 增加可选 `mime` 形参：地址换成 `blob:` 之后 URL 里读不出类型，
  老存档「声明 photo、实为 SVG」的自愈判定靠建地址时记下的 mime 继续生效。
  两个函数仍保持**自包含**，`test-bg-kind` 的原文抠取不受影响。

**实测**：注入 CSS 从 **76.1 MiB → 62.5 KiB**（1246×）；按 A.4 同一套量法，63 KiB 档约 3 ms。
代价：启动预载时对每张要用的图各做一次 base64 解码（每张约 10–30 ms，一次性）。

**验证**：新增 `scripts/test-bg-blob.mjs`（已接入 `npm test`，17 项断言，含负向自证——
故意把 mime 分支改坏时该用例必须变红，实测红在「SVG 的 blob 地址 + mime → texture」一条）；
`npm run verify:all` exit 0；既有 48 个测试全绿。

## 0.7.8（2026-11-30）· 纹理底图在玻璃模式下看不见

### 0t. 收口摘要 + `!important` 分布诊断门 + 真客户端可访问性核对

**① 收口摘要**（新增 `docs/audit-2026-11-30-closeout.md`）：把本批 11 条问题、一个架构性结论、
留下的资产、还没做的事、以及「怎么看细节」收成六节，让一个月后回来的人不必重走一遍。
其中第六节记的是 **`!important` 压降的两条路都实测不通**（见下）。

**② `!important` 分布诊断门**（新增 `scripts/verify-important-map.mjs`，**只读**，不改任何东西）：
分析**注入后的 CSS**（源文件里 CSS 是字符串拼接，切不出「哪几条属于同一条规则」），输出：
① 单规则内的多条（合并声明能省多少）；② 同一声明文本的重复（能收拢成一条规则的）；
③ 同族选择器各自写了一遍（能用逗号列表合并的）。

分布结论：`html,body` 与 `[style*="--dsw-alias-"]` 各 233 处 —— **架构使然不是浪费**
（前者给后代继承、后者压宿主的同名规则，作用对象不同，不能合并）；
18 条玻璃面规则各 6 处。

**③ 两条压降路都实测过，都不通**（所以这批没动 `!important`）：
- **「列表型属性写一次」**（`background-attachment:fixed` 而非 `fixed,fixed`）：浏览器确实按层数补齐
  （真浏览器验证：`fixed` → 计算值 `fixed, fixed`），CSS 短 570 字节 ——
  但 **`!important` 条数不变**（一条规则仍是 6 条声明，只是每条的值短了），对棘轮毫无帮助，
  却引入了需要真机验视觉的风险 ⇒ **已回退**。
- **`background` 简写**（6 条 → 1 条，能省 72 处）：**实测解析失败** —— 多层背景用简写时，
  只要有一层语法不完整，整条简写作废，计算值变成 `background-image: none` ⇒ 不通。

⇒ **结论写进摘要第六节：暂时别动它。** `verify:important` 只数不判对错，改错了没有任何门会红，
而真机视觉要人看。真要往下压，先做「找一个能被门证明安全的批次」或「换架构（18 条规则合并成
一条 + CSS 变量）」。

**④ 真客户端 DOM 级可访问性核对**（补上审计里那条「未覆盖」）：真客户端 5518 节点逐项实测，
**零缺陷** —— 276 个可聚焦元素全部有可读名、132 个 button 无「图标按钮缺名」、2 张 img 都有 alt、
无正数 tabindex、无重复 id；主题自己有 `:focus-visible` 规则、`outline:none` 只用在
`:not(:focus-visible)` 上（正确做法）、**尊重 `prefers-reduced-motion`**（开关动画归零 +
全局 animation/transition 压到 0.001ms）；当前纯配色态实测对比度 12.8–13.8:1（深浅两态全主题另有
`verify:contrast` 的 681 组台账守着）。

verify:all exit 0；52 个测试全绿。

### 0u. 底图丢失的退化与提示：不再露白，也不再静默

**起因**（真机复验时撞上的新缺陷）：pref 说「有底图」（`source=image` + `key`），
但 **IndexedDB 里那张图不在** —— 换 origin 就会这样（web profile 换端口 / 换浏览器 / 清站点数据）：
pref 能从服务端镜像恢复，**图字节只在浏览者的 IndexedDB 里，恢复不了**
（仓库里 `recovered-textures/` 与 `backup-recovery-2026-11-29/` 就是用户手工捞回来的痕迹）。

**后果比「底图没显示」更严重**：玻璃分支会 ① 给 `appFrame` 铺一条**空 url** 的 background-image；
② 把 `mainSel` 刷成 transparent、只给 `_centerCol` 留一层半透明底色
⇒ 主栏实际渲染成**全透明**（真机读数 `_centerCol` 的 background-color 是 rgba(0,0,0,0)），
连主题底色都没了，界面直接露白。

**而且没有任何提示**：以前只有诊断日志里记一笔 `bgUrl: ""`（真机 11-29 的 client-report.log 里就是空的），
用户只看到「底图没了」，没有任何解释 —— 与本仓反复吃过的「静默失败」同一类。

**改法**

- `src/20-tokens.js` · `bgCssFor`：玻璃分支入口加 `if (!bgUrl) return mainRules(mainSel);`
  —— 玻璃的语义是「透出底图」，没有底图就没有玻璃，退回主题底色是唯一正确的行为。
- `src/20-tokens.js` · `applyTokens`：打 `<html data-zr-bg-missing="1|0">`（声明有底图但没取到 = 1）。
- `src/22-editor.js`：面板据此显示一条人话提示（`zp-note` + `role="status"`）与「知道了」按钮；
  一次会话内不重复打扰。8 语新键 `panel.bg.missing` / `panel.bg.missingClose`（真源 i18n/*.json）。
- `contracts/host-contract.json`：attributes 登记 `data-zr-bg-missing`
  —— `verify:host` 自己把新属性拦下来了（这条门做了它该做的事）。
- `scripts/smoke-panel.mjs`：加 `--bg-missing 1|0` 参数，供渲染层回归用例使用。

**验证**

- 新增 `scripts/test-bg-missing.mjs`（产物层 13 项）与 `scripts/test-bg-missing-panel.mjs`（渲染层 4 项，
  复用 smoke-panel 的沙箱把面板**真的渲染一遍**，确认提示文本出现在面板文案里 —— 「源码里有这段代码」
  不等于「用户看得到」）。两条都做过负向自证（去掉早返回 / 让提示永不渲染 → 立刻红）。
- 真客户端终验：缺失标记 1、url("") 数 0、attachment:fixed 数 0、_frame 底色 rgb(235,229,213)（不再露白）。
- verify:all exit 0；54 个测试全绿。

**根因仍在**：本轮只保证「丢了不露白、不静默」。要不要让服务端也存一份图字节（像 pref 镜像那样），
是产品级决策（体积 / 隐私 / 备份策略），不由审计单方面定。

### 0v. 用户底图的服务端副本（A2）：换 origin 不再丢图

**起因**（真机复验时查出来的根因）：底图字节原先**只**存在浏览器的 IndexedDB 里，
而偏好（含底图引用键 `img_xxx`）存在 localStorage **+ 服务端镜像** —— 换 origin（web profile 换端口 /
换浏览器 / 清站点数据）就只剩键、没了字节，主题变成「有引用没图」，而且**静默**
（服务端 textures/ 里有同内容但不同名的文件，key 与文件名的对应关系从没保存过）。

**方案 A2（用户拍板）**：上传的底图**额外**写一份到服务端 `~/.dsh/dsh-zhuoer-theme/user-images/`。

- **服务端**（`index.js`）：
  - `userImagesDir()` = `dir()/user-images`，**与 `textures/` 分开**（后者装 AI 产物）；
  - `user-images.json` 记 `key → {file, bytes, mime, at}`；
  - 路由 `POST /api/user-image`（上传）、`GET /api/user-image?key=`（按 key 取回）、
    `DELETE /api/user-image`（全清）——都带 `isOwnClient` 来源校验；
  - 文件名 = `sha256 前 16 位 + 扩展名`（白名单 `.jpg/.png/.webp/.svg`，防路径穿越）；
    同一张图重复上传**不产生第二份**；单张上限 4 MiB；
  - `zrClearUserImages()` 导出让「恢复默认设置」能连目录带映射表一起清。
- **客户端**（`src/11-palette.js` 等）：
  - `zrPushUserImage`（上传，**失败不阻塞**，本地那份照常工作）、
    `zrFetchUserImage`（按 key 取回）、`zrDeleteUserImages`（清理）、`zrRestoreUserImages`（回补）；
  - 编辑器上传与对话生成两条入口都**双写**（本地 + 服务端）；
  - 启动预载时若 pref 声明了底图而 IDB 里没有 → 从服务端**回补**（取不到就维持 P1-3 那条提示，不静默）；
  - 「恢复默认设置」连服务端那份一起清 —— 这是 A2 承诺的「可独立清理」。

**隐私边界**：只在**本机** `~/.dsh/` 下，不出网（唯一的出站动作仍只有 AI 生成）；与 AI 产物分目录；
文件名按内容指纹（不泄漏原文件名）；用户始终有一条明确的「清干净」路径。

**验证**：
- `scripts/test-user-image.mjs`（源码层 27 项）：目录分离 / key 与文件名白名单 / 内容指纹去重 /
  三路由 / 来源校验 / 清理 / 客户端双写与回补。
- `scripts/test-user-image-e2e.mjs`（**端到端 20 项**）：真模块 + 真 HTTP + 真文件读写 ——
  上传 / 按 key 取回（字节一致）/ 拒绝非法 key / 拒绝外部来源 / 落盘位置 / 内容指纹去重 / 清理 /
  **真实 ~/.dsh 没被碰**。
  这条用例第一版用「改写源码 + vm 跑」的沙箱，**改写没命中就写进了真实的 ~/.dsh**
  （已清理干净，并改成宿主真实的 `ctx.profileContext.dir` 机制 + 逃逸守卫）。
- verify:all exit 0；56 个测试全绿。

**真机端到端（2026-12-01，桌面端 profile，用户亲手传图）**：

- 上传两张底图（新建「奢华极简」：暗 758,054 B / 浅 40,398 B，都被客户端降采样成 WebP）→
  `…/user-images/` 落两个按内容指纹命名的文件、`user-images.json` 记两个 key；
  `GET ?key=` 取回 **200 + image/webp + 758,054 B**（与上传一致），不存在的 key → 404。
  pref 镜像里那条主题的 `bg.key` / `bg.keyLight` 与映射表的两个 key 对得上。
- **此前同一操作一直不落盘**，而根因不在 A2 代码：出问题时页面是 13:46 之前载入的，
  跑的是 **A2 构建之前的客户端 bundle** —— `zrPushUserImage` 在那份 bundle 里根本不存在，
  上传请求从未发出。重启宿主后页面重载磁盘上的新 bundle，同样的两次上传都是 200。
- 由此补一条**观测面**：`…/user-image.log`（只记请求元数据与结果码：方法 / 是否带客户端头 /
  origin / referer / 200·403·413·400 / key·file·字节数；**不记图字节、不记 UA**，128 KiB 轮转一次）。
  理由是这次暴露的真问题：**「上传后目录不存在」与「请求根本没发」在磁盘上是同一个现象**
  （两者都是什么都没有），只能由服务端一侧留痕区分。

**回补路径真机验过（2026-12-01，用户把桌面端 IDB 里的记录全删掉再刷新）**：

刷新后启动预载算出「被 pref 引用、但 IDB 里没有」的键，逐个 `GET /api/user-image` —— 三条 GET 对三个键：

| key | 结果 | 说明 |
|---|---|---|
| `img_mx4ayamdkegl` | `200` + 758,054 B | 与上传时字节数一致 |
| `img_mx4b4jdxesez` | `200` + 204,794 B | 同上 |
| `img_mx1rq0pnm4hk` | `404` | A2 **之前**传的图，服务端没有副本 |

这条 404 恰好把「单张失败不牵连其它」也验了：另外两张照常回补，只有一个槽维持「底图丢了」的提示。
三条 GET 的时间戳（同一秒）与 key 都能在 `user-image.log` 里对上。

**仍未验**：换 origin 的整场组合（web profile 换端口后，pref 镜像来自另一份 profile、IDB 从零开始）；
本次是用「就地清空 IDB」逼近的，触发条件与取回通路相同，差的是 pref 的来源。

### 0v-2. 换 origin 接不上：镜像首拉的闸门（P1，2026-12-01 真机坐实）

**现象**：`dsh web` 换个端口（= 换 origin，浏览器里 localStorage / IndexedDB 都是空的）之后打开，
主题没接回来 —— localStorage 里只剩 `{"mode":"light"}`，看不到任何自定义主题，底图自然也没有。

**根因有两层，第二层是数据损坏**：

1. **覆盖判定只看时间**：启动期的「模式对齐」会先 `writePref({mode})`，把本地 `savedAt` 抬到**当前时间**，
   于是镜像（几天前的 `savedAt`）永远输给这份本地存档 —— `zrPrefShouldTakeRemote` 直接拒掉；
2. **那一笔默认值还会被推上去**：`writePref` → 400ms 去抖 → `POST /api/pref`，
   把用户那份「有主题」的镜像换成一份只有 `{"mode":"light"}` 的空壳。
   之后 pull 拿回来的就是空壳 —— 所以「换 origin 不丢」在真机上表现为「主题全没了」，而且**镜像也一起没了**。

**修法**（`src/10-themes.js`）：

- 判据加第三个维度：`ZR_LOCAL_STORE_AT_BOOT`（本次页面加载**开始时**本地有没有存档）。
  加载时压根没有存档 = 没有任何用户编辑需要保护 → 镜像（只要真带 `savedAt`）直接接管。
  取值必须放在模块作用域（早于任何 effect），否则启动期那一写就把信号抹掉了。
- **首拉闸门**：`zrPrefPullDone` 之前，镜像推送到此为止只压着不发；首拉落地后
  **只在「本地本来就有存档、且镜像没接管」时**才补推那一笔 —— 全新 origin 的默认值一律不推
  （宁可这一趟不建镜像，也不许用默认值覆盖别人的镜像）。4 秒兜底放行，避免推送被永久卡死。

**真机验证**（`dsh web` 另起实例 `:3410`，web profile，真 origin = 全新）：

| 检查点 | 结果 |
|---|---|
| localStorage 是否采纳镜像 | `theme=cmx0jsz2gfr4`、`customThemes=[墨韵宣纸]`、`savedAt` 保持镜像原值 |
| 主题真的生效了吗 | `--dsw-alias-bg-base = #ebe5d5`（墨韵宣纸浅色），不是内置默认 |
| 镜像有没有被覆盖 | **没有**：`savedAt` / mtime 都还是原值（修之前同一操作会让它变成空壳） |
| 底图回补 | 服务端没有副本时 `GET 404`；补上副本后 `GET 200 · 397,268 B`，注入的 CSS 里出现 `blob:http://127.0.0.1:3410/…` |

**测试**：`scripts/test-pref-mirror.mjs` 25 例（新增 4 条：全新 origin 采纳、全新 origin 不推默认值、
有存档时压着后补推、省略第三参保持旧语义），并做了负向自证（把闸门改成恒 `false` → 立刻红）。

### 0v-3. 审计收口尾项：声明串的纵深断言 + 注入 CSS 体积上限（2026-12-01 下午）

按 `docs/audit-2026-11-30.md` 逐条复核（13 条：12 条已落实、P3-2 只清了一半）时发现两个「建议了但没做」的口子，
这次补掉，并把审计文档里 10 处指错的节号（都写「见 A.8」，而 A.8 是「本节未覆盖」）改正：

- **`importantDecls` 纵深断言**（P1-1 修法第 3 条）：键名不合规、或值里带左/右花括号与分号的声明一律丢弃
  （不是抛 —— 一条坏 token 不该让整份主题失效，但 `console.warn` 一次）。为什么这条才是最后一道：
  前面的白名单都发生在「值还没进样式表」这一层，而这里是**唯一拼 `k: v !important;` 文本**的地方。
  `test-css-escape` 从 15 项加到 26 项，负向自证过（值检查改成恒 false → 立刻红在「花括号漏进了声明串」）。
  **兼容性**：`verify:css-text` 六个 fixture 逐字节不变，说明现网没有 token 带结构字符。
- **注入 CSS 体积上限**（P1-2 验证命令里那条）：`verify:css-text` 增加 `CSS_TEXT_MAX = 2 MiB`。
  基线逐字节比对守「变了」，这条守「量级对了」——当年 3 MiB 照片写成 data URL 是约 76 MiB 文本，
  而那种场景下基线要先「新写一份」才会红。负向自证：上限临时改成 1000 → 六个 fixture 全红。

### 0w. 玻璃面取景：做过一个开关，真机裁决后撤掉（记录在案）

**起因**（审计 `docs/audit-2026-11-30.md` · A.6）：玻璃模式下每个面都自铺一张底图，
`background-attachment: fixed` 让纹路跨面连续（无接缝），但每个带图的面一个独立光栅化任务——
真客户端实测 RasterTask 比改用 `scroll` 多 **21%~48%**（CDP Tracing，合成页与真客户端两份对照一致）。
接缝差异只能靠眼睛看、量不出来，所以**先做成用户可见的开关**（`pref.bgFixed`）让用户裁决。

**真机裁决（2026-12-01，用户在桌面端重启宿主后实测）**：

| 取景 | 真机表现 |
| --- | --- |
| `fixed`（对齐视口） | **滑动很顺畅**，卡片 / 表格斑马纹里的图与底图连续，无错位 |
| `scroll`（随内容滚动） | 滑动时**对话卡片、表格斑马纹里的图与底图明显错位** |
| 真实首页整体 | 「没法测具体数据，但是还是比较顺畅」 |

**结论：撤掉这个开关，玻璃面写死 `fixed`。** 理由是这次实测把数据翻译成了体感：

- **省下的量感知不到** —— 21%~48% 的 RasterTask 差，真机滑动没有可察觉的差别；
- **代价一眼可见** —— `scroll` 让每个面按**自己的盒子**取景，卡片与表格斑马纹里的图
  与主栏那张底图对不上（这正是 0.7.5 当初选 `fixed` 的原因，如今被真机再次确认）。

收益不可感知、代价一眼可见 ⇒ 不给用户这个选择。**留什么、撤什么**：

- **留**：量具（`scripts/measure-glass-raster.mjs` 与 `measure-glass-raster-real.mjs`）、
  报告 A.6 的实测数据与真机结论、`src/20-tokens.js` 里写死 `fixed` 的理由注释、
  以及口径门 `scripts/test-bg-fixed.mjs`（断言「所有带图的面都是 fixed」且「代码里不存在
  可切换的 `bgFixed` 分支」）—— 防止以后有人凭「数据好看」就动观感。
- **撤**：`pref.bgFixed`（默认 pref、readPref 归一、`bgCssFor` 传参）、设置面板那一行、
  8 语 i18n 键 `panel.bg.fixedRow` / `panel.bg.fixedHint`。

**顺带修正了审计报告自己的一条建议**：A.3 原先建议「按素材分派 blur / 少带图的面来降光栅化成本」，
前提是这个成本**用户能感觉到**。真机证明感觉不到 ⇒ 那条路线**降级为不建议做**，
现有「每面自铺 + fixed」架构**保持不变**（不是「因为没测才没改」，是「测了、量了、看过接缝，确认它是对的」）。

### 00. 新增「笔触 / 雾」量尺：让「好不好看」第一次可量

**动机**：讨论如何让 AI 生成的 SVG 底纹更好看时，发现**没有尺子**。原契约
`contracts/texture-luminance.json` 量在 **320×200** 上——那是为「文字对比度」服务的口径，
而 320 宽是 3200 画布的 **1/10 下采样**：2.0px 的细线到 320 宽只剩 0.2px，被平均成一抹薄雾。
于是「这张底纹像笔触还是像脏了」在旧口径里**根本不可见**，调参只能靠肉眼猜。

**新增**（纯加法，既有 48 行对比度数据**逐值零改动**、`knownDebt` 原样保留）：

- `scripts/lib/texture-ink.mjs`：定义量尺与判读。按真实渲染尺度（**1390×869**，与
  `bgCssFor` 同构的 `cover` 铺放）量三个数：
  `haze`＝alpha ≥1% 的有墨面积、`solid`＝alpha ≥15% 的实线面积、`strokeRatio`＝实线/有墨。
- `scripts/measure-texture.mjs`：第二遍按纹理文件去重后量 ink，写进契约的 `ink` 块
  （24 张纹理，`canvas: "1390x869"`）。
- `scripts/texture-report.mjs`（`npm run report:texture`）：**量任意文件**——包括对话生成的
  SVG——并与内置参考带对照，支持 `--against <内置底纹>` 逐项看差。

**实测标定**（这就是「为什么饕餮纹看着是雾」的答案）：

| | haze% | solid% | strokeRatio% | 判读 |
|---|---|---|---|---|
| 内置线稿参考带（22 张） | 1.16–2.52 | 0.11–0.41 | 4.5–25.5 | — |
| `bg-dash`（琥珀，用户认可） | 2.05 | 0.26 | 12.5 | 笔触 |
| 青铜饕餮纹（AI 生成） | **11.19** | **0.02** | **0.1** | **雾** |

根因在同一次实测里也清楚了：饕餮把画布做到 3200（是 dash 的 2 倍），线宽却还是 2.0–4.6px，
渲染后只剩 0.9–2.0px；`stroke-opacity` 又只有 dash 的 1/2～1/3。**线更细、更淡，就靠"加密度"补总量**，
结果是一片均匀薄雾——墨的总量反而是 dash 的 2.3 倍，却没有一条实线。

**为什么不做成判「合格/不合格」的门**：纸纹/颗粒类底纹（vintage-paper）在这些数上天然落在
「雾」那一侧（haze 33.97%、solid 0%、stroke 0%），那是**设计意图**；用同一把尺子判合格会误伤它。
所以门只判三件机械事实（`verify:texture` 新增）：① 契约有 `ink` 块；② `ink.canvas` 与实现常量一致
（口径变了没重测 ⇒ 红）；③ 每张纹理都有 ink 行（加图/换图没重测 ⇒ 红）。
负向自证：删掉 `ink` 块后 `verify:texture` 立即判红。

### 0. 真因：磨砂判据看错了东西（对话生成的主题首当其冲）

**症状**（用户报）：「我当前主题是青铜饕餮，设置如图一，左侧栏没有透出底纹；图三是默认的琥珀主题，却能正常透出底纹。我在想是不是自定义主题的底图放的位置不对？」

**实测**：位置没放错。同一张「线稿」在两条来源下行为不一致，烤的是**判据用错了维度**：

| | `bgIsImage`<br>（图从哪来） | `bgKind`<br>（图是什么） | 磨砂 |
|---|---|---|---|
| 琥珀（内置 `bgSource='theme'`） | false | texture | **开不了** → 线稿看得见 |
| 青铜饕餮（对话生成，线稿存成自定义图片） | **true** | texture | **被开了** → 线稿被 5px 高斯糊掉 |

`backdrop-filter: blur(5px)` 对 1px 宽、alpha ≤ 0.11 的细线是**毁灭性**的：
线宽被摊到 ~10px，幅度从 20-40 级掉到 1-2 级 —— 也就是「主栏看得见大圆盘纹样，
侧栏一片平」。代码注释从 0.7.7 起就写着「只对照片底图开：纹理是极淡线稿，糊了看不出」，
但实现看的是 `bgIsImage`（来源渠道），而不是 `bgKind`（素材类型）。

**为什么偏偏是对话生成的**：`25-chat-card.js` 把 AI 画的线稿一律存成
`bg: {source:'image', key, kind:'texture'}` —— `source='image'` 让 `bgIsImage` 为真，
`kind='texture'` 才是真相。两者在这一条路径上正好相反。

**改动**：`sideGlass` 的判据改成 `o.bgIsImage === true && isTexture !== true`。

**为什么门禁没抓住**：`verify-glass-layer` 的 `texture+glass` fixture 用的是 `bgSource='theme'`
（`bgIsImage=false`），磨砂本来就不开——它对「只该对照片开」这条判据**没有覆盖力**。
新增 `chat-texture+glass` fixture（63,073 B，进逐字节快照），并做了**负向自证**：
把判据换回旧版后，这条 fixture 立刻判红（A3），另外两条仍绿——
证明它抓的正是这条缺陷，不是别的。

### 1. 玻璃地板分档：线稿不再套用照片那一档

**症状**（用户报）：「如果是主题默认的线条纹理底图，侧栏开了透明度，看不到底纹」。

**真因（实测，不是猜的）**：玻璃地板 `GLASS_FLOOR_FALLBACK = 0.45` 是**照片**那一档——
照片有大面积低频区（天空、皮肤）压在字上会实打实掉对比度，所以必须留一层底色托着。
而纹理（线稿）**直接复用了它**，于是：

| | 侧栏保留量 | 相对主栏 | 墨差（实测） |
|---|---|---|---|
| 改前（纹理用 0.45） | 0.385 | **65%** | 22.8 → **8.8 级** |
| 改后（纹理用 0.30） | 0.490 | **82%** | 22.8 → **11.2 级** |

用户自己的标定是「19 级判不明显、33 级才看得清」——改前侧栏的 8.8 级根本够不着。
而**主栏恒为 `vis × 0.7 = 0.595`**（同一张图、同一个上限），所以「侧栏只有主栏的 65%」
是纯粹的档位错配，不是设计意图。

**为什么 0.30 这个数不是拍脑袋**：两个约束同时收敛到它——
① 纹理侧栏的最大保留量不得超过 `contracts/texture-luminance.json` 里**已验证过**的合成档
（`alpha: 0.7`），否则就是拿没验过的情形去压字；
② 它又不得低于主栏在最坏情况（可见度拉满 ⇒ 主栏保留 0.7）下的保留量，否则侧栏比主栏还透。
再低超过契约档位，再高侧栏比主栏还实。

**改动**：
- `src/20-tokens.js`：新增 `GLASS_FLOOR_TEXTURE = 0.30`，`zrGlassFloorFor` 对 `kind === 'texture'`
  返回它（原来返回照片那档）；
- 抽出 `zrGlassBaseAlpha` / `zrGlassKeepRatio` / `zrMainKeepRatio` 三个纯函数，把「这个面还剩多少底图」
  写成可断言的表达式，而不是散在 CSS 拼接里的算式。

### 2. 修一条漏标：自定义主题选「用主题底纹」时没打 texture 标记

`specBg.source === 'theme'` 那条分支原来只设 `bgUrl`，没设 `bgKind` ⇒ 线稿被当成**照片**去跑
限幅求解器（`zrPhotoCapFor`），而求解器取像素时**只读 RGB、忽略 alpha** ——线稿的透明区 RGB 全是
黑，求解器看到的是一张几乎全黑的图。已补上 `bgKind = 'texture'`（`normalizeSpec` 本来就保证
`source === 'theme'` ⇒ `kind === 'texture'`，只是渲染侧没读）。

### 3. 新增玻璃地板门（A/B 关系断言，含负向自证）

`scripts/verify-glass-floor.mjs`（接进 `verify:all`）。它判的是**数与数之间的关系**，
不是某个魔法值：

- ① 纹理最大保留量 ≤ 契约 alpha（0.7）；
- ② 纹理最大保留量 ≥ 主栏最坏保留量（0.7）；
- ③ 体感下界：默认可见度下玻璃 70% 时侧栏保留量 ≥ 主栏的 80%；
- ④ 照片兜底地板未被改动（0.45）；
- ⑤ 纹理地板 < 照片地板（否则等于没修）；
- ⑥ **负向**：把地板换回旧的 0.45 重算，③ 必须不再成立（旧值只有主栏的 66%）——证明门抓得住原缺陷；
- ⑦ CSS 级：真实注入的 CSS 里侧栏 alpha 必须等于按新地板算出的值，且与旧值不同（防「常量改了没接上」）。

另在 `verify-css-text.mjs` 新增 `glass-texture` fixture（63,073 B）——改地板前纹理玻璃路径
**从来没进过逐字节快照**，改错了不会显形。

### 还没验的

真机三形态（桌面端 / Web / 折叠侧栏）与「线稿在侧栏的观感」**没有**在真实宿主观测过——
本批只做到「结构合规 + 门禁全绿」。另外：**内置 12 套线稿本身仍然很淡**（最坏墨差 22.8 级，
这是素材的既有事实，改 CSS 改不动），所以「侧栏能看见线稿」与「线稿够浓」是两件事；
后者要换素材。

## 0.7.7（2026-11-30）· 侧栏真磨砂 + 玻璃层结构门 + 底图明暗双槽

依据：`docs/report-ui-appearance-glass-borrowing-2026-11-30.md`
（对照 `dsh-ui-appearance` 的玻璃实现，逐项核实后取其中三条落地）。

### 1. 侧栏从「合成式假玻璃」补上一层真磨砂

**原来是什么**：0.7.1 起玻璃模式是**合成式假玻璃**——每块面自铺一张与视口对齐的
`background-attachment: fixed` 底图，再压半透明染。好处是纹路跨面连续、不依赖
`backdrop-filter`；代价是**照片在侧栏后面始终是清晰的**，透出来的只是「变淡的清晰照片」。
`backdrop-filter` 只在注释里留着，`GLASS_BLUR_PX` 因此成了死常量（全仓唯一引用在注释块内）。

**为什么敢加了**：README 里那条硬限制（「`filter`/`backdrop-filter` 会让元素成为
`position: fixed` 后代的包含块」）只对**元素本体**成立。挂到 `::before` 上，伪元素没有后代，
既不会给出包含块，也不会当 CSS Backdrop Root 裁掉溢出浮层——这是上游用两个 issue 换出来的结论。
本仓宿主实测也支持这条路：`.sidebarCol` 本体不设 `position`，`.frame::before` 是 Windows
标题条（在 frame 上，不在侧栏内），抽屉态由宿主自己的 `position:absolute; z-index:71` 接管。

**怎么改**（`src/20-tokens.js` 玻璃分支）：底图是**照片**时，给侧栏族加
`::before{position:absolute; inset:0; pointer-events:none; z-index:0; backdrop-filter:blur(5px) saturate(110%)}`，
并把直接子层提升为定位元素——宿主把侧栏内容包在 `div[data-slot=sidebar]{display:contents}` 里，
所以 `> :not([data-slot])` 与 `> [data-slot] > *` 两条必须一起写，不提升就会被自己这层糊掉。

四条取舍：

- **只给侧栏，不给卡片**：卡片/气泡/表格自己铺着同一张对齐底图，背后没有可模糊的东西；
- **只对照片，不对纹理**：纹理是极淡线稿，糊了看不出，只白付一遍整窗光栅；
- **不新增滑块**：半径沿用旧常量 `GLASS_BLUR_PX`（真机回调后落到 **5px**，见下节第 4 条），
  滑块 0 仍走早返回，「0 = 与没这功能逐像素一致」不受影响；
- **不抬 `!important`**：侧栏 `::before` 在宿主里没有竞争规则，棘轮保持 162（本轮实测）。

### 2. 修一条「看着有、其实没连上」的死选择器

`hiddenInEmpty('html ' + sideSel)` 生成的是 `html[attr] html …` —— html 不可能是 html 的后代，
整条规则永不命中。本轮实测：玻璃模式注入 CSS 里唯一一条死规则就是它（1 条，两段选择器）。
改成 `hiddenInEmpty(sideSel)` 后，「底图关闭 → 侧栏磨砂同关」才真的连上（口径甲：底图关掉，
磨砂也关）。这条现在由新门的 A6 钉住，写回去会直接红。

### 3. 新增玻璃层结构门（A1–A6）

`scripts/verify-glass-layer.mjs`（接进 `verify:all`）+ `scripts/test-glass-layer-gate.mjs`
（接进 `npm test`）。读真实 `applyTokens` 产物、零浏览器、零新依赖：

- **A1** `backdrop-filter` 只许出现在 `::before` 上（挂容器本体即红）；
- **A2** 玻璃规则必须同时带 `position:absolute` / `inset:0` / `pointer-events:none`；
- **A3** 只有照片底图允许有玻璃层（纹理有玻璃层即红；照片没有玻璃层也红）；
- **A4** 只许挂侧栏族，不许挂 `_frame` / `_centerCol` / `_mainPanel`；
- **A5** 「底图关闭 → 侧栏 `::before` 关掉」必须存在（否则磨砂会留在关掉底图的界面上）；
- **A6** 全表不许出现 `html[attr] html …` 死选择器。

负向验证五种坏法各判一次红（blur 挪本体 / 抽掉伴随声明 / 纹理塞玻璃 / 删掉关闭规则 /
写回死选择器），并用 `--css` 喂坏文件证明整条门 exit 1。这条门守的是「三个月后有人图省事
把 blur 加到容器上」——README 那条硬限制当年就是因为这件事放弃模糊的。

### 核实后**不做**的三项（结论留档，别反复重查）

- **`--dsw-alias-interactive-bg-hover-solid` 不补烘**：宿主把它定义为
  `--dsw-static-neutral-bluish-75/800`，消费点是 chat 的常驻底色按钮、compaction 按钮悬停、
  输入框「+」、以及**图片轮播的悬停箭头**（压在照片上）。语义就是「压住下层的不透明悬停」，
  在照片上方不能换半透明——维持现状，不改。
- **不接管 `--dsw-menu-backdrop-filter`**：宿主把它定义在 `[data-menu-material]` 元素作用域上
  （`blur(40px) saturate(150%)`），写在 body 上赢不了元素作用域；本机 profile 还有 5 处第三方
  消费（archive-manager / automation / mnemon ×2）。代价大、原方案还无效，进 backlog。
- **不用自持 fixed 背景层替换 `_frame` 底图**：上游那条路线要重验 Windows 顶栏打孔与右栏全屏
  两个宿主坑（它为此开了两个 issue），本仓 `_frame` 锚定现在工作良好，不动。

### 门禁

`node build.mjs` exit 0；`verify-css-text --update` 重采 **4** 个 fixture；`npm test` **exit 0**
（含新门与新负向用例，`verify:important` 棘轮仍 162）。

顺带补上一个覆盖洞：原来 3 个 fixture 的 `sidebarGlass` 都是 0，走 `glass <= 0` 早返回，
**整段玻璃 CSS 从来没进过逐字节快照**。新增 `glass-photo` fixture（照片 + 滑块 62），
现在玻璃分支的形状由结构门判、其余一切改动由文本门判。

### 6. 已知缺陷：纹理底图在玻璃模式下看不见（**同批记录，未修**）

用户报：「主题默认的线条纹理底图，侧栏开了透明度，看不到底纹」。实测（原始分辨率逐像素，ΔL 为 0-255 级）：

| 场景 | 墨像素占比 | ΔL p99 | ΔL max |
|---|---|---|---|
| 内置线稿原图 · 左侧 22%（侧栏所见） | 1.50% | 9.8 | 20.7 |
| 侧栏 + glass 70%（tint 0.615） | 1.50% | **3.8** | **8.0** |
| 主栏 + glass 70%（tint 0.405） | 1.85% | 3.6 | 13.6 |

两个原因：**主因**是内置线稿本身太淡（`bg-soft-zhuoer.webp` 的 alpha 极值只有 45/255，整幅墨像素
仅占 2.13% 且集中在右侧 25%，按用户标定「19 级即不明显」它本来就在那一档）；**次因**是玻璃的
tint 盖在墨上（侧栏 tint 0.615 把墨差乘到 39%），而非玻璃模式把纹理铺在主栏 `::before` 上
（底色不透明、墨在上）所以反而更清楚。

要修得让纹理**每个面自铺一份**（否则一份图叠两份墨会错位重影），这改的是视觉，必须真机看三档
玻璃才敢定；本批不改。判据与两条待定项记在 [`docs/backlog.md`](docs/backlog.md) 的 T1。

### 还没验的

真机三形态（桌面端 / Web / 折叠侧栏）与「照片上磨砂的观感」**没有**在真实宿主观测过——
本批只做到「结构合规 + 门禁全绿」。观感要 dev-sync 后在窗口里看一次才算验收，别当成已验收。

**2026-11-30 14:00 补（用户控制台实拍）**：Web 形态已生效——与宿主同源的 profile 是符号链接安装，
刷新客户端 bundle 后
`getComputedStyle(document.querySelector('[class*="sidebarCol" i]'), '::before').backdropFilter`
返回 `blur(8px) saturate(1.1)`。**仍未验**：桌面端与折叠侧栏两种形态、以及 8px 在照片上的观感
（用户尚未给观感结论）。

### 4. 观感回调：8px → 5px（2026-11-30 14:0x，真机第一次上眼）
8px 是 0.7.1 注释里的旧值，**从没在任何真机上过眼**——本批把它复活后用户当场判「太重了」。
降到 **5px**（同一条越界也是「模糊到能读出磨砂、又不会被读成低分辨率」的经验区间）。

为什么不是「加个滑块让用户自己调」：这个数只影响一种面（侧栏）、且与「通透度」正交，
再开一个滑块会把「一个滑块 = 一整套玻璃」的叙事拆散。调一次落死值、写清可调点就够。

改动：`src/20-tokens.js` 的 `GLASS_BLUR_PX` 8 → 5，重采 CSS 文本基线（`glass-photo` fixture 会跟着变）。
结构门不看半径数值，因此仍绿；`verify:important` 未受影响。

### 5. 自定义主题的底图：深色 / 浅色各一张（照片也支持）

**原来错在哪**：存档里早就有两个槽（`bg.key` / `bg.keyLight`），但只有 AI 生成会一次填两张；
编辑器手传只写 `bg.key`，而且渲染端把**照片**钉死在 `key` 上——于是「浅色用浅水彩、深色用暗水墨」
这件事，用户只能靠建两个主题（两套配色）绕过去，同一套配色做不到。

**为什么当初要钉死**：a965357 之前，先建主题会往 `keyLight` 塞一张纸纹；用户改传自己的照片后，
那槽还留着旧纸纹，浅色模式就会显示一张不是用户传的图。当时没有按槽记类型，只能一刀切。

**现在怎么改**（三处）：

1. **按槽记类型**：新增 `bg.kindLight`（`photo` / `texture` / 空）。空 = 老存档，渲染时沿用旧规则
   ——线稿可信、照片不可信，所以老照片主题的行为**逐像素不变**。
2. **挑图抽成纯函数** `zrPickBgUrl`（`src/20-tokens.js`）：照片按模式各取各的、**永不反相**
   （照片反相 = 负片）；只有深色那张时浅色**用同一张**，不做任何临时调色；老纹理主题缺浅色图
   仍按旧惯例反相顶（这条不能删，删了老主题的浅色会变回没图）。
3. **编辑器两个上传槽**：深色（主图）+ 浅色（可选，带移除）。换主图时若浅色槽**明确是照片**就留着，
   否则连同旧键一起回收——那条「旧纸纹顶掉用户照片」的路径在写入侧也堵死。

**验收**：新增 `scripts/test-bg-pair.mjs`（8 组用例 + 72 组不变式穷举：照片永不反相 / 空图永不反相），
接进 `npm test`；i18n 8 语言补 3 条文案（真源是 `i18n/*.json`，`src/05-i18n.js` 是生成物，别手改）。

## 0.7.6（2026-11-30）· 官方契约对齐（快捷键 / 资源通道 / 设置入口）

依据：[`docs/official-alignment-2026-11-30.md`](docs/official-alignment-2026-11-30.md)
（自顶向下读宿主 `app.asar` 内官方原文，逐项对照实现形态）。
这一批**不是**代码审计——前三轮（11-26 / 11-28 / 11-29）已经把症状取证与自建门禁做完，
本批问的是另一个问题：**在官方契约里，这些实现形态是不是最贴合的**。

### 1. 主题速选的快捷键改走官方 `ctx.shortcuts`（并换键）

**原来错在哪**（两个问题，第二个更严重）：

1. 裸 `document.addEventListener('keydown', onKey, true)` —— 不进官方速查表、用户不能重绑、
   不参与官方冲突校验；
2. **它抢走了宿主的「搜索会话」快捷键**。宿主的 `session.search` 在桌面端就是
   `Ctrl+K`（真机读 `ctx.shortcuts.catalog` 实测），官方分发在**冒泡**阶段，
   而插件在**捕获**阶段就 `preventDefault + stopPropagation` → 官方收不到这个按键。
   真机复验：装着 0.7.5 时按 `Ctrl+K`，速选与宿主搜索**都没反应**（键被吞掉）。

**现在怎么改**（新分片 `src/17a-shortcut.js`）：

- 命令 id `zhuoer-theme.quickPick`，经 `ctx.inject(['shortcuts'], cb)` 注册；
- 键位 **`Cmd/Ctrl+Shift+K`** —— 宿主占用表（`scripts/host-shortcut-keys.mjs` 静态枚举
  + 真机 catalog 复核）里两端都空闲，且不在官方 reserved 名单
  （`primary + KeyC/V/X/Z/Y/Q/H/A` 才是保留键）；
- `Ctrl/Cmd+K` **还给宿主**（会话搜索）。用户想用旧键可在
  「设置 → 通用 → 键盘快捷键」里改，官方会标冲突且不执行，机制上抢不回来。

**踩到的两个坑（都记在报告里，因为都是「官方契约的必然结果」而不是我们的疏忽）**：

- **默认键位重叠 = 整个应用 boot 失败**。第一版直接沿用 `Ctrl+K`，
  官方 `registry.register` 抛 `Conflicting shortcut defaults: session.search and
  zhuoer-theme.quickPick (desktop:macos)` → `dsh-client-ui-workspace` 条目 failed →
  `web boot: 2 required entries did not activate` → 全站白屏。
- **速选自己也是模态，得把自己列进 `modals`**。速选浮层是
  `role=dialog aria-modal=true`，官方按 `data-shortcut-modal` 给模态命名（缺省 `'other'`）；
  命令的 `modals` 不含当前模态时官方**根本不派发** → 「再按一次同键关闭」失效。
  修法：浮层加 `data-shortcut-modal="zhuoer-theme-pick"`，命令 `modals` 含该 id，
  并且 `regions` 必须**含 `editable`**（否则焦点在速选自己的搜索框里时，官方在
  editable 区域直接 pass，连 `resolve` 都不会调用）。

**真机验收（2026-11-30，一次性 profile `zr-verify`，web 实例 3099）**：
命令进官方目录（label「主题速选」/ keys `Ctrl+Shift+K` / `issue:null` / `conflicts:[]`）；
全目录 18 条命令零冲突；`Ctrl+Shift+K` 开→`data-zr-pick-open=1`，再按→`0`；
宿主 `session.search` 键位仍是 `Ctrl+Alt+K`（web），未被侵占。

### 2. 资源 URL 改文档相对（消非根挂载脆弱性）

**原来错在哪**：客户端把 `/dsh-zhuoer-theme/assets/fonts/…` 这类**根绝对路径**写死进
`@font-face` 的 `url()`。宿主 index.html 带 `<base href="./">`，而 DSH 支持部署在
**路径前缀**下（官方 `dsh-web-app/lib/public-url` 明确为「prefix-stripping proxy
deployment」准备）。根绝对路径那样会绕过 base 直接指向源站根 → 24 个字体全 404。

**现在怎么改**：`src/10-themes.js` 引入 `ZR_ASSET_BASE = 'dsh-zhuoer-theme/assets/'`
（**无前导斜杠**），字体 URL 由它拼。根部署下解析结果与原值**逐字节相同**（行为不变），
前缀部署下自动跟随挂载点。真机核对：相对与绝对在根部署下 `resolve` 到同一个绝对 URL。

### 3. 底图与 logo 迁到官方 package-assets 通道

**为什么值得改**：官方那条路由按**内容指纹**命名文件（`<name>-<sha1前12位>.<ext>`），
所以「一个 URL 永远对应一份内容」，响应能带 `cache-control: public, max-age=31536000,
immutable` + 路径即 ETag + nosniff，SVG 另带 `content-security-policy: script-src 'none'`。
自建路由只能给「弱 ETag + 一天/五分钟 must-revalidate」（文件名不带指纹，同名换内容必须回源校验）。

**为什么字体不迁**：官方媒体类型白名单只有 `.svg/.png/.webp/.jpg/.jpeg`
（`dsh-client-modules/src/assets.ts` 的 `PACKAGE_ASSET_MEDIA_TYPES`），**woff2 不在内**。
字体仍走自建路由 —— 这是官方通道的硬限制，不是重复造轮子。

**怎么落地**：

- `scripts/build-assets.mjs` 产出 `lib/assets/`（文件名带 SHA-1 前 12 位）
  + `lib/assets-manifest.json`；**只产出客户端真正引用的资源**
  （清单多一个文件就多一份包内容，且官方路由按包导出解析，多余文件没用）；
- `scripts/sync-assets.mjs` 把清单生成到 `src/09-assets.js`（构建期产物，勿手改）。
  为什么必须生成而不是运行时 import：client.js 被宿主合并进 `/plugins/??a,b,c`，
  `import.meta.url` 指向合并 URL，相对 import 会错（与 themes/i18n 同一既有范式）；
- `package.json` 加 `exports["./assets/*"]: "./lib/assets/*"` 与 `files: ["lib/assets"]`；
- `index.js` 的 `ASSET_DIRS` 只剩字体一条；
- `scripts/dev-sync.mjs` 补两项：同步 `lib/`、**同步 `package.json`**
  （2026-11-30 实测踩坑：profile 里装的是旧 `package.json`，没有 `./assets/*` 导出 →
  官方路由 `require.resolve` 解析不到 → 全部 404）。

**真机验收**：`bg/bg-miami-<rev>.webp` → 200 `image/webp`
`max-age=31536000, immutable`、`etag="bg/bg-miami-<rev>.webp"`；
`logo/zhuoer-<rev>.svg` → 200 `image/svg+xml` 且带 `script-src 'none'`；
`new Image()` 加载 1600×1000 解码正常。

### 4. 主题的设置入口从快捷导航模块解耦

**原来错在哪**：`settings.section` / `settings.section.icon` / `plugins.bundle.config`
三处注册写在快捷导航模块（`src/30-quicknav.js`）里。而导航模块是**可缺失**的
（靠 `ctx.inject(['slots','sidebarRightTabs','sidebarRight'])`，服务不到位就整个不激活）——
于是「主题的设置入口」和「右栏导航」变成同生共死：导航不激活，设置入口也没了。

**现在怎么改**：新分片 `src/26-settings-entries.js` 的 `zrRegisterSettingsEntries(ctx)`，
由主题自身 `apply` 调用；`30-quicknav.js` 只留导航。

**真机验收**：`settings.section` 的 occupants 里 `zhuoer-theme`（order 4，`active: true`）在位。

### 5. `docs/official-requirements.md` 改用一手来源

**原来错在哪**：那一页的依据写「通过 `dsh-primer` 的官方文档镜像核对，该镜像钉在
`dsh-v0.2.2-rc.3`」，而本机宿主是 **rc.5** —— 中间隔两个 rc，版本敏感条款可能失真。

**现在怎么改**：依据改成宿主 `app.asar` 内的原文，并给出可复现命令
（`scripts/asar-extract.mjs cat/grep/list`）。顺带补齐原文里有、摘录里漏掉的 3 条：
索引 **≤128 MiB**、指向其他源的绝对图标 URL **必须 https:**、
「**DSH 在每一层都忽略未知的对象字段**」（这条正是 11-29 那轮逆向了
`parseMarketIndex` 才发现的「`plugins[].version` 被丢弃」）。

### 6. 记录而不改：`pref` 镜像不向 Host settings 收敛

官方的偏好在 `ui-theme` 命名空间经 Host settings API 持久化；本插件自建
`pref.json` 镜像 + `/api/pref`，代价是自己推导 profile 目录（0.7.5 的 P0 就是这笔账）。
**现在不能改**是因为能力不对等而非偷懒：插件要存的东西（自定义主题数组、底纹字节、
字号档、时段主题）远超 `ui-theme` 那 7 个字段；`ui-theme` 是宿主自己的命名空间，
往里塞自定义键会被它的 Config schema 拒掉；底纹字节在 IndexedDB 里本来就进不了设置文档。
重新评估的条件写在 `docs/backlog.md` §0c。

### 7. 顺带坐实一个遗留疑问：字号档**不影响终端**

11-29 的报告里留了一条「终端 xterm 内的字号：架构限制，刻意不做」，但
`16-font-scale.js` 的 `ZR_FONT_ROLES` 又包含 `terminal` —— 两处说法不一致。
本轮从源码与真机双向核实：

- 终端组件的字号读的是**主题快照**：`terminal.tsx` 里
  `const fontSize = theme.fontSizes.terminal` → `xterm.options.fontSize = fontSize`；
- 全包 grep `var(--dsh-terminal-font-size` → **0 命中**，连宿主 presenter 写它也没有消费者。

结论：插件的字号档**只影响正文与代码**，终端跟宿主「设置 → 终端字号」的快照走。
写入保留（万一宿主后续给该变量加消费者，写了自动生效），但已在代码里标注这条实情，
并在 `docs/feedback-2026-11-30.md` 的台账记作 T7。**面板文案本来就没有承诺终端**，
所以这不算行为回归，只是把「以为会生效」变成「知道不会生效」。

### 门禁与工具新增

| 新增 | 作用 |
|---|---|
| `scripts/asar-extract.mjs` | 按结构化文件表精确抽取宿主 `app.asar` 内的官方文档/源码（`list` / `cat` / `grep`），替代「整包当文本流正则扫」 |
| `scripts/host-shortcut-keys.mjs` | 枚举宿主官方插件的快捷键默认键位（配对扫描，兼容反引号字符串与封装函数两种形态）。真机目录 18 条 = 宿主 17 + 我们 1；静态还原 13 条，宿主那 17 条里缺 5 条、另多出 1 条按需注册的 `browser.new` —— 所以占用表以真机快照为准 |
| `scripts/verify-shortcut-claim.mjs` | **真机**验证：命令进官方目录、零冲突、宿主快捷键未被抢占；`--write-contract` 把真机目录写成契约快照 |
| `scripts/verify-shortcut-defaults.mjs` | **CI 可跑**的默认键位门：不撞宿主（按 profile 逐个比）、不占保留键、Web 端可用。**负向验证过**（改回 `Ctrl+K` 立刻红） |
| `scripts/lib/shortcut-catalog.mjs` | 快捷键归一/保留键/Web 可用性/目录判定的共享件（真机脚本与 CI 门共用，避免两套规则漂） |
| `scripts/test-shortcut-catalog.mjs` | 上条的单元测试：6 组基础判定 + 目录判定 1 正 6 负 + 默认键位对账 1 正 3 负（进 `npm test`） |
| `scripts/build-assets.mjs` | 产出 `lib/assets/`（内容指纹文件名）+ 清单；`--check` 进 `verify:all` |
| `scripts/sync-assets.mjs` | 清单 → `src/09-assets.js`；`--check` 进 `verify:all` |
| `scripts/lib/strip-comments.mjs` | 剥注释共享件（`verify-i18n` / `verify-assets` / `host-shortcut-keys` 共用，避免各自实现漂移） |

**门禁改动**：`verify:all` 增加 `build-assets --check`、`sync-assets --check`、
`verify-shortcut-defaults`；`npm test` 增加 `test-shortcut-catalog`；
`verify-assets` 改为「自建路由 + 官方通道」双通道对账；`host-contract.json` 的
`own.attributes` 增补 `data-shortcut-modal`（我们自己的属性，不是宿主依赖）；
新增契约 `contracts/host-shortcuts.json`（宿主快捷键占用表，真机快照 + asarBytes 新鲜度）。

---

## 0.7.5（2026-11-29）· 真机复现后的字号并轨与镜像目录修正

依据：`docs/feedback-2026-11-29.md`（本轮真机复现 E1–E8 台账 + 分级 + 批次）。
上一轮评审（[`docs/review-2026-11-29.md`](review-2026-11-29.md)）的 M1–M9/S1–S9 已落地，**本批不重开已结项**。

### P0 偏好镜像在符号链接安装下写错目录（真机 E7）

**原来错在哪**：`zrProfileName()` 只从 `import.meta.url` 反推，认的是
`<DSH_HOME>/profiles/<name>/node_modules/<pkg>/` 这一种形状。开发态用 `pnpm link` 时，
profile 里的插件目录是**指向工作区**的符号链接，`import.meta.url` 解析出来是工作区路径
（没有 `node_modules` 段）→ 反推返回空串 → 回落**全局**目录。
真机实测：桌面实例点一次字号档，`pref.json` 写进全局目录，
`profiles/desktop` 与 `profiles/web` 两份都停在原地没动 ——
**0.7.4 的 M2b（按 profile 分目录）在开发态等于没做**，两个实例仍共用一份镜像。

**现在怎么改**：`zrProfileName()` 改成三级真源，路径反推降为兜底：
① 宿主给的 `ctx.profileContext.name`（权威，且**按实例区分**）；
② 环境变量 `DSH_PROFILE`；③ 安装路径反推。
数据目录另加一条更可靠的通路：宿主给的 `ctx.profileContext.dir` **直接决定**目录
（`zrResolveDataDir`），不再自己拼 `profiles/<name>/`。
旧全局目录里的 `pref.json` / `last-theme.json` / `boot-colors.json` 做**一次性迁移**
（目标已有就不覆盖）。`plugin-status.json` 现在会写明本次实例落在哪个目录、认出的 profile 是谁。

**怎么证明改对了**：`scripts/test-profile-dir.mjs` 扩到 10 组断言，含
「符号链接安装 + 宿主 profileContext → 必须认出 profile」「两个 profile 目录必须不同」。
**负向验证过**：把宿主真源短路掉，门立刻红（`profileContext.name 应优先于路径反推`）。

**真机验收（2026-11-29 22:55，重启后）**：
修复前（0.7.4，22:50 那次写入）pref 落 `~/.dsh/dsh-zhuoer-theme/`（全局）；
修复后（0.7.5，22:55 那次写入）落 `~/.dsh/profiles/web/dsh-zhuoer-theme/`。
两个 profile 在重启后各写了自己的 `plugin-status.json`（desktop 22:52:06Z / web 22:53:56Z，均 0.7.5）。

> 验收时又抓到一处疏漏：`plugin-status.json` 由 `apply()` 与 `mount()` 各写一次，
> 而 `dataDir` / `profile` / `migratedFrom` 只写在 `apply()` 那份，被 `mount()` 覆盖成空 ——
> 偏偏这三个字段是「镜像写到哪个目录」的唯一自报通道。已修（两处都带），
> `test-last-theme.mjs` 加断言钉住（带 profileContext 的假 ctx 真实驱动 apply，核对落盘），
> 并把 `mount()` 那次的字段去掉做过负向验证（立刻红）。

### P1 字号并轨：两套真源合成一条链（真机 E1–E6）

**原来错在哪**：宿主有**三角色**字号模型 `fontSizes{text, code, terminal}`，
由 ThemePresenter 以 **body 行内样式**写入（`--dsh-content-font-size` /
`--dsh-code-font-size` / `--dsh-terminal-font-size`）。插件另有三条通路，其中两条是坏的：

1. `:root{--dsh-content-font-size:14×k}` —— **完全无效**。body 行内样式优先级高于 `:root` 规则。
   真机读数：同一个变量 body 计算值 14px、html 计算值 18px（两个值并存）。
2. 改写 `--dsw-font-*` 里的 px —— 只覆盖 token 里的字面量，而 markdown token 里
   **冻着** `calc(14px - 14px)`（恒等于 0），宿主改字号时插件的 markdown 不跟随。
3. 用 CSSOM / 静态表把宿主 px 字号重写成强制优先级 —— 这条有效，但只覆盖字面量 px 的规则。

结果：插件 5 档与宿主字号设置**各管各的**。真机实测 125% 档下同屏出现
markdown 18px / h1 27px / 侧栏 18.75px / **气泡恒 14px** / **代码块恒 11px**。

**现在怎么改**（新分片 `src/16-font-scale.js`）：

- **三角色真源归到宿主**：读 `theme.getTheme().fontSizes`，插件只按档位做**比例缩放**，
  夹在宿主允许的范围内（text 10–22 / code 10–16 / terminal 10–20），写回 **body 行内样式**
  （与宿主同一个落点，不抢 `:root`）。
  档位回到 100% 时写回宿主原值，等于完全不接管。
- **markdown token 解冻**：运行时把 themes.mjs 里的冻结副本还原成宿主的 `var()` 形式
  （`calc(14px - 14px)` → `var(--dsh-content-font-delta)`，主字号 `14px` →
  `var(--dsh-content-font-size,14px)`，表格族的次级字号与次级 delta 整段替换）。
  为什么不在 themes.mjs 里改：那是主题色真源（由上游整理），改它会脱钩；
  而且还原规则要跟着宿主演进，放运行时更好对齐。
- **补齐三个未建模的 token**：`--dsw-font-markdown-code` / `-code-block` / `-code-block-small`
  宿主都有定义，插件没建模 → 代码块与行内代码字号不随任何一边变。
- **markdown 家族不再参与 `--dsw-font-*` 的 px 比例缩放**：解冻后它们的基准字号已经来自
  `var(--dsh-content-font-size)`，再乘一遍是**双重放大**（125% 时会到 14×1.25×1.25 ≈ 21.9px）。
- **宿主改字号也要触发重算**：`theme/change` 订阅原来只比对明暗偏好，宿主调字号时
  （偏好没变）事件被当成回灌丢弃。现在加一个字号指纹一起比。

**怎么证明改对了**：三道新门进 `npm test`：
`test-font-scale.mjs`（宿主真源 / 100% 不接管 / 各档倍率 / 越界夹取 / 解冻与幂等）、
`test-font-unfreeze-all.mjs`（对 themes.mjs 的 **14 个真实 markdown 字体 token** 逐条核对：
冻结形式残留 / 括号配对 / 孤立字面量 / 是否挂了宿主变量）、
`test-quick-pick.mjs`（见下）。
**负向验证过三条**：去掉主 delta 规则 → 红；去掉主字号规则 → 红；
把表格族整段匹配换成错误做法 → 红（这条尤其重要：破坏后括号仍然配对、数学等价，
但没挂上宿主的 delta 变量，所以门补了一条「次级 delta 必须引用
`var(--dsh-content-font-delta-secondary)`」的判据）。

**真机复验（2026-11-29 22:2x，desktop 实例）**：
- 插件 125% 档 → `--dsh-content-font-size` 14→**18px**、`--dsh-code-font-size` 11→**14px**、
  `--dsh-terminal-font-size` 13→**16px**、markdown 正文 14→**18px**、
  **用户气泡 14→18px**（修复前恒 14px，代码块恒 11px）。
- 宿主把正文角色改成 18px → markdown 正文 14→**18px 跟随**（修复前纹丝不动）。
- 还原后三个变量回到宿主原值 14/11/13px，主题与偏好与实验前一致。

**追问核查后补的一条真缺陷（同批修掉）**：100% 档原来**无条件**调 `zrRestoreFontSizes`，
而它读不到宿主快照时会退回默认 `14/11/13` —— 用户把宿主字号设成 16px、插件读不到快照时，
插件会写 14px，**用户的设置静默消失**。现在：
① 加 `zrFontTakenOver` 标记（只有自己写过才谈得上还原）；
② 加 `zrHostFontsKnown()` 把「读到了默认值」与「读不到」分开（两者值可能相同，不能靠值判断）；
③ 三条分支 `scaled` / `restored` / `idle`，其中 `idle`（100% 且从未接管）**一个字节都不动**；
④ 接管过但读不到宿主原值时，改为 `zrClearFontSizes()` 摘掉行内声明，而不是写一个可能错的数字。
真机把分支写进 `data-zr-font-branch` / `-known` / `-taken` 三个诊断属性后验证：
`idle`（不动）→ `scaled`（18/14/16）→ `restored`（回 14/11/13），`known` 全程为 1
（说明正常路径读得到快照，退化路径才是风险面）。

### S1 token 契约改用宿主定义处做精确对账（真机 E8）

**原来错在哪**：`token-surface.mjs` 扫 app.asar 全文里的 `--dsw-*` 字面量。
它分不清「注册的 token」与「只是被 var() 引用过」：全文扫出 **475** 个名字，
而宿主真正注册的只有 **236** 个（`Theme.listTokens` 运行时读数）。
差出来的里面包括 `--dsw-alias-` 这种**前缀碎片**（来自 CSS 里的拼接写法）。
更要命的是**子串匹配**：宿主品牌色别名的真名是
`--dsw-alias-brand-primary-new-colorprimary-new-color`（带重复后缀的怪名），
子串匹配分不清它和 `--dsw-alias-brand-primary-new-color` —— 写错一个后缀，门是绿的。

**现在怎么改**：新增 `scripts/verify-token-contract.mjs`（进 `verify:all`）。
只认「`--dsw-xxx:`」这种**定义处**形态，两边都是**完整名字集合**的差集，不做子串。
双向判据：① 幽灵（我们建模了、宿主既没定义也没引用）；② 宿主定义了、我们没建模
且**没有豁免理由**。豁免按家族分类（形状 / 字体 / 静态色板 / 高程 / 渐变 / 焦点 /
遮罩 / 菜单 / 桌面材质），每条都写理由 —— 新增宿主 token 要在这里登记。
流式扫描（209 MB 的 asar 一次性读进内存跑两遍正则会超过 4 分钟）。

**怎么证明改对了**：`OK 宿主 token 定义 451 个 · 我们建模 224 个 · 宿主有我们没建模 229（豁免 229，待解释 0）· 幽灵 0`。
**负向验证过**：把 `static-` 家族的豁免改窄成 `static-blue-` → 原本被豁免的 **70 个**
static token 立刻冒出来判红；恢复后变绿（证明豁免表不是万能橡皮）。
另有「token 名拼错」用例：改错一个名字 → 幽灵判红。

### S2 主题速选（Cmd / Ctrl + K）

**为什么做**：面板里 20+ 个设置项挤在六段抽屉里，没有搜索、没有快捷键；
全仓原本只有一个 keydown（编辑器抽屉内）。「换主题」是最高频动作，
原来要点 4–5 次（设置 → 分区 → 卡片）。

**现在有什么**：按 Cmd/Ctrl+K 唤起浮层，覆盖 **12 套内置主题 + 自定义主题 +
明暗三态 + 纯配色 + 五档字号**，支持子序列搜索（对中文友好）、上下键移动、
Enter 选中、Esc 关闭。全部走既有的 `writePref` 通路（不改偏好结构）。

**实现要点**：挂在宿主的 `shell.overlay`（list 型帧级浮层，右栏导航就挂它）；
快捷键直接监听 `document` 的 keydown —— 不走宿主 `shortcuts` 服务，
少一条 `ctx.inject(['shortcuts'])` 的依赖、少一个宿主版本变化时静默失效的点。
避让：输入框/可编辑区不抢、中文输入法组词不抢、已打开时同键是关闭。
文案 8 种语言齐（`pick.*` 10 条 × 8）。

**真机复验**：唤起后 22 项 / 5 组（内置主题 / 自定义主题 / 模式 / 显示 / 正文字号）、
输入「潮」→ 只剩「潮生」、点选后 `theme=tide` + 面板自动关闭 + `data-zr-base=tide` + 底色同步变。

> 真机踩到并修掉的一处：footer 的 `kbd` 是 React 元素，用字符串 `+` 拼会渲染成
> `[object Object]`（实测看到三个）。改成数组子节点后正常。

> **深色态补验时又抓到一个真缺陷（同批修掉）**：速选切「深色」时只写了插件偏好，
> 没同步给宿主 —— 结果是插件用 dark 的 token、画面是深的，但 `html[data-ds-theme-source]`
> 仍是 `light`、`color-scheme` 也是 `light`、`body[data-ds-dark-theme]` 不存在，
> 原生控件（滚动条/表单/UA 配色）全按浅色画；更明显的是**刷新后明暗会自己弹回浅色**
> （启动对齐把插件偏好拉回宿主偏好）。
> 根因：面板的模式切换走 `writeHostMode`（`22-editor.js:1170`），速选的提交没接这条通道。
> 已补 `writeHostMode(patch.mode)`，且只在 `patch.mode !== undefined` 时调（切主题/字号不碰明暗）；
> `test-quick-pick.mjs` 加两条源码结构断言钉住（调用存在 + 在 `patch.mode` 判断内），做过负向验证。
> 真机复验：切深色后 `themeSource=dark`、`colorScheme=dark`、`body[data-ds-dark-theme]` 出现、
> **刷新后保持**；切回浅色同理。

### 补验：markdown 代码块 / 行内代码 / 深色态 / 极端组合 / 终端边界

原报告 §6 列的 4 条未验项逐条处理：

- **代码块**：内层字号 100% 档 11px → 125% 档 **14px**，与 `--dsh-code-font-size` 完全一致 ——
  补齐的 `--dsw-font-markdown-code-block` 建模**确实生效**（此前只验了建模、没验渲染）。
- **行内代码**：12.25px → 15.75px。宿主 CSS 是 `font-size: 0.875em`，**不读**我建模的
  `--dsw-font-markdown-code`（对照实验：新元素直接应用该 token = 12px，真实元素 12.25px = 14×0.875）。
  它靠父容器的 em **间接跟随**，比例恒定。记下来：「建模了 token」≠「控制住了这个元素」。
- **深色态**：字号链路与浅色完全一致（14/11/13、140% 档 20/15/18，都在宿主上限内）。
- **极端组合**：真机层改不了宿主偏好，但纯函数门禁已覆盖（宿主 22/16/20 + 140% → 仍是 22/16/20）。
- **终端字号**：查清是**架构限制**，不是未验 —— 宿主 xterm 的 `new Terminal({ fontSize })`
  读的是 JS 值 `theme.fontSizes.terminal`（依赖 `[fontFamily, fontSize, model]`），
  **不读 CSS 变量**。所以本档位改 `--dsh-terminal-font-size` 不会让终端里的字变化。
  这是刻意边界（正文档位不该越权改终端），已写进中英 README「已知边界」。

### 补做：8 语译文长度门禁、SECURITY.md 补全、字体性能与面板架构实测

原报告把这四项标为「分工外、未开工」，本轮逐项做完。

**新增门禁 `check-nowrap-overflow`（进 `verify:all`）**
只查一种真会撑破布局的组合：`white-space:nowrap` **且没有** `overflow` 处理
（`nowrap` + `ellipsis` 只是截断，算安全，共 7 条）。扫描出 2 条，均已登记理由——
`.zp-lbl` 与 `.zp-recipe-nm` 的父容器都有 `flex-wrap`，长标签撑开后控件换行而不是撑破。
门禁是**登记制**：新增一条没登记的会判红，逼作者确认长译文下不出事。已做负向验证。

为什么需要：德语/西语/法语译文可达中文的 4–5 倍。实测最长标签（12px DM Sans）：
德语 `Schriftgröße des Nachrichtentexts` **193px**、法语 183px、西语 179px、俄语 172px，
而中文 `AI 与取色` 只有 **50px**。面板可用宽度约 292–372px → 193+gap+开关 ≈ 245px 能放一行，
换成三档分段控件则换行。**布局不破，最坏是面板变高。**

> 方法学教训：最初用「译文字符数 ÷ 中文字符数」判风险，跑出 255–279 条超标 —— 那是噪声，
> 因为「中文 2 字 vs 英文 16 字符」没有布局含义。换成结构判据 + 真实像素测量才收敛到 2 条。

**SECURITY.md 补全**
1. **修正过时路径**：原文全写 `$DSH_HOME/dsh-zhuoer-theme/`，而 0.7.5 已按 profile 分目录。
   现在写作 `$DSH_HOME/profiles/<profile>/dsh-zhuoer-theme/`，并说明推导优先级与 `dataDir` 自报字段；
   另补「升级/迁移时旧文件怎么处理」（一次性迁移、目标已有不覆盖、旧文件不删）。
2. **新增「用户可控输入如何进入样式（注入面）」表** —— 原文件只说「有校验」，没说校验在哪、为什么够：
   自定义主题 token 走**双重白名单**（键 `^--dsw-(alias|specific)-[a-z0-9-]+$` + 值 `^#[0-9a-fA-F]{6}$`，
   非六位十六进制颜色的值直接丢弃，所以值里不可能出现 `;`/`}`/`url(`）；
   字体族名虽不设白名单，但**写入路径是 CSSOM `setProperty`**（整串作为一个属性的值、不解析声明结构），
   且插件从不把用户值拼进 `<style>` 文本，所以构造不出新规则；
   上传图片只接受 `png/jpeg/webp`、**不接受 SVG**，且一律经 canvas 重编码。
3. **新增「已知边界（不做的事）」**：不做 CSP 头（没有自己的文档上下文）、不审核底图内容、不代理外部服务。

**字体包加载性能（实测，不改结构）**
`assets/` 共 4.87 MiB，字体占 4.42 MiB（中文 3.6）。清缓存后首次加载只请求 **4 个字体 / 1.28 MiB**
（不是全部 14 个），`zhuoer-kai`（862 KiB）因为当前主题没用它**一次都没请求**；
字体 423ms 才开始请求、`domInteractive` 在 100ms → **不阻塞解析**；14 条 `@font-face` 全带
`font-display:swap`。**结论：策略已合理，没有迫切优化。** 中文子集按 `unicode-range` 分片可再省，
但需构建期 `pyftsubset` 工具链，未引入。

**面板信息架构（只给证据，未改代码）**
实测顺序：配色主题 → 风格预设 → 自定义配色 → 全局偏好（纯配色 → 品牌位 → 自动换主题 → 底图 →
**排版** → markdown → 强调色 → 快捷导航）。「排版」（字号）是仅次于主题的高频项却排在第 5 位。
给出建议重排表，但**不改**：分组顺序是产品决策，且会改变所有用户的肌肉记忆，等作者拍板。

**撤回原报告的 S3「组件面拆分」**
右栏快捷导航本来就是作者自己的独立插件 `dsh-rightbar-quicknav`（v0.3.9，仍在维护），
合并进主题插件是刻意设计：① 一个 client bundle 只能有一个 factory 被 apply；
② 导航服务单独 inject，缺服务不拖累主题插件；③ 三态与主题设置共享同一个 localStorage key。
逐函数对比：14 个核心函数两边一致，独立仓独有的 3 个（`navLang`/`serviceOf`/`t`）被全局版替代，
zhuoer 多出的 10 个全是集成层 —— **无功能丢失、无漂移**。拆出去是负收益。
另在 `src/30-quicknav.js` 顶部补了**上游同步须知**：不要整文件覆盖，并列出版本号去重 /
语言服务改吃全局 / 三态 key 共享这三处本地改动。

### 修 dev-sync 在符号链接安装下报 ERR_FS_CP_EINVAL

**现象**：`node scripts/dev-sync.mjs --profile desktop --apply` 抛
`ERR_FS_CP_EINVAL: src and dest cannot be the same`，同步中断在第一个目录上。
**根因**：profile 里的插件目录是**指向工作区**的符号链接，源与目标解析到同一处。
且 `resolve()` 不解引用符号链接，用它判断会失效 —— 必须用 `realpathSync`。
**处置**：判出「目标就是工作区本身」后直接返回成功（这时改源码即生效，只需刷新客户端）。
非符号链接安装走原来的真实拷贝，两种形态都验过 exit 0。

## 0.7.4（2026-11-29）· 按独立评审报告逐条修订（M1–M9 / S1–S8）

依据：[`docs/review-2026-11-29.md`](docs/review-2026-11-29.md)（产品方案评审团三方独立评审 + 主理人回源码复核 +
真机验证 §7）。下面按报告编号列，每条都写清「原来错在哪 / 现在怎么改 / 怎么证明改对了」。

### 真机验证抓到的两个新根因（改写了两条修法）

**N1 偏好镜像写在全局目录，所有 profile 共用。** `index.js` 的 `dir()` 用的是 `$DSH_HOME/dsh-zhuoer-theme/`，
而宿主把 profile 放在 `$DSH_HOME/profiles/<name>/` 下——于是**一次性测试 profile 与日常实例共用一份镜像**。
实测踩到：跑一次宿主夹具，日常实例的 9 套自定义主题被换成了测试态的 1 套。
现在 `zrProfileName()` 从插件自己的安装路径（`<profile>/node_modules/dsh-zhuoer-theme/`）反推 profile 名，
`zrDataDir()` 按 profile 分目录；装在全局的仍写全局目录（旧行为不变）。
`scripts/test-profile-dir.mjs` 钉住推导、非法名拒绝与「两 profile 目录必须不同」。

**N2 本地存档从不下 `savedAt`，那句「本地更新 ⇒ 镜像过期」的保护是死代码。** `zrPushPrefMirror` 把 savedAt
加在镜像载荷上，而本地存档从不写——`localSaved` 恒为 0，启动时镜像**无条件**覆盖本地。
这才是「重置被撤销、主题回来了但底图永远回不来」的真正根因。现在 `writePref` 也会落 `savedAt`；
判定抽成 `zrPrefShouldTakeRemote()`；`scripts/test-pref-mirror.mjs` 17 例钉住（含「本地更新不用镜像」）。

### M1 恢复默认设置：告知 + 兜底

确认态文案从「将清除主题、模式、底图…的全部自定义」改成**点名套数**：「将清除 {n} 套自定义主题及其底图
（不可恢复）…」；没有自定义主题时用另一句。同时在按钮左边加「先导出全部」。

**导出全部是真的兜底**：`exportAll()` 把整份偏好 + **底图本体**（从 IndexedDB 读 data URL）打包成
`{kind:'zhuoer-backup'}`，导入时写回 IDB。原来 `exportCustom` 只导当前一套、且显式把 `bg` 剥成
`{source:'none'}`——README 却写着「自定义主题与全部偏好可导出」，属于承诺与实现不符。

### M2 重置要连镜像一起清

`resetAll` 增加 `DELETE /api/gen-theme/api/pref`（端点新增 DELETE 分支）：只清本地的话，下次启动
拉取会把旧偏好拉回来，而底图字节不在镜像里 → 主题回来、底图永远回不来。

### M2b 镜像按 profile 分目录 / M2c 门不许改用户偏好

`scripts/verify-host-fixture.mjs` 原来直接 `Target.createTarget({url})`：新页挂载就会拉取镜像，
把该 origin 的整份 localStorage 换掉。现在先开 `about:blank`、用
`Page.addScriptToEvaluateOnNewDocument` 在 document-start 写 `dsh-zhuoer-theme:no-pull=1`，再导航；
跑完删掉该键。插件侧 `zrPullPrefMirror` 认这个键（只读观察模式）。

### M3 纯配色模式真正关掉主题自带底图

原来 `pureColor` 只把 `bgSource` 压成 `'none'`，而主题自带底图走的是 `specBg` 分支、排在 `bgSource` 判断
**之前**——于是这个「排障开关」在旗舰产物（对话生成的主题每套都带底图）上 100% 失效
（真机坐实：勾上后注入 CSS 一字未变）。

现在：覆盖逻辑抽成 `zrEffectivePref()`（单一真源），由 `applyTokens` **入口**统一调用——原来只有主路径
做了覆盖，其余四条调用点（宿主模式变化 / 编辑器预览 / 导入 JSON / 对话生成主题）完全没生效；
底图解析链在纯配色下整条跳过。

`scripts/verify-css-text.mjs` 新增 `purecolor-ownbg` fixture；`test-css-text-gate.mjs` 直接断言
「纯配色 + 自带底图时 CSS 里不该再有主题底图的 URL」。**负向验证过**：把修复注释掉重建，这条断言立刻红。

### M4 两条 AI 生成路径合并

`/api/gen-theme` 原来内联了一份**分叉的 system prompt**（「不要输出深色，深色由系统自动反推」），
与 `theme-gen.js` 那份（「必须同时覆盖浅色与深色」）互相矛盾；而且不走锚点白名单、不走对比度体检、
没有自动重试。客户端 `extractAiTheme` 又**只读 `obj.light`**——模型给的 dark 被整块丢掉。

现在服务端直接走 `generateThemeSpec`（同一个解析器 + 同一个体检 + 同一个重试），响应里带上解析后的
`spec`；`extractAiTheme` 补上 dark（含 4 锚点门槛与 extras），编辑器有 dark 就用、没有才 `autoDark`。
`scripts/test-gen-parity.mjs` 5 组断言钉住「同一份模型输出，两个解析器抽出的 light/dark/font 完全一致」。

### M5 注入 CSS 文本补一道**离线**真门

原来唯一能比对 CSS 文本的 `verify-css-snapshot` 因为缺 `visual/css-current/` 永远 SKIP ——
**97 个提交里一次没真跑过**，基线停在 2026-11-27，实测已漂移 14 条新增 / 7 条消失。
而它还是**运行时快照**：把采集当时的偏好状态一起焊进基线（来源 theme↔none 就差 4 条规则），
所以天生会假红，不能直接当 CI 判据。

新增 `scripts/verify-css-text.mjs`：在 Node 里用最小宿主替身加载 client.js、喂**固定 fixture**、
让真实 `applyTokens` 跑一遍，把写进 `dsh-zhuoer-theme-tokens` 的文本抓出来逐字节比基线。
不需要浏览器、不受宿主版本与运行时状态影响；两个 fixture（常规 + 纯配色自带底图）共 ~103 KB。
`--mutate` 自毁模式证明门会红；`test-css-text-gate.mjs` 把「自毁必红 + 正常必绿」都钉住。

### M6 发布件与对外口径对齐

- `package.json` 的 `dsh.disclosure.endpoints` 原来只列 2 个，实际注册 **7 个**（report / nonce / texture /
  last-theme / pref / boot-colors / gen-theme）；`retention` 也补齐了镜像路径与「底图字节只在 IndexedDB、
  不随镜像同步」。
- `market/index.json` 删掉插件条目里的 `version` 字段：宿主 schema（`dsh-plugin-market-index` 的
  `plugin()`）只认 name/title/description/icon/author/homepage/repository/metadata/versions，这个字段会被
  **静默丢弃**（实测它停在 0.6.46，而宿主实际装的是 versions[] 里最新的 0.7.3）。`verify:market` 现在
  会拦住它再被写回来。
- README 的「索引只列三个版本」改成与文件一致的表述；隐私段改成「localStorage + 宿主目录镜像」。
- 面板页脚「偏好只存本机 localStorage」同步改掉（8 种语言）。

### M7 自动换主题：开启即生效 + 面板说清状态

`tick` 只挂在 60s 定时器与 visibilitychange 上，勾上开关后**最长等 60 秒**界面才动
（真机实测 25 秒），读起来像开关坏了。现在 `listeners` 里也挂 tick（自带重入保护：
`autoSlotSeen` 在 `writePref` 之前推进）。

面板补三件事：当前生效的是哪套、下次几点切（`zrAutoNextBoundary()` 纯函数）、以及
**「本次固定」**（不落盘，刷新即失效）——原来开了自动就等于永久交出选择权，想临时钉住一套只能去关开关。
文案也改了：原文只说「保持到下一个边界」，没说到边界后会被替换且不自动恢复。

### M8 底图回收 + 启动读入量设上界

删主题只删 `bg.key`、不删 `bg.keyLight`，而对话生成的主题每套**两张** → 每删一套永久留一张孤儿图。
现在两个槽位都删。启动时也不再 `idbAll()` 全量入内存：只读「被任何主题引用的」+ 恰好一张孤儿
（那是「引用被切没了」的自愈路径）。选择逻辑抽成 `zrBgKeysToLoad()`，`test-bg-gc.mjs` 8 例钉住。

### M9 补齐宿主依赖的失效语义

`contracts/host-contract.json` 里 16 条（13 个类名片段 + 3 个属性）的 `usedFor` / `breaksIfMissing`
一直写着「TODO 补语义」——`--update` 会**自动写**这个占位，而对账只判「登记了没有」。
现在 16 条全部按源码真实用法补完（每条注明行号），并加了一条门：占位还在就判红。
**负向验证过**：塞回一个占位，门立刻报 `SEMANTICS [class*="sidebarSurface"] usedFor 仍是占位`。

### S9 关掉自动换主题后，回到手选那套

自动模式到边界会用手选之外的主题覆盖 `pref.theme`；用户关掉自动之后停在时段主题上，
自己那套得重新点一次（真机实测）。现在打开自动时记下当时选的 `autoThemePrev`，
关掉时按它恢复——只有那套**仍然存在**才回（期间可能被删，回到不存在的 id 会静默退回默认主题）。
判定抽成 `zrAutoRestoreOk()`，`test-autoslot.mjs` 加 5 例。

### S1 / S4 / S6 / S7 / S8

- **S1** 镜像写入去抖 400ms：拖动滑块不再连续几十次整份 POST + 落盘。
- **S4** 上限提示给出**主题名**而不是内部 id，并说清是「排队」而非「忽略」。
- **S6** `i18n/*.json` 移出 `files`/`exports`：运行时只读内联块，全仓没有运行时代码读它（白带 218 KB）。
- **S7** `TEXT_FLOOR` 补 8 条文字 token（label-error / state-warn-label / link / brand-text /
  markdown-placeholder / json-tree-string|number|keyword）。0.7.0 试过用 OKLCH 统一解决「提亮锚点后
  文字跌破 AA」，实测修好 12 条却倒退 7 条——真正的病灶是地板表不全。
  `test-derive.mjs` 新增断言：喂一个故意压暗的锚点，这 10 个文字 token 仍不低于各自门槛。
- **S8** 面板页脚会说明「本次偏好来自宿主目录里的镜像」（换实例后外观突然变了，得有句话解释）。

### 附带修复：i18n 真源与生成块分叉

`npm run check:i18n` 从 `9857687`（按时段换主题）起一直是红的：`panel.auto.*`（7 个键）和 0.7.4 在途的
`panel.pure.*`（5 个键）只写进了 `src/05-i18n.js` 的生成块，没同步 `i18n/*.json` 真源。
现在 12 个键已按原文补回真源（8 门语言共 482 → 493 键），并把 `sync-i18n --check` 接进 `verify:all` ——
它没进链，正是这次分叉能悄悄存在的原因。

### S5 窄屏视觉基线真采 + 完整性门

原来的 `contracts/visual-baseline/settings-narrow.png` 与 `visual/current/` 里那张 **sha256 完全相同**
——所谓「重采」其实是把旧图复制了一份；而 `verify:visual` 不在 `verify:all` 里，所以这张假基线
一直没人发现。假基线比没有基线更糟：它永远绿，还让人以为窄屏验过了。

现在 9 张全部在一次性隔离 profile 上**真采**（CHANGELOG 里记尺寸）：559×693 / 323×666 / 392×771 /
359×270 / 134×100 与清单逐张对上；`settings-narrow.png` 终于带上自己的 `viewport: 360x780`。
`dialog-*` 那两张第一次采成了 392×771 —— 它祖先里也挂着 `.zp-ed-panel`（抽屉那份），
必须按 `.zp-json` 自身的 rect 取（`docs/live-verify.md` 坑 #9 说的就是这个）。

并新增 `verify-visual --integrity`（**确定性**，不需要运行中的宿主，所以能进 CI）：
9 张齐全、声明尺寸与 PNG 实际尺寸一致、**任意两张不得同 sha256**（副本互相顶替是最常见的假基线来源）、
视口依赖的那几张必须声明自己的 viewport。已接进 `verify:all`。
负向验证过：重采之前跑它，立刻报「`settings-narrow.png` 没声明自己的 viewport」。

**像素比对本身仍然不进 CI**：它依赖运行环境（同一份代码在不同机器上就能差几个百分点），
是「改版前后人工对照」的工具，不是自动门——作者当初把它撤出 `verify:all` 的判断是对的。

## 0.7.4（未发布）· 借鉴 dsh-liang-skin 的三处工程改进

参照物：`@leon___/dsh-client-liang-intensity-skin` 0.1.21。评估全文见
`docs/report-liang-borrowing-2026-11-29.md`——那里同时写了
**哪些不抄**（滑块绑推理等级、人物序列图、粒子、自更新），别只看这三条。

### 插件详情页有了设置入口（`plugins.bundle.config`）

之前只往 `settings.section` 注册，所以设置页左侧能找到「Zhuoer 主题」，但从
「设置 → 插件 → 卓尔主题」点进**插件详情页时没有设置入口**——而 `settings.section.icon` 早就注册了，
图标有、入口没有，属于半边实现。

现按宿主 live slot 契约补第二个入口：keyed slot、`key` = bundle 包名 `dsh-zhuoer-theme`；
`view='summary'` 渲染一行「卓尔主题 · 当前配色」，`view='page'` 复用设置页**同一个**面板。
两处读同一份 pref，写路径都走 `emitChange`，所以不存在两份互相看不见的状态。

`smoke-panel` 增加断言（注册存在 / key 正确 / 两态都能渲染 / page 里确实出现 SkinSettings）。
负向验证过：把注册名写错一个字母，门立刻报「没有注册 plugins.bundle.config」。

### 资源响应补 ETag / 304 / HEAD

字体与 logo 原本是 `max-age=31536000`（一年）强缓存，而资源文件名**不带内容指纹**：哪天换一次
同名字体，老用户一年内拿到的仍是旧文件，且浏览器连 `If-None-Match` 都不会发——没有任何补救手段。

现在每条资源响应带弱 ETag（尺寸 + mtime），命中就 304；`max-age` 只当「多久问一次」，
字体/logo 降到 86400 并加 `must-revalidate`；HEAD 只回头不读文件（底图与字体都在 MiB 量级）。

`assetEtag` / `assetResponse` 抽成导出纯函数，新增 `scripts/test-asset-etag.mjs`（13 项断言）。
负向验证过：把 304 改成永远 200，4 条断言变红——这种门不做负向验证等于没有。

**没有做的**：Range / 206。本仓最大资源 3 MiB 级，收益不抵复杂度。

### 宿主选择器规则入契约，`verify:host` 打印结构锚点占比

规则写进 `contracts/host-contract.json` 的 `selectorPolicy`：新选择器能写 `[data-*]` / `role` /
`aria-*` / `:has()` 就不写 `[class*=]`，类名必须并联结构兜底。放契约不放散文（backlog 开头自己就写着
「散文最不可靠」）。`verify:host` 汇总行新增「结构锚点占比 N%」，只打印不进 exit code。当前 **31%**（16/52）。

### 宿主夹具门：在真机 DOM 上验「锚点还在」（`verify:host-fixture`）

`verify:host` 对账的是「代码用了什么 ↔ 契约登记了什么」，`verify:drift` 对账「这个名字在 asar 里还有没有」。
两条都回答不了「渲染出来的 DOM 里到底有没有」——类名可能挂在别的组件上，也可能被条件渲染挡住。
而这两条查不出的那种失效**不报错**，界面上只是少一块。

新增 `scripts/verify-host-fixture.mjs`：CDP + Node 内置 `WebSocket`（**零 npm 依赖**，不引 playwright）。
新开一个 target 载入 `dsh web --port 3099` 打印的带 token URL，等主题注入后统计 36 条类名片段与
16 条属性的命中，并断言 6 条关键锚点（`_frame` / `_centerCol` / `_mainPanel` / `_root` /
`sidebarCol` / `composerHero`）全部命中。

**先断言 `data-zr-base`**：在没有装本插件的 profile 上，宿主类名自始至终都在，不先卡这一条就会假绿。
这条前置检查是整个门的前提。

不进 `verify:all`（它要一台装着宿主的机器）；没有 `--url` 时 SKIP、退出 0。负向验证过：
`--selfcheck` 往判红集塞一条必然不存在的片段，退出码 1。真机基线（空态页）：12/36 片段、
7/16 属性命中，关键 6 条全中——这个数字随页面状态变，只作参照，别当进度指标。

### 门的门：故障语料库 + 隔离记录反向语义 + 契约功能映射

借 dsh-claude-style 的三条做法（评估见 `docs/report-claude-style-borrowing-2026-11-29.md`）。
共同点：它们管的都不是「产品对不对」，而是「**检查本身还有没有效**」。

**故障语料库**（`npm run verify:faults`）：把历史修复中仍可逆转的缺陷写成文本补丁，
在临时副本里应用、按需重建、跑指定门，断言它变红**且报错指向这条缺陷**。
四条种子来自这轮真实做过的手工负向验证——以前这些验证做完就没了，下次改代码没人知道门还活着。
带三条护栏：`find` 不唯一报「语料已腐化」、语料数量低于下限直接红（删语料是让门变绿最快的捷径）、
依赖 `assets/` 的门不进语料（副本刻意不含资源，否则得到「因为缺文件而红」的假阳性）。

**隔离记录双向**（`verify:texture`）：`knownDebt` 原来只判「恶化」，现在**已还清也判红**——
债还清了要删条目，否则白名单只增不减，门永远绿着而台账里躺着已经不存在的问题。
不自动删：可能是纹理真改了，也可能是门被改松了。

**契约反向映射 + 时序假设**（`contracts/host-contract.json`）：新增 `features`（功能 → 依赖的
片段/属性，`verify:host` 校验引用存在）与 `timing`（3 条时序假设）。时序和选择器一样是宿主契约，
只是失败方式更隐蔽：不会报错，只会静默不生效。

**没做**：部件名层（把类名子串收成一张表）。`verify:host` 已兜住散落风险，而间接层会让
`verify:csssnap` 的逐字节快照更难读。记在 backlog 第 9d 条。

### 按时段换主题（默认关）

设置里新增「自动更换主题」：早上（6–12）/ 白天（12–18）/ 晚上（18–6）各绑一套内置主题。

**为什么不做成「每隔 N 分钟换」**：定时轮换的复杂度几乎全花在「保证不在错的时候打扰你」——
手动选一套，三分钟后被自动跳走；多开一个窗口各计各的。按时段换没有这个问题：
一天只切两次，冲突窗口小到可以忽略。

三条设计约束：

- **只在时段边界动手**。同一时段内你手动选的主题保持不变，不会被每分钟拽回去；刷新页面后重新对齐当前时段。
- **只认内置主题**。自定义主题可能带底图（切换时 IndexedDB 异步读会先空一帧），也可能被你删掉
  （轮换到已删 id 会静默回退）——两种都是「看着像坏了但报不出错」的情形。
- **只换色相不换明暗**。明暗由宿主偏好决定，轮换去改它会变成「主题偷偷改了你的外观设置」。

实现上是 60 秒一次的轻检查 + `visibilitychange` 立即对齐，没有精确计时器；
关闭时第一行就返回，不读时钟。`autoSlots` 在读取侧逐项归一（脏值回退到默认，不整组丢弃）。
`scripts/test-autoslot.mjs` 钉住 21 项：边界（5/6/11/12/17/18/23/0 点）、退化输入
（undefined/NaN/24）、归一（混自定义 id / 短数组）、开关关闭时绝不返回主题。

### 扫描型门补上正对照：门的「咬得准」与「咬得动」是两件事

借 dsh-wallpaper-engine 的 `readability-floors.mjs`。它的缘起很值得照抄：把样式表搬进子包之后，
四个守卫仍从主产物里 `match` 常量的**声明**，取到 `undefined` → `NaN` → 判据对着一份不是
真正注入的样式报绿。它自己的说法是「本仓最不想要的失败形态（静默失真）」。

我们的扫描型门有同一个盲区：**「断言某物不存在 / 不超过 N」的空结果是合法的绿**，于是它分不清
「真的没有」和「根本没扫到」。新增 `scripts/lib/scan.mjs`：

- `scanHits(text, re, label, min)`：输入为空 ⇒ **throw**（这不是 0 命中，是没东西可扫）；
  给了下限就按下限断言；
- `assertScannerHits(re, sample, expected, label)`：用同一个正则扫一段**已知含该特征**的
  合成文本，命中数必须等于预期——这是「期望 0 命中」的扫描唯一能证明自己还看得见的方式。

迁了三道门：`verify:important`（计数下限 10，掉到 0-1 时不再算「减少」而是抛）、
`verify:globals`（扫描面下限：≥10 个文件、≥10 万字符，剥注释过头会被正对照抓住）、
`verify:dpi`（小数描边扫描加正对照）。helper 自带 selftest，`scripts/test-scan.mjs` 钉住
它自己的失败形态（8 项）。负向验证过：把 `strip()` 改成返回空串，`verify:globals` 报
「正对照失败 —— 合成样本里应命中 1 次，实际 0」，退出 1。

### 纯配色模式：出问题时缩回最小面

一个开关关掉底纹 / 玻璃 / 品牌位，只留 token 配色。借 dsh-wallpaper-engine 把玻璃拆成
可独立停用子包的做法——**抄理念不抄结构**：我们是单体（零构建、单文件 ESM 是本仓前提），
拆包要搭一整套发布链；而「分层的可退出」用一个开关就能拿到八成收益。

在 `apply` 的调用点覆盖而不是改偏好本身：关掉纯配色后，用户原来的底图、玻璃与品牌位设置
立即回来，不会被我们抹成 none/0/false。

### 底图几何诊断：`<html data-zr-bg-fit>`

素材的**固有宽度**回答不了「铺上去被放大了几倍」——`verify:texture` 只保证素材宽 ≥ 1600
（静态门槛），而真实放大倍数取决于窗口宽度与 cover 铺法，3200 宽的图在 4K 窗口下同样会放大成
模糊色斑，而界面不报错。现在把 `natW / natH / boxW / winW / boxScale / winScale` 写进
`data-zr-bg-fit`，Console 直接读；同 URL 按尾部指纹去重，不重复解码。

### 偏好镜像：宿主端存一份

借「设置存宿主端」：pref 原来只活在一个 origin 的 localStorage 里——桌面端与 web 实例各一份、
清浏览器数据就全丢。新增 `GET/POST /dsh-zhuoer-theme/api/pref`（来源校验 + 512 KiB 上限 +
只收普通对象），客户端每次写入推一份、启动时拉一次。

**冲突策略是 `savedAt` 谁新用谁，不做合并**——合并会让已经删掉的主题复活。
失败全部静默降级：旧宿主没有这个端点、宿主正在重启，本地都照常工作。
端到端验过四条路径：无镜像 204 / 写入 200 / 读回 200 / 数组 400 / 无自定义头 403。

### 右栏空态那一整块浅色（`_emptyTabHost_` 不透明，玻璃没作用到它）

用户实拍：「深色模式下右侧栏是白色」，而左栏明明是黑的。

真因不是明暗，是**右栏的占位宿主不透明**：宿主 dockkit 给未开标签的右栏铺了一块
`._emptyTabHost_xxx{background:var(--dsw-alias-bg-base)}`。玻璃模式下底图铺在 `_frame` 上，
左栏是 `rgba(base, glassAlpha)` 半透明、透出深色底图，所以显深；这块占位不透明，直接把底图盖住，
露出的是 bg-base 的实色——**左栏有多深，它就有多浅**。

修法：玻璃模式下把它降到与侧栏同一个 alpha（`rgba(baseRgb, glassAlpha)`），三栏共用一条底板。
只碰空态占位：有内容的 `_tabHost_` 里是编辑器/文件预览，它们自带底色，透出底图只会更乱。

### 顺带：`_pane_` 的纸面色按明暗取（切到深色时才会用上）

右栏 `_pane_<hash>_<n>` 那条规则原先把宿主浅色纸面 `rgb(240,241,234)` **写死**，降到 85% 不透明度。
浅色主题下是对的（「只去掉死白」），深色主题下会变成深底上的一块白。

现在按当前明暗取纸面色：浅色仍是那张纸，深色改用本主题的 `layer-1`；深色分支同时把 pane 的正文与
边框指回主题 token，否则会出现「黑底黑字」，比白块更糟。

两条都动了 `!important` 棘轮：**158 → 162**（+4 条声明）。修缺陷的必要成本，记在这里而不是让棘轮默默放过。

## 0.7.3（2026-11-29 发布）· 空对话态的底部渐变

### 照片限幅：从「绝对最差像素」改成「p95 + 硬地板」

### 明暗两态共用一个上限（缓存键缺了求解输入）

`photoCapCache` 原来只按**图片 URL** 做键。同一个 URL 在浅色与深色、不同主题下的安全上限本来就不同
（浅色是深字怕暗图、深色是浅字怕亮图），但第一个算出的值会被后面的模式直接复用——用户看到的就是
「明暗两态永远同一个数」。

改成键 = `图片哈希 | textHex | baseHex`。实测同一张照片、两个主题：`manuscript` 0.42、`beacon` 0.59，
不再互相污染。


原来的求解器要求**所有**采样像素上的正文都 ≥ 4.5:1，一个反光点就能把整幅图锁死。现在改成：

- 最多 **12%** 的像素可以低于 4.5（p88 判定；2026-11-29 按实机数据依次放宽 5% → 8% → 12%）；
- 但**最差像素不得低于 3.0:1**（硬地板，防「大面积高光」被放行）。

实测（同一张 3072 宽照片，同一主题）：上限 **0.35 → 0.48**，底图可见度提升约 37%。
单元测试补到 9 组，其中两组专门验证新规则：少量反光时比旧规则宽松（0.49 vs 0.37）、
大面积高光时仍被压回去（0.37），且两者的最差像素都在 3.0 以上。

**没有动的**：侧栏那一套（`zrSolveGlassFloor`）仍用全像素判定——侧栏文字压在玻璃上，这里保守一些。


### 右侧栏：只去掉「死白」

右栏只有一个实色层在刷底色——`_pane_<hash>_<n>` 的 `rgb(240,241,234)`（宿主自己的浅色纸面，不是我们的 token）。
按「只去掉死白」这一档处理：同色降到 **85% 不透明度**，底图隐约透出、文字不受影响。只作用于
`[data-rightbar-col]` 内的 pane，不动编辑器与终端本身。

已知风险：这个浅色是写死的。宿主改纸面色、或右栏换成真正的深色面时会偏——那时改走「按主题逐条枚举」的方案。
### markdown 表格表头

斑马纹做了玻璃面，表头却被漏下了（它由 `zrTableFineCss` 单独刷 `bg-layer-1`）。补上，
并给它比斑马纹更实一档：`thAlpha = max(0.45, 1 − (1−α)×1.20)`——同档时表头与紧邻的偶数行看起来是一块。

实测（同一实例）：表头 α=0.604 + 底图；偶数行 α=0.47 + 底图；奇数行无。


空态（新建对话）里输入框在画面中部，底部那条 170px 压暗曲线**跟着输入框上移**，于是屏幕中间出现一条横向分界线（用户实拍）。这条曲线本来是为「输入框贴底」设计的，空态不需要它。

改成：`composerSeat` 的渐变与侧栏底部的同形压暗**都只在会话态生效**；空态两者都撤掉，只保留侧栏顶部那层 5% 高光。

实测（同一实例强行切 `data-zr-state`）：

| 状态 | `[data-composer-seat]` | 侧栏背景层数 |
| --- | --- | --- |
| empty | `none` | 1（只剩高光） |
| session | 有渐变 | 2（底部压暗 + 高光） |
## 0.7.2（2026-11-29 发布）· 玻璃面体系：把「内容面」也接到同一个滑块上

侧栏通透度不再只管侧栏。滑块 > 0 时，内容面按「越靠前越实」的层级一起走：

| 面 | 取值来源 | 处理 |
| --- | --- | --- |
| 侧栏本体 | 自身填充 | `rgba(bg-base, α)` + 顶部 5% 高光 |
| 卡片（`*_card`） | 固定色 `rgb(37,29,26)` | 自铺底图，`α = max(0.35, 1−(1−α)×1.15)`；`:not([data-composer-seat] *)` 排掉输入框 |
| 气泡（`*_bubble`） | 固定色 `rgb(36,27,24)` | 同卡片一档 |
| 卡片眉头（`[data-code-block-banner]`、卡片内 `*_header_`） | 自身底色 | 同卡片一档 |
| 标题横幅（`*_bannerWrap`） | 自身底色 | 同卡片一档 |
| 新会话按钮 / 会话行悬停选中 | `rgb(36,27,24)` / `--dsw-alias-interactive-bg-hover` | 前者按元素、后者换令牌，都自铺底图 |

**核心教训（本轮反复踩到）**：元素下面若还有一层半透明蒙层，只把 `background-color` 换成 rgba 是**看不见**的——
主栏那层 0.753 蒙层让图只剩 25%，再乘 0.65 只剩约 9%。所以每个面都必须**自己铺一张与视口对齐的底图**
（`background-attachment: fixed` + `background-size: cover`），再压一层半透明底色。这也是 skins / wallpaper-engine / endfield
共同的选择：面自持材质，而不是靠 token 一层层透下去。

同批修掉的宿主行为（都是真机 dump 定的，不是猜的）：

- **`_frame` 不唯一**：同页还有 `nV4vHZW_frame`（1684×11379 的滚动容器）与一堆 240×131 卡片，
  把图铺到 `[class*="_frame"]` 上会「无限放大 + 色块 + 与侧栏错位」。改为 `:has(> [class*="sidebarCol"])` 锚定唯一 AppFrame。
- **主栏蒙层翻倍**：`mainSel` 同时命中 `_centerCol` 与 `_mainPanel`（父子），各刷一次 0.753 → 等效 0.939，
  主栏均值 82→50。改为只给 `_centerCol` 上蒙层。
- **`composerSeat` 170px 渐变**：宿主的近似线性两挡有硬分界；换成 12/32/52/70/84/100% 六挡缓入（尾部 0.95），
  并给侧栏底部补同形渐变，消掉接缝处的竖向断口。
- **侧栏 24px 滚动渐隐**：`*_scrollFade` 收尾是旧的不透明底色，玻璃模式下变成一条窄带 → 直接去掉。
- **`[style*="--dsw-alias-"]`**：宿主用它给带内联令牌的 body 重刷 token，属性选择器 (0,1,0) 压过 `html body` (0,0,2)，
  必须写 `html body[style*="--dsw-alias-"]` (0,1,2) 才命中。

不变量：**滑块 0 走早返回，以上规则一条都不注入**——界面与没有这个功能时逐像素一致。
## 0.7.1（2026-11-29 发布）· 侧栏通透度：让底图透进左栏，且不牺牲可读性

「侧栏玻璃」这件事前后试了三轮才定形，过程值得留档：

1. **纯 CSS 透明（失败）**：把侧栏底色改成 `rgba(bg-base, α)` 就能透——品红探针证明层确实铺到了侧栏下面。
   但琥珀那张线稿只有 **1.8% 覆盖、墨差 ~18 级**，透过玻璃剩 ~14 级，侧栏 81% 的像素仍是纯底色，
   用户的原话是「完全看不到底纹」。
2. **换照片（成立，但代价暴露）**：拿一张日出照片试，侧栏立刻透得清清楚楚；同时暴露出真问题——
   照片在侧栏区域亮度 p95=142，α=0.62 时三级文字对比度只有 **2.38**，α=0.35 掉到 **1.22**。
   「好看」和「能读」在这里是对立的。
3. **最终方案：把现成的求解器接过来**。插件本来就有 `zrSolvePhotoCap`：按照片像素反解「最多能显多亮」，
   保证最差像素上的文字仍有 4.5。现在多一个 `zrSolveGlassFloor`，同一套算法、**采样只取侧栏那一竖条**，
   算出侧栏底色至少要保留多少：

   ```
   α = 1 − (滑块/100) × (1 − floor)      // floor = 1 − cap(侧栏区域)
   ```

   滑块 0–100：0 = 完全不透明（与改动前逐字一致），100 = 该张图在侧栏区域允许的最透。

真机实测（琥珀 + 日出照片，暗色）：

| 滑块 | 侧栏底色 | 说明 |
| --- | --- | --- |
| 0 | `rgb(34,25,23)` | 不透明，无 blur（与改动前一致） |
| 60 | `rgba(26,18,16,0.75)` | 中间档 |
| 100 | `rgba(26,18,16,0.58)` | floor=0.58，由照片在侧栏区域的亮度解出 |

主栏照片同时被既有 `zrSolvePhotoCap` 限到 **0.246**（cap 0.29 × 可见度 0.85），所以整窗看得到图、字也读得清。

**两个自己踩的坑**（都已修）：

- 选择器列表 `html div:has(...), [class*="sidebarCol"]` 里的 `html ` 只作用于**第一段**；
  更糟的是「清内层 `_root`」那条规则的第一段正好命中侧栏本身，把侧栏刷成了全透明。
  改成整体包 `:is(...)` 才对。
- `dsh plugin add file:` 是**拷贝**不是链接：我改完源码重新 build，宿主跑的还是旧 bundle，
  排查浪费了一轮。验证前必须先 remove + add 一遍。

### 玻璃面清单（0.7.2 实际覆盖到 14 类）

| 面 | 选择依据 | 档位 |
| --- | --- | --- |
| 侧栏本体 | `[class*="sidebarCol" i]` | 大（k=1.00） |
| 卡片 / 气泡 / 标题横幅 / 卡片眉头 | `_card`（排除 composer）、`_bubble`、`bannerWrap`、`[data-code-block-banner]`、`_card > :first-child` | 中（k=1.15） |
| 标签容器 · 选中滑块 · 标签按钮 · 新会话 · 会话行 · 右栏工具条 | `_tabs_`、`_indicator_`、`[aria-selected]`、`_newSession`、`sessionRow:hover/.selected`、`rqn-rail` | 小（k=0.40，下限 0.55） |
| markdown 表格斑马纹 | `ZR_MDC tbody tr:nth-child(even)` | 斑马（k=1.60，下限 0.25） |
| 标签选中态 | 同上 + 品牌色 16% 微染 | — |

**按面积分档的依据**：同样 α 下，小控件会直接暴露它正下方那一小块照片，相邻两块一旦压到不同亮度（天空 vs 山脊）就显得一亮一暗——「上下两组标签不一致」「上面那组没透」这两次反馈都是这个机制，不是漏改。

**选中态为什么要额外染色**：容器与按钮若用同一个 surfRule，两块渲染像素级相同，选中就只剩字体颜色/字重变化。叠加品牌色 16% 沿用既有「选中用品牌色」的语义，不引入新色。

**两个「外层透明 ≠ 内层透明」的实例**：`_bannerWrap` → `_header_`；`dsh-st-shell-tabs-wrap` → `_tabs_`（后者还被插件规则以更高特异性压住，必须加包裹层前缀凑到 (0,2,1)）。插件自带 `rgba(…,0.863)` 叠在侧栏 0.73 上复合 ≈0.965，这正是「它自己带半透明，看着却是实底」的算术原因。
### 底图来源对自定义主题失效（同一批修）

面板里的「背景底图来源」（无 / 主题 / 自定义图片）对**自定义主题**曾经无效：底图解析的优先级是
「主题自带的 `bg` 无条件优先」，而每个自定义主题创建时都会写入 `bg`，于是面板选什么都轮不到。

改成：**面板明确选了「自定义图片」且已有图时，它优先于主题自带的底图**；面板留在「无 / 主题」时
仍按主题自带的来（避免把已有自定义主题的图弄丢）。

实测（合成一个自带绿图的自定义主题 + 面板选一张红图）：
`frame` 的 `background-image` 与面板 `bgImage` **逐字节相等**（166/166，尾部哈希一致）。

顺带删掉一处因此变成永不执行的旧分支。
### 定稿架构（在用户桌面端验收通过）

层契约：

| 层 | 内容 | 为什么 |
| --- | --- | --- |
| L0 | **唯一 AppFrame** 的 `background`：`linear-gradient(180deg,透明…底色) , url(底图)` | 图天生在所有 column 之下；不占伪元素、不建层叠上下文、不新增 DOM。渐变层替代 mask 做底部淡出（mask 会连子元素一起遮） |
| L1 | `_sidebarCol` 与它内部 `_root` 的填充退透明 | 真机 dump：侧栏有**两个** 280×1031 的元素在刷同色（`_sidebarCol` + `wtg9ga_root`），只清一层等于没清 |
| L2 | 侧栏 `rgba(bg-base, α)` + 5% 白色静态高光 | **不加 `backdrop-filter`**：filter 会让元素成为 `position:fixed` 后代的包含块，侧栏里菜单/tooltip 会错位（endfield 实测） |
| L3 | 标题条、WCO 原生按钮 | 完全不动（用户要求：顶盖实色不变） |

三个真机才暴露的坑：

1. **`_frame` 不唯一**。同页有 `mP3x-q_frame`(1970×1071，真 AppFrame)、`nV4vHZW_frame`(**1684×11379** 的滚动容器)、
   以及一堆 240×131 的卡片。把图铺到 `[class*="_frame"]` 上，那个万级高度的容器一 `cover` 就是
   「无限放大 + 像素色块 + 和侧栏接缝错位」。改用 skins ADR-0009 的结构化锚定：
   `[class*="_frame"]:has(> [class*="sidebarCol" i])`，全页只剩一个元素画图。
2. **清内层不能用 `>`**。真机 DOM 是 `_sidebarCol > div[data-slot=sidebar](display:contents) > _root`，
   直接子元素选择器永远命中不到中间那层。
3. **选择器列表 + 字符串拼接**会把 `html ` 前缀和后代后缀都只作用到最后一段——同一个错误犯过两次，
   现在 `sideSel` 一律用 `:is(...)` 包成单个复合选择器。

已知边界（没做，不是 bug）：

- **整窗铺图必然放大**：图宽需 ≥ 1.5× 窗口宽（窗口 1970 CSS px 时约 3000 宽），否则 `cover` 会把小图拉糊；
  曾加过「图太小自动禁用玻璃」的门，但 `onload` 里拿 `naturalWidth` 不可靠（读数 floor≈0.90 而非 1），已移除。
- 侧栏折叠成 rail、空对话/会话态的“底图关闭”开关对 L0 层尚未生效。



### 同一版附带：宿主依赖的语义锚点兜底 + 锚点门禁

参照 [open-sea-skin](https://github.com/d-dev0101/open-sea-skin) 的做法做的一轮“抗宿主改名”加固。**真机取证推翻了两个想当然的结论**，先说结果：

1. **`[data-slot]` 不能用来上色**。真机 dump：`div[slot=sidebar]` / `[slot=main]` / `[slot=root]` 全是 `display:contents` 的 **0×0 包装**——背景无效、量不到尺寸。它只能做两件事：祖先限定，或 `div:has(> [data-slot="…"])` 反选回真正上色的盒子。
2. **方向也反了**：`[data-slot="sidebar"]` 是 `_sidebarCol` 的**子节点**，不是它本身；`[data-slot="main"]` 同理（父节点是 `_mainPanel`，`_centerCol` 更外一层）。
   实测 `div:has(> [data-slot="sidebar"])` 与 `[class*="sidebarCol"]` 命中同一个元素（`===` 为真）。

改动：

- 侧栏右缘分隔线、主栏底色/底纹挂载点，都改成 `:is(类名, div:has(> [data-slot=…]))` 并存；
  用 `:is()` 而不是逗号列表——`:is()` 是**宽容列表**，老宿主不认 `:has()` 时只丢那一条分支，类名兜底仍在
  （逗号列表里只要一条无效，整条规则作废）。`!important` 计数保持 83，没有升优先级。
- 新增 `contracts/host-anchors.json`（44 个锚点，真机采集记录 hostVersion/时间）+ `scripts/verify-anchors.mjs`：
  校验 src 里引用的每个 `[data-slot="…"]` 仍在清单内，缺一个就红；`--capture <dump>` 刷新清单。
- `contracts/host-contract.json` 登记 `data-slot` 属性及其语义（不登记 `verify:host` 会判「ADDED 属性未登记」）。

**两条被证伪的旧判断**（记下来免得再走）：

- 我以为 `[class*="ivider_"]` 是死代码——错了。宿主的分隔条类是 `._divider_123xe_39`，含 `ivider_`，**规则有效**；
  我的探测之所以没找到，是因为默认布局里没有 split 行，那元素只在分栏/dock 布局下才渲染。
- 我以为“把 71 处哈希选择器迁到锚点”——数量也错了：真实是 706 处 / 503 个类名，
  其中 620 处是字号表的微类名（不可迁），真正能迁的结构面只有 20-tokens.js 的 25 个类名。



## 0.7.0（2026-11-28 发布：底纹三修 + 矢量通道 + 12 套改名）

这一版把攒在 0.6.46 工作号下的八批改动一次收口。升级后**看得见的变化**：

1. **底纹不再糊**：归一化上限从 1000 提到 3200，`cover` 铺满主栏不再放大 2.9 倍；生成端拒收窄于 1600px 的位图。
2. **浅色底纹不再蒙灰、也不再死白**：浅色从 `lighten`（亮墨只剩 26 级余量）改成**不混合 + 深墨**；
   中途试过的 `multiply` 被证伪——`multiply(b,b)=b²/255` 会把「图底=底色」的满幅图整体乘暗。
3. **12 套内置主题改名**（卓尔 · 朱砂 / 赤陶 / 长明 / 墨白 / 琥珀 / 绛结 / 灯下 / 南滩 / 流萤 / 烟蔷薇 / 潮生 / 陈笺），
   8 种语言各给译名。**id 一个没动**，已保存的主题与偏好不受影响。
4. **琥珀（dash）换成矢量底纹**：树脂层带，13 KB SVG 取代 3.1 KB WebP；随后按反馈加了浓淡（渐变描边 + 条间差异）。
   旧的 `bg-dash.webp` 保留在包里，回滚只改 `BG` / `BG_SOFT` 两处映射。
5. **底纹支持矢量素材**：新通道接受纯线稿 SVG（≤64 KiB、必须有 `viewBox`，拒 script / 外链 / 内嵌位图 / 滤镜），
   并且生成前会先问「矢量还是位图」（`textureMode`）。
6. **门禁**：新增第 7 条「位图纹理宽 ≥1600」、矢量分支、`test-texture-size`（10 例）与 `test-svg-texture`（25 例）；
   `measure-texture` 的合成模型改成运行时真相（内置透明线稿不加混合），重测时不再把 `knownDebt` 洗掉。

**行为变化**（升级后一定会注意到）：浅色模式的底纹观感变了；主题名变了；`dash` 的底纹图样变了。
**兼容性**：主题 id、配置文件、localStorage/IndexedDB 的键都没变，老设置直接可用。

> **发布纪律：攒批发版。** 版本号只在真正发版时升一次；下面的 0.6.15、0.6.16 是**同一批里攒着、
> 尚未发布**的两条，后续批次继续往下累加，发布时统一收口到一个版本号并补一条汇总。
> 所以「面板里显示的构建号」会暂时停在 0.6.16，这是有意的，不是漏改。







## 0.6.46 · 琥珀底纹 v6 试过被打回：笔锋的接缝（2026-11-28，已回退）

试了一版「笔锋」（每条带切 6 段、段宽按压力曲线 2.0~4.6），用户放大看真机后否掉：
**段与段的衔接不顺，能看到台阶/折角**。已在 `6df88c9` 回退到 v4（等宽 + 沿途渐变淡出）。

根因两条，都记下来免得再走一遍：

1. **每段各自算贝塞尔控制点**：Catmull-Rom 是按「点列」算切线的，截成 6 段后，每段端点少了一个邻居，
   切线不再与整条曲线一致 → 接缝处出现轻微折角。这不是缩放能藏掉的，放大就露。
2. **线宽突变本身就是台阶**：描边是「以路径为轴、向两侧各扩 w/2」，两段 w 不同时，
   外缘在接缝处会有一个直角台阶——即便端点圆头，也只能柔化内侧，柔化不了外缘。

**正确的做法是把变宽线画成「填充轮廓」**（按左右偏移点列生成一条闭合 path 再填色），
这样宽度是连续函数，接缝这个概念就不存在。代价是几何计算量上一个量级、文件更大，
而且要和现有 `stroke` 语义（以及验证器的纯线稿约束）重新对齐——不属于这一轮的范围。

## 0.6.46 · 琥珀底纹 v4：两端消隐收手（2026-11-28）

v3 的渐变两端都收到 0、中段最低压到 0.35，用户实测「**两端消隐效果太强，整条线反而不明显**」——
线被砍掉一大截可见长度，看上去像断续的划痕，浓淡反而变成了「几乎看不见」。

v4 把呼吸收回来：

- 起点 `0.75~0.95`、终点 `0.62~0.90`（不再是 0）；中段下限 `0.35 → 0.55`；
- 只有 **20%** 的带允许某一端真的淡出（`0.15~0.35`），用来留一点空气感，不再条条都断。

读数：dark/full p100 0.0132 → **0.0136**（可见长度回来了，峰值只动一点），
`p95` 仍是底色值（着墨像素不足 5%），48 行全过。

**教训**：渐变淡出是「浓淡」的表达，但**两端归零会把线变成碎片**。
淡出的预算应该给「极少数带 + 一端」，而不是「每条 + 两端」。

## 0.6.46 · 琥珀底纹加浓淡（2026-11-28：线宽 3.0 + 渐变描边）

用户看过树脂层带后提了两点：「线条可以略粗」「没有浓淡」。粗细那一步已落地（2.2 → 3.0），这一批做浓淡。

v2 的线是均匀的——每根从头到尾一个墨色、一个不透明度，只有条与条之间略有差别，肉眼几乎看不出。
v3 把浓淡做在三个层次上，**且全部往「更淡」那一侧做**，所以最不利像素只降不升：

1. **沿线浓淡**：每根带改用渐变描边（`stroke="url(#gN)"`），`stop-opacity` 在 0→1 之间起伏，
   线会自己淡入淡出，而不是一刀切；
2. **条间浓淡**：不透明度从 0.14~0.21 拉开到 **0.10~0.22**；
3. **粗细不匀**：每根带在 **2.6~3.4** 之间取一个宽度。

读数：dark/full p100 由 0.0142 降到 **0.0132**（淡出的两端把峰值拉低了），48 行全过，
无新增负债。文件 13.1 KB / 13.3 KB（渐变每个几十字节）。

**为什么浓淡要往淡里做**：`verify:texture` 只取最不利像素（p95/p100）。把某段线做得更浓 = 抬高 p100 =
把次级/三级文字往 4.5 以下推；做得更淡则不动峰值。所以「有浓淡」在这个门禁下只有一种安全解法：
**以最浓的一档为上限，其余全部更淡**，而不是让最浓的那档再深一截。

## 0.6.46 · 琥珀底纹重画：树脂层带（2026-11-28）

上一版是照着原图结构描的（同心圆角矩形 + 同心圆），用户接受但提出「按主题氛围重新生成，不参考原图」。
琥珀是**树脂**，纹不是几何，是流动的层带——长而缓的横向曲线、彼此平行又不同相、偶有气泡与内含物。

- 新图样：5~6 条主层带（间距 170~260px，振幅受带距约束）+ 4 条「并流」（复用母带的相位与波长，只平移 y）
  + 14 个气泡/内含物。墨色沿用 `#c08d5a`（深）/ `#8d6a48`（浅），`stroke-width 2.2`。
- 文件 12.4 KB / 12.4 KB（旧的 P2 版各 1.1 KB，结构更复杂所以变大；仍远低于 64 KiB 上限）。

**两次踩坑，都是「最不利像素」判据抓出来的**（`verify:texture` 连续判红，p100 从 0.015 抬到 0.048）：

1. **实心点继承了 `<g>` 的 stroke**：写 `<circle fill=… fill-opacity=…>` 时没关 `stroke="none"`，
   每个点都多画一圈**不透明**的 2.2px 描边。缩到 320 宽的测量画布上，那圈描边正好压在像素中心，
   alpha 冲到 119/255。修法：实心点显式 `stroke="none"`。
2. **层带在极值处相撞**：振幅只按 `amp` 卡、没算第二谐波（+45%），两条带贴成一条后 alpha 叠加。
   修法：按有效摆幅 `amp×1.45` 卡「两条带之和 ≤ 0.85×带距」。

修完 p100 = 0.0117（旧版 0.015，略更保守），48 行全过，无新增负债。

## 0.6.46 · 12 套内置主题改名：按色调氛围重命名（2026-11-28）

用户要求「更具诗意的名字」，并明确原则：**命名按色调氛围定，不按隐喻**。第一版给 CRT 起的「余晖」
被判不合适——那套实际是接近黑白灰的中性色（深底 `#090a09`、文字 `#c6c6c6`），绿磷光的联想是错的；
改成「墨白」正好是它的墨底与白字。

| id | 原名 | 新名 |
| --- | --- | --- |
| zhuoer | Zhuoer 原版红 | 卓尔 · 朱砂 |
| absolutely | Absolutely · 极简 | 赤陶 |
| beacon | 灯塔 · Beacon | 长明 |
| crt | CRT · 终端 | 墨白 |
| dash | Dash · 琥珀 | 琥珀 |
| knot | Knot · 绳结 | 绛结 |
| manuscript | 手稿 · Manuscript | 灯下 |
| miami | 迈阿密 · Miami | 南滩 |
| phosphor | 荧光 · Phosphor | 流萤 |
| rose | 桃红 · Rose | 烟蔷薇 |
| tide | 潮汐 · Tide | 潮生 |
| vintage-paper | 复古纸 · Vintage Paper | 陈笺 |

**只改显示名，id 一律不动**：id 进 localStorage、IndexedDB、导出 JSON 和主题卡 spec，
改 id 等于让用户已保存的主题与偏好全部失效。

两个连带决定：

1. **主题名改为按语言译名**（`i18n/*.json` 的 `theme.*` 值，8 种语言各一份），
   **取代原决策 A1「主题名不译」**。理由：新名字是按色温与光线描述的，中文语境读中文名才有意义，
   英文界面显示「卓尔 · 朱砂」等于没译。风格预设名**仍不译**——它们是纯风格标签，不是品牌标识。
2. 主题清单表原来漏了 vintage-paper 一行（12 套只列了 11 套），这次补上。

**验证**：`node scripts/sync-i18n.mjs` 重新生成内联词典；`verify:text` 的文案快照按规程 `--update`
重采（12 个名字 × 2 处出现 + 1，zh/en 各 25 处变化，属有意改文案）；`npm test` 全绿。

**遗留**：`docs/images/` 与 `visual/current/` 里的旧截图仍是旧名字，需要真机重采 9 张
（`scripts/shot-docs.mjs`，要已鉴权会话，CI 判不了）。

## 0.6.46 · P2 内置 dash（琥珀）换成矢量底纹（2026-11-28：1.1 KB 取代 3.1 KB，且不再被放大）

> **后续（同日）**：这两张后来按用户要求**重画成「树脂层带」**，体积变成 13 KB（见下方 v4 / v6 条目）。
> 省体积从来不是目标，清晰度与观感才是——1.1 KB 只是当时那版几何线条的顺带结果，不要把它当验收口径。

P0 把矢量通道打通后，按拍板结论先拿 dash 试点——它的图样本来就是纯几何（同心圆角矩形 + 同心圆），
拆开看**不透明像素只占 1.9%、最大 alpha 45**，用 1600×1000 位图存几根线没有道理。

- `assets/bg/bg-dash.svg` / `bg-soft-dash.svg`：各 1.1 KB（原 WebP 3.1 KB），`viewBox 1600×1000`，
  墨色与 alpha 对齐内置素材（深 `#b89a74`、浅 `#987c59`，`stroke-opacity 0.176`）。
  **旧的 .webp 保留未删**——要回滚只改 `BG`/`BG_SOFT` 两处映射，不用重新出图。
- `src/20-tokens.js`：`BG.dash` / `BG_SOFT.dash` 指向 `.svg`。
- `index.js`：`ASSET_DIRS` 增一条 `ext: '.svg'`（同前缀不同扩展名，路由按文件逐个注册，互不冲突），
  拿到正确的 `image/svg+xml`。
- `scripts/measure-texture.mjs`：素材文件名从"写死 .webp"改成按 `.svg → .webp → .png → .jpg` 解析。
  顺带修正一处真实 bug：新引入的前缀变量也叫 `base`，**阴影了循环里的底色 `base`**，
  第一次重测把契约里的 `base` 写成了文件名（`bg-dash`），门禁直接报「底色已变为 bg-dash」。
- 契约重测 48 行；`verify:texture` 走矢量分支（改判 `viewBox` + ≤64 KiB），48 行全过。

**这一批的意义不是省 2 KB**，而是验证"矢量通道端到端成立"：白名单 → 校验 → 落盘 → 下发 →
渲染 → 门禁，六个环节各走通一次。

**验收（用户，同日）**：dash 的矢量底图与原先**不完全一样**（按结构重绘，不是像素级描摹），
观感「还行，能接受」；**其余 11 套暂不换**——纸纹/做旧/vintage-paper 那几套的质感来自位图颗粒，
换矢量会丢本体，而颗粒进 SVG 属于 P3（未做）。要回滚只改 `BG.dash` / `BG_SOFT.dash` 两处映射。

## 0.6.46 · P0 底纹支持 SVG 矢量通道（2026-11-28：只收纯线稿，拒绝而不是清洗）

规划见 `docs/svg-texture-plan-2026-11-28.md`（五项决策已拍板）。这一批只做 P0：**能收、能渲染、有校验**。

为什么值得做：拆开内置 dash 底纹看，**不透明像素只占 1.9%、最大 alpha 45、墨色 `#b89a74`/`#987c59`**
——它本来就是几根线。用 1600×1000 位图存几根线，代价是换分辨率要重出图、放大就发虚（R-11 那条根因）。
手绘的矢量等价物是 1.1 KB，且任意 DPI 都锐。

改动（四处白名单 + 一处必须跳过的处理）：

- `theme-tool.js`：`sniffImage` 认 `image/svg+xml`；新增 `zrValidateSvg` 与 `ZR_SVG_MAX = 64 KiB`，
  在**落盘前**做静态校验——必须有 `viewBox`（或 width+height），且拒绝 script / foreignObject /
  `on*=` / `javascript:` / 外部 href / 内嵌 `<image>`·`<use>` / `<filter>` / `url(http…)` / `@import`。
  **拒绝而不是清洗**：清洗器漏一条就是一整类风险，而且会让作者以为素材原样生效了。
- `theme-tool.js`：`stashTexture` 的矢量分支跳过「宽 ≥1600」断言（矢量没有像素宽度），改走校验；
  文件下限从 64 B 放宽到 32 B（合法极简 SVG 可以更小）。
- `index.js`：`/api/texture` 白名单加 `svg`、content-type `image/svg+xml`、顺手补 `x-content-type-options: nosniff`。
- `src/25-chat-card.js`（+ `client.js` build）：客户端白名单加 `svg`，并且**按 data URL 前缀跳过归一化**——
  canvas 重编码会把矢量存成位图，矢量的分辨率优势当场归零，且一个字都不提示。
- 新增 `textureMode`（`ask` / `vector` / `raster`）：用户选了哪种就必须给哪种，给错直接报错——
  问了等于没问是最难查的一类"看起来都正常"。
- `scripts/verify-texture.mjs`：纹理宽度断言加矢量分支（改判 `viewBox` + ≤64 KiB），为 P2 换内置 dash 铺路。
- 新增 `scripts/test-svg-texture.mjs`（25 例，接进 `npm test`）：合法的最小/带 XML 声明/带 DOCTYPE/带 BOM/
  width+height 都放行；script、foreignObject、事件属性、`javascript:`、外部与协议相对 href、内嵌 `<image>`、
  `<use>`、滤镜元素与属性、CSS 外部 `url()`、`@import`、无根元素、根前垃圾、缺 `viewBox`、超上限逐条拒。

**安全不变量**（已写进 README 与 llms.txt）：SVG **只经 CSS `url()` / `<img>` 使用，永不内联进 DOM**。
svg-as-image 是 secure static mode（脚本不执行、外部资源不加载），这条比任何清洗都可靠。

**本批没做**：内置 dash 换 SVG（P2，需重测纹理契约）、颗粒进 SVG（P3）、动作底纹（P4，只留伪元素慢位移那一档）。

## 0.6.46 · R-13 更正 R-12：浅色不能用 multiply（它会给整幅盖一层灰）

用户在浅色界面里一眼看出「这个线图遮住了整个底色」。对的，那是 multiply 的算术问题，不是观感问题：

- multiply 对「图底 = 主题底色」的满幅图**不是恒等变换**：`multiply(b,b)=b²/255`。
  底色 222 被乘成 193，再按 0.7 不透明度叠回去仍有约 17 级压暗，三通道还说不好一起掉
  （R 掉 17、G/B 掉 13）——浅蓝会发灰，整幅像蒙了层纱。
- lighten 之所以没这个问题，是因为 `max(b,b)=b`；R-01 归一化把图底对齐到 bg-base 之后，
  **普通 alpha 合成也是恒等的**：图底处 `a·b+(1-a)·b=b`，只有墨的位置变。
- 所以 R-12 里「浅色必须配 multiply 才留得下暗墨」这个推论错了一半：暗墨需要的是
  **不混合**（normal），不是 multiply。multiply 只是让暗墨更暗，代价是把底也一起乘暗。

修法：`bgCssFor` 的浅色分支从 `multiply` 改成 **`normal`（不加混合）**，深色仍是 `lighten`。
浅色于是同时拿到两件事：没有灰纱，也没有「亮墨只有 26 级余量」那个天花板。
归一化的 `wantDark`（浅色要暗墨）保持不变，仍然是对的。

`scripts/measure-texture.mjs` 的模型同步成 `{ dark: 'lighten', light: 'none' }`，
并补了一条：重测会整份重写契约，现在会把旧的 `knownDebt` 复用过来——
否则「已明确接受」的缺口会在每次重测后变成「新问题」，逼人再跑一次 `--accept-debt`，那是洗账。

## 0.6.46 · R-12 浅色底纹改用 multiply + 深墨（2026-11-28：26 级余量的结构性上限）

> **更正（同日，见上面的 R-13）**：本条的结论「浅色走 multiply」被推翻——multiply 会把
> 「图底 = 底色」的满幅图乘暗，整幅盖灰。正确做法是浅色**不加混合** + 深墨。以下保留当时的记录。

用户应用重出的 3200×2000 底纹后反馈：深色那张看得见但「比较空」，浅色那张「不仔细看看不到」。
这不是图没画好，是合成方式把浅色的天花板钉死在 26 级：

- 所有纹理原先一律 `mix-blend-mode: lighten`（只留比底色**亮**的像素），而浅底 `#dee7e9`
  明度 229，亮墨只能往 255 走——余量 26 级，再乘 0.7 不透明度，落到屏上约 15 级。
- 深底 `#101619` 余量 233 级，同样的墨看得见。所以两张图观感差这么多。
- 0.6.27 曾把浅色也统一成 lighten，理由是「那时素材是亮线，multiply 把亮线乘没了」。
  真问题是**极性与混合方式必须配对**，不是哪个模式用哪个 blend。

修法（三处必须同时改，只改一处就会「静默看不见」）：

1. `src/20-tokens.js`：混合方式按方案定——深色 `lighten`、浅色 `multiply`。
   浅底让墨往 0 走，余量就是底色本身（229 级），浅色底纹这才有可能真正看得见。
2. `src/11-palette.js`：归一化多一个 `wantDark` 参数，极性按合成方式对齐
   （lighten 要亮墨、multiply 要暗墨）；余量也改成单向的（亮墨看 `255-底`，暗墨看 `底`）。
   `src/25-chat-card.js` 取两张图时分别传 `false`（深）/ `true`（浅）。
3. `scripts/measure-texture.mjs`：契约的合成模型改成**运行时真相**——内置底图是透明线稿，
   `bgCssFor` 的 blend 只挂在自定义图片上，内置走的是普通 alpha 合成，所以按 `none` 建模。

**模型改正顺带暴露了两处既有问题**：`crt/light/soft` 的三级文字 4.50→4.46、
`vintage-paper/light/soft` 的次级文字 4.53→4.23。旧模型按 lighten 算，比真相乐观。
这两条是内置素材既有问题（vintage-paper 是一张满幅纸纹图，0.7 不透明度会把它的暗部
也铺到底色上），不是本轮引入的，按仓库规矩记入 `contracts/texture-luminance.json` 的 `knownDebt`，
恶化会判红——不静默放过。

同批重出「青花瓷韵」的底纹：深色那张亮墨 +28~+33 级、浅色那张**暗墨** -37~-46 级，
覆盖率从 0.32% 提到 0.8%（用户反馈「空」，加密），笔刷仍约 2.3px（3200 画布）。

## 0.6.46 · R-11 底纹分辨率下限（2026-11-28：1000 宽的底图就是「模糊色斑」的来源）

用户报「位图总像被放大，有模糊色斑」。查下来是三处尺寸同向叠加，其中一处是代码写死的：

1. 归一化上限 `ZR_TEX_NORM_EDGE = 1000`，注释还写着「只影响内存与重编码耗时，**不改可见尺寸**」——
   错的。3200×2000 在这里被压成 1000×625，再交给 CSS `background-size:cover` 铺满主栏
   （约 977 CSS px，DPR 2 ≈ 1954 设备像素），净放大 **2.9 倍**。
2. 用来压色带的 ±1 级颗粒被一起放大 → 变成 3×3 的软块，所以观感是「色斑」而不是单纯的「软」。
3. 生成端也产出 1000×625（当天落盘的四对全是这个尺寸），两条路指向同一个数。

修法：

- `src/00-core.js`：上限 1000 → **3200**（= 校准素材同尺寸，正常路径一次都不重采样）。
  代价写在注释里：apply 时一次性多占约 25 MB 像素缓冲、PNG 重编码约 1 秒、data URL 约 2–2.5 MB。
- `theme-tool.js`：新增 `ZR_TEX_MIN_WIDTH = 1600` 与 `zrTextureSize()`（只读文件头，零依赖）；
  `texture='want'` 时在**执行期**拒收太窄的底纹并给出可读原因。另外把「非图片 / 超 3 MiB」
  从静默丢弃改成显式报错——静默丢弃等于把糊图直接送到用户眼前，而界面一个字都不提示。
- `scripts/verify-texture.mjs`：新增第 7 条判据「每个纹理文件宽度 ≥ 1600」，
  防止内置底纹哪天被悄悄做小（现状 24 张全是 1600×997 / 1600×1000）。
- `scripts/test-texture-size.mjs`（新增，接进 `npm test`）：两种后果都测——PNG / JPEG / VP8 / VP8X / VP8L
  的头各按真实字节布局验一遍（解析写错会把合法底纹判成非法），并反向断言「1000 宽必须低于下限」。

同批重出了「青花瓷韵」的 3200×2000 明暗两张：底色严格等于 `bg-base`，线条比底色亮
+16~+21 级（浅）/ +30~+33 级（暗），笔刷约 2.3px。按 `zrTexNormalizePixels` 复算：
`delta≈0`、`k=1`、`changed=false`——点应用时原图不被重编码，3200 的分辨率原样保留。

## 0.6.46 · 修画布底色在切明暗后卡在首屏色（2026-11-28）

首屏注入那行为让首帧就是主题色，用的是 `html body`（特异性 0,0,2）；而运行时那条画布规则
当时写的是 `html,body`（0,0,1）——**低一档，后注入也赢不了**。

症状：在面板里把明暗从浅切到深，`html` 拿到 `#0e1015`、`body` 仍是首屏的
`rgb(244,241,236)`，不刷新就一直错。真机读数为证：
`getComputedStyle(document.body).backgroundColor` 与 cssRules 里两条规则的先后对不上。

修法：画布那条单独拆出来，选择器改成与首屏行同档的 `html body`（同档下后注入者赢）。
变量那一块仍留在 `html,body`——`html` 上也会被读（顶栏那几条），少了会静默取不到变量。
不动强制优先级，棘轮 83 未升。

**为什么视觉基线没抓到**：基线截的是面板内部区域，画布本身不在任何一张基线里。
这个 bug 是「按采集路线真机跑一遍 + 读 computed style」发现的，不是像素门发现的——
这也是把「采集路线写进文档」比「补一张基线」更值的地方。

## 0.6.46 · 逐个 token 加人话说明：这个颜色对应界面哪一处（2026-11-28）

「高级 · 逐个 token」原来只印 `bg-layer-1` 这种去掉前缀的变量名，用户没法知道改的是屏幕哪一块，
只能盲改。现在每行下面多一行说明（11px 弱化色，整行宽），抽屉里的 **156 个 token 全部有**
（底色 86 + 文字 23 + 边框 10 + 品牌 15 + 次色 3 + 危险 3 + 警告 3 + 成功 5 + 7 个锚点）：
「用户气泡底色」「菜单浮层表面」「弹窗幕布遮罩（一级）」「diff 新增行底色」「JSON 树的键名」
「反色按钮上的文字色」这种。

几个取舍：

- **说明单独占一行**，不塞进名字那一列：那一列只有 6.8em，一句话会被挤成竖排。
- **文案进 i18n**，键为 `tok.<去掉前缀的 token 名>`。**8 种语言都是真译**（2026-11-28 补齐
  de/es/fr/ja/pt/ru，各 156 条）：术语按同一张表走——底色/Fläche/fond/fondo/fundo/фон、
  悬停/Hover/survol/hover/hover/наведение、描边/Rahmen/bordure/borde/borda/обводка，
  避免同一屏出现两种说法。校验方式：各语言与 en 逐键比对，**0 条与英文相同**（相同即说明漏填）。
- **缺键不显示**，而不是印出 `tok.xxx`：`zrT` 缺键返回键名本身，拿它当「没有说明」的判据。
- **新增覆盖率门** `scripts/test-token-notes.mjs`（已接进 `npm test`）：对账
  「`ANCHOR_GROUPS` 里的 token」与「`i18n/*.json` 里的 `tok.*` 键」——缺说明、孤立键、
  8 语言键集不一致三种漂都会红。手写文案和代码里的 token 列表是两处各自演进的东西，
  没有这道门迟早一边多一边少。

## 0.6.46 · 修复双装配导致的路由重复注册（2026-11-28）

`plugin-status.json` 曾长期停在 `endpoint-failed`，错误是
`webserver: duplicate exact route "/dsh-zhuoer-theme/api/report"`。

根因不是路由写错，而是**同一个 server 里插件被装配了两次**（desktop 与 web 两份 profile 各注一次）。
宿主的 `webServer.register` 对同路径是硬错误，于是后装配的那次在**第一条路由**上就抛：
它的 nonce 端点、底纹路由全都没注册上，状态还被写成「失败」，看起来像插件坏了。

修法：注册走一层进程级路径表（`Symbol.for('dsh-zhuoer-theme.registered-routes')`），
谁先注册谁生效、后来者直接跳过；注册成功才记账，失败不占位，另一个实例还有机会补上。
附带一致性地修掉一个隐患：nonce 端点与 report 端点现在必然来自同一个实例。

回归：`scripts/test-routes.mjs` 用「重复即抛」的假 webServer 装配两次，断言第二次不抛、
53 条路由各注册一次、状态落成 `endpoint-mounted`。

## 0.6.46 · 首帧白闪：根因定位与修法（2026-11-28）

上一节的「首帧观测」结论是**错的**，这里更正并给出真正的根因与修法。

**根因**：宿主自己的 boot 主题在首屏注入 `body{background-color:#fff}`（深色 #151517），
app.asar 里的原话是「CSS that colors the document canvas **before any script executes**」
「head CSS colors the document canvas **before first paint**」；
而我们的 token 只能等客户端 bundle 求值后才注入（实测首绘 144ms、bundle 求值 324ms、
主题色真正落地 674ms）——于是中间约 450ms 画布是宿主的白底。用户在桌面端看到的
「白色界面 → 主题底色界面」是真的。

**上一节为什么测错**：探针是客户端代码，而客户端 bundle 是 defer 的模块脚本，
首绘之后才求值——**首绘那一帧客户端根本看不见**。把「没观测到变化」当成「没有变化」，
是方法错误。

**修法**：走宿主正规通道 `webserver/index-inject`（宿主自己的主题就是这么做的：
`ctx.on("webserver/index-inject", (table) => table.push(...rows), { prepend: true })`），
服务端 push 一条 `{kind:'style'}` 行，首屏就把画布刷成主题底色。
- 不用 tapIndex：桌面端是 file:// + IPC，字符串变换不会被执行；行表是两种呈现方式唯一共用的载体。
- 底色来源：客户端 apply 后回传生效的明暗两态底色（新增 `POST /api/boot-colors`，落 boot-colors.json），
  服务端首屏注入时读它；没有回传记录时退回内置 zhuoer 两态底色。
- 明暗口径一致：客户端回传 mode（light/dark/auto），服务端据此决定刷单色还是用媒体查询——
  无条件用媒体查询会让「显式浅色 + 系统深色」闪反方向，比不刷还糟。
- 优先级：不抬 `!important`（本仓优先级计数是棘轮，基线 83）。首屏行用 `html body` 的
  特异性压过宿主的 `body`；客户端那条选择器相同但注入更晚，同优先级后来者赢。

**验收**：`scripts/test-boot-css.mjs` 16 组断言通过；web 端首屏 HTML 里两行都在
（宿主 `body{...#fff}` 在前，我们的 `html body{...主题色}` 在后）；`npm test` exit 0；优先级计数 83 ≤ 83。

**桌面端：通道通了，但首帧救不回来（结论已定，不再修）。** 桌面 host 重启后注入日志出现
`inject known=true light=#dee7e9 dark=#101619`，说明 `webserver/index-inject` 在桌面端**确实触发**，
推的行也是当期主题的正确值——所以「桌面端不触发」的猜测是错的。但观感未变，断点在推出去之后：
桌面端引导代码是 `Ma.ready().then(({injections}) => iG(injections))`，行表要等**一次 IPC 往返**才被
追加进 `head`，而那之前静态壳已经把窗口画上宿主底色了。换句话说插件唯一的上色通道排在首帧之后。
web 端同一张行表是服务端直接渲染进首屏 HTML 的，所以那边零闪、这边必闪——不是同一段时序。
根治只能宿主侧动手（把行表渲进桌面静态壳，或让窗口底色跟随主题），插件侧无解，故到此为止。
详见 `docs/boot-probe-2026-11-28.md`。

**诊断脚手架已清**：`index.js` 里每次渲染追加 `boot-inject.log` 的那段、以及探针的「常开」开关
都已移除/收回调试闸门——诊断代码不留进正式版。

## 0.6.46 · 独立审计后的精简与口径收口（2026-11-28）

对全仓做了一次独立审计（`plugin_doctor` 体检 + `npm test` 全链 + 11,208 行静态扫描 + 装机副本与运行日志对照），
结论是**没有功能缺陷，但有不精简与口径不一致**。八条全部修订，详见 `docs/audit-2026-11-28.md`。

1. **生产期探针收进调试闸门**：图标探针原本明写「不受 zrDebug 门控」，每会话最多 6 次 POST，
   还挂 body 级观察者 120 秒、每次 DOM 变化重扫全部图标（日志已累积 115 条），与 `report()` 的口径矛盾。
2. **删掉 OKLCH 死代码并改掉误导性注释**：`hexOklch`/`oklchHex` 零调用，注释却称「服务 shiftMember」；
   而派生其实早在 0.7.0 就改回 HSL（1181 token 对照：修好 12 条 AA、倒退 7 条，ΔE 最大 30.8）。
3. **颜色换算统一到 `src/08-color.js`**：此前 4 套 hex 解析、2 套亮度、3 份 WCAG 对比度公式并存，
   且口径不一（`#fff` 简写只被一部分接受；非法输入有的返回 0、有的返回 null）。
   `verify-contrast.mjs` / `test-palette-anchors.mjs` 里自己重算的那份也一并删掉。
4. **8 语言终于都可达**：`zrLangFromHost` / `zrRegisterLocale` 原是零调用（0.6.10 骨架遗留），
   核实后发现对应能力被 quicknav 内联重写了一份且只覆盖 zh/en——ja/es/fr/de/ru/pt 的用户只能拿到英文界面。
   现在接回这两个助手：宿主语言认全部 8 门，轨道标签也注册全部 8 门。
5. **生产期 console.info 收进调试闸门**（每次 apply / 每次加载各一行）。
6. **主题应用失败不再静默吞掉**：预览路径改为 `console.warn`。
7. **拆分两个超大分片**：`20-tokens-and-panel.js`（3696 行）与 `10-themes.js`（1951 行）拆成 13 片，
   验收标准是「拼回 `client.js` 逐字节相同」——拆分前后 sha256 一致（`dc845c47…`），行为零变化。
8. **`serviceOf` 上提一份**（00-core 与 quicknav 各有一份 → factory 层一份）。

另：doctor 的 **K3 是误报**（行号启发式匹配），判读记录写进 `docs/audit-2026-11-28.md`，免得每轮复查。

## 0.6.46 · 入场动效（已撤除，2026-11-28）

这条功能**做过、没做成、已整体删除**，留档避免再走一遍。

起因是「能不能加个启动动画」。三轮实现全部被真机证据否掉：

1. CSS 标记 + 隐藏窗口：主进程 `createWindow(..., show=false)`，等 `enterWorkspace` 才 `window.show()`，
   动画在隐藏窗口里就播完了。
2. 改成「可见再挂标记」：探针显示 `enter-apply` 时 `col:false`——apply 早于 React render，内容列还不存在。
3. Web Animations API 直接驱动元素：探针实测确实在播（`opacity 0.54→0.97`、`translateY 11→0`、`isConnected=1`），
   但用户看不到；换成自管遮罩（固定层 `opacity 1→0`）后，在真实 web 实例里同一调用内测到
   `1.000 → 0.989 → 0.829 → 0.546 → 0.382`，用户仍然报告「没有任何变化」。

结论：「能播」与「被看见」之间隔着我们控制不了的绘制/显示时序，继续调参数只是猜。按要求整体撤除——
默认偏好、读侧、实现模块、面板开关、8 份词条、契约片段、测试脚本、双语 README 全部删净，
零残留（`grep -i "enterAnim|zrEnter|veil|入场动效"` 0 行）。

同批保留一处**真实修复**：`src/05-i18n.js` 与 `i18n/*.json` 之间 6 个 `panel.chat.*` 键的漂移已回填，
`verify:keys` 从 311/317 回到 317/317。

## 0.6.46 发布汇总（2026-11-28：对话出主题链路落地 + 面板交互补齐 + 十七节收口）

这批由「在对话里真跑两轮主题生成」触发，随后把暴露出来的缺口一次收口。十七节：

| 节 | 内容 |
|---|---|
| §1 取证工具归档 | 三个取色复算脚本（逐行移植 / 按区域提取 / 对比度矩阵）+ 参考图入仓；报告 §5 改成已兑现状态 |
| §2 表格首列内边距 | 边框档首列补回内边距——宿主刻意把首末列 padding 归零，我们的 `:where` 输了特异性 |
| §3 R-10 底纹强度档位 | 浅色底色的亮度余量只有 20 级 → 增设 textureWeight 三档（0/1/2） |
| §4 生成链路可诊断化 | 解析失败带原始输出 + 一次自动重试；三种失败不再压成同一个串 |
| §5 对话主题批 C | 形状与字体从「说服模型」改成参数（R-08）；卡片生命周期——活卡取代旧卡（R-09） |
| §6 对话主题批 B | 取色分 fast / faithful 两档（R-05）；卡片深色可审 + 配色来源可切（R-06）；生成结果过对比度体检（R-07） |
| §7 对话主题批 A | 底纹两张强制成对（R-04）；取色补满 8 锚点，深底 brand 过 3:1 闸（R-02） |
| §8 借鉴批 A | 形状版本 specV、全局键收口、共存探测（零行为变化） |
| §9 借鉴批 B3 | 125% / 150% 缩放下字号拍到 1/dpr 栅格，消除底栏/正文抖动 |
| §10 借鉴批 B1 | overrideTokens 故障隔离状态机：失败可重试可恢复，不再永久退回兜底 |
| §11 借鉴批 B4 | 字号覆盖完整性判据：≥ 70% 才算真读到，否则降级上报 |
| §12 借鉴批 B2 | 宿主指纹进契约（收窄版） |
| §13 借鉴批 C1 | 编辑器抽屉可拖宽 / 键盘可调 / 双击复位，宽度被记住 |
| §14 借鉴批 C4 | 降级告警接到覆盖率判据（「半生效」不再静默） |
| §15 借鉴批 C2 | 生成等待态的最小可见时长 |
| §16 审查修订批 | 独立审查 9 条发现：7 修订 / 1 撤销 / 1 不采纳 |
| §17 对话路径复核批 | 缓存淘汰不得吃掉仍被引用的底纹 |

### §5~§7 对话主题三批：一条共同根因

九条修订来自同一类失败：**插件把自己能算的东西外包给了模型或浏览器**。
底纹怎么合成（`lighten` 只留亮于底色的像素）、底色该等于 `bg-base` 多少、取色该保住哪几个色、
形状与字体该是什么——插件自己都有答案，却让模型「记得画亮一点」「记得对齐」。
结果是全是静默失效：门禁全绿、界面不报错，用户只觉得「这个主题怪怪的」。

修法统一成一句话：**能算的不要靠说。**
底纹归一化下沉到插件、取色补齐 8 组锚点并加对比度闸、形状与字体提成显式参数。

### §4 生成链路：三种失败被压成同一个串

`theme-parse-failed:bad-json` 一个字符串盖住了三种完全不同的情况：模型返回散文、JSON 被 `maxTokens` 截断、`body` 根本为空。
不落原始输出时只能靠「换短提示词二分」定位。现在错误带上 `bytes` / `finish` 区分 `:empty` 与 `:bad-json`，并自动重试一次。

### §12 / §14 / §15：三节里的「先纠正一处判断」

这三节原文都先记了一处自我纠正：报告里的结论与代码实际不符（把「用法处数」当成「未登记数」、grep 被 `limit` 截断、
把已有模式当成缺失）。留着是为了让下一轮知道——**先 grep 再下结论**。

收口：`npm test` 全绿（59 条 OK / 0 失败；含 `verify:all` 29 道门 + 24 个夹具脚本）；发版链四段（tag → origin/main → npm registry → GitHub Release）由 `verify:chain` 核对。

## 0.6.46 · 取证工具归档（2026-11-28：三个取色复算脚本 + 参考图入仓）

对话主题那条链路的问题里，有几条当时只能靠「把插件的取色算法逐行移植到本地跑一遍」才定位。
那三个脚本是取证过程的一部分，索性入仓备档：

- `scripts/regress-palette-port.py` —— 插件取色算法的逐行 Python 移植（extractPalette → medianCut → paletteToAnchors），改算法前后的对照基线；
- `scripts/regress-palette-from-photo.py` —— 按区域提取（天空 / 云 / 树冠 / 阴影）的对照实现 + 锚点构造 + 对比度校验；
- `scripts/regress-verify-contrast.py` —— 对比度矩阵体检。

它们是**取证工具，不是门禁**，故不接入 `npm test`——门禁由 Node 夹具承担（`test-palette-tier.mjs` 管分档、`test-palette-anchors.mjs` 管锚点与深底 brand 闸）。
参考图收进 `contracts/palette-sample-ref.webp`，路径由 `scripts/_palette_sample_path.py` 解析（环境变量 → 仓内 → 旧工作区），
不写死任何人的绝对路径，clone 下来即可跑。

## 0.6.46 · 表格首列内边距（2026-11-27：真机反馈——首列内容贴着竖线）

**现象**：对话里 markdown 表格选了「边框」档之后，首列内容（比如行内 code 胶囊）紧贴左边框，一点内边距都没有。

**根因**：宿主 CSS **刻意**把首列左、末列右的 padding 归零——

```
._tableScroll_xxx th:first-child, ._tableScroll_xxx td:first-child { padding-left: 0 }   /* 特异性 (0,2,1) */
._tableScroll_xxx td:last-child { padding-right: 0 }
```

目的是让表格文字与正文左缘对齐。我们原来写的是 `[class*="_markdown_"] :where(th,td){padding:6px 10px}`，
`:where()` 贡献 0 特异性，整条只有 (0,1,2) —— 边框画上了、内边距却被宿主的 `:first-child` 清零。
听起来像「边框少了 padding」，实际是**两条规则打架，我们输了**。

**做法**：把表格精细化规则抽成纯函数 `zrTableFineCss`，在画边框的两档（line / zebra）里补两条——

- `:where(th,td):first-child{padding-left:10px}`（特异性 (0,2,2)，压过宿主的 (0,2,1)）
- `:where(th,td):last-child{padding-right:10px}`

plain 档不产出任何规则，继续沿用宿主原本的左缘对齐（不画边框时对齐才是对的）。

**验证**：`scripts/test-md-table.mjs` 6 例（plain 不产出 / 首末列补丁 / 边框仍在 / zebra 叠加 / 每条规则都带前缀 / 空前缀不抛错）；
`verify:markdown-css` 增一条硬检查「画边框时必须补回首列内边距」——不然这个毛病会静默回归。`verify:all` 与 `npm test` 均 exit 0。

**变更面**：只在 `mdTable=line/zebra` 时生效；plain 档与默认观感零变化。这条是 `client.js` 里的运行时 CSS，按一下刷新即生效，不必重启。

## 0.6.46 · R-10 底纹强度档位（2026-11-27：给浅色底色留出亮度余量）

**为什么改**：底纹合成只保留「比底色亮」的像素，而浅色主题的底色明度普遍在 93–96%，
余量只有 20 级上下；归一化为了不撞 255 只能压缩（实测 k=0.687），于是「换一张更浓的底纹」也不见得更明显。
实测同一张底纹只换浅色底色：明度 233 → 可见差 14.3；压到 87.8% 时压缩解除 → 22.5（**+57%**）；
再压到 82.4% 到上限 25.8（+80%），更深处不再变化（底纹自身的线差上限）。

**做法**

- `theme-tool.js`：参数增 `textureWeight`（0/1/2，缺省 0）；校验与夹紧在 `zrApplyParams` 里，
  **只在 `texture=want` 时透传**——不要底纹还压深底色只是白毁观感。进 OUTPUT_SCHEMA / toOutput / toMeta。
- `src/25-chat-card.js`：新增 `zrPressLightBase(anchors, weight)`，档位表 `TIER_L = [1, 0.878, 0.824]`，
  保 H/S 只减 L；**只压不减**（底色已够深就原样返回），因此重复应用幂等、不会越压越黑。
- 压深发生在客户端写盘前，所以「按图取色」那套（底色由取色算出）同样受用。

**验证**：`scripts/test-light-base.mjs` 8 例（0 档不动 / 两档明度 / 夹紧 / 保 H·S / 幂等 / 坏输入 / 不改原对象）
+ `test-gen-params` 增 1 例（只在 want 时生效、夹到 0–2）。`verify:all` 与 `npm test` 均 exit 0。

**边界**：只覆盖「对话生成 → 应用」这条路；面板编辑器本来就有自己的底色滑杆，不接这个参数。

## 0.6.46 · 生成链路可诊断化（2026-11-27：解析失败带原始输出 + 一次自动重试）

**为什么改**：真机使用中连续三次 `theme-parse-failed:bad-json`，而插件把三种完全不同的失败
（模型返回散文 / JSON 被 `maxTokens` 截断 / `body` 根本为空）压成同一个字符串，且不落原始输出。
当时只能靠「换短提示词二分」才定位到原因，排障成本远高于问题本身。

**做法**

- `theme-gen.js`：新增 `zrGenParseFailure(code, body, fin)`——错误对象带 `reason` / `empty` / `bytes` /
  `raw`（截断到 2048 字符）/ `finish`；空响应的 message 从 `:bad-json` 变成 `:empty`，一眼能分。
- 新增 `zrGenShouldRetry(body, fin)`：能解析出主题就不重试；`finish` 明确报错也不重试（额度/鉴权/abort，重试只是多烧额度）；
  其余情况（空响应、散文、坏 JSON）自动**重试一次**。
- `theme-tool.js`：生成失败时 `say({phase:'gen-parse-failed', reason, bytes, empty, finish, raw})`，
  落进插件自己的 `tool-status.json`；成功但用过重试则记 `gen-retried`。

**验证**：`scripts/test-gen-retry.mjs` 8 例（三种失败可区分 / 能解析不重试 / finish 报错不重试 / raw 截断但 bytes 记全长 /
finish 透传 / 宿主给的坏 finish 不抛错）。

**诚实边界**

- `raw` 里可能含模型自己起的主题名，落盘位置是插件数据目录的诊断文件（`tool-status.json`），不进对话、不发网络。
- 这两条都是**宿主侧**改动，要重启 DSH 才生效；`client.js` 才是热替换的。

## 0.6.46 · 对话主题批 C（2026-11-27：参数化与生命周期）

### R-08 形状与字体从「说服模型」改成参数

**为什么改**：`radiusScale` / `font` 原来只能靠提示词表达（「扁平／直角」「复古终端」），
模型听不听话全看运气；而**字体还有更硬的风险**——模型可以随口给一个 `Archivo Black`，
随包分发的只有 14 个西文族，没打包的族会被浏览器静默回落成系统默认：风格落空，且没有任何提示。

**做法**

- `theme-tool.js`：参数增 `radiusScale`（0–3）、`preset`（12 个内置 id）、`font`（14 族白名单，或 `__mono__`）；
  白名单常量 `ZR_FONT_FAMILIES` / `ZR_PRESET_IDS` 导出，校验与覆盖由纯函数 `zrApplyParams(spec, args)` 做。
- 不合法的 `font` **兜底替换为 Inter**（同属随包族）并记 note，而不是让浏览器静默回落；
  不存在的 `preset` 直接忽略并记 note（参数是选择题，不是命令，不抛错）。
- 宿主只传 `preset` id，圆角与字体的配方留在客户端 `STYLE_PRESETS`（真源只有一处）；
  客户端 `zrPresetDefaults` 只补「模型没给」的部分。

**验证**：`scripts/test-gen-params.mjs` 10 例，其中两条是**防漂移**——
字体白名单必须与 `assets/fonts/README.md` 的西文 14 族逐字对齐；预设 id 必须与客户端 `STYLE_PRESETS` 完全一致。

### R-09 卡片生命周期与底纹缺失提示

**为什么改**：同一会话连续生成几套主题时，历史卡都还在，谁都能点「应用」——用户很可能照着上一张配色点下去；
另一个静默退化：用户要了底纹但两张都没取回来时，卡片什么都不说，直接变成纯配色主题。

**做法**：卡片挂载即 `zrClaimCard()` 登记为活卡并订阅后续登记，被取代的卡整体降透明、写明「已被后面的新主题取代」、
「应用」按钮置灰；`zrTexMissing(wanted, dark, light)` 判定「要了但一张都没取到」，命中就在卡上出警示条。
i18n 补 `panel.chat.superseded` / `panel.chat.texMissing` × 8 语言。

**验证**：`scripts/test-card-lifecycle.mjs` 6 例（递增取代 / 旧卡收到通知 / 自己不被通知 / 退订后不收 /
一个订阅者抛错不带崩整列 / 底纹缺失判定四种组合）。


## 0.6.46 · 对话主题批 B（2026-11-27：取色分档 / 卡片可审 / 生成体检）

### R-05 取色分两档，对话走保真档

**为什么改**：快档（中位切分）切点优先落在「颜色跳变最大处」，且 5 bit 量化会把连续色带并成 1 格；
单格箱子永远不会再被切（`box.length < 2` 直接跳过）——实测真实森林照 83% 像素吐成同一个灰绿，
天空蓝与云白整段丢失。面板是「给素材、人来挑」，3 秒出结果更重要；对话是「给结论、人来审」，
用户只能接受或退回，所以必须扛得住大面积单色。

**做法**：`extractPalette(imageData, count, { tier })` 一实现两档。缺省 `fast` 与改动前逐字一致（轻量档零变化）；
`faithful` 三处不同——6 bit 量化不让色带并格、按「跨度 × √像素量」挑箱并在**加权中位**处切、两轮 Lloyd 重心修正；
再加亮部保底（占比 ≥2% 的最亮一格若离所有中心都 >40 就替掉最不重要的一色，云白这类高光不丢）。

**验证**：`scripts/test-palette-tier.mjs` 10 例，合成「70% 单色 + 天空 + 云 + 阴影」图：
快档最大占比 **0.70** → 保真档 **0.53**，且保真档仍含天空蓝与云白。

### R-06 卡片深色可编辑 + 配色来源可切换

**为什么改**：取色会把模型配色整表替换掉且不告知；深色排是只读 hex，而面板一直支持「明暗分开编辑」——
同一个功能两个入口行为不一致，用户既审不了深色，也不知道眼前这套是被换过的。

**做法**：`zrSetAnchor(spec, scheme, anchor, hex)` 与 `zrSwapSource(spec)` 抽成纯函数；
取色成功后两套都留着（`light/dark` 与 `altLight/altDark`），卡片标来源并可一键换回；
查看态的对调只换显示不写盘（每点一次不该吃掉一个自定义主题名额）。i18n 补 4 键 × 8 语言。

**验证**：`scripts/test-card-source.mjs` 8 例（改深色不污染浅色 / 原对象不动 / 对调可逆 / 空 `altLight` 视为没有第二套）。

### R-07 生成路径加对比度体检

**为什么改**：对比度门原来只存在于面板编辑器与 `verify-contrast.mjs`，「模型直接返回一套不可读配色」这条路没有任何门；
界面不会报错，用户只会觉得「这主题怪」——与 F-01/F-06 同一类静默失效。

**做法**：`theme-gen.js` 新增 `zrAnchorGate`：正文 vs 底色 ≥4.5、品牌 vs 底色 ≥3.0，不达标就往离底色更远的黑白二分推到位；
`parseThemeSpec` 解析完立刻体检，结论挂 `spec.gate`；`theme-tool.js` 的 `OUTPUT_SCHEMA` 增 `contrastGate`，
`render` 文本如实说明「改了几处」。门槛数学上总能达成（任意底色亮度 L，黑给 (L+0.05)/0.05、白给 1.05/(L+0.05)，必有一侧 ≥4.5）。

**验证**：`scripts/test-gen-gate.mjs` 9 例；`verify-schema-output` 扩到「带体检报告的输出」也走一遍 walk
（新加的键最容易在 `additionalProperties:false` 上漏，等宿主拒收才发现就晚了）。

**诚实边界**：`ensureVisible`/`ensureOnWhite` 那套规则在客户端与宿主侧各有一份（宿主拿不到客户端代码），
规则变动时两处都要改——这是本批新增的一笔债，已在此记明。

## 0.6.46 · 对话主题批 A（2026-11-27：底纹两张强制成对 / 取色补满 8 锚点）

两条都来自 `docs/report-chat-theme-2026-11-27.md`（R-04 / R-02）。共同症状是「能出结果，但静默偏色」：
门禁全绿、没有任何报错，用户只觉得「这个主题怪怪的」。

### R-04 底纹必须成对，缺一张就报错

**为什么改**：工具入参是 `texturePath`（深色）与 `texturePathLight`（浅色）两张，描述里写着「可选」，
执行期只判 `texturePath || texturePathLight`——于是「只给深色那张」是一次合法调用。
客户端浅色路径缺图时会走 `bgInvert` 分支，把深色底图反相当浅色底图用，实测浅色模式整体偏色，
而用户看到的是「颜色不对」，既没报错也没降级提示。与 R-13 是同一个教训：
**靠工具描述约束模型等于没约束，规则必须落到执行期**。

**做法**

- `theme-tool.js`：新增导出纯函数 `zrTexturePairCheck(args)`，返回 `{ ok, decision, missing }`；
  `texture='want'` 时两张缺一不可，`execute` 按 `missing` 给出三条**不同**的错误文案
  （两张都缺 / 缺深色 / 缺浅色），每条都说清「另一张为什么不能顶替」。
- 两个参数描述同步改成「必需，且必须与另一张同时给；只给一张会被拒绝」。

**验证**：`scripts/test-texture-pair.mjs` 8 例（两张都缺、只给深色、只给浅色、两张都给、
`texture='no'` 幂等、空白串按缺失处理、非 want 决策不校验、错误文案指向正确的键）。

### R-02 取色补满 8 锚点 + 深底品牌色对底色可见

**为什么改**：面板与编辑器都按 8 组锚点工作，而照片取色只返回 7 组——`state-success-primary`
一直回落基础主题，可能和品牌色撞车（同一张照片给出两套毫不相干的绿）。另一个更隐蔽：
`ensureOnWhite` 只校验「按钮上的白字」，不管品牌色本身在深底上看不看得见；
实测深色取色方案 `brand #173200` on `bg #1c221c` = **1.15:1**，品牌色在深色模式下等于消失。

**做法**

- `paletteToAnchors`：补 `--dsw-alias-state-success-primary`（优先取照片里最偏绿的次色，
  照片里没有绿就按底色派生中性绿，并对底色做 ≥3:1 校验）。
- 深色方案（`!lightPhoto`）把 `brand` 推到对底色 ≥3:1（`ensureVisible(brand, 3.0)`）；
  品牌色因此变成亮色，白字压上去读不清，于是同时下发 `--dsw-alias-label-primary-foreground`
  （取底色同族的深色）。这个键不在 `ANCHOR_GROUPS` 里，因此不进 `TEXT_TOKEN_SET`，
  不会被 `applyOverrides` 的 3.0 地板回退；作为非锚点覆盖键写入，`enforceTextFloor` 的跳过集也放行。

**验证**：`scripts/test-palette-anchors.mjs`——8 组齐全；深底 brand **6.47:1**；浅底 brand 2.12:1
（浅色系刻意保留「照片原鲜度」，只要求 ≥2.0；深色系才是品牌色可辨识的主战场）。

**变更面**：照片取色得到的自定义主题，深色模式下品牌色可能被提亮，并出现深色前景按钮文字（有意行为）。

## 0.6.46 · 借鉴批 A（2026-11-27：形状版本 / 全局键收口 / 共存探测）

三件都是**零行为变化**的内部工程项，来源见 `docs/report-ptc-borrowing-2026-11-27.md` 的 A 批。

### A1 持久化形状版本 + 删掉一条猜旧形状的分支

**为什么改**：底图规格里 `kind` 的推断规则改过三次，每改一次就在读取侧多一条「猜旧形状」的分支
（0.6.x 那条 `旧数据没有 kind` 就是其一），而这类分支删不掉——你无法证明用户库里没有更旧的形状。
现在给 localStorage 里那份 pref 加形状版本 `specV`：合法性仍归 `sanitizeCustomSpec`，
确定字段的补齐改由新增的 `normalizeSpec` 一次性做（幂等、每次读取都跑），读取侧只认当前形状。

**做法**

- `src/10-themes.js`：新增 `SPEC_V = 1` 与 `normalizeSpec()`；`readPref()` 在 sanitize 之后统一归一，
  返回值带 `specV`，因此 `writePref()` 的 `Object.assign(readPref(), patch)` 会自动把版本写回，
  不需要单独的迁移步骤。
- `src/20-tokens-and-panel.js`：`specBg.kind` 的兜底推断删除，改为二值收敛（texture / photo）。

**行为**：无变化。归一的规则与原推断逐字等价（source=theme ⇒ texture，其余 ⇒ photo），
`verify:themes / verify:contrast / verify:texture / verify:text / verify:keys / verify:locale` 等逐道复核全绿。

**没做**：没有丢弃任何旧存档。报告里原本写「版本不符即丢弃」，实施时改掉了——上游那条规则
（PTC 投影缓存丢弃重建）成立的前提是有事件日志可重建，而这份 pref 是用户手写数据、没有日志，
丢弃等于删用户的主题。所以是「归一」不是「丢弃」，版本号改为给下一次形状变更标确定起点。

### A2 全局键收口 + extra 样式表的缓存键加宿主戳

**为什么改**：插件状态原来有 4 个键挂在 `window` 上（`__zrIconProbed` / `__zrSemiHooked` /
`__zrExtraSheet` / `__zrExtraText`）。两个具体后果：同页任何脚本都能读能改；更要命的是热更新——
新旧闭包共用同一个键，旧闭包写一次「已成文」，新闭包就认为内容没变而跳过 `replaceSync`，
样式停在上一份且**没有任何提示**（上游 PTC 2.5.1 踩的是同一类坑，它的结论是「新增的接口改放新文件」）。

**做法**：

- `src/00-core.js`：两个探针守卫改模块作用域变量。
- `src/20-tokens-and-panel.js`：extra 样式表改模块作用域；跨闭包接力靠 sheet 对象上的
  `__zrMark` 标记（同一文档里新闭包认出旧表并接管，不会重复注入第二张）。
- 缓存键从「文本相等」改成**两键**：`extra + '|' + HOST_ASAR_STAMP`。只比文本会漏掉
  「文本没变但宿主换了」的情形（宿主升级、切明暗都可能让同一段 extra 落到不同语境）。
- `src/15-host-text.js` + `scripts/gen-host-text.mjs`：新增 `HOST_ASAR_STAMP` 常量（原来是注释里的一行），
  注释与常量由生成器一起产出，不手改。
- 新增门 `scripts/verify-globals.mjs`（`npm run verify:globals`，已接进 `verify:all`）：
  去注释后扫 `client.js` 与 `src/*.js`，出现 `window.__zr` 即红。

### A3 外观插件共存：不点名探测，冲突先上报

**为什么改**：现在的共存是**按名打补丁**——为 `dsh-theme-palette` 专门写规则、专门避开它的变量名，
再叠一层高优先级硬压。上游 PTC 的做法相反：探测到外观插件在场就**默认关掉自己的特效**，
不点名、自己退让。主题不能退让（那正是它的职责），但可以先把事实说出来，而不是沉默地互相压。

**做法**：`src/20-tokens-and-panel.js` 新增纯函数 `zrConflictOf(key, wrote, read)` 与隔两帧的回读探针：
apply 之后读回 `--dsw-alias-label-primary` 的实际值，与自己写入值比对，不一致即判定被覆盖，
并通过既有的 report 端点写一条 `theme-conflict` 记录（不改任何渲染行为）。
两帧取样是为了不把「对方还没注入」误报成冲突；读不到值一律判 `unknown`，不下结论。

**测试**：`scripts/test-conflict.mjs` 从 `client.js` 抠出真实实现跑 5 例（同值 / 被覆盖 /
大小写与空白归一 / 读不到 / 写入为空），已接进 `npm test`。

**门禁**：29 项里 28 项可跑且全绿（新增 `verify:globals`）；`verify:syntax` 在本会话沙箱内
因 `spawnSync` 被拒跑不了（实测 EPERM），用等价的逐文件 `node --check` 顶替——换到无沙箱环境
复跑 `npm run verify:all` 才算全额绿。

**一条副产品**：`verify:important` 的棘轮把我写进注释里的那个 CSS 关键字也数进去了（83 → 84 直接判红）。
说明这道门量的是**整个 bundle 的文本**而不是 CSS 字符串；已在注释里注明，后来者别再踩。

## 0.6.46 · 借鉴批 B3（2026-11-27：像素对齐，字号与内容字号拍到 1/dpr 栅格）

**为什么改**：125% / 150% 系统缩放下 `devicePixelRatio` 是 1.25 / 1.5。字号算出来的小数 px
（14 × 1.15 = 16.1）落在 20.125 设备像素上，行盒上下边各带 0.125 的分数；流式输出时正文行数
与输入框自增高会各自取整到不同侧，看起来就是底栏/正文轻微抖动。上游 PTC 2.5.0（#45）的原话是
「125% 等缩放下，输入区高度按设备像素对齐，正文行距改为整像素」——它踩过，我们抄结论。

**做法**

- `src/00-core.js`：新增 `zrDpr()` 与 `zrQ(v, dpr)`（纯函数，`Math.round(v*dpr)/dpr`）。
- 三处注入点全部过栅格：① `--dsw-font-*` 的 px 按比例缩放；② 宿主字面量字号覆盖表；
  ③ `--dsh-content-font-size` / `-secondary` / 两个 `-delta`——原来交给 CSS 去乘，现在直接算成 px。
  delta 的语义是「与基准字号的像素差」，所以也按 px 落，不再写回乘数。
- 新增门 `scripts/verify-dpi.mjs`（`npm run verify:dpi`，已接进 `verify:all`）：
  40 组 dpr × 字号组合必须落在 1/dpr 栅格 + 3 条硬期望值（防恒等函数蒙过）+ 两条反回归扫描
  （旧的小数缩放源、小于 1px 的圆角/描边）。

**行为**：精度损失换稳定——100% 缩放下字号会从 16.1 这类值收敛到整数 px。已在上面写明，
不打算再改回去：整像素比 0.1px 的字号差异重要。

**门禁**：31 项检查（29 道门 + 语法 + 2 个测试）全绿。

## 0.6.46 · 借鉴批 B1（2026-11-27：overrideTokens 故障隔离状态机）

**为什么改**：原来 `overrideTokens` 失败一次就 `console.warn` 然后**永久**退回高优先级 CSS 兜底层，
没有重试、没有恢复、也没有任何状态上报。而它失败的原因绝大多数是**临时**的：宿主主题服务晚到、
宿主正在注入样式表、HMR 中途样式表不可读。用户看到的因此是「主题只生效一半」，且不知道为什么。

**做法**（照上游 PTC 的隔离规则落地）：

- `src/00-core.js`：新增纯函数 `isolationReducer(state, event)` 与 `ZR_ISOLATION_LIMIT = 3`。
  规则：临时错误连续 3 次才离线；成功一次清零并退出离线；明确不可用立即离线；
  参数错误（`bare string` / `invalid` / 参数 一类）**不计数**——那是我们自己的 bug，不该因此关掉主题。
- `src/20-tokens-and-panel.js`：apply 时先 tick；离线态下仍重试但降频到每 5 次一次；
  成功路径清零；失败路径按消息分类后喂给 reducer，离线时 `report({phase:'theme-isolation'})` 落一条记录。
- 新增 `scripts/test-isolation.mjs`（8 例，已接进 `npm test`）：从 `client.js` 抠真实实现与阈值，
  测试里不复制常量。

**测试当场抓到一个真 bug**：reducer 里 `const s = state ? { fails: s.fails … } : …` 在自己的初始化式里
引用了 `s`（TDZ），`client.js` 里这行会让每次 apply 都抛错——这类「一进主题就整片失效」的错误，
静态门和渲染冒烟都未必抓得到，是无头测试先红的。

## 0.6.46 · 借鉴批 B4（2026-11-27：字号覆盖的完整性判据 + 降级上报）

**为什么改**：判据是「扫出来 ≥ 20 条就算完整」。宿主 CSS 里有 1700+ 条 px 字号，所以「读到 30 条」
其实丢了 98%，旧判据却把它记成 `mode=cssom`——用户看到的是「字号滑块没效果」，日志里是一次成功。
上游 PTC 的规矩是「只有快照完整才刷新缓存」；这里用**覆盖率**近似：≥ 70% 才算真读到。

**做法**：`src/00-core.js` 新增 `ZR_TEXT_COVER_MIN` 与纯函数 `zrTextCoverage(have, total)`；
`src/20-tokens-and-panel.js` 两处判据（document 与 shadow root）都改用它，并把
`mode / coverage / rules / total` 写进 `report({phase:'host-text'})` 自检口；回退到静态表时
覆盖率记 100%（那时确实全量覆盖）。新增 `scripts/test-textmode.mjs`（5 例，含「恰好踩阈值」
与「只读到 30 条」两例，已接进 `npm test`）。

**没做**：面板上那一行状态（「字号覆盖：cssom 98% / 表回退」）留到 C 批一起做——
同一轮里改两次 UI 会让 CSS 快照与文案快照反复重采。

## 0.6.46 · 借鉴批 B2（2026-11-27：宿主指纹进契约，收窄版）

**先纠正一处判断**：报告原来写「34 处宿主类名片段散在 client.js、未进契约」，这条是错的——
`verify-host-contract` 早就在做对账：它从 `client.js` 抽出全部 `[class*="…"]` 与 `[data-…]`，
与 `contracts/host-contract.json` 双向比（ADDED / REMOVED / MISSING），实测**23 个类名片段 + 11 个属性 +
1 个 id 片段**全部已登记。我把「用法处数」当成了「未登记数」，报错了。

**所以 B2 收窄成它唯一还缺的那件事**：清单能对上，不代表清单仍适用于**当前这台宿主**。
宿主升级时类名子串可能还在、语义已经变了，旧契约会安静地继续「PASS」。

**做法**：`contracts/host-contract.json` 增加 `host.verifiedAgainst = { asarBytes, date }`；
`scripts/verify-host-contract.mjs` 比对本机 `app.asar` 体积——不一致就 `WARN` 提示重抽
（`gen:hosttext` + `verify:host --mark`），要当门用加 `--strict` 即 exit 1；
`--mark` 把当前体积与日期写回契约。默认不红是刻意的：宿主一升级就红会把 CI 变成噪音。

## 0.6.46 · 借鉴批 C1（2026-11-27：编辑器抽屉可拖宽 / 键盘可调 / 双击复位）

**为什么改**：抽屉写死 392px，而里面每行锚点是六列网格（标签 / 色块 / 默认色 / 十六进制 / 对比比值 / 复位）——
调色时想并排看两组色值，只能上下滚。上游 PTC 的面板把这件事做全了：拖动左边缘、双击恢复默认、
聚焦后用方向键（Shift 加大步长）/ Home / End、宽度被记住。

**做法**：

- `src/00-core.js`：`ZR_ED_W_MIN/MAX/DEFAULT = 320/640/392` 与纯函数 `zrClampEdW(v)`（越界与非法值一次收敛）。
- `src/10-themes.js`：偏好新增 `editorWidth`，读取侧就过 clamp。
- `src/20-tokens-and-panel.js`：`.zp-ed-panel` 宽度改 `var(--zp-ed-w,392px)`；左边缘 6px 热区（2px 竖线悬停显形）；
  拖动期间只改 CSS 变量、松手才落盘（否则每移动一像素序列化一次 JSON）；方向键 8px / Shift 32px / Home / End；
  双击回 392。首帧直接读偏好，不用等 effect，避免打开抽屉时 392 → 500 跳一帧。
- 新增 `scripts/test-drawer.mjs`（5 例：默认 / 下限 / 上限 / 取整 / 非法值）。

**没做**：抽屉里那一行「字号覆盖」状态仍缺（B4 留的），与 C4 的说明行一起做。

## 0.6.46 · 借鉴批 C4（2026-11-27：降级告警接到覆盖率判据）

**先纠正一处判断**：报告写「设置项没有说明行、要补两段式」，实际这个模式早就有——`PrefGroup` 有 `note`、
`Row` 里有 `zp-hint`，字号这一行还带一条 `scaleMiss` 告警。所以 C4 收窄成它真正缺的那一点。

**真正的缺口**：那条告警只在「一条 font-size 规则都没读到」时触发（`rules === 0`）。
而 B4 之后我们知道还有第二种降级——**表回退**（读到一部分、不足 70%）。这种「半生效」最难自己发现：
字号滑块明明有反应，界面文字（字面量 px 那些）只跟上了一小半，用户会以为是主题没做好。

**做法**：`src/20-tokens-and-panel.js` 把条件改成 `rules === 0 || mode !== 'cssom'`（B4 写在 STATS 里的 mode）。
没有新增文案——现有告警的措辞对两种降级都成立，硬加一条只会再动 8 种语言词典。

## 0.6.46 · 借鉴批 C2（2026-11-27：生成等待态的最小可见时长）

**先纠正一处判断**：报告写「面板没有等待态」。实际 `aiBusy` 早就有，按钮会 `disabled` 并把文案切成
`panel.ed.generating`（「生成中…」）——我先前的 grep 被 `limit` 截断，只看到词典里的 8 条、没看到唯一的使用点，
于是得出了「死字符串、没有等待态」的错误结论。

**真正的缺口只剩最小可见时长**：一次生成本来 1–3 秒，但缓存命中、本地校验先失败、宿主立刻 401 这类情形
可能 80ms 就返回——按钮闪一下等于没有反馈，用户只会再点一次。

**做法**：`src/00-core.js` 新增 `ZR_DWELL_MS = 600` 与纯函数 `zrDwellDelay(elapsed, min)`；
`src/20-tokens-and-panel.js` 在生成开始时记起点，收尾时按差值补一个 `setTimeout` 再熄灯。
新增 `scripts/test-dwell.mjs`（4 例：秒回补齐 / 刚好到下限 / 超时不等 / 非法输入）。

**C5 不采纳**：聊天里的主题预览卡是**宿主**按 tool result 渲染的，插件手里没有那个节点。
要让「同卡只留最新」，只能去改宿主会话 DOM——那正是本仓一直守的「不劫持宿主结构」的反面案例。
上游 PTC 能做是因为卡片本来就是它自己渲染的；这一点不适用。

## 0.6.46 · 审查修订批（2026-11-27：9 条审查发现全部落地）

来自一次独立代码审查（正确性 / 安全 / 可维护性 / 性能四个维度）。全部 9 条都已处理：
7 条修订、1 条撤销（原本就不缺）、1 条不采纳（附理由）。

### §1 持久化层：写回不再吞掉超限的主题（P1-1）

**现象**：`writePref` 用 `Object.assign(readPref(), patch)` 落盘，而 `readPref()` 会把超过
上限（24 套）的自定义主题截断——于是**任意一次设置写入都会把多出来的那几套永久抹掉**。
实测：存档 30 套 → 改一次字号 → 存储只剩 24 套。另外 `droppedCustomIds` 是派生字段，
它被一起落盘后下次读取就过期了，面板上那条「已丢弃 N 套」的提示跨会话就消失，而数据已经没了。

**做法**：新增纯函数 `zrMergePref(raw, patch, maxCount, specV)`，合并到**原始存档**而不是读取侧的
归一化结果；派生字段（`droppedCustomIds` / `specFromNewer`）不落盘；存档里超出上限的那一段
按 id 保留（面板不显示它们，但也不能被顺手删掉）。新增 `scripts/test-persist.mjs`（13 例）。

### §2 持久化形状版本：specV 真的参与判断（P1-2）

`specV` 原来只写不读——一个没人看的版本号，比没有还危险（后来者会以为「有版本号兜着」）。
现在读取侧读存档里的真实值，`specFromNewer`（比当前插件更新 = 用户降级了插件）时**不做形状归一**，
也不把版本号改小；写入取 `max(存档值, 当前值)`。

### §3 会话随机数：ESM 里的 require 是死代码（P1-3）

`index.js` 是 ESM，`makeNonce()` 里的 `require('node:crypto')` **必然抛 ReferenceError**，
于是每次都掉进兜底——而兜底是 `Date.now() + Math.random()`，前 13 位就是毫秒时间戳。
这个 nonce 守着 AI 生成端点（消耗宿主模型额度），任何同源脚本都能在毫秒级窗口内猜到它。

**做法**：文件顶部 `import crypto from 'node:crypto'`；兜底改用 WebCrypto；
再兜不住就**不发 nonce**（空串会让服务端拒绝所有生成请求——宁可不可用，不可被猜）。
另外发现客户端把 nonce 缓存住、服务端却每次装载都换新的，插件重载后客户端会一直拿旧的
重试（永远 403 好不了）——新增 `zrIsStaleNonce()`，403 时清缓存重领一次。`scripts/test-nonce.mjs`（6 例）。

### §4 用户可控字符串进 CSS：统一转义（P2-1）

底图、品牌图、界面字体名都是用户可控的字符串，被原样拼进注入的样式表——一个双引号就能
提前闭合 `url(")` 并注入任意 CSS。同文件的 `brandImage` 早做了前缀校验、`bgImage` 没做，
这种「一半有、一半没有」最危险。

**做法**：新增 `cssUrl()` / `cssStr()` 两个转义函数，**所有拼接点统一走它**（不再指望每个字段
各自记得校验）；`bgImage` 补上与 `brandImage` 同口径的 `data:image/` 前缀校验。
`scripts/test-css-escape.mjs` 断言的是**安全性质**（转义后不允许出现没被挡住的危险字符），
不比对字面量，所以实现换写法也不会误报。

### §5 resize 监听器装卸配对（P2-2）

`30-quicknav.js` 装的是匿名箭头、卸的是 `schedulePass`——不是同一个函数对象，
`removeEventListener` 静默无效，每次热更新都多留一个监听器。改为具名函数。

### §6 探针资源回收（P3-4，doctor K3 一直报的那条）

图标探针与半透明探针各自起 `setTimeout` + `MutationObserver`，且没有回收路径——
热更新时旧实例的观察者仍在 `document.body` 上跑，最长 120 秒。现在登记到一张表里，
卸载时统一断开。

### §7 缓存键与淘汰（P3-2）

对比度限幅缓存的 key 是「长度 + 末 96 字符」——两张末 96 字符相同、长度相同的图会共用一条缓存，
一旦撞了就是「A 图的限幅用到 B 图上」的静默视觉错误。换成 FNV-1a hash；
并给缓存加了上限（超过就丢最旧的），用户换十几次图不再在内存里留几十 MB。

### §8 诊断端点的 body 处理（P3-3）

原来是「先拼再截」：超过上限后每个 chunk 都要 `slice` 一次 200 KB（O(n) 拷贝)，
而且截断落在 JSON 中间，解析必失败、落盘的是半截 JSON。改成超限即停、只留头部 2 KB 并标记 truncated。

### §9 顺带修好的两处门禁自身缺陷

1. **`verify:host` 的注释剥离器认不出正则字面量**：`/^[「『""'（(\[]+/` 这种字符类里带引号的正则，
   会让引号被当成字符串开头，后面几百行注释再也剥不掉——表现为「代码里新增了一个没登记的宿主片段」的
   **假失败**。现已按 `verify:i18n` 的成熟做法对齐（跳过正则字面量）。
2. 契约里的 `_prose` 条目是那场假失败留下的残渣：代码早已改用 `_markdown_`（`_prose` 是宿主
   「工具详情 JSON 树」组件的 CSS-module 名，与助手正文无关），留着只会误导后来者。已删除。

## 0.6.46 · 对话路径复核批（2026-11-27：缓存淘汰不得吃掉仍被引用的底纹）

**现象**：对话里每生成一套带底纹的主题，就往 IndexedDB 写两张（明 + 暗）且**从不删除**；
而运行期只同步读内存缓存（IDB 没有按 key 读回的通路）。

**根因**：上一轮的「缓存加上限」修得过头了 —— 给 `imageCache` 也套了纯 LRU 上限 12，
淘汰的正是最早那几套主题**仍在引用**的图。实测 20 张里被淘汰 8 张，
表现是：主题还在、界面不报错、只是那张底纹没了。

**做法**：`zrCachePut` 增加保护集参数，淘汰时跳过仍被任何主题引用的键；
`preloadBgImages` 用 `zrReferencedBgKeys()`（扫 `pref.customThemes` 的 `bg.key` 与 `bg.keyLight`）作为保护集；
全部条目都被引用时停止淘汰——宁可多占内存，也不让用户的主题少一张图。
新增 `scripts/test-cache-evict.mjs`（8 例）。

## 0.6.45 发布汇总（2026-11-27：视觉基线口径修正 + 两道新门 + 底图强度单一真值）

这批按「先把已知问题修完」推进，五节：

| 节 | 内容 |
|---|---|
| §1 视觉基线口径 | 发现**已提交的基线是坏的**（内容 + 大片空白），重定为「视口内可见区」并重采 |
| §2 底图强度单一真值 | 自定义主题的 `bg.opacity` 不再静默盖掉面板滑块 |
| §3 `verify:drift` | 宿主改名 → 样式静默消失，这道门补上；顺带清掉契约 4 条 TODO 占位 |
| §4 `verify:readme` | 图文链接/中英结构/版本串/过期措辞；上线即抓到中英少一行 |
| §5 文档与清理 | `shot-docs` 脚本化、troubleshooting 中英、llms.txt、3 个未用词条 |
| §6 特写基线与调色口径 | `verify:visual` 从 3 张扩到 **9 张**（抽屉/JSON 弹层/主题卡 × 明暗）；新增 `oklch-step` 工具 + `docs/color-derivation.md` |

### §1 视觉基线：一直是假绿

`verify:visual` 长期报 0.000%，我以为是「稳」——实际是**基线图本身坏了**：面板比视口高（2757px），
元素截图被滚动容器拼成「内容 + 80% 空白」，比它自己当然零差异。
新口径：**三张都取视口内可见区**（明/暗 559×693、窄 323×666），并用新脚本 `scripts/shot-docs.mjs` 机械校验
（尺寸 / 三张互不相同 / 纯色行占比 > 35% 判红）。

### §2 底图不透明度：一个值，一个控件

`bgCssFor` 里 `specBg.opacity` 会覆盖 `pref.bgOpacity`，而面板滑块只显示/编辑后者——
带底图 spec 的自定义主题上，滑块拖了没反应、显示的还是没生效的数。
现在面板滑块显示**真正生效的值**，并在该主题有 spec 时写回 spec（同时同步全局值，切主题不跳）。

### §5 顺带清掉

- `verify:keys` 的 3 个未使用词条（`panel.ed.secAppearance` / `clonedFrom` / `presetsNote`）已删，8 语言同步；
- `docs/troubleshooting.md` + `.en.md`：按症状查（底纹、重启、图标槽、各门红了怎么办）；
- `llms.txt`：给 AI agent 的摘要（选主题/底图/持久化的关键事实）。

### §6.5 试过并否掉：派生算法整体换 OKLCH；改用「把地板铺满」

为修「用户提亮锚点时文字跌破 AA」，曾把 `shiftMember` 换到 OKLCH 空间实现（L 差继承、C 保底）。
用旧/新 client.js 跑全量前后对照（12 套 × 明暗 × 全部锚点分组）：1181 个 token 变化，
**修好 21 条 AA 却新造成 7 条**（beacon/light 5.02 → 3.82），ΔE 最大 30.8（border-selected 由红变黄）。
**用 12 换 7 不划算，回退。**

真正原因：这些文字 token 没进 `TEXT_FLOOR`。`text` 分组 36 个成员、地板只覆盖 12 个。
补进 10 个真正是文字的键（hovercard-label-primary / label-primary-bluish / label-shimmer /
label-deep-diving(-shimmer) / label-document-preview / state-idle-primary / json-tree-{property,punctuation,icon}），
边框/插画/按钮填充刻意不进。同一套对照重跑：**变化 114、修好 95、新违规 0**。

结论：缺的不是感知均匀的插值，是「文字必须达标」这条地板没铺满。细节见 `docs/color-derivation.md`。

### §6 特写基线与调色口径

- `verify:visual` 基线从 3 张扩到 **9 张**：设置页明/暗/窄 + 编辑器抽屉明暗（392×771）+ JSON 弹层明暗（359×270）+ 主题卡明暗（134×100）。
  `shot-docs.mjs` 的 `EXPECT` 一并登记尺寸，采完照旧机械校验（重复/空白/尺寸）。
- 新增 `scripts/oklch-step.mjs`（零依赖 sRGB ↔ OKLab）+ `docs/color-derivation.md`：
  复核 0.6.44 那 7 组抬色的 OKLCH ΔL 是 **0.0096–0.0417（极差 0.032，约 4.3 倍）**——
  不是手调得忽高忽低，而是每套起点余量不同、都恰好越过 4.5:1。以后为对比度调色，
  用 `--lift --dl --base` 算，并把 ΔL 记进 CHANGELOG；**为层级**新增派生色时反而应当尽量等 ΔL。

### 顺带核对：组件面（`docs/plan-component-surface.md`）

该批次 2.1 开关形状与过渡、2.3 弹层圆角、2.5 焦点描边**早已落地**（产物里 `role=switch` 4 处、
`data-input-modality` 2 处、`prefers-reduced-motion` 4 处）；2.2 标签页指示条与 2.4 按钮过渡是
**有理有据的降级不做**（前者只有哈希类名可锚定、后者整条覆盖会换掉宿主自带过渡）。本轮只核实，不重做。

收口：`npm test` 全绿；CSS 快照按 0.6.45 重采（68486 / 68491）；`verify:drift` 24/24 命中。

## 0.6.45（宿主导航漂移门 `verify:drift` + 契约里 4 条 TODO 占位清理）

借鉴 `dsh-bloom-theme` 的 `dsh-drift` 思路，补上自家门禁结构上一个**已知盲区**：
DSH 给类名改名时，插件那一片样式会**静默消失**——不报错、`npm test` 全绿、只是界面上少一块。
`verify:host` 只对账「代码用了什么 ↔ 契约登记了什么」，两边名字都在，它**看不出宿主里已经没有了**。

- 新增 `scripts/verify-host-drift.mjs`：把契约里的类名/id 片段对**本机 `app.asar`** 做子串匹配
  （必须子串：DSH 用 `class*=`；asar 里文件内容首尾相接，直接对二进制 indexOf 即可，不必解析容器）。
  基线外缺失 → 红；无本机宿主 → SKIP（CI 正常）；`--asar <path>` / `--from <dir>` 指定来源；
  `--update-baseline --reason "…"` 记账。已接进 `verify:all`（本次 24 个片段全部命中，0 缺失）。

### 顺带清掉契约里的 4 条 TODO 占位

第一次真跑就抓到 `dsh-pet` 与 `zp-` 被判「宿主片段缺失」——它们其实是**本插件自己的命名空间**，
只出现在 `:not([class*="zp-"])` 这类负选择器里，用来把自家弹层与 dsh-pet 的菜单排除在菜单改色之外。
它们是 `verify:host` 当年自动补的 TODO 占位（`usedFor: "TODO 补语义：用在哪"`）。处置：

- `zp-` / `dsh-pet` 移到 `own.classFragments`（附真实语义），`verify:host` 学会把 own 排除在宿主对账外；
- `_menu` / `-menu` 保留为宿主片段，但补上真实语义（宿主下拉菜单的两种类名形态，用来把菜单底色改成 `--dsw-specific-menu`）。

契约宿主部分因此从 25 条降到 **23 条类名片段 + 1 个 id 片段**；`verify:host` 现在报「23 + 11」。

## 0.6.44（2026-11-27 发布：底纹可见性修复——alpha 归一 + bgKind 漏标）

用户报的现象：深浅两色、底图选「主题底图」、样式「全幅」、可见度 100%，底纹「只有点痕迹，看不清」。

**取证**：24 张 webp 逐张量 alpha —— 线稿类 `maxA` 只有 **6–25/255**（覆盖 1–3%），
而合成规则是 `opacity = 可见度 × 0.7`。以 dash 暗色 `#1a1210` 为例，
即使把可见度拉到 100%（α=1.0），最亮线条也只能把底色抬高 **13 级**（实测 maxL 28.6 vs 底色 19.6）。
**所以滑块拉满也没用——这是图决定的，不是滑块。**

排除的假说：① 不是混合模式（内置底纹 `bgIsImage=false`，`bgCssFor` 不加任何 blend，
亮色看不到纯粹是 alpha 太低）② 不是面板层压住（`::before` 在 `_centerCol` 上，z-index 0，实测可见）。

**修法（本次只做 dash，其余 23 张按用户要求暂不动）**：
alpha 逐张归一（最终取 `maxA = 45`，先试了 90 太明显，用户否掉），无损 WebP 重存：

| 文件 | maxA | 倍数 | 字节 |
|---|---|---|---|
| `bg-dash.webp` | 25 → 45 | ×1.80 | 29152 → 29174 |
| `bg-soft-dash.webp` | 17 → 45 | ×2.65 | 24842 → 24856 |

**门禁抓到的真问题（本次修掉）**：纹理变可见后，dash 暗色 tertiary 底色 4.85:1 被压到 **3.91:1**，
破 AA。三级文字本来只比达标线高 0.35，没有余量容纳「看得见的纹理」。
抬 `--dsw-alias-label-tertiary` `#908072 → #9b8d80`（底色 5.73、纹理最亮处 4.62 / soft 4.84）。
代价：三级文字变浅，与二级 `#a39182` 的层级差距缩小——这是可见纹理的必要代价，
若要保住层级，需要连二级一起抬（待定）。

**判据修正**：`verify:texture` 的相对侵蚀预算 **10% → 40%**。
原预算之所以长期成立，是因为纹理根本没画上去（有效不透明度 2–10%）；
dash 归一后最不利侵蚀 19.3%，这不是缺陷而是「纹理可见」的必然代价。
真正要保的不变量是**绝对地板**：底色本已 ≥4.5 的行，叠纹理后仍须 ≥4.5。40% 只作兜底。

### 第二个真因：内置线稿被「照片限幅」压到 25%

追查「滑块 100% 时 `::before` 的 opacity 只有 0.25」时发现：`bgKind` 只在**自定义主题**分支被赋成
`texture`/`photo`，而全局「主题底图」这条路径（`pref.bgSource === 'theme'`）**从没设过 bgKind**。
于是 `zrPhotoCapFor(url, …, kind='')` 把内置线稿当照片，跑对比度上限求解，解出 ≈0.25。
表现就是：可见度拉到 100% 也只有 25% 不透明度，而且 **alpha 越高上限越紧**（实测 0.29 → 0.25），
看起来像「滑块失效」。修复：主题底图分支标 `bgKind = 'texture'`（恒 0.7），全局上传图片标 `'photo'`。
真机复核：同一状态下 opacity 由 **0.25 → 0.70**。

### 推广到全部 24 张（用户实机确认 45/255 的观感后）

规则：**线稿类（覆盖率 < 10%）alpha 归一到 `maxA = 45`；纸纹类与已达标者不动**。
实际改动 21 张（×1.80–×7.50），跳过 3 张：`bg-vintage-paper` / `bg-soft-vintage-paper`（覆盖 43%/48%，
本来就是纸纹）、`bg-soft-knot`（maxA 已 94，比目标更亮）。全部无损 WebP 重存。

### 连带修好的 7 套主题的三级文字

alpha 抬起来后，门禁按「底色 ≥4.5 的行，叠纹理后仍须 ≥4.5」逐条判红，抓到 7 套暗色三级文字被压破：

| 主题 | tertiary | 纹理最亮处 |
|---|---|---|
| dash | `#908072 → #9b8d80` | 3.91 → 4.78 |
| absolutely | `#85857f → #8a8a84` | 4.31 → 4.60 |
| crt | `#7c7c7c → #808080` | 4.33 → 4.58 |
| knot | `#7a7a83 → #7d7d86` | 4.39 → 4.57 |
| manuscript | `#918871 → #948c75` | 4.33 → 4.55 |
| miami | `#857ba3 → #887ea5` | 4.42 → 4.60 |
| rose | `#86839c → #8e8ca3` | 4.11 → 4.60 |

都是同色相同饱和、只动明度（+3–8 级），不是重新设计配色。

**收口**：CSS 快照按 0.6.44 重采两态（68486 / 68491），`npm test` 全绿；
纹理门最大侵蚀回到 `beacon/dark/full` 2.61（相对预算 40%），无一破 4.5。

## 0.6.43 发布汇总（2026-11-27 发布：对比度三层收口 + 面板文档重采）

这批把「对比度」从一层做成三层：**声明式**（原有）、**纹理合成**（本批新增，L1a）、**真机像素读数**
（本批新增，L2），外加一条用户天天会碰到的自定义照片限幅（L1b）。

收口数字：对比度台账 **681 组**；像素读数 p5 = **4.53 / 4.57 / 4.68**（深 / 浅 / 窄），p50 = 4.62–4.68。

| 节 | 内容 | 用户能看到什么 |
|---|---|---|
| §1 纹理门（L1a） | 底纹按真实规则逐像素合成后再判对比度 | 换一套主题就知道底纹有没有把文字压到读不出来；内置底纹实测**不是**缺陷源 |
| §2 照片限幅（L1b） | 采样用户照片、自动把不透明度压到达标 | 用自己照片当底图不再出现「字看不清」；滑到满格会提示真实百分比 |
| §3 像素读数（L2） | 从真机截图量文字与它脚下背景的实际比值 | 抓出三级文字压在卡片上只有 4.25 的问题，已修到 4.68 |
| §4 文档与基线 | README 整版重写、四张截图重采、市场索引补 8 语言 | 文档不再说「像素这条路不做了」这种反话；市场卡片语言与界面一致 |

### L2：像素级读数（本批新增，只读数不设门）

- 新增 `scripts/analyze-pixels.mjs`：真机截图 → 每个文字带的 WCAG 比值 + p5/p50 分位。
- **只认文字像素**：候选必须落在 `label-*` token 与底色的混色线段上（文字只可能是这些颜色的抗锯齿混合）。
  初版没做这步，量出来的是主题试样卡的品牌红书脊（3.59:1）和表面分隔线（1.15:1）——都不是文字。
- 两条守卫都是实测踩出来的：① 带内众数必须占该带 ≥40% 像素（12px 密集提示行里众数其实是文字色，
  不加这条会量出 1.13:1 的假值）② 混色系数 t ≥ 0.55（排除抗锯齿边缘）。
- 不进 `verify:all`：阈值还在人判阶段，且需要真机截图作输入。它报的是「那一刻实测」，不是恒定契约。

### 三级文字：声明式过线、真机破线（本批修复）

像素读数第一次跑起来就抓到：三级文字对 `bg-base` 是 4.60/4.62（声明式刚过 AA），但真机上它坐在
**layer-2 卡片填充**上，只有 **4.25/4.42**。声明式一直拿底色算，所以这条差只有像素层能看见。

- dark `--dsw-alias-label-tertiary` `#7c7c85` → `#83838b`（layer-2 4.25 → 4.68）
- light `--dsw-alias-label-tertiary` `#716c65` → `#6e6963`（layer-2 4.42 → 4.61）
- 同色相同饱和、只动明度；台账 681 组无回退。

### 基线语义变更（本批重采）

- **视觉基线改成「真机 + 可见区」语义**：深/浅 559×2757、窄 323×666。踩到的两个坑写在这里：
  宿主设置弹层**不按内容撑高**（固定视口高度、内部滚动），所以想截「整块 4116px 面板」只会得到大片空白；
  视口覆盖只在单次脚本会话内有效，且必须在弹层挂载前设好。
- **CSS 基线**随 token 变化重采（token 明文就在被快照的注入 CSS 里，manifest 的 `cssInputs` 又记着
  生成它的 `client.js` 指纹，所以改 token 必然要重采）。
- `analyze-pixels` 对没有模式后缀的截图（narrow）改为**按全图主色匹配 label 集**，避免暗色图套亮色 label
  量出 1.60 的假值。

### 市场索引补齐 8 语言

市场索引里还写着「界面中英双语」——界面 0.6.19 起就是 8 种语言。`market/index.json` 的标题与描述
补齐 zh/en/ja/es/fr/de/ru/pt，文案直接取自 `locale/*.json` 的 meta（唯一真源），避免再次漂移。

## 0.6.43（2026-11-27 发布：文档与截图重采）

面板重构、新增两道对比度门、照片限幅之后，README 里有一节已经**说反了**：原文标题是
「为什么没有像素基线了」，结论是「像素这条路不做了」。事实是像素这条路现在做了一半——
比对确实还进门禁不成（复现性问题没解决），但**度量**已经在跑，而且真抓出了三级文字的破线。
留着那节会让读者以为我们没有这层能力，所以整体重写。

- **新增「三层判据」小节**：声明式（`verify:contrast`）/ 合成（`verify:texture`）/ 像素（`analyze-pixels`）
  各管什么、阈值在哪、为什么后两层能进门禁而像素层不能；并用三级文字 4.25 → 4.68 这个实例串起来。
- **台账数字 679 → 681 组**（新增纹理与照片相关配对后现算值）。
- **`verify:visual` 的定位改写**：它仍不在 `verify:all`（复现性），但现在带真机基线，
  用途明确为「改版前后对照 + 裁 docs 图」，避免读者以为它是个自动门。
- **功能一览补一行「照片不透明度限幅」**，并说明内置线稿为什么**不**触发（透明线条、p50 = 0）。
- **目录结构补** `analyze-pixels` / `contrast-chart` / `texture-luminance.json` / `visual-baseline/` / `visual/`。
- **已知边界补四条**：纹理门只判侵蚀、照片限幅是估算、像素读数依赖截图状态。

截图全部重采（旧的拍摄自重构前的面板）：

| 文件 | 尺寸 | 说明 |
|---|---|---|
| `docs/images/panel-light.png` / `panel-dark.png` | 559×676 | 从 0.6.43 真机基线裁上部（试样卡 + 三态开关） |
| `docs/images/theme-grid.png` | 563×319 | 12 套内置主题 4×3 网格（原来那条 2068×282 长条是旧卡片样式） |
| `docs/images/editor.png` | 1264×771 | 新建主题后的编辑器抽屉 + 右侧真实界面 |
| `docs/images/contrast-audit.svg` | — | 按 681 组台账重生成 |

采集过程踩到的两个坑，写在这里免得下回重来：宿主设置弹层**不按内容撑高**（固定视口高度、内部滚动），
所以想截「整块 4116px 面板」只会得到大片空白；视口覆盖（`Emulation.setDeviceMetricsOverride`）
**只在单次脚本会话内有效**，且必须在弹层挂载前设好。

English README 同步了同样的八处改动。

## 0.6.43（2026-11-27 发布：纹理对比度门 L1a）

`verify-contrast` 一直算的是**声明式**比值——`label-primary` 对 `bg-base`。但主题底纹是一层
`::before` 背景图，可见度 100% 时按 0.7 不透明度压在内容下面，同一段文字在不同像素位置的
实际背景并不相同：纹理亮部抬高背景、暗部压低。声明式的 10:1 是底色比值，不是最不利像素比值。

- 新增 `scripts/measure-texture.mjs`：浏览器 canvas 逐像素合成（仓库零依赖解不了 WebP），
  按真实规则（`opacity = 可见度 × 0.7`、线稿统一 `lighten`）把 12 套 × 明暗 × full/soft
  共 48 组叠出来，结果连同每张纹理的 sha256 落进 `contracts/texture-luminance.json`。
- 新增 `scripts/verify-texture.mjs`（已接进 `verify:all`）：纯数学复算，判
  ① 纹理 sha256/字节数未变（换图没重测就红）② 契约底色与 `themes.mjs` 一致
  ③ 每个 主题 × 明暗 × full/soft 都有行 ④ 侵蚀 `declared − worst ≤ 0.75`
  ⑤ 归责：`declared ≥ 4.5` 而 `worst < 4.5` 判红；`declared` 本就低于 4.5 的只打印不判红。
- **实测结论**：内置底纹**不是**缺陷来源。48 组正文最不利像素最小 8.91:1、中位 11.30:1，
  离 7:1 地板很远；最大侵蚀 1.08 只出现在 vintage-paper 暗色满幅。真正会破的是
  **用户上传的照片**——那条路径不加任何混合模式（`bgKind !== 'texture'`），0.7 直接盖满幅图，
  属 L1b，不能用离线边界证明。
- 6 项已知负债显式记账（`knownDebt`，只由 `--accept-debt` 写入，恶化仍判红）：
  dash / manuscript / miami 三套暗色的 tertiary 被纹理从 4.55–4.67 压到 4.43–4.48（略低于 AA）；
  vintage-paper 暗色满幅的侵蚀 1.08 / 0.77 / 0.90 超预算。

### L1b：自定义照片限幅 + 一个 APCA 棘轮的符号 bug

- 照片路径（`bgKind !== 'texture'`）不加任何混合模式，0.7 不透明度整幅盖；图由用户决定，
  离线给不出边界。改为：载入后 64×64 采样，逐档扫 α（0.70 → 0.05），解出「正文仍达 4.5:1 的
  最大不透明度」再乘到可见度上；面板提示改为「满格 = {p}% 不透明度（已按对比度限制）」。
- 阈值取 **4.5**（WCAG AA）而不是正文地板 7:1：7:1 会把大多数照片压到几乎不可见，
  失去「用自己照片」的意义。
- 纯函数加了单元测试 `scripts/test-photo-cap.mjs`（接进 `npm test`）：纯白照片压暗底解出
  cap=0.25 且最不利 4.56:1；黑照片压亮底 cap=0.31 / 4.53:1；与底色同色、纯黑压暗底都不限幅。
- **顺带修掉 `verify:contrast` 的符号 bug**：阈值检查用了 `Math.abs`，但棘轮比较用的是**带符号**的
  Lc。暗底浅字的 Lc 为负，「更易读」= 更负，于是任何暗色主题的文字改善都会被误报成「APCA 退步」；
  这个 bug 只在暗色主题上触发，所以长期没被发现。现改为比 `|Lc|`。
- 内置主题的 6 项纹理负债清掉：dash / manuscript / miami 暗色 tertiary 各提 1% 亮度
  （`#8e7d6f→#908072`、`#8f856e→#918871`、`#8278a1→#857ba3`），纹理下最不利由 4.43–4.48
  回到 4.60–4.66；侵蚀判据同时改为**相对预算 10%**（绝对常数会随对比度本身缩放，对高对比主题误报）。
  `knownDebt` 现已清空。

## 0.6.42（2026-11-27 发布：设置面板与配色编辑器重构）

面板真正的问题不是「不好看」，而是**读不出层级**：12 套主题、12 套风格预设、8 组锚点、AI 生成、取色、
底图与字体开关全挤在一个抽屉里，卡片 / 锚点行 / 开关三类控件规格各不相同，主题卡又都长成同款圆角卡，
用户只能靠读名字分辨。这一版按「试样台」重排。

- **主题卡改成界面试样**：3px 品牌色书脊 + 表面侧轨 + 内容卡 + 两行字色 + 三枚语义点。颜色一律经内联
  `--zp-th-*` 变量交给 CSS，`PANEL_CSS` 仍是**零色值**，明暗两态共用同一套规则。同时删掉卡上的内部 id
  （`vintage-paper` 这类系统语言对用户没有意义），id 只留在 `title` 里供排障。
- **信息架构四段**：配色主题（12 套试样 + 明暗三态）→ 风格预设（改为带三段色脊的「配方签」）→
  自定义配色 → 全局偏好（收成一条 12px 分组标题 + 细线的台账，不再是六个同款 Section）。
- **配色编辑器**：锚点按 5 个语义带分组（背景与表面 / 文字 / 描边 / 品牌 / 语义色），每行同时给
  「当前色」与「默认色」（默认色虚线边），并显示该色对的对比度读数与「偏低」提示；AI 生成与图片取色
  收进可展开的次要区，锚点回到主流程；底部是「恢复默认设置」。
- **无障碍**：编辑器与面板共用一套焦点环，尊重 `prefers-reduced-motion`；状态不只靠颜色表达
  （选中项同时有 1px 实线环与 `aria-checked`）。
- **文案**：新增 177 行词条、8 语言同步（zh 词典 310 键）；无新增裸中文字面量，i18n 棘轮仍绿。
- **门禁**：`verify:text` 文案条数 200 → 220（Node 端渲染的现算值，`--update` 重采）；
  `host-contract` 与 `contrast-baseline` **未动**；22 条门禁逐条实跑全绿。
- **未完成**：`contracts/visual-baseline` 与 `contracts/css-snapshot` 需真机采集，本次保持 SKIP，
  **没有伪造基线**；真机像素级观感仍待人工过目。

## 0.6.41 发布汇总（本批十一节一次收口）

从 0.6.31 攒到 0.6.41 的内容，按方向归类：

| 方向 | 内容 |
|---|---|
| **Markdown 排版** | 排版节奏三档（紧凑/标准/舒展）、标题配色三档（跟随正文/品牌·淡/品牌）、精细化四件（标题字号/代码块/表格/引用块） |
| **可访问性** | 统一焦点环、尊重系统「减少动画」、可选 44px 点击区 |
| **语义色** | 步骤过程图标四色相（紫=思考/蓝=执行/绿=查看/琥珀=改动提问） |
| **派生质量** | 文字地板改为多面 + 二分求解，并修好管道顺序与跳过集合两个 bug |
| **测量** | 对比度台账加入 APCA Lc 副指标，图表改为从台账生成的可复跑 SVG |
| **国际化** | 界面扩到宿主支持的 8 种语言（zh/en/ja/es/fr/de/ru/pt），词条真源抽到 `i18n/*.json` |
| **门禁** | 新增 `verify:chain`（发布链四段）、`verify:hooks`（宿主钩子+语义色对比度）、`verify:markdown`（Markdown 容器与精细化结构）、`verify-syntax` |

过程中修掉的三个**已发布**的缺陷：

1. `a11yHit` 从未写入 `readPref` → 「放大点击区」开关点了不持久。
2. `panel.chat.texOff` 只有中文没有英文 → 英文界面显示原始键名。
3. 「排版节奏」与「标题配色」挂在 `_prose`（宿主工具详情 JSON 树组件的类名）→ 两条设置**完全没生效**。
   真正的助手正文容器是 `_markdown_13jw0_5`。

以及一条纪律更正：宿主在**应用启动时**快照插件 bundle 并据此生成 `?rev=`，
所以应用运行期间替换 client.js 后**刷新无效、必须重启应用**（此前一直说「F5 即可」是错的）。
## 0.6.41（2026-11-27 发布：Markdown 精细化）

先把宿主对助手正文的规则抠干净（97 条 Markdown 规则），才知道**该改什么**——宿主已经管了字号、
字体、行高，剩下的空缺正好是「看起来糙」的四个地方：

| 元素 | 宿主现状 | 本次补上 |
|---|---|---|
| 代码块 | **只有底色**，无边框无圆角 | 无边框 / 细边框 / 卡片 |
| 表格 | **只有字体**，无边框无斑马纹 | 默认 / 带线 / 斑马纹 |
| 引用块 | 2px 左边框 + 14px 内缩 | 默认 / 加重（3px 边框 + 淡底） |
| 标题字号 | h1–h3 统一 32px 上下边距 | 跟随主题 / 紧凑 / 分级明显 |

- **颜色全部取主题 token**（border-l1/l2、bg-layer-1、brand-primary），所以明暗两档天然正确——
  不像上一版「步骤图标」那样需要按明暗挑静态色档位。
- 标题字号用 `html body [class*="_markdown_"] hN`（特异性 0,1,3）压过「排版节奏」的 (0,1,2)
  与宿主的 (0,1,1)，所以两组设置各管各的、不互相打架。
- 宿主的 `font:` 简写只重置 font-* 与 line-height，**不涉及 color**，所以标题颜色那一档仍然独立。
- **门禁扩展** `verify:markdown`：查精细化规则确实挂上了宿主真实结构
  （`.md-code-block` 代码块类名、`blockquote` 的 border-left、表格 border-collapse），
  宿主一改结构就红——这类「挂错地方就静默失效」的功能，光有源码检查不够。
- 8 语言文案同步（各 288 键，键集与占位符全对齐）。
## 0.6.40（未发布：步骤图标探针 + 重启纪律更正）

- **新增一次性探针** `zrIconProbe`（debug 开关下）：直接上报每个步骤图标的**实际计算颜色**与活动类型，
  用来核对「语义色有没有真的上上去」——之前只能靠肉眼比对截图，
  而肉眼分不清「深紫」和「深蓝」，也无法确认规则是否命中。
- **探针自身的时序 bug（已修）**：探针原先在 `applyTokens` 开头调用，而样式表是函数末尾才注入的，
  所以量到的全是**注入前的继承色**（灰）——一度看起来像「语义色没生效」。
  已把调用点挪到 `styleEl.textContent = nextCss` 之后，并改成 MutationObserver 稳定后采样。
- **更正一条我说错的纪律**：宿主在**应用启动时**对插件 bundle 做快照并据此生成 `?rev=` 参数，
  所以**应用运行期间替换 client.js 后，刷新页面拿到的仍是旧代码，必须重启应用**。
  我之前几轮都说「F5 即可」，那是基于一次碰巧成功的观察，不该当通则。
  证据：宿主进程启动 11:30:48 < 新 bundle 部署 12:01:11 → 刷新无效；12:06:59 重启后才装载。
## 0.6.39（未发布：步骤图标语义色改为四色相）

**用户实测反馈：「图标颜色都是一样的」。像素实测证实：6 个图标全是 `#b5342a`——正是当时主题的品牌红。**

- **根因**：第一版把「思考/工具/命令/代码/子代理」这 5 类（也是最常见的）全分到品牌色，
  而卓尔的品牌色**本身就是红**，于是「语义色」退化成「一种颜色」。这是我映射设计的问题，不是实现问题。
- **第二版**：
  - **不再用品牌色**。色相固定为四色：紫=思考 / 蓝=执行 / 绿=查看 / 琥珀=改动与提问。
  - 亮度交给 `color-mix` 混**主题正文色**（55% 色相 + 45% 正文色）。
    固定色值走不通：宿主静态色板在浅色底上缺中段档位（绿 500 只有 1.82:1、琥珀 500 只有 1.72:1）。
    混正文色后，浅色主题里正文是深色 → 混出的色变深；深色主题里正文是浅色 → 混出的色变亮，
    任何主题任何明暗都读得清，同时因为正文色是主题派生的，结果仍带主题气质。
  - 每条规则先写一次裸色值，浏览器不认 `color-mix` 时回退到它（不会变成没颜色）。
- **比例是测出来的**：门禁按 12 套主题 × 明暗两档复算，65% 时琥珀在浅底只有 2.87:1（门禁报红），
  55% 时最差 3.37:1，四色相全部 ≥3:1。最终：violet 7.89/3.95、blue 6.62/4.94、
  green 8.24/3.62、amber 8.72/3.37（深/浅）。
## 0.6.38（未发布：步骤过程图标语义色）

用户提出「大模型思考工作过程的这个图标可不可以设计语义色」。可以，宿主留了钩子。

- **取证**：图标是 `<span class="BE0jCW_activityIcon" data-step-process-icon="true">`，
  宿主 CSS 写的是 `.BE0jCW_leading{color:inherit}`——图标**继承文字色**，自己没有颜色规则；
  所以要上语义色必须给图标元素单独设 `color`。宿主在图标 span 上留了稳定属性
  `data-step-process-icon`，按钮上还有 `data-process-activity`（13 种活动类型）。
- **语义分三类**：
  - 蓝＝在看（读文件 / 读图 / 搜索 / 抓网页）
  - 琥珀＝在改或问你（写 / 改 / 计划 / 提问）
  - 品牌色＝在想或在跑（思考 / 工具 / 命令 / 代码 / 子代理）
- **信息蓝的取舍**：宿主**没有**信息蓝语义 token（`--dsw-alias-link` 等于品牌色），
  所以蓝取自原始调色板 `--dsw-static-blue-*`，并按明暗选档（深色 400 / 浅色 600）。
  代价是蓝不随主题走；换来的是「类别色」稳定可预期（像红绿灯，而不是每套主题各画各的）。
  对比度按每个内置主题的底色实测：深色档 5.85:1、浅色档 4.14:1，均 ≥3:1（图标属 UI 图形，WCAG 1.4.11）。
- **新门禁** `verify:hooks`：查宿主里 `data-step-process-icon` / `data-process-activity` /
  两个静态蓝档位都还在，并按主题底色复算对比度。宿主一改名，功能会**静默失效**——
  现有门禁都发现不了「我们选中的元素还在不在」，这道门补上这个缺口。
- 设置项在「外观 → 排版节奏」一节下方，中英 + 8 语言文案同步。
## 0.6.37（未发布：修 Markdown 规则打偏）

**用户实测：「标题配色设置后无变化」。根因不是规则写错，是**目标容器找错了**。

- 宿主真正的助手 Markdown 容器是 **`_markdown_13jw0_5`**（CSS-module 名，稳定片段 `_markdown_`），
  规则形如 `._markdown_13jw0_5 h1{font:var(--dsw-font-markdown-h1)}`；标题颜色是从容器
  `color:var(--dsw-alias-label-primary)` **继承**下来的。
- 而 `_prose` 是宿主「工具详情 JSON 树」组件的类名（`_1h1PMq_prose`），与助手正文毫无关系；
  `[class*="_prose"]` 恰好匹配到它。
- 因此 **0.6.31 的「排版节奏」与 0.6.32 的「标题配色」两条设置全都打偏**，界面上一点变化都没有。
- 教训记在代码注释里：`src/15-host-text.js` 那张表是**按 px 字号**抽的，而 Markdown 规则用的是
  `var(--dsw-font-markdown-*)`（没有 px），所以它根本不会出现在那张表里——
  不能拿它当「哪个类名是正文容器」的依据。
- **新门禁** `verify:markdown`：查我们的 Markdown 规则区必须用 `_markdown_`、不得出现 `_prose`，
  并（在能读到宿主 app.asar 时）断言宿主里确实存在
  「`_markdown_xx h1{font:var(--dsw-font-markdown-h1)}`」这条规则——同名片段可能属于别的组件，
  光有片段名不算证据。
- 顺带把标题配色的选择器补到 h5/h6（宿主用 `:where(h5,h6)` 给字体，之前只覆盖 h1–h4）。
## 0.6.36（未发布：界面 8 语言）

语言集改为**跟宿主完全一致**——宿主 app.asar 里的清单是 `[en, zh, ja, es, fr, de, ru, pt]`（8 种；之前扫到的 34 个语言标记里有 26 个宿主并未翻译）。

- 新增 ja / es / fr / de / ru / pt 六种界面词条，各 260 条，与中英键集**逐键一致**。
- 语言检测改为按宿主 locale 映射（`zh-*` → zh，其余取语言主标签，认不出来回落 en），不再只有「中文/英文」两档。
- 词条真源抽到 `i18n/*.json`，`npm run sync:i18n` 生成内联块、`npm run check:i18n` 只做比对（与 `themes.mjs → sync:themes` 同一套做法）。
- **新门禁**：`verify:i18n` 现在查「各语言键集完全相同 + 占位符集合相同 + 宿主语言全覆盖」，少一种语言即红。
- 顺带修掉一个既有 bug：`panel.chat.texOff` **只有中文没有英文**，英文界面下对话卡片会直接显示原始键名。
- 市场展示元数据（`locale/*.json`）同步补 6 种语言（原先只有 en/zh）。
## 0.6.35（未发布：APCA 副指标）

借 `dsh-theme-palette` 的 APCA 实现，给对比度台账加一列**副指标**：

- 新增 `apcaContrast`（自包含纯函数），返回 Lc 本身（亮底为正、暗底为负，精度 0.01 Lc）。
- 台账 681 组里 657 组记上 `lc`；门禁对它同样**只升不降**（退步 0.5 Lc 即报）。
- 新增断言：**内置主题正文 |Lc| ≥ 60**（APCA 对正文的通行标准），自定义暖灰样本同样要过。
  次级/三级不设线——实测内置最差 三级/dark = 32.75 Lc，一刀切会把正常的层级差判成失败。
- 图表改成**可复跑脚本** `npm run chart:contrast`：从门禁台账生成 `docs/images/contrast-audit.svg`（纯文本 SVG，零依赖）。
  之前那张 PNG 是我临时用 Python 画的，数字与门禁不同源；现在图与门禁读同一份台账。
## 0.6.34（2026-11-27 发布：本批汇总 · 五项）

这一批攒了五节，一次收口：

1. **可访问性三件套**（0.6.30）：统一焦点环、尊重系统减少动画、可选 44px 点击区。
2. **Markdown 排版节奏**（0.6.31）：紧凑 / 标准 / 舒展三档，只动行高与间距，不动字号体系。
3. **Markdown 标题配色**（0.6.32）：跟随正文 / 品牌·淡 / 品牌，用 `color-mix()` 从主题推导。
4. **文字地板重写**（0.6.33）：从「单面 + 1% 步进」改为「多面 + 二分求解」，并修掉管道顺序与跳过集合两个 bug。
5. **发布链核对门禁**（0.6.34）：`npm run verify:chain` 三值退出码，把「发了但没落地」变成可复跑检查。

顺带修掉一个已发布的 bug：`a11yHit` 从未写入 `readPref`，导致「放大点击区」开关点了不持久。


借 `dsh-theme-palette` 的 `check-release-*` 三件套，把「发了但没落地」从人工轮询变成可复跑检查：

- 新增 `npm run verify:chain`：本地 tag → `origin/main` 是否包含该提交 → npm registry 有没有这个版本（含 `dist-tags.latest`）→ GitHub Release 是否建了。
- **退出码三值**：0 全对 / 3 待落地 / 2 硬失败。npm 的异步处理要几十分钟，所以「还没出现」不能算失败——这正是 0.6.26 当时误判成「发布坏了」的原因。
- 实测当前 `0.6.29`：tag → `4cd2a62`、已在 main 上、npm `latest=0.6.29`（shasum `b30a9d17…`）、Release 存在，四段对齐。
## 0.6.33（并入 0.6.34：文字地板改为多面 + 二分求解）

借 `dsh-theme-palette` 的两个做法，把「够不够读」从**单面步进**升级成**多面求解**：

- **多面**：候选面 = 底色 + 明度相近的抬升层（`bg-layer-2` / `hovercard-bg` / `card-fill`，|ΔL| ≤ 0.15，避免深浅混面破坏单调性）；要求**所有候选面**都达标，而不是只校验 `bg-base`。
- **二分求解**：把「明度 1% 步进试到够」换成在 HSL 明度上二分 18 次，找**最小改动量**——结果可预测，同一输入永远得到同一输出。
- **管道顺序修正**：地板从「覆盖之前」挪到「覆盖之后」。旧顺序下，覆盖一个背景类是地板看不见的——门禁当场抓到一个 3.33:1 的抬升层（新断言要求 6）。
- **跳过集合按「生效」算**：只有真正写入的覆盖键豁免地板；被 B 档回退掉的键交回地板管（否则会留下 2.72:1 的次级文字，这条也是断言抓出来的）。

台账 679 组无回退；新增一条断言：把正文锚点压低 + 把抬升层调亮后，次级文字必须在**两个面**上都 ≥ 6:1。
## 0.6.32（并入 0.6.34：Markdown 标题配色）

宿主只给了 h1/h2/h4 的**字体** token，没有**颜色** token——标题一直等于正文色。现在补一层由主题推导的标题色：

- **跟随正文**（原状）/ **品牌色·淡**（品牌 55% + 正文 45%，默认）/ **品牌色**（品牌 80% + 正文 20%）。
- 用 `color-mix()` 在 CSS 里混，而不是预算 hex：换主题、换强调色、明暗切换时自动跟着变，不需要重算。
- 80/20 那档刻意混入正文色：纯品牌色在浅底上当标题会掉到 4.5 以下，混一点正文能把它拉回来。
- 不加 `!important`：`html[data-zr-mdhead] [class*="_prose"] hN` 的特异性已经高于宿主规则。
## 0.6.31（并入 0.6.34：Markdown 排版节奏）

只调节奏，不动字号体系（字号仍归 `fontScale` 那三条通路）：

- 三档：**紧凑 / 标准 / 舒展**，分别改行高（1.5 / 1.7 / 1.9）、段落间距、标题尺度（h1 1.32–1.62em）、列表缩进、引用与代码块内边距。
- 容器走宿主稳定片段 `[class*="_prose"]`，已登记进 `contracts/host-contract.json` 并写明失效后果。
- `!important` 从 82 升到 83：行高必须盖住宿主 prose 自己的声明；其余排版规则靠后插入与特异性取胜。

**同批修掉一个已发布 bug**：`a11yHit` 之前没写进 `readPref`，那个「放大点击区」开关点了不持久、等于无效（起因是一次批量编辑的程序语法错误整段没执行，我只补了 CSS 那半）。现已补上，并开始把「批量编辑失败=全部未生效」当成必须复核的项。
## 0.6.30（并入 0.6.34：可访问性三件套）

主题赛道都在拼好看，我们补的是「用起来不难受」——三条都能被门禁验证：

- **统一焦点环**：`:focus-visible` 用品牌色描边，鼠标点击不留框；键盘用户在任何可交互元素上都能看见自己在哪里。
- **尊重减少动画**：`prefers-reduced-motion: reduce` 时把过渡/动画压到 0.001ms（这条必须优先级强制，是 78→82 棘轮升高的唯一原因）。
- **放大点击区（可选，默认关）**：开关打开后按钮/图标按钮有 44×44 下限，触屏更稳；默认关是因为它会撑动布局，属于显式选择。

顺带把三条宿主依赖登记进 `contracts/host-contract.json`（`_btn` / `_iconBtn` / `data-zr-a11y-hit`），并补了「失效后果」语义——这是 `verify:host` 强制的要求。
## 0.6.29（2026-11-27 发布：底图语义收口 + 编辑器「高级」抽屉）

把「不算底图」这件事在三个入口上说同一种话：

- **新建主题默认「不用底图」**（面板），不再莫名其妙继承全局底图。
- **对话框生成的主题也不继承**：没有底纹时显式写 `source:'none'`。
- **老数据不迁移**：历史 `source:''`（跟随全局）保持原语义，观感零变化。
- **编辑器「高级」抽屉**：8 组锚点背后是 156 个 token，现在可以逐组展开、逐个改（颜色选择器 + 实时对比度读数，文字类 <3:1 自动回退）；锚点仍是一层壳，高级是给想深挖的人准备的。
- **选项改大白话**并重排：不用底图 → 用主题底纹 → 用我的照片；「跟随全局」只对老数据可见。
## 0.6.28（2026-11-27 发布：对话框内按图取色，明暗各一套）

原来在对话框里发一张图也能生成主题，但那是**模型看图后用文字描述**再生成锚点——风格像，色值不准。
现在给工具加了 `imagePath`：图片落到插件目录，由 `/api/texture` 回传卡片，**在本地用 canvas 真实采样**（与设置面板「图片取色」同一套 `extractPalette` + `paletteToAnchors`），取到的 6 个主色直接覆盖锚点。

- **明暗各出一套**：同一张图分别按浅色规则与深色规则取色（`paletteToAnchors(palette, 'light' | 'dark')`），深色**不由浅色反推**——与对话里 AI 生成的行为一致。
- 卡片会显示「已按参考图取色：`#aabbcc` · …」，一眼能确认色值真的来自图。
- 取色失败（图坏了/浏览器禁用 canvas）就保留模型给的锚点，不阻塞流程。
- 不把图片塞进工具结果（避免撑爆 PTC 文本），路径在服务端转成插件目录里的文件。
## 0.6.27（2026-11-27 发布：底纹三处修正）

用户实测反馈三条，逐条改了：

- **浅色模式底图不显示（真 bug）**：上一版把混合模式按明暗拆成 `lighten` / `multiply`，但用户纹理的线条是**比底色更亮**的（实测 暗 5→7.4、浅 238→245 亮度），`multiply` 恰好把更亮的线乘没了。统一改回 `lighten`——只让比底色亮的像素透出，线留下、图底消失，明暗同一条规则。
- **对话窗底部的过渡色带**：宿主 `.…_composerSeat` 自己有一条 36px「透明 → bg-base 实心」渐变（宿主注释写明 stops 用 px 不用 %），纹理铺到列底就会在那条线处硬切。纹理遮罩改为离底 ~190px 开始淡、~140px 淡完，在宿主实心区之前先消失，硬边变成渐隐。
- **浅色模式下「面板上传的图片」仍不可见（真因，已修）**：面板上传只存了 `key`、没有 `keyLight`，浅色模式取不到浅色版就退回暗图；而暗图每个像素都比浅底暗，`lighten` 会把整张抑制掉。现在**缺哪张就反相用另一张**（`filter:invert(1)` + `multiply`），面板上传的单图在明暗两边都能出线稿效果，不再要求用户传两张。
- **底部过渡带仍旧生硬（第二版）**：第一版在离底 190→140px 淡完，实测在「淡出已结束、宿主实心区未开始」之间露出一段无纹理的纯底色，反而更像一条带。现在拉长到 **320→60px**，淡出一直延伸到 composer 内部（实心区起点约离底 74px），两者重叠，接口落在 alpha≈0 处。

> **更正（同日）**：上面两条当时把「自定义图片」当成线稿处理了。用户的「自定义图片」是**照片**，主题图片实际分两类：① 主题底图（自带 / AI 生成的线稿）；② 自定义底图（设置里手动上传的照片）。现在数据上新增 `bg.kind`（`texture` / `photo`）：**只有 texture 走「只透出线条」的 lighten / 反相**，photo 整张显示、不加任何混合——这正是浅色模式看不见照片的原因（照片被「只留比底色亮的像素」吃掉了）。面板上传的图片标记为 `photo`；AI 生成的线稿标记为 `texture`；旧数据无 `kind` 时按「有浅色版=线稿，否则=照片」推断。
- **切换底图来源会清空图片引用（真 bug）**：`onChange` 里写了 `key: v === 'image' ? bg.key : ''`，切到「主题自带」那一刻把 `key` 抹成空串，再切回来图片就永久消失（IDB 里的图成了孤儿）。现在只切 `source`，引用原地保留。
- **孤儿图自动认领（仅显示）**：主题写着「自定义图片」却没有 `key` 时，若内存里恰好有一张没被任何主题引用的图，就用它兜住显示；不写存档、不猜多张。
- **一处已知不可逆的代价**：上面那个 bug 期间产生的孤儿 `keyLight`（旧纸纹）没有入口再选回——「主题自带」用的是包内资源，不是它。需要它只能重新生成一对线稿。
- **「淡化 / 全幅」看不出差别**：原先 fade 只是「整列均匀压淡」，与可见度滑块作用重叠。现在 fade 在 45% 高度压到 0.55、并保留底部对齐段；full 只做底部收口、中部保持满强度。两个选项终于有可见差别。
## 0.6.26（2026-11-27 发布：对话框内生成主题 + 明暗双规格 + 派生地板）

本批汇总（12 条，全部落在同一个版本里）：

1. **对话框内生成主题**：`zhuoer_theme_generate` 工具 + 对话流色卡，确认后换肤。
2. **明暗各自成对**：浅色/深色各 8 组锚点独立生成，不再由浅色反推。
3. **底纹成对**：生成前必问「要不要底纹」，要就同时出深色/浅色两张。
4. **底纹只画线不换底**：图像底纹改用 `mix-blend-mode`（深 lighten / 浅 multiply），与内置透明线稿同一种画法——这是「自定义主题对比度被冲淡」的真根因。
5. **遮罩跟随底色**：`bg-mask-*` 由 `shift` 改 `veil`，暗处不再比底色更冷、更亮。
6. **层次地板**：深色 `bg-layer-1..4` 逐层 +4/8/12/16%，相邻比 1.13/1.15/1.16/1.17。
7. **文字地板**：正文 7:1、次级 6:1、三级 4.5:1、暗化 4:1；`hovercard`/`toast`/`menu-icon` 同规则。
8. **少量覆盖（≤4 键）**：非锚点 `--dsw-*` 直写，AI 与导入 json 的逃生口。
9. **覆盖值对比度兜底（B 档）**：文字覆盖 <3:1 回退、3–4.5:1 标注，卡片显示「覆盖 N 键 / M 键回退」。
10. **排障与门禁**：新增 `verify-syntax`、`verify-schema-output`；`verify:contrast` 加合成样本与覆盖兜底断言。
11. **清理**：`tools.register` 收敛单一路径、删 `fbase`/`hexToRgba`、移除与「可见度」等价的「压底」。
12. **README**：中英补「在对话框里生成主题」与能力表。


把 AI 生成主题搬到**对话输入框**：说一句「给我一套赛博朋克配色」→ 工具生成 → 对话流里出色卡 → 点「应用」换肤。
主题设置面板里原有的 AI 生成**保持不动**，这条是增量入口。

为什么要有这条：面板里的 AI 生成要先打开设置、再找到那个输入框；而用户真实的动作是「我正在聊天，顺手要一套配色」。

- **工具侧**（`theme-tool.js` + `theme-gen.js`）：注册 `zhuoer_theme_generate`，走宿主 `llm` 流式生成；只保留 8 个锚点的 `#rrggbb`，不足 4 个即判失败。
- **卡片侧**（`src/25-chat-card.js`）：`uiConversation.events.register` + `conversation.chat.node` 插槽，色块 / 逐色修改 / 应用写盘；复用 `sanitizeCustomSpec`，写入顺序 localStorage → applyTokens → emitChange。
- **双路匹配**：直连 `tool/result` 读 `presentationMeta`；PTC（`run_code`）子调用是 `tool/ptc-dispatch`，既无 `turn` 也无 meta，规格改由渲染文本里的 `DSH_THEME_SPEC:` 行回传。**少了这一路，卡片在 `run_code` 场景永远不出来。**
- **新增门禁** `scripts/verify-schema-output.mjs`：把 `OUTPUT_SCHEMA` 与 `toOutput` 抽出来，用宿主严格规则离线校验输出契约。同类错误（schema 与真实返回值不一致）本轮连炸三次、每次都要重启才能发现，这道门把它挪回本地。

- **明暗双规格**：`theme-gen.js` 改为要求模型同时给 `light` 与 `dark` 两张锚点表（各 8 键，深色底色亮度 ≤18%），卡片 `autoDark: false` 直传，浅色不再被拿来反推深色。
- **底纹按明暗各一张**（`texturePath` / `texturePathLight`）：内置主题本就两套素材（`BG` / `BG_SOFT`），一张深图铺在浅底上会发闷。服务端 stash 到插件数据目录 → 同源 `/api/texture` 下发 → 客户端 FileReader → IndexedDB，`bg` 分别落 `key` / `keyLight`，渲染按 `scheme` 取图、缺浅色图回落主图。
- **对比度教训**：内置浅色底图是 4.9 KB 平面矢量线稿；第一版 AI 浅色底纹是 198 KB 摄影噪点、线条仅深约 2%，乘 0.7 铺贴后归零。改成「浅紫底 + 深约 12% 的细网格」才可见。

- **修复：不带底纹时 100% 生成失败**。`presentationMeta` 无条件塞了 `texture: value.texture`，而 `toOutput()` 在没有底纹时根本不会加这个键 → 值为 `undefined` → 宿主判为 non-lossless JSON，**整条工具结果被拒收**（`output.presentationMeta returned non-lossless JSON`）。面板里的 AI 生成走 HTTP、不经过 `presentationMeta`，所以只有对话框这条路全挂，看起来像偶发。改为 `toMeta()` 统一构造，可选键**有值才加**。
- **门禁补位**：`verify-schema-output.mjs` 原来只校验 `toOutput` 与 schema，不碰 `presentationMeta`，所以这个 bug 一路 `PASS`。现在把 `toMeta` 也抽出来，用「有底纹 / 无底纹」两份数据跑无损序列化断言。

- **底纹改成必答 + 走到生成**：新增**必填**参数 `texture: 'want' | 'no'`。此前只在描述里写「请先询问用户」，模型可以直接跳过——实测既没问，也**根本没生成底图**。现在三层兜住：（1）缺参数/取值非法/`want` 无路径都直接报错，错误文案即操作指引；（2）工具描述开头改成 `STEP 1 - ASK FIRST` / `STEP 2 - FOLLOW THE ANSWER`，明确「要就生成深色+浅色两张再传路径」；（3）工具返回文案按 `textureDecision` 分叉，没有底纹时要求模型在回复里告知「可以再说一句加底纹」。
- **修复：语法错误让插件整体加载失败**。上一批改工具返回文案时，`render` 里的三元表达式少了一个右括号（`theme-tool.js:229`），服务端模块无法解析 → 宿主报「启动时未能加载」，`zhuoer_theme_generate` 从工具列表里**整体消失**（表现成「这个会话没有主题生成工具」，与参数校验失败极难区分）。
- **新增启动期语法门** `scripts/verify-syntax.mjs`：对 `index.js` / `theme-tool.js` / `theme-gen.js` / `build.mjs` / `scripts/dev-sync.mjs` 跑 `node --check`，作为 `verify:all` 的第一道。此前 `verify:all` 全绿也照样能让宿主起不来——没有一道门碰过服务端语法。
- **遮挡 / 层次 / 文字对比三处地板 + 少量覆盖**（自定义主题的派生规则）：
  - **遮罩跟随底色**：5 个 `bg-mask` token 从 EXEMPT 移入 bg 组，新增 `veil` 派生（明度锁在 2%–10%，只借底色的色相与低饱和）。此前暖色面板压在一层冷黑幕上，实测面板 `#2b2522` / 幕外 `#0b0d11`，对比 1.29。
  - **层次地板**：深色下 `layer-1..4` / `card-fill` / `hovercard-bg` / `menu` 等按最小明度阶梯（+2.5%/+5%/+7.5%/+10%）抬升。base 深色主题的层间差本只有 2%，底色提亮后肉眼归零——实测 header 块与页面底同为 `#211d1b`。
  - **文字对比地板**：派生后对 `label-primary/secondary/tertiary/caption/…` 设 7:1 / 4.5:1 / 3:1 地板，不足则朝远离底色方向抬明度。实测修前第三方面板正文 2.33:1、标题 3.08:1；修后合成样本 7.10 / 4.65 / 3.09。
  - **少量覆盖**：允许额外给 ≤4 个 `--dsw-alias-*` / `--dsw-specific-*` 键（气泡、卡片面、代码块底、遮罩），在派生与地板之后写入；解析器、卡片归一化、`sanitizeCustomSpec` 都同步放宽（此前只认 `--dsw-alias-*`，`--dsw-specific-bubble` 会被静默丢弃）。
  - **不调锚点不加地板**：地板只在「底色/文字锚点真的被调过」时启用，保证「只换品牌色」的主题与 base 逐字节相同。
  - **门禁**：`verify-contrast` 新增合成暖灰样本断言（正文 7:1、次级 4.5:1、三级 3:1、层级阶梯 4 档、最深层 1.35、遮罩 Δh≤25° 且 L≤0.14、覆盖生效、身份性质）。做过变异测试：摘掉地板后 7 条断言转红。
- **底纹压底（`bg.scrim`）**：给主栏顶层内容加一层 `inset box-shadow` 压底，让内容面自己变实心，**留白处底纹保持原样**。
  - 前一版把压底乘在底纹自身的不透明度上，结果 100% = 底纹整个消失（用户实测「对比度正常了，但底纹不见了」）；
  - 再前一版加在内容根 `_root` 上，只覆盖聊天主栏，论衡运行那种整页路由不受影响（用户实测「拖到底纹毫无变化」）。
  - 现版作用在 `_centerCol` / `_mainPanel` 的**直接子元素**上，聊天区与插件整页同时生效，且不覆盖元素原有背景图。
  - `!important` 基线 77 → 78：这条覆盖必须压过插件自带的半透明面，属确需增加（已 `--update` 并在本条说明）。
- **底纹对比弱化的真根因：满幅图 vs 透明线稿**。实测素材本身——内置 `bg-*.webp`（含 Dash·琥珀）的 **p50 = 0**（不透明像素只有线条，p99≈103），铺上去只画线、底仍是主题的不透明色；自定义底纹是**满幅图**（p50≈30，底色烘焙在图里），`opacity 0.7` 会把整块底替换成图的颜色，卡片/面板的半透明层于是叠在图上，逐层抬高有效底色 → 对比整体弱化。
- **修法**：自定义图像底纹加混合模式——深色 `mix-blend-mode: lighten`、浅色 `multiply`，等价于「只保留与底色不同的线条」，与内置素材同一种画法。`bg.scrim`（压底）保留为辅助旋钮，不再是主修法。
- **前三次修法的失败教训**（都写进报告 R16）：压底挂在 `_root` 上只覆盖聊天主栏；挂在底纹不透明度上等于 100% 关掉底纹；挂在顶层子元素的 inset 阴影上被子元素盖住、0–100% 无变化。三次都在「压底」这一层找答案，而真差别在素材形态。
- **排障探针收回**：一次性 token 快照与半透明面取样改为 `localStorage['dsh-zhuoer-theme:debug']='1'` 时才跑，不再常态空跑。
  - **数值修正（自查）**：层次地板第一版是 +2.5%/5%/7.5%/10%，实测相邻比仅 1.074–1.046（肉眼无差），已改为 **+4%/8%/12%/16%**，相邻比 1.13/1.15/1.16/1.17；门禁阈值同步收紧到 1.10/1.12/1.13/1.14、最深层 1.70。
  - **`!important` 基线 78 的真实来源（自查修正）**：不是当初写的「子元素 inset 内阴影」（该方案已废弃），而是最终的 `mix-blend-mode` 声明。基线值有效，注释口径已在本条更正。
- **工具注册去重**：`theme-tool.js` 原本两套 `tools.register`（`attempt()` 工厂 + 一份手写约 60 行），参数与 schema 要改两遍（本轮就漏过 `texture` 与 `texturePathLight` 两次）。已收敛为单一路径 `attempt(OUTPUT_SCHEMA)`，失败仍回落到最小 schema。
- **删死代码**：`hexToRgba`（唯一调用方 `fbase` 已在上一批删除）与其注释块一并移除；`client.js` 739,641 B。
- **移除冗余「压底」**：它与「可见度」数学等价（都乘 0.7），混合模式修好根因后不再有独立作用。滑块、`bg.scrim` 字段、两语言 i18n 文案全部移除（旧存档里的 `scrim` 字段会被 sanitize 丢弃，不影响主题）。
- **README（中英）**：新增「在对话框里生成主题」一节；能力表补 4 行（对话框生成 / 明暗各成对 / 底纹成对 / 少量覆盖）；主题底图行说明混合模式；门禁表台账 655→679、`!important` 77→78 校正。
- **覆盖值也受对比度约束（B 档）**：`applyOverrides` 现在区分前景文字与背景层——覆盖落在**文字组 token** 上时，与底色之比 <3.0 直接回退到派生值，3.0–4.5 保留但记入 `weak`；背景类（`card-fill` / `bg-layer-*` / 遮罩 / 代码块底）不受约束（它们本来就和底色接近，一并约束会被误判回退）。
- **覆盖报告**：派生时记录 `applied / softened / weak` 三张清单，卡片应用到 DSH 后显示「已应用 · 覆盖 N 键 · M 键因对比度回退」（中英双语）。
- **新增门禁**：`verify:contrast` 里加三条——文字成员 token 被覆盖到 <3:1 必须回退、背景类覆盖不得被误判、`softened` 计数与 `applied` 记录正确。第一次写这条测试时用错了对象（拿锚点 `label-primary` 测，锚点本就不走覆盖路径），被门禁抓出来后改成文字组成员 `label-secondary`。
- **卡片状态可见**：`textureDecision` 随输出与 `presentationMeta` 下发，未启用底纹时卡片底部显示「底纹：未启用 · 想要就说「加个底纹」」。

踩坑与取证全过程见 `docs/report-chat-theme-gen-2026-11-26.md`。
## 0.6.25（发布汇总：全量审计整改批 A / B / C + 窄屏判定修正）

依据 `docs/audit-2026-11-26.md`（全量审计，82 → 86 分）逐条整改，另修一个**窄屏布局从未生效**的老问题。

### 批 A｜宿主契约 / 数据安全 / 无障碍

- **peer 走廊扩线**：`>=0.2.2-0 <0.3.0` → `>=0.1.2-rc.1 <0.2.0 || >=0.2.0-0 <0.3.0`。原走廊与宿主 0.2.1-alpha.1、0.1.7-rc.2 都不相交——宿主对不相交的插件是**静默禁用**（能装、不生效、零报错）。plugin_doctor 的 X1 由 FAIL 转 WARN。
- **读取侧截断不再静默**：存档超过 24 套自定义主题时，超出的 id 记进 `pref.droppedCustomIds`，面板顶部给一条可关闭提示。原先 `.slice(0, CUSTOM_MAX)` 无声截掉，重启即消失。
- **无障碍**：分区标题改 `<h3>`；胶囊组与主题卡组改 `role="radiogroup"` + `role="radio"` + `aria-checked`；按钮与色板最小点击区提到 24px（真机探针：小于 24px 的按钮 8 → **0**）；切主题后往 `aria-live` 播报「已切换到 X」。

### 批 B｜门禁与生命周期

- **!important 棘轮门**（新增 `scripts/verify-important.mjs`）：client.js 的 `!important` 数量不得高于基线（当前 77），只许降不许升——防「宿主加一条、插件加两条」的优先级军备竞赛升级。
- **locale 只走 `ctx.get()`**：原先直读 `ctx.locale`，未 inject 时会抛 `cannot get property "locale" without inject`（plugin_doctor K1 现为 PASS）。
- **全局资源回收**：window 的 error 监听挂 `ctx.effect`；debug 探针、底图去抖、快捷导航的定时器改为模块句柄并在卸载时清。
- **AI 生成端点加会话随机数**：服务端每次实例启动生成 24 字节随机数，`/api/gen-theme` 必须带匹配的 `x-zhuoer-nonce`。**有边界**：浏览器里同源脚本彼此无法隔离，它挡的是外部直连探测与误撞，不是同源恶意脚本——边界写进新的 `SECURITY.md`。
- **对比度台账 655 → 679 组**：新增硬边模式选中下划线（品牌色 60% 合成到 `bg-layer-1`）这一组。
- **字号表打宿主 asar 字节戳**：`verify:scale` 在本机宿主与戳不一致时提示重抽（只提示不判红，CI 无宿主属正常）。

### 批 C｜工程整洁

- `window.__zrSkin*` 三个全局改为模块作用域变量（同页别的脚本读不到也改不了）。
- `dev:sync` 改为**默认只预览**，真写要加 `--apply`（它覆盖的是你正在跑的插件目录）。
- 视觉门支持**每张图各自的视口**（采集目录放 `viewport.json`）；新增 `SECURITY.md`（端点边界、落盘清单、诊断开关、供应链）。

### 窄屏判定修正（顺带发现的老 bug）

原规则是 `@media (max-width:359px)`，判的是**视口**宽度；但面板活在宿主设置栏里——宿主设置弹层固定 800px、内容列约 559px，视口永远宽于 359px，所以那条规则**在真实宿主里从未生效**。改成 `ResizeObserver` 按面板自身宽度判定（窄于 360px 打 `data-zr-narrow`），并补采 360×780 视口下的窄屏视觉基线（323×2334）。

### 门禁

- `verify:all` 全绿；对比度台账 679 组；`!important` 棘轮 77；CSS 快照 65729 B ×2 逐字节一致；视觉基线 3 张（含窄屏）差异 0.000%；文案 155 条（中英成对）。

## 0.6.24（修复：打开自定义主题编辑器就抛 pref is not defined）

依据 `docs/audit-2026-11-26.md`（全量审计，82/100）逐条整改，分三批落地：

### 批 A（宿主契约 / 数据安全 / 无障碍）

- **peer 走廊扩线**：`>=0.2.2-0 <0.3.0` → `>=0.1.2-rc.1 <0.2.0 || >=0.2.0-0 <0.3.0`。原走廊与宿主 0.2.1-alpha.1、0.1.7-rc.2 都不相交——宿主对不相交的插件是**静默禁用**（能装、不生效、零报错）。plugin_doctor 的 X1 由 FAIL 转 WARN（只剩 0.0.1-rc.5 这条老线，属「支持到哪条线」的选择）。
- **读取侧截断不再静默**：存档超过 24 套自定义主题时，超出的 id 记进 `pref.droppedCustomIds`，面板顶部给一条可关闭提示（`panel.custom.dropped` / `droppedClose`）。原先 `.slice(0, CUSTOM_MAX)` 无声截掉，重启即消失。
- **无障碍**：分区标题由 `<div>` 改 `<h3>`（屏读可按标题跳转）；胶囊组与主题卡组改 `role="radiogroup"` + `role="radio"` + `aria-checked`；按钮与色板最小点击区提到 24px（真机探针：小于 24px 的按钮 8 → **0**）；切主题后往 `aria-live` 区播报「已切换到 X」（`.zp-sr` 视觉隐藏但屏读可见）。

### 批 B（门禁与生命周期）

- **!important 棘轮门**（新增 `scripts/verify-important.mjs`）：只许降不许升，防「宿主加一条、插件加两条」的优先级军备竞赛。当前基线 77。
- **locale 服务只走 `ctx.get()`**：原先还直读 `ctx.locale`，未 inject 时会抛 `cannot get property "locale" without inject`（plugin_doctor K1）。K1 现为 PASS。
- **全局资源回收**：window 的 error 监听改挂 `ctx.effect`；debug 晚探针与底图去抖定时器改为模块作用域句柄并在 disposer 里清；快捷导航的收起/闪烁定时器在组件卸载时清。
- **AI 生成端点加会话随机数**：服务端每次实例启动生成 24 字节随机数，`/api/gen-theme` 必须带匹配的 `x-zhuoer-nonce`（客户端先取 `/api/nonce`）。这是**有边界**的加固——浏览器里同源脚本彼此无法隔离，它挡的是外部直连探测与误撞，不是同源恶意脚本；边界写进新的 `SECURITY.md`。

### 批 C（工程整洁）

- `window.__zrSkin*` 三个全局改为模块作用域变量（同页别的脚本读不到也改不了）。
- `dev:sync` 改为**默认只预览**，要真写加 `--apply`（它覆盖的是你正在跑的插件目录）。
- 视觉门支持**每张图各自的视口**（采集目录放 `viewport.json`），窄屏基线可与宽屏并存。
- 新增 `SECURITY.md`：端点信任边界、本机落盘清单、诊断开关、依赖与供应链。

### 门禁变化

- 对比度台账 **655 → 679 组**：新增硬边模式选中下划线（品牌色 60% 合成到 `bg-layer-1`）这一组。
- 新增 `verify:important`（棘轮），已并入 `verify:all`。
- 文案 153 → **155 条**（新增 `panel.custom.dropped` / `droppedClose` / `panel.a11y.live`，中英成对）。
- CSS 快照与视觉基线已按本批重采（CSS 65729 B ×2；视觉 3 张，含 360×780 窄屏）。
- **窄屏判定改为按面板自身宽度**：`ResizeObserver` 量 `.zp-root`，窄于 360px 打 `data-zr-narrow`。原先那条 `@media (max-width:359px)` 在真实宿主里**从未生效**——面板活在宿主设置栏里，视口宽不代表面板宽（宿主设置弹层固定 800px、内容列约 559px，视口永远 > 359px；反过来把窗口拉窄时宿主自己又不渲染设置弹层）。

## 0.6.24（修复：打开自定义主题编辑器就抛 pref is not defined）

0.6.23 的「硬边强化」把一行全局开关放进了**自定义主题编辑器**，但那行是从面板里复制过来的，直接引用了面板作用域的 `pref` / `set`。编辑器里两者都不存在，于是「新建主题」或「编辑」一打开就抛 `ReferenceError: pref is not defined`，面板显示「主题面板渲染出错」。

- `sharp` 是全局偏好，不属于单条主题的 `draft`：改为编辑器**只读** `props.sharp`、把结果用 `props.onSharp` 交回面板写入（`set({ sharp })`），编辑器不碰 `pref`/`set`；
- 冒烟门补一处真实缺口：原来的点击探针只验「新建主题按钮点得动」，0.6.23 炸的是**随后打开的编辑器**——现在点完必须再渲染一次编辑器，并要求「第三方控件」那一行出现，否则判红。

## 0.6.23（发布汇总：设置面板改版 + 硬边强化 + 基线重采）

这批三件事，都是「看着能用、但用户真的会踩」的问题：

1. **设置面板改版**：分组节奏、主题卡预览与选中徽章、胶囊/滑杆/危险态的控件语言；顺手修掉两处**本来就存在**的对比度退化（说明文字 tertiary 压卡片底最低 4.29、报错行 label-error 最低 4.36）。
2. **硬边强化**（`data-zr-sharp`）：直角主题下第三方分段控件的圆角与描边压平、外框线保留；第二排按钮走语义 `[role=tablist]` 兜底；选中态从「靠底色」改成品牌色下划线（60% 不透明度）+ 600 字重——实测宿主任一表面层对容器的对比都只有 1.00–1.05，24 组无一达 3:1。
3. **基线重采与开发预览**：CSS 快照（60379 → 65214 B ×2，采集规则扩到全部插件 style）与视觉基线（559×1644）在真机 `dsh web` 里重采，两门从 advisory 恢复为真判；对比度台账扩到 655 组；另加 `npm run dev:sync`（保持 registry 安装也能预览源码改动）。

**为什么**：面板有 7 个分区，但分组之间只隔一条 1px 细线 + 16px 上边距，区标题（13px/600）和行标签（12px/tertiary）几乎同权；主题卡的预览只有一条灰杠，12 张卡在浅色下几乎同构。用户反馈「看不出一共有几块、也不知道主题卡点没点中」。

| 面 | 改动 |
|---|---|
| 分组 | .zp-sec 改 18px 上边距 + 18px 内边距（对称），区标题与说明拆成上下两行 |
| 主题卡 | 预览重做为「品牌竖条 + 底色 + 表面层 + 正文线」，选中态加 2px 品牌环 + 勾选徽章（非颜色第二信号） |
| 控件 | 胶囊组加轨道容器、选中填品牌色；滑杆自绘轨道/拇指并支持 --zp-pct 填充；危险按钮改幽灵底，待确认态用浅危险底 |
| 页头 | 拆行 + 状态点（.zp-hd-row / .zp-live） |
| 窄容器 | 行标签收窄为 4.8em，@media 359px 再降级 |

**两处对比度问题（改之前就是退化的，不是美化带来）**：

- 说明文字与提示语原本用 label-tertiary，压在设置卡片底上 24 态里 **11 态 < 4.5（最低 4.29）** → 改 label-secondary（两档底最低 4.53 / 4.67）。
- 报错行原本和普通说明共用同一 class。label-error 压卡片底最低 **4.36**（vintage-paper 深色），所以不加红色文本，改 is-warn：**字重 600 + 点线下划线**，颜色只用于装饰线。

**基线重采（真机运行时）**：CSS 快照与视觉基线都已按这一版重采，两门从 advisory 恢复为真判。

- 采集环境：临时 `dsh web` 实例（web profile 装本插件并覆盖当前构建），视口 1264×771，浅色/深色各一次；
- CSS 快照取 `id=dsh-zhuoer-theme-tokens` 的 style 与以 `.zp-root{` 开头的面板 style，按 DOM 顺序以换行拼接（两份各 60379 B；旧基线 60237 B）；
- 视觉基线截 `.zp-root` 元素（559×1644，旧图 559×1236——面板变高是内容增加所致）。

**门禁**：对比度门新增「设置面板文字面」一组（label-primary / label-secondary 压 settings-card-fill 与 button-elevated-fill、胶囊选中、危险待确认），从 487 组扩到 655 组；i18n 新增 panel.bg.opacityCap（中英成对）后为 153 条。

**硬边强化（第三方控件）**：直角主题下，左侧栏「任务 / 定时」这类分段控件仍露圆角与描边——那不是 token 的问题：

- 容器：`border-radius: var(--dsw-radius-sm, 8px) !important` + `box-shadow: inset 0 0 0 .5px`（那条 inset 就是「外框边框」）；
- 指示块 / 标签：`border-radius: 6px !important` + `border: .5px solid`（选中态那圈线）。

所以插件自带 !important、token 到不了。新增 `data-zr-sharp`（自带且已登记契约）：满足「形状滑块=直角（radius token ≤ 2px）」或面板里勾选「压平第三方插件的硬编码圆角与描边」时挂上，只在这一个属性下接管 `.dsh-st-*` 分段控件——圆角归 0、外框 inset 描边与指示块边框全去掉，选中态靠底色区分。圆角主题完全不受影响。

只压「控件自己」的圆角与边框，**容器外框线保留**（用户反馈要那条框）；并补一组语义选择器 `[role="tablist"]` / `[role="tab"]` / 其 `aria-hidden` 指示块——第二排「记录 / 任务」用的是通用 tabs 结构，靠类名只能压一半。

选中态可辨识度：宿主各层表面（`bg-layer-1/3/4`、`interactive-bg-hover-accent` 等）彼此对比只有 **1.00–1.05**，12 套主题 × 两态**全部低于 3:1**——所以「选中靠底色」这件事在任何主题下都不可靠。硬边模式下改为给指示块加一条 **2px 品牌色下划线**（brand-primary 对 layer-1 最低 3.85:1，过 UI 组件 3:1 门槛），选中标签再加 `font-weight:600` 作第二信号。用户反馈下划线太重，改为 **60% 不透明度的品牌色**（`color-mix(in srgb, brand 60%, transparent)`，只淡这条线、不动指示块底色）：对 layer-1 最低 2.09:1、平均 3.12:1，低于 UI 组件门槛——可辨识性由 600 字重承担。

CSS 快照基线随之重采（60379 B → 65177 B / 两份）：采集规则从「tokens + 面板」扩到「所有 `dsh-zhuoer-theme*` 前缀的 style + `.zp-root{` 面板」，把 fxCss 这一段也纳入守卫。

## 0.6.22（发布汇总：组件面 2.3 / 2.1 / 2.5，另两项有据降级）

按 `docs/plan-component-surface.md` 的口径（只用 token 与语义选择器，不用哈希类名）做完三项：

| 项 | 结果 |
|---|---|
| 2.3 弹层圆角 | `[role="dialog"]` → `radius-panel`、`[role="menu"]` → `radius-lg`、`[role="tooltip"]` → `radius-sm`，只改圆角 |
| 2.1 开关 | 轨道取 `radius-lg`、滑块 `border-radius:inherit`、160ms 过渡，reduced-motion 下关闭 |
| 2.5 焦点环 | 仅键盘语境（`html:not([data-input-modality="pointer"])`），颜色取 `brand-primary` |

两项按规划里的降级条款**不做**，理由已写回文档对应小节：

- **2.2 标签页指示条**：只有哈希类名可锚定（`aria-hidden` 会被图标复用），命中必须引入 M3；
- **2.4 按钮过渡**：宿主 411 个按钮样式块里 39 个自带 `opacity/color` 过渡，整条覆盖会把它们替换掉。

契约新增 `data-input-modality`（用途：焦点环接管的作用域判断；缺失后果：鼠标点击也会画出焦点环）。

## 0.6.21（发布汇总：对话宽度可控 + 组件面规划落盘）

本版只做两件事：把「对话正文宽度」从宿主的自我测量回路里解放出来（默认 920px，可填 640–1600），
以及把「组件面能设什么」写成可执行的规划（`docs/plan-component-surface.md`，未开工）。

**起因**：桌面端聊天正文明显比 web 端窄。查完宿主源码，根因是它自己的测量回路，不是插件：

```js
function publishWidths(container) {
  const column = container.offsetWidth              // 量的是「本身已被宽度约束」的元素
  target.style.setProperty('--dsh-conversation-column-width', column + 'px')
}
function resolveContentWidth(col, pref) {
  return Math.max(680, Math.min(col * 0.64, 920))   // col 被量成 641 时 → 卡在 680 下限
}
```

自我引用使宽度收敛到 680 附近（实测正文 683px），窗口再宽也不变。

**第二个坑**：拖动产生的是**内联** `--dsh-chat-user-width`，而清 `localStorage`（键 `dsh.conversation.contentWidth`）不会清内联；
于是出现「存储里没有键、正文仍是旧宽度」。判据必须同时看 `element.style.cssText`。

**做法**：面板「排版」加一行**对话宽度**输入框（默认 920px = 宿主自己的上限，窗口放不下时按 `calc(100vw - 560px)` 收窄）：

- 留空 = 自适应（存 0，完全不注入规则，交还宿主逻辑）；
- 填 640–1600 = 注入 `[style*="--dsh-conversation-column-width"]{--dsh-chat-user-width:max(640px,min(Npx,calc(var(--dsh-conversation-column-width,1024px) - 176px))) !important}`；
  上限跟着宿主自己的列宽变量走（`CONTENT_EDGE_BUDGET = 176`），下限用宿主的 `CONTENT_MIN = 640`；
- 只写一个自定义属性，**不动任何布局尺寸**；
- 附带自愈：宿主偏好键为空时，把残留的内联 `--dsh-chat-user-width` 摘掉（正是上面第二个坑）。

冒烟门新增断言：输入 900 → 存 900；输入 100 → 夹到 640；清空 → 回到 0。

## 0.6.20（发布汇总：三个只有在真机上才暴露的问题）

这一版没有新功能，三件事都是「门禁全绿但用户一点就出问题」的类型：

| 问题 | 表层现象 | 真实原因 |
|---|---|---|
| 桌面顶栏硬边 | 右上三个窗口按钮与顶栏之间有一条色阶断层 | 顶栏渐变把收敛点算在窗口第 100% 像素，而原生按钮区从右缘 −264px 就开始覆盖 |
| 新建主题点不动 | 点 + 号没有任何反应 | `CUSTOM_MAX` 被误插进 `readPref()` 内部，事件处理器里抛 `ReferenceError` |
| 删除无确认 | 单击即删，连底图一起清 | 缺两步确认 |

对应的三处结构性补救（都已进门禁）：

- `verify:css-snapshot` 的采集提醒改成如实描述「提醒项，不是判据」，避免把时间新误读成内容一致；
- `smoke-panel` 增加**点击探针**：渲染后真点一次「新建主题」，断言不抛错且存储新增一条（渲染绿 ≠ 按钮能用）；
- `smoke-panel` 增加**有状态 hook 垫片**，连续渲染两次验证删除的两步时序（首点不删、次点归零）。

### 删除自定义主题：两步确认

删除会同时清掉该主题绑定的底图（IndexedDB 记录），底图没备份就找不回来；原来单击即删，误触代价不可逆。
现在照抄「恢复默认设置」的定时撤销模式：

- 第 1 次点「删除」→ 按钮文案变「再点一次删除」、底色变实心错误色，**不删任何东西**；
- 3.5 秒内再点一次才真删；超时或切换主题自动撤销待确认态；
- 换主题时（`pref.theme` 变化）也复位，避免把上一个主题的确认带到下一个主题上。

同时把这条路径写进冒烟门：`smoke-panel` 现在会用有状态 hook 垫片渲染两次 SkinSettings，
断言「第 1 次点击后 customThemes 不变且文案变成确认态、第 2 次点击后归零」。
（渲染级冒烟只能证明组件不炸，证明不了「点两下才删」这种时序行为。）

### 「新建主题」点不动：CUSTOM_MAX 作用域错误 + 点击探针

**现象**：点设置页「新建主题」（+）没有任何反应，面板不弹编辑器。

**根因**：`CUSTOM_MAX` 被我误插在 `readPref()` 函数内部（缩进看着像模块级，实际作用域只在函数体内）。
`newCustom()` 引用它时抛 `ReferenceError: CUSTOM_MAX is not defined`，而 React 事件处理器里的异常不会冒泡到
面板边界，表现就是「点了没反应」。同一个错误还埋着三处：复制主题、导入 JSON、读取自定义主题列表。

**为什么门没抓到**：静态门只看文本，`verify:scale`/`themes`/`csssnap` 都碰不到运行时作用域；
`smoke-panel` 只**渲染**面板，从不触发事件。所以渲染绿、点击炸。

**修法**：把 `CUSTOM_MAX` 提到模块作用域（与 `SHADOWS`/`readPref` 同级）。

**结构性补救**：`smoke-panel` 增加一条点击探针 —— 渲染后真点一次「新建主题」，断言不抛错、
并断言存储里确实多出一条自定义主题。这一颗按钮串起 `writePref` → `emitChange` → `applyTokens` 整条链路，
是在不弹真窗口前提下能点的最重的一颗。

### 桌面顶栏与窗口按钮之间的硬边

0.6.19 之后的一处视觉修正，尚未发版。

**现象**：桌面端标题栏右侧三个窗口按钮（Windows 原生 `titleBarOverlay`）与顶栏之间有一条硬边。

**取证**：截图逐像素采样 —— 顶栏左侧 `#1f2126`、按钮区 `#15171c`、按钮区左缘 x=902 处一步跳变
`(26,28,33) → (21,23,28)`。而 `#15171c` 正是本套主题 `--dsw-specific-sidebar-fill` 的深色值：
宿主把「量到的侧栏色」通过 `windowsAppearance` IPC 推给原生按钮区。

**根因**：我们的顶栏是「左侧亮带 + 右端渐变收敛到按钮色」，收敛终点写在第 100% 像素；
但原生按钮区从窗口右缘往左约 264px 就开始覆盖了，渐变在 x=902 处还没收敛完，于是留缝。

**修法**：保留亮带，但把「收敛」提前完成并固化。形状改为：亮带 → 离右缘 560px 处开始过渡 →
320px 处完全等于按钮色 → 最后 320px 纯按钮色。320 > 264，覆盖边界落进纯色区，硬边消失；
亮带仍在，顶栏与侧栏的层次保住。`--zr-topbar-hold-px` 可调那段纯色宽度（更高 DPI 下按钮区变宽就调大）。

**第一次尝试的教训**：曾把顶栏整条刷成 sidebar-fill 消除硬边，缝确实没了，但顶栏与侧栏同色、层次也没了——
用「视觉上更差」换「没有缝」不成立。正确解是让过渡**在覆盖边界之前**完成，不是取消过渡。

## 0.6.19（发布汇总：字号缩放重构 + think 渐变 token）

按攒批纪律，字号缩放重构、think 渐变 token、两条门禁修正与本轮文档纠错一起收口到本版。

### 为什么把 body{zoom} 删了

0.6.18 的字号缩放用 body{zoom}。它一处生效、整体放大，代价是把**所有布局坐标**乘了一个系数；
而宿主的侧栏拖拽是拿 clientX 与列宽直接比较的。zoom 不等于 1 时：

- 命中判定错位 —— 鼠标压在右侧栏边线上，宿主认为指针在中栏分隔线上；
- 宽度写回错位 —— 偶尔抓住，拖动改变的却是**中栏**宽度。

用户实测「只有字号=默认时拖拽正常」，就是这条的判据。皮肤插件不该做任何几何变换，这一条现在是门禁：
verify:scale 里 body{zoom} 是禁止项。

### 字号现在走三条互不重叠的通路

| 通路 | 覆盖 |
|---|---|
| --dsw-font-* 的 px 按比例换算 | Markdown 标题、代码、表格等 token 驱动的文字 |
| --dsh-content-font-size(-secondary) / --dsh-content-font-delta(-secondary) 赋值 | 对话正文与行高（宿主自己就是用它算的） |
| 构建期抽出的 HOST_TEXT_RULES（553 条 [class*="_local"] → px） | 宿主界面文字（字面量 px 的那些：侧栏项、按钮、列表、设置项） |

第三条是被实测逼出来的：运行期遍历 document.styleSheets / adoptedStyleSheets / shadow root
在真实客户端里**一条 font-size 都读不到**（面板会显示「界面文字缩放未生效」），而宿主 CSS 里
明明有 1729 条 px 字号。所以改在构建期取事实：npm run gen:hosttext 扫 app.asar，
把 .<hash>_<local> 改写成 [class*="_local"]——hash 会变、local 名稳定，因此对宿主小版本升级有韧性。

### 新增两个渐变 token

--dsw-linear-gradient-think / --dsw-linear-think-select 宿主默认写死 #fff（浅）/ #151517（深），
与本套 12 个主题的底色对不上，思考块滚动时会出现一条色带。现已按每套主题的 bg-base / bg-layer-2
生成同色淡出渐变，12 套 × 2 态共 48 条，CSS 快照基线同步重采。

### 另外修掉的两个自造事故

- **设置面板一片空白**：面板反向补偿算式写成 Math.round(10000/scale)/10000，110% 档算出 0.0091，
  面板被缩到 0.9%。正确是 100/scale。
- **拖拽高亮条与边线不重合**：高亮条挂在 body 下，rect 已是 zoom 后的视觉像素，写 left/top 等于再乘一次 zoom，
  偏差 = 位置 × (zoom−1)，右侧能差上百像素。

## 0.6.17（发布汇总：多语言全量 + 三道新门；含 0.6.15 / 0.6.16 两批）

按仓库的攒批纪律，`0.6.15`、`0.6.16` 两条**只是批次，没有单独发布**，本版一次性收口。

**1）面板与编辑器的用户可见文案全部入词典（zh/en 各一套，词典 202 条）**：品牌位、外观头部、配色主题、
背景底图、编辑器抽屉（37 键）、风格预设与 AI 取色、底图来源与可见度、形状与字体、锚点分组名、
12 个预设名、JSON 导入导出浮层、错误兜底与图片告警、底部与构建行。非 `zh*` 一律回落英文。
裸中文棘轮基线 **200 → 104**（余下是有意保留的 `console` 日志与主题名数据表）。

**2）三道新门，都是为了让「假绿」不再可能**：

- `verify:panel`：Node 端最小宿主替身渲染设置面板，任何渲染期抛错即红（0.6.11 的 `t is not defined` 就是它该抓的），
  并做过接种测试（把 `const t = zrT` 改成 `t = null` ⇒ 退出码 1）；
- `verify:text`：面板渲染出的文案与属性存成 zh/en 快照逐条比对（版本号归一化），确定性；
- `verify:keys`：静态校验 `t('…')` 用到的键两侧齐全、占位符集合一致（`{n}` vs `{count}` 直接红），
  支持 `t('前缀.' + x)` 这类动态拼键按前缀成族校验。

**3）退役像素门**：实测同一状态连续两次截 `.zp-root`，光态互差 **2.301%**（暗态逐字节相同），
冻结动画、归零滚动后依旧不复现——一个不能自我复现的像素门，红了说明不了代码坏、绿了也说明不了代码好。
脚本保留供人工看图，`verify:all` 不再包含它；注入 CSS 仍由 `verify:csssnap` 逐字节把关（60,049 B）。

**4）发布前英文实测**：真宿主切宿主语言走了面板/编辑器/JSON 浮层全流程，据此修掉英文锚点标签被省略号截断的
排版 bug（网格轨道改 `minmax(4.6em,auto)` + 允许换行）。英文界面里剩下的中文只有 11 套主题名，符合决策 A1。

**English summary** — i18n rollout complete: every user-visible string in the settings panel and the
custom-theme editor resolves through a shared zh/en dictionary (202 keys), with non-`zh` locales falling
back to English. Three new deterministic gates replace the pixel baseline (which could not reproduce
itself: 2.301% between two captures of the same state): `verify:panel` renders the panel in Node,
`verify:text` snapshots the rendered copy, `verify:keys` enforces key and placeholder parity.

## 0.6.18（发布汇总：官方契约对齐 + 文档双语化）

本版**没有改客户端 UI 逻辑**（面板/编辑器代码与 0.6.17 一致），全是「让包符合官方契约」与「把文档补齐」：

**1）官方展示元数据**（`locale/*.json`）——官方要求插件交 `meta.title` / `meta.description` 配合导出的 `./icon`，
此前只有运行时 `loc.register()`，市场/插件页的展示名可能回落成包名。现在 `locale/{zh,en}.json` 就位，
`exports` 增加 `"./locale/*.json"`，`files` 收录；并新增 **`verify:locale`** 门禁（en 必存、`meta.title` 非空、
`exports`/`files` 齐全、图标 ≤256 KiB 且两处指向一致）。

**2）文档双语化**：新增 **`README.en.md`**（与中文版同结构、顶部互链），并把中文版按 0.6.17 的实际状态整体校对；
两版都加了 **3 张截图**（浅色面板 / 深色面板 / 编辑器，2x，取自空配置的一次性 profile，无个人信息），
用绝对 raw URL 引用，GitHub 与 npm 页面都能渲染。

**3）新增 `docs/official-requirements.md`**：官方硬要求（包契约 7 条 + 市场索引 schema）、本插件逐条合规证据、
以及自检工具的两个坑（位置参数会被忽略，须 `cd` 进仓库；`files` 按字面比较会误报 `./index.js`）。

**English summary** — release batch: ships the official display metadata (`locale/{zh,en}.json` plus the
`"./locale/*.json"` export and a new `verify:locale` gate), a full English README with three UI screenshots,
and `docs/official-requirements.md` recording the official hard requirements, our per-clause evidence, and two
pitfalls of the self-check CLI. No client UI behaviour changed since 0.6.17.

## 未发布（插件契约：展示元数据 locale/*.json）

官方要求插件交展示元数据：`locale/<lang>.json` 的 `meta.title` / `meta.description`，配合导出的 `./icon`。
此前只有运行时 `loc.register(ns, …)`，没有静态 locale 文件——市场生成器能扫到（有 `dsh.bundle`），
但展示名可能回落成包名。现在补齐：

- 新增 `locale/zh.json`、`locale/en.json`（`meta.title` = Zhuoer 主题 / Zhuoer Theme，含一句 description）；
- `package.json` 增加 `"./locale/*.json"` 导出并把 `locale` 收进 `files`；
- 新增 **`verify:locale`** 门禁：en 必须存在、每个 locale 文件 `meta.title` 非空、`exports`/`files` 两处声明齐全、
  `./icon` 指向包内文件且 ≤256 KiB、`icon` 字段与导出指向同一文件。

## 未发布（文档：双语 README）

README 本身也要多语言：新增 **README.en.md**（与中文版同结构同步维护），两版顶部互相链接。
顺带把中文版按 0.6.17 实际状态整体校对：版本与安装示例、`src/` 五片、门禁表补 `verify:release`、
计数改 104 / 130；并把已作废的「视觉基线怎么采」整段换成「为什么没有像素基线了」。
英文版同样收录这些更正，并新增 Multilingual / Why there is no pixel baseline 两节。

## 未发布（发布前英文实测补记）

**按承诺把英文界面完整走了一遍**（真宿主、宿主语言切到 English 再切回）：设置导航显示
`Zhuoer theme`；面板 6 段标题与说明、footer 与构建行全英文；编辑器 6 段标题/说明、8 个锚点标签、
12 个预设名（含插值 title `Glassmorphism · radius 2 · DM Sans`）、底部 `Cancel` / `Save`；
JSON 导出与导入浮层的标题、说明、`aria`、按钮全部英文。

**测出一个真 bug 并修掉**：英文锚点标签在固定 `4.6em` 的网格轨道里被省略号截断
（截图里是 `Brand pri…` / `Brand se…`）。改成 `minmax(4.6em,auto)` + 允许换行（`max-width:6.8em`），
实测每个标签 `scrollWidth == clientWidth`、`Brand secondary` 占 82px 折两行且不裁切。
中文侧不受影响（标签短，仍是一行）。

**残留中文只有主题名**：对 `.zp-root` 做文本节点与属性扫描，英文界面里剩下的 11 条全是主题名
（`Zhuoer 原版红` / `灯塔 · Beacon` …），符合决策 A1「主题名不译」。

注入 CSS 因这条样式改动而重采：两态各 **60,049 B**，`verify:csssnap` 逐字节一致。
临时 profile 已删、实例已停、宿主语言已确认回到 `zh-CN`。

## 0.6.16（P1c 批次二：预设/AI/底图/形状字体 42 键；新增 verify:keys 词典门）

**第二批 42 键入词典**：风格预设（含预设按钮 title 里的插值 `{label} · 直角/圆角 {radius} · {body}`）、
AI 与取色（输入框 aria 与 placeholder、生成中的状态文案、预览提示 `「{label}」`、丢弃计数
`（丢弃 {n} 个不认识的 key）`、填入/丢弃按钮）、底图（来源四选一、预览 alt、两条存储提示、
可见度 aria）、形状与字体（圆角五档、正文/聊天字体、`跟随 {theme}`）。

**英文侧在真宿主里验过**：切到 English 后读出 `Style presets` / `AI & color picking` /
`Background image` / `Shape & fonts`、`Choose image…` / `Generate`、预设 title
`玻璃拟态 · radius 2 · DM Sans`（预设名本身按决策 A1 不译），随后把宿主语言切回中文
（已确认 `<html lang="zh-CN">`）。

**新增 `verify:keys` 词典门（静态）**：文案门 `verify:text` 只能看到「渲染出来的面板」，
编辑器抽屉、错误提示这类**要交互才出现**的文案根本进不了快照——键漏了、占位符写错了，两道门都不会红。
新门扫源码里的 `t('…')`，对 zh/en 两套词典：缺键即红，同名键**占位符集合必须一致**即红
（`{n}` 写成 `{count}` 这种事故直接拦下），词条没用到的只提示。当前：用到 131 键 / zh 134 / en 134，
3 条未使用（`rail.anchorLabel`、`panel.bg.sourceRow`、`panel.bg.styleRow`）。

**还剩下的中文**：锚点行标签（底色/文字/边框/品牌主色…）与预设名来自 `10-themes.js` 的数据表，
属于 P3（主题名不译、说明译）的范畴，本轮没动。

**English summary** — batch 2 (42 keys): style presets, AI generation, background image and shape/font
sections now resolve via the dictionary, including interpolated preset tooltips; English verified live
in a real host with the language switched both ways. Adds `verify:keys`: a static dictionary gate that
fails on missing keys and on placeholder mismatch between zh and en — the text snapshot cannot see the
editor drawer, so without it a broken key would ship silently.

## 0.6.15（P1c 批次一：编辑器抽屉 37 键；发现像素门不可复现，换成文案门）

**编辑器抽屉整段入词典**（37 键，zh/en 各一套）：标题/关闭按钮与 title、各段标题与说明、
锚点行的取色器与十六进制 aria、对比度「偏低」、克隆值还原的三条 title、AI 生成与取色两条流程的
按钮与错误、底图来源与可见度、圆角与字体的行标签、底部「保存 / 取消 / 放弃改动 / 继续编辑」。
分区标题本身也本地化了（en 下设置导航显示 `Zhuoer theme`）。

**这次两种语言都真验过**：中文侧与 0.6.14 的渲染**逐条相同**（131 条文案与属性，唯一差异是版本号
那一行）；英文侧在临时 profile 里把宿主语言切成 English，实测读出 `Edit colors` / `Color anchors` /
`Cancel` / `Save` / `Theme name` / `Already the cloned theme value`，随后把语言切回中文
（已确认 `<html lang="zh-CN">` 还原）。

**一个更重要的发现：像素门在这个环境里不可复现。** 为了给 0.6.15 重采基线，我在同一实例里
**连续两次**截 `.zp-root`（同一状态、无代码改动）：光态互差 **2.301%**（61,624 vs 61,130 字节），
暗态却逐字节相同。加上冻结动画（`transition:none;animation:none`）、把祖先滚动条归零，光态依旧不复现。
结论：这个像素门红了说明不了代码坏、绿了也说明不了代码好——它给的是安全错觉。

于是把它从 `verify:all` 里**摘掉**（脚本保留，需要时手动跑），换成确定性的
**`verify:text` 文案门**：在 Node 里渲染面板，把 131 条文案与属性存成 zh/en 两份快照逐条比对，
版本号归一化。同一输入必然同一输出，这才是能挡住「改文案改坏」的机器判据。
`verify:csssnap`（注入 CSS 逐字节）留在链上：本轮重采后仍是 **60,004 B 逐字节一致**。

**English summary** — batch 1 of the i18n rollout: the custom-theme editor (37 keys) and the settings
section label now resolve via the shared dictionary; Chinese rendering is unchanged (131 strings/attrs
identical, only the version line moved) and English was verified live by switching the host locale
both ways. Also retires the pixel baseline from `verify:all`: two consecutive captures of the same
state differed by 2.301% in light mode (dark was byte-identical), so the gate could not discriminate a
regression; it is replaced by a deterministic `verify:text` snapshot gate (zh + en) while
`verify:csssnap` keeps covering the injected CSS byte-for-byte.

## 0.6.14（面板冒烟门 + 外观/配色 20 条入词典）

**新增一道真能抓到「面板渲染时炸」的门：`verify:panel`。** 0.6.11 那个
`t is not defined` 的教训是：静态门（语法、版本、资产、对比度）全绿，视觉门在比旧图，
而错误只在**渲染的那一刻**抛出。0.6.13 的修法解决了症状，没解决「下次还会被骗」。

`scripts/smoke-panel.mjs` 在 Node 里搭一套最小宿主替身（假 `window`/`document`/
`localStorage` + 假 `require('react')`：真实 `createElement` 语义 + 单遍 hook 垫片，
含 `props.children`、`Component.isReactComponent`），加载构建出的 `client.js`，调
`apply(ctx)` 收下 `settings.section` 的渲染函数，**把面板真的走一遍**（当前 35 个组件，
必须出现 `SkinSettings`，否则门自己判红——不做「注册了就算过」的假绿）。

**这道门做过接种测试**：把 `const t = zrT` 改成 `const t = null` 重建，门退出码 1；
还原后退出码 0。证明它不是空跑。

**外观头部 + 配色主题 20 条文案入词典**（`panel.header.*` 3 条、`panel.theme.*` 17 条，zh/en 各一套）。
`modes` 由静态数组改成函数，渲染时取词；棘轮基线收紧 **168 → 150**（面板 118 → 100）。

**「中文渲染逐字未变」这次是机器判的，不是目测。** 桌面端 GUI 拿不到访问令牌，于是给 `verify:panel`
加了 `--dump` 模式：把 0.6.13 与 0.6.14 两版 bundle 各渲染一遍，导出面板里**所有文本节点与属性**
（`title`/`aria-label`/`placeholder`/`alt`），逐条比对 —— **131 条完全相同**（版本号归一化）。
这比「整窗截图 0.000%」更贴题：变的只是取词方式（字面量 → `t()`），文案本身一个不差。

**顺带发现旧基线的口径是错的，已改。** 旧基线是**整窗截图**（1264×771）。为了重采，我起了个临时
profile 实例装上本插件，同一视口再截，光态差异 **4.714%** —— 差异全在左侧会话列表（不同实例的会话
历史不同），面板本身一模一样。也就是说整窗基线把「场景内容」焊进了基线，换台机器重采会假红。
现在基线改为**面板本体**（`.zp-root`，559×1236，两态），CSS 基线同时改为
「插件注入的 3 个 style 块按 DOM 序拼接」，两者都可稳定复现；重采后两态都是 **0.000%**、
CSS **逐字节一致（60,004 B）**，且不再有陈旧告警。

**English summary** — adds `verify:panel`: a Node-side smoke gate that renders the settings
panel through a minimal host/React shim and fails on any render-time error (mutation-tested:
`t = null` ⇒ exit 1). Appearance header + color-theme sections (20 strings) now resolve via the
shared dictionary; bare-Chinese ratchet baseline 168 → 150. Text equality is machine-checked:
the 0.6.13 and 0.6.14 bundles render **131 identical strings/attributes**. The old whole-window
pixel baseline was scene-coupled (4.714% diff came from the sidebar session list, not the panel),
so baselines are now panel-only (`.zp-root`, both modes) and re-captured: 0.000% / byte-identical CSS.

## 0.6.13（修 0.6.11 的面板报错，请务必升级）

**0.6.11 / 0.6.12 的设置面板会直接显示「重试 / 刷新页面」** —— 面板里调了 `t()`，但 0.6.10 只在
轨道那个闭包里定义了 `t`，factory 层没有。`ReferenceError` 被 `PanelBoundary` 兜住，于是整块
面板变成错误兜底页。0.6.11 已发到 npm，**这个版本不要用**。

**为什么当时没发现（这段比结论重要）**：`verify:visual` 与 `verify:csssnap` 比的是已经落盘的
`visual/current/` 与 `visual/css-current/`，而我在改完代码后**没有重新采集**。文件没变，门当然
0.000%——那不是「渲染没变」，是「没有新渲染可比」。这次补了两件事：

1. `05-i18n.js` 里补 factory 层 `const t = zrT`（面板与轨道共用）；
2. 两道门加**陈旧告警**：采集时间早于 `src/` 最新改动时打印 `WARN 采集比源码旧（源码新约 N 分钟）`，
   明确写出「这次结论只对采集那一刻成立」。

**这次的验证是真采集**：修好后重新打开面板（确认 `重试` 消失、`浅色` 等控件回来），再抓两态：
`verify:visual` **0.000%**、`verify:csssnap` **逐字节一致**——也就是说 P0 与品牌位、背景底图两段
抽取确实没有改动任何渲染结果。棘轮基线同时收紧 **188 → 168**（面板 118 条）。

**English summary** — hotfix: 0.6.11/0.6.12 crashed the settings panel (`t` was only defined in the
rail closure, so the panel threw and hit the error boundary). Fixed with a factory-level `const t = zrT`;
both visual gates now WARN when the captured artifacts are older than `src/`, so a stale capture can no
longer masquerade as a pass. Re-captured from a live panel: pixels 0.000%, injected CSS byte-identical.

## 0.6.11
**P1 试点：设置面板「品牌位」段落完成抽取**，作为后续 130 条的模板。

- 12 条文案搬进 `05-i18n.js`（`panel.brand.*`，zh/en 各一套）：段标题/说明、开关、图片行、
  选图/换图、预览 alt、移除、两条 hint；
- 面板里改为 `t('panel.brand.…')`，**中文渲染逐字不变**——由 `verify:visual` 0.000% 与
  `verify:csssnap` 逐字节一致证明，两次都是机器判的；
- 裸中文棘轮基线收紧：合计 **200 → 188**（面板 150 → 138）。

**English summary** — P1 pilot: the panel's “brand slot” section (12 strings) now resolves through
the shared dictionary; Chinese rendering is byte-identical (visual 0.000%, CSS snapshot equal),
and the bare-Chinese ratchet baseline drops from 200 to 188.

## 0.6.10
多语言第一步（规划见 `docs/i18n-plan.md`，决策 A1 / B1 已定）。

**P0 完成**：新增 `src/05-i18n.js` 作为词典与语言状态的**唯一真源**。原先 `DICT` 埋在
`30-quicknav` 的闭包里，设置面板根本取不到——面板 150 条中文只能硬编码，根因就是位置错了。
现在 `I18N` / `zrLang()` / `zrT()` / `zrLangFromHost()` / `zrRegisterLocale()` 都在模块级，
轨道改用共享词典（`const t = zrT` 别名，调用点一个字没改）。**验收**：5 个分片构建、
`verify:visual` 0.000%、`verify:csssnap` 逐字节一致——文案与样式都没动。

**`verify:i18n` 棘轮门**：还没抽完就把判据设成「零中文」会红一整周，门会被关掉；所以按
「每个文件的裸中文字面量条数」记基线（当前合计 **200**：`20-tokens-and-panel` 150、
`10-themes` 39、`30-quicknav` 11），**只许减少，多一条就红**。反例验证过：注入一条裸中文
→ `ADDED src/10-themes.js：39 → 40`、exit 1；删掉 → PASS。

**English summary** — i18n step 1: a single shared dictionary shard (`src/05-i18n.js`) now backs
both the settings panel and the sidebar rail, plus a ratchet gate that fails when bare Chinese
literals increase (baseline 200). Rail copy and injected CSS are byte-identical to 0.6.9.

## 0.6.9
**CSS 快照门 `verify:csssnap`**：把插件实际注入宿主的 CSS 文本当基线**逐字节**比。

为什么补它（截图门补不上的三个洞）：

1. 底图、品牌位这两条路径要外部素材才生效，像素基线盖不到；文本基线只要状态能复现就盖得到；
2. `applyTokens` 的 DOM 半边一旦拆，最直接的问题就是「发出去的声明变了」——它会直接报
   `首个差异在偏移 48458` 加两侧上下文，比盯 15% 像素差好定位；
3. 它同时就是 backlog 第 1 条的判据（拆完 token 必须逐 token 一致）。

**采集**：在宿主界面把 `__zrCss` 标记的样式（token 覆盖 + @font-face）、`zp-` 面板样式、
以及 `adoptedStyleSheets` 拼起来落盘成 `plugin-<mode>.css`，两态各一份（各 60,539 B）。

**验证过三遍**，不是写完就宣布可用：

- 同一构建两次独立采集 → `逐字节一致`（可复现）；
- 把 `.zp-sec` 的 `gap` 12px→14px、重建再采 → **FAIL，首个差异在偏移 48458**，上下文直接指出那一处；
- 改回 12px 再采 → PASS。

没有 `visual/css-current/` 时 SKIP（CI 里没有鉴权界面），`--strict` 才硬判。

## 0.6.8
**applyTokens 的纯 CSS 半边抽出来了**（backlog 第 1 条的一部分）。

移出三个只在拼字符串、不碰 `document` 的构造器：

| 构造器 | 管什么 | 入参 |
|---|---|---|
| `extraCssFor()` | 宿主菜单表面色 + Markdown 代码块定向修正 | 无（常量） |
| `brandCssFor(pref)` | 品牌位：内部节点置透明 + 给 `<svg>` 铺背景图 | `pref` |
| `bgCssFor(o)` | 主题底图：蒙层色跟随明暗、`_mainPanel::before`、显示开关 | `bgUrl/bgOpacity/bgStyle/tokens/scheme` |

`applyTokens` 里净移出 **53 行**（被 3 行调用替掉，约 589 → 539），文件总行数 2214 → 2227
（多出来的是构造器上的说明注释）。剩下的仍是注入 / `MutationObserver` / `dispose` 那半边——
**刻意没动**，理由是它在历史上出过两次事故（0.3.3 界面冻结、0.4.1 字号只缩放正文）。

**证明到什么程度，如实写**：

- 通过：`verify:all` 全绿；`verify:visual` 基线 0.000%；真机断言 `document.adoptedStyleSheets`
  里 `--dsw-specific-menu` 规则仍在（这条最容易在抽 `extraCssFor` 时丢）。
- **没通过**：底图与品牌位这两条路径本会话里跑不出来（没设底图；自动化点「品牌位」开关没生效），
  所以它们的输出只有「代码原样搬移 + 调用点传同一批值」这个静态保证，没有真机对照。

## 0.6.7

**视觉回归门 `verify:visual` 落地** —— backlog 第 2 条（也是第 1 条 `applyTokens` 拆分的前置）
终于有机器判据了。

- `scripts/verify-visual.mjs`：**零依赖**自己解 PNG（`zlib.inflateSync` + 五种 filter 还原），
  逐像素比单通道差（容差 8），任一图差异 >0.10% 判红；尺寸不一致直接判红（视口/布局变了）。
- 基线 `contracts/visual-baseline/`：设置页明/暗各一张整屏（1264×771），`manifest.json` 记视口、
  容差、每张的 sha256。
- 没有 `visual/current/` 时 **SKIP（退出码 0）**，不把 CI 弄红；要硬判用 `--strict`。
- 采集三步写进 README；`--capture` 负责把截图提升为基线并重写 manifest。

**反例验证过三遍**（不是写完就宣布可用）：

1. 同一构建重采集 → 0.000% PASS（说明截图可复现）；
2. `.zp-sec` 的 `gap` 12px→14px、重采集 → **5.19% / 5.69% FAIL**（2px 就能抓到）；
3. 改回 12px、重采集 → 0.000% PASS。

**没做满**：原判据要 6–8 张（编辑器抽屉 / JSON 弹层 / 主题卡特写），当前只有 2 张；
采集要逐屏操作真实界面，已把步骤写进 README，后续按需补。

## 0.6.6

**设置页左侧分区图标做出来了 —— 而且之前那条「做不到」的结论是错的。**

真正机制是**槽**，不是字段。宿主渲染导航行时调用
`renderSlot('settings.section.icon', { size, active }, { only: row.id, fallback: 齿轮 })`，
所以插件要做的是往 `settings.section.icon` 槽注册一份贡献，且**注册 id 必须等于分区 id**
（我们的是 `zhuoer-theme`）。0.6.2 那次给 `register()` 塞 `icon:` 属于机制用错——
字段被丢弃，看到的就是内置齿轮兜底。

这次是**打开真实界面看的**，不是推断：

- 变更前该行图标节点：`<span data-slot="settings.section.icon"><svg><use href="#dsw-icon-settings-outline-medium"/></svg></span>`
- 变更后：`<span data-slot="settings.section.icon"><img src="/dsh-zhuoer-theme/assets/logo/zhuoer.svg" width="16" height="16"></span>`
- 视觉：导航行出现深灰底红 Z，与「插件」页那一格、市场卡片同源

`contracts/host-contract.json` 同步纠正：新增 `positives: settings.section.icon-slot`（槽机制成立，
附真机 DOM 证据），原 negative 收窄成「`register()` 的 `icon` 字段无效」。**这三件事互不通用**：
包清单 `icon`（插件页）、`settings.section.icon` 槽（设置页导航行）、`register()` 的 `icon` 字段（无效）。

## 0.6.5

把 0.6.4 学到的两件事变成机器可查——不然下次还是靠记性。

**`verify:host` 扩成三类检查**：

1. 原有「代码 → 契约」：类名片段 / 属性对账；
2. 新增「契约 → 代码」的 **id 片段**：`#dsh-wordmark-badge-clip` 一旦从代码里消失，品牌位会
   静默失效，而原对账发现不了（代码里没有 `class*=` 就无话可说）；
3. 新增 **包清单图标三件套**：`package.json` 的 `icon`、`files` 含该文件、`exports["./icon"]`，
   外加文件真实存在且是 `.svg`。这类字段写漏**不报错、只少一个图标**，靠记性守不住。

**做了反例验证**：把 `package.json` 的 `icon` 字段删掉再跑 → 门变红（`ctrl_exit=1`，报
`MANIFEST package.json 缺 "icon"`），恢复后转绿。门不是写完就当能用。

**契约补一条 `positives`**：`package.json.icon` → 插件页图标（verdict: true，附同族四人组证据），
同时把 `negatives` 里那条收窄成「**slot 注册对象**的 icon」——两件事混着看，正是 0.6.2 那次误判的来源。

**backlog 记两条已结项**：插件页图标（含残留：设置页导航行仍做不到）、`.git` 元数据事故。

## 0.6.4

**插件页图标**：设置 → 插件 列表里那一格，之前是宿主给的默认蓝色图标，现在用本插件自己的
深灰底红 Z。

做法照的是本机**已验证可用**的同族插件，不是猜的 —— dsh-chronicle / dsh-pet /
dsh-rightbar-quicknav / dsh-theme-palette 四个都是同一套写法：

- 根目录放 `icon.svg`
- `package.json` 里有 `"icon": "./icon.svg"`
- `files` 与 `exports`（`"./icon"`）里各留一条

**我上一版说错了**：「插件管理器自己的图标，不读本插件声明的任何字段」——那是没查就下结论。
宿主确实读包清单的 `icon` 字段。**两件事不要混**：包清单的 `icon`（插件列表用，本条已修）
vs slot 注册对象里的 `icon`（设置页左侧导航行，"宿主直接丢弃"那条结论仍然成立）。

生效需要**重启宿主**：包清单元数据在插件加载时读一次。

**stat 缓存第二次咬人**：这次 0.6.3→0.6.4 又是等长改写，`src/00-core.js` 被 `git add -A` 漏掉，
`verify:release` 报 HEAD 里还是 0.6.3，而我又在它失败之后照旧 push 了（脚本没 `set -e`），
补了一次 `touch` + `git add --renormalize` 的修正。固化的做法从这条起：**提交前一律
`git add -A && git add --renormalize .`**，且门禁命令输出重定向后必须单独看 `exit`。

## 0.6.3

仓库自身的健壮性，跟主题渲染无关，但跟「这个仓还能不能用」有关。

**事故**：这台机器上 `.git` 顶层元数据（`HEAD`/`config`/`index`/`logs`/`hooks`）被清空，
两次，症状都是 `fatal: not a git repository`，而 `objects`/`refs` 完好、历史没丢。
第一次手工重建花了很久，第二次又从头来了一遍——所以这次把它做成工具。

**新增 `scripts/git-doctor.mjs`**：诊断 + `--fix` 一键修复（只重建元数据，不碰
`objects`/`refs`，不会丢提交）。已挂进 `verify:all` 的**第一道**，这样元数据一坏，
报错就是一句人话，而不是从某个门禁的堆栈里猜。

**归因没有定论，如实记在 `docs/git-integrity.md`**：已排除本仓脚本（canary 逐命令验过）、
OneDrive（不覆盖 `E:\Documents`）、git 全局钩子；最强嫌疑是火绒安全的主动防御回滚
（受损时间点与它的日志目录 mtime 重合），但火绒日志读不到、USN 日志要管理员，
所以只当「嫌疑」记录，不写成原因。

**顺带又踩了一次 stat 缓存**：这次的 0.6.2→0.6.3 是等长改写，`git add -A` 里
`src/00-core.js` 的改动被 stat 缓存吞掉（提交里仍是 0.6.2），是 `verify:release` 抓住的。
更糟的是我第一次跑它时用 `| tail -2` 把退出码吃掉了，所以先推了错误提交，随即补了一次修正。
教训：门禁命令**不要接管道后再看退出码**（或用 `PIPESTATUS`）。

## 0.6.2

市场卡片图标 + 设置页分区图标，都用 `zhuoer.svg` 那一枚（深灰底 + 红色 Z）。

**市场卡片图标**：`assets/icon-180.png`（180×180，2.6 KB），主榜条目的 `icon:` 字段指向
`raw.githubusercontent.com/.../main/assets/icon-180.png`。主榜要求的是 **GitHub 托管的位图**，
所以 SVG 不能直接用，必须栅格化一次。

**怎么栅格化的**（记一笔，因为本机没有可用的转换器）：`magick`/`rsvg-convert`/`inkscape`
都没有，`sharp` 没装，`cairosvg` 缺 libcairo。最后用 agent 浏览器在页面里建 canvas、
`drawImage` 画 SVG、`toDataURL` 导出——**不走截图**。截图那版（`ego_screenshot`）会把
agent 光标叠进图里，实拍确认过，所以弃用。

**设置页图标：试过，不通（实测，不是待验证）。** 给 `settings.section` 的注册对象加
`icon: '/dsh-zhuoer-theme/assets/logo/zhuoer.svg'` 并重启，设置页左侧「Zhuoer 主题」仍显示宿主
**默认齿轮**（和「通用设置」同一个图标），页面上也没把那个路径当字符串印出来——两个事实合起
来看，宿主是**直接丢弃这个字段**，不是「类型不对所以渲染成文本」。

那行已经删了，只留注释挡住后来人。想让红色 Z 出现在设置页导航里只剩两条路：(a) 宿主支持
分区图标（要上游加）；(b) 用 CSS 命中那一行 DOM——但 `dsh web` 有鉴权，我打不开也拿不到真实
节点，靠猜选择器不干。

**另一处也不是我能改的**：内置插件列表里本插件那行是默认蓝色图标，那是插件管理器自己的
图标，不读本插件声明的任何字段。

## 0.6.1

品牌位补上「主题自带」这一档：0.6.0 里开关打开但没选图是空转，现在**开 = 用自带的卓尔标**（深灰底 +
红色 Z 的方标，`assets/logo/zhuoer.svg`，走插件自己的资源路由），上传图片则覆盖它，「移除」回落到自带。

顺带把 0.6.0 的 panel 文案改准：原来写「还没选图，启用也不会生效」，现在语义变了，写「用主题自带 logo
（选图则用你的）」。

**注意：自带 logo 走宿主资源路由，新增目录要重启 DSH 才生效**（客户端那份改动刷新即可，上传的图片是
data URL 也不受影响）。这条是老坑，README 的资源段里已经写着。

## 0.6.0

新功能：**品牌位**——把左上角那枚 deepseek HARNESS 徽标换成自己的图，设置页可开关、可上传、可移除。

**为什么只能这么做。** 那枚徽标在宿主里是一个内联 `<svg>`：鲸鱼图标是 `path`、「HARNESS」白底牌是
`rect`、牌子里 7 个字母是 `<g clipPath="url(#dsh-wordmark-badge-clip)">` 里的 `path`。SVG 子节点只认
`fill` / `stroke`，不认 `background`，也无法往里塞文字——所以「只换 HARNESS 那几个字」做不到，
能做的只有整枚替换：把内部节点 `opacity:0`，再给 `<svg>` 这个 **HTML 盒子**铺 `background-image`。

**默认关闭。** 打开且已选图才生效；关了立刻回退宿主原生。理由是这是 DeepSeek 的官方标识——
个人换无所谓，但让所有装插件的人跟着变不该是默认行为。

**图片处理。** 选图后压到最长边 512px、存 PNG（换掉的 logo 多是透明底，转 JPEG 会糊成一块），
写进 localStorage 而不是 IndexedDB——这张图比底图小两个数量级，没必要动用索引库。

**已知代价。** 宿主一旦改掉 `#dsh-wordmark-badge-clip` 这个 id，替换会**静默失效**（不报错，只是变回
原生徽标）。已在 `contracts/host-contract.json` 的 `idFragments` 里登记；注意 `verify:host` 目前
只扫 class 片段与属性，**id 尚未被门禁强制**，所以这条登记是文档而不是闸门。

## 0.5.9

backlog 四条的收口。两条落成代码，一条落成门禁，一条量清后决定不做。

**新增刻度门 `verify:cssgrid`。** 0.5.8 把字号与间距收敛到刻度是一次性手改，下次谁写个
`gap:7px` 没有任何东西会拦。现在把规则写成门：字号 ∈ {11,12,13,15,18,20}、
圆角 ∈ {0,2,3,4,6,8,10,12,14,16,999}、间距 ≥4px 必须是偶数。实测 151 个值全部合规
（改前 32 处不合规，收敛到 13 处真·离格，其余是 6/10/14/22 这类成规模的 2px 值）。

间距的判定刻意用 **2px 网格而不是 4px**：这个面板的设计语言本来就是 2px
（6/10/14/22/26 成规模出现且视觉成立），硬套 4px 要重排 32 处、收益只有数字好看。
门禁的作用是拦住「随手写个 9px」，不是重塑设计。

**对比度门从「过线」升级成「不许退步」。** 原来只判「是否 ≥ 4.5:1」——
某主题卡在 4.51 时，下次调色碰一下就越界，门禁要到那时才发现。现在每次测量都记进
`contracts/contrast-baseline.json`（187 组），门禁比对台账，任一组比上次低 0.01 以上就红。
`npm run contrast:update` 才更新台账（自己给自己降标准要走明示路径）。

**`applyTokens` 再抽两个纯函数**：`applyElevations`（阴影三档）、`importantDecls`
（!important 声明串）。632 → 589 行。剩下的 450 行是 CSS 文本构建 + shadow root 注入 +
`MutationObserver` 生命周期，与运行时状态耦合，**没拆**——理由与判据见 `docs/backlog.md` 第 1 条。

**字体体积做了实测，结论是不裁。** 4.63 MB 里中文字形子集占 3.70 MB（80%），
20 个西文文件占 0.93 MB。逐个核对过：没有死文件——西文家族分别被 `MONO_STACK`、
主题字体表（beacon→Atkinson、dash 聊天→Fraunces）、12 套风格预设和自定义主题的字体选择器引用。
唯一能再减的方向是中文子集再压，但需要构建期字体工具链，会打破「零构建、纯单文件 ESM」这个前提。
数据与理由写进 `docs/backlog.md` 第 4 条。

## 0.5.8

三轮 backlog 的收口。这一版没有新功能，全是「该做的清理」，外加一处文案错误。

**弹层焦点管理统一。** 编辑器早就有「打开即聚焦 / Tab 在面板内循环 / Esc 关闭 / 关闭后
归还焦点」这套行为，JSON 导入导出弹层一直漏着——它有 `role="dialog"` 和 `aria-modal`，
但 Tab 键会直接跑到背后的设置页上，Esc 也不响应。现在抽成 `useModalA11y`，
编辑器与 JSON 弹层共用一份实现；JSON 弹层同时抽成独立组件 `JsonModal`（hook 必须无条件
调用，内联在 SkinSettings 里做不到）。

**刻度收敛。** 字号从 `11.5/12.5` 收到 `12`（类型刻度固定为 11/12/13/15/18/20）；
间距收到 4px 网格：`gap 5→4`、`gap 7→8`、`padding 7→8`、`padding 9→8`、
`padding-top 18→16`、`radius 7→8`。残留的 1/2/3px 是光学微调，故意保留。

**`applyTokens` 抽出 `applySurfaceFills`。** 侧栏/顶栏/窗口按钮区/导轨/外框这五条
表面填充是纯函数（只读 tokens、只写 tokens），埋在 632 行的 `applyTokens` 中间既难读
也没法单测。抽出来 27 行，行为逐 token 不变（`npm test` 35 项全绿作证）。
剩下 600 行仍是 DOM 与阴影 CSS 注入，与生命周期耦合，**没做**——理由写进仓库里的 `docs/backlog.md` 第 1 条
（该目录不打进 npm 包，看这段话时请到 GitHub 上找），不在这里假装做完了。

**文案纠错。** JSON 弹层的提示写着「不含派生出的 202 个 token」，实际是 222 个。

## 0.5.7

仅文档：补一条实测到的安装陷阱。

0.5.6 发布后实测：`npmjs` 的 `latest` 已是 0.5.6，而 **npmmirror（淘宝镜像）仍显示 0.5.5**，
此时 `dsh plugin add dsh-zhuoer-theme@latest` 会因为「latest 就是 0.5.5」而拒绝安装 0.5.6。
这不是 pnpm 缓存，是镜像同步滞后。

- README 的安装段补上：默认 registry 是 npmmirror 时，镜像同步滞后期间需要显式指定
  `--registry=https://registry.npmjs.org/`。

## 0.5.6

一次深度审计后的收口。审计方法是**在真实运行实例上打 HTTP 探测**（而不是只读代码），
因此发现了一个 P0：主题自带底图从未真正工作过。

### P0 · 主题底图全部 404

客户端请求 21 个 `/dsh-zhuoer-theme/assets/bg/bg-*.webp`，而服务端只注册了
`/dsh-zhuoer-theme/assets/<id>-dark.webp` —— 那是 0.4.0 清理死资产时**已经删掉**的文件名。
`assets/bg/` 从未被注册过任何路由。实测：字体 200（走的是另一条注册路径），底图 404。

- `index.js` 改为按 `ASSET_DIRS` 契约逐目录注册（启动时扫目录，有多少注册多少），
  契约同时是 `scripts/verify-assets.mjs` 的解析来源；
- 删掉那 11 条指向已删文件的死路由；
- `bg-verify` 探针改查 `[class*="_centerCol"]::before`（底图实际挂载点），
  此前查的是 `body::before` —— 永远查不到，所以底图坏了也看不出问题。

### P0 复盘：门禁的盲区

底图 404 能进仓库，恰恰因为**没有任何一道门会问「客户端要的 URL，服务端给了吗」**。
客户端引用与服务端注册各自都"看起来对"，两边命名从来没对过。

- 新增 `scripts/verify-assets.mjs`（`npm run verify:assets`，已接进 `verify:all`）：
  客户端引用 ↔ 服务端目录契约 ↔ 磁盘文件，三方对账；
- 这道门刻意不用正则字面量（写门脚本时反斜杠在写入阶段被吃掉，脚本自己先语法错误），
  全部改成手写字符扫描。

### P1

- **prompt 不再落盘**：此前每次 AI 请求都把 `gen-request.json` 写盘，其中 `url` 带着用户输入原文
  （实测文件内容含 `?prompt=hi`）。现在只在 `DSH_ZHUOER_DEBUG=1` 时写，且只写元数据
  （路径、是否有 prompt、长度），不含 prompt 本身。
- **AI 提示补上 success 锚点**：提示词要 7 个 key，而 `ANCHOR_GROUPS` 是 8 组 ——
  AI 生成的主题永远没有成功色。现在要求 8 个 key，与编辑器可见的锚点一致。
- **两处全 DOM 扫描纳入 zrDebug**：0.4.0 只 gate 了 `styleSheets` 与 late-probe，
  shadow-root 注入的 `querySelectorAll("*")` 与逐元素 `getComputedStyle` 仍在每次 apply 跑。
- **README 数字对齐**：锚点 6 → 8 组（补品牌次色、成功两组）；功能表补「编辑配色页」一行。

### P2

- **npm 包瘦身**：`themes.mjs` 只在开发期用（运行时用 client.js 里的内联副本），却被打进包。
  移出 `files` 后 tarball 5.1 MB → 4.85 MB，文件数 53 → 52。
- **面板字号刻度化**：10px / 10.5px / 11.5px 三档并到 11px / 12px（hex 值、占比、主题 id、
  分区副标题、提示与错误文案）——10px 下中文笔画糊，而这些恰恰是需要读准的数值。

## 0.5.5

仅文档：**让 npm 页面上的安装说明与仓库一致**。

0.5.4 的包内 README 还是「裸包名」写法。实测发版后一小段时间里，pnpm 的包元数据缓存会把裸包名解析成上一版
（0.5.3 发布后 `dsh plugin add dsh-zhuoer-theme` 装到 0.5.1），这正是上一轮排查过的问题。

- 安装命令改为 `dsh plugin --profile <profile> add dsh-zhuoer-theme@latest`，并给出固定版本 `@x.y.z` 的写法；
- 一条说明解释缓存行为与两种写法为何都能绕开它；
- GitHub 安装的 tag 示例刷成当前发布版。

无代码改动，`client.js` 除 `PVERSION` 外与 0.5.4 相同。

## 0.5.4

发版预检：把「同长度编辑被 git stat 缓存吞掉」这一类事故变成机械门禁。

两次发版栽在同一处（0.3.7、0.5.3）：版本号 `0.3.6→0.3.7` / `0.5.1→0.5.3` 长度相同，文件 mtime 又没变，
git 认为文件未修改，`git add -A` 静默跳过；`git status` 也随之显示干净。本地所有门禁读的是工作区，所以全绿；
CI 才在「tag 与 package.json 一致」这步报错（`tag=0.5.3 package=0.5.1`）。

- 新增 `scripts/verify-release-clean.mjs`（`npm run verify:release`）：逐个跟踪文件比对内容 sha256 与 `HEAD:<path>`，
  不看 stat；另查未跟踪文件、以及版本三元组（HEAD `package.json` / HEAD `PVERSION` / 产物 `client.js`）与工作区一致，
  CI 里还核对 `GITHUB_REF_NAME` 的 tag。
- 接入 `publish.yml` 的 `Preflight (workspace == HEAD)` 步骤（在 tag 校验与门禁之前）。
- README 发布流程补上这一步。

自证方式（本轮实跑）：把 `README.md` 里「安装」改成「装安」（同字节长度），再用 `touch -r` 把 mtime 还原；
`git status` 显示干净，`verify:release` 判红并指名 `README.md`。还原后门禁恢复绿。

## 0.5.3

「编辑配色 / 自定义主题」页重构。两位专家（UI 设计 + 前端）各自审了一遍，交叉后按「会丢东西 → 读不懂 → 不好看」排序修。

### 行为：先别丢用户的工作

- **取消不再留下宿主浅色**：编辑期间「填入」会调 `onSwitchToLight`，那是真把宿主 preference 写成 light；
  原来取消只重置本地 state，深色下编辑一次再取消，整个应用停在浅色。保存同样还原宿主明暗。
- **Esc 不再吞掉中文输入法**：加 `isComposing` 守卫，在「名称」框按 Esc 取消候选词不会关掉编辑器。
- **未保存改动要确认**：× / Esc / 取消 都走同一个 `requestClose()`；有改动时底栏变成「继续编辑 / 放弃改动」，
  不再一点就静默丢弃（同一面板里「恢复默认」却要两步确认，风险处理原本是倒挂的）。
- **hex 输入框可以逐字敲了**：原来受控值只在完整 `#rrggbb` 时才提交，输入中途一律不合法 → 每次按键被回弹，
  实际只剩「选中单个字符替换」能用。现在有本地缓冲，失焦/合法时提交，非法态标出但不覆盖原值。
- **两个弹层互斥**：编辑器与 JSON 导入导出不再同时打开（两个 `aria-modal` 叠加会让 Tab 行为打架）。
- **错误边界可重试**：面板崩溃后不再只有「刷新页面」，加了「重试」按钮并 `console.error` 留栈。
- **预设改为替换语义**：先套带 dark 表的预设、再套不带 dark 表的预设时，旧深色锚点会继续支配深色态；
  现在 `light`/`dark` 整套替换，并清掉 `dark`。
- **一次操作只 apply 一次**：预设/AI/取色原本 `commit()` 之后又显式 `onPreview()`，每次跑两遍 applyTokens，已合并。

### 视觉与信息架构

- **分区**：外观 / 配色锚点 / 风格预设 / 形状与字体 / AI 与取色 / 底图。原来 22 个块平铺、零标题。
- **主任务上移**：8 个锚点色原来排在第 20 屏之后（前面是名称、预设、AI、取色、底图、字体），现在紧跟外观。
- **头尾吸顶/吸底**：抽屉 352px、内容常态 1000px+，原来滚到色板就看不到标题、× 与保存。
- **锚点行对齐表单**：标签列从 58px/secondary 改成 4.6em/tertiary，与上面的 `Row` 同一左边缘、同一档色。
- **「继承值」与「我改过的值」分开**：已覆盖的行标签提亮加底色，↺ 未改时置灰不可点（原来 8 个 ↺ 常亮，点了没反应）。
- **对比度不只靠颜色**：低于 4.5 时文字追加「偏低」并 `aria-live=polite`。
- **阴影改走主题 elevation**：原来写死 `rgba(0,0,0,.5)`，是全 CSS 段唯一硬编码色，浅色主题下压出一圈黑边。
- **可访问性**：hex/取色器/名称/风格描述都补了 `aria-label`；↺ 的可访问名从「↺」改成「恢复<锚点>为克隆主题的值」；
  × / ↺ / 原生色块 / 预设补 `:focus-visible`；打开聚焦「名称」而不是 ×；Tab 在焦点跑到穿透区后会被收回面板内。
- **AI 结果可读**：色块标出对应锚点名、错误改用 `.zp-ed-err` + `role=alert`；描述框补可访问名。
- **派生加 memo**：名称每敲一个字不再重算 222 token。

### 刻意没做

- **没有拆成六片**（editor-model / panel-kit / theme-editor）：方案已写在专家回报里，但动 `applyTokens`（632 行）
  与面板 418 行的拆分需要同时改 `build.mjs`、`sync-themes` 的所有权边界与三个抠代码的脚本，风险大于本次收益。
- **JSON 弹层仍缺焦点管理**：它现在与编辑器互斥，但自身还没有 Tab 环与 Esc；属于下一轮小改。
- **面板层字号/间距刻度只统一了编辑器抽屉**：`PANEL_CSS` 里 10/10.5/11/11.5 等档位仍在，整站归一会牵动主题卡与设置面板。

## 0.5.2

AI 生成主题时**用模型给的名称预填「名称」框**。

服务端 system 提示里一直写着「格式：{"label":"主题名",...}」，模型也确实返回了 label——
但编辑器只把它显示在预览摘要里（「xxx」…），从没写回 draft，所以名称框始终停在「自定义 N」。
这次把这条链路接通，并补了两件小事：

- `cleanAiLabel()`：清洗模型偶尔带的引号 / 书名号 / 序号 / 结尾标点，截到 12 字；
  模型没给 label 时退回用户描述的前 12 个字，仍比「自定义 3」有信息量。
- **只在用户没自己命名时采用建议名**（当前值匹配 `自定义 N` 或为空才覆盖），
  避免把已经手输的名字冲掉。
- 提示词补一句：label 用 4–10 个汉字概括风格气质，不要引号/编号/标点/「主题」二字。

### 同一版附带：明暗三态与宿主「外观」双向同步

宿主「通用设置 → 外观」和本页「模式」写的是同一个 preference 字段，但两条方向此前不对称：

- **本页 → 宿主**可用：`writeHostMode()` 走 `theme.setTheme()`，宿主那边会跟着变。
- **宿主 → 本页坏了**：`theme/change` 订阅只做了 `emitChange()`（面板重渲染），
  既没把三态镜像回本地 `mode`（于是 `resolveScheme` 仍按旧的 light/dark 覆盖宿主偏好），
  也没重算 token（`overrideTokens` 写的是两槽定值，宿主换槽只是换了槽，画面不动）。
  表现就是「宿主切深色，本页模式显示变了但主题不变」。

修法：订阅回调里先镜像 `mode`、再 `applyTokens()` 重算，最后才通知面板；
订阅建立时做一次启动对齐（纠正旧存档里两端不一致的情况）；
`writeHostMode()` 成功后预置 `hostPrefSeen`，避免自己的回灌被当成外部改动再跑一轮。

### 同一版附带：README 整体重写

旧 README 停在 0.4.x 之前的状态：写「222 token 其中 151 跟随锚点」却没提 12 套预设、
把 AI 生成标成「规划稿，未实现」、安装版本停在 `^0.4.1`、门禁清单只有两道。
这次按现状重写（231 行）：功能一览、11 套主题的深色画布与强调色（从 `themes.mjs` 实测取值）、
明暗双向同步与 `mute-sync` 逃生阀、源码分片与 `sync:themes` 工作流、9 道门禁逐条说明、
发布流程、隐私说明，以及「已知边界与刻意不做」（CJK 拆包、阴影刻度、真机确认）。

同时给 `docs/ai-theme-plan.md` 补了一行状态说明：它已实现，不是规划稿；迭代差异以 CHANGELOG 为准。

## 0.5.1

修我上一版引入的回归：**界面字号只放大主栏对话正文**。

0.4.1 里我把 `body{zoom}` 换成了「缩放 `--dsw-font-*` 的 px」，理由写的是
「zoom 会放大 getBoundingClientRect 的坐标系、让右侧轨道错位」——那是静态推断，没有实测。
实际后果是：`--dsw-font-*` 只是对话正文用的 shorthand token，宿主侧栏 / 按钮 / 面板的文字尺寸另有来源，
于是只有正文变大，其余不动。**这是把「整体缩放」换成了「局部缩放」，方向就错了。**

- 恢复 `body{zoom}` 作为唯一的字号缩放手段（比例、间距、边框一起变）。
- 删除按 `--dsw-font-*` 改写 px 的实现，避免与 zoom 叠加成双重放大。
- 新增 `scripts/verify-scale.mjs` 并接进 `verify:all`：全局缩放规则缺失、或又出现字体 token 的
  px 改写，都会当场红。0.4.1 那次改动通过了当时全部门禁，所以这次补的是「门」而不是只补代码。

## 0.5.0

把 0.4.1 结尾列出的三项逐条处理，其中一项经实测后判定「不该做」。

### 形状语言扩展到 9 套主题（P2-3）

SHAPES 此前只有 crt（终端直角）与 beacon（高对比边线）两个条目，其余 9 套拿宿主默认刻度。
现在按主题身份给圆角档：absolutely 全直角 0px、phosphor 2–8px、manuscript 2–16px、
rose 8–32px、miami 6–28px，其余按「终端 / 纸张 / 软色」三类归位。只动 --dsw-radius-*，不碰配色。

### 阴影数据并回 themes.mjs（技术债）

原来 SHADOWS 是 client 里手写的一份表，与 themes.mjs 的 --dsw-elevation-* 并存：阴影有两个真源，
自定义主题还查不到（那条已在 0.4.0 修）。现在 themes.mjs 每套主题带 shadow 字段，
sync:themes 一并生成 const SHADOWS；11 套值逐条比对 diff = 0，但字面量已变生成物，手改会被 --check 判红。

### CJK 字体拆包：尝试后实测收益不足，未采用

按 GB2312 一级字表（3755 字）把三支中文字体拆成 common / rare：

| 字体 | 原大小 | common | rare | 首屏省下 |
|---|---|---|---|---|
| noto-sans-sc | 1,207,784 | 1,067,796（3882 字） | 142,228 | 11.6% |
| noto-serif-sc | 1,612,184 | 1,409,180（3882 字） | 207,784 | 12.6% |
| zhuoer-kai-sc | 882,336 | 882,176（3923 字） | 1,000（3 字） | 0.02% |

原因：这些字体本就是只含约 4,400 字的子集，一级字表已覆盖其中 88%；再拆只能省一成，
却要为 common 子集内联约 2.2 万字符的 unicode-range（两份 × 三字体），
并把「按需下载一次」变成「可能两次下载」。楷体更极端：拆出去只有 3 个字。
结论：不做。真正影响首屏的是「默认链路里不放衬线中文字体」，它已经只在用户选 serif 时触发。

## 0.4.1

审计第二批收尾：上一条「刻意没做」之外，把剩余的 P2 逐条清掉。

- **预览不再丢主题服务**（P2-6）：编辑器 / 取色器 / 滑块此前调 `applyTokens(null, …)`，
  `overrideTokens` 拿不到服务、抛错被吞，编辑期间只剩 CSS 兜底层。现在模块级缓存了宿主主题服务，
  预览与正式路径走同一条。
- **预览按帧合并**（P1-2 的另一半）：取色器拖动、滑块、颜色输入每个事件都会触发完整 apply，
  现在用 `requestAnimationFrame` 合并成每帧至多一次。
- **@font-face 单独一张表**：4.6 MB 字体声明不再跟着 token 表每次重新解析。
- **extra 改用 adoptedStyleSheets**（P2-4）：菜单 / 代码块的定向修正在文档样式表之后求值，
  不再靠「每 200ms 把自己 appendChild 到末尾」的竞态。
- **字号缩放不再用 `body{zoom}`**（P2-9）：zoom 会连 `getBoundingClientRect` 的坐标系一起放大，
  右侧快捷导航那种按 px 绝对定位的面板会错位；改为直接缩放 `--dsw-font-*` 的 px 值。
- **卡片圆角基准改为派生**（P2-2）：从 `--dsw-radius-panel` 取基准再乘缩放，crt 这类直角主题
  不会再拿到 28px 卡片。
- **版本门收紧**（P2-7 另一半）：只认「被引号包住的三段式」版本字符串，并且先剥掉块注释
  ——再宽一点就会把 SVG path 里的 `s5.4.7` 当版本号（实测误报）。
- 文档行号漂移修正：coverage-report 里对 client.js 的硬编码行号改为不提行号。

## 0.4.0

按一次前端审计（11 套主题 × 两态 + 12 套预设的 WCAG 全量计算 + 运行时日志反查）修的口径，
三批一起发：先止血、再体验、最后拆结构。

### P1 · 止血

- **诊断探针真正关闭**。0.3.5 只关了 4 处循环，`document.styleSheets` 全表正则、8 秒后的
  late-probe（全 DOM + 逐元素 `getComputedStyle`）仍在每次 apply 跑；日志实录 297 次 apply
  ≈ 1,780 条写盘。现在 `report()` 默认早退，两处重扫描也挂上 `zrDebug()`。
- **阴影取错键**：`SHADOWS[pref.theme]` 对自定义主题恒为 undefined，整段阴影覆盖被跳过，
  manuscript 深色 panel 阴影因此偏重 8.3×。改为按克隆来源取（`effTheme`）。
- **彩色底上的文字**：新增 `pickOnColor` / `ensureReadableOn`（在 `#region derive` 内，可被
  无头脚本抠出验证）。预设 12 套 × 两态的按钮文字从 1.25–4.02:1 提到 ≥4.5:1；强调色写入后
  再收口一次。新增 `scripts/verify-contrast.mjs` 并接入 `verify:all`，覆盖内置 11 套、
  预设 12 套、提示级与 success 语义色。
- 提示级文字（tertiary / caption / dimmed）与 `state-success-primary` 在 57 处达不到 4.5:1，
  已按各主题底色抬到达标（themes.mjs 改完 `sync:themes` 生成）。

### P2 · 体验与资产

- 样式表**只在内容变化时重写**（此前每次 apply 都重赋 26–45 KB，等于整表重新解析）。
- MutationObserver 与 `data-zr-state` 只在启用底图时工作（此前无条件挂在 body 全子树）。
- 自定义主题编辑器与 JSON 弹层补上模态语义：`aria-modal`、打开即聚焦、Tab 在面板内循环、
  Escape 关闭、关闭后焦点归还。
- 设置面板加错误边界（此前损坏的 JSON 或派生失败会把整块设置页拖黑）。
- 删除 31 个未被引用的 `assets/*.webp`（451 KB；0.3.5 起客户端只用 `assets/bg/`）。
- `QUICKNAV_VERSION` 并入 `PVERSION`：0.3.9 那个独立常量逃过了 `verify-version`
  （门只认三位 patch），控制台打出的版本与 package.json 对不上。

### 结构 · 源码分片 + 构建

- `client.js` 现在是**产物**：`src/00-core.js` / `10-themes.js`（sync-themes 生成）/
  `20-tokens-and-panel.js` / `30-quicknav.js` 由 `build.mjs` 按文件名顺序拼接。
  不引入打包器：运行时仍必须是单文件（合并请求下 `import.meta.url` 不可靠），
  分片只服务维护。
- 新增 `verify:build` 门：client.js 必须等于分片重新拼接的结果，直接改产物会红。
- `sync:themes` 改为写入 `src/10-themes.js` 并顺带构建。

### 刻意没做

- **阴影数据并回 themes.mjs**：需要为 11 套主题重新定一套 shadow 刻度（现有 `SHADOWS` 与
  themes.mjs 原值本就两套），属于数据设计而非清理；取错键的 bug 已在本版修掉，合并留待单独一轮。
- **CJK 字体加 `unicode-range`**：每支中文字体目前是**单个** woff2（整段 CJK），
  `unicode-range` 只有在按区间拆成多文件、让浏览器按需下载时才有意义；不拆分等于无效属性。
  真正能省的是把衬线中文字体从默认链路里摘掉（它本来就按使用触发下载）。

## 0.3.7

- **发版改走 CI 的 OIDC 可信发布**（`.github/workflows/publish.yml`）。
  原因：本机默认 registry 是 npmmirror 只读镜像、npm 侧的 token 也早已失效，
  每次发版都要人工网页 2FA，且 CLI 发布拿不到 provenance 证明。
  现在打 tag 即触发：校验 tag 与 package.json 版本一致、tag 必须落在默认分支历史上、
  跑完门禁后由 GitHub OIDC 直接向 npm 发布（带 provenance），再补 GitHub Release。
- `package.json` 增加 `publishConfig`（固定 registry.npmjs.org、access=public），
  避免本机默认镜像导致发错地方。
- README 增加 npm 安装写法。

## 0.3.6

- **两个本地端点加来源校验**（`index.js`）。`/api/report` 与 `/api/gen-theme` 此前接受任意来源请求：
  报告端点可被灌日志，生成端点可被本机任意网页触发模型调用（花的是用户额度）。
  现在要求自定义头 `x-zhuoer-client: 1`（跨站请求要先过预检，宿主的 webServer 不应答），
  同源请求若头被中间层剥掉，再用 Referer/Origin 的 host 比对兜底。客户端两处 fetch 已同步带头。
- **定时器与观察器纳入生命周期**（`client.js`）。那个监视 `document.body` 子树的 MutationObserver
  和 200ms 去抖定时器此前从不释放，插件卸载/HMR 之后仍在跑；宿主 `theme/change` 合并重算用的
  `setTimeout` 同理。现在都挂在 effect 的清理函数里断开。
- **加 `npm test` 与版本一致性门**（`scripts/verify-version.mjs`）。`verify:all` 现在第一步就校验
  `package.json` 与 `client.js` 的 `PVERSION` 相等、且没有 `0.1.xxx` 残留字样。

## 0.3.5

- 底图从 `client.js` 里的 3 行 base64（764 KB）改为 `assets/bg/*.webp`（21 张，329 KB），
  客户端体积 988 KB → 551 KB。**宿主的插件资源路由只服务启动时已存在的文件，升级后必须重启才显示底图。**
- 全局 `*{…!important}`（230 个自定义属性对全 DOM 每个元素各算一遍）改为 `html,body` +
  只命中「style 里显式写了这些变量」的元素。
- 每次 apply 都会跑的 4 轮全文档 DOM 遍历（含逐元素 `getComputedStyle`、扫 `styleSheets`）
  挂上 `zrDebug()` 总闸，默认关闭；排障时 `localStorage['dsh-zhuoer-theme:debug']='1'`。
- 版本号三处漂移（`0.1.101` / `0.3.9` / `0.3.4`）收敛为单一 `PVERSION`。
- `peerDependencies` 与 `engines.dsh` 统一为 `>=0.2.2-0 <0.3.0`，与 `dsh.compatibility.dsh` 一致。
- `dsh.disclosure` 改成真实端点与真实留存（原先把另一个插件的 Gateway 与目录写了进来）。
- README 安装示例里的 `link:` 路径指向 `dsh-zhuoer-panel`（另一个仓），改为本仓。

## 0.3.4

- 修复 0.3.3 引入的**同步死循环**：`theme.overrideTokens()` 自己会 emit `theme/change`，
  无条件 `emitChange()` 造成 `apply → overrideTokens → theme/change → emitChange → apply`，
  表现为启动极卡、设置页点不动、整窗卡死。
- `theme/change` 订阅改为「按偏好值去重 + 只注册一次 + 异步合并」，并加逃生阀
  `localStorage['dsh-zhuoer-theme:mute-sync']='1'`。

## 0.3.3

- 配色主题页的「模式」三态与宿主偏好双向同步（顺序改为 浅色 / 深色 / 跟随系统）。
- **这版引入了上面的死循环，请勿回退到此版本。**

## 0.3.2

- 自定义主题抽屉的标题不再压住桌面端标题栏的「应用 / 编辑」菜单：
  `html[data-windows-titlebar]` 下用 `--dsh-windows-titlebar-height` 下移。

## 0.3.1

- 中文字体改名 `OC Sans SC`/`OC Serif SC` → `Zhuoer Sans SC`/`Zhuoer Serif SC`，新增 `Zhuoer Kai SC`。
- 自选字体补 generic 与中文回退（此前中文会落到系统雅黑/宋体）。
