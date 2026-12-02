# dsh-zhuoer-theme（卓尔主题）

> **中文** ｜ [English](README.en.md)
>
> README 只维护中英两版（界面本身支持 8 种语言）；市场卡片的多语言标题与描述见 `locale/*.json`。
>
> **使用手册**：[wiki](https://github.com/zuoyunlai/dsh-zhuoer-theme/wiki)（安装升级 / 设置面板导览 / 自定义主题 / AI 生成 / 底图与玻璃 / 字号与排版 / 常见问题 / 安全与隐私）

给 DSH 换整套配色的皮肤插件：**12 套内置主题 + 12 套风格预设 + 自定义主题编辑器（AI 生成 / 图片取色 / 逐色微调）**，还能**直接在对话框里用一句话生成整套主题**。

- 配色走宿主主题服务：`ctx.theme.overrideTokens()` 把每套主题映射到 DSH 的 `--dsw-alias-*` token（每套 224 个），不劫持 DOM 结构、不注入宿主组件。
- **纯本地**：没有账号、没有遥测、不请求外部网络。唯一的联网行为是你在编辑器里点「AI 生成」时，插件通过**宿主自己的模型**补一组锚点色。
- 明暗三态（浅色 / 深色 / 跟随系统）与宿主「通用设置 → 外观」**双向同步**，两边改任一边都会一起变。
- 当前版本 **0.7.10**，MIT。

## 一眼看清

![自定义主题编辑器：左边调色，右边是真实界面在实时变](docs/images/editor.png)

_真机截图：左侧抽屉只放 8 组锚点，右侧是宿主真实界面在跟着变——不是效果图。_

![12 套内置主题 · 各自一套配色语言](docs/images/theme-grid.png)

- **12 套内置 + 12 套风格预设**，每套都出明/暗两档（深色不是由浅色反算）。
- **对比度有台账**：681 组正文/提示/语义色在两档底色上 ≥ 4.5:1，`npm run coverage` 可复核。
- **主题工程，不是皮肤包**：8 组锚点派生 156 个 token，另有两个**关系倍率**（层次分离 / 遮罩浓度）管色值表达不了的东西；能按图本地取色、能在对话框里一句话生成。
- **可访问性**：统一焦点环、尊重系统「减少动画」、可选的 44px 点击区下限。
- **Markdown 精细化**：标题字号（跟随主题 / 紧凑 / 分级明显）、代码块（无边框 / 细边框 / 卡片）、表格（默认 / 带线 / 斑马纹）、引用块（默认 / 加重）。
- **另有 7 条自动生效的微排版**（没有开关，装上就在）：标题字号跟随宿主 token、列表标记行高跟随正文、嵌套有序列表恢复悬挂缩进、正文断行防末行孤字、行首全角标点挤压、表格数字等宽对齐、任务列表勾选框用品牌色。

## 对比度台账

![文字对比度：每个角色的最差与中位值](docs/images/contrast-audit.svg)

不是「大概看得清」，是每个文字角色都有地板，并且每次改主题都会被门禁重新量一遍。

图里是 **APCA Lc**（亮底黑字为正、暗底浅字为负，取绝对值）——这是 WCAG 比值之外的**副指标**：
比值达标不等于看得清，同一对颜色在深色面上「4.6:1」可能 Lc 只有 50 出头。
正文按通行标准 **Lc ≥ 60** 卡线（门禁会查），其余角色只记录、不设门槛。

| 角色 | 内置主题实测（24 组合最差 / 中位） | 自定义主题派生地板 |
|---|---|---|
| 正文 | **8.91** / 11.54 | 7:1 |
| 次级 | **4.53** / 6.02 | 6:1 |
| 三级 | **4.50** / 4.70 | 4.5:1 |
| 错误 | **4.66** / 5.00 | — |
| 成功 | **4.50** / 6.54 | — |

> 两列含义不同：**内置主题是「实测」**（设计师定的，各不相同，次级最差 4.53）；**派生地板**只约束自定义主题（改锚点时由 `enforceTextFloor` 兜住，正文 7:1、次级 6:1）。上一版这里把两列混写了，已更正。

`npm run verify:contrast` 还会额外量预设主题与按钮前景色，合计 **681 组**，只升不降（台账在 `contracts/` 里）。

### 三层判据：声明式 / 合成 / 像素

同一段文字在不同位置的实际对比度并不相同，所以这件事分三层做，**别混成一层**：

| 层 | 判什么 | 谁在做 | 阈值 |
|---|---|---|---|
| 声明式 | token 之间算出来的比值与 Lc | `verify:contrast` | 硬门，只升不降 |
| 合成 | 底纹按真实规则（可见度 × 0.7、线稿 `lighten`）逐像素叠到底色上之后的最不利分位 | `verify:texture` | 硬门：侵蚀超预算即红 |
| 像素 | 真机截图里**文字像素与它脚下背景**的实际比值 | `scripts/analyze-pixels.mjs` | 只报告，不下判 |

前两层是纯计算，能进 `verify:all`；第三层读截图，进不了（原因见下）。三者互补的实例：
0.6.43 之前，三级文字在 `bg-base` 上是 4.60/4.62（声明式刚好过线），但真机像素量到它实际坐在
**layer-2 卡片填充**上，只有 4.25/4.42——这条差只有第三层能看见，现已把三级文字抬到 4.68/4.61。
## 截图

界面默认中文（英文界面同一套组件，见 [README.en.md](README.en.md)）。图片取自空配置的一次性 profile，没有会话、工作区等个人信息。

| 配色主题 · 浅色 | 配色主题 · 深色 |
|---|---|
| ![浅色](docs/images/panel-light.png) | ![深色](docs/images/panel-dark.png) |

![自定义主题编辑器（左抽屉 + 右侧真实界面预览）](docs/images/editor.png)

## 功能一览

| 能力 | 说明 |
|---|---|
| 内置主题 | 12 套，每套含明/暗两档，各 224 个 token |
| 风格预设 | 12 套（玻璃拟态、新粗野主义、瑞士国际、编辑排版、奢华极简、有机自然、莫兰迪柔和、纸张灰白、赛博终端、极光界面、开发者终端、深空黑），一键填齐锚点 + 圆角 + 字体 |
| 自定义主题 | 克隆当前内置主题，只调 8 组锚点色，其余按相对偏移派生；另有「层次分离 / 遮罩浓度」两个关系倍率（0.7.9）。存的是锚点不是全量 token。上限 24 套，满了要先删：删除需点两次确认（连底图一起清，不可撤销） |
| AI 生成 | 用宿主当前模型把一句风格描述转成锚点；**返回主题名并自动预填「名称」框**（0.5.2） |
| 对话框生成 | 在聊天框里说「给我一套赛博朋克配色」，出预览卡片，确认后应用（设置页里的 AI 生成仍然保留） |
| 明暗各自成对 | 浅色与深色各 8 组锚点**独立生成**，深色不由浅色推算 |
| 底纹成对 | 生成前先问要不要底纹；要就同时出深色/浅色两张 |
| 少量覆盖 | 除 8 组锚点，模型最多再给 4 个 `--dsw-*` 键做点对点修正 |
| 图片取色 | 选一张图本地提 6 个主色填入锚点，图片不上传 |
| 编辑配色页 | 左侧 392px 抽屉 + 右侧真实界面实时预览；分六段，头尾吸顶吸底；未保存改动关闭会先确认 |
| 主题底图 | 可给每个自定义主题绑一张图，存 IndexedDB（单张上限 3 MiB）；**深色 / 浅色可各绑一张**（照片也行：按当前明暗各取各的，绝不反相；只传一张就两种模式共用）。矢量线稿仍以混合模式叠加（只留线条，不替换底色） |
| 按时段换主题 | 早上（6–12）/ 白天（12–18）/ 晚上（18–6）各绑一套**内置**主题，默认关。只在时段边界切换：你手动选的主题会保持到下一个边界；只换色相不换明暗（明暗跟宿主偏好走） |
| 纯配色模式 | 一键关掉底纹、玻璃与品牌位，只留 token 配色。主题某处看着不对时用它缩到最小面（能立刻分辨问题在配色层还是装饰层）；关掉后原来的底图 / 玻璃 / 品牌位设置立即恢复 |
| 偏好镜像 | 配色偏好同时在宿主目录存一份（`$DSH_HOME/dsh-zhuoer-theme/pref.json`）：桌面端与 web 实例能接上、清浏览器数据不丢；按 `savedAt` 谁新用谁，不做合并 |
| 照片不透明度限幅 | **自定义照片**（不是内置线稿）按 64×64 采样估算「叠上去后文字还能不能读」，把不透明度压到安全上限（**最高 0.7**）：允许最多 **12%** 采样像素略低于 4.5:1，但最差像素**不得低于 3:1**；上限**逐图、逐模式**各算一次（浅色主题要亮图、深色主题要暗图），面板写「满格 = XX% 不透明度（已按对比度限制）」。内置线稿是透明线条、实测不构成缺陷源，不触发限幅 |
| 插件页图标 | 根目录 `icon.svg` + `package.json` 的 `"icon"`；设置 → 插件 列表里显示深灰底红 Z（与市场卡片同源） |
| 设置页图标 | 向 `settings.section.icon` 槽注册贡献，设置页左侧「Zhuoer 主题」那一行显示同一枚红 Z（`register()` 上的 `icon` 字段无效，别用错机制） |
| 插件页设置入口 | 向 `plugins.bundle.config` 槽注册贡献（keyed slot，`key` = 包名 `dsh-zhuoer-theme`）：**插件详情页**出现当前配色摘要，`view='page'` 时渲染与设置页同一个面板（两处读同一份 pref，改一处另一处跟着变） |
| 市场图标 | `assets/icon-180.png`（180×180，由 `assets/logo/zhuoer.svg` 栅格化），用于插件市场卡片 |
| 品牌位 | 替换左上角 deepseek HARNESS 徽标；默认关闭。开启后默认用主题自带 logo（红色 Z 方形标），上传图片则覆盖它（压到最长边 512px） |
| 字号 | 90 / 100 / 110 / 125 / 140 五档。**宿主的三角色字号模型（正文 / 代码 / 终端）是唯一真源**：插件读宿主当前值、按档位比例缩放、夹在宿主允许范围内，再写回 body 行内变量（`--dsh-content-font-size` / `--dsh-code-font-size` / `--dsh-terminal-font-size`）—— 所以两个方向都通：改插件档位，气泡与代码块跟着变；在 DSH 设置里改字号，插件的 markdown 也跟着变。**100% 档是「不接管」**：从未写过就一个字节都不动，写过才还原成宿主原值；万一读不到宿主原值，改为摘掉行内声明而不是写一个可能错的默认值（那会静默覆盖用户设置）。**已知边界：终端里的字号不受本档位影响** —— 宿主终端（xterm）的字号是在创建实例时由 JS 值 `theme.fontSizes.terminal` 决定的（`new Terminal({ fontSize })`，依赖数组 `[fontFamily, fontSize, model]`），不读 CSS 变量；本插件只写 CSS 变量，所以终端只跟随 DSH 设置里的「终端字号」，不跟随本档位。这是刻意的：正文档位不该越权改终端。不注入任何几何缩放——`body{zoom}` 会让宿主侧栏拖拽的坐标对账失效（实测「点不中把手、拖的却是中栏」），该写法已被门禁禁止 |
| 主题速选 | **Cmd / Ctrl + Shift + K** 唤起浮层：12 套内置主题 + 自定义主题 + 明暗三态 + 纯配色 + 五档字号，支持搜索（子序列匹配，对中文友好）、上下键移动、Enter 选中、Esc 关闭。挂在宿主的 `shell.overlay`，**快捷键注册进宿主的官方服务 `ctx.shortcuts`**（命令 id `zhuoer-theme.quickPick`）：因此它会出现在「设置 → 通用 → 键盘快捷键」里、**可以被你重绑**、并参与宿主的键位冲突校验。0.7.5 及之前用的是裸 `document` 监听，会抢走宿主的 `Cmd/Ctrl+K`（会话搜索）——0.7.6 起换键并把 `Cmd/Ctrl+K` 还给宿主 |
| Markdown 节奏 | 行高与段距拆成**两条独立轴**（各自 紧凑 / 标准 / 舒展）：行高只改正文行距；段距同时管段落、列表、引用、表格的间距与内边距。旧存档里那个单一「排版节奏」会自动迁移成两轴同档（对角三条与解耦前逐字段相等） |
| 对话宽度 | 默认 920px（宿主的宽度上限），窗口放不下时按视口自动收窄；填 640–1600 覆盖它。只写宿主的 `--dsh-chat-user-width`，不改任何布局尺寸；宿主自己那套「按中栏宽度自我测量」的公式会把正文锁在 680 下限附近，这个输入框就是绕开它的入口 |
| 强调色 | 每套主题给一组候选色，也可自由取色；写入后会派生按钮前景色保证可读 |
| 界面字体 | 可覆盖 UI 字体族；中文字形由随包子集兜底 |
| 右侧快捷导航 | 三个档位：关闭 / 只露三个（悬停展开）/ 全部常驻。竖条是主题自己画的（`dsh-rqn-rail`），玻璃模式下与侧栏**同档**：侧栏设多少透明度，它就透多少（0.7.10 起；此前它走的是「小控件档」，只透约 16% 图像，看着像实色）。悬停气泡的底色由竖条表面派生，轨道透明时回落到 tint 令牌 —— 0.7.10 之前那条派生会算成纯黑 |
| 导入导出 | 自定义主题与全部偏好可导出 JSON、导入还原；「恢复默认设置」需两步确认 |
| 多语言 | 界面文案 **8 种语言**（中文 / English / 日本語 / Español / Français / Deutsch / Русский / Português），跟随宿主语言**实时**切换；语言集与宿主支持的完全一致，缺一由门禁报错（主题名按各语言给诗意译名，见下方清单） |

## 主题清单

| id | 名称 | 深色画布 | 强调色 |
|---|---|---|---|
| zhuoer | 卓尔 · 朱砂 | `#0e1015` | `#d13c3c` |
| absolutely | 赤陶 | `#1b1b1a` | `#d97757` |
| beacon | 长明 | `#000000` | `#ffc233` |
| crt | 墨白 | `#090a09` | `#e8e8e8` |
| dash | 琥珀 | `#1a1210` | `#cf8b4d` |
| knot | 绛结 | `#080808` | `#d92a3f` |
| manuscript | 灯下 | `#211e18` | `#8fa8e0` |
| miami | 南滩 | `#140f1e` | `#f472b6` |
| phosphor | 流萤 | `#0a0f0a` | `#4ade80` |
| rose | 烟蔷薇 | `#191724` | `#ebbcba` |
| tide | 潮生 | `#10151b` | `#5ab6d8` |
| vintage-paper | 陈笺 | `#2d2621` | `#c0a080` |

形状语言也按主题身份分档（同一套 `SHAPES` 表）：brutal 系全直角、终端系小直角、纸张/手稿系小圆角、软色系大圆角；阴影刻度同样逐主题定义。

## 安装

用 DSH 自带的插件管理命令。它把参数转发给 profile 目录里的 pnpm，**并对声明了 `dsh.bundle` 的包自动登记成 profile 图层**——本插件声明了，所以装完只需要重启。

```bash
# 从 npm 安装（推荐；@latest 会强制查最新，绕开发版后 pnpm 的元数据缓存）
dsh plugin --profile <profile> add dsh-zhuoer-theme@latest

# 需要可复现的固定版本时（把 x.y.z 换成你要的版本）
dsh plugin --profile <profile> add dsh-zhuoer-theme@0.7.10

# 从 GitHub 安装（锁定带 provenance 的发布 tag）
dsh plugin --profile <profile> add github:zuoyunlai/dsh-zhuoer-theme#v0.7.10
```

`<profile>` 换成你在用的那个，例如 `desktop` 或 `web`（对应 `~/.dsh/profiles/<profile>`）。装完**重启 DSH** 生效。

> 为什么推荐 `@latest`：刚发布后的一小段时间里，包元数据缓存可能把「裸包名」解析成上一版（0.5.3 发布后实测装到 0.5.1）。写 `@latest` 会强制按最新解析；要锁定版本则写 `@x.y.z`。
>
> **如果你的默认 registry 是 npmmirror（淘宝镜像），镜像同步通常滞后几分钟到几十分钟**：此时 `@latest` 拿到的可能仍是旧版。实测 0.5.6 发布后，npmjs 已是 `latest=0.5.6`，npmmirror 仍显示 0.5.5。绕过办法是显式指定 registry：`dsh plugin --profile <profile> add dsh-zhuoer-theme@latest --registry=https://registry.npmjs.org/`。

> 如果输出 `declares no dsh.bundle — installed as a plain dependency, not a profile layer`，说明该包没声明 bundle（不是本插件的情况）；此时才需要手动把包名补进该 profile `package.json` 的 `dsh.profile.bundles`。
>
> 喜欢手工管理也可以：在 profile 的 `package.json` 加依赖 → `pnpm install` → 把包名加进 `dsh.profile.bundles` → 重启。命令只是把这几步合并了。

> **资源文件必须重启才可见**：宿主的插件资源路由只服务启动时已存在的文件。新增/替换 `assets/` 下的字体或底图后，对应 URL 会 404（页面本身正常，只是字或底图缺失），重启即可。
>
> 同理，更新插件代码（`client.js`）后也需要重启 DSH；本插件没有 HMR 通道。

## 添加到插件市场（自建索引源）

DSH **不内置任何索引源**（官方文档：索引是第三方内容，由用户自己添加）。本仓自带一份索引文件，**实测可用的公共 URL**：

```text
https://ghproxy.net/https://raw.githubusercontent.com/zuoyunlai/dsh-zhuoer-theme/main/market/index.json
```

用法：**插件 → 实验性插件 → 打开「自定义插件索引」→「发现」→「添加索引源」→ 粘贴上面的 URL**。完成后「发现」里会出现本插件卡片（标题、说明、图标、版本、作者都来自这份索引）。

**可达性实测（2026-11-25，DSH 0.2.2-rc.5）**——DSH 在宿主进程里 fetch 索引，且要求它**不经重定向**返回 2xx：

| URL | 结果 |
|---|---|
| `ghproxy.net/...`（上面那条） | ✅ 200、无重定向，「发现」正常显示索引标题与卡片 |
| `gh-proxy.com/https://raw.githubusercontent.com/zuoyunlai/dsh-zhuoer-theme/main/market/index.json`（同格式备用） | ✅ 200，可作备用 |
| `raw.githubusercontent.com/...` | ❌ Node 侧 `ECONNRESET`（curl 能通不代表宿主能通） |
| `gitee.com/<owner>/<repo>/raw/...` | ❌ 302 跳到带签名的 `raw.giteeusercontent.com`，DSH 报 `unexpected redirect` |

兜底：把 [`market/index.json`](market/index.json) 镜像到你能访问的静态主机（对象存储 / 自己的服务器 / 内网 http；HTTP 即可，不要求 https），再添加那个 URL。

索引列出已发布过的版本（当前 19 条：0.7.10 → 0.6.29），并**刻意跳过 0.6.11** 那版面板报错的版本。宿主按 `versions[]` 里版本号最高的那条决定「默认安装哪个」，所以索引里的版本顺序不重要，但**必须包含 `package.json` 的当前版本**——`verify:market` 现在对「缺当前版本」判红（原来只 WARN）。改完跑 `npm run verify:market`——它按官方 schema 校验 LocalizedText 必含 `en`、SemVer、`source.type`、`engines.dsh`，并与 `package.json` 交叉对账（版本比较按 semver，不是字符串）。


## 在对话框里生成主题

不用打开设置页：在聊天框里说一句风格描述即可。

> 给我一套赛博朋克配色

助手会先问你**要不要底纹**（一次，明确提问），然后：

1. 生成**浅色 8 组 + 深色 8 组**锚点——深色不是由浅色推算，而是独立给一套；
2. 要底纹时同时生成**深色、浅色两张**底图（一张深图放在浅色主题下会发闷）；
3. 在对话里出一张**预览卡**：色卡、主题名、字体与圆角；
4. 你点「应用」才写入并立刻生效；点「修改」可改锚点后再应用。

几点要知道：

- **绝不自动应用**：卡片只是预览，只有你点确认才落地。
- **可以按图配色**：把参考图路径传给工具（`imagePath`），锚点由图片**本地真实采样**得出，卡片会列出取到的色值。
- **对话里的取色走保真档**：大面积单色照片也能保住天空蓝、云白这类小面积高光（面板取色仍走快档，3 秒出结果更重要）。
- **配色来源可查可换**：取色结果会在卡片上标「按图取色」，模型配色另存一份，随时一键换回；深色那排也能直接改。
- **形状与字体能直接指定**：`radiusScale`（0–3）、`preset`（12 套内置预设 id）、`font`（随包 14 族之一，或 `__mono__`）——不用写提示词也能拿到指定圆角与字体；不在随包清单里的族会被兜底换成 Inter，而不是让浏览器静默回落。
- **底纹强度能直接指定**：`textureWeight`（0/1/2，缺省 0）——1 把浅色底色压到明度 87.8%，底纹的压缩解除、可见差 +57%；2 到上限 +80%。只在要底纹（`texture=want`）时生效；压深在客户端写盘前完成，所以「按图取色」那套同样受用。
- **最多 4 个直写键**：8 组锚点覆盖 156 个 token，模型还能额外给不超过 4 个 `--dsw-*` 键做点对点修正。
- **底纹两张缺一不可**：`texture=want` 时深色 `texturePath` 与浅色 `texturePathLight` 必须同时给，只给一张会被直接拒绝（另一张不能顶替：反相复用会让浅色模式整体偏色）。
- **先问素材，再生成**：`textureMode`（`ask` / `vector` / `raster`）——缺省 `ask`，生成前先问你「矢量线稿还是位图质感」；选了哪种就必须给哪种，给错会被直接拒绝。矢量任意分辨率都锐、几 KB；位图的颗粒与手绘笔触更自然，两条通道并存。
- **底纹有分辨率下限**：位图素材宽至少 1600px（内置位图底纹是 1600×997；`dash`/琥珀 已换矢量），生成端推荐 3200×2000；窄于下限会在生成时被**拒收**并说明原因。归一化不再把底纹压到 1000——那条上限曾把 3200×2000 压成 1000×625，`cover` 铺满主栏时放大 2.9 倍，压色带的颗粒被拉成软块，看上去就是「模糊色斑」。
- **位图底纹会被归一化**：取回后由客户端把图底对齐到该主题的 `bg-base`，并把「比底色暗的线」翻成「比底色亮的线」——否则浅色模式下合成会把线条整片吃掉。矢量不做这一步（见下一条）。
- **底纹有两种素材**：位图（PNG/JPEG/WebP，宽 ≥1600，≤3 MiB）与**矢量线稿 SVG**（≤64 KiB，必须有 `viewBox`，不能带 script / foreignObject / 事件属性 / 外部引用 / 内嵌位图 / 滤镜）。矢量不做像素归一化（那样会把矢量重新存成位图），颜色由作者直接写进 `stroke`；任意分辨率都锐。
- **侧栏通透度 = 整套玻璃**：设置里「侧栏通透度」0–100%（缺省 **0 = 完全不透明，观感与没有这个功能时逐像素一致**）。拉起后底图铺满整窗，并按「面积越小越实」跟着滑块一起变透明：**侧栏本体**（大档）、**卡片 / 气泡 / 标题横幅 / 卡片眉头**（中档）、**标签容器与选中滑块 / 新会话 / 会话行 / 右栏工具条**（小档）、**markdown 表格的表头与斑马纹**（条纹档）。每块面都自己铺一张与视口对齐的底图（`background-attachment: fixed`），所以纹路跨面连续、不会错位。**底图可见度是全局乘数**：每块面的底色不透明度都按 `α' = 1 − (1 − α) × 可见度` 折一次（主栏那层本来就含可见度，不再折），所以可见度归零时侧栏、卡片、气泡、斑马纹一起回到主题实色 —— 0.7.10 之前只有主栏跟着变，侧栏还能透出一层线稿。**这个取值写死为 fixed**：改成 `scroll`（随元素滚）确实能让滚动时的光栅化任务少 21%~48%（真客户端实测，见 `docs/audit-2026-11-30.md` · A.6），但真机滑动**感知不到差别**，而它带来的错位（对话卡片、表格斑马纹里的图与主栏底图对不上）一眼可见 —— 2026-12-01 的真机裁决。**明确不参与**：对话输入框、标题条与原生窗口按钮、代码编辑器与终端（它们要稳定的底色）。右栏是宿主自己的浅色纸面，只降到 85% 去掉「死白」。**侧栏额外带一层真磨砂**（`backdrop-filter` 挂在侧栏的 `::before` 上，照片底图时才启用），所以侧栏后面的照片是糊的、不是「变淡的清晰照片」；卡片与气泡不参与磨砂——它们自己就铺着同一张图，背后没有可模糊的东西。
- **玻璃的三条硬限制**：① **对比度求解器逐图逐模式算上限**（`α = 1 − 可见度 × 滑块/100 × (1 − floor)`，地板由侧栏区域亮度反解），滑块拉到头也不会把文字压破；照片另有 **0.7 的绝对上限**，因为再高就等于直接换壁纸、主题底色失去意义。**地板按底图类型分档**：照片那档（0.45）是给「大面积低频区压字」兜底的，线稿不适用——实测内置线稿的最坏墨差只有 22.8 级，用照片那档会把侧栏的墨差洗到 8.8 级（低于「看得见」的 19 级），所以线稿走自己的档（0.30）。0.30 这个数同时被两条夹住：`可见度 100% + 滑块 100%` 时侧栏保留量 = `1 − 0.30 = 0.7`，正好等于契约验证过的合成上限（再低就越过它）。对线稿，侧栏保留的底图量恒为「滑块比例 × 主栏」（滑块 70% ⇒ 主栏的 70%），**不再是**一条与可见度无关的固定值；照片按各自解出的地板算，同样随可见度等比缩放；② **整窗铺图必然放大**，图宽需 **≥ 1.5× 窗口宽**，否则 `cover` 会把小图拉糊；③ **模糊只加在侧栏，且只挂伪元素**——`filter`/`backdrop-filter` 挂到元素**本体**才会让它成为 `position: fixed` 后代的包含块（浮层错位）、才会把它变成 CSS Backdrop Root（超出元素边界的浮层被裁掉）；磨砂层挂在 `[class*="sidebarCol"]::before` 上，伪元素没有后代，这两个坑都不存在。**这条限制只对「本体」成立，对伪元素不成立**——2026-11-30 审计指出本仓此前把它读成了「一律不能挂 blur」，从而整条否决了真磨砂（`dsh-ui-appearance` 与 `tianlight` 都走 `::before` 路线并各有回归门）。现在由 `verify:host-filter` 按「本体不许带 filter/backdrop-filter」判红，把这条口径变成可执行的门。也正因如此它只对**照片**开：纹理是极淡线稿，糊了看不出，只白付一遍整窗光栅；卡片与气泡则本来就要自己铺一张对齐底图，模糊对它们没有收益。
- **底纹只画线、不换底**：混合方式按方案选——深色走 `mix-blend-mode: lighten`（只留比底色亮的像素），浅色**不加混合**、只用深墨。浅色之所以不能走 multiply：`multiply(b,b)=b²/255` 会把「图底 = 底色」的满幅图整体乘暗（底色 222 → 193），整幅蒙一层灰；而 R-01 归一化已保证图底等于 `bg-base`，此时普通 alpha 合成才是恒等的，暗墨照样透得出来。归一化的极性跟着合成方式走（浅色 = 深墨）。
- **底纹有两把尺子，量的是两个不同的问题**：`contracts/texture-luminance.json` 的 `rows` 量在 **320×200** 上，判「纹理会不会把文字压破」（对比度侵蚀，`verify:texture` 把关，`knownDebt` 记已接受的缺口）；同文件的 `ink` 块量在 **1390×869（真实渲染尺度，cover 铺放）** 上，记 `haze`（alpha ≥1% 的有墨面积）、`solid`（alpha ≥15% 的实线面积）、`strokeRatio`（墨集中在实线上的比例）三个数。**为什么不能只留一把**：320 宽是 3200 画布的 1/10 下采样，2.0px 的细线到 320 宽只剩 0.2px、被平均成一抹薄雾——「像笔触还是像脏了」在旧口径里根本不可见。用 `node scripts/texture-report.mjs [文件…] [--against bg-dash.svg]` 可以量任意 SVG/位图（含对话生成的纹样），并与内置参考带对照（内置线稿实测：haze 1.16–2.52% / solid 0.11–0.41% / strokeRatio 4.5–25.5%）。这是**量尺不是法官**：纸纹/颗粒类（vintage-paper）在这些数上天然落在「雾」那一侧，那是设计意图，所以门禁只判 ink 块在场且覆盖每张纹理，不判美术。
- **SVG 只当图片用**：它只经 CSS `url()` / `<img>` 进入页面（secure static mode：脚本不执行、外部资源不加载），**永远不内联进 DOM**——内联就等于开一个脚本面。
- **生效色板会落盘**：点「应用」后，客户端把**最终生效**的色板（含取色结果与底纹键）写到插件数据目录的 `last-theme.json`，同一路径还有 `GET /dsh-zhuoer-theme/api/last-theme`——对话之外的脚本、审计、另一个 agent 读到的就是用户眼前这套。

## 使用

设置 → **Zhuoer 主题**。

- **配色主题**：12 套内置卡 + 「新建主题」卡。卡片上的预览块用该主题自己的 token 上色，所以能直接看出差别。
- **模式**：浅色 / 深色 / 跟随系统。它与宿主「通用设置 → 外观」是同一个 preference，两边任改一边都会同步。
- **正文字号 / 强调色 / 界面字体 / 右侧快捷导航**：即时生效，不需要重启。
- **自定义主题卡**：编辑配色 / 复制 / 删除。

## 明暗三态与宿主同步

宿主 preference 是唯一真源，插件本地只存一份镜像：

| 改动方向 | 行为 |
|---|---|
| 本页「模式」→ 宿主外观 | 调 `theme.setTheme('light' \| 'dark' \| 'system')`，宿主设置页跟着变 |
| 宿主外观 → 本页「模式」 | 订阅 `theme/change`，镜像 `mode` 后**重算 token** 再通知面板（0.5.1 修复：以前只重渲染不重算，表现为「数字变了、画面没变」） |
| 启动时 | 用宿主 preference 对齐本地镜像，纠正历史存档里两端不一致的情况 |

两个容易混淆的点：

- `overrideTokens()` 自己也会 emit `theme/change`，所以订阅端对「同值事件」直接丢弃，否则会形成 apply → override → apply 的同步死循环（v0.3.3 踩过）。
- 逃生阀：`localStorage['dsh-zhuoer-theme:mute-sync'] = '1'` 会**完全关闭**这条订阅。表现是「本页 → 宿主」正常、「宿主 → 本页」失效；怀疑同步坏了先查这个键。

## 自定义主题

> 实现前的设计与权衡记录见 [docs/ai-theme-plan.md](docs/ai-theme-plan.md)（文档保留设计推演，落地版本以 CHANGELOG 为准）。

新建时**克隆当前选中的内置主题**，只调 8 组锚点：

| 组 | 锚点 | 自动派生 |
|---|---|---|
| 底色 | `--dsw-alias-bg-base` | layer-1/2/3/4、overlay、card、settings-card、skeleton |
| 文字 | `--dsw-alias-label-primary` | secondary / tertiary / quaternary |
| 边框 | `--dsw-alias-border-l1` | l2 / l3 / l4 / selected |
| 品牌主色 | `--dsw-alias-brand-primary` | 按钮填充与 hover、brand-text、invert、business、trajectory、onboarding |
| 品牌次色 | `--dsw-alias-trajectory-accent` | trajectory、business 的衍生色 |
| 危险 | `--dsw-alias-state-error-primary` | label-error、error-secondary |
| 警告 | `--dsw-alias-state-warn-primary` | warn-label、warn-secondary |
| 成功 | `--dsw-alias-state-success-primary` | success-secondary、success-tertiary |

派生用**相对偏移**：组内其它 token 按它们与锚点的 RGB 差值整体平移，换底色不会破坏原有层次关系。

除 8 组色值，配色锚点段底部还有两个**关系倍率**（0.7.9）—— 它们不是颜色，是色值表达不了的两件事：

| 倍率 | 管什么 | 取值 / 1× 的含义 |
|---|---|---|
| 层次分离 | 各层表面与底色的距离（深色另有 4/8/12/16% 层次阶梯，跟着倍率一起缩放） | 0.4×–2×；1× = 与克隆主题完全一致 |
| 遮罩浓度 | 弹窗幕布的深浅（rgba 幕布改的是 alpha） | 0.4×–2×；1× = 与克隆主题完全一致 |

两个倍率缺省都是 1×，**老存档读进来逐字节不变**；浅色主题此前完全没有「层次分离」这个维度
（深色的层次地板只对深色生效），现在也能调了。

编辑器是**左侧** 392px 抽屉，右半区完全透明、点击穿透 —— **真实界面就是预览**。抽屉分六段（外观 / 配色锚点 / 风格预设 / AI 与取色 / 底图 / 形状与字体），头尾吸顶吸底；有未保存改动时关闭会先确认。要点：

- 明暗分开编辑；编辑器里切「编辑深/浅」只影响预览，不改应用自身的明暗偏好。
- 每个色板实时显示对比度，低于 4.5 标黄提示，但不阻止保存。
- 只存锚点（每套约 20 个 hex），几百套也不会撑爆 localStorage。
- **AI 生成**：输入一句风格描述，结果先显示主题名与色板，点「填入当前主题」才落到草稿；名称会自动预填（你已手输则不会覆盖）。
- **图片取色**：本地提 6 个主色；照片原色常常偏亮，填入后会切到浅色预览，避免被深色反推掩盖。

### 主题自带底图

来源四档：跟随全局 / 主题自带 / 自定义图片 / 无。

**图片存在 IndexedDB**（库名 `dsh-zhuoer-theme-bg`），不是 localStorage —— 后者 5MB 装不下多张 1920px 图，且写满时是**静默失败**。pref 里只留引用键（`img_xxxx`），启动时预加载进内存供同步取用。

- 单张上限 3 MiB
- **素材类型可点名**（0.7.9）：编辑器的「素材类型：线稿 / 照片」决定走哪条渲染路径——线稿不加侧栏磨砂、只留比底色亮的线；照片整张显示、加 3px 磨砂并按照片限幅压暗。AI 出的位图线稿（webp/png）走编辑器上传时会被当成照片，点一下「线稿」即可。
- **居中铺满**（0.7.9 起）：`cover` + 居中，比例不符时上下各裁一半；此前是顶部对齐、只裁底（宽窗口会把构图下半截整块切掉）。
- **分辨率跟着屏幕走**（0.7.9）：归一化上限取「屏幕设备像素宽」（`screen.width × dpr`，3200 起，封顶 4096）。2K 屏出 3200×1800 就够；**4K 屏最大化要 3840×2160（16:9）**——3200 宽的图在 3840 设备像素上会被拉 1.2×，3840 的图正好 1.00×。比例也要贴近窗口：`cover` 会裁掉 3:2 / 4:3 构图的 15–20%，方图丢约 45%。控制台执行 `JSON.parse(document.documentElement.dataset.zrBgFit)` 可读到底图实际尺寸与放大倍数。
- **两个槽：深色（主图）+ 浅色（可选）**。每个模式各取自己那张；**照片绝不自动反相**（照片反相就是负片）。浅色槽留空就用深色那张，不做任何「临时调色」。
- 老存档照样能用：没标类型的浅色槽只对**线稿**主题可信（0.6.27 之前那槽里可能躺着一张纸纹），所以照片主题一如既往地忽略它。
- 删主题会自动清掉它绑的图
- 导出 JSON 不含底图（二进制不进 JSON），换机器需重新选图

## 多语言（中文 / English）

界面文案走一份共享词典 `src/05-i18n.js`（`I18N.zh` / `I18N.en`，当前 526 条 × 8 语言），取词统一用 `t('键', { 占位 })`：

- 语言来源是宿主 locale 服务；**非 `zh*` 一律回落英文**（面向国际用户）；
- 宿主里改语言会实时切换，不需要刷新页面；
- 面板、编辑器、JSON 浮层、错误提示、`aria-label` / `title` / `placeholder` / `alt` 全部走词典；
- **主题名**按各语言给诗意译名（2026-11-28 起，取代原决策 A1「主题名不译」）：名字是按色调氛围取的，中文语境看中文名、英文界面读英文译名才有意义；风格预设名**仍不译**（它们是纯风格标签，不是品牌标识）。

新增文案的做法：把字符串写进 `05-i18n.js` 的两套词典 → 代码里改成 `t('panel.xxx')` → 跑
`node scripts/verify-text.mjs --update`（渲染得到的文案）与 `node scripts/verify-keys.mjs`（键与占位符）。
裸中文有棘轮门 `verify:i18n` 兜底：只许减少，多一条就红。规划与进度见 [docs/i18n-plan.md](docs/i18n-plan.md)。

## 开发

改代码只改 `src/`，`client.js` 是构建产物（`npm run build` 拼接 21 片并**剥掉注释**，`verify:build` 做字节比对）。剥注释时**行号不变**（注释换成等量空格、换行全保留），所以浏览器堆栈指向 `client.js:12345` 就等于 `src/` 里同一行；调试要带注释的产物用 `node build.mjs --keep-comments`。主题色的唯一真源是 `themes.mjs`，`src/10-themes.js` 的 `THEMES` / `SHADOWS` 由它生成——**改主题只改 `themes.mjs`**，`npm run check:themes` 会拦住只改副本的情况。

```sh
npm run build                 # src/*.js → client.js
npm run dev:sync -- --apply   # 构建并把产物推进已安装 profile（保持 registry 安装形态）
npm test                      # 全部门禁 + 派生纯函数测试
```

`dev:sync` 默认只预览不写；加 `--watch` 保存即构建并复制，目标目录用 `--profile` / `--dir` 覆盖。客户端换代码按一次刷新按钮即可，`index.js` / `cordis.patch.yml` 属于服务端一半，要重载插件或重启 App。

加一套内置主题：在 `themes.mjs` 的 `THEMES` 里加一组（深浅两档各齐 224 个 token）→ `npm run sync:themes && npm test`。需要专属形状语言时在 `SHAPES` 加条目，只放 `--dsw-radius-*` 这类，不要放配色。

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
| `verify:important` | **优先级棘轮门**：client.js 里的 `!important` 数量不得高于基线（`contracts/important-baseline.json`，当前 123）。宿主加一条、插件就得加两条——这条门让军备竞赛不再升级 |
| `verify:themes` | 内联副本与真源逐 token 相等、两档 token 集合齐全、对比度达标 |
| `verify:host` | 宿主选择器与契约对账，另查两类「静默失效」：契约登记的 id 片段是否还在代码里、`package.json` 的插件图标三件套（`icon` / `files` / `exports`）是否齐全 |
| `verify:drift` | **宿主漂移门**：把契约里 23 个类名片段 + 1 个 id 片段对**本机 `app.asar`** 做子串匹配（DSH 用 `class*=`，必须子串）。基线外缺失即红——DSH 给类名改名时，那一片样式会**静默消失**（不报错、界面只是少一块），`verify:host` 两边名字都在、查不出这个。没有本机宿主时 SKIP（CI 正常），`--asar <path>` 指定其他安装 |
| `verify:shortcut` | **快捷键默认键位门**：我们的 `ZR_SHORTCUT_DEFAULTS` 不得与宿主任何命令的默认键位在**同一 profile** 上重叠，也不得落在官方保留区（primary+KeyC/V/X/Z/Y/Q/H/A 等），Web 端还要过 `isWebBindingAllowed`。为什么必须有：官方对重叠默认键位**硬失败**，插件条目 failed → **整个应用白屏**（2026-11-30 实测踩过）。占用表来自 `contracts/host-shortcuts.json`（真机 `ctx.shortcuts.catalog` 快照）+ 静态枚举并集；快照过期时提示重采 |
| `verify:host-fixture` | **宿主夹具门**（手动，**不在 `verify:all`**）：用 CDP 在真机 DOM 上断言主题强依赖的 6 条关键类名片段还在，并统计其余片段与属性的命中数。先断言 `data-zr-base` 已挂载——在没有装本插件的 profile 上跑会**假绿**（宿主类名自始至终都在）。要找的不一致是「`asar` 里还有、渲染出来没有」。零 npm 依赖（Node 内置 WebSocket）；没有 `--url` 时 SKIP 退出 0，用法见 `docs/backlog.md` 第 8 条 |
| `verify:market` | **市场索引门**：按官方 schema 校验 `market/index.json`（LocalizedText 必含 `en`、精确 SemVer、`source.type`、`engines.dsh`），并与本仓 `package.json` 交叉对账 |
| `verify:locale` | **展示元数据门**：`locale/*.json` 的 `meta.title` 非空、`en` 必存、`exports`/`files` 齐全、`./icon` ≤256 KiB 且与 `icon` 字段指向一致 |
| `verify:keys` | **词典门**（静态）：源码里 `t('…')` 用到的键必须在 zh/en 都存在，且同名键占位符集合一致；缺键或 `{n}`/`{count}` 不一致即红。审的是「渲染不到」的文案（抽屉、错误、ARIA） |
| `verify:text` | **文案门**（确定性）：Node 端渲染面板，把 309 条文案与属性（`title`/`aria-label`/`placeholder`/`alt`）与 `contracts/text-snapshot/{zh,en}.json` 逐条比对，版本号归一化。改文案要配 `--update`，否则红 |
| `verify:visual` | 面板截图像素比对（**仍不在 `verify:all`**）：同状态连续两次截 `.zp-root` 在光态下互差 2.3%，无法复现的像素门等于安全错觉。0.6.43 起改成**真机基线**（`contracts/visual-baseline/`，深/浅 559×2757、窄 323×666），用途是「改版前后对照」与裁 docs 图，不是自动门 |
| `verify:csssnap` | 把插件**实际注入**的 CSS 文本与 `contracts/css-snapshot/` 逐字节比对；差异会报出首个偏移与上下文。没有 `visual/css-current/` 时 SKIP，`--strict` 才硬判。**注意：这是运行时快照，基线里混着采集当时的偏好状态（来源 theme↔none 就差 4 条规则），所以它只当「人工采集的对照」，不做 CI 判据** |
| `verify:css-text` | **注入 CSS 文本门**（离线、确定性，**在 `verify:all`**）：Node 端最小宿主替身加载 `client.js`、喂固定 fixture、让真实 `applyTokens` 跑一遍，把写进 `dsh-zhuoer-theme-tokens` 的文本与 `contracts/css-text-baseline.json` 逐字节比。两个 fixture：常规（~52 KB）与「纯配色 + 主题自带底图」（~51 KB）。改 CSS 或改 `themes.mjs` 都要 `--update` 重采；`--mutate` 是自毁模式，用来证明门会红 |
| `verify:host-filter` | **宿主本体 filter 门**：注入 CSS 里任何含 `filter` / `backdrop-filter` 的规则，选择器若不以 `::before` / `::after` 结尾即红——本体挂 blur 会让元素变成 `position: fixed` 后代的包含块与 CSS Backdrop Root（浮层错位 / 被裁），伪元素没有后代所以没有这两个坑。含 6 条负向自证（把 filter 挂本体必须被识别出来），否则门是空转的 |
| `verify:readme` | **README 门**：图文链接（含 raw.githubusercontent 映射到本地文件）必须真实存在且非空、中英两版结构对齐（标题/图片/代码块/表格计数一致）、版本串与 `package.json` 一致、不得出现过期措辞（如「界面中英双语」「为什么没有像素基线了」——两次真实脱节都在这条上） |
| `verify:claims` | **对外口径门**：README / market 索引 / locale / package.json 里的主题数、版本号、底图数、文案条数、裸中文基线必须等于现算真值（加主题后忘记改文档 → 红） |
| `verify:i18n` | 裸中文字面量**棘轮**：按文件记基线，只许减少；多一条就红（文案要写进 `src/05-i18n.js` 的 `I18N` 再 `t()` 取）。当前合计 46 条 |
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

主题卡预览、AI 与取色逻辑都在真实界面里验；门禁只保证「可机械判定」的那部分。**改完配色请自己切一圈主题**，见「已知边界」。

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
- 样式仍由 `verify:csssnap` 逐字节把关（当前两态各 71,806 / 71,806 B）。

改文案后刷新快照：

```bash
node scripts/smoke-panel.mjs                       # 先确认面板还能渲染
node scripts/verify-text.mjs --update              # 重新生成 contracts/text-snapshot/{zh,en}.json
node scripts/verify-css-snapshot.mjs --capture visual/css-current   # 改过 CSS 才需要
```

要在真实界面上验证（改了布局、颜色、或要复检英文界面），按 [docs/live-verify.md](docs/live-verify.md)
用一次性 profile 起一个可访问的宿主实例——桌面端 profile 由 Electron 独占，`dsh web` 用的是另一个 profile，
两者都不适合直接验证本插件。

## 宿主契约

`client.js` 里有大量 `[class*="_frame"]`、`[data-windows-titlebar]` 这类对 DSH 的隐式依赖。DSH 升级时 CSS Modules 的 hash 后缀会变（我们用稳定子串规避），但子串本身、属性名与语义都可能改。

`contracts/host-contract.json` 登记每一项：**用在哪、失效会怎样**。对账只有两种结果：

- `ADDED` —— 代码新加了宿主选择器却没登记，必须补语义
- `REMOVED` —— 契约里有、代码已不用，确认有意删除后跑 `--update`

这套只覆盖**静态依赖清单**；某个选择器是否真能命中，仍需在真实页面上验一次（契约里的 `breaksIfMissing` 就是给那一步看的）。

官方对插件的硬要求（包契约 + 市场索引 schema）、本插件的逐条合规证据、以及自检工具的两个坑，
统一记在 [docs/official-requirements.md](docs/official-requirements.md) —— 发版前照着勾一遍。

## 目录结构

```
README.en.md         English README（与中文版同步维护）
client.js            构建产物（宿主加载入口，勿手改）
index.js             服务端一半：/api/report、/api/gen-theme、静态资源路由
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
                     feedback-2026-11-30.md（0.7.6 反哺：问题台账 + 真机验收 + 覆盖缺口）、
                     report-ui-appearance-glass-borrowing-2026-11-30.md（玻璃实现对照与可借鉴项）、
                     backlog.md（待办与「已决定不做」的理由）、
                     git-integrity.md（.git 事故与修复约定）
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
| `ci.yml` | 推送 `main`、指向 `main` 的 PR、手动 | `npm test`（43 步门禁 + 61 个测试文件）。零依赖，不装包。**为什么要有**：此前只有 tag 触发的 `publish.yml`，57 个测试只在发版那一刻跑，「main 始终可发布」没有任何东西证明 |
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

## 已知边界与刻意不做

- **AI 生成需要宿主已配置模型**。插件不内置 key，也不直接对外发请求；模型不可用时是明确的报错，不会静默降级成随机配色。
- **CJK 字体不做 unicode-range 拆包**。三支中文字体本就是约 4400 字的子集，按常用字表再拆只能省 11–12%，却要为不连续码位内联约 2.2 万字符的 range，并把「按需下载一次」变成「可能两次」。楷体拆出去只剩 3 个字。真正影响首屏的是「默认链路不放衬线中文字体」——它已经只在用户选 serif 时触发。
- **阴影刻度**：`themes.mjs` 的 `--dsw-elevation-*` 与插件自己的 `shadow` 是两套刻度（后者按明暗强度缩放）。合并需要重定一套视觉刻度，属数据设计而非清理，留待单独一轮。
- **主题色与形状需要人眼确认**：门禁能保证对比度与完整性，保证不了「这套圆角在你的显示器上好不好看」。
- **底纹门只判「侵蚀超预算」**：内置线稿实测 p50 = 0（透明线条、比底色略亮），不是缺陷源；门判的是
  「底色本已达标、却被纹理压破 4.5:1」与「侵蚀超 10%」，不替既有主题的设计取舍背书。
- **照片限幅是估算不是保证**：64×64 采样 + α 扫描能挡住「白底照片配深色底」这类明显不可读，
  但照片有人脸、天空这类大面积低频区，采样点可能偏乐观；它保证的是下限，不是每像素最优。
- **像素读数依赖截图状态**：`analyze-pixels` 的输入是某一次真机渲染，换 DSH 版本、换主题、
  换缩放都会变；它报的是「那一刻实测」，不能被当成恒定契约。
- **主题名已本地化**（2026-11-28 起，取代决策 A1）：12 套内置主题的名字按色调氛围重新起过，并在 8 种语言里各给译名；风格预设名仍不译。改名的原则是「名字描述色温与光线」，不是描述隐喻。
- **DSH 升级可能打破契约**：类名子串与属性名不是公开 API。`verify:host` 只对账「代码用了什么 ↔ 契约登记了什么」；`verify:drift` 补上了「这个名字在**本机宿主里还存不存在**」（对本机 `app.asar` 做子串匹配）。这两条都判不了**语义**——名字还在、但那块 DOM 已经不做原来那件事。`verify:host-fixture` 补上了其中一部分：它用 CDP 载入真实页面，断言强依赖出现在**渲染后的 DOM** 里，而不只是躺在 bundle 里。
- **设置页分区图标走槽、不走字段**：在 `settings.section` 注册对象上写 `icon` 字段无效（0.6.2 实测被丢弃，显示内置齿轮）；正确做法是往 `settings.section.icon` 槽注册，且注册 `id` 必须等于分区 `id`，宿主按 `{ size, active }` 调用它（0.6.6 起自带红 Z）。三件事——`package.json` 的 `icon`、槽贡献、注册字段——互不通用，证据都在 `contracts/host-contract.json` 的 `positives` / `negatives` 里。

## 隐私

端点信任边界、本机落盘清单与诊断开关见 [SECURITY.md](SECURITY.md)。

- 偏好（主题 id、模式镜像、字号、强调色、底图引用键等）存在浏览器 `localStorage`，并在**宿主数据目录**留一份镜像 `$DSH_HOME/profiles/<profile>/dsh-zhuoer-theme/pref.json`（全局安装时为 `$DSH_HOME/dsh-zhuoer-theme/`），这样换实例、清缓存都能接上；**底图本体只在浏览器 IndexedDB 里，不随镜像同步**（换实例后要重新上传底图）。
- 诊断日志默认**关闭**。需要复现时在控制台执行 `localStorage['dsh-zhuoer-theme:debug'] = '1'` 再刷新，日志会写到插件数据目录；用完删掉这个键即可。
- 唯一会把你的描述发出去的动作是「AI 生成」，走宿主模型服务，与你在 DSH 里正常对话是同一通道。

## 许可

- 代码：MIT（见 [LICENSE](LICENSE)）。
- 主题色：来自 Zhuoer（MIT），在此基础上做 DSH token 映射。
- 随包字体：全部 SIL Open Font License 1.1，来源与子集化过程见 [assets/fonts/README.md](assets/fonts/README.md)。
