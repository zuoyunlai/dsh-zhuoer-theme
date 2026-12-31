# 起一个「可验证」的宿主实例（不碰你的日常 profile）

写这份文档的原因：桌面端 profile（`desktop`）由 Electron 独占，`dsh --profile desktop web` 会直接报
`profile "desktop" is managed exclusively by the Electron application`；而默认的 `dsh web` 跑的是
`web` profile，里面**没有装**本插件。于是「想看一眼真实渲染」这件事经常卡在「没有可访问的界面」。


## 改了源码、门禁全绿，但界面没变？先查「装的那份」

2026-11-27 的真实事故：C1（编辑器抽屉可拖宽）改完、`verify:all` 29 项全绿、commit 也提了，
用户在界面上却怎么拖都没反应——因为 DSH 加载的是**安装副本**，而副本还停在改动之前的构建。

三条命令定位（都在仓库根）：

```bash
# 1) 仓库产物 vs 安装副本，字节数应完全一致
stat -c%s client.js $DSH_HOME/profiles/desktop/node_modules/dsh-zhuoer-theme/client.js 2>/dev/null || ls -l client.js

# 2) 不一致就推过去（默认只预览，必须 --apply 才写）
node scripts/dev-sync.mjs --profile desktop --apply
node scripts/dev-sync.mjs --profile web --apply --no-build

# 3) 让渲染进程换掉内存里的旧 bundle：刷新窗口（或右键菜单 → Agent → 刷新）
```

**关键认知**：`verify:*` 验的是仓库里那份代码，**它证明不了用户加载了它**。
凡「用户说没效果 / 我这边测不出来」的差异，第一步都应该是比这两份的字节数与 sha256，
而不是继续读源码找 bug。同理，`dev-sync` 默认只预览、`--apply` 才写——这是 0.6.x 有意改的，别绕过去手抄文件。
## 一次性做法（约 1 分钟）

```bash
DSH="D:/Programs/DeepSeek Harness/resources/runtime/cli/bin/dsh.cmd"

# 1) 从官方 web 模板拉一个一次性 profile（名字随意，这里叫 zr-verify）
"$DSH" --profile zr-verify --from-default-profile web --dump-config > /dev/null

# 2) 把本仓库当本地依赖装进去（pnpm 直通，file: 依赖不发布）
"$DSH" plugin --profile zr-verify add "file:E:/Documents/deepseek-harness/default-workspace/dsh-zhuoer-theme"

# 3) 启动（profile 自己决定跑哪个 app，不要再写 "web" 这个子命令）
"$DSH" --profile zr-verify --no-open --port 0
#    终端会打印 http://127.0.0.1:<port>/?token=<token> —— 用它打开，插件就活在这个实例里
```

## 采集基线（9 张截图 + 两态注入 CSS）

### 口径

**基线 = 视口内可见区，不是整块面板。** 面板比视口高（实测 2757px / 771），元素截图会被滚动容器
拼成「内容 + 大片空白」——2026-11-27 的基线就是这么坏掉的，`verify:visual` 比它自己当然 0.000%（假绿）。
真实用户看到的也只是一屏，所以基线就该是一屏。

### 9 张各是什么

| 文件 | 触发 | 尺寸 |
|---|---|---|
| `settings-light.png` / `settings-dark.png` | 设置 → Zhuoer 主题，面板可见区（`clip` 取 `.zp-root` 与视口的交集） | 559×693 |
| `settings-narrow.png` | 视口 360×780 下同上 | 323×666 |
| `editor-light.png` / `editor-dark.png` | 点 `.zp-th-add`（`+新建主题`）→ 抽屉；**裁可见的 392×771**（抽屉自身 scrollHeight 是 1973） | 392×771 |
| `dialog-light.png` / `dialog-dark.png` | 点「导入 JSON」→ `.zp-json` | 359×270 |
| `card-light.png` / `card-dark.png` | 第一张 `.zp-th` 元素 | 134×100 |

### 采集口径补充（2026-12-31，0.7.41 实测）

1. **深色截图怎么拍**：本机的一次性 web 实例里，宿主外观**切不到显式深色**（`设置 → 通用设置` 的三张外观卡点了没反应，`html[data-ds-theme-source]` 恒为 `system`）。所以深色用 CDP `Emulation.setEmulatedMedia` 的 `prefers-color-scheme: dark` 模拟，浅色用 `light`。
2. **副作用要记住**：插件的明暗三态取的是**宿主偏好**（`跟随系统`），所以深色截图里**主题卡预览仍是浅色色板**（面板外框是深的）。旧基线（显式深色）里预览也是深的 —— 两者在这点上不可比，别以为是回归。
3. **面板状态要对齐**：默认 web 模板自带一套演示自定义主题与两条提示条。采集前先在插件面板点「恢复默认设置」（两步确认）再点「知道了」清掉引导条，主题选回「卓尔 · 朱砂」，否则基线里会多出「自定义 N」卡片。
4. **编辑器两张图必须同一个草稿**：`自定义 1` / `自定义 2` 的编号会写进名称输入框。先拍完一张再切深色拍第二张（或取消后重开），否则两张的编号对不上。
5. **宿主提示气泡会飘进裁剪区**：截图前把指针挪到 (2,2) 并等几秒，让它自己消失。
### 步骤

1. 视口 **1264×771**（`Emulation.setDeviceMetricsOverride`），**先断言当前是浅色**
   （`body[data-ds-dark-theme]` 不存在，见坑 10），再打开 设置 → Zhuoer 主题；
2. 三张主图：浅色/深色各截一次 `clip = .zp-root ∩ viewport`；再切 **360×780** 截窄视口；
3. 特写：`.zp-th` → `.zp-th-add`（抽屉）→ `.zp-json`（弹层），明暗各一轮；
4. 注入 CSS（两态）：`document.querySelectorAll('style')` 里取文本匹配 `/\\.zp-|dsh-wordmark-badge-clip|--zr-/` 的，
   按 DOM 序用 `\n` 拼接（**必须用这套过滤，口径与旧基线一致**；换成「按 id 取 style」会多出一段）
   → `visual/css-current/plugin-{light,dark}.css`；
5. 校验并裁 docs 图：`node scripts/shot-docs.mjs`（`--check` 只校验不写）；
6. 提升基线：`node scripts/verify-visual.mjs --capture visual/current`、
   `node scripts/verify-css-snapshot.mjs --capture visual/css-current`；
7. 复验 + 整链：`node scripts/verify-visual.mjs && node scripts/verify-css-snapshot.mjs && npm test`。

### 必踩的坑（都真踩过）

1. **视口覆盖只在单次自动化会话内有效**（跨调用失效），且必须在弹层**挂载前**设；事后设不重排；
2. **元素截图会拼接**：面板/抽屉比视口高时，`.zp-root` 元素截图得到「内容 + 空白」，必须用 `clip` 取可见区；
3. **指针悬停留 tooltip**：点完胶囊先把指针移到 (2,2) 再等 ~1s，否则气泡被裁进图里；
4. **一次性 profile 会弹「预览版说明」**：先点「继续」，否则设置入口点不到；
5. **图片 URL 不变**（`bg-dash.webp`）→ 浏览器可能用旧图，重启后按一次 `Ctrl+Shift+R`；
6. **窄视口那次要是没重排**，三张图会字节相同——`shot-docs` 会直接报「与 xx 字节相同」。
7. **开一次编辑器就多一条草稿主题**（写进 localStorage 的 `customThemes`）。所以三张主图必须**在开抽屉之前**截；
   截完要么把草稿删掉，要么清 `dsh-zhuoer-theme:v1` 的 `customThemes`——否则面板上会多出「自定义 N」，
   下次在干净 profile 上重采必然对不上。
8. **宿主的「DeepSeek · 预览版说明」气泡会飘进面板裁剪区**（首次进入后十几秒内）。等它自己消失再截，
   或者先给指针挪开；裁进基线就是焊死一块气泡，之后每次比对都在 4% 上下晃。
9. **`.zp-json` 的祖先里也挂着 `.zp-ed-panel`**：按 class 往上找会拿到抽屉那份 392×771，
   而导入弹层本身是 359×270。要按 `.zp-json` 自身的 `getBoundingClientRect()` 取，不要按祖先取。
10. **一次性 profile 默认可能是深色模式**（2026-12-01 实测：新建的 `zr-verify` 一进来
    `document.body.hasAttribute('data-ds-dark-theme')` 就是 `true`）。于是「先截 `settings-light.png`」
    会把**深色**焊进以 light 命名的文件里，而 `verify:visual` 只会告诉你 92% 差异、不告诉你是截错了。
    **做法**：每次截之前先断言 `hasAttribute('data-ds-dark-theme') === false`（深色那轮反之），
    切换路径是 设置 → 通用设置 → 浅色/深色；把这条断言写进采集脚本的返回值里，别靠记忆。
11. **写进草稿主题的不仅是 `customThemes`，还有 `theme` 本身**：点「+ 新建主题」除了往
    `customThemes` 加一条，还会把当前生效主题切成那个草稿的 id。只清 `customThemes` 而不把
    `theme` 改回 `zhuoer`，下次进面板会落到一个不存在的主题上（面板显示错乱），
    三张主图也就白截了。清理脚本要一起处理这两个字段。
12. **agent 浏览器的 `clip` 截图会压住视口，之后截图一律超时**（2026-12-01 实测，ego-lite 通道）：
    - 现象：`ego_screenshot --clip 559×693` 之后，`innerWidth/innerHeight` 就变成 559×693；
      再截别的必然 100% 差异，且 `Page.captureScreenshot` 开始报 `CDP request timed out`。
    - `Emulation.clearDeviceMetricsOverride` **清不掉**：它走的是另一次 CDP 会话，而被压住的覆盖
      挂在发起截图的那条长驻会话上。窗口 `Browser.setWindowBounds` 恢复 `normal` 也没用
      ——那只恢复窗口，不解除已经压住的视口。
    - 唯一可靠的复位：**关掉 task space 再开**（页面重建，覆盖随会话消失），或用工具自己的
      clip 重新把视口设回 1264×771。
    - 正确采集姿势：**一个脚本里做完三件事** —— `Emulation.setDeviceMetricsOverride(1264×771)` →
      量 `getBoundingClientRect()` → `page.screenshot({clip})`；**不要把「设视口」和「截图」
      拆成两次工具调用**，跨调用覆盖会丢，量出来的 rect 与截图时的布局不是同一份。
    - 附带一条：窗口被最小化时渲染暂停，截图必然超时（本仓 0.7.9 的审计也记过 rAF 降到 1 Hz 的
      同类现象）。先 `Browser.getWindowForTarget` 确认 `windowState === 'normal'` 再截。
13. **截失败但图还在**：采集失败时 `visual/current/` 里可能已经是半套垃圾（本次实测 4 张 100% 差异）。
    `verify:visual` 会指着它们判红，看着像「CSS 改坏了」。裁断顺序是：先看差异是 **100%** 还是
    几 %——100% 基本是截错/截空，不是回归；再决定重截还是回滚 `visual/current`（可从
    `contracts/visual-baseline/*.png` 复制回来复位）。

**为什么是面板本体而不是整窗**：整窗截图会把左侧会话列表、时间戳等**场景内容**焊进基线。
换一个实例重采时，同样的代码也会因为会话历史不同而差异 4% 以上（实测 4.714%），
那不是回归，是假红。面板本体与注入 CSS 才是插件自己的输出。

## 收尾（务必做）

```bash
# 停掉实例（Ctrl+C 或 kill），然后删掉一次性 profile
rm -rf "$HOME/.dsh/profiles/zr-verify"
```

不删也不会影响日常使用（profile 是独立目录），但它会一直躺着一个「装着旧版插件」的副本，
下次采集时容易采到旧代码——这就是它该被删的理由。
