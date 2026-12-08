    // ---- 主题速选的 UI 与挂载（2026-11-29 批次 D / 评审 S2）----
    //
    // 结构：17-quick-pick.js 给的是纯逻辑（行 / 过滤 / 动作），
    // 这里给的是渲染与挂载。两边分开是为了让逻辑能无头测。
    //
    // 挂载方式：宿主没有全局 overlay 槽，但有 `shell.overlay`（list 型，帧级浮层，
    // 右栏导航就挂在上面）。速选同样挂它 —— 好处是不需要自己往 body 里插节点，
    // 宿主会处理层级与生命周期。
    //
    // 为什么不挂成 settings.section 的一部分：速选要在**任何页面**都能唤起
    // （不进设置页也能用），而 settings.section 只在设置页里渲染。
    //
    // 样式：与面板同一套排版规则（字号 11/12/13、圆角 2/4/8、间距偶数），
    // 颜色全部走 token（零色值）。样式写在 ZR_PICK_CSS 里，与 PANEL_CSS 并列。

    const ZR_PICK_CSS = [
      // 遮罩：固定铺满视口，点击空白关闭。半透明压暗背景，让浮层成为焦点。
      '.zp-pk-mask{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.42);',
      'display:flex;align-items:flex-start;justify-content:center;padding-top:12vh;',
      'font-size:13px;line-height:1.5;}',
      // 面板本体
      '.zp-pk{width:min(520px,92vw);max-height:70vh;display:flex;flex-direction:column;gap:0;',
      'background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);',
      'border-radius:12px;box-shadow:var(--dsw-elevation-prominent,0 16px 48px rgba(0,0,0,.28));overflow:hidden;',
      'color:var(--dsw-alias-label-primary);}',
      // 搜索框
      // 控件边界走 label-tertiary 而不是 border-l1/l2：后两者对底色只有 1.0–1.4:1，
      // 浮层里的搜索框没有底纹可依，边界就是它唯一的「这是个输入框」的信号（1.4.11）。
      '.zp-pk-in{width:100%;border:0;border-bottom:1px solid var(--dsw-alias-label-tertiary);',
      'background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);',
      'font:inherit;font-size:13px;padding:12px 14px;outline:none;}',
      '.zp-pk-in:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px;}',
      '.zp-pk-in::placeholder{color:var(--dsw-alias-label-tertiary);}',
      // 结果列表
      '.zp-pk-list{overflow-y:auto;padding:6px;min-height:0;}',
      '.zp-pk-g{padding:8px 8px 4px;font-size:11px;font-weight:600;',
      'color:var(--dsw-alias-label-tertiary);letter-spacing:.02em;}',
      '.zp-pk-i{display:flex;align-items:center;gap:8px;width:100%;padding:8px 10px;',
      'border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);',
      'font:inherit;font-size:13px;text-align:left;cursor:pointer;}',
      '.zp-pk-i:hover{background:var(--dsw-alias-interactive-bg-hover);}',
      '.zp-pk-i[aria-selected="true"]{background:var(--dsw-alias-interactive-bg-hover-accent);',
      'box-shadow:inset 2px 0 0 var(--dsw-alias-brand-primary);}',
      '.zp-pk-i:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px;}',
      // 当前生效的那一项：右侧一个圆点
      '.zp-pk-on{margin-left:auto;width:6px;height:6px;border-radius:999px;flex:0 0 auto;',
      'background:var(--dsw-alias-brand-primary);}',
      // 底部提示
      '.zp-pk-ft{padding:8px 12px;border-top:1px solid var(--dsw-alias-border-l1);',
      'font-size:11px;color:var(--dsw-alias-label-tertiary);display:flex;gap:12px;flex-wrap:wrap;}',
      '.zp-pk-ft-i{display:inline-flex;align-items:center;gap:4px;}',
      '.zp-pk-ft-t{margin-left:2px;}',
      '.zp-pk-kbd{display:inline-block;padding:0 4px;border:1px solid var(--dsw-alias-border-l2);',
      'border-radius:4px;font-size:11px;line-height:16px;}',
      '.zp-pk-empty{padding:18px 12px;text-align:center;font-size:12px;',
      'color:var(--dsw-alias-label-tertiary);}',
    ].join('');

    // 速选面板组件。
    // props: { onClose }
    function QuickPick(props) {
      const { useState, useEffect, useRef, useMemo } = React;

      const [query, setQuery] = useState('');
      const [sel, setSel] = useState(0);
      const inputRef = useRef(null);
      const listRef = useRef(null);
      const panelRef = useRef(null);
      const closeRef = useRef(null);
      closeRef.current = props && props.onClose;
      // 与编辑器共用同一套模态行为：打开即聚焦、Tab 在面板内循环、Esc 关闭、卸载时归还焦点。
      useModalA11y(panelRef, closeRef, inputRef);

      // 每次打开都重新读一遍偏好：速选是「当前状态」的直接操作面，
      // 打开时必须反映最新值（面板可能已经改过、别的实例也可能改过）。
      const rows = useMemo(() => zrPickFilter(zrPickRows(readPref()), query), [query]);

      useEffect(() => {
        try { if (inputRef.current) inputRef.current.focus(); } catch (e) { /* ignore */ }
      }, []);

      // 选中项变化时把它滚进视野（长列表时尤其重要）。
      useEffect(() => {
        try {
          const el = listRef.current;
          if (!el) return;
          const node = el.querySelector('[aria-selected="true"]');
          if (node && node.scrollIntoView) node.scrollIntoView({ block: 'nearest' });
        } catch (e) { /* ignore */ }
      }, [sel, query]);

      const commit = (row) => {
        if (!row) return;
        const patch = zrPickAction(row);
        if (!patch) return;
        // 全部走既有的 writePref 通路：写盘、推镜像、重算 token 都由它负责。
        try { writePref(patch); } catch (e) { /* ignore */ }
        // **明暗要同时同步给宿主**（2026-11-29 深色态真机验出来的缺陷）。
        // 明暗不是插件自己的概念 —— 宿主「通用设置 → 外观」写的是同一份 preference，
        // 面板里的模式切换就是走 writeHostMode（22-editor.js:1170）。
        // 速选原来只写了插件偏好，于是出现「插件用 dark 的 token、宿主还认为自己处于 light」：
        // 画面是深的，但 html 的 data-ds-theme-source 仍是 light、color-scheme 也是 light，
        // 原生控件（滚动条/表单控件/UA 配色）全按浅色画。真机实测踩到过。
        if (patch.mode !== undefined) {
          try { writeHostMode(patch.mode); } catch (e) { /* ignore */ }
        }
        try { emitChange(); } catch (e) { /* ignore */ }
        try { if (props && props.onClose) props.onClose(); } catch (e) { /* ignore */ }
      };

      const onKeyDown = (ev) => {
        if (ev.key === 'Escape') {
          if (ev.isComposing) return;
          ev.preventDefault();
          try { if (props && props.onClose) props.onClose(); } catch (e) { /* ignore */ }
          return;
        }
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          setSel((v) => (rows.length ? Math.min(rows.length - 1, v + 1) : 0));
          return;
        }
        if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          setSel((v) => (rows.length ? Math.max(0, v - 1) : 0));
          return;
        }
        if (ev.key === 'Enter') {
          ev.preventDefault();
          commit(rows[sel]);
        }
      };

      // 分组标题：只在某组第一项出现时显示。
      let lastGroup = '';
      const items = rows.flatMap((row, i) => {
        const out = [];
        if (row.group !== lastGroup) {
          lastGroup = row.group;
          out.push(h('div', { className: 'zp-pk-g', key: 'g' + i }, zrPickGroupLabel(row.group)));
        }
        out.push(h('button', {
          className: 'zp-pk-i',
          key: 'r' + i,
          type: 'button',
          role: 'option',
          'aria-selected': i === sel ? 'true' : 'false',
          onClick: () => commit(row),
          onMouseEnter: () => setSel(i),
        }, h('span', null, row.label), row.on ? h('span', { className: 'zp-pk-on', 'aria-hidden': 'true' }) : null));
        return out;
      });
      if (!rows.length) {
        items.push(h('div', { className: 'zp-pk-empty', key: 'empty' }, t('pick.empty')));
      }

      return h('div', {
        className: 'zp-pk-mask',
        onMouseDown: (ev) => {
          // 点遮罩关闭；点面板本体不关（mousedown 冒泡到这里时要判断目标）。
          if (ev.target !== ev.currentTarget) return;
          try { if (props && props.onClose) props.onClose(); } catch (e) { /* ignore */ }
        },
      }, h('div', {
        className: 'zp-pk',
        ref: panelRef,
        role: 'dialog',
        'aria-modal': 'true',
        // data-shortcut-modal：官方快捷键服务用它给「当前最上层的模态」命名
        // （context.modal = top.dataset.shortcutModal ?? 'other'）。
        // 缺省时这里是 'other'，而命令的 modals 列表里没有 'other'
        // → 官方在模态打开时**根本不派发**该命令（dispatch 里
        //   `context.modal !== null && !command.modals.includes(context.modal)` → blocked）。
        // 真机实测踩到：第一次 Cmd+Shift+K 打开速选，第二次按不动 —— 因为速选自己是模态。
        // 声明自己的 modal id，并把它写进命令的 modals（见 src/17a-shortcut.js）。
        'data-shortcut-modal': ZR_PICK_MODAL,
        'aria-label': t('pick.title'),
        onKeyDown: onKeyDown,
      },
        h('input', {
          className: 'zp-pk-in',
          ref: inputRef,
          type: 'text',
          value: query,
          placeholder: t('pick.placeholder'),
          'aria-label': t('pick.title'),
          onChange: (ev) => { setQuery(ev.target.value); setSel(0); },
        }),
        h('div', { className: 'zp-pk-list', ref: listRef, role: 'listbox', 'aria-label': t('pick.title') }, items),
        // 底部提示：kbd 是 React 元素，必须作为**数组子节点**传，不能用字符串 + 拼
        // （拼了会渲染成 "[object Object]"，真机实测踩过）。
        h('div', { className: 'zp-pk-ft' },
          h('span', { className: 'zp-pk-ft-i' },
            h('span', { className: 'zp-pk-kbd' }, '↑'),
            h('span', { className: 'zp-pk-kbd' }, '↓'),
            h('span', { className: 'zp-pk-ft-t' }, t('pick.hint.move'))
          ),
          h('span', { className: 'zp-pk-ft-i' },
            h('span', { className: 'zp-pk-kbd' }, 'Enter'),
            h('span', { className: 'zp-pk-ft-t' }, t('pick.hint.pick'))
          ),
          h('span', { className: 'zp-pk-ft-i' },
            h('span', { className: 'zp-pk-kbd' }, 'Esc'),
            h('span', { className: 'zp-pk-ft-t' }, t('pick.hint.close'))
          )
        )
      ));
    }

    // 分组标题的文案。
    function zrPickGroupLabel(group) {
      const key = {
        theme: 'pick.group.theme',
        custom: 'pick.group.custom',
        mode: 'panel.theme.modeRow',
        toggle: 'pick.group.toggle',
        font: 'panel.type.sizeRow',
      }[group];
      // 只认自己这份表里的键：原型上的 toString/constructor 不能被当成分组。
      return typeof key === 'string' ? t(key) : '';
    }
