# dsh-zhuoer-theme 借鉴评估：以 dsh-claude-style 为参照（2026-11-29）

- 本仓版本：0.7.3（HEAD `12b2a84`）
- 参照物：`dsh-claude-style`（Nwflower），**740 star / 96 fork**，TypeScript monorepo，默认分支 `master`
- **已读原文**：`README.md`（7.8KB）、`docs/adr/README.md`（目录与作废编号表）、
  `docs/adr/D3-host-selectors.md`、`docs/adr/D92-testing-evidence-and-selection.md`、
  `docs/adr/D47-build-output.md`、`.github/workflows/faults.yml`
- **未读**：`packages/client/src/**`（数百个 TS 文件）、`docs/STYLE.md`（47KB）、
  `docs/CHANGELOG.md`（485KB）、`packages/*` 的构建与契约模块实现、`npm run faults` 脚本本体。
  凡涉及这些的判词只依据 ADR 与 workflow 的描述，不作实现级结论。
- 本轮未运行对方任何代码，也未改动本仓。

## 0. 一句话结论

它不是「一个主题」：是 Claude Code Desktop 的整复刻——monorepo、60 篇 ADR、7 条 CI 通道、
吉祥物 8 状态动画、模型选择器、权限分级、回退历史。**皮肤形态与卓尔主题无关**。
真正值得抄的是它把**「宿主耦合」与「测试证据」都做成可维护资产**的两套做法，
其中两条我们确实缺、成本也低：**故障语料库**与**隔离记录的反向语义**。

## 1. 可借（按价值排序）

### K1 故障语料库：让「门是活的」这件事可复跑 —— **最值得抄**

- **他们的做法**（D92 + `faults.yml`）：`npm run faults`，每周一 04:00 UTC 跑一次，
  把「历史修复中仍能在当前树上逆转的缺陷」做成**对源码的补丁**，在 scratch tree 里构建并运行，
  逐条证明对应规范仍然会红。失败的含义很明确：**语料或规范需要更新**，不是产品坏了。
  产物 `.debug/runs/faults/report-new.json` 存档 90 天。
- **我们的现状**：本轮为了证明三道新门有效，手工做了三次负向验证——改注册名、把 304 改成永远 200、
  `--selfcheck` 塞哨兵片段。三次都是**一次性劳动，做完就没了**。下次改动后，没人知道这些门是否还活着，
  只能再手工验一次。
- **落点**：`faults/` 目录，每条语料 = `{ id, why, mutate(源码文本) → 变异文本, gate, expect: 1 }`；
  `scripts/verify-faults.mjs` 在临时副本里写变异、跑指定门、断言**退出码为 1 且报错信息含预期片段**。
  首批种子就是本轮那三次（`bundle-config-key`、`etag-304`、`fixture-sentinel`）。
- **验收**：`npm run verify:faults` 全绿；删掉一条语料后脚本报「语料缺失」（防止有人用删语料的方式让它绿）。
- **不做**：不进 `verify:all`（每次要复制树 + 跑门，比 18.6 秒的常规链慢得多），单独一条 `npm run verify:faults`。

### K2 隔离记录的反向语义：债还清了要红 —— **成本最低的一条**

- **他们的做法**（D92 原文）：「因已被认领的产品缺陷而失败的行为测试由人写进隔离记录：
  照常运行与打印，失败不阻断，**通过反而阻断**，直到条目移除。隔离记录只减不增。」
- **我们的现状**：`contracts/texture-luminance.json` 的 `knownDebt` 只做了单向——「恶化会判红」
  （`verify:texture` 的 WARN 就是它）。但**修好了不会提醒任何人删条目**，于是白名单只增不减，
  一年后没人说得清哪些条目还有效。
- **落点**：`verify:texture` 读 `knownDebt` 时，若某条判定值已达标（不再构成侵蚀）→ 判红，
  提示「这条债已还清，删掉它」。同一逻辑适用于任何 baseline / 白名单（`important-baseline` 是棘轮，
  天然只降不升，不需要）。
- **验收**：临时把一条已知债的主题色改到达标，`verify:texture` 必须红并点名该条。

### K3 契约要记「由哪些功能依赖」，时序假设同等对待

- **他们的做法**（D3）：每条宿主契约注明**在哪个宿主构建上核对过、由哪些功能依赖**；
  新增选择器要同时在契约模块、契约表、功能清单三处登记，构建拒绝未登记的字面量；
  **时序假设与选择器同等对待，写成契约并核对**；定位优先级是「宿主承诺的稳定契约（插槽定位点、
  宿主自己的属性）→ 皮肤按结构写下的标记 → 宿主文档里查到的类名」，**界面文字不参与定位**。
- **我们的现状**：`host-contract.json` 有 `usedFor`（散文）与 `verifiedAgainst`（asar 字节 + 日期），
  但没有机器可读的「依赖功能」字段；**时序假设一条都没登记**——刚落地 L4 时写的等待条件
  （「等 `data-zr-base` 出现、且六个关键锚点都命中才统计」）本身就是一条时序假设，
  而它现在只活在脚本注释里。
- **落点**：① `classFragments` / `attributes` 各加 `features: []`（取值用本仓已有的功能名：
  `bg` / `sidebar-line` / `font` / `empty-state` / `chrome`）；② 新增顶层 `timing: []`，
  每条 `{ claim, verifiedOn, check }`，首批收三条：「插件 apply 早于 `centerHero` 挂载」
  「底图 IndexedDB 读完后要重算一次」「`data-zr-state` 依赖 `composerHero` 与 `_empty_` 同时在场」。
- **优先级**：低于 K1/K2。`verify:host` 的双向对账已经兜住「未登记的选择器」这一半，
  缺的是「依赖关系」和「时序」两个维度。

### K4 部件名层（part name）—— 记进 backlog，别现在做

- **他们的做法**（D3 + D101）：给宿主类名起本地名（部件表），样式表与脚本读**部件名**，
  「类名子串匹配不再出现」；部件名怎么落到页面元素由 D101（样式表编译成浏览器能分桶的选择器）决定。
- **我们的现状**：L3 刚立的 `selectorPolicy` 只说「优先 `data-*`」，**没说终局形态是什么**。
  `[class*=` 仍是硬编码子串（PTC 评审时 607 行，v0.6.24 口径）。
- **为什么现在不做**：`verify:host` 已强制「新增片段必须登记」，散落风险被门兜住了；
  而引入一层间接会让 `verify:csssnap` 的逐字节快照更难读（快照里会全是插值后的选择器）。
  收益主要是可读性与「改一处」，不抵当前的验证成本。
- **落点**：backlog 作为 L3 的终局形态记录，等下次动选择器面时再评估。

## 2. 不抄

| 内容 | 理由 |
|---|---|
| D92 的 `--only` / `--quick` 选择器 | **实测本仓全量 `npm test` 18.6 秒**。那套选择器是为「要起浏览器、故障语料跑 90 分钟」的规模设计的；在我们这里引入它是纯复杂度 |
| D47 构建产物不进主分支 | 我们的 GitHub 安装路径（`dsh plugin add github:zuoyunlai/dsh-zhuoer-theme#v0.6.17`）**依赖 tag 上有产物**。改成 CI 构建 + dist 分支会切断这条路；而 D47 真正想要的那个保证（「上架的内容与通过验证的产物是同一份」），我们用 `verify:build` 的字节比较已经拿到了 |
| TypeScript + esbuild + monorepo | backlog 第 4 条已权衡：零构建、纯单文件 ESM 是本仓前提（宿主合并 `/plugins/?a,b,c` 后相对 import 不可靠） |
| 替身页面层（playwright） | 本轮已选 CDP 真机（`verify:host-fixture`），与它的「替身页面层」是同一位置的两种解法，不必两套都上 |
| 60 篇 ADR 的制度化 | 收益在多人长期协作。单人项目维护 60 篇的成本是真的（它自己的 CHANGELOG 就 485KB）。**但借三点轻量做法**：编号稳定、被取代的编号作废不复用、代码注释按编号引用 |
| 吉祥物 / 8 状态动画 / 提示音 / 模型选择器 | 产品形态不同。它是「整复刻」，我们是「配色主题」 |

## 3. 已对齐（只登记）

| 他们的做法 | 本仓对应 |
|---|---|
| 定位优先级：宿主稳定契约 → 皮肤标记 → 类名，界面文字不参与定位 | L3 的 `selectorPolicy`（2026-11-29 立），措辞不同、方向一致 |
| 像素量值不进断言 | `verify:visual` 已撤出 `verify:all`，只作人工对照（README「像素：比对不做门」） |
| 构建产物必须与源码一致 | `verify:build` 逐字节比较（D47 的替代实现） |
| 已知负债不判红、恶化判红 | `contracts/texture-luminance.json` 的 `knownDebt`（缺 K2 的反向语义） |
| 快速失败与功能隔离 | `isolationReducer`（3 次 transient 才离线、成功清零、按错误分类） |
| 私有通道与安全边界 | `/api/gen-theme` 的 nonce + `isOwnClient` 来源校验 + 只绑本机 |
| 文档分层 | README / SECURITY.md / docs/*.md（troubleshooting、plan、report 各司其职） |

## 4. 建议顺序

1. **K1 故障语料库**（半天）：种子三条已现成，收益是「以后每次改代码都知道门还活着」。
2. **K2 隔离反向语义**（一小时）：一行条件 + 一条测试。
3. **K3 契约功能字段 + 时序假设**（半天）：先补字段，时序条目靠回忆与脚本来证。
4. **K4 部件名**：只记 backlog。

## 4b. 落地记录（2026-11-29，同日实施）

| 条目 | 状态 | 落点 | 验证 |
|---|---|---|---|
| K1 故障语料库 | **已落地** | `faults/corpus.json` + [scripts/verify-faults.mjs](../scripts/verify-faults.mjs)（`npm run verify:faults`） | 4 条种子全让门变红；负向：把下限提到 4 → 门自己红 |
| K2 隔离反向语义 | **已落地** | [scripts/verify-texture.mjs](../scripts/verify-texture.mjs) | 存量 2 条债仍越界故绿；负向：塞幽灵条目 → `FAIL 已知负债已还清` |
| K3 功能映射 + 时序假设 | **已落地（有一处偏离）** | [contracts/host-contract.json](../contracts/host-contract.json) 的 `features` / `timing` + `verify:host` 引用校验 | `PASS` + `INFO 功能映射 5 项 / 时序假设 3 条`；负向已入语料（`feature-dangling-ref`） |
| K4 部件名层 | **未做（有意）** | [docs/backlog.md](backlog.md) 第 9d 条 | — |

- **与报告的一处偏离**：K3 原写「给 `classFragments` / `attributes` 逐条加 `features: []`」，
  实际做成顶层反向映射 `features: { 功能 → uses }`。理由：37 条逐条填的维护成本高于收益，
  而 `verify:host` 真正要回答的是「动这条会坏什么」——那是反查方向。记在 backlog 9c。
- 全量门禁：`npm test` **exit 0**。
- **仍未做真机验证**：`verify:host-fixture` 不在这次范围内重复跑（上轮已取过 12/36 的基线）；
  K2 的「已还清」真实场景（某条债真被修好）没有发生过，验的是幽灵条目路径。

## 5. 待核实（不许当结论用）

1. 它 D3 说的「契约模块」具体在哪个包、怎么生成（我读的是 ADR 描述，不是实现）。
2. `npm run faults` 的脚本本体没读：语料怎么表示（文本补丁还是 AST）、scratch tree 怎么复制、
   失败信息怎么归因，都只有 ADR 与 workflow 的转述。
3. 它的「替身页面层」实际用了什么浏览器驱动（可能是 playwright，也可能自研），
   与我们的 CDP 真机门之间的取舍未做实现级比较。
4. 「构建拒绝没有登记的选择器字面量」是构建期还是 CI 期落实到团队纪律上，未核实。
