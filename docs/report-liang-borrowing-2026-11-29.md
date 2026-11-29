# dsh-zhuoer-theme 借鉴评估：以 dsh-liang-skin 0.1.21 为参照（2026-11-29）

- 本仓版本：0.7.3
- 参照物：`@leon___/dsh-client-liang-intensity-skin` **0.1.21**，main `cc1e57f`（2026-11-13），407 star
- 已读原文：`package.json`、`src/index.js`、`src/range.js`、`src/client/{index.tsx, logic.ts, preferences.ts, portrait-loader.ts, settings-panel.tsx, effort-sync.ts, skin.css}`、`docs/compatibility-validation.md`、`README.md`
- **未读实现**：`ambient.ts`（17KB 粒子）、`motion.ts`、`updater.ts`（15KB）、`scripts/test-client-*.mjs`（23+34KB）。凡涉及这几处的判词只依据上游 README / compatibility-validation 的转述，标注「未读」。
- **本轮未运行任何测试、未起真机、未改动任何代码。** 本仓侧数字全部来自本轮静态读取。

## 0. 一句话结论

上游是「一个滑块皮肤」——外观跟着推理档位连续变化。它的工程重心与卓尔主题不同，**可借的不是皮肤形态，而是四件工程做法**：设置双入口、静态资源的条件请求、按结构特征而非类名定位、能在 CI 里跑的真实 DOM 断言。其余部分（人物序列图、粒子、档位配色插值、自更新）与卓尔主题的定位相反，**不抄**。

## 1. 该抄（按价值排序）

### L1 设置双入口：`settings.section` + `plugins.bundle.config` 复用同一面板 —— **真缺口**

- **上游做法**：同一份 `SettingsPanel` 注册进两个官方插槽，`inject` 返回同一套 `{ scope, updater }`，locale 同一命名空间：

  ```ts
  ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
    name: "plugins.bundle.config", key: BUNDLE_PACKAGE_ID,
    locale: LOCALE_NAMESPACE, inject: () => ({ scope, updater, teamAvailable }),
  }, SettingsPanel));
  ctx.slots.inject("settings.section", () => ctx.slots.register({
    name: "settings.section", id: "liang-skin-settings", order: 46, ...
  }, LiangSettingsPage));   // LiangSettingsPage 只是 <h2> 包一层 SettingsPanel
  ```

- **本仓现状**：只注册了 `settings.section` 与其图标（[client.js:13091](../client.js#L13091)、[client.js:13107](../client.js#L13107)）。全仓 grep `plugins.bundle.config` **0 命中**。
- **用户可见后果**：从「设置 → 插件 → 卓尔主题」点进插件详情页，**没有设置入口**，只能绕到设置页左侧去找。而 `settings.section.icon` 已经注册了——说明这条例在仓库里被半边实现了。
- **修法**：新增一次 `slots.inject('plugins.bundle.config')`，`key` 用包名 `dsh-zhuoer-theme`，`inject` 复用现有面板 props（与 `settings.section` 同一个渲染函数，不复制实现）。locale 命名空间不变。
- **验收**：`scripts/smoke-panel.mjs` 已经能在 Node 里用假 React 收下 `settings.section` 的渲染函数（[smoke-panel.mjs:1-12](../scripts/smoke-panel.mjs#L1-L12)）；扩成同时收 `plugins.bundle.config`，断言两棵树根节点类型与文本键一致。

### L2 静态资源补 ETag / 条件请求 —— **真缺口，且在字体上会咬人**

- **上游做法**（[index.js 上游](https://github.com/kingOfSoySauce/dsh-liang-skin/blob/main/src/index.js)）：

  ```js
  etag: `W/"${size.toString(16)}-${mtimeMs.toString(16)}"`
  if (req.headers["if-none-match"] === asset.etag) → 304
  Cache-Control: private, max-age=3600, must-revalidate
  + Accept-Ranges / 206 / 416 / HEAD / nosniff / 流 destroy on close
  ```

  另外把单区间解析抽成纯函数 `parseSingleRange`（`src/range.js`，可单测）。

- **本仓现状**（[index.js:635-650](../index.js#L635-L650)）：每个文件逐条 `kind:'exact'` 注册，`res.writeHead(200, {'cache-control': 'public, max-age=' + dir.maxAge})`，**无 ETag、无 304、无 HEAD 处理**。
- **会咬人的点**：`ASSET_DIRS` 里字体与 logo 是 `maxAge: 31536000`（一年）（[index.js:24-26](../index.js#L24-L26)），而**文件名不带内容指纹**。将来字体内容一换（换字重、补字形、换子集），老用户一年内拿到的仍是旧 woff2，且**没有任何协商机会**。底图 `maxAge: 300` 影响小（5 分钟），但同属一类问题。
- **修法**（不动路由结构）：
  1. 抽 `assetHeaders(info, reqHeaders)` 纯函数：`{status, headers}` —— 命中 `if-none-match` 给 304，否则 200；
  2. ETag 用 `W/"<size>-<mtime>"`（与上游同构，mtime 变即失效）；
  3. 字体/logo 的 `maxAge` 降到 86400 并加 `must-revalidate`——真正的复用靠 304，不靠一年强缓存；
  4. 顺手补 `HEAD`（返回头不返体）。
- **验收**：新增 `scripts/test-asset-etag.mjs`（纯函数 5 例：首访 200 / 命中 304 / 无头 200 / HEAD 无体 / mtime 变后不再 304），接进 `npm test`。
- **不引入 Range**：底图/字体最大 3 MiB 级，Range 收益低；上游做 Range 是因为人像帧可以边下边显。**先只做 ETag**。

### L3 用结构 / 几何 / ARIA 特征定位，替代类名片段 —— **方法论，本仓已有先例但覆盖不均**

上游最值得抄的是它的「点状修复」定位方式，例：

```css
/* 头像徽标：不认品牌按钮、不认本地化 aria-label，只认几何 */
svg:has(> g[clip-path*="badge"]) > rect[width="52"]
/* 账号页 overlay：认 role/aria-modal/data-window-drag，类名只做兜底 */
[role="dialog"][aria-modal="true"][class*="_overlay"]:has(> header[data-window-drag] button[class*="_back"])
```

- **本仓现状**：已有同思路的先例（[client.js:8489](../client.js#L8489) 的 `:is([class*="sidebarCol"], div:has(> [data-slot="sidebar"]))`），但**大部分宿主耦合仍是裸类名片段**。PTC 评审时测得 607 行含 `[class*=`（v0.6.24），本轮未重测——不当作现状数字用。
- **判词**：这不是「有没有做」，是「做了的地方没形成规矩」。裸 `[class*="_markdown_"]` 这类在宿主改名时会静默失效，而 `[data-slot]` / `:has()` / `role` / `aria-*` 能活过构建哈希变化。
- **修法**：不搞一次性重构。定一条规则——**新增或修改的宿主选择器，能写 `[data-*]` / `role` / `:has()` 就不写 `[class*=]`**，并把已存在的关键片段逐个替换后登记进 `contracts/host-contract.json`。先做手头有 bug 的那几个点（品牌位徽标、账号页 overlay 一类），不铺开。
- **验收**：`verify-host-contract` 已做双向对账，新增条目自然被它覆盖；每换一处跑一次 `verify:csssnap` 审差异（差异必须只在该点附近）。

### L4 能在 CI 里跑的「宿主结构夹具」回归 —— **真缺口，但要权衡依赖**

- **上游做法**：`scripts/test-client-compatibility.mjs`（23KB）+ `test-client-runtime.mjs`（34KB），用假宿主页面 + `playwright-core` 在浏览器里跑真实 DOM 断言，并模拟图片加载失败。`docs/compatibility-validation.md` 明确写了它的边界：「自动化测试使用浏览器宿主夹具并模拟图片失败；它们不代表官方 Windows Desktop 真机已经验收」——**这句话本身也是可借的**：把「夹具绿」和「真机绿」分开陈述，不拿前者冒充后者。
- **本仓现状**：`smoke-panel.mjs` 是**假 window + 假 React** 的渲染冒烟（不需要浏览器），抓的是「渲染时炸」这类错误；`verify:visual` 是截图基线，需要真机 + 人工判读差异。**中间那层是空的**：没有「给定一段宿主 HTML，注入后这些选择器命中数 > 0」的可执行断言。
- **成本**：本仓 `package.json` 目前 **无 devDependencies**，加 `playwright-core` 等于给门禁引入新依赖——这与既有「不新增依赖」的纪律冲突。
- **判词**：**立项，本轮不动手**。若要做，先做最小版：只对 3–5 个最容易断裂的片段建夹具（不是全量 607 行），用 `playwright-core`（上游已验证该路子可行）；若拒绝新依赖，则退化为「夹具 HTML + 自写选择器匹配器」的静态近似，价值减半。
- **验收（若开工）**：新脚本进 `npm test`；并做一次**负向验证**——把夹具里一个类名改掉，脚本必须变红。不做负向验证的门等于没有门（本仓 `verify:dpi` 立门时就是这么做的）。

### 观察项（价值中等，先记不做）

- **O1 主开关与选项分键存储**：上游把 `enabled` 单独存 `dsh-liang-intensity-skin.enabled.v1`，与选项记录分开，注释写明动机——「防止老客户端写选项记录时把用户关掉的皮肤又打开」。本仓 pref 是单键 + `SpecV` 归一（[10-themes.js:176-255](../src/10-themes.js#L176-L255)）。只有在「将来出现第二端/第二版本写同一份 pref」时才会咬人，**现在不改**。
- **O2 资源前缀**：上游用 `/plugins/<packageId>/assets/`，本仓用 `/dsh-zhuoer-theme/assets/`。本仓的自有前缀在宿主将来保留 `/plugins/` 命名空间时更安全，**维持现状**。

## 2. 已对齐（只登记，不动）

| 上游做法 | 本仓对应 | 证据 |
|---|---|---|
| 路由逐条 `kind:'exact'` + 路径白名单 | 同 | [index.js:297](../index.js#L297) 起 6 处 |
| `nosniff` | 有（texture 端点） | [index.js:371](../index.js#L371) |
| `prefers-reduced-motion` 全局兜底 | **更彻底**：`*,*::before,*::after` 统一压到 0.001ms | [client.js:8576](../client.js#L8576) |
| `isolation: isolate` 控层叠上下文 | 有 | [client.js:7637](../client.js#L7637) |
| 单根数据锚点，关掉即整套失效 | **更细**：`html[data-zr-base/state/sharp/a11y-hit/mdhead/proc]` 多轴 | [client.js:8786-8800](../client.js#L8786-L8800) |
| 多窗口 `storage` 事件同步 | 有 | [client.js:12562](../client.js#L12562) |
| 宿主明暗不硬写偏好 | **更强**：宿主 preference 是唯一真源，双向同步 + 同值事件丢弃防死循环 | [README.md:215-228](../README.md#L215-L228) |
| `ctx.effect` 释放 / `ctx.inject` 等 `webServer` | 有 | [index.js:679-684](../index.js#L679-L684) |
| 偏好 schema 带版本 | **更强**：`SpecV` + 单调递增 + `specFromNewer` 标记 | [10-themes.js:176](../src/10-themes.js#L176) |
| 诊断输出可复制 | **更强**：`<html data-zr-glass>` + `debug=1` 探针 + 报告端点落盘 | [client.js:8297](../client.js#L8297) |
| 构建期注入版本号 | 有（`PVERSION` + `verify:version`） | [package.json:23](../package.json#L23) |
| 每条点状修复带 issue 号与根因注释 | 本仓注释密度更高 | — |

## 3. 不抄（含理由）

| 内容 | 理由 |
|---|---|
| 滑块绑定推理等级 | 把「模型档位」与「外观」耦合，让主题承担非主题职责。卓尔主题是配色产品，不需要这条路；且它会顺带把「调外观=改模型参数」变成隐式行为。 |
| 人物序列图 + 逐帧解码加载器 | 需要 24 张 WebP + 预加载/重试/竞态管理。本仓底图是「单图 + CSS 混合模式」，且观感已按「若隐若现线稿 / 水墨构图」定稿（3200×2000 那套标定）。换架构换不来收益。 |
| 粒子系统 | 常驻 canvas + rAF，与宿主虚拟滚动/长会话的确定性冲突；上游自己也把它做成默认关闭。 |
| 档位配色插值（`paletteForFrame`） | 色彩连续是它的产品形态。本仓是 12 套离散配色 + 锚点派生，连续插值会毁掉「每套主题有身份」这件事。 |
| 从固定 npm 包自更新 | 绕过插件市场与版本豁免策略。本仓分发走 npm + 自建索引，**用户侧的更新入口应当归市场**，不由主题自己装卸。 |
| 小数描边（`border:1.5px`、`inset 0 0 0 .5px`） | 与 PTC 评审定下的 B3.2 纪律相反（描边对齐盒子而非描边本身）。上游不忌小数，是它的选择；本仓有 `verify:dpi` 门在守，不回退。 |
| 透明化宿主底色 + 自绘 stage 层 | 与「宿主伪元素落点已被占用」是同一问题的另一种解。本仓的 `::before + inset:0` 已成立且更省 token（PTC 报告 B3.4 已核实非 tile）。 |

## 4. 建议落地顺序

1. **L1**（半天量级）：一处 `slots.inject` + smoke-panel 扩一断言。用户可见收益最直接。
2. **L2**（一天量级）：抽纯函数 + 新测试脚本 + 改 `maxAge`。冒的是「将来字体一换老用户看不到」的风险，属于早修早省。
3. **L3**（长期规则）：不排期，写在 `docs/backlog.md`，随下次动选择器时执行。
4. **L4**（立项）：先回答「准不准加 playwright-core 这一个 devDependency」，答案决定做真夹具还是静态近似。

每条均独立可回滚，改完只本地提交、不推送（沿用本仓纪律）。

## 5. 待核实（不许当结论用）

1. 上游 `updater.ts` 的「不降级 / 不自行卸载」我只读到 README 描述（「不会把较新的本地预览版降级为较旧的正式版」「不自行卸载、不强制安装」），**未读实现**。
2. 上游 `test-client-runtime.mjs` 的断言强度未知（34KB 未读）。L4 的「可行」目前只由 README + compatibility-validation 的转述支撑。
3. 上游 `ambient.ts` / `motion.ts` 的资源释放做得如何未读；§3 判「粒子不抄」是产品判断，不是对其实施质量的评价。
4. 本仓 `[class*=` 的实际行数未在本轮重测（引用的是 PTC 评审时的 607 行，v0.6.24 口径）。
5. L2 的「字体陈旧缓存」是本轮推导出的风险，**未在真机上复现过**（需要「装旧版 → 升级 → 强刷前后对比」一次实测才算证实）。

## 6. 落地记录（2026-11-29，同日实施）

| 条目 | 状态 | 落点 | 验证 |
|---|---|---|---|
| L1 设置双入口 | **已落地** | [src/30-quicknav.js](../src/30-quicknav.js)（注册 + `zrThemeNameOf`）、[scripts/smoke-panel.mjs](../scripts/smoke-panel.mjs)（三态断言） | `smoke-panel` OK；**负向**：注册名写错一个字母 → 门报「没有注册 plugins.bundle.config」 |
| L2 资源条件请求 | **已落地** | [index.js](../index.js)（`assetEtag` / `assetResponse` / HEAD / maxAge 86400）、新增 [scripts/test-asset-etag.mjs](../scripts/test-asset-etag.mjs) 并接进 `npm test` | 13 项断言 OK；**负向**：304 改成永远 200 → 4 条断言红 |
| L3 结构锚点优先 | **规则已入档** | [contracts/host-contract.json](../contracts/host-contract.json) 的 `selectorPolicy`、`verify:host` 打印占比、[docs/backlog.md](backlog.md) 第 7 条 | 当前占比 **31%**（16 条属性 / 52 条宿主依赖） |
| L4 宿主夹具回归 | **已落地（选项 C）** | 新增 [scripts/verify-host-fixture.mjs](../scripts/verify-host-fixture.mjs)：CDP + Node 内置 WebSocket，零 npm 依赖 | 真机空态页 12/36 片段、7/16 属性命中，6 条关键锚点全中；**负向**：`--selfcheck` exit 1；无 `--url` 时 SKIP exit 0 |

- 全量门禁：`npm test` **exit 0**（`verify:all` 30 项 + 31 个测试脚本）。
- 中途踩到的一次真红：给 README 中文功能表加一行后，`verify:readme` 报「中英结构不对齐：tables 中文 104 / 英文 103」——补 `README.en.md` 后转绿。这类门有用，别绕过。
- **未提交**：改动都在工作区，没有 `git commit`、没有推送。
- **仍未做真机验证**：L1 的入口要重启宿主才能在「设置 → 插件 → 卓尔主题」看到；L2 的浏览器协商行为要 DevTools Network 面板确认一次 `304`。两者都属「代码绿 ≠ 真机绿」，不要当成已验收。
