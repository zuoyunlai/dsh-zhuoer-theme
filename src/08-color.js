    /* ================= 颜色换算（唯一真源） =================
     * 为什么单独一片：此前 hex 解析、亮度、WCAG 对比度公式散落在「主题派生」与
     * 「token 注入」两处各有一份——4 套 hex 解析、2 套亮度、3 份对比度公式，
     * 口径还不一致：有的接受 #fff 简写、有的只认 6 位；非法输入有的返回 0、有的返回 null。
     * 现在统一到这一片：脚本也按名字从 client.js 里抠同一份实现来测，
     * 抠的是产物本身而不是副本，线上线下不会两套行为。
     */

    /** sRGB 通道 → 线性化（WCAG 相对亮度的第一步）。 */
    function zrLin(v) { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }

    /** hex → [r,g,b]；接受 #rgb 与 #rrggbb（'#' 可省），认不出返回 null。 */
    function parseHexColor(c) {
      const s = String(c || '').trim().replace(/^#/, '');
      const full = s.length === 3 ? s.split('').map(function (x) { return x + x; }).join('') : s;
      if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
      return [0, 2, 4].map(function (i) { return parseInt(full.slice(i, i + 2), 16); });
    }

    /** [r,g,b] → '#rrggbb'（越界自动夹取）。 */
    function toHexColor(rgb) {
      return '#' + rgb.map(function (v) {
        return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
      }).join('');
    }

    /**
     * 把 a 以 w 的权重混进 b（等价于 CSS `color-mix(in srgb, a w%, b)`）。
     * w=0 得 b，w=1 得 a。认不出颜色返回 b（宁可不动，也别输出坏值）。
     */
    function zrMixHex(a, b, w) {
      const ca = parseHexColor(a);
      const cb = parseHexColor(b);
      if (!ca || !cb) return b;
      const t = Math.max(0, Math.min(1, Number(w) || 0));
      return toHexColor(ca.map(function (c, i) { return c * t + cb[i] * (1 - t); }));
    }

    /**
     * 宿主语义色是**三级阶梯**，不是三个同义名。这一点是实测出来的（2026-12-02）：
     * 宿主模板里 `state-warn-primary/-secondary/-tertiary` 分别绑到 amber 的
     * 500 / 400 / **100**（最淡那级），而组件普遍写成
     * `background: var(--…-tertiary); color: var(--…-primary)` —— 一级当底、另一级当字。
     * 本插件原先把三级都算成同一个饱和色，于是「底和字同色」，实测 22/24 个主题坍成 1.00:1：
     * 警告条、插件安装结果、规划 chip、用户气泡、市场提示、侧栏版本号全中。
     *
     * 这里按宿主的本意把阶梯重建出来（对内联 token 表**就地**写）：
     *   tertiary = 12% 实色（极淡底）· secondary = 45% · primary 保持原样当字
     *   specific-sidebar-nav-item-active-accent = 14% 实色（它是「推荐」徽标的底，字号用 primary）
     *   label-primary-inverted = bg-base（它要压在 label-primary / button-contrast-fill 上）
     */
    function zrNormalizeSemanticLadder(t) {
      if (!t || typeof t !== 'object') return t;
      const bg = t['--dsw-alias-bg-base'];
      if (!bg) return t;
      for (const fam of ['error', 'success', 'warn', 'idle', 'done', 'business']) {
        const stem = '--dsw-alias-state-' + fam + '-';
        const p = t[stem + 'primary'];
        if (!p) continue;
        // tertiary 一律按淡底重建：它是宿主拿来当底的那一级，塌了就是「底和字同色」。
        t[stem + 'tertiary'] = zrMixHex(p, bg, 0.12);
        // secondary **只在它塌成与 primary 同值时**才重建 —— 有些主题本来就写了一张合格的
        // 中间调（如 error 的 #f1d9d4），那些不该被我顺手改掉。
        const sec = t[stem + 'secondary'];
        if (sec && sec.toLowerCase() === p.toLowerCase()) {
          t[stem + 'secondary'] = zrMixHex(p, bg, 0.45);
        }
      }
      // warn-label 是「压在 warn 淡底上的字」，用 primary 原色即可；
      // 但底已经是 12% 淡色，所以这里必须显式写回，别让它继续指向 tertiary。
      const warnP = t['--dsw-alias-state-warn-primary'];
      if (warnP) t['--dsw-alias-state-warn-label'] = warnP;
      const info = t['--dsw-alias-button-info-fill'];
      if (info) t['--dsw-specific-sidebar-nav-item-active-accent'] = zrMixHex(info, bg, 0.14);
      t['--dsw-alias-label-primary-inverted'] = bg;
      return t;
    }

    /**
     * 宿主组件面上「淡底 + 深字」那一族（2026-12-08 反哺报告批 C）。
     *
     * 宿主把语义色当底用时一律取 tertiary（12% 淡色），字取 primary / label-secondary /
     * label-primary-bluish —— 两级的明度差是定死的，于是部分主题天生不够：实测 12 套内置
     * 主题里有 37/216 组落在 3.61–4.46（推荐徽标、业务 chip、成功条、警告条次级文字）。
     * 门禁原来钉 3.3「不比宿主模板更差」，但 AA 对正文级文字要求 4.5，3.3 只够挡住塌陷。
     *
     * 修法分两层，与这个文件一贯的口径一致：
     *   ① 数据层：内置主题把这四族墨色各自压深/提亮（themes.mjs，作者按各主题色相定的值，
     *      不是脚本批量改的）—— 保住「12 套各有自己的配色语言」这条底线；
     *   ② 机制层（这里）：注入前兜一道 4.5。**自定义主题**与将来新增的主题按锚点现算，
     *      没有数据表可改，只能靠这一层。已经达标的一个字节都不动（zrEnsureInk 先比后改）。
     *
     * 为什么用 zrEnsureInk(keepHue=true)：这四族里 business / success / warn 是语义色，
     * 换成 label-primary 会把「成功=绿、警告=橙」抹平，必须保色相只调明度。
     */
    const ZR_HOST_CHIP_PAIRS = [
      ['warning-strip', '--dsw-alias-state-warn-primary', '--dsw-alias-state-warn-tertiary'],
      ['warning-label-on-tint', '--dsw-alias-state-warn-label', '--dsw-alias-state-warn-tertiary'],
      ['warning-secondary-on-tint', '--dsw-alias-label-secondary', '--dsw-alias-state-warn-tertiary'],
      ['success-on-tint', '--dsw-alias-state-success-primary', '--dsw-alias-state-success-tertiary'],
      ['business-chip', '--dsw-alias-state-business-primary', '--dsw-alias-state-business-tertiary'],
      ['business-bluish-on-tint', '--dsw-alias-label-primary-bluish', '--dsw-alias-state-business-tertiary'],
      ['recommend-badge', '--dsw-alias-button-info-fill', '--dsw-specific-sidebar-nav-item-active-accent'],
      ['version-badge', '--dsw-alias-label-primary-inverted', '--dsw-alias-label-primary'],
      ['remove-btn', '--dsw-alias-label-primary-inverted', '--dsw-alias-button-contrast-fill'],
    ];

    /** 注入前把宿主组件面钉到 4.5:1（就地写 tokens）。只动不达标的那几对。 */
    function zrNormalizeHostChips(t) {
      if (!t || typeof t !== 'object') return t;
      for (let i = 0; i < ZR_HOST_CHIP_PAIRS.length; i++) {
        const pair = ZR_HOST_CHIP_PAIRS[i];
        zrEnsureInk(t, pair[1], pair[2], 4.5, true);
      }
      return t;
    }

    /**
     * 「文档选区」必须保持**半透明**（2026-12-14，issue #5）。
     *
     * 宿主对这个 token 的契约就是半透明覆盖层，明暗两态都写成：
     *   --dsw-alias-bg-document-selection: color-mix(in srgb, var(--dsw-static-blue-500) 40%, transparent)
     * （app.asar 取证：dsh-client-ui-theme/lib/client.js 的 body 与 body[data-ds-dark-theme] 各一处）
     *
     * 半透明在这里是**硬要求**而非审美：PDF 预览把页面画在 canvas 上，DOM 里只叠一层
     * **文字透明**的选区层（app.asar 取证：client.pdf.js
     *   `.text ::selection{background:var(--dsw-alias-bg-document-selection);color:#0000}`）。
     * 选区一不透明，就把画布上的正文整块盖住 —— 选中即失明。
     * CodeMirror 那侧（`.cm-selectionBackground` / `.cm-content::selection`）也读它，
     * 只是底在字下不挡字，影响的是观感与对比度。
     *
     * 我们 24 组主题（12 套 × 明暗）都把它写成了 6 位实色，而注入走 importantDecls 的
     * `!important`，会压过宿主的值 —— 于是「装主题 → PDF 选区变实心块」。自定义主题同理：
     * buildCustomTokens 走 applyGroup(shift) 从 base 派生，派生的仍是实色。
     *
     * 修法：不写回 themes.mjs 的 24 个值（它们是「已经向页面底色混合过」的浅色，
     * 再乘 40% 在浅色主题下几乎看不见），而是在注入前按宿主同一条契约统一重建：
     * 取当前主题品牌色，以 40% 叠成覆盖层 —— 内置 / 自定义 / autoDark 走同一条路，
     * `!important` 与 overrideTokens 两条通道拿到的都是半透明值。
     * 40% 与宿主一致；实测（白底黑字 PDF，24 组品牌色）被选区压过的正文对比度
     * 最低 6.10:1、中位 7.59:1；抬到 50% 就有主题掉到 4.23，所以不抬。
     *
     * 品牌色缺失时不注入这个 token：让宿主那条半透明蓝生效，永远好过我们写实色。
     */
    function zrNormalizeDocumentSelection(t) {
      if (!t || typeof t !== 'object') return t;
      const KEY = '--dsw-alias-bg-document-selection';
      const cur = t[KEY];
      if (typeof cur !== 'string') return t;
      // 已经是半透明 → 一个字节都不动
      if (/transparent/i.test(cur) || /rgba\([^)]*,\s*0?\.\d+\s*\)/i.test(cur)) return t;
      const m = /^#([0-9a-f]{6})$/i.exec(cur.trim());
      if (!m) { delete t[KEY]; return t; }
      const bm = /^#([0-9a-f]{6})$/i.exec(String(t['--dsw-alias-brand-primary'] || '').trim());
      if (!bm) { delete t[KEY]; return t; }
      const n = parseInt(bm[1], 16);
      t[KEY] = 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',0.4)';
      return t;
    }

    /**
     * 模态遮罩 / 看图遮罩 / 拖放遮罩必须保持**半透明**（2026-12-14，issue #6）。
     *
     * 宿主契约（app.asar 取证：dsh-client-ui-theme/lib/client.js 的 body 与
     * body[data-ds-dark-theme]；README 原文「模态遮罩保留黑色半透明填充，不模糊背景」）：
     *   light: mask-1 #0000003d(24%) · mask-2 #0000001f(12%) · mask-3 #0000007a(48%)
     *          mask-photo #000000e0(88%) · mask-drop #ffffffb3(白 70%)
     *   dark : mask-1 #00000080(50%) · mask-2 #0003(20%) · mask-3 #0000007a(48%)
     *          mask-photo #000000e0(88%) · mask-drop #272730b3(#272730 70%)
     * 消费方（设置面板 .mask、模板基件 .mask:after、图片查看器 .mask、侧栏抽屉 .drawerMask）
     * 都只是 `background: var(--dsw-alias-bg-mask-1)` 的读者：它们要的是一层叠在内容上的半透罩，
     * 后面的会话列表/正文应当透出来。我们 12 套 × 两态却把这五个 token 写成了不透明 hex
     * （vintage-paper 的 mask-1/2/3/photo 虽然带 alpha，浓度与层级也不符合宿主契约），
     * 注入又走 importantDecls 的 !important，于是浅色主题打开设置 = 整屏被替换成一块浅灰/浅蓝，
     * 只剩对话框浮在纯色上；自定义主题走同一派生链，同样中招。
     *
     * 修法：在注入前统一按宿主契约重建这五个 token（rgba），内置 / 自定义 / autoDark 同一条路：
     *   - mask-1/2/3 与 photo 明暗两态都是黑色半透明，alpha 按宿主逐档取值；
     *     photo 是看图模式「压掉背景」的近黑 88%，三档弹窗遮罩保持 24/12/48 或 50/20/48 的强弱层级。
     *   - drop 按宿主：浅色白 70%，深色 slate(#272730) 70%。
     *   - 自定义主题的「遮罩浓度」veilStrength 乘在 alpha 上（夹到 1），不再乘在明度上：
     *     对不透明 hex 乘明度只会让幕布在近底色↔白之间移动，永远没有透明；乘 alpha 才真的加减浓度。
     *
     * 为什么不保留主题色相（像 vintage-paper 那样用主题底色的 rgba）：宿主契约与视觉预期都是
     * 「压暗 / 洗淡背景」的遮罩，主题色相会让浅色主题的幕布与页面底只差一档明度，压不住又显得
     * 像换了整屏底色；读图遮罩更需要近黑暗场而不是浅灰纸面。所有主题统一走宿主同源的黑幕，
     * 主题身份由 bg-base / 文字 / 品牌色承担，不靠弹窗那一层。
     */
    function zrNormalizeOverlayMasks(t, scheme, strength) {
      if (!t || typeof t !== 'object') return t;
      const k = (typeof strength === 'number' && isFinite(strength) && strength > 0)
        ? Math.max(0.4, Math.min(2, strength)) : 1;
      const dark = scheme === 'dark';
      const rows = dark
        ? [
          ['--dsw-alias-bg-mask-1', '0,0,0', 0.5],
          ['--dsw-alias-bg-mask-2', '0,0,0', 0.2],
          ['--dsw-alias-bg-mask-3', '0,0,0', 0.48],
          ['--dsw-alias-bg-mask-photo', '0,0,0', 0.88],
          ['--dsw-alias-bg-mask-drop', '39,39,48', 0.7],
        ]
        : [
          ['--dsw-alias-bg-mask-1', '0,0,0', 0.24],
          ['--dsw-alias-bg-mask-2', '0,0,0', 0.12],
          ['--dsw-alias-bg-mask-3', '0,0,0', 0.48],
          ['--dsw-alias-bg-mask-photo', '0,0,0', 0.88],
          ['--dsw-alias-bg-mask-drop', '255,255,255', 0.7],
        ];
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const a = Math.round(Math.min(1, row[2] * k) * 1000) / 1000;
        t[row[0]] = 'rgba(' + row[1] + ',' + a + ')';
      }
      return t;
    }

    /**
     * 反色面（tooltip / toast）上的文字。
     *
     * 宿主把这两面做成「跟正文相反的深色小面板」，底与字分属两个来源（app.asar 取证）：
     *   [role="tooltip"] { background: var(--dsw-alias-tooltip-bg); color: var(--dsw-alias-tooltip-label) }
     *     ._key_          { background: var(--dsw-alias-tooltip-key-bg) }   ← 同一块底上的快捷键小块
     *   ._toast_          { background: var(--dsw-alias-toast-bg);  color: var(--dsw-alias-toast-label) }
     *   ._toastAction_    { color: var(--dsw-alias-toast-action) }            ← 同一块底上的「撤销」按钮
     *
     * 麻烦在于 themes.mjs 里**底跟底色平移、字却是抄来的**：tooltip-bg 在 ANCHOR_GROUPS
     * 里跟着底色走，tooltip-label 不在任何地板表里（它跟的是底，不是 bg-base）。
     * 于是 9/12 套深色主题把 tooltip 字写成了浅色主题的墨色：
     *   dash/dark #1a1210 on #352b28 = 1.34:1、rose/dark 1.13:1、miami/dark 1.19:1。
     * 键帽更普遍：20/24 套的 tooltip-key-bg 是给浅底配的浅色（1.0–1.3:1）。
     * 浅色主题的 toast 动作则反过来：深字压在反色的深 toast 上（1.17–1.30:1）。
     *
     * 实测来源：2026-12-06 用户报侧栏「归档」图标的提示气泡「文字和底色对比太弱」。
     * 修法不写回 themes.mjs 的九张表 —— 自定义主题会按 base 再抄一遍，抄了就再断；
     * 统一在注入前把这三对钉到与正文同一口径（4.5:1），顺序：
     *   ① 原色已达标 → 一个字节都不动（保住每套主题自己的暖/冷调）
     *   ② 不达标 → 先用该主题的 label-primary（它本来就是「反色面上的字」）
     *   ③ 还不达标 → 保色相抬/压明度，不换成纯白纯黑，免得所有主题的提示都长一个样
     */

    /** 保色相把 fg 调到与 bg 至少 min：1 深底抬亮 / 浅底压暗，二分找最小改动。 */
    function zrLiftInk(fg, bg, min) {
      const hsl = hexHsl(fg);
      const bgLum = zrHexLum(bg);
      if (!hsl || bgLum === null) return null;
      const towardWhite = bgLum < 0.2;
      // 端点方向：抬亮时「原色（偏暗，不达标）→ 白（达标）」；压暗时反过来。
      // 这里踩过一次：初值写反（lo=原色/hi=0）时二分每轮都往更黑走，
      // 结果 tertiary 被推成纯黑 —— 比值达标但三档文字塌成一个色。端点必须落在
      // 「可能不达标的那端 = 原色」和「必然达标的那端 = 黑/白」之间，二分才收敛到最小改动。
      let lo = towardWhite ? hsl[2] : 0;
      let hi = towardWhite ? 1 : hsl[2];
      let best = null;
      for (let i = 0; i < 26; i++) {
        const mid = (lo + hi) / 2;
        const c = hslHex(hsl[0], hsl[1], mid);
        if (zrContrast(c, bg) >= min) {
          best = c;
          if (towardWhite) hi = mid; else lo = mid;
        } else if (towardWhite) lo = mid; else hi = mid;
      }
      return best || (towardWhite ? '#ffffff' : '#000000');
    }

    /**
     * 把 fgKey 调到在 bgKey 上可读。keepHue=true 时先保色相（强调色/动作色用），
     * false 时先借 label-primary（纯文字用）。返回是否改动。
     */
    function zrEnsureInk(t, fgKey, bgKey, min, keepHue) {
      const bg = t[bgKey], fg = t[fgKey];
      if (!bg || !fg) return false;
      const r = zrContrast(fg, bg);
      if (r !== null && r >= min) return false;
      const primary = t['--dsw-alias-label-primary'];
      const primaryOk = primary ? (zrContrast(primary, bg) || 0) >= min : false;
      if (!keepHue && primaryOk) { t[fgKey] = primary; return true; }
      const lifted = zrLiftInk(fg, bg, min);
      if (lifted) { t[fgKey] = lifted; return true; }
      if (primaryOk) { t[fgKey] = primary; return true; }
      return false;
    }

    /**
     * 键帽是「同一块提示底上的小色块」，所以塌了要改**键帽底**、不能改字：
     * 改字会把已经合格的「字对底」再破坏一次（这是第一版实测踩到的坑，浅色主题 6.57 → 1.67）。
     * 方向与字相反：字在键帽上偏亮就把键帽压暗，偏暗就提亮，逐步加码到 4.5。
     */
    function zrEnsureKeycap(t, min) {
      const label = t['--dsw-alias-tooltip-label'];
      const key = t['--dsw-alias-tooltip-key-bg'];
      const bg = t['--dsw-alias-tooltip-bg'];
      if (!label || !key) return false;
      const r = zrContrast(label, key);
      if (r !== null && r >= min) return false;
      const labelLum = zrHexLum(label), keyLum = zrHexLum(key);
      if (labelLum === null || keyLum === null) return false;
      const away = labelLum > keyLum ? '#000000' : '#ffffff';
      for (let w = 0.08; w <= 0.6; w += 0.04) {
        const c = zrMixHex(away, key, w);
        if ((zrContrast(label, c) || 0) >= min) { t['--dsw-alias-tooltip-key-bg'] = c; return true; }
      }
      t['--dsw-alias-tooltip-key-bg'] = zrMixHex(away, bg || key, 0.5);
      return true;
    }

    /**
     * 注入前统一把反色面的字钉到 4.5:1（就地写 tokens）。
     * 三对比宿主真实 CSS 一一对应，顺序也有讲究：先定 tooltip 字，再修键帽（键帽要对着最终的字量）。
     */
    function zrNormalizeInverseSurfaces(t) {
      if (!t || typeof t !== 'object') return t;
      const min = 4.5;
      zrEnsureInk(t, '--dsw-alias-tooltip-label', '--dsw-alias-tooltip-bg', min, false);
      zrEnsureKeycap(t, min);
      zrEnsureInk(t, '--dsw-alias-toast-label', '--dsw-alias-toast-bg', min, false);
      zrEnsureInk(t, '--dsw-alias-toast-action', '--dsw-alias-toast-bg', min, true);
      return t;
    }

    /**
     * 悬停卡（session 预览卡）的三档文字。
     *
     * 宿主用法：`._hovercard_ { background: var(--dsw-alias-hovercard-bg) }` + 三档 `hovercard-label-*`。
     * 这是**普通面**（浅色主题里就是浅卡），不走反色逻辑，所以单独一条。
     *
     * 实测（2026-12-06）：第三档（时间戳/角标）20/24 态不达标，浅色最差 2.77（zhuoer/light
     * #908b83 on #ebe8e3）、深色 3.38；第二档 zhuoer/light 4.46 也差一点。
     * 为什么以前没人发现：悬停卡底不等于 bg-base，旧的地板表只量 bg-base 上的字；
     * 而 hovercard-bg 是浅色主题里最浅的那一档面之一，灰字压上去必掉。
     *
     * 修法：**分档定目标**，都用保色相抬/压明度（keepHue=true），不拿 label-primary 兜底
     * （兜底会让三档塌成同一个字色，层次就没了）：
     *   primary   8 档强对比，原值本来就够，只保证 ≥ 4.5
     *   secondary 目标 5.5 —— 和 tertiary 拉开一档（2026-12-07 用户要求「保住层次」）
     *   tertiary  目标 4.6 —— 过线即可，是「能读但明显更淡」的那一档
     * 只按 4.5 统一处理时，浅色下 secondary 4.46 → 4.52、tertiary 2.77 → 4.52，两档会几乎同色。
     */
    function zrNormalizeHovercardInk(t) {
      if (!t || typeof t !== 'object') return t;
      if (!t['--dsw-alias-hovercard-bg']) return t;
      const TARGET = { primary: 4.5, secondary: 5.5, tertiary: 4.6 };
      for (const level of ['primary', 'secondary', 'tertiary']) {
        zrEnsureInk(t, '--dsw-alias-hovercard-label-' + level, '--dsw-alias-hovercard-bg', TARGET[level], true);
      }
      return t;
    }

    /** hex → WCAG 相对亮度；认不出返回 null。 */
    function zrHexLum(hex) {
      const c = parseHexColor(hex);
      if (!c) return null;
      return 0.2126 * zrLin(c[0]) + 0.7152 * zrLin(c[1]) + 0.0722 * zrLin(c[2]);
    }

    /** 两个亮度 → WCAG 对比度比值。 */
    function zrRatio(a, b) { return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }

    /** 两个颜色 → 对比度；任一认不出返回 null（面板显示「—」，不显示 0）。 */
    function zrContrast(a, b) {
      const la = zrHexLum(a), lb = zrHexLum(b);
      if (la === null || lb === null) return null;
      return zrRatio(la, lb);
    }

    /* ---- HSL 换算（强调色预设与锚点派生共用） ---- */

    /**
     * 主题色温标签（2026-12-02 评审 D5 / 修订 R-09）：给主题卡一句可读的「这套装大概什么感觉」。
     * 从**这套主题自己的品牌色**现算，不维护任何手写元数据——
     * 手写的标签迟早和实际颜色对不上，而 D5 的病根正是「只有诗意名、没有任何可检索的特征」。
     *
     * 为什么用品牌色而不是底色：12 套内置主题的 bg-base 全是近中性灰（实测 chroma < 0.03），
     * 底色的色相没有信息量；这套配色的身份在强调色上。
     * 判据：sat < 0.12 → 中性（neutral）；hue < 90 或 >= 300 → 暖（warm）；其余 → 冷（cool）。
     *
     * **为什么只有色温一个维度**：正文对比度那条实测 12 套全是 ≥ 8.91（自定义主题还被
     * enforceTextFloor 兜在 7:1 以上），标签对谁都是「高对比」——不区分的标签是噪音。
     * 形状档（SHAPES 的 radius 刻度）确实有区分度，但要额外接 SHAPES，且 12 套里有 3 套
     * 没有条目（zhuoer / beacon 等走宿主默认），做出来一半是空的。两者都留给下一轮。
     *
     * 取不到颜色就返回空串——标签是锦上添花，绝不能因为算不出来就让卡片渲染失败。
     * @param {object} tk - 一套主题在某个明暗下的 token 表。
     * @returns {string} 标签 id（'warm' / 'cool' / 'neutral'），算不出返回 ''。
     */
    function zrTempTag(tk) {
      if (!tk || typeof tk !== 'object') return '';
      const hsl = hexHsl(String(tk['--dsw-alias-brand-primary'] || ''));
      if (!hsl) return '';
      const [h, s] = hsl;
      if (s < 0.12) return 'neutral';
      return h < 90 || h >= 300 ? 'warm' : 'cool';
    }

    /** hex → [h, s, l]；认不出返回 null。 */
    function hexHsl(hex) {
      const m = String(hex || '').match(/^#([0-9a-fA-F]{6})$/);
      if (!m) return null;
      const [r, g, b] = [0, 2, 4].map(function (i) { return parseInt(m[1].slice(i, i + 2), 16) / 255; });
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const l = (mx + mn) / 2;
      if (mx === mn) return [0, 0, l];
      const d = mx - mn;
      const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      let h;
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      return [(h * 60) % 360, s, l];
    }

    /** [h, s, l] → '#rrggbb'。 */
    function hslHex(h, s, l) {
      const k = function (n) {
        const m = (n + h / 30) % 12;
        const a = s * Math.min(l, 1 - l);
        const v = l - a * Math.max(-1, Math.min(m - 3, Math.min(9 - m, 1)));
        return Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
      };
      return '#' + k(0) + k(8) + k(4);
    }

    // ---- OKLCH 换算：已评估并否掉，这里不实现 ----
    // 0.7.0 试过把锚点派生从 HSL 换成 OKLCH（HSL 的 L 不是感知亮度，提亮锚点时还会把彩度一起放大：
    // 实测 rose 的三级文字被派生成 #7260f7，对底色只有 3.98:1，破 AA）。全量 1181 个 token 对照下来：
    // text 族修好 12 条 AA，却造成 7 条倒退（beacon/light 5.02 → 3.82），ΔE 最大 30.8。
    // 用 12 换 7 不划算，真正的修法是把那些文字 token 补进 TEXT_FLOOR 地板表。
    // 结论与完整理由写在 12-theme-derive.js 的 shiftMember() 注释里——派生逻辑的真源在那儿。
