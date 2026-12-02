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
      if (!cb) return b;
      if (!ca) return b;
      const t = Math.max(0, Math.min(1, Number(w) || 0));
      return toHexColor([0, 1, 2].map(function (i) { return ca[i] * t + cb[i] * (1 - t); }));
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
      ['error', 'success', 'warn', 'idle', 'done', 'business'].forEach(function (fam) {
        const p = t['--dsw-alias-state-' + fam + '-primary'];
        if (!p) return;
        // tertiary 一律按淡底重建：它是宿主拿来当底的那一级，塌了就是「底和字同色」。
        t['--dsw-alias-state-' + fam + '-tertiary'] = zrMixHex(p, bg, 0.12);
        // secondary **只在它塌成与 primary 同值时**才重建 —— 有些主题本来就写了一张合格的
        // 中间调（如 error 的 #f1d9d4），那些不该被我顺手改掉。
        const sec = t['--dsw-alias-state-' + fam + '-secondary'];
        if (sec && sec.toLowerCase() === p.toLowerCase()) {
          t['--dsw-alias-state-' + fam + '-secondary'] = zrMixHex(p, bg, 0.45);
        }
      });
      // warn-label 是「压在 warn 淡底上的字」，用 primary 原色即可；
      // 但底已经是 12% 淡色，所以这里必须显式写回，别让它继续指向 tertiary。
      const warnP = t['--dsw-alias-state-warn-primary'];
      if (warnP) t['--dsw-alias-state-warn-label'] = warnP;
      const info = t['--dsw-alias-button-info-fill'];
      if (info) t['--dsw-specific-sidebar-nav-item-active-accent'] = zrMixHex(info, bg, 0.14);
      t['--dsw-alias-label-primary-inverted'] = bg;
      return t;
    }

    /** hex → WCAG 相对亮度；认不出返回 null。 */
    function zrHexLum(hex) {
      const c = parseHexColor(hex);
      return c ? 0.2126 * zrLin(c[0]) + 0.7152 * zrLin(c[1]) + 0.0722 * zrLin(c[2]) : null;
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
      const h = hsl[0], s = hsl[1];
      if (s < 0.12) return 'neutral';
      if (h < 90 || h >= 300) return 'warm';
      return 'cool';
    }

    /** hex → [h, s, l]；认不出返回 null。 */
    function hexHsl(hex) {
      const m = String(hex || '').match(/^#([0-9a-fA-F]{6})$/);
      if (!m) return null;
      const v = [0, 2, 4].map(function (i) { return parseInt(m[1].slice(i, i + 2), 16) / 255; });
      const mx = Math.max(v[0], v[1], v[2]), mn = Math.min(v[0], v[1], v[2]);
      const l = (mx + mn) / 2;
      if (mx === mn) return [0, 0, l];
      const d = mx - mn;
      const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      let h;
      if (mx === v[0]) h = (v[1] - v[2]) / d + (v[1] < v[2] ? 6 : 0);
      else if (mx === v[1]) h = (v[2] - v[0]) / d + 2;
      else h = (v[0] - v[1]) / d + 4;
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
