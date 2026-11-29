# dsh-zhuoer-theme 借鉴评估：以 dsh-wallpaper-engine 为参照（2026-11-29）

- 本仓版本：0.7.3（HEAD `a3da6d2`）
- 参照物：`elysia395/dsh-wallpaper-engine`，**8406 star / 131 fork**，MIT，默认分支 `main`，约 205 MB
- **已读原文**：`README.md`、`test/tools/readability-floors.mjs`、`src/wallpaper/layer-core.js`，
  以及仓库目录树（`src/wallpaper/*`、`src/settings/*`、`src/ui/*`、`test/tools/*`、`test/verify-*.mjs` 的清单）
- **未读**：其余全部源码（`src/theme-follow.js` 27KB、`src/wallpaper/video-layer.js` 48KB、
  `src/ui/quick-panel.js` 61KB、`test/tools/audit-guard-teeth.mjs` 32KB、`packages/glass/**` 等）。
  凡涉及这些的判词只依据 README 与目录结构的转述，不作实现级结论。
- 本轮未运行对方任何代码，也未改动本仓。

## 0. 一句话结论

这是一个 **8400 star 的壁纸引擎**：把本机 Wallpaper Engine 的 Scene（内置 WebGL 引擎实时渲染）、
Web（沙箱 + WE API）与 Video（转码 + 帧率上限）搬进 DSH，再叠一套液态玻璃与吉祥物。
产品形态与卓尔主题只有一处重叠——**「给界面铺一层背景」**——其余（音频频谱、骨骼动画、遮挡暂停）
与配色主题不在一个赛道。

但它的**一个测试工具**值得抄，而且正好补上我们昨天做的故障语料库缺的那一半。

## 1. 该抄

### W1「从源码文本里取数」的 helper：取不到就 throw，绝不返回 NaN —— **最高价值**

`test/tools/readability-floors.mjs` 的缘起（原文大意）：ADR 把玻璃样式表搬进子包之后，
主产物里已经没有两个可读性下限常量了，但**四个守卫仍在从主产物里 match**：

> 取到 `undefined` ⇒ `Number(undefined)` = `NaN` ⇒ 求值出来的样式表里
> `--we-readability-floor-base: NaN` ⇒ **判据对着一份不是插件真正注入的样式报绿**。
> 这是本仓最不想要的失败形态（静默失真），所以把读法收敛到这一处并 **match 失败即 throw**。

它的三条口径：

1. 数值唯一真源 = 那个 `const`，只认**变量声明形态** `^[ \t]*const <名字> = <数字>;`
   ——「散文/注释里出现同样的字面量不会把锚点带偏」；
2. **match 失败 / 非有限 / 不在 (0,1) 区间 ⇒ throw**，绝不返回 `NaN` 或 `undefined`；
3. helper **自带 `selftest()`**：正对照（真实源可读、缩进也认）+ 负对照（缺声明必须 throw、
   注释里的同名不算）。跑法 `node test/tools/readability-floors.mjs selftest`。

**为什么这对我们是要害**：我们的门禁里有一批「从文本里取数」的读法——
`verify:claims` 从 README 读对外数字、`verify:assets` 解析 `ASSET_DIRS`、
`verify:dpi` 扫字面量、`verify:host` 数类名片段。**它们共同的失败形态是「读空 → 判绿」**，
而不是报错。部分脚本已经挡了（`verify-assets` 解析不到会 `exit 1`），但没有统一规矩。

更需要说清的是它和昨天那批故障语料的**互补关系**：

| | 回答的问题 | 失效表现 |
|---|---|---|
| `faults/`（已做） | 断言还有没有牙？ | 门对已知缺陷不红了 |
| **W1（本条）** | 断言咬的是不是那个东西？ | 门**对任何东西都绿**，因为它读空了 |

故障语料变异的是**被测源码**——如果门的读取锚点本身漂了，语料变异后它仍然读空、仍然绿，
faults 救不了它。所以两条合起来才闭环。

**落点**：给「从文本取数」的读法抽一个 helper（如 `scripts/lib/source-scan.mjs`），
提供 `readNumberIn(text, name)` / `readBetween(text, start, end)`，**失败即 throw**；
每个 helper 自带 `selftest`（正/负对照各一条），跑进 `npm test`。
首批迁移 `verify-claims`（README 数字）与 `verify-dpi`（字面量扫描）。

### W2 设置存宿主端，而不是 localStorage

README 明确写「修改即时生效并**保存到宿主端**」，`src/settings/preset-store.js` 34KB。
对照我们：pref 全在 `localStorage['dsh-zhuoer-theme:v1']`。

两条实际差异：① 桌面端与 web 实例各自一份，切过去配置就断；② 清浏览器数据 = 配色全丢。
（今天验证按时段换主题时，我正是靠「改 web 实例的 localStorage」才造出测试条件——
反过来也说明这份配置只活在那个 origin 里。）

我们的宿主侧已经有 `POST /api/report`、`GET/POST /api/last-theme` 的端点与来源校验，
再加一个 `GET/POST /api/pref` 不算新架构。**成本在迁移**：首读要「本地有则用本地并回写宿主、
宿主有则用宿主」，写路径双写一段时间。建议做成 `host-pref` 开关（默认关），跑一版再说。

### W3「高风险层要能单独退出」——抄理念，不抄子包结构

他们把液态玻璃拆成**独立子包** `wallpaper-engine-glass`，可以在插件管理器单独停用；
停用后「除内容区壁纸外界面回到宿主原生外观，壁纸、字体与吉祥物不受影响」。

我们是单体：配色、底纹、玻璃、字体、快捷导航、品牌位全在一个包里，用户只能一项一项关。
**拆包不抄**（单体零构建、单文件 ESM 是本仓前提，backlog 第 4 条权衡过）；
但「分层的可退出」可以用一个开关近似：**「纯配色模式」——一键关掉底纹 / 玻璃 / 快捷导航 /
品牌位 / Markdown 增强，只留 token 配色**。出问题时用户能一秒缩回最小面，不必逐项排查。

### W4 诊断要区分「素材固有尺寸」与「实际显示盒」

`layer-core.js` 的 `onScreenBrief` 里有一句注释很实在：`videoWidth × videoHeight` 是**固有尺寸**
（永远 1920×1080），回答不了「层满屏、但画面只画了一截 / 一帧都没出来」，所以补了实际盒。

我们的 `data-zr-glass` 已经记了限幅求解的输入与结果，但**底图诊断没有这一层**：
素材是 3200 宽、实际显示盒多大、被 cover 放大了几倍——现在只能靠 `verify:texture` 的
「宽 ≥ 1600」这条静态门槛，运行时观感问题仍要靠人眼看。属小改进，记 backlog。

## 2. 已对齐（只登记）

| 他们的做法 | 本仓对应 |
|---|---|
| 可读性下限（覆盖率常量，暗主题更高） | `verify:contrast`（681 组）+ `verify:texture` 的绝对地板与相对侵蚀双判据 |
| 背景失败要能退化到「还能看」 | CSS `background-image` 加载失败自然露出底色；但**缺显式诊断**（见 W4） |
| 不向 agent 注册工具、不注入提示文本、零 token | 我们同样只注入 CSS + 少量端点，不进对话上下文 |
| 文档分层（HOW-IT-WORKS / TROUBLESHOOTING / UPGRADING / CODE-STRUCTURE） | README / SECURITY / troubleshooting / docs/*.md |

## 3. 不抄

| 内容 | 理由 |
|---|---|
| WebGL 实时渲染、视频转码、音频频谱、骨骼动画、吉祥物 | 产品形态不同。我们是配色主题，不是壁纸引擎 |
| 遮挡暂停 / 失焦暂停 | 只有动效（视频/WebGL）才需要；静态底图不占 GPU |
| 玻璃拆成独立子包 + 多包发布集（`publishOrder`） | 单体零构建、单文件 ESM 是本仓前提；拆包要多条发布链 |
| 模块围栏（「本文件不得引用实时专属符号」由门禁强制） | 我们的 `src/` 分片拼接后共享同一作用域，围栏没有语义 |
| 模块级「重绘微推」(`nudgeWallpaperRepaint`) | 那是为 `<video>` / WebGL 画面丢帧设计的，静态 `background-image` 没有这个问题 |

## 4. 建议顺序

1. **W1**（半天）：抽 helper + 自带 selftest + 先迁 `verify-claims` / `verify-dpi`。
   它补的是故障语料库的盲区，性价比最高。
2. **W3**（两小时）：一个「纯配色模式」开关，全是偏好层，零架构改动。
3. **W4**（一小时）：底图诊断补「素材宽 / 显示盒宽 / 放大倍数」。
4. **W2**（一天以上）：设置存宿主端，要加端点 + 迁移 + 双写，单独立项。

## 4b. 落地记录（2026-11-29，同日实施）

| 条目 | 状态 | 落点 | 验证 |
|---|---|---|---|
| W1 扫描器正对照 | **已落地** | [scripts/lib/scan.mjs](../scripts/lib/scan.mjs) + [test-scan.mjs](../scripts/test-scan.mjs)；迁 `verify:important` / `verify:globals` / `verify:dpi` | helper selftest 8 项；负向：把 `strip()` 改成返回空串 → `verify:globals` 报「正对照失败」exit 1 |
| W3 纯配色模式 | **已落地** | `pureColor` 偏好 + 面板开关（8 套词典各 5 键）+ `apply` 调用点覆盖 | `smoke-panel` 过（354 组件）；文案快照 276 条同步 |
| W4 底图几何诊断 | **已落地** | `<html data-zr-bg-fit>`（`natW / boxW / boxScale / winScale`），同 URL 指纹去重 | 静态门全绿；真机读数待看 |
| W2 偏好镜像 | **已落地（最小版）** | `GET/POST /api/pref`（来源校验 + 512 KiB + 只收对象）+ 客户端双写 / 启动拉取 | 端到端四条：无镜像 204 / 写入 200 / 读回 200 / 数组 400 / 无头 403 |

- **与报告的一处修正**：报告写「先迁 `verify-claims` / `verify-dpi`」。实际发现 `verify-claims`
  已经 fail-closed（`if (!m) problems.push(...)` 与「空数组导致 miss 全量 → 红」两条都已存在），
  真正的盲区是 `verify-important`（计数掉到 0 会被当成「减少」而变绿）与 `verify-globals`
  （扫空即绿），所以迁的是这两道 + `verify:dpi`。
- **W2 的边界**：多端并发写没有协调机制，后写者赢，先写的改动会在下次拉取时被覆盖。真做协调要引入
  版本向量；对「一个人多开一个 web 实例」这个场景不值。已写进 backlog 10d。
- 全量门禁：`npm test` **exit 0**。
- **仍未做真机验证**：W4 的 `data-zr-bg-fit` 没在真实窗口上读过；W3 的观感（关掉装饰层后是否
  真的「只剩配色」）没截图对比。

## 5. 待核实（不许当结论用）

1. `test/tools/audit-guard-teeth.mjs`（32KB，从名字看是「证明守卫有牙」）未读——它可能与我们的
   `faults/` 是同一件事的两种做法，值得单独比一次。本报告的 W1 判断不依赖它。
2. `src/theme-follow.js`（27KB）未读：它如何跟随宿主主题（我们已做双向同步），
   是否存在「跟随 vs 覆盖」的第三种解法，未知。
3. 「设置存宿主端」的具体落点（文件？端点？）只从 README 与 `preset-store.js` 的体量推断，
   未读实现。
4. 它的可读性下限是**覆盖率**（(0,1) 区间的比例），我们的 `verify:texture` 是**对比度比值**。
   两者不是同一把尺子，W1 借的是「读取口径要硬」而不是这个数本身。
