# 卓尔主题 × DSH 官方契约对照（2026-11-30）

> 这份报告只回答一个问题：**在官方契约里，本插件的实现形态是不是最贴合的**。
>
> 它不是第四轮代码审计。前三轮（[11-26](audit-2026-11-26.md)、[11-28](audit-2026-11-28.md)、[11-29](review-2026-11-29.md)）已经把「症状取证 + 自建门禁」这条路走完；这一轮做的是**自顶向下读官方原文，反观形态**。
>
> 所有「官方怎么说」都取自本机 `app.asar` 内的原始文档与源码（宿主 `0.2.2-rc.5`），每条附可复现命令。凡是我没法静态判定的，单列「需运行时」而不是写成结论。

---

## 0. 结论

**7 项里：1 项符合、5 项有理由的次优、1 项明确偏离。**

| # | 项 | 判定 | 一句话 |
|---|---|---|---|
| 1 | client-modules 装配 | ✅ 符合 | `platform/inject/immediately` 齐备；`immediately` 对主题是必要而非浪费 |
| 2 | 资源分发 | ⚠️ 次优 | **字体必须自建路由**（官方 assets 只收 5 种图片格式）；但 **bg/logo 本可走官方路由**，且字体用了绝对路径 |
| 3 | capability 与端点 | ⚠️ 次优 | 接缝用法合规；7 个端点里 `pref` 镜像最有官方替代候选 |
| 4 | market 摘录 | ⚠️ 次优 | 摘录**准确**，但漏 3 条硬约束，且没标原文出处 |
| 5 | 快捷键 | ❌ **偏离** | 官方有 `ctx.shortcuts` 服务，插件全部用裸 `keydown` |
| 6 | 设置落位 | ⚠️ 次优 | 已用 `settings.section`，但主题面板/速选/编辑器自建 DOM |
| 7 | Theme 服务面 | ⚠️ 次优 | 只用了读面（`getTheme`/`listTokens`），没碰官方的**注册面** |

**最值得动的不是能力，是协调**：第 5 项是唯一「官方给了通道却没走」；第 7 项是结构性竞合——插件与官方主题包在同一个 `webserver/index-inject` 事件上写同一组 body 属性，靠「谁先写谁后写」分胜负。

---

## 1. 取证方法（新增，可复现）

宿主把官方文档、源码、校验器全打进 `app.asar`（199.4 MiB，21722 个条目，其中 `dsh/docs/` 下 **495 个文件、中英双语**，含少量配图）。asar 头部就是一张完整文件表，可按 offset 精确取单文件——不需要把整包当文本流正则扫描。

新增脚本 [`scripts/asar-extract.mjs`](../scripts/asar-extract.mjs)：

```bash
# 列目录
node scripts/asar-extract.mjs list "docs/subsystems"
# 精确取一篇（不做全文扫描）
node scripts/asar-extract.mjs cat "dsh/node_modules/@deepseek-ai/dsh/docs/subsystems/client-modules.zh.md"
# 在官方文档里检索
node scripts/asar-extract.mjs grep "package assets" --ctx 1
```

> 之前仓里的取证是 [`scripts/gen-host-text.mjs`](../scripts/gen-host-text.mjs) 那种「按 latin1 流式正则扫整包」。查个别字符串够用，查「官方这篇文档怎么写的」基本不可行——这也是为什么官方原文一直躺在包里却没人读。

---

## 2. 逐项对照

### 2.1 client-modules 装配 —— ✅ 符合

**官方**（`docs/subsystems/client-modules.zh.md`）：
> 包加入这张表的方式，是在自己的 package.json 中声明 `dsh.client`（`platform: 'web'`、可选的 `inject` 边、可选的 `immediately`），并在 `exports["./client"]` 导出构建好的 bundle。
> `immediately` 标记第一阶段的 registration barrier；同一 combo 中的 row 共享脚本传输。

**我们**：[`package.json`](../package.json#L107) 三件齐备（`platform: web` / `immediately: true` / `inject: [ui-theme, ui-settings]`），`exports["./client"]` 指向 1.2 MB 的 [`client.js`](../client.js)（12867 行）。

**判定**：符合。`immediately: true` 是**必要**的——主题要在首屏绘制前生效，否则闪白；这跟「prefetch 一支大 bundle」是同一件事的两面，不是可选项。

**唯一可议**：1.2 MB 在 stage-one prefetch 上。理论上可拆成主题（立即）+ 编辑器/速选（懒加载），但作者已在 [feedback §2.4](feedback-2026-11-29.md#L90) 论证过「一个 client bundle 只能有一个 factory 被 apply、服务缺失不拖累主题」，拆包会把「主题」和「服务依赖」重新耦合。**结论：保持现状，不构成缺陷。**

---

### 2.2 资源分发 —— ⚠️ 次优（一半必要，一半可以更好）

**官方**（`dsh-client-modules/src/assets.ts`，逐字）：

```ts
export const PACKAGE_ASSET_MEDIA_TYPES: ReadonlyMap<string, string> = new Map([
  ['.svg', 'image/svg+xml'], ['.png', 'image/png'], ['.webp', 'image/webp'],
  ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'],
])
```

配合 `client-modules.zh.md`：`/plugins/<package>/assets/<path>` 提供包发布的**图片**，带 ETag/304、长期 immutable 缓存、404/405 语义。

**我们**：[`index.js`](../index.js#L16-L31) 自己注册三条 exact 路由，`/dsh-zhuoer-theme/assets/{bg,fonts,logo}/`，为此要 `web:serve` capability，还专门处理「同一 server 装两个 profile 时重复注册」的硬错误（`index.js:493-499`）。

**判定 —— 分三块**：

| 资源 | 体量 | 官方通道能否覆盖 | 判定 |
|---|---|---|---|
| 字体 `assets/fonts/` | **24 file / 4.42 MiB** | ❌ 白名单只有 5 种图片格式，**woff2 不在内** | 自建路由**必要**，不是重复造轮子 |
| 底图 `assets/bg/` | 26 file / 463.8 KiB（24 webp + 2 svg） | ✅ `.webp` / `.svg` 恰好在白名单 | 本可迁到 `/plugins/dsh-zhuoer-theme/assets/…` |
| 图标 `assets/logo/` | 1 file / 0.7 KiB（svg） | ✅ | 同上，收益最小 |

**另外两处细节**：

1. **绝对路径**。官方 `assets.ts` 的注释写得很明确：*「The reference is relative to the shell document, like every other app-owned route, so it resolves under any document mount」*。官方自己的字体样本 `brand-font.css` 也用相对 `url(./montserrat-regular.woff2)`。而我们是 [`src/10-themes.js:114`](../src/10-themes.js#L114) 的 `const FONT_BASE = '/dsh-zhuoer-theme/assets/fonts/'`——**根绝对路径**。只要宿主不是挂在 `/`（例如反向代理到子路径），24 个 `@font-face` 会全 404。宿主默认挂在根，所以现在没暴露，但这是可移植性差异，不是风格问题。
2. **缓存**。bg `maxAge: 300`、fonts `maxAge: 86400`（`index.js:23-29`），官方是 immutable。字体内容是随版本固定的，一天过期并非必要。

**建议（可选，非必须）**：bg/logo 迁官方路由能拿到 ETag/304 与 immutable，但要把 26 个文件的构建期 emit、URL 改名（带 12 位 sha1 rev）、引用与 `verify-assets` 对账一起改，收益中等、改动面不小。**优先级低于第 5 项。** 相对路径那半条可以单独做，成本低。

---

### 2.3 capability 与 7 个端点 —— ⚠️ 次优

**官方**（`docs/capability-seams.md:758`）：
> `ctx.webServer` | `core` | 提供方 `host-webserver` | 消费方 `client-connection` / `client-modules` / `client-hmr` | *Plain node:http carrier: named-route registry, index transform taps*

**我们**：`index.js:486` 用 `ctx.inject(['webServer'], …)` 等它到位，`index.js:494-499` 用 `ws.register({ kind: 'exact', path, handler })`。**用法与接缝定义一致**：没有硬取 `ctx.webServer`（那样在服务缺失时会抛穿），也没有假设 prefix 路由。

**7 个端点**（[`package.json`](../package.json#L133-L141) 的 `dsh.disclosure.endpoints`）逐条看必要性：

| 端点 | 用途 | 官方是否有更贴合的替代 |
|---|---|---|
| `/api/report` | 客户端诊断写盘 | 无（宿主无客户端日志回传面）→ 必要 |
| `/api/nonce` | 本进程会话随机数 | 无 → 必要（防跨标签页伪造生成请求） |
| `/api/texture` | 回传对话里生成的底纹字节 | 无 → 必要 |
| `/api/gen-theme` | 代理宿主 `ctx.get('llm')` 生成主题 | 无「浏览器侧调模型」的官方面 → 必要 |
| `/api/last-theme` | 进程外读取上次配色 | 无直接对应 |
| `/api/boot-colors` | 客户端回传首屏实际配色 | 无 |
| **`/api/pref`** | **偏好镜像（跨实例接续）** | **有候选**：`ui-settings` 的「Host 支撑的偏好」 |

最后一条值得单说。官方 `dsh-client-ui-theme/README.zh.md` 写：主题设置存 `ui-theme` 命名空间，*「每次通过的变更经 Host settings API 写入」*，持久化边界由 `ui-settings` 的「Host 支撑的偏好」拥有。我们自建 `pref.json` 镜像 + 一个读写端点，代价是**自己处理 profile 目录推导**——11-29 的 P0（符号链接安装下写进全局目录、desktop 与 web 串味）正是这笔成本的账单（[feedback §1 E7](feedback-2026-11-29.md#L34)）。

**判定**：接缝合规；`pref` 镜像的自建存储是「有官方替代但替代不全」的状态——插件的偏好含自定义主题、底纹、字号档，超出 `ui-theme` schema。**不算偏离，但应记入未来的收敛候选。**

---

### 2.4 market 摘录 —— ⚠️ 准确但漏 3 条

**官方原文**在 `dsh/docs/user/guide/plugin-market.zh.md`（10.5 KiB），[`docs/official-requirements.md §1.2`](official-requirements.md#L30) 是它的手工摘录。

逐条核对结果：**摘录的 5 条判断全部成立**（LocalizedText 必须含 `en`、图标可内联 `data:` 或相对 URL、索引 URL 必须 `http(s)` 且不含凭据/片段、生成器只列未弃用非 private 且声明 `dsh.bundle` 的版本、`format: 1`）。

但原文有三条硬约束**没有进摘录**：

1. **索引默认不超过 128 MiB**（`## 发布索引`）
2. **指向其他源的绝对图标 URL 必须使用 `https:`**（`## 发布索引`）
3. **「DSH 在每一层都忽略未知的对象字段」**（`## 索引格式参考`）

第 3 条尤其值得写进文档：11-29 那轮花了不少时间逆向 `parseMarketIndex` 才发现 `plugins[].version` 会被丢弃（[review §5](review-2026-11-29.md#L137)）；其实官方原文里一句话就说了。

**判定**：摘录质量比预期好（不是「失真」，是「不全」）。真正的问题在**出处**：这页写「通过 `dsh-primer` 的镜像核对，镜像钉在 `rc.3`」，而宿主是 `rc.5`、原文就在本机 `app.asar` 里。**建议把 §1 的依据改成 `app.asar` 内的原文路径 + 上面那条 `cat` 命令**，二手镜像只做交叉验证。

---

### 2.5 快捷键 —— ❌ 明确偏离（本轮唯一硬伤）

**官方**（`dsh-client-shortcuts/README.zh.md` 逐字）：
> 功能插件在 `ctx.effect()` 中通过 `ctx.shortcuts` 注册命令。每个命令为 `desktop:macos`、`desktop:windows`、`desktop:linux`、`web:macos`、`web:windows` 和 `web:linux` **显式声明默认值**；省略的配置不绑定按键。
> 服务接收物理 `code`，按设备展开 `primary`，并**拒绝重复 ID 和任一支持配置中重叠的默认键位**。同一可观察目录提供名称、键帽、已修改标记和**键位冲突**。

**我们**：全部是裸监听——

- [`src/19-quick-pick-mount.js:107`](../src/19-quick-pick-mount.js#L107) `document.addEventListener('keydown', onKey, true)`
- [`src/22-editor.js:103`](../src/22-editor.js#L103) 同上

**后果（四条，都可验证）**：

1. 不出现在「快捷键速查」里——用户不知道有 Cmd/Ctrl+K
2. 用户**不能重绑**（官方命令走 `dsh.keybindings.v1` / `userData/keybindings.json`）
3. **不参与官方冲突校验**——官方会拒绝重叠默认键位，自建监听不会
4. 优先级语义不一致：官方说「所有有效绑定优先于原生操作、编辑器、终端、内嵌页面」，我们手工选的捕获阶段（`true`）是在**赌**这个顺序

**Cmd/Ctrl+K 与宿主冲突吗？** 静态查了：整包含 `KeyK` 的只有 10 处，全是键盘枚举表（`e[e.KeyK=41]`），`MetaKey` 只命中 luckysheet 内部。**未发现冲突**，但静态不足以定论——准确判定要运行时读 `ctx.shortcuts` 的命令目录（`cordis_inspect_query` 或真机速查面板）。

**附带发现（字号 × 官方快捷键）**：官方把 `Cmd/Ctrl + =` / `-` 保留给**正文、代码、终端三组一起变**（`desktop-font-size-shortcuts/guide.zh.md`）。而 [`src/16-font-scale.js`](../src/16-font-scale.js#L29) 的 `ZR_FONT_ROLES` **也包含 `terminal`**，但 [feedback §7](feedback-2026-11-29.md#L508) 记着「终端 xterm 内的字号：架构限制，刻意不做」。这两处说法需要对齐——如果插件确实写了 `--dsh-terminal-font-size` 而 xterm 不认，那就是**写得进、看不见**的第三个真源。**列为需真机项。**

> 作者在代码里已论证「不写用户偏好」（[`16-font-scale.js:23-25`](../src/16-font-scale.js#L23)）：*插件替用户改偏好会与宿主设置页互相覆盖；档位是视图层缩放，不该污染用户偏好*。这个判断成立，且与第 5 项无关——**视图层缩放与命令注册是两件事**。

---

### 2.6 设置落位 —— ⚠️ 次优（混合，有理由）

**官方**（`cookbook/adding-a-settings-card.zh.md`）：
> 在操作开始时读取 `.get()`…自定义插件页面从 Plugins 页面所有者接收 `form.state` 和 `form.mutate(operations, expectedRevision)`。
> 注册进 `plugins.detail.actions`（页头控件）、`plugins.detail.badge`（标题旁标签）或 `plugins.detail.section`（页面内容之下的区块）。

**我们**：
- ✅ 已用官方槽：[`src/30-quicknav.js:1257`](../src/30-quicknav.js#L1257) `ctx.slots.inject('settings.section', …)`（还有 `settings.section.icon`）
- ⚠️ 主题面板（`src/21-panel.js`，447 行）、速选（`src/18-quick-pick-ui.js`）、编辑器（`src/22-editor.js`，1755 行）是**自建 DOM**，不走 slot

**判定**：混合，且自建部分有理由——[`src/18-quick-pick-ui.js:10-11`](../src/18-quick-pick-ui.js#L10) 注释写得很清楚：*速选要在任何页面都能唤起，而 `settings.section` 只在设置页里渲染*。

**唯一能问的**：~~主题面板也应至少有一个 `settings.section` 入口~~ —— **这条判断错了，2026-11-30 已更正。**

`settings.section` 里 `zhuoer-theme`（order 4）**一直是在的**，`plugins.bundle.config` 也有。
真正的问题是**它们注册在快捷导航模块里**（`src/30-quicknav.js`）——而导航模块靠
`ctx.inject(['slots','sidebarRightTabs','sidebarRight'])` 是可缺失的，服务不到位时
导航不激活、设置入口跟着消失。所以正确表述是「**解耦**」而不是「补加」。
落地见 [`docs/feedback-2026-11-30.md`](feedback-2026-11-30.md) §2b（自我更正）与 §1 第 5 项。

---

### 2.7 Theme 服务面 —— ⚠️ 次优（结构性竞合）

**官方**（`dsh-client-ui-theme/README.zh.md` 逐字）：
> **第三方主题可通过 `ctx.theme` 注册别名 token 覆盖**。
> 组合可以通过 `ctx.theme` 注册带别名 token 覆盖的第三方主题 id；覆盖层按注册顺序折入活动快照的 token 中。

**我们**：只用了**读面**——`theme.getTheme()` 拿 `fontSizes`、`Theme.listTokens` 拿 token 清单（真机 236 个）；配色走的是**全量 CSS 变量注入**（224 个 token）+ 自建首屏注入。

**实测到的竞合证据**：

官方 Host 半（`dsh-client-ui-theme/lib/index.js`）：
```js
ctx.on("webserver/index-inject", (table) => {
  table.push(...bootThemeInjections(config.preference.get(), …), { prepend: true })
})
```
插件（[`index.js:924-937`](../index.js#L924)）：
```js
ctx.on('webserver/index-inject', function (table) {
  table.push({ kind: 'style', text: zrBootStyleCss(colors) })
}, { prepend: true })
```
**两家在同一个事件、同一个 `prepend` 位置、给同一个 `body` 写背景色/字号属性。** 官方 body script 用 `document.body.style.setProperty`，插件 [`src/16-font-scale.js:135`](../src/16-font-scale.js#L135) 也用 `document.body.style.setProperty` 写同一组变量——**谁后写谁赢，没有协调机制**。这正是 11-29 真机记录里「E2/E4 双向互不感知」的架构根因：不是某条通路坏了，是两家在用同一把钥匙开同一把锁。

**为什么不能简单改**：~~官方 `ThemeDefinition` 只支持**别名 token 覆盖** + 图标替换，而插件要覆盖 224 个 token（含非 alias 的 specific 层）+ 底纹 + 字体 + 字号档，官方注册面装不下。~~

**2026-11-30 补证：这句话原来含糊，现在查清了 —— 而且方向要修正。**

「装不下」的真实原因是**方案维度**，不是数量也不是 alias 限制：

| 通道 | 类型 | 数量上限 | 名字白名单 | 能否带明暗两套 |
|---|---|---|---|---|
| `ThemeDefinition.tokens`（`ctx.theme.register`） | `Record<string, string>` | **无** | **无** | ❌ **不能**：`ThemeDefinition.colorScheme` 是 `'light' \| 'dark'` 单值，一个注册 id 只代表一种方案 |
| `ctx.theme.overrideTokens` | `Record<string, {light, dark}>` | **无** | **无** | ✅ 一次调用带两套 |

证据（官方源码 `dsh-client-ui-theme/src/client/index.ts`）：
- `export type ThemeTokens = Record<string, string>`（第 56 行）
- `export type ThemeTokenOverrides = Record<string, ThemeTokenModes>`
- `validateOverrides()` 只校验**值形状**（必须 `{light: string, dark: string}`），
  **逐个条目检查名字的代码根本不存在** —— 所以「非 alias 的 specific 层装不下」这个说法是错的
- `ThemeDefinition.colorScheme: 'light' | 'dark'`（单值）—— 真正的限制在这里

**所以：我们走 `overrideTokens` 而不是 `register`，不是回避官方接口，是技术上只能这样。**
`register` 一个 id 只能表达一种方案；要表达「224 个 token × 明暗两套」，
只有 `overrideTokens` 的 `{light,dark}` 双槽能做到。

**真机实测（2026-11-30）**：插件自检口 `window.__dshOpenclawSkin` 报
`{theme:'zhuoer', scheme:'dark', tokens:233, overrideApplied:true, version:'0.7.6'}`
—— **一次调用装了 233 个，没截断、没报错**。
233 = 主题自带 224 + 运行时派生 9（`--dsw-shadow-lv3`、`--dsw-font-markdown-code`
/`-code-block`/`-code-block-small`、以及 5 个 `--zr-*` 私有变量），算术精确吻合。

**唯一的值约束**：每项必须 `{light, dark}` 两槽，方案无关的 token 也要重复写一遍；
传裸字符串会被**整批**拒绝并抛教学式 `TypeError`（插件 [20-tokens.js:1195](../src/20-tokens.js#L1195)
的注释记的正是这条）。

**剩下的真正差距不在 token 通道，而在通道之外**：选择器规则、`!important` 层、
底图分层、字体文件与字号档 —— 这些本来就不是 CSS 变量，任何 token API 都装不了。
这也解释了为什么我们还保留一层 `!important` 的 CSS 变量表作为兜底。

**能做的**：至少把「首屏注入」与官方顺序做成**显式约定**（读官方 Graph 的 batch 顺序，或改成 CSS `calc()` 叠加而不是覆盖），而不是靠 `prepend` 抢先后。**列为需真机项。**

---

## 3. 汇总与判读

### 3.1 静态可判定

| 判定 | 项 | 证据 |
|---|---|---|
| ✅ | client-modules 装配（`platform/inject/immediately`） | `package.json:107-114` |
| ✅ | capability 接缝用法（inject + exact route） | `index.js:486,494-499` |
| ⚠️ | 字体必须自建路由（官方只收 5 种图片格式） | `assets.ts` 白名单 |
| ⚠️ | bg/logo 本可走官方 assets 路由 | `index.js:23-26` vs 白名单 |
| ⚠️ | 字体 URL 是根绝对路径，非文档相对 | `10-themes.js:114` |
| ⚠️ | market 摘录漏 3 条硬约束 | `plugin-market.zh.md` |
| ❌ | 快捷键未走 `ctx.shortcuts` | `19-quick-pick-mount.js:107`、`22-editor.js:103` |
| ⚠️ | Theme 只读不注册，与官方抢 index-inject | `index.js:924` vs `ui-theme/lib/index.js` |

### 3.2 需运行时 / 真机（本轮不下结论）

1. Cmd/Ctrl+K 是否与宿主现有命令冲突 → 读 `ctx.shortcuts` 目录
2. `--dsh-terminal-font-size` 写了之后 xterm 是否真的跟随 → 真机逐元素量
3. 非根 mount 下 `/dsh-zhuoer-theme/assets/fonts/` 是否 404 → 用子路径代理/隔离 profile 起一次
4. 官方 `theme/change` 快照是否包含插件的注入值（决定第 2.7 的竞合是否可被观测）

---

## 4. 与前三轮的关系（不重复）

| 前三轮做过 | 这一轮新增 |
|---|---|
| 症状取证：字号三真源、偏好目录、token 覆盖、对比度、`!important` 棘轮 | **契约形态**：`ctx.shortcuts` / `ctx.theme.register` / package assets 白名单 / `immediately` 语义 |
| 用 latin1 流式正则扫 `app.asar` | **结构化抽取**官方 495 篇文档 + 包源码（`scripts/asar-extract.mjs`） |
| `official-requirements.md` 依据二手镜像（rc.3） | 直读 **rc.5 原文**，并核对出摘录漏了 3 条 |
| 判读记录里「宿主丢弃 schema 外字段」是逆向出来的 | 官方原文一句话写着「每一层都忽略未知的对象字段」 |

---

## 5. 建议动作与落地状态（2026-11-30 更新：6 项已全部处理）

| # | 建议 | 状态 |
|---|---|---|
| 1 | **【高】快捷键迁到 `ctx.shortcuts`**（第 2.5 项）——唯一硬偏离 | ✅ **已做**。键位换到 `Cmd/Ctrl+Shift+K`（`Ctrl/Cmd+K` 还给宿主的会话搜索），真机验收：进官方目录、「速选」可开可关、全目录零冲突、宿主键未被侵占。过程中踩到 3 层坑（默认键位重叠 → 整个应用 boot 失败 / `regions` 缺 `editable` / `modals` 缺自身模态 id），台账见 [feedback §2](feedback-2026-11-30.md#2-过程台账现象--根因--影响--处置--状态) |
| 2 | **【中】字体 URL 改文档相对**（第 2.2 项） | ✅ **已做**。`src/10-themes.js` 的 `ZR_ASSET_BASE`（无前导斜杠）；根部署下解析结果与原来逐字节相同 |
| 3 | **【中】`official-requirements.md §1` 依据换成 asar 原文**（第 2.4 项） | ✅ **已做**。新增 §0b「怎么读官方原文」+ 复现命令；§1.1 补第 8/9 条；§1.2 补 3 条遗漏 |
| 4 | **【低】bg/logo 迁官方 assets 路由**（第 2.2 项） | ✅ **已做**（原本建议「可以只做一半」，实际做全）。`build-assets` + `sync-assets` + `exports["./assets/*"]`；真机：`immutable` 一年、路径即 ETag、SVG 带 CSP。字体仍自建（woff2 不在官方白名单） |
| 5 | ~~【低】主题面板加一个 `settings.section` 入口~~ | ✅ **已做，但方向改正**：不是「补加」（本来就在），是「**解耦**」——三处入口从可缺失的快捷导航模块移到主题自身（`src/26-settings-entries.js`）。见 §2.6 的更正 |
| 6 | **【观察】`pref` 镜像向 Host settings 收敛**（第 2.3 项） | ⏸ **记录不改**。理由（能力不对等，非偷懒）与重新评估条件在 [`docs/backlog.md`](backlog.md) §0c |

> 额外发现（不在原 6 项内）：**字号档不影响终端**。终端读的是主题快照
> `theme.fontSizes.terminal`，`var(--dsh-terminal-font-size)` 在宿主里**零消费者**。
> 详见 [feedback §2 T7](feedback-2026-11-30.md)。这条**记录不改**——面板文案本来就
> 没承诺终端，写那个变量对未来宿主是防御性的。

---

## 附录：可检索的官方资料

```bash
# 官方文档总目录（495 篇，中英各半）
node scripts/asar-extract.mjs list "dsh/docs"
# 与本插件最相关的几篇
node scripts/asar-extract.mjs cat "dsh/node_modules/@deepseek-ai/dsh/docs/subsystems/client-modules.zh.md"
node scripts/asar-extract.mjs cat "dsh/node_modules/@deepseek-ai/dsh/docs/subsystems/client-resources.zh.md"
node scripts/asar-extract.mjs cat "dsh/node_modules/@deepseek-ai/dsh/docs/cookbook/adding-a-settings-card.zh.md"
node scripts/asar-extract.mjs cat "dsh/node_modules/@deepseek-ai/dsh/docs/user/guide/plugin-market.zh.md"
# 官方实现样本
node scripts/asar-extract.mjs cat "dsh/node_modules/@deepseek-ai/dsh-client-ui-theme/README.zh.md"
node scripts/asar-extract.mjs cat "dsh/node_modules/@deepseek-ai/dsh-client-ui-theme/lib/index.js"
node scripts/asar-extract.mjs cat "dsh/node_modules/@deepseek-ai/dsh-client-modules/src/assets.ts"
node scripts/asar-extract.mjs cat "dsh/node_modules/@deepseek-ai/dsh-client-shortcuts/README.zh.md"
```

> 宿主 `dsh --version` = `0.2.2-rc.5`；`app.asar` = 209,083,008 B，与 [contracts/host-contract.json](../contracts/host-contract.json) 记录的 `asarBytes` 一致（未因宿主升级失真）。
