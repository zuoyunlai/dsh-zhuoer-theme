    // ---- 主题速选（Cmd/Ctrl+Shift+K，2026-11-29 批次 D / 评审 S2；2026-11-30 修订 1 换键）----
    //
    // 为什么要有：面板里 20+ 个设置项挤在六段抽屉里，没有搜索、没有快捷键。
    // 全仓原本只有一个 keydown（编辑器抽屉内）。对每天用 4 小时的人，
    // 「换主题」这个最高频动作要点 4–5 次（设置 → 分区 → 卡片）。
    // 速选把它压成一次按键。
    //
    // 键位：Cmd/Ctrl+Shift+K。0.7.x 用的是 Cmd/Ctrl+K，但真机实测那个键
    // **是宿主的「搜索会话」快捷键**（桌面端 session.search = Ctrl+K），
    // 插件抢走后用户搜不了会话。现在换到空闲的 Shift 组合，Cmd/Ctrl+K 归还宿主。
    // 详见 src/17a-shortcut.js。
    //
    // 避让：
    //   - 输入框/可编辑区里不抢（那是用户正在打字）；
    //   - 中文输入法组词中不抢（isComposing）；
    //   - 已经打开时按同一个键是「关闭」而不是「再开一个」。
    //   - Escape 关闭，上下键移动，Enter 选中。
    //
    // 覆盖范围：12 套内置主题 + 自定义主题 + 明暗三态 + 纯配色 + 强调色 + 字号档。
    // 不改任何现有偏好结构 —— 全部走既有的 writePref 通路。

    const ZR_PICK_KEY = 'k';
    // 速选面板的行：每行一个动作。动作类型决定写哪个偏好字段。
    // 纯数据 + 纯函数，好测。
    function zrPickRows(pref) {
      const p = pref || {};
      const customs = Array.isArray(p.customThemes) ? p.customThemes : [];
      // ① 主题（内置）
      const themeRows = THEME_IDS.map((id) => {
        const def = THEMES[id];
        const raw = String((def && def.label) || id);
        const label = raw.charAt(0) === '@' ? t('theme.' + raw.slice(7)) : raw;
        return { kind: 'theme', id: id, label: label, group: 'theme', on: p.theme === id };
      });
      // ② 自定义主题
      const customRows = customs.filter((c) => c && c.id).map((c) => ({ kind: 'theme', id: c.id, label: c.label || c.id, group: 'custom', on: p.theme === c.id }));
      // ③ 明暗三态
      const modeRows = [
        ['light', 'panel.theme.optLight'],
        ['dark', 'panel.theme.optDark'],
        ['auto', 'panel.theme.optAuto'],
      ].map((m) => ({ kind: 'mode', value: m[0], label: t(m[1]), group: 'mode', on: p.mode === m[0] }));
      // ④ 纯配色模式（开关）
      const pureRow = { kind: 'pureColor', value: !p.pureColor, label: t('panel.pure.title'), group: 'toggle', on: p.pureColor === true };
      // ⑤ 字号档
      const fontRows = ZR_FONT_SCALES.map((v) => ({ kind: 'fontScale', value: v, label: t('panel.type.sizeRow') + ' ' + v + '%', group: 'font', on: p.fontScale === v }));
      return [...themeRows, ...customRows, ...modeRows, pureRow, ...fontRows];
    }

    // 速选里的模糊过滤：子序列匹配（按顺序出现即可，不要求连续）。
    // 为什么不用复杂算法：主题名都很短（2–5 个字），子序列匹配已经够用，
    // 而且对中文友好（逐字匹配）。
    function zrPickFilter(rows, query) {
      const q = String(query || '').trim().toLowerCase();
      if (!q) return rows;
      // 子序列匹配：逐字往后找，任一字找不到就淘汰这一行。
      return rows.filter((row) => {
        const hay = String(row.label || '').toLowerCase();
        let pos = 0;
        for (let k = 0; k < q.length; k++) {
          const at = hay.indexOf(q[k], pos);
          if (at < 0) return false;
          pos = at + 1;
        }
        return true;
      });
    }

    // 行 → 偏好补丁（纯函数，好测）。
    // 返回 null 表示这一行不产生偏好变更。
    function zrPickAction(row) {
      if (!row) return null;
      const kind = row.kind;
      if (kind === 'theme') return { theme: row.id };
      // pureColor 只认布尔真（行里的 value 是「切换后的目标值」）；其余按原值写入。
      if (kind === 'pureColor') return { pureColor: row.value === true };
      if (kind === 'mode' || kind === 'fontScale') return { [kind]: row.value };
      return null;
    }
