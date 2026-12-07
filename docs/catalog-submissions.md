# 榜单投递台账 / Catalog submissions

记录 `dsh-zhuoer-theme` 向各 DSH 插件清单的投递。**当次记录、不事后补写**。

插件仓库：https://github.com/zuoyunlai/dsh-zhuoer-theme ｜ 投递时版本：`0.6.22`（npm `latest` + GitHub Release `v0.6.22`）

## 零、自建索引源（2026-11-25 起）

DSH 不内置索引源，所以「被市场收录」的可控路径是自己发布一份索引文件。本仓的 `market/index.json` 已有**实测可用的公共 URL**（2026-12-07 复核，gh-proxy.com 主推）：

```text
https://gh-proxy.com/https://raw.githubusercontent.com/zuoyunlai/dsh-zhuoer-theme/main/market/index.json
```

- 内容：`market/index.json`，只列 0.6.22 / 0.6.21 / 0.6.20（跳过 0.6.11 那版面板报错的）；
- 守门：`verify:market`（schema + 与 `package.json` 交叉对账）；
- 实测（2026-12-07，DSH 0.2.2-rc.5）：用上面的 gh-proxy.com URL 在「插件 → 实验性插件 → 自定义插件索引 → 发现」里添加索引，卡片显示 `Zhuoer 主题` / `0.7.19` / 作者 / 发布时间；市场内安装成功（4 s 落盘，副本 `client.js` 与本仓 sha256 一致，启用后 token 样式正常注入）；
- `ghproxy.net` 同格式地址 2026-12-07 实测在宿主侧 `UND_ERR_CONNECT_TIMEOUT`（12 s / 25 s 两轮；curl 可通），已从主推撤下；
- 镜像副本：也推了一份到 Gitee（`https://gitee.com/zuoyunlai/dsh-zhuoer-theme-market`），但**不能直接用它的 raw 链接**——Gitee 会 302 跳到带签名的 `raw.giteeusercontent.com`，而 DSH 要求索引不经重定向返回 2xx，会报 `unexpected redirect`；
- 其他实测：`raw.githubusercontent.com` 在本网络于 Node 侧 `ECONNRESET`（curl 能通不代表宿主能通）。

**这不是投稿**，是自己托管；下面的一、二节才是向别人的清单投递。

## 一、本轮投递（2026-11-25）

| 榜单 | 收录方式 | 改动 | 状态 |
|---|---|---|---|
| [awesome-dsh-plugin/awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)（25.6k★，主榜） | PR 加 `data/plugins/<owner>__<repo>.yml` | `zuoyunlai__dsh-zhuoer-theme.yml`（+6） | ✅ [#18583](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/18583) **已合并 2026-11-26 03:42 CST**（见 §六） |
| [beancookie/awesome-dsh-plugin](https://github.com/beancookie/awesome-dsh-plugin) | PR：`README.md` + `README.en.md` 各一行 | 各 +1 | ⏳ [#310](https://github.com/beancookie/awesome-dsh-plugin/pull/310) OPEN |
| [kejixiaoliang/awesome-dsh-plugins](https://github.com/kejixiaoliang/awesome-dsh-plugins) | PR：`plugins/ui-themes.md` + `data/descriptions-en.json` | `ui-themes.md`(+1)、`descriptions-en.json`(+2/−1) | ⏳ [#234](https://github.com/kejixiaoliang/awesome-dsh-plugins/pull/234) OPEN |
| [Alex-Yanggg/awesome-DSH-plugin](https://github.com/Alex-Yanggg/awesome-DSH-plugin) | PR：`catalog/plugins.json` + `README.md` | `plugins.json`(+6)、`README.md`(+1) | ⏳ [#201](https://github.com/Alex-Yanggg/awesome-DSH-plugin/pull/201) OPEN —— ⚠️ 该仓库最后推送 2026-08-15，已停更约 3 个月，被 review 概率低 |

**没投的（靠 topic 自动发现，不要再手改它们的文件）**

| 榜单 | 机制 |
|---|---|
| [bruc3van/awesome-dsh-plugin-pro](https://github.com/bruc3van/awesome-dsh-plugin) | 每天自动抓 `dsh-plugin` topic 并逐个复核，写进 `data/approved.json` |
| [billLiao/awesome-dsh-plugin](https://github.com/billLiao/awesome-dsh-plugin) | 每 8 小时自动扫 topic 生成分类文件；手改会被重生成覆盖 |
| [dshworks/awesome-dsh-plugins](https://github.com/dshworks/awesome-dsh-plugins) | 定时扫 topic 进候选队列，维护者 triage 收录（CONTRIBUTING 明确 "Nothing is promoted automatically"） |
| [dataelement/awesome-dsh-workbench](https://github.com/dataelement/awesome-dsh-workbench) | **不适用**：收的是工作台类插件，门禁要求 client 注入 `dsh-desktop-workbenches` |

**前提动作**：仓库原本 `topics: []`，本轮补上 `["dsh", "dsh-plugin"]` —— 这是主榜的硬性要求，也是上面四个自动榜单唯一的发现机制。

## 二、主榜会红约 20 小时

`scripts/check-submission.mjs` 里有 `MIN_AGE_DAYS = 1`，读的是仓库 `created_at`。本仓库建于
`2026-11-24T13:21Z`，投递时只有 3.6 小时，所以 #18583 会在 **age 这一条**上红到
`2026-11-25T13:22Z` 左右。

不要因此去推空提交或关了重开：`.github/workflows/regate.yml`（每 6 小时）专门重跑「太新、
现在够天数」的 PR，checker 自己的报错文案也写着 *"No need to resubmit, push, or close and
reopen"*。

## 三、这轮踩到的三个坑

### 坑 1：锚 `\n### 标题` 会在条目和上一条之间留出空行

原文件是 `…上一条\n\n### 下一节`。用 `\n### 下一节` 做锚，匹配吃掉的是**第二个**换行，
替换后变成 `…上一条\n\n- [新条目]\n\n### 下一节` —— 新条目和列表之间多一个空行，
Markdown 会把这一条渲染成独立段落，不在列表里。diff 也因此是 +4 而不是 +2。

**改法**：锚改成一个完整的 `\n\n### 下一节`，替换成 `\n- [新条目]\n\n### 下一节`。
判据：PR 的 `additions` 必须等于预期行数，多出来的行大概率是空行。

### 坑 2：JSON 锚不要带开头的引号

`descriptions-en.json` 的最后一条是 `…builds."` 再换行 `}`。我一开始把锚写成
`"desktop (DSH 0.2.0-rc.2) and legacy Web builds."\n}` —— 那个前引号并不存在（真正的
引号是**结尾**那个闭合引号），edit 直接报 `oldText was not found`。

**判据**：改 JSON 前先把最后 2–3 行按原样打出来（含引号位置），再拼锚。

### 坑 3：同名上游 → 又差点写进别人的 fork

`kejixiaoliang/awesome-dsh-plugins` 这个名字已经被占用为 `dshworks/awesome-dsh-plugins` 的
fork（`zuoyunlai/awesome-dsh-plugins`）。按「fork 名 = 上游名」的规则会直接写错仓库。

**改法**：用 `POST /repos/<upstream>/forks -f name=<唯一名>` 指定 fork 名（本次 GitHub 先给了
`awesome-dsh-plugins-1`，再 `PATCH` 改名成 `awesome-dsh-plugins-keji`）。
**判据**：fork 完先核对返回的 `parent.full_name`，**判同靠 parent，不靠名字**。

## 四、其它记录

- `descriptions-en.json` 与 `catalog/plugins.json` 都是**文本级插入**，没有 `JSON.stringify`
  重新序列化 —— 本轮三个数据文件的实际 diff 分别是 +2/−1、+6、+2/−1，没有格式噪音。
- keji 那份我**没有写 star 数**（拿不到可靠数字，不编），PR 里已说明留给维护者整理。
## 五、0.6.19 发版后的收录状态（2026-11-26）

| 榜单 | 状态 | 证据 |
|---|---|---|
| awesome-dsh-plugin（主榜） | **PR 仍开着，未收录**（← 本行已过期，2026-12-02 复核发现实际早已合并，见 §六） | [#18583](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/18583) state=OPEN、mergeable=MERGEABLE；条目文件 `data/plugins/zuoyunlai__dsh-zhuoer-theme.yml` 在主榜 main 上仍是 404，README 里也搜不到本插件 |

- 提交时踩的是仓库年龄门（`MIN_AGE_DAYS = 1`，仓库建于 2026-11-24T13:21Z）；2026-11-26 已过门槛，`Submission gate` 由 `regate.yml` 重跑后转绿。
- 本轮同时修了条目内容：原描述写「Eleven built-in color themes / 11 套」，实际 12 套；已改为「Twelve / 12 套 + 十二套风格预设」，推送到分支 `zuoyunlai:add-dsh-zhuoer-theme`（commit `e214a99`）。
- PR 正文的校验清单同步到 0.6.19：12 套主题、224 个 token、npm latest 0.6.19、已满 1 天。

## 六、复核更正（2026-12-02）：主榜其实早已合并，条目带一条安全备注

**起因**：综合评审（[`docs/review-2026-12-02.md`](review-2026-12-02.md) §2.1）用 GitHub REST API 重查时发现
PR #18583 的 `state=closed, merged=true, merged_at=2026-11-25T19:42Z`（= 北京时间 **11-26 03:42**），
merge commit `2241fc1`；`data/plugins/zuoyunlai__dsh-zhuoer-theme.yml` 在主榜 main 上 HTTP 200。
上面 §五 写「仍开着」是当时的状态，之后**没有人回来对账**——这正是本文件开头「当次记录、不事后补写」
反过来要付的代价：记录是真的，但不随事实变。下载量从 11-25 周口径 2,816 → 12-02 周口径 8,217 的跳升，
时间上与合并吻合。

**榜单条目原文**（中英双语，reviewer 在合并时改写）：

> 12 套内置配色，以及带八个颜色锚点、十二套风格预设和截图取色的自定义主题编辑器；通过宿主主题 API 在本地注入设计 token。
> **它的 HTTP 路由没有 DSH 的访问检查，浏览器里打开的网页可以调用它们。**

**对这条备注的判断**：提交时是 0.6.19，reviewer 看的是旧版。0.7.x 的 8 个端点全部先过 `isOwnClient()`
（`index.js:57-67`）：要求 `x-zhuoer-client: 1` 自定义头（跨站请求会先触发预检，宿主不答），或
Referer/Origin 的 host 与 Host 头一致。正面回应写在 `SECURITY.md §本机端点`。

**已执行（2026-12-02）**：[PR #20462](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/20462)。

> **原计划「换成 0.7.x 的实际口径」被核实推翻。** 入库读 `data/plugins/` 才发现那句披露是**平台策略**：
> **791 个条目**都带同一句 `Its HTTP routes have no DSH access check…`，主榜 HEAD 的提交名为
> `chore: post-merge route access disclosure for #20440 (2026-12-02 round 3)`——维护者在逐批给带路由的插件补这句。
> 删掉会被重新加回，且看起来像在藏披露。
> 平台接受的写法（先例 `lalalawang__dsh-quit-restart.yml`）是**保留披露句、在它前面写自己的防护**。
> 所以 PR 改成「补一句同源校验事实」，披露句原样不动。

**教训**：榜单 PR 提交后要在 **7 天内**回查一次 state；`docs/` 里凡是写了「⏳ OPEN」的行都是待对账项。
**另一条**：改别人的条目之前先去 `data/plugins/` 里 grep 同类写法——平台策略只能从数据里读出来，不能从自己那一条推断。
