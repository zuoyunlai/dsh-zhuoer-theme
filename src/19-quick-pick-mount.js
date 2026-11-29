    // ---- 主题速选的挂载（2026-11-29 批次 D / 评审 S2）----
    //
    // 挂在 `shell.overlay`（list 型帧级浮层，右栏导航就挂它）。
    // 为什么用这个槽而不是自己往 body 插节点：宿主管层级与生命周期，
    // 插件不用操心「浮层被谁盖住」「卸载时怎么摘干净」。
    //
    // 快捷键：Cmd/Ctrl+K。为什么不用宿主的 shortcuts 服务：
    //   那条路要 ctx.inject(['shortcuts'])，宿主版本变化时可能拿不到；
    //   而且快捷键服务要处理平台差异（primary 修饰键）。
    //   这里直接监听 document 的 keydown —— 编辑器抽屉已经是这个做法（见 22-editor.js），
    //   少一条依赖、少一个静默失效的点。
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

      // ---- 快捷键 ----
      const onKey = function (ev) {
        try {
          if (!ev || ev.isComposing) return;
          const key = String(ev.key || '').toLowerCase();
          if (key !== ZR_PICK_KEY) return;
          // Cmd（macOS）或 Ctrl（其它）。Shift/Alt 不参与 —— 加了就容易误触。
          const primary = ev.metaKey || ev.ctrlKey;
          if (!primary || ev.altKey || ev.shiftKey) return;
          // 可编辑区里不抢。
          const el = ev.target;
          if (el) {
            const tag = String(el.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable) return;
          }
          ev.preventDefault();
          ev.stopPropagation();
          setOpen(!open);
        } catch (e) { /* ignore */ }
      };
      try {
        document.addEventListener('keydown', onKey, true);
      } catch (e) { /* ignore */ }

      return function () {
        disposed = true;
        try { document.removeEventListener('keydown', onKey, true); } catch (e) { /* ignore */ }
        try { subs.clear(); } catch (e) { /* ignore */ }
      };
    }
