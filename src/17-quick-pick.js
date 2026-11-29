    // ---- 主题速选（Cmd/Ctrl+K，2026-11-29 批次 D / 评审 S2）----
    //
    // 为什么要有：面板里 20+ 个设置项挤在六段抽屉里，没有搜索、没有快捷键。
    // 全仓原本只有一个 keydown（编辑器抽屉内）。对每天用 4 小时的人，
    // 「换主题」这个最高频动作要点 4–5 次（设置 → 分区 → 卡片）。
    // 速选把它压成一次按键。
    //
    // 为什么不用宿主的 shortcuts 服务：那条路要 ctx.inject(['shortcuts'])，
    // 宿主版本变化时可能拿不到；而且快捷键服务要处理平台差异（primary 修饰键）。
    // 这里直接监听 document 的 keydown —— 插件的编辑器抽屉已经是这个做法（见 22-editor.js），
    // 少一条依赖、少一个静默失效的点。
    //
    // 键位：Cmd+K（macOS）/ Ctrl+K（其它）。避让：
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
      const rows = [];
      const p = pref || {};
      const customs = Array.isArray(p.customThemes) ? p.customThemes : [];
      // ① 主题（内置）
      for (let i = 0; i < THEME_IDS.length; i++) {
        const id = THEME_IDS[i];
        const def = THEMES[id];
        const raw = String((def && def.label) || id);
        const label = raw.charAt(0) === '@' ? t('theme.' + raw.slice(7)) : raw;
        rows.push({ kind: 'theme', id: id, label: label, group: 'theme', on: p.theme === id });
      }
      // ② 自定义主题
      for (let i = 0; i < customs.length; i++) {
        const c = customs[i];
        if (!c || !c.id) continue;
        rows.push({ kind: 'theme', id: c.id, label: c.label || c.id, group: 'custom', on: p.theme === c.id });
      }
      // ③ 明暗三态
      const modes = [['light', 'panel.theme.optLight'], ['dark', 'panel.theme.optDark'], ['auto', 'panel.theme.optAuto']];
      for (let i = 0; i < modes.length; i++) {
        rows.push({ kind: 'mode', value: modes[i][0], label: t(modes[i][1]), group: 'mode', on: p.mode === modes[i][0] });
      }
      // ④ 纯配色模式（开关）
      rows.push({ kind: 'pureColor', value: !p.pureColor, label: t('panel.pure.title'), group: 'toggle', on: p.pureColor === true });
      // ⑤ 字号档
      for (let i = 0; i < ZR_FONT_SCALES.length; i++) {
        const v = ZR_FONT_SCALES[i];
        rows.push({ kind: 'fontScale', value: v, label: t('panel.type.sizeRow') + ' ' + v + '%', group: 'font', on: p.fontScale === v });
      }
      return rows;
    }

    // 速选里的模糊过滤：子序列匹配（按顺序出现即可，不要求连续）。
    // 为什么不用复杂算法：主题名都很短（2–5 个字），子序列匹配已经够用，
    // 而且对中文友好（逐字匹配）。
    function zrPickFilter(rows, query) {
      const q = String(query || '').trim().toLowerCase();
      if (!q) return rows;
      const out = [];
      for (let i = 0; i < rows.length; i++) {
        const hay = String(rows[i].label || '').toLowerCase();
        let pos = 0;
        let ok = true;
        for (let k = 0; k < q.length; k++) {
          const at = hay.indexOf(q[k], pos);
          if (at < 0) { ok = false; break; }
          pos = at + 1;
        }
        if (ok) out.push(rows[i]);
      }
      return out;
    }

    // 行 → 偏好补丁（纯函数，好测）。
    // 返回 null 表示这一行不产生偏好变更。
    function zrPickAction(row) {
      if (!row) return null;
      if (row.kind === 'theme') return { theme: row.id };
      if (row.kind === 'mode') return { mode: row.value };
      if (row.kind === 'pureColor') return { pureColor: row.value === true };
      if (row.kind === 'fontScale') return { fontScale: row.value };
      return null;
    }
