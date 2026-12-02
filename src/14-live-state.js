    // #region live-state
    // 状态联动 S1（2026-12-03）：只接「会话是否在跑」一个信号。
    // 设计与取证见 docs/report-state-coupling-2026-12-03.md（§3 可观测面 / §6 三层架构 / §8 门禁）。
    //
    // 读取：会话级插槽 `conversation.input.right` 里的零高度观察者。
    //   为什么用插槽而不是 ctx.sessions：插槽的标准 props 直接给 useSession / sessionId，
    //   一个服务都不用注入（服务缺席会让本插件整块不激活，代价太大）。
    //   为什么不用 MutationObserver 读界面文案：官方 practices 第 9/36 条明确说框架负责订阅、
    //   缓存与发布，插件自己重扫 DOM 是绕过增量机制；既然有快照，就不该刮文案。
    //
    // 写入：presenter 只写 <html data-zr-live> 与（必要时）一个变量。
    //   **绝不调用 applyTokens**：一次 apply 是整表重算 + overrideTokens 全量重注册
    //   （20-tokens.js:1455-1507 那一段），而 running 每轮才变两次——量级差两个数量级。
    //
    // 效果：非玻璃分支的底纹 ::before 在运行中做 3.2s 呼吸（--zr-live-amp 在 0.92~1 之间）。
    //   玻璃分支把图铺在 _frame 的 background 上、不是伪元素，本版不接（报告 §4 / §9）。
    //   呼吸只动自定义属性，不动 opacity 声明本身——所以不必新增 !important（棘轮门保持不变）。
    var ZR_LIVE_SLOT = 'conversation.input.right';
    // @property 注册后自定义属性才可插值；不支持的浏览器退化成「无呼吸」而不是跳变，
    // 因为 initial-value 就是静止值 1。
    // 振幅（low）不写死在这里，由 20-tokens 的 photoDecl 按**素材类型**给：
    //   线稿纹理低到 0.62（近不可见的线需要更大的相对摆幅才看得出来——1.6 级的摆动等于没做）；
    //   照片只到 0.90（照片本身有内容，10% 的明暗起伏已经够明显，再大就晃）。
    var ZR_LIVE_CSS = '@property --zr-live-amp{syntax:"<number>";inherits:false;initial-value:1;}'
      + '@keyframes zr-live-breathe{from{--zr-live-amp:var(--zr-live-amp-low,.92);}to{--zr-live-amp:1;}}';

    /**
     * 纯函数：状态 → 写入物。null 表示删除该键（回到「没有任何联动」）。
     * 单测直接抽这个函数（scripts/test-live-state.mjs），别在别处重算同一套映射。
     * @param {{running?: boolean}|null} state - 只认识 running，其余字段一律忽略。
     * @returns {{attrs: Object, vars: Object}} 属性与自定义变量的写入物。
     */
    function zrLiveOutput(state) {
      var running = !!(state && state.running === true);
      return {
        attrs: { 'data-zr-live': running ? 'run' : null },
        vars: {},
      };
    }

    /**
     * presenter：把写入物落到 <html> 上，幂等，dispose 时逐项还原旧值。
     * 纪律照抄 dsh-liang-skin 的 motion.ts：先存旧值、同值不写、卸载精确回滚。
     * @returns {{set: Function, dispose: Function}} presenter 句柄。
     */
    function zrCreateLivePresenter() {
      var root = document.documentElement;
      var saved = Object.create(null);   // name -> { kind, value, priority? }
      var lastSig = '';
      var disposed = false;
      var remember = function (kind, name) {
        if (saved[name]) return;
        saved[name] = kind === 'attr'
          ? { kind: kind, value: root.getAttribute(name) }
          : { kind: kind, value: root.style.getPropertyValue(name), priority: root.style.getPropertyPriority(name) };
      };
      var write = function (kind, name, value) {
        remember(kind, name);
        if (kind === 'attr') {
          if (value === null) { if (root.hasAttribute(name)) root.removeAttribute(name); }
          else if (root.getAttribute(name) !== value) root.setAttribute(name, value);
          return;
        }
        if (value === null) { if (root.style.getPropertyValue(name) !== '') root.style.removeProperty(name); }
        else if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value);
      };
      return {
        /** 幂等落状态：同一份写入物不重复写 DOM。 */
        set: function (state) {
          if (disposed) return;
          var out = zrLiveOutput(state);
          var sig = JSON.stringify([out.attrs, out.vars]);
          if (sig === lastSig) return;
          lastSig = sig;
          var k;
          for (k in out.attrs) if (Object.prototype.hasOwnProperty.call(out.attrs, k)) write('attr', k, out.attrs[k]);
          for (k in out.vars) if (Object.prototype.hasOwnProperty.call(out.vars, k)) write('var', k, out.vars[k]);
        },
        /** 卸载：把我们改过的属性与变量逐项还原（不是统一删掉——可能本来就有值）。 */
        dispose: function () {
          if (disposed) return;
          disposed = true;
          Object.keys(saved).forEach(function (name) {
            var s = saved[name];
            if (s.kind === 'attr') {
              if (s.value === null) root.removeAttribute(name); else root.setAttribute(name, s.value);
            } else if (s.value === '') root.style.removeProperty(name);
            else root.style.setProperty(name, s.value, s.priority || '');
          });
          saved = Object.create(null);
          lastSig = '';
        },
      };
    }

    /**
     * 挂载观察者。返回 disposer；任何一步失败都降级成「无联动」，不影响主题本体。
     * @param {Object} ctx - Cordis 客户端上下文。
     * @param {Object} ReactLib - 宿主注入的 React 模块。
     * @returns {Function} 卸载函数。
     */
    function zrMountLiveState(ctx, ReactLib) {
      var presenter = zrCreateLivePresenter();
      var h = ReactLib.createElement;
      var useEffect = ReactLib.useEffect;
      // keyframes 是全局的、与选择器无关；绑定选择器的那条规则在 20-tokens 的 bgCssFor 里
      // （只有它知道 innerSel），这里只放 @property 与 keyframes，避免选择器两处维护。
      try {
        var id = STYLE_ID + '-live';
        var el = document.getElementById(id);
        if (!el) {
          el = document.createElement('style');
          el.id = id;
          document.head.appendChild(el);
        }
        if (el.textContent !== ZR_LIVE_CSS) el.textContent = ZR_LIVE_CSS;
      } catch (e) { /* 样式失败 → 没有呼吸，属性照写 */ }

      function LiveObserver(props) {
        var hasHook = typeof props.useSession === 'function';
        var running = false;
        try {
          running = hasHook
            ? props.useSession(function (snap) { return !!(snap && snap.running === true); }) === true
            : false;
        } catch (e) { running = false; }
        // 诊断：真机上要能分清「没挂载 / 挂载了但没有 hook / 挂载且有 hook」三种情形。
        // 没这条属性时，界面没变化到底是哪一步断的，只能靠猜。
        useEffect(function () {
          try { document.documentElement.setAttribute('data-zr-live-hook', hasHook ? '1' : '0'); } catch (e) { /* ignore */ }
        }, []);
        useEffect(function () { presenter.set({ running: running }); });
        useEffect(function () {
          return function () { presenter.set(null); };
        }, []);
        return null;
      }

      try {
        if (!ctx || !ctx.slots || typeof ctx.slots.inject !== 'function') {
          return function () { presenter.dispose(); };
        }
        ctx.slots.inject(ZR_LIVE_SLOT, function () {
          return ctx.slots.register({
            name: ZR_LIVE_SLOT,
            id: 'dsh-zhuoer-theme-live',
            order: 900,
          }, function (props) { return h(LiveObserver, props || {}); });
        });
      } catch (e) {
        try { console.warn('[zhuoer-theme] live observer not mounted:', (e && e.message) || e); } catch (e2) { /* ignore */ }
      }
      return function () { presenter.dispose(); };
    }
