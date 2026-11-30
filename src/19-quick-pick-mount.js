    // ---- 主题速选的挂载（2026-11-29 批次 D / 评审 S2；2026-11-30 修订 1 改走官方快捷键）----
    //
    // 挂在 `shell.overlay`（list 型帧级浮层，右栏导航就挂它）。
    // 为什么用这个槽而不是自己往 body 插节点：宿主管层级与生命周期，
    // 插件不用操心「浮层被谁盖住」「卸载时怎么摘干净」。
    //
    // 快捷键：Cmd/Ctrl+K（桌面端）、Cmd/Ctrl+Alt+K（Web 端）。
    // 0.7.x 用裸 document keydown 监听；2026-11-30 起改为**注册进宿主快捷键服务**
    // （ctx.shortcuts），这样它会出现在「设置 → 通用 → 键盘快捷键」里、可被用户重绑、
    // 并参与官方冲突校验。DOM 监听降级保留：宿主没有该服务时 Cmd/Ctrl+K 仍然可用，
    // 只是不进速查表、不能重绑。两���路径不会同时响应（官方注册成功后立刻摘掉 DOM 监听）。
    //
    // 避让规则（每条都有理由）：
    //   - 输入框/可编辑区里不抢：那是在打字，Cmd+K 在多数编辑器里是别的功能；
    //   - 中文输入法组词中不抢（isComposing）：组词时的按键不是快捷键；
    //   - 已打开时按同一个键是「关闭」：符合「再按一次退出」的直觉。
    function zrMountQuickPick(ctx, ReactLib) {
      const h = ReactLib.createElement;
      const useState = ReactLib.useState;
      const useEffect = ReactLib.useEffect;
      let disposed = false;
      // 浮层是否打开：用一个模块级状态驱动「开/关」。
      // 为什么不用 React state：浮层的开关由键盘事件驱动，而键盘监听在 effect 外；
      // 用模块级 setter + 一个订阅者把变化推给浮层组件，最省事。
      let open = false;
      const subs = new Set();
      const notify = function () { subs.forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } }); };
      const setOpen = function (v) {
        open = v === true;
        notify();
      };
      // 速选的开关动作：官方快捷键与 DOM 兜底监听共用它，保证两条路径语义一致。
      const toggle = function () { setOpen(!open); };

      // ---- 浮层组件（挂进 shell.overlay）----
      function PickOverlay(props) {
        const [on, setOn] = useState(open);
        useEffect(function () {
          const fn = function () { setOn(open); };
          subs.add(fn);
          return function () { subs.delete(fn); };
        }, []);
        // 诊断：把挂载与开合状态写到 html 属性上。
        // 为什么需要它：这个组件「关闭时返回 null」，DOM 里什么都看不到 ——
        // 真机排查时分不清「没挂载」和「挂载了但没打开」。一个属性把两者分开。
        useEffect(function () {
          try { document.documentElement.setAttribute('data-zr-pick-mounted', '1'); } catch (e) { /* ignore */ }
        }, []);
        try {
          document.documentElement.setAttribute('data-zr-pick-open', on ? '1' : '0');
          document.documentElement.setAttribute('data-zr-pick-subs', String(subs.size));
        } catch (e) { /* ignore */ }
        if (!on) return null;
        return h(QuickPick, { onClose: function () { setOpen(false); } });
      }

      // ---- 样式注入（一次性）----
      try {
        const id = STYLE_ID + '-pick';
        let el = document.getElementById(id);
        if (!el) {
          el = document.createElement('style');
          el.id = id;
          document.head.appendChild(el);
        }
        if (el.__zrCss !== ZR_PICK_CSS) {
          el.textContent = ZR_PICK_CSS;
          el.__zrCss = ZR_PICK_CSS;
        }
      } catch (e) { /* 样式失败不影响功能 */ }

      // ---- 槽注册 ----
      try {
        ctx.slots.inject('shell.overlay', function () {
          return ctx.slots.register({
            name: 'shell.overlay',
            id: 'dsh-zhuoer-theme-pick',
            order: 310,
            label: function () { return t('pick.title'); },
          }, function (props) {
            return h(PickOverlay, props || {});
          });
        });
      } catch (e) {
        try { console.warn('[zhuoer-theme] quick pick failed to mount:', (e && e.message) || e); } catch (e2) { /* ignore */ }
      }

      // ---- 快捷键：优先官方服务，DOM 监听降级 ----
      //
      // 两条路径的先后：DOM 监听先装（保证任何时刻按键都有响应），
      // 官方注册成功后**立刻摘掉** DOM 监听（否则同一次按键会被处理两遍：
      // 官方 dispatch 在冒泡阶段、我们的监听在捕获阶段，捕获先到 → 开关被翻两次）。
      // 官方注册失败或服务缺席 → DOM 监听留存。
      //
      // 键位：Cmd/Ctrl+Shift+K（与官方 defaults 一致）。
      // 0.7.x 用的是 Cmd/Ctrl+K，**真机实测它抢走了宿主的「搜索会话」快捷键**
      // （宿主 session.search 在桌面端就是 Ctrl+K；插件在捕获阶段 stopPropagation，
      //  官方在冒泡阶段分发，收不到按键 → 两边都没反应）。所以这里换键，
      // 把 Cmd/Ctrl+K 还给宿主。详见 src/17a-shortcut.js 的说明。
      let domBound = false;
      const onKey = function (ev) {
        try {
          if (!ev || ev.isComposing) return;
          const key = String(ev.key || '').toLowerCase();
          if (key !== ZR_PICK_KEY) return;
          // Cmd（macOS）或 Ctrl（其它）+ Shift。Alt 不参与 —— 加了就容易误触。
          const primary = ev.metaKey || ev.ctrlKey;
          if (!primary || !ev.shiftKey) return;
          if (ev.altKey) return;
          // 可编辑区里不抢（与官方 resolve 里的 zrShortcutShouldYield 同一把尺子）。
          if (zrShortcutShouldYield(ev.target)) return;
          ev.preventDefault();
          ev.stopPropagation();
          toggle();
        } catch (e) { /* ignore */ }
      };
      const bindDom = function () {
        if (domBound) return;
        domBound = true;
        try { document.addEventListener('keydown', onKey, true); } catch (e) { /* ignore */ }
      };
      const unbindDom = function () {
        if (!domBound) return;
        domBound = false;
        try { document.removeEventListener('keydown', onKey, true); } catch (e) { /* ignore */ }
      };
      bindDom();

      // 官方注册：成功 → 撤掉 DOM 兜底；失败 → 保留 DOM。
      let disposeShortcut = null;
      try {
        disposeShortcut = zrRegisterQuickPickShortcut(ctx, toggle, function (ok) {
          if (ok) unbindDom();
        });
      } catch (e) { /* 官方注册失败不影响 DOM 兜底 */ }

      return function () {
        disposed = true;
        unbindDom();
        try { if (disposeShortcut) disposeShortcut(); } catch (e) { /* ignore */ }
        try { subs.clear(); } catch (e) { /* ignore */ }
      };
    }
