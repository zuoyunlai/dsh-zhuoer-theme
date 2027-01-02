# 工程与门禁

这份文档是从 README 里搬出来的**工程细节**：门禁清单、宿主契约、目录结构与发版流程。
读者对象是改这个仓的人，不是装这个插件的人——使用说明见 [README](../README.md) 与 [Wiki](https://github.com/zuoyunlai/dsh-zhuoer-theme/wiki)。

> 这些内容原本在 README 尾部。搬出来是因为 README 的首要读者是**来装插件的人**，
> 而门禁表占了整整 87 行；把它留在首屏等于让访客先读过一遍 CI。

## 门禁与验证

```bash
npm test              # verify:all + 派生纯函数无头测试
npm run verify:all    # 下列门禁一次跑完
npm run coverage      # token 覆盖率与「刻意不跟锚点」的豁免清单
```

| 门 | 检查什么 |
|---|---|
| `verify:build` | `client.js` 与 `src/` 分片按 `build.mjs` 同一管道（拼接 + 剥注释 + 裁字符串外的行尾空白）重新生成的结果**逐字节相等** |
| `verify:version` | `PVERSION`、`package.json`、带引号的三段式版本字符串一致（先剥块注释，避免把 SVG path 里的 `s5.4.7` 当版本号） |
| `verify:contrast` | 内置 12 套 × 两态的正文/提示/success/错误色 × 两档底与按钮前景色 ≥ 4.5:1，另含设置面板文字面；12 套预设走真实 `buildCustomTokens` 复算；台账 681 组只升不降 |
| `verify:texture` | **纹理对比度门**：底纹按真实规则（可见度 × 0.7、线稿 `lighten`）叠到每套主题底色上逐像素合成，取最不利分位，判「底色本已达标却被纹理压破 4.5:1」（绝对地板）与「相对侵蚀 > 40%」（兜底，0.6.44 从 10% 放宽：纹理可见本身必然侵蚀，原预算成立只因纹理根本没画上去）；换图或改底色未重测（sha256 / 底色不符）即红。合成在 `scripts/measure-texture.mjs`（浏览器 canvas，仓库零依赖解不了 WebP），门禁只读 `contracts/texture-luminance.json` 复算 |
| `gen:hosttext` | 从 `app.asar` 重抽宿主类名 → 字号表（`src/15-host-text.js`）。宿主升级后跑一次；不跑只是部分字号对不上，不会坏交互 |
| `verify:scale` | 字号缩放只许动文字尺寸：**禁止 `body{zoom}`**（会让宿主侧栏拖拽命中错位），要求 `--dsw-font-*` 的 px 缩放与 `--dsh-content-font-*` 赋值同时存在 |
| `verify:important` | **优先级棘轮门**：client.js 里的 `!important` 数量不得高于基线（`contracts/important-baseline.json`，当前 124）。宿主加一条、插件就得加两条——这条门让军备竞赛不再升级 |
| `verify:themes` | 内联副本与真源逐 token 相等、两档 token 集合齐全、对比度达标 |
| `verify:host` | 宿主选择器与契约对账，另查两类「静默失效」：契约登记的 id 片段是否还在代码里、`package.json` 的插件图标三件套（`icon` / `files` / `exports`）是否齐全 |
| `verify:data-dirs` | **数据目录声明门**：`package.json` 的 `dsh.dataDirs` 声明 ↔ `index.js` 的真实落盘布局**双向**对账——新增一个用户数据文件却没进 `include` 白名单即红（它会静默不进备份）、目录名漂移即红（备份工具照旧路径去收，收回来是空目录还不报错）；另按 `dsh-data-dirs` 协议核对：§5.13 保留路径（`profiles` 等，命中即整条声明作废）、`id` 全树唯一、`label` 必须含 `en`。为什么要有：声明是静态元数据，与代码是两处独立信息，天然会漂；真源是 `index.js` 导出的 `DATA_DIRS_CONTRACT`，门只对账、不复述 |
| `verify:drift` | **宿主漂移门**：把契约里 37 个类名片段 + 1 个 id 片段 + 5 条状态联动信号（投影键 / 插槽名 / 标准 props）对**本机 `app.asar`** 做子串匹配（DSH 用 `class*=`，必须子串）。基线外缺失即红——DSH 给类名改名时，那一片样式会**静默消失**（不报错、界面只是少一块），`verify:host` 两边名字都在、查不出这个。状态联动信号按「调用形态」匹配（`useProjection(`key`)`，三种引号都试），裸键名不算命中——它在宿主里到处都有，等于没检查。没有本机宿主时 SKIP（CI 正常），`--asar <path>` 指定其他安装 |
| `verify:shortcut` | **快捷键默认键位门**：我们的 `ZR_SHORTCUT_DEFAULTS` 不得与宿主任何命令的默认键位在**同一 profile** 上重叠，也不得落在官方保留区（primary+KeyC/V/X/Z/Y/Q/H/A 等），Web 端还要过 `isWebBindingAllowed`。为什么必须有：官方对重叠默认键位**硬失败**，插件条目 failed → **整个应用白屏**（2026-11-30 实测踩过）。占用表来自 `contracts/host-shortcuts.json`（真机 `ctx.shortcuts.catalog` 快照）+ 静态枚举并集；快照过期时提示重采 |
| `verify:host-fixture` | **宿主夹具门**（手动，**不在 `verify:all`**）：用 CDP 在真机 DOM 上断言主题强依赖的 6 条关键类名片段还在，并统计其余片段与属性的命中数。先断言 `data-zr-base` 已挂载——在没有装本插件的 profile 上跑会**假绿**（宿主类名自始至终都在）。要找的不一致是「`asar` 里还有、渲染出来没有」。零 npm 依赖（Node 内置 WebSocket）；没有 `--url` 时 SKIP 退出 0，用法见 `docs/backlog.md` 第 8 条 |
| `verify:market` | **市场索引门**：按官方 schema 校验 `market/index.json`（LocalizedText 必含 `en`、精确 SemVer、`source.type`、`engines.dsh`），并与本仓 `package.json` 交叉对账 |
| `verify:locale` | **展示元数据门**：`locale/*.json` 的 `meta.title` 非空、`en` 必存、`exports`/`files` 齐全、`./icon` ≤256 KiB 且与 `icon` 字段指向一致 |
| `verify:keys` | **词典门**（静态）：源码里 `t('…')` 用到的键必须在 zh/en 都存在，且同名键占位符集合一致；缺键或 `{n}`/`{count}` 不一致即红。审的是「渲染不到」的文案（抽屉、错误、ARIA） |
| `verify:text` | **文案门**（确定性）：Node 端渲染面板，把 361 条文案与属性（`title`/`aria-label`/`placeholder`/`alt`）与 `contracts/text-snapshot/{zh,en}.json` 逐条比对，版本号归一化。改文案要配 `--update`，否则红 |
| `verify:visual` | 面板截图像素比对（**仍不在 `verify:all`**）：同状态连续两次截 `.zp-root` 在光态下互差 2.3%，无法复现的像素门等于安全错觉。0.6.43 起改成**真机基线**（`contracts/visual-baseline/`，深/浅 559×2757、窄 323×666），用途是「改版前后对照」与裁 docs 图，不是自动门 |
| `verify:csssnap` | 把插件**实际注入**的 CSS 文本与 `contracts/css-snapshot/` 逐字节比对；差异会报出首个偏移与上下文。没有 `visual/css-current/` 时 SKIP，`--strict` 才硬判。**注意：这是运行时快照，基线里混着采集当时的偏好状态（来源 theme↔none 就差 4 条规则），所以它只当「人工采集的对照」，不做 CI 判据** |
| `verify:css-text` | **注入 CSS 文本门**（离线、确定性，**在 `verify:all`**）：Node 端最小宿主替身加载 `client.js`、喂固定 fixture、让真实 `applyTokens` 跑一遍，把写进 `dsh-zhuoer-theme-tokens` 的文本与 `contracts/css-text-baseline.json` 逐字节比。两个 fixture：常规（~52 KB）与「纯配色 + 主题自带底图」（~51 KB）。改 CSS 或改 `themes.mjs` 都要 `--update` 重采；`--mutate` 是自毁模式，用来证明门会红 |
| `verify:host-filter` | **宿主本体 filter 门**：注入 CSS 里任何含 `filter` / `backdrop-filter` 的规则，选择器若不以 `::before` / `::after` 结尾即红——本体挂 blur 会让元素变成 `position: fixed` 后代的包含块与 CSS Backdrop Root（浮层错位 / 被裁），伪元素没有后代所以没有这两个坑。含 6 条负向自证（把 filter 挂本体必须被识别出来），否则门是空转的 |
| `verify:readme` | **README 门**：图文链接（含 raw.githubusercontent 映射到本地文件）必须真实存在且非空、中英两版结构对齐（标题/图片/代码块/表格计数一致）、版本串与 `package.json` 一致、不得出现过期措辞（如「界面中英双语」「为什么没有像素基线了」——两次真实脱节都在这条上） |
| `verify:claims` | **对外口径门**：README / market 索引 / locale / package.json 里的主题数、版本号、底图数、文案条数、裸中文基线必须等于现算真值（加主题后忘记改文档 → 红） |
| `verify:i18n` | 裸中文字面量**棘轮**：按文件记基线，只许减少；多一条就红（文案要写进 `src/05-i18n.js` 的 `I18N` 再 `t()` 取）。当前合计 44 条 |
| `verify:panel` | **面板冒烟**：Node 端用最小宿主替身加载 `client.js`、调 `apply()`，把 `settings.section` 真渲染一遍；任何渲染期抛错即红（0.6.11 的 `t is not defined` 就是它该抓的） |
| `verify:git` | `.git` 元数据（`HEAD`/`config`/`index`）是否完好；损坏时 `node scripts/git-doctor.mjs --fix` 一键重建（见 `docs/git-integrity.md`） |
| `verify:release` | 发版预检：按内容哈希比对工作区与 HEAD（抓「同长度编辑被 git stat 缓存吞掉」），并校验版本三元组 |
| `verify:chain` | **发布链核对**：本地 tag → `origin/main` → npm registry（含 `dist-tags.latest`）→ GitHub Release 四段对齐；`PENDING` = CI 已提交、npm 还在队列，不算失败 |
| `token-surface` | 覆盖了哪些宿主 token、哪些是刻意不跟锚点的 |
| `verify:token-contract` | **token 契约对账**（在 `verify:all`）：与宿主的 token **定义处**做精确双向差集——幽灵（我们建模了、宿主没定义也没引用）与「宿主定义了、我们没建模且没有豁免理由」。**不做子串匹配**：宿主品牌色别名的真名带重复后缀（`…new-colorprimary-new-color`），子串分不清它和短名，写错一个后缀旧的门是绿的。豁免按家族分类且每条写理由，新增宿主 token 要在这里登记 |
| `node --check` | 产物语法 |
| `test-derive` | 从 `#region derive` 抠出派生函数无头跑：151 键 × 4 基色 × 2 态 |
| `test-font-scale` | 字号并轨的纯函数：宿主三角色真源、100% 不接管、各档倍率、越界夹取、markdown 解冻与幂等 |
| `test-font-unfreeze-all` | **全量**解冻核对：对 `themes.mjs` 的 14 个真实 markdown 字体 token 逐条判「冻结形式残留 / 括号配对 / 孤立字面量 / 是否挂了宿主变量」——它挡的是「规则对样例成立、对真实数据不成立」 |
| `test-quick-pick` | 主题速选的纯函数：行集合、当前项标记、动作映射、补丁纯净（不把显示字段写进偏好）、子序列过滤、大小写、脏数据 |
| `test-profile-dir` | 数据目录推导：宿主真源 / 环境变量 / 路径反推三级优先、**符号链接安装**、非法名拒绝、两 profile 目录隔离 |
| `check-nowrap-overflow` | **长译文撑破布局的登记门**（在 `verify:all`）：只查「`white-space:nowrap` 且没有 `overflow` 处理」这一种组合——它才是真的会撑破；`nowrap` + `ellipsis` 只是截断，算安全。德语/西语/法语可达中文的 4–5 倍（实测最长 193px vs 中文 50px），新加一条没登记的规则会判红 |

主题卡预览、图片取色逻辑都在真实界面里验；门禁只保证「可机械判定」的那部分。**改完配色请自己切一圈主题**，见「已知边界」。

### 像素：比对不做门，度量要做

**像素比对**（`verify:visual`）不进门。0.6.15 起它被撤出 `verify:all`：同一个实例、同一个状态、
零代码改动，连续截两次 `.zp-root`，**光态互差 2.301%**（61,624 vs 61,130 字节），暗态却逐字节相同；
冻结动画（`transition:none;animation:none`）、把祖先滚动条归零之后依旧不复现。一个红了说明不了代码坏、
绿了也说明不了代码好的门，给的是安全错觉。它现在只做**真机基线对照**：基线在
`contracts/visual-baseline/`，改版前后人工跑一次看差值，`--capture` 显式提升。
`--strict` 会把「没有采集」**和**「采集比源码旧」都判红——后者尤其要命：过期的门绿的是旧图；
确实不重采就 `--allow-stale` 显式放行，别让它默默绿着。

**像素度量**（`scripts/analyze-pixels.mjs`）是另一回事，它是「读数」而不是「比对」，所以能跑：

- 输入是真机截图，输出每个文字带的 WCAG 比值与 p5/p50 分位；
- 只认**落在 `label-*` token 与底色混色线上**的像素（文字只可能是这些颜色的抗锯齿混合），
  品牌红书脊、分隔线、图标都落不到这条线上——初版没做这一步，量出来的是 3.59:1 的书脊和 1.15:1 的边框；
- 两条守卫：带内众数必须占该带 ≥40% 像素（12px 密集提示行里众数其实是文字色），混色系数 t ≥ 0.55（排除抗锯齿边缘）；
- 局限：主题试样卡里是**各主题自己的迷你界面**（装饰），会被守卫跳过；渐变/图片背景同样跳。

它**不进 `verify:all`**：阈值还在人判阶段，且需要真机截图作输入。当前读数（0.6.43，深浅窄三态）
p5 = 4.53 / 4.57 / 4.68，p50 = 4.62–4.68。

替代像素比对的仍是两条**确定性**的机器判据：

- `verify:text` —— 面板渲染出的文案与属性存成 zh/en 快照，逐条比对（版本号归一化）；
- `verify:keys` —— 静态校验 `t('…')` 的键两侧齐全、占位符集合一致；
- 样式仍由 `verify:csssnap` 逐字节把关（当前两态各 65,759 / 65,787 B（深 / 浅））。

改文案后刷新快照：

```bash
node scripts/smoke-panel.mjs                       # 先确认面板还能渲染
node scripts/verify-text.mjs --update              # 重新生成 contracts/text-snapshot/{zh,en}.json
node scripts/verify-css-snapshot.mjs --capture visual/css-current   # 改过 CSS 才需要
```

要在真实界面上验证（改了布局、颜色、或要复检英文界面），按 [docs/live-verify.md](live-verify.md)
用一次性 profile 起一个可访问的宿主实例——桌面端 profile 由 Electron 独占，`dsh web` 用的是另一个 profile，
两者都不适合直接验证本插件。

## 宿主契约

`client.js` 里有大量 `[class*="_frame"]`、`[data-windows-titlebar]` 这类对 DSH 的隐式依赖。DSH 升级时 CSS Modules 的 hash 后缀会变（我们用稳定子串规避），但子串本身、属性名与语义都可能改。

`contracts/host-contract.json` 登记每一项：**用在哪、失效会怎样**。对账只有两种结果：

- `ADDED` —— 代码新加了宿主选择器却没登记，必须补语义
- `REMOVED` —— 契约里有、代码已不用，确认有意删除后跑 `--update`

这套只覆盖**静态依赖清单**；某个选择器是否真能命中，仍需在真实页面上验一次（契约里的 `breaksIfMissing` 就是给那一步看的）。

**工具参数必须是标准 JSON Schema**（2026-12-13 实测）：`ctx.tools.register` 的 `ToolSchema.parameters` 类型是
`Record<string, unknown>`，宿主**原样透传**给模型适配层 —— 把「属性映射 + 属性级 `required: true`」的方言转成
JSON Schema 只发生在 `@deepseek-ai/dsh-tools` 的 `defineTool` 里。本插件是裸注册（不依赖那个包），所以自己转
（`theme-tool.js` 的 `parametersSchema`）。漏转的后果是**按供应商翻脸**：DeepSeek 官方接口容忍缺顶层
`type: 'object'` 的 `parameters`，火山引擎 Ark 直接整轮 400（`tools.N.function.parameters must be a JSON Schema
of type object`）——一个工具不合规，整个请求连同其余一百多个工具一起被拒，会话每一轮都起不来。回归断言在
`scripts/test-chat-tool.mjs` 第 7 组。

**「覆盖层」类 token 必须保持半透明**（2026-12-14，issue #5）：有些 alias token 按宿主契约是
**叠在别人内容之上**的覆盖层，不是普通表面色。判据很直接——看宿主自己的定义里有没有 `transparent`：
`--dsw-alias-bg-document-selection` 在明暗两态都是
`color-mix(in srgb, var(--dsw-static-blue-500) 40%, transparent)`。这类 token 一旦写成实色，
后果不是「颜色不搭」而是**遮挡**：PDF 预览把页面画在 canvas 上，DOM 里只叠一层
`::selection{background:var(--dsw-alias-bg-document-selection);color:#0000}` 的文字透明选区层，
底一不透明就等于在正文上盖一块实心板。

我们的主题把 24 组值都写成了实色，注入又走 `!important`，所以压过宿主。修法是**注入前归一化**
（`08-color.js` 的 `zrNormalizeDocumentSelection`）：按当前主题品牌色叠成 40%，
内置/自定义/autoDark 走同一条路；品牌色缺失就删掉这个 token，交还宿主那条半透明蓝。
40% 与宿主一致，且算过 24 组：白底黑字 PDF 上被选区盖过的正文对比度最低 6.10:1。
回归在 `scripts/test-document-selection.mjs`（含负向自证：摘掉归一化后注入值退回 hex）。

**遮罩层同样是覆盖层**（2026-12-14，issue #6）：`--dsw-alias-bg-mask-1/2/3/photo/drop` 在宿主明暗两态
都是半透明（浅色黑 24%/12%/48%/88%，深色黑 50%/20%/48%/88%，拖放遮罩浅色白 70% / 深色 `#272730` 70%）。
我们 24 组主题却写成了不透明 hex（vintage-paper 的 rgba 浓度也不符合宿主层级），注入又走 `!important`，
于是浅色主题下打开设置/任意模态，背后界面被整块替换成纯色；自定义主题同样走这条派生链。
修法是注入前统一归一化（`08-color.js` 的 `zrNormalizeOverlayMasks`）：内置 / 自定义 / autoDark 同一条路，
五个 token 一律按宿主同源的 rgba 重建；自定义主题的「遮罩浓度」`veilStrength` 乘在 **alpha** 上（夹到 1），
不再乘在明度上。之所以不保留主题色相：浅色幕布与页面底只差一档明度，压不住又像换屏；看图遮罩需要近黑暗场。
回归在 `scripts/test-overlay-masks.mjs`（24 组内置主题 + 6 fixture + 自定义浓度/autoDark + 语义 + 负向自证）。

宿主当前共有 5 个这种「定义里含 transparent」的 alias token。另外四个
（`card-tile-fill` 50% / `label-shimmer` 30% / `onboarding-card-fill` 80% /
`onboarding-checkbox-border` 20%）逐个核过消费方：都叠在**我们自己的表面**上，
实色只是把「合成结果」写死，不会遮挡外部内容，所以刻意保持实色。
判据是「它下面是谁的内容」，而不是「宿主用了 transparent 所以我们也必须用」。

官方对插件的硬要求（包契约 + 市场索引 schema）、本插件的逐条合规证据、以及自检工具的两个坑，
统一记在 [docs/official-requirements.md](official-requirements.md) —— 发版前照着勾一遍。

## 目录结构

```
README.en.md         English README（与中文版同步维护）
client.js            构建产物（宿主加载入口，勿手改）
index.js             服务端一半：/api/* 端点、静态资源路由
themes.mjs           主题色 + 阴影的唯一真源
src/                 客户端源码五分片（00-core / 05-i18n / 10-themes / 20-panel / 30-quicknav）
build.mjs            src → client.js 拼接
scripts/             verify-* 门禁、sync-themes、coverage、token-surface、
                     analyze-pixels（像素级对比度读数）、contrast-chart（生成 README 的对比度图）
contracts/           宿主契约清单（含 positives / negatives：哪些契约成立、哪些实测不成立）、
                     texture-luminance.json（底纹合成实测）、visual-baseline/（真机截图基线 + labels.json）
visual/              本机采集区：current/ 截图、css-current/ 注入 CSS（提交与否见 .gitignore）
docs/                设计与权衡记录与操作规程：i18n-plan.md（多语言规划与进度）、
                     live-verify.md（起一次性 profile 做真机验证）、troubleshooting.md（按症状排障）、
                     color-derivation.md（调色口径：为什么用 OKLCH ΔL 表达抬亮）、
                     official-requirements.md（官方硬要求与合规对照 + 怎么读 asar 原文）、
                     official-alignment-2026-11-30.md（官方契约对照：快捷键/资源通道/设置入口）、
                     backlog.md（待办与「已决定不做」的理由）、
                     git-integrity.md（.git 事故与修复约定）
                     ↑ 借鉴报告（report-*-borrowing-*.md）与反哺报告（feedback-*.md）只在本机留存、不入库，故不列于此
lib/assets/          官方 package-assets 通道的产物（25 个文件，文件名带内容指纹 SHA-1 前 12 位）
                     由 scripts/build-assets.mjs 生成；客户端经 plugins/dsh-zhuoer-theme/assets/ 引用
                     ⚠️ 资源重建是**仓库内流程**：`lib/assets-manifest.json` 与 `scripts/` 都不在
                     npm 包的 files 白名单里，装出来的包不能跑 build:assets —— 这是有意的：
                     运行期不需要它们（客户端引用清单已生成进 src/09-assets.js）
assets/fonts/        23 个 woff2（14 个西文族 + 3 个中文子集）+ 来源说明（仍走自建路由：
                     官方通道的媒体类型白名单只有图片，不含 woff2）
assets/bg/           24 张主题底图（webp）+ 2 张矢量底纹（svg，dash/琥珀 用）—— 源文件；
                     对外经官方通道由 lib/assets/ 提供
assets/logo/         zhuoer.svg（品牌位自带 logo，同上走官方通道）
assets/icon-180.png  市场卡片图标（180×180，由 zhuoer.svg 栅格化）
icon.svg             插件页图标（package.json 的 "icon" 指向它）
docs/images/         README 用的截图（面板深浅两张 + 12 套主题网格 + 编辑器抽屉 + 对比度图）
locale/{zh,en}.json  展示元数据（meta.title / meta.description，宿主与市场读这里）
llms.txt             给 AI agent 读的摘要（选主题/底图/持久化的关键事实）
```

## 发布

发版走标签触发的 CI，不在本地 `npm publish`。

另有两条常驻工作流（`.github/workflows/`）：

| 工作流 | 触发 | 跑什么 |
|---|---|---|
| `ci.yml` | 推送 `main`、指向 `main` 的 PR、手动 | `npm test`（46 步门禁 + 63 个测试文件）。零依赖，不装包。**为什么要有**：此前只有 tag 触发的 `publish.yml`，57 个测试只在发版那一刻跑，「main 始终可发布」没有任何东西证明 |
| `publish.yml` | 推 `v*` 标签、手动（`dry_run`） | 校验 tag 与版本一致 + `npm test` + OIDC 发布 + 生成 Release |

**攒批发版：版本号只在发布那一刻升一次。** 平时改代码、抽文案、加门禁都**不动**
`package.json` 与 `PVERSION`，CHANGELOG 里按批次累加条目即可（例如 0.6.15、0.6.16 是一起攒着、
尚未发布的两批）。理由：每改一下就升版本，会得到一堆「有版本号但从没发出去」的编号，
用户看 npm 只会困惑哪个才是最新的，而发版本身要跑一遍全链路，代价固定。

1. **发布时**才升版本：`package.json` + `src/00-core.js` 的 `PVERSION` 一次改到位，
   CHANGELOG 顶部补一条汇总（写清这批里有哪些批次）。
2. `npm test` 全绿后提交，**再跑 `npm run verify:release`**（按内容哈希比对工作区与 HEAD，抓「同长度编辑被 git stat 缓存吞掉」这种坑），然后打 tag `v<version>` 并推送。
3. GitHub Actions 校验 tag 与版本一致、跑门禁，然后 OIDC 发布到 npm 并生成 Release。
   产物带 `slsa.dev/provenance/v1` 证明。
4. **发版前若升级过 DSH**：先跑 `npm run gen:hosttext` 重抽宿主字号表（`src/15-host-text.js`），
   再 `node build.mjs`。不跑不会报错，只会让部分界面字号对不上表里的旧值。
5. **发布前对照一遍 `docs/official-requirements.md` 的「2b 发布前手工清单」**：改过面板视觉要重采 9 张（`scripts/shot-docs.mjs`）、改过 token 要重采注入 CSS、换过底纹要重测纹理契约、升级过 DSH 要重抽字号表并跑漂移门。这几类 CI 判不了。
6. **发布后核对结果时要带缓存穿透**——npm 的 CDN 会缓存上一版，直接读会误判成「发布失败」：

```bash
curl -s "https://registry.npmjs.org/dsh-zhuoer-theme?t=$(date +%s)" | \
  node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s);console.log(j['dist-tags'].latest, Object.keys(j.versions).slice(-3).join(','))})"
gh release view v<version> -R zuoyunlai/dsh-zhuoer-theme --json isDraft --jq .isDraft
```

   三条判据同时成立才算发出去：`latest` 等于新版本、版本表尾部含新版本、Release 存在且 `draft=false`。

   **发布成功 ≠ 立即可读**（2026-12-08 实测）：CI 在 12:04:52Z 就打印了 `+ dsh-zhuoer-theme@0.7.20`，
   而 npm 记录的 `time["0.7.20"]` 是 **12:17:09Z** —— 中间这 12 分钟里精确版本端点
   `/-/dsh-zhuoer-theme/0.7.20` 一直 404、`dist-tags` 仍指上一版，`verify:chain` 也就一直是 `PENDING`。
   这是 npm 侧的**处理期**，不是 2FA 待批、也不是 CDN 缓存：重推 tag、回滚市场索引、改 README 版本串
   都是错的处置（那 12 分钟里我差点这么干）。

   判「真的发出去了」要四条，前三条上面已有，第四条看产物本身：

   - 精确版本端点 200，且 `dist-tags.latest` = 新版本；
   - `time[<version>]` 已有时间戳（还没处理完的发布不会写这一项）；
   - `_npmUser` = `GitHub Actions` 且 `dist.attestations.provenance` 是 `slsa.dev/provenance/v1`
     —— 两项同时成立才说明是 CI 发的（本地 publish 没有这个 `_npmUser`，也没有 provenance）；
   - `dist.shasum` 等于 CI 日志里 `npm notice shasum` 那行（0.7.20 = `7895dcf4b43af14d920cabcf0be06559130a5201`）。

   15 分钟内没齐就继续等，别动任何东西；npmmirror 基本同期跟上，用本机默认 registry 跑
   `npm view <包名> version` 就能复核「装机侧能不能读到」。
