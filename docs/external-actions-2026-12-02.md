# 外部写动作清单（2026-12-02）

这些动作会改动 GitHub 上的公开信息（仓库卡片、别人的榜单），**不由代理自动执行**。
每条都给「能直接粘的命令」和「预期结果」，由作者本人按顺序跑。跑完把「完成」写回本文件。

依据：[`docs/review-2026-12-02.md`](review-2026-12-02.md) §2.1–§2.2；修订批次 R-03。

---

## E1 · 主榜条目补上「同源校验」说明（`awesome-dsh-plugin/awesome-dsh-plugin`）— ✅ 已执行

> **方案已按核实结果更正（2026-12-02 10:4x）。** 本文第一版写的是「去掉安全备注」，**那是错的**：
> 入库实测发现那句披露是**平台策略**——`data/plugins/` 下 **791 个条目**都带同一句
> `Its HTTP routes have no DSH access check…`，且主榜 HEAD 的提交就叫
> `chore: post-merge route access disclosure for #20440 (2026-12-02 round 3)`，
> 说明维护者在**逐批给带 HTTP 路由的插件补这句**。删掉会被重新加回，而且看起来像在藏披露。
>
> **平台实际接受的标准写法**（先例 `lalalawang__dsh-quit-restart.yml`）：**保留披露句，在它前面写自己的防护**——
> 「接口只接受本机同源请求…它的 HTTP 路由没有 DSH 的访问检查，浏览器里打开的网页可以调用它们。」
> 所以 E1 改成「补一句防护事实」，披露句原样不动。

**PR**：<https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/20462>
（`zuoyunlai:fix-zhuoer-description` → `main`，**1 file changed, +2 −2**，mergeable）

**改动**（只动 `description.en` / `description.zh` 各一行）：

- EN 在 `…through the host theme API.` 之后插入
  `All eight local routes accept only same-origin requests — a custom header cross-site callers cannot set because they fail the CORS preflight, or a Referer/Origin host match.`，
  然后原样接回 `Its HTTP routes have no DSH access check, …`
- ZH 同理：在 `…在本地注入设计 token。` 之后插入
  `八个本机路由只接受同源请求——自定义请求头（跨站请求过不了 CORS 预检），或 Referer/Origin 与 Host 头一致。`

**为什么不能碰 README / `.github/`**（核实结论）：

| 对方硬约束 | 来源 | 后果 |
|---|---|---|
| PR 碰了 `.github/` 即判「陈旧 fork 回推」 | `.github/workflows/pr-guard.yml` 文件头注释 | 必须重开 |
| README 由 `data/plugins/*.yml` 生成，手工改会红 | `contributing.md` | 自生成 README 曾让 218/296 个开放 PR 无法合并 |
| `description.en` 必填 / 非空 / **单行** | `scripts/lib/entries.mjs:213-221` | 红叉 |
| 描述含 `: ` 必须加引号 | `contributing.md` | YAML 解析失败 |
| 陈旧 fork 守卫：单 PR 删掉 >2 个条目即失败 | `pr-check.yml` | 红叉 |
| 校验器**没有**长度上限 | `entries.mjs` 全文 | 文案长短不是问题 |

**执行方式**：仓库 659 MB，用 `git clone --depth 1 --filter=blob:none --sparse`
只物化 `data/plugins/`（13 秒）；分支直接从 `upstream/main` 开，**不碰 fork 那个已经分叉的 main**
（`merge-upstream` 返回 409 冲突，说明 fork 已陈旧，正好绕开）。

**回查（合并后 7 天内）**：

```bash
gh api repos/awesome-dsh-plugin/awesome-dsh-plugin/contents/data/plugins/zuoyunlai__dsh-zhuoer-theme.yml \
  --jq '.content' | base64 -d | grep -c "same-origin"
```

应输出 ≥ 1；若 PR 被关，看维护者是否给了 `held: author` 标签，并按 `contributing.md` 推一次修复。

---

## E2 · GitHub 仓库卡片（`zuoyunlai/dsh-zhuoer-theme`）— ✅ 已执行

**改了三项，读回验证通过**（2026-12-02 11:1x）：

| 字段 | 改前 | 改后 |
|---|---|---|
| `description` | 卓尔主题（DSH **Zhuoer** Theme）：**11 套**内置配色 + 自定义主题编辑器（取色 / AI 生成 / 风格预设），纯本地 token 注入 | 在聊天框里一句话生成整套 DSH 配色：12 套内置主题 + 12 套风格预设 + 自定义编辑器（取色 / AI 生成），纯本地 token 注入，界面支持 8 种语言 |
| `homepage` | `""` | `https://www.npmjs.com/package/dsh-zhuoer-theme` |
| `has_discussions` | `false` | `true` |

**为什么首句换成「在聊天框里一句话生成」**：GitHub 卡片是搜索结果的摘要行，第一句决定点不点。原句第一句是「11 套内置配色」——既报错数，又把唯一没有竞品的能力（对话框生成）埋了。新版同时补进市场卡片里已经写对、但 GitHub 卡片漏掉的「12 套风格预设 / 8 种语言」。

**为什么 homepage 填 npm 页而不是 README 锚点**：仓库页本来就显示 README，填 `#readme` 等于自己指自己；npm 页有版本、下载量、`dsh plugin add` 一行命令与 CHANGELOG，是访客真会看的东西。tweakcn 的卓尔页面上了之后可换成那边。

**命令**（已执行，留档）：

```bash
gh repo edit zuoyunlai/dsh-zhuoer-theme \
  --description "在聊天框里一句话生成整套 DSH 配色：12 套内置主题 + 12 套风格预设 + 自定义编辑器（取色 / AI 生成），纯本地 token 注入，界面支持 8 种语言" \
  --homepage "https://www.npmjs.com/package/dsh-zhuoer-theme" \
  --enable-discussions
gh api repos/zuoyunlai/dsh-zhuoer-theme --jq '{description,homepage,has_discussions}'
```

**回滚**（随时可做，仓库描述不留历史）：

```bash
gh repo edit zuoyunlai/dsh-zhuoer-theme --description "卓尔主题（DSH Zhuoer Theme）：11 套内置配色 + 自定义主题编辑器（取色 / AI 生成 / 风格预设），纯本地 token 注入" --homepage ""
```

**社交预览图（Open Graph）— 已生成并已上传**：`docs/images/social-preview.png`（1280×640，91 KB，≤ 1 MB 限制）。

> **上传已核**（2026-12-02 15:0x）：仓库页 `og:image` 指向 `repository-images.githubusercontent.com/…`
> （GitHub 存放**自定义**仓库图的主机；未设时走 `opengraph.githubassets.com`），下载下来与
> `docs/images/social-preview.png` 的 **sha256 完全相同**（`5d293030…6bf9`），尺寸 1280×640。

- **怎么来的**：`npm run social:preview` 从 `themes.mjs` 读真实 token 生成 HTML（12 张色卡的底色/强调条/名字全部来自各主题自己的深色档，logo 用随包的 `assets/logo/zhuoer.svg`，中文字形用随包的 `noto-sans-sc-subset.woff2`），再用 headless Chrome 在 1280×640 下截成 PNG。**不是 AI 生图**——社交预览要求文字与色值都精确，AI 两条都控不住，而且改主题后无法复跑。
- **上传**：GitHub → Settings → General → Social preview（无公开 API，只能手工）。
- **重出**：改过主题或首屏文案后 `npm run social:preview` 重生成 HTML → headless Chrome 重截 → 覆盖这张 PNG。命令见脚本头注释。

**Discussions 首个引路帖 — 已发布**：[discussions/1](https://github.com/zuoyunlai/dsh-zhuoer-theme/discussions/1)
（Announcements 分类，761 字，2026-12-02 11:38 CST）。

内容：设置在哪（设置 → Zhuoer 主题 / Ctrl·Cmd+Shift+K）、出问题去哪（Issues 模板 / Q&A / Ideas / Show and tell 四行对照）、怎么晒配色（导出 JSON 或截图）、数据边界（不联网 / 同源端点 / SECURITY.md 链接）。

**置顶已核**（2026-12-02 15:0x）：Discussions 搜索限定符 `?discussions_q=is:pinned` 命中该帖。
（没有任何 GraphQL/REST 字段暴露 pin 状态，只能借这个查询语法判。）

**原记录 · 为什么当初判它只能手工**：GitHub 的 GraphQL mutation 列表里**没有 `pinDiscussion`**（实测 `Mutation` 里只有 `pinEnvironment` / `pinIssue` / `pinIssueComment`，`Discussion` 类型也没有 `isPinned` 字段），置顶只能在网页上点。操作：打开帖子 → 右上 ⋯ → **Pin discussion**。

> 为什么没让代理点：agent 浏览器是**匿名状态**（页面有 Sign in / Sign up），没有维护者权限；而发帖走的是 `gh` 的 token，两者不是同一个会话。


## E3 · 市场的商店式截图（`screenshots.json`）— ✅ 已落盘，**待推送生效**

> **机制变了**（2026-12-02 核实时发现）：截图不再走 PR、也不再放对方仓库。
> 现在由**你自己仓库**在 `package.json` 旁边放一个 `screenshots.json` 声明，1–8 张，路径相对该文件；
> 主榜的 `scripts/probe-screenshots.mjs` 在构建时按**作者仓库 HEAD** 解析并探活，合并出 `data/screenshots.json`。

本仓已加 `screenshots.json`（4 张，全部是已在库里的位图，无矢量）：

```json
["docs/images/editor.png", "docs/images/theme-grid.png", "docs/images/panel-light.png", "docs/images/panel-dark.png"]
```

顺序即商店轮播顺序：编辑器 → 12 套一览 → 面板浅色 → 面板深色。

**⚠️ 只 commit 不推 = 不生效**：probe 读的是 GitHub 上的 HEAD，本地加了文件但没推上去，市场看不到。
推送后可在下次主榜构建后核对：`data/screenshots.json` 里应出现本插件的 key。

**仍待办（真正需要出图的那半）**：README 首屏第一张图换成「对话框生成」的 GIF（打一句话 → 出卡片 → 换肤，8–10 秒）。
这是本插件唯一没有竞品的功能。录好后替换 `README.md:16` 与 `README.en.md` 对应行，`verify:readme` 会检查路径存在。

---

## E5 · GitHub Wiki 使用手册 — ✅ 已发布

**Wiki**：<https://github.com/zuoyunlai/dsh-zhuoer-theme/wiki>（11 个页面，独立 git 仓库 `dsh-zhuoer-theme.wiki.git`，默认分支 `master`）

| 页面 | 内容 |
|---|---|
| Home | 定位 + 三条入口 + 页面索引 |
| 安装与升级 | `dsh plugin add` 三种写法、装完必须重启、镜像滞后、卸载、怎么确认生效 |
| 第一次使用 | 装完发生的三件事、设置在哪、速选快捷键、怎么退回 |
| 设置面板导览 | 11 个区块逐个说清 |
| 自定义主题 | 8 组锚点、克隆、24 套上限、深浅独立、导出不含底图 |
| AI 生成主题 | 设置页生成 + 聊天框生成、失败排查、不读会话 |
| 底图与玻璃 | 三种来源、照片限幅（最高 0.7）、可见度×通透度的乘法关系 |
| 字号与排版 | 五档 + 100% 不接管、终端边界、行高/段距两轴、7 条自动微排版 |
| 常见问题 | 12 条「症状 → 原因 → 处置」 |
| 安全与隐私 | 本机存了什么、8 个端点、怎么清干净 |

**几个踩过的点**：

1. **wiki 是独立 git 仓库**，REST API 没有 wiki 端点，只能 clone ↔ push。`git clone https://github.com/<owner>/<repo>.wiki.git`。
2. **MSYS 的 `/tmp` 不是 `E:\tmp`**：`write` 工具把 `/tmp` 解析到 `E:\tmp`，而 bash 里的 `/tmp` 是 `C:\Users\<user>\AppData\Local\Temp`。第一次写错位置，用 `cygpath -w` 才发现。**给工具写文件要用 Windows 绝对路径**。
3. **站内链接用 `[[页面名]]`**，GitHub 会转成 URL 编码的正确链接（已用 DOM 断言验证：没有残留原始 `[[`）。
4. **数字只写在 Home 一处**，其余页面不重复「12 套 / 8 语言」——这个仓已经被「11 套」「521 条」坑过两次，wiki 不在门禁覆盖范围内，最容易烂。

**README 已互链**：中英两份 README 头部各加一行「使用手册 / User manual」指向 wiki（`verify:readme` 与 `verify:claims` 均绿）。

---

## 完成记录

| 动作 | 状态 | 时间 / 证据 |
|---|---|---|
| E1 主榜 description（补同源说明，保留披露句） | ✅ 已开 PR | [PR #20462](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/20462)，3 files +4 −4（条目 2 行 + 两份 README 各 1 行），mergeable |
| E2 仓库卡片（描述 / homepage / Discussions） | ✅ 已执行 | 读回：`has_discussions:true`、homepage=npm 页、描述以「在聊天框里」开头 |
| E2b 社交预览图上传 | ✅ 已上传 | 线上 `og:image` 与仓库那张 sha256 一致（1280×640） |
| E3 `screenshots.json`（商店截图） | ✅ 文件已落盘 | 4 张位图，`npm test` exit 0；**需推送后生效** |
| E3b 首屏 GIF | ⏳ 待作者出图 | |
| E4 Discussions 引路帖 | ✅ 已发布 | [discussions/1](https://github.com/zuoyunlai/dsh-zhuoer-theme/discussions/1) |
| E4b 置顶（无 API） | ✅ 已置顶 | `is:pinned` 查询命中；无字段可查，只有这个判据 |
| E5 GitHub Wiki 使用手册 | ✅ 已发布 | [wiki](https://github.com/zuoyunlai/dsh-zhuoer-theme/wiki)，11 页 |
