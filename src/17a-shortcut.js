    // ---- 主题速选的快捷键（2026-11-30 修订 1：迁到官方 ctx.shortcuts）----
    //
    // 为什么改（0.7.x 的做法与它的代价）：
    //   0.7.x 用裸 `document.addEventListener('keydown', onKey, true)` 监听 Cmd/Ctrl+K。
    //   真机实测（2026-11-30）证明它有**两个**问题，第二个比第一个严重：
    //     ① 不进官方速查表、不能重绑、不参与官方冲突校验；
    //     ② **抢走了宿主的「搜索会话」快捷键**。
    //        宿主的 session.search 在桌面端就是 Ctrl+K（真机读 ctx.shortcuts.catalog 实测），
    //        官方分发在**冒泡**阶段（installKeyboard 的 keydown 监听不带 capture），
    //        而插件在**捕获**阶段就 preventDefault + stopPropagation
    //        → 官方收不到这个按键 → 用户按 Ctrl+K 搜不了会话。
    //        真机复验：装着 0.7.x 时按 Ctrl+K，速选与宿主搜索**都没反应**（键被吞掉）。
    //
    // 为什么官方服务在本插件里拿得到：
    //   宿主的 web-app 组合（dsh-web-app/cordis.patch.yml）装配了
    //   `id: shortcuts` → @deepseek-ai/dsh-client-shortcuts，desktop 与 web 都在。
    //   官方自己的插件（如 dsh-client-ui-sidebar-browser）用的就是
    //   `ctx.inject(['shortcuts'], cb)` —— 等服务到位再注册，不把它当硬依赖。
    //   我们照抄这个形状：**服务没来不报错，只是少一条快捷键路径**。
    //
    // 键位为什么是 Ctrl/Cmd+Shift+K（不是 Cmd/Ctrl+K）：
    //   官方快捷键服务对**重叠的默认键位硬失败**——registry.register 抛
    //   `Conflicting shortcut defaults`，该插件条目 failed，真机表现为
    //   **整个应用 boot 失败**（本次修订第一版就踩了：占 KeyK+primary，
    //   宿主 session.search 也占 KeyK+primary → dsh-client-ui-workspace failed → 全站白屏）。
    //   宿主占用表由 scripts/host-shortcut-keys.mjs 枚举 + 真机 catalog 复核：
    //     desktop: KeyK+primary(session.search) / KeyN+primary / KeyO+primary /
    //              KeyT+primary / KeyB+primary+alt / KeyF+primary+alt /
    //              KeyG+primary+alt / KeyO+primary+alt / KeyA+primary+shift /
    //              Slash+primary / Comma+primary
    //     web:     KeyK+primary+alt(session.search) / KeyN+primary+alt / …
    //   `KeyK+primary+shift` 在两端都空闲，且不在官方 reserved 名单
    //   （primary+KeyC/V/X/Z/Y/Q/H/A 才是保留键），web 端
    //   isWebBindingAllowed 也放行「含 primary 且带 shift 的双修饰键」。
    //
    //   Cmd/Ctrl+K 因此**还给宿主**（会话搜索）。用户想用旧键，可以在
    //   「设置 → 通用 → 键盘快捷键」里改——官方会标出与 session.search 冲突，
    //   冲突的绑定不执行，所以机制上不会有人把宿主功能抢回来。
    const ZR_SHORTCUT_ID = 'zhuoer-theme.quickPick';
    // 速选浮层自己的 modal 标识（官方快捷键服务按 data-shortcut-modal 命名模态）。
    // 速选是 role=dialog aria-modal=true 的真模态，所以它打开时官方会把
    // context.modal 设成这个 id；命令必须把自己列进 modals，否则官方在模态里不派发。
    const ZR_PICK_MODAL = 'zhuoer-theme-pick';
    // 官方协议的命令 id 必须匹配 /^[a-z][a-zA-Z0-9-]*(?:\.[a-zA-Z][a-zA-Z0-9]*)+$/u，
    // 即「至少一段点号分隔」——单段 id 会被判非法。
    const ZR_SHORTCUT_DEFAULTS = {
      'desktop:macos': { code: 'KeyK', modifiers: ['primary', 'shift'] },
      'desktop:windows': { code: 'KeyK', modifiers: ['primary', 'shift'] },
      'desktop:linux': { code: 'KeyK', modifiers: ['primary', 'shift'] },
      'web:macos': { code: 'KeyK', modifiers: ['primary', 'shift'] },
      'web:windows': { code: 'KeyK', modifiers: ['primary', 'shift'] },
    };

    /**
     * 速选快捷键的绑定目标是否该让路。
     * 为什么要自己判：官方 dispatch 在桌面端（windows/macos）**忽略 regions**，
     * 有效绑定优先于编辑器——这与旧实现「输入框里不抢」的避让规则相反。
     * 不在这里挡一下，用户在输入框里按 Cmd+K 会突然弹出速选盖住输入。
     *
     * 例外：**速选自己的搜索框**。速选打开时焦点就在那个框里（它在过滤主题名），
     * 而「再按一次同一个键就关闭」是速选一直以来的行为。如果把它一并让路，
     * 用户在速选里按 Cmd+Shift+K 就关不掉它——只能去点遮罩。
     * 所以这里只放行速选自己的框，别的输入框照旧让路。
     *
     * @param target - 事件的原始目标元素。
     * @returns true 表示应当让路（不处理该按键）。
     */
    function zrShortcutShouldYield(target) {
      try {
        if (!target) return false;
        // 速选自己的搜索框：不挡（要能按同键关闭速选）。
        if (target.classList && target.classList.contains('zp-pk-in')) return false;
        const tag = String(target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
        if (target.isContentEditable) return true;
        // 终端（xterm）用一个隐藏 textarea 承接输入，tag 命中 textarea 已经盖住；
        // 这里再兜一层 class 判定，防止宿主换实现后漏网。
        const cls = String(target.className || '');
        if (cls && /xterm/i.test(cls)) return true;
        return false;
      } catch (e) {
        return false;
      }
    }

    /**
     * 把速选快捷键注册进宿主快捷键服务。
     *
     * @param ctx - 客户端上下文。
     * @param onToggle - 触发时的回调（开/关速选）。
     * @param onReady - 官方注册成功后的回调（调用方据此撤掉 DOM 兜底）。
     * @returns 撤销函数；连注册入口都没有时返回 null。
     */
    function zrRegisterQuickPickShortcut(ctx, onToggle, onReady) {
      try {
        if (!ctx || typeof ctx.inject !== 'function') return null;
        // 官方注册的撤销函数。必须在插件卸载时调用，否则命令会留在目录里。
        let off = null;
        ctx.inject(['shortcuts'], function (injected) {
          try {
            const sc = injected && (injected.shortcuts || (typeof injected.get === 'function' ? injected.get('shortcuts') : null));
            if (!sc || typeof sc.register !== 'function') return;
            off = sc.register({
              id: ZR_SHORTCUT_ID,
              label: function () { return t('pick.title'); },
              aliases: ['theme', 'quick pick', 'zhuoer'],
              defaults: ZR_SHORTCUT_DEFAULTS,
              // regions：Web / Linux 端生效（桌面端官方 dispatch 忽略 regions）。
              // 必须含 'editable'：速选打开后焦点就在它自己的搜索框里，
              // 若 regions 只有 'page'，官方在 editable 区域直接 pass —— 命令连
              // resolve 都不会被调用，「再按一次同键关闭速选」就失效了
              // （真机实测：第一次 Ctrl+Shift+K 打开，第二次按不动）。
              // 代价是「输入框里不抢」这条规则要自己在 resolve 里实现 —— 见下。
              regions: ['page', 'editable'],
              // 速选自己是模态：把它列进来，官方才会在「速选已打开」时继续派发本命令，
              // 于是「再按一次同键关闭速选」成立（真机实测：不在列表里时第二次按不动）。
              modals: [ZR_PICK_MODAL],
              resolve: function (context) {
                // 只有速选自己的搜索框可以在输入态被同键关闭；
                // 别的输入框（会话输入、设置表单）照旧让路 —— 用户在打字。
                if (zrShortcutShouldYield(context && context.target)) return { status: 'pass' };
                return {
                  status: 'handled',
                  run: function () { try { onToggle(); } catch (e) { /* ignore */ } },
                };
              },
            });
            try { if (typeof onReady === 'function') onReady(true); } catch (e) { /* ignore */ }
          } catch (e) {
            // 注册失败（id 重复、与既有命令默认键位冲突、键位被保留）——保留 DOM 兜底。
            try { console.warn('[zhuoer-theme] shortcut registration failed, keeping Cmd/Ctrl+Shift+K fallback:', (e && e.message) || e); } catch (e2) { /* ignore */ }
            off = null;
            try { if (typeof onReady === 'function') onReady(false); } catch (e2) { /* ignore */ }
          }
        });
        return function () {
          try { if (off) off(); } catch (e) { /* ignore */ }
          off = null;
        };
      } catch (e) {
        return null;
      }
    }
