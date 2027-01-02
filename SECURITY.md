# SECURITY

本文件说明 dsh-zhuoer-theme 的信任边界与数据流向。它不是安全审计结论，也不构成任何认证。

## 插件做什么

一个**纯客户端皮肤**：把 12 套内置配色（以及用户自己创建的自定义主题）映射成宿主的 `--dsw-alias-*` token。
除下列本机端点外，它不与任何外部服务通信。

## 网络出口

| 目标 | 何时发生 | 数据 |
|---|---|---|
| 宿主模型服务（`llm.stream`） | 用户在 DSH 对话框里让助手生成主题（工具 `zhuoer_theme_generate`） | 用户自己写的主题描述（≤ 4000 字符），外加固定的系统提示词 |
| 无其它出站请求 | — | 底图、字体、logo 全部走本机 `/dsh-zhuoer-theme/assets/*` |

AI 生成走的是**宿主已配置的模型通道**（与你在 DSH 里正常对话同一条路）。插件不内置 key，不自带 API 客户端，也不代理其它服务。

## 本机端点

| 端点 | 方法 | 作用 | 防护 |
|---|---|---|---|
| `/dsh-zhuoer-theme/assets/fonts/*` | GET | 字体（woff2） | 无（只读，随包分发的公开素材） |
| `/plugins/dsh-zhuoer-theme/assets/{bg,logo}/*` | GET | 底图与 logo | 宿主官方 package-assets 通道（文件名带内容指纹、immutable） |
| `/dsh-zhuoer-theme/api/texture` | GET | 回传对话里生成的底纹 | 同源校验；文件名限 `^[a-f0-9]{16}\.(jpg\|png\|webp\|svg)$`，无路径拼接余地；`nosniff` |
| `/dsh-zhuoer-theme/api/user-image` | GET/POST/DELETE | 用户上传底图的本机副本 | 同源校验；key 限 `^img_[a-z0-9]{4,32}$`；文件按内容指纹命名（`^[a-f0-9]{16}\.(jpg\|png\|webp\|svg)$`）；`nosniff`；请求留痕 |
| `/dsh-zhuoer-theme/api/last-theme` | GET/POST | 上次生效的配色 | 同源校验 |
| `/dsh-zhuoer-theme/api/pref` | GET/POST/DELETE | 主题偏好镜像（不含图片字节） | 同源校验 |
| `/dsh-zhuoer-theme/api/boot-colors` | GET/POST | 首屏实际生效的配色 | 同源校验 |
| `/dsh-zhuoer-theme/api/report` | POST | 客户端自检回传，写本机日志 | 同源校验 |

「同源校验」= `index.js` 的 `isOwnClient(req)`，**7 个 API 端点在进入任何业务逻辑之前都先过它**，两个条件满足其一即放行：

1. 请求带自定义头 `x-zhuoer-client: 1`。浏览器发起的**跨站**请求若带自定义头会先触发 CORS 预检，宿主不应答，请求根本到不了 handler。
2. 否则比对 `Referer` / `Origin` 的 host 与请求的 `Host` 头，一致才放行；两者都缺（如 `Referrer-Policy: no-referrer`）直接拒绝。

**这为什么不等于「DSH 访问检查」，以及为什么够用**：DSH web 的 `?token=` 是**实例级**鉴权，管的是「谁能打开这个页面」；端点一旦被页面里的脚本调用，请求已经带着同源上下文。本插件没有再校验宿主 token，是因为端点的威胁模型是「**别的网站**借用户浏览器打本机」（CSRF / 跨站探测），而上面两条恰好各封一条路；对「同一页面里的恶意脚本」它本来就挡不住，那是 Web 平台的固有限制（见下节）。

### 诚实的能力边界

- **同源脚本无法互相隔离**：任何跑在同一页面的插件脚本都能读到页面状态、甚至直接调用这些端点。这是 Web 平台的固有限制，不是实现缺陷。
- 自定义头 `x-zhuoer-client` 之所以是硬门槛：浏览器发起的**跨站**请求带自定义头会先触发 CORS 预检，宿主不应答，于是请求根本到不了 handler。

## 本机落盘

> 路径口径（0.7.5 起）：数据目录**按 profile 分开**，不再共用一个全局目录。
> 下面写作 `$DSH_HOME/profiles/<profile>/dsh-zhuoer-theme/`。
> 插件优先用宿主给的 `ctx.profileContext.dir`，其次是环境变量 `DSH_PROFILE`，
> 最后才按安装路径反推 —— 这样同一个 `dsh web` 里跑两个 profile 时两份偏好互不覆盖。
> 实际落在哪个目录，`plugin-status.json` 里的 `dataDir` 字段会自己写明。

| 路径 | 内容 | 生命周期 |
|---|---|---|
| `…/plugin-status.json` | 版本、挂载阶段、错误信息、本次实例的数据目录与 profile 名 | 每次启动 / 挂载各写一次 |
| `…/pref.json` | 偏好镜像（主题 id、明暗、字号等，与浏览器 localStorage 同一份） | 每次改设置 |
| `…/last-theme.json` | 上一次应用（含对话生成）/ 手动保存的主题规格快照 | 每次保存 |
| `…/boot-colors.json` | 首屏配色，避免启动闪白 | 主题变化时 |
| `…/client-report.log`（+ `.1`） | 客户端自检记录 | **默认关闭**（需 `localStorage['dsh-zhuoer-theme:debug'] = '1'`）；上限 2 MiB，超出轮转一次 |
| `…/user-images/`（A2，2026-12-01） | **用户上传的底图字节**（文件名为内容指纹 sha256 前 16 位 + 扩展名） | 上传时写；「恢复默认设置」连同映射表一起清 |
| `…/user-images.json` | 用户底图的 `key → 文件名` 映射（客户端按 `img_xxx` 引用，服务端按内容指纹命名） | 上传时更新；「恢复默认设置」清空 |
| `…/user-image.log`（+ `.1`） | 上传通路的**请求留痕**：方法、是否带客户端头、origin/referer、结果码、上传后的 key/file/字节数。**记不到任何图字节，也没有 UA** | 每次 `/api/user-image` 请求追加一行；上限 128 KiB，超出轮转一次 |
| 浏览器 `localStorage` 键 `dsh-zhuoer-theme:v1` | 主题偏好（主题 id、明暗、字号、圆角、对话宽度、快捷导航三态、底图引用键等） | 纯本机；「恢复默认设置」会整键删除 |
| 浏览器 `localStorage` 键 `dsh-zhuoer-theme:brandImage` | 品牌位图片的 data URL | 纯本机；用户清空后即删 |
| 浏览器 IndexedDB | 底图本体（用户自己选的图片，≤ 3 MiB/张） | 纯本机；删除主题时连带清理 |

**关于 A2 的服务端副本（2026-12-01）**：底图字节原先**只**在浏览器的 IndexedDB 里，而偏好（含底图引用键）
存在 localStorage + 服务端镜像 —— 换 origin（换浏览器、web profile 换端口、清站点数据）就只剩键、没了图。
现在上传的底图**额外**写一份到 `…/user-images/`（只在本机 `~/.dsh/` 下，不出网）。

**备份工具可见性（2027-01-02，issue #11）**：本插件按第三方协议 `dsh.dataDirs` 在 `package.json` 里声明了自己的数据目录，
外部备份 / 迁移工具据此自动发现，无需各自硬编码路径。声明内容与上面的落盘清单一致：
`pref.json` / `last-theme.json` / `boot-colors.json` / `user-images.json` 属配置区，
`textures/` 与 `user-images/` 属资源区；诊断 / 留痕日志（`client-report.log` / `user-image.log` 及其轮转档）
与原子写临时文件（`*.tmp`）**明确排除**，运行时状态文件（`plugin-status.json` / `tool-status.json`）也不在声明内。
声明只描述位置与分类，**不授予任何额外访问权限，也不会触发静默备份**。
覆盖范围是全局安装那一路径（`$DSH_HOME/dsh-zhuoer-theme/`）——profile 安装的数据目录在宿主控制面保留路径下，
协议不允许插件声明。

**偏好镜像有体积上限**：`/api/pref` 只收 **512 KiB**，超了回 `413` 且**不写盘**（盘上留旧值）。
大于上限的镜像（通常是全局底图的 data URL）只在本机生效、不会同步；面板页脚会明说这件事，
不再静默（2026-12-02 修）。

- **不出网**：这是本机文件，不是上传到网络；唯一的出站动作仍然只有在对话框里让助手生成主题（且需你主动触发）。
- **可清干净**：「恢复默认设置」会连 `user-images/` 目录与 `user-images.json` 一起删 —— 用户始终有一条明确的路径。
- **与 AI 产物分开**：`textures/` 装的是模型生成的图（工具写的），`user-images/` 装的是你亲手选的，两者互不干扰。
- **文件名按内容指纹**：同一张图重复上传不会产生第二份；扩展名走白名单（`.jpg/.png/.webp/.svg`），路径穿越无从下手。
- **单张上限**：服务端 4 MiB（客户端上传前已降到 3 MiB / WebP 0.92）。
- **为什么要留痕（2026-12-01 真机加的）**：`user-image.log` 只记请求元数据与结果码，不记图字节。
  真机上「上传没落盘」有两种完全不同的原因 —— 页面跑的是缓存里的旧客户端 bundle（**根本没发**），
  或发了被拒（403 / 413 / 坏 body）；这两种在磁盘上留下的痕迹**一模一样**（什么都没有），
  只能靠服务端这一侧区分。加了这一行之后，同类问题第一次就能定性，不用再靠猜。

**任何情况下都不会上传**你的偏好、底图或主题 JSON。唯一的出站动作是在对话框里让助手生成主题，且必须由你主动触发。

### 升级 / 迁移时的旧文件

0.6.x–0.7.4 把数据写在全局 `$DSH_HOME/dsh-zhuoer-theme/`。0.7.5 首次启动会做**一次性迁移**：
把 `pref.json` / `last-theme.json` / `boot-colors.json` 拷到 profile 目录，
**目标已存在就不覆盖**（避免拿旧的盖掉新的）。旧文件不会被删除，可自行清理。

## 用户可控输入如何进入样式（注入面）

这是本插件唯一的「用户输入 → 渲染」通路，所以逐条写明防护，而不是只声明「安全」。

| 输入 | 流向 | 防护 |
|---|---|---|
| 自定义主题的 token 值 | 拼进 `overrideTokens` 的 token 对象 | **双重白名单**：键必须匹配 `^--dsw-(alias\|specific)-[a-z0-9-]+$`，值必须是 `^#[0-9a-fA-F]{6}$`。不是六个十六进制颜色的值**直接丢弃**，所以值里不可能出现 `;`、`}`、`url(` 等 |
| 字体族名（下拉选择 / 对话生成） | 换进 `--dsw-font-*` 的族名段，再随其余 token 一起拼进 `<style>` 文本 | **字符白名单**：`sanitizeCustomSpec` 只保留非 ASCII（中文族名）、字母数字与空格 / 逗号 / 句点 / 下划线 / 连字符，上限 80 字符；`swapFamily` 再抹一遍花括号、分号、尖括号与反斜杠。**注意**：2026-11-30 审计发现这里原先只裁长度，而 token 是拼进 `<style>` 文本（不是 CSSOM 的 `setProperty`），族名里夹一个右花括号就能提前闭合声明所在的规则块——已修，回归用例见 `scripts/test-font-inject.mjs` |
| 用户上传的底图 / 品牌位图片 | 归一化后存 IndexedDB / localStorage | **品牌位**输入只接受 `image/png,image/jpeg,image/webp`（不接受 SVG），上传后经 canvas 重采样到最长边 512px 再存 localStorage。**底图**输入接受 `image/*`（**含 SVG**）——SVG 只经 CSS `url()` / `<img>` 引用进入页面（secure static mode：脚本不执行、外部资源不加载），**绝不内联进 DOM**；位图经 canvas 降采样到最长边 2560px 并重编码为 WebP 0.92（全局底图 1280px + JPEG 0.72），矢量**不重编码**（canvas 会把它变成位图）。重编码同时剥掉原始元数据 |
| 内置 SVG 纹理（`assets/bg/*.svg`） | 直接作为背景图 | 随包分发的静态资源，**不是用户输入**；作为 `background-image` 引用时 SVG 内的脚本不执行 |
| AI 生成的主题 JSON | 经 `sanitizeCustomSpec` 后才落盘 | 与手动输入走**同一个**校验函数（聊天卡片那条路径也必须复用，不得绕过）；非法 id、越界半径、超长标签全部截断或丢弃 |

**边界说明**：以上防线保护的是「不能让用户输入变成可执行代码」。它**不**保护「同一页面里的其它脚本」——
浏览器里同源脚本之间无法互相隔离，任何跑在同一页面的插件都能读页面状态、直接调本机端点。
这是 Web 平台的固有限制（见下方「诚实的能力边界」）。

## 诊断开关（默认全关）

- 客户端探针：`localStorage['dsh-zhuoer-theme:debug'] = '1'` —— 会让每次主题应用遍历 DOM 并逐元素 `getComputedStyle`，**只用于排障**。
- 服务端诊断：`DSH_ZHUOER_DEBUG=1` —— 只写请求元数据。
- 主题同步逃生阀：`localStorage['dsh-zhuoer-theme:mute-sync'] = '1'` —— 完全断开与宿主明暗偏好的同步。
- 主题上报：`$DSH_HOME/dsh-zhuoer-theme/client-report.log` 的内容**不含**你的提示词原文。

## 依赖与供应链

- 运行时依赖：**零**（`dependencies` 为空）。只 `peerDependencies` 声明宿主本身与两个宿主 UI 包，范围与 `engines.dsh` 同源（安装走廊见下）。
- 字体与底图随包分发在本机 `assets/`，不引用任何 CDN。
- 仓库声明 `engines.dsh` 与 peer 走廊；不相交的宿主会静默禁用该插件（见 README「已知边界」）。

## 报告问题

发现问题时，请把 `$DSH_HOME/profiles/<profile>/dsh-zhuoer-theme/plugin-status.json` 的内容附上
—— 它只含版本、挂载阶段、错误信息与数据目录路径，不含任何用户数据。

## 已知边界（不做的事）

这些不是遗漏，是明确的取舍，写在这里以免被当成缺陷重复报告：

- **不做 CSP 头**：本插件是宿主页面里的一个客户端 bundle，没有自己的文档上下文，加不了 CSP；
  防护靠上面那张「注入面」表。
- **不校验底图内容是否「合适」**：只校验类型与尺寸，内容由用户自己负责。
- **不防「用户自己把恶意 CSS 写进自定义主题」**：六位十六进制颜色的白名单已经堵死了这条路，
  所以不需要额外的「内容审核」。
- **不代理任何外部服务**：AI 生成走宿主已配置的模型通道，插件不内置 key、不自带 API 客户端。
