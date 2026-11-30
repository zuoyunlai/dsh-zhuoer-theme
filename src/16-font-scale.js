    // ---- 字号并轨（2026-11-29 真机 P1）----
    //
    // 背景（真机量到的，见 docs/feedback-2026-11-29.md §1 E1–E6）：
    // 宿主有一套**三角色**字号模型 `fontSizes{text, code, terminal}`，
    // 由 ThemePresenter 以 **body 行内样式**写入：
    //   --dsh-content-font-size（text，10–22，默认 14）
    //   --dsh-code-font-size（code，10–16，默认 11）
    //   --dsh-terminal-font-size（terminal，10–20，默认 13）
    // 而插件此前另有三条互不相干的通路：
    //   ① `:root{--dsh-content-font-size:14×k}` —— **完全无效**：
    //      body 行内样式优先级高于 :root 规则，真机读数是 body=14px / html=18px；
    //   ② 改写 `--dsw-font-*` 里的 px（比例式）—— 只覆盖 token 里的字面量；
    //   ③ 用 CSSOM / 静态表把宿主的 px 字号重写成强制优先级覆盖。
    // 结果：插件 5 档与宿主字号设置**各管各的**，同屏出现多套正文尺寸。
    //
    // 新的口径：**宿主的三角色值是真源，插件只做比例缩放**。
    // 缩放后的值写回 body 的**行内样式**（与宿主同一个落点，不与它抢 :root），
    // 于是「插件档位」与「宿主设置」叠加成一条链：
    //   宿主设 16px → 插件 125% → 20px（夹在宿主上限 22 内）
    //   宿主设 16px → 插件 100% → 16px
    // 反过来宿主改字号时，插件必须**重新缩放**——靠订阅 theme/change 重算。
    //
    // 为什么不用 `theme.setFontSize()`：那是宿主写**用户偏好**的通道，
    // 插件替用户改偏好会与宿主设置页互相覆盖（两处都写同一份偏好）。
    // 插件的档位是**视图层**的缩放，不该污染用户偏好。

    // 宿主的三角色规格（app.asar 取证，DSH 0.2.2-rc.5）。
    // 与宿主 FONT_SIZE_SPECS 一致：改动时必须同步宿主的上下限。
    const ZR_FONT_ROLES = ['text', 'code', 'terminal'];
    const ZR_FONT_SPECS = {
      text: { variable: '--dsh-content-font-size', min: 10, max: 22, default: 14 },
      code: { variable: '--dsh-code-font-size', min: 10, max: 16, default: 11 },
      terminal: { variable: '--dsh-terminal-font-size', min: 10, max: 20, default: 13 },
    };

    // 宿主默认字号（宿主没给值时的兜底）。
    const ZR_FONT_DEFAULTS = { text: 14, code: 11, terminal: 13 };

    // 宿主正文角色的「基准」：宿主自己的 delta 是 `calc(var(--dsh-content-font-size) - 14px)`，
    // 即以 14px 为零点。这个常量必须与宿主一致（app.asar: DEFAULT_FONT_SIZE=14）。
    const ZR_FONT_BASE = 14;

    // 插件的档位倍率（pref.fontScale / 100）。
    const ZR_FONT_SCALES = [90, 100, 110, 125, 140];

    // 本页是否**曾经**在 body 上写过缩放后的字号。
    // 为什么需要它（2026-11-29 追问核查后补的真缺陷）：
    //   100% 档的语义是「不接管」—— 宿主 presenter 每次 theme/change 都会把三个变量
    //   写到 body 上，插件**根本不需要帮忙**。如果 100% 档也无条件写一遍「还原值」，
    //   一旦宿主快照读不到（theme 为 null / getTheme 抛错），就会用兜底默认 14/11/13
    //   把用户在宿主里设的 16px 静默覆盖掉 —— 用户的设置没了，而且没有任何提示。
    //   所以：只有「我们自己写过」才谈得上「还原」；从没写过就一个字节都不动。
    let zrFontTakenOver = false;
    function zrFontTakenOverNow() { return zrFontTakenOver; }

    // 读宿主当前的三角色字号。
    // 真源：theme.getTheme().fontSizes（宿主快照里的字段）。
    // 读不到时退回宿主的默认值——宁可少放大，也不要把界面缩到不可读。
    function zrHostFontSizes(theme) {
      const out = {};
      try {
        const snap = theme && typeof theme.getTheme === 'function' ? theme.getTheme() : null;
        const src = snap && snap.fontSizes ? snap.fontSizes : null;
        for (let i = 0; i < ZR_FONT_ROLES.length; i++) {
          const role = ZR_FONT_ROLES[i];
          const spec = ZR_FONT_SPECS[role];
          const v = src ? Number(src[role]) : NaN;
          out[role] = (isFinite(v) && v >= spec.min && v <= spec.max)
            ? Math.round(v)
            : ZR_FONT_DEFAULTS[role];
        }
      } catch (e) {
        for (let i = 0; i < ZR_FONT_ROLES.length; i++) out[ZR_FONT_ROLES[i]] = ZR_FONT_DEFAULTS[ZR_FONT_ROLES[i]];
      }
      return out;
    }

    // 宿主字号是否**真的读到了**（三角色全在合法范围内）。
    // 为什么需要这个判断（2026-11-29 追问核查后补）：
    //   zrHostFontSizes 读不到时会退回默认 14/11/13。这是为了「少放大」的保守兜底，
    //   但如果拿这个兜底值去**写** body，就会把用户在宿主里设的真实字号静默覆盖掉：
    //   用户设 16px、插件读不到快照 → 插件写 14px → 用户的设置没了。
    //   所以「读不到」与「读到了默认值」必须分开：读不到时**宁可不写**。
    function zrHostFontsKnown(theme) {
      try {
        const snap = theme && typeof theme.getTheme === 'function' ? theme.getTheme() : null;
        const src = snap && snap.fontSizes ? snap.fontSizes : null;
        if (!src) return false;
        for (let i = 0; i < ZR_FONT_ROLES.length; i++) {
          const role = ZR_FONT_ROLES[i];
          const spec = ZR_FONT_SPECS[role];
          const v = Number(src[role]);
          if (!isFinite(v) || v < spec.min || v > spec.max) return false;
        }
        return true;
      } catch (e) { return false; }
    }

    // 按插件档位缩放宿主的三角色字号，并夹到宿主允许的范围内。
    // 纯函数：给定宿主字号与倍率，给出缩放后的字号。
    // 为什么夹范围：宿主 text 允许 10–22px。宿主已经设到 22px 时，插件 140% 会算出
    // 30.8px —— 超出宿主上限，写回会被宿主当非法值处理。夹住之后宁可少放大。
    function zrScaleFontSizes(hostSizes, scalePct) {
      const k = (Number(scalePct) || 100) / 100;
      const out = {};
      for (let i = 0; i < ZR_FONT_ROLES.length; i++) {
        const role = ZR_FONT_ROLES[i];
        const spec = ZR_FONT_SPECS[role];
        const base = isFinite(Number(hostSizes && hostSizes[role]))
          ? Number(hostSizes[role])
          : ZR_FONT_DEFAULTS[role];
        const raw = base * k;
        out[role] = Math.max(spec.min, Math.min(spec.max, Math.round(raw)));
      }
      return out;
    }

    // 把缩放后的三角色字号写成 body 的行内样式。
    // 为什么写行内样式而不是 :root：宿主 presenter 也写 body 行内，
    // 同处竞争时**后写者赢**。我们每次 apply 都在宿主之后写，所以最终是我们赢。
    // 为什么不用强制优先级：行内样式本身没有这种写法（要用就得写进样式表，
    // 反而多一条优先级债务）。棘轮门 verify:important 只认 client.js 里的
    // 强制优先级声明计数——这里不新增。
    //
    // ⚠️ terminal 这一条**当前没有消费者**（2026-11-30 真机 + 源码双向核实）：
    //   ① 终端组件的字号读的是**主题快照**，不是 CSS 变量：
    //      dsh-client-ui-sidebar-terminal/src/client/terminal.tsx
    //        const fontSize = theme.fontSizes.terminal
    //        xterm.options.fontSize = fontSize
    //   ② 全包 grep `var(--dsh-terminal-font-size` → **0 命中**，
    //      连宿主自己的 presenter 写它也没有人读（那是宿主的冗余变量）。
    //   所以：**插件的字号档不影响终端**（终端跟的是宿主「设置 → 终端字号」的快照）。
    //   为什么仍然写它：万一宿主后续版本给这个变量加了消费者，写了自动就生效；
    //   不写则要等我们改代码。代价是三个 setProperty，可以忽略。
    //   这条不是「写了没人读所以是 bug」——它是「写了、当前无人读、已在面板文案里
    //   不承诺终端」的已知状态，记录在 docs/feedback-2026-11-30.md 的台账 T7。
    // 返回写入了哪些变量（供自检与测试用）。
    function zrApplyFontSizes(sizes) {
      const written = [];
      try {
        const body = document.body;
        if (!body || !body.style) return written;
        for (let i = 0; i < ZR_FONT_ROLES.length; i++) {
          const role = ZR_FONT_ROLES[i];
          const spec = ZR_FONT_SPECS[role];
          const px = Number(sizes && sizes[role]);
          if (!isFinite(px)) continue;
          body.style.setProperty(spec.variable, px + 'px');
          written.push(spec.variable);
        }
      } catch (e) { /* ignore */ }
      return written;
    }

    // 撤掉我们对 body 行内字号的接管：把三个变量**还原成宿主的原值**。
    // 为什么必须还原：插件卸载 / 档位回到 100% 时，body 上不能留着我们的行内样式——
    // 宿主下一次 presenter 写入会覆盖，但那是「碰巧」；我们主动还原才是确定行为。
    // **调用前提**：调用方已确认「宿主原值读得到」（见 zrHostFontsKnown）。
    // 拿兜底默认值来还原等于覆盖用户设置，所以不读到时改用 zrClearFontSizes。
    function zrRestoreFontSizes(hostSizes) {
      try {
        const body = document.body;
        if (!body || !body.style) return;
        for (let i = 0; i < ZR_FONT_ROLES.length; i++) {
          const role = ZR_FONT_ROLES[i];
          const spec = ZR_FONT_SPECS[role];
          const v = Number(hostSizes && hostSizes[role]);
          body.style.setProperty(spec.variable, (isFinite(v) ? Math.round(v) : ZR_FONT_DEFAULTS[role]) + 'px');
        }
      } catch (e) { /* ignore */ }
    }

    // 摘掉我们在 body 行内写过的字号变量（不是「写一个值」，是「删掉这个声明」）。
    // 为什么要它：宿主原值读不到时，「还原」没有正确答案 ——
    // 写默认值会覆盖用户设置，写当前值等于没做。唯一安全动作是把行内声明删掉：
    // 变量退回样式表/继承，宿主下一次 presenter 写入（每次 theme/change 都会）自然落回真值。
    // 这正是「宁可短暂回到宿主样式，也不写一个可能错的数字」。
    function zrClearFontSizes() {
      try {
        const body = document.body;
        if (!body || !body.style) return;
        for (let i = 0; i < ZR_FONT_ROLES.length; i++) {
          body.style.removeProperty(ZR_FONT_SPECS[ZR_FONT_ROLES[i]].variable);
        }
      } catch (e) { /* ignore */ }
    }

    // ---- markdown 字体 token：把冻结的 delta 还原成 var() 引用 ----
    //
    // 现象（真机 E5）：宿主自己的 markdown 字体 token 是这样定义的
    //   --dsw-font-markdown-base: var(--dsh-content-font-size,14px) / calc(24px + var(--dsh-content-font-delta)) …
    //   --dsw-font-markdown-h1:   700 calc(21px + var(--dsh-content-font-delta)) / calc(30px + var(--dsh-content-font-delta)) …
    // 而 themes.mjs（主题色唯一真源）里存的是**冻结副本**：
    //   14px / calc(24px + calc(14px - 14px)) …
    //   700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) …
    // `calc(14px - 14px)` 恒等于 0 —— 也就是说插件的 markdown 字号**永远不跟随**宿主 delta。
    // 真机对照：宿主把正文角色改成 16px → 气泡 14→16px 跟随，markdown 纹丝不动。
    //
    // 修法：运行时把冻结副本还原成宿主那种 var() 形式。
    // 为什么在运行时做而不在 themes.mjs 里改：themes.mjs 是外部真源（由 Zhuoer 上游整理而来），
    // 改它会让「主题色真源」与上游脱钩；而且还原规则要跟着宿主演进，
    // 放在运行时更好对齐——这里用宿主当前的定义形态作为还原目标。
    //
    // 替换表按**整段**匹配，不做嵌套替换。
    // 为什么：themes.mjs 里的次级字号与次级 delta 是**嵌套**的
    //   min(calc(14px - 1px), max(13px, calc(14px - 2px)))
    //   /calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px))
    // 逐个替换会破坏括号配对（实测：先换 min(...) 会让外层 calc 少一个左括号；
    // 先换外层 calc 又会让内层的 min 留着）。整段匹配没有这个问题。
    // 三条形态来自 themes.mjs 的真实值（12 套主题 × 两态都验过，形态一致）。
    //
    // 纯函数：给定 token 值，返回还原后的值。
    function zrUnfreezeFontDelta(value) {
      let v = String(value == null ? '' : value);
      if (!v) return v;
      // ① 表格那一族：次级字号 + 次级 delta（整段，含中间的 "/calc(22px + …)"）
      v = v.replace(
        /min\(calc\(14px - 1px\), max\(13px, calc\(14px - 2px\)\)\)\/calc\(22px \+ calc\(min\(calc\(14px - 1px\), max\(13px, calc\(14px - 2px\)\)\) - 13px\)\)/g,
        'var(--dsh-content-font-size-secondary,13px)/calc(22px + var(--dsh-content-font-delta-secondary,0px))');
      // ② 主 delta：calc(14px - 14px)
      v = v.replace(/calc\(14px - 14px\)/g, 'var(--dsh-content-font-delta)');
      // ③ 主字号：独立出现的 14px（前面不是 calc( 且后面不是 - ）
      v = v.replace(/(^|[\s\/])14px(?=[\s\/]|$)/g, '$1var(--dsh-content-font-size,14px)');
      return v;
    }

    // 对一组 token 做 markdown 字体解冻。
    // 只动 --dsw-font-markdown-* 与 --dsw-font-markdown 家族：
    // 别的 token 里的 14px 是真值（如 --dsw-font-xxxs-11 的 11px、间距），不能碰。
    function zrUnfreezeFontTokens(tokens) {
      const out = {};
      for (const k of Object.keys(tokens)) {
        if (!/^--dsw-font-markdown/.test(k)) { out[k] = tokens[k]; continue; }
        // *-font-family 那些只有字体族，没有字号，别动。
        if (/-font-family$/.test(k)) { out[k] = tokens[k]; continue; }
        out[k] = zrUnfreezeFontDelta(tokens[k]);
      }
      return out;
    }
