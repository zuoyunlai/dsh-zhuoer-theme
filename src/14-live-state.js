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
    const ZR_LIVE_SLOT = 'conversation.input.right';
    // @property 注册后自定义属性才可插值；不支持的浏览器退化成「无呼吸」而不是跳变，
    // 因为 initial-value 就是静止值 1。
    // 振幅（low）不写死在这里，由 20-tokens 的 photoDecl 按**素材类型**给：
    //   线稿纹理低到 0.62（近不可见的线需要更大的相对摆幅才看得出来——1.6 级的摆动等于没做）；
    //   照片只到 0.90（照片本身有内容，10% 的明暗起伏已经够明显，再大就晃）。
    const ZR_LIVE_CSS = '@property --zr-live-amp{syntax:"<number>";inherits:false;initial-value:1;}'
      + '@keyframes zr-live-breathe{from{--zr-live-amp:var(--zr-live-amp-low,.92);}to{--zr-live-amp:1;}}'
      + '@keyframes zr-queue-pulse{0%,100%{background-size:32px 2px;}50%{background-size:120px 2px;}}'
      // 状态点（S3）：权限危险档 / 上下文将满时进工具行。
      // 6px、不参与布局（pointer-events:none），颜色跟随宿主语义色。
      + '.zp-live-dot{display:inline-block;width:6px;height:6px;border-radius:50%;margin:0 6px;'
      + 'vertical-align:middle;pointer-events:none;background:var(--zr-live-dot,var(--dsw-alias-state-warn-primary));'
      + 'box-shadow:0 0 0 1px color-mix(in srgb,var(--zr-live-dot,var(--dsw-alias-state-warn-primary)) 40%,transparent);}'
      // 权限四档 → 只改**边框色**（不碰底色：加底色会让输入框显厚重，真机反馈）。
      // 宿主 composer 卡片的本体边框是 0，可见的边是 box-shadow 的 elevation 描边；
      // 所以这里用 outline（不参与布局、不替换 elevation 阴影），offset -1px 画在内侧。
      // 选择器用宿主已登记的 `_card` 片段；workspace-write（正常）不给规则，保持原样。
      // 颜色取语义 token：read=绿 / auto=琥珀 / full=红。
      + 'html[data-zr-perm="read"] [data-composer-seat] [class*="_card"]{outline:1px solid color-mix(in srgb,var(--dsw-alias-state-success-primary) 70%,transparent);outline-offset:-1px;}'
      + 'html[data-zr-perm="auto"] [data-composer-seat] [class*="_card"]{outline:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 70%,transparent);outline-offset:-1px;}'
      + 'html[data-zr-perm="full"] [data-composer-seat] [class*="_card"]{outline:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 70%,transparent);outline-offset:-1px;}'
      // 队列 / 待答：卡片**内部**一段短横线，而不是上沿的 1px。
      // 为什么改：背景绘制区从 padding box 顶端开始，而宿主卡片 border:0 ——
      // 那条"上沿发丝线"实际就压在权限描边下面，两者重合，看不出来（真机反馈）。
      // 为什么不用 ::after：宿主给这张卡（_card + _cardWorkspaceTrigger）已经挂了 ::after
      // （inset:0 的装饰层），借同一个伪元素会把它顶掉。改用背景图定位：只画 64×2px 一段，
      // 位置 (16,10)，其余透明，不碰伪元素、不碰布局。
      // 待答（userQuestions.active 非空）也画这条线：同一个「轮到你了」视觉通道。
      + 'html[data-zr-queue="1"] [data-composer-seat] [class*="_card"],html[data-zr-attn="ask"] [data-composer-seat] [class*="_card"]{'
      + 'background-image:linear-gradient(90deg,color-mix(in srgb,var(--dsw-alias-brand-primary) 60%,transparent),color-mix(in srgb,var(--dsw-alias-brand-primary) 60%,transparent));'
      + 'background-size:64px 2px;background-position:16px 10px;background-repeat:no-repeat;}'
      // 注意力仲裁：队列线只在它是当前主焦点（data-zr-attn="queue"）时才呼吸；
      // 更高级的信号（断线 / 待答 / 危险权限 / 上下文压力）在场时它退成静态短线，不同时抢注意力。
      + 'html[data-zr-queue="1"][data-zr-attn="queue"] [data-composer-seat] [class*="_card"]{'
      + 'animation:zr-queue-pulse 2.4s ease-in-out infinite;}'
      // 等你回应（data-zr-attn="ask"）：同一条短线以同一节奏呼吸，直到 userQuestions.active 清空；
      // 不因聚焦输入框而收束——在输入框里打字不等于已经回答了问题。
      + 'html[data-zr-attn="ask"] [data-composer-seat] [class*="_card"]{'
      + 'animation:zr-queue-pulse 2.4s ease-in-out infinite;}'
      // focus-within 收束：队列是主焦点且用户已经聚焦输入框（看到了），提示性动效停掉，静态短线还在。
      + 'html[data-zr-queue="1"][data-zr-attn="queue"] [data-composer-seat]:focus-within [class*="_card"]{animation:none;background-size:64px 2px;}'
      // 减少动态效果：全局兜底只是把动画压到 1ms/1 次，会停在关键帧末端（32px）。
      // 这里显式静态化到基准宽度 64px —— 提示还在，但不"跳"。
      + '@media (prefers-reduced-motion: reduce){html[data-zr-queue="1"][data-zr-attn="queue"] [data-composer-seat] [class*="_card"],html[data-zr-attn="ask"] [data-composer-seat] [class*="_card"]{animation:none;background-size:64px 2px;}}'
      // 无底图（含纯配色）时没有底纹可呼吸：L1「运行中」由输入框卡片的一圈柔和光环接替。
      // 通道选择（2026-12-30 真机取证）：outline 已被权限 / 断线占用；box-shadow 被宿主
      //   *.GRgSLq_card 的 var(--dsw-elevation-soft) 占用；用卡片的 ::before 画「外阴影环 + 光晕」——
      //   无底色所以不盖字、absolute + inset:0 不参与布局、pointer-events:none 不拦截点击。
      //   宿主 0.4.0-rc.1 的 composer 卡片只用 ::after（cardWorkspaceTrigger 虚线），::before 空闲
      //   （真机 computed content:none，样式表里无 GRgSLq_card::before 规则）。
      //   只在 data-zr-attn="run"（没有更高注意力）时出现；排队 / 待答 / 压力 / 危险权限 / 断线
      //   各有自己的载体，光环让位。复用 zr-live-breathe 的 4.2s 呼吸节奏，作用于 opacity。
      + 'html[data-zr-bg="off"][data-zr-attn="run"] [data-composer-seat] [class*="_card"]::before{'
      + 'content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;'
      + 'box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent),0 0 18px 2px color-mix(in srgb,var(--dsw-alias-brand-primary) 24%,transparent);'
      + 'opacity:var(--zr-live-amp,1);--zr-live-amp-low:0.45;'
      + 'animation:zr-live-breathe 4.2s ease-in-out infinite alternate;}'
      // 减少动态效果：光环停在可读的静态值（60%），不跳也不需要动画。
      + '@media (prefers-reduced-motion: reduce){html[data-zr-bg="off"][data-zr-attn="run"] [data-composer-seat] [class*="_card"]::before{animation:none;opacity:.6;}}'

      // 断线：虚线描边（与权限的实线区分）。放最后，断线优先于权限色。
      + 'html[data-zr-offline="1"] [data-composer-seat] [class*="_card"]{'
      + 'outline:1px dashed color-mix(in srgb,var(--dsw-alias-state-error-primary) 55%,transparent);outline-offset:-1px;}'
      // 项目标签：文字 + 一圈色边框（不带图标）。边框色 = 固定色相往主题文字色混，
      // 亮度因此跟随主题的明暗，浅色/深色都能保持足够对比；色相只负责"是哪个项目"。
      + '.zp-proj-cluster{display:inline-flex;align-items:center;gap:6px;}'
      + '.zp-live-chip{display:inline-flex;align-items:center;padding:1px 6px;border-radius:999px;'
      + 'border:1px solid color-mix(in srgb,var(--dsw-alias-label-tertiary) 45%,transparent);'
      + 'color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:15px;user-select:none;}'
      + '.zp-proj-badge{display:inline-flex;align-items:center;padding:1px 6px;border-radius:999px;'
      + 'border:1px solid color-mix(in oklab,var(--zp-hue,#8a7f6a) 60%,var(--dsw-alias-label-primary));'
      + 'color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:15px;letter-spacing:.02em;'
      + 'user-select:none;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}';

    /**
     * 上下文压力归一：宿主可能给比例、也可能给 {pressureTokens, contextWindow}。
     * 读不懂就返回 null —— 宁可没效果，也不猜量纲把提示打错。
     * @param {unknown} v - `contextPressure` 投影值。
     * @returns {number|null} 0..1，或 null。
     */
    function zrPressureRatio(v) {
      const clamp01 = (n) => Math.max(0, Math.min(1, n));
      if (typeof v === 'number' && isFinite(v)) {
        if (v >= 0 && v <= 1) return v;
        if (v > 1 && v <= 100) return v / 100;
        return null;
      }
      if (!v || typeof v !== 'object') return null;
      if (typeof v.ratio === 'number' && isFinite(v.ratio)) return clamp01(v.ratio);
      const t = v.pressureTokens;
      const w = v.contextWindow;
      if (typeof t === 'number' && typeof w === 'number' && w > 0) return clamp01(t / w);
      return null;
    }

    // 偏好开关（逐项，默认全开）：呼吸 / 权限点 / 上下文压力。
    // presenter 每次落状态都读一次 flags；关掉的那一路写 null —— 面板静态，观察者不卸载。
    let zrLiveApply = null;
    let zrLiveLast = null;
    // 六路开关「全开」的回退值（读不到偏好、或读偏好抛错时用）。
    // zrLiveFlags 原先在两处各写一份同样的字面量，合并到这里；每次返回新对象，与原先逐次新建字面量一致。
    function zrLiveFlagsAll() {
      return { breath: true, perm: true, press: true, project: true, badges: true, queue: true };
    }
    /**
     * 三项独立开关。读不到偏好时全开（等于默认值）。
     * 兼容早期单一 liveState：它为 false 时三项都关。
     * @returns {{breath: boolean, perm: boolean, press: boolean}}
     */
    function zrLiveFlags() {
      try {
        const p = readPref();
        if (!p) return zrLiveFlagsAll();
        const legacy = p.liveState;
        const pick = (v) => (v !== undefined ? v === true : legacy !== false);
        return { breath: pick(p.liveBreath), perm: pick(p.livePermDot), press: pick(p.livePress), project: pick(p.liveProject), badges: pick(p.liveBadges), queue: pick(p.liveQueue) };
      } catch (e) { return zrLiveFlagsAll(); }
    }
    /** 偏好变化后重放一次最后状态（由 30-quicknav 的 listeners 调用）。 */
    function zrLiveRefresh() { if (zrLiveApply) zrLiveApply(zrLiveLast); }

    /**
     * 队列条数：`inbox` 投影按 placement 分组（next-step / queued / steering…），
     * 每组可能是数组也可能是单条。读不懂就返回 0 —— 没提示好过乱提示。
     * @param {unknown} v - `inbox` 投影值。
     * @returns {number} 非负整数。
     */
    function zrInboxCount(v) {
      if (!v) return 0;
      if (Array.isArray(v)) return v.length;
      if (typeof v !== 'object') return 0;
      let n = 0;
      // Object.values 取的是同一组「自有可枚举」值（= 原先 for...in + hasOwnProperty 筛出的那组）；计数与顺序无关。
      for (const a of Object.values(v)) n += Array.isArray(a) ? a.length : (a ? 1 : 0);
      return n;
    }

    /**
     * 待回答的问题数：`userQuestions` 投影的 `active` 数组长度（可回答的提问）。
     * 读不懂就返回 0 —— 没提示好过把「不知道」当成「等你回应」。
     * @param {unknown} v - `userQuestions` 投影值（{ active, settled }）。
     * @returns {number} 非负整数。
     */
    function zrPendingQuestionCount(v) {
      if (!v || typeof v !== 'object') return 0;
      return Array.isArray(v.active) ? v.active.length : 0;
    }

    /**
     * 项目哈希：cwd 规范化后算 32 位 FNV-1a。只用来分形状槽，**不回写、不入日志**。
     * Windows 路径不区分大小写，统一小写；去掉尾部斜杠，否则同一项目会长不一样。
     * @param {string} cwd - 会话工作目录。
     * @returns {number} 无符号 32 位。
     */
    function zrProjectHash(cwd) {
      let s = String(cwd || '').trim().replace(/\\/g, '/').replace(/\/+$/, '');
      if (/^[A-Za-z]:\//.test(s)) s = s.toLowerCase();
      let h = 0x811c9dc5;
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      return h >>> 0;
    }

    /**
     * 项目缩略：目录名里含中文就取第一个汉字；否则取 2 个字符（多词取首字母）。
     * 形状负责「扫一眼」，缩略负责「唯一」——9 个工作区放 12 个形状槽必然撞。
     * @param {string} cwd - 会话工作目录。
     * @returns {string} 1–2 个字符。
     */
    function zrProjectInitials(cwd) {
      const p = String(cwd || '').replace(/[\\/]+$/, '');
      const base = p.split(/[\\/]/).pop() || '';
      if (!base) return '';
      const cjk = base.match(/[\u3400-\u9fff]/);
      if (cjk) return cjk[0];
      const words = base.split(/[\s._-]+/).filter(Boolean);
      if (words.length >= 2) return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
      return base.slice(0, 2).toUpperCase();
    }

    /**
     * 项目色相槽：9 个固定色相，只用于**边框**。与主题 accent 无关——主题换色时标签仍是同一族色，
     * 但亮度由 color-mix 往主题文字色靠，保证浅色/深色两边都够对比。
     * 为什么不用主题 accent：12 套主题 accent 相邻只差 1°，靠它分项目必然撞。
     */
    var ZR_PROJ_HUES = ['#d1495b', '#d97a45', '#c9a227', '#6f9e4f', '#3f9d8f', '#4f86c6', '#7b6cc4', '#b565a7', '#8a7f6a'];

    /**
     * 纯函数：hash → 色相槽下标（0..8）。
     * @param {number} hash - zrProjectHash 的结果。
     * @returns {number} 0..8。
     */
    function zrProjectHueIndex(hash) {
      const n = ZR_PROJ_HUES.length;
      return ((hash >>> 0) % n + n) % n;
    }

    /**
     * 标签文字：优先用**工作区标题**（用户在侧栏看到的名字，比路径友好），
     * 没有标题时退回目录名；两者都没有返回空串。
     * @param {string} title - 工作区标题（可能为空）。
     * @param {string} cwd - 会话工作目录。
     * @returns {string} 展示用项目名。
     */
    function zrProjectLabel(title, cwd) {
      const t = String(title || '').trim();
      if (t) return t;
      const p = String(cwd || '').replace(/[\\/]+$/, '');
      return p.split(/[\\/]/).pop() || '';
    }

    /**
     * 上下文压力档位（带迟滞）。阈值：70% 进 warn、65% 退；85% 进 hi、80% 退。
     * 迟滞防的是压力在阈值附近来回抖动时提示闪个不停；prev 缺省（首帧 / 单测直接调用）按阈值。
     * @param {number} p - 0..1。
     * @param {string} [prevCtx] - 上一份的 data-zr-ctx 值。
     * @returns {string|null} 'ok' | 'warn' | 'hi'；读不懂返回 null。
     */
    function zrCtxLevel(p, prevCtx) {
      if (typeof p !== 'number' || !isFinite(p) || p < 0) return null;
      if (p >= 0.85) return 'hi';
      if (prevCtx === 'hi' && p >= 0.80) return 'hi';
      if (p >= 0.70) return 'warn';
      if ((prevCtx === 'warn' || prevCtx === 'hi') && p >= 0.65) return 'warn';
      return 'ok';
    }

    /**
     * 注意力仲裁：同一时刻只有一个主等级。
     * 优先级：断线 > 等你回应 > 危险权限（auto / full）> 压力高 > 压力轻 > 队列 > 运行；null = 静默。
     * 输入是已按逐项开关过滤后的属性 —— 关掉的那一路不参与仲裁。
     * @param {Object} attrs - 本次写入物的 attrs。
     * @param {Object|null} [state] - 原始状态（只读 `awaiting`）。
     * @returns {string|null} 'offline' | 'ask' | 'perm-danger' | 'ctx-hi' | 'ctx-warn' | 'queue' | 'run' | null。
     */
    function zrAttention(attrs, state) {
      const a = attrs || {};
      if (a['data-zr-offline'] === '1') return 'offline';
      if (state && state.awaiting === true) return 'ask';
      const perm = a['data-zr-perm'];
      if (perm === 'auto' || perm === 'full') return 'perm-danger';
      const ctx = a['data-zr-ctx'];
      if (ctx === 'hi') return 'ctx-hi';
      if (ctx === 'warn') return 'ctx-warn';
      if (a['data-zr-queue'] === '1') return 'queue';
      if (a['data-zr-live'] === 'run') return 'run';
      return null;
    }

    /**
     * 纯函数：状态 → 写入物。null 表示删除该键（回到「没有任何联动」）。
     * 单测直接抽这个函数（scripts/test-live-state.mjs），别在别处重算同一套映射。
     * 只认识白名单字段，其余一律忽略——快照会有几十个字段，多一个不该改变结果。
     * @param {Object|null} state
     * @param {boolean} [state.running] - 会话是否在跑。
     * @param {string} [state.permission] - 权限预设 id（`permissions` 投影的 currentValue）。
     * @param {boolean} [state.offline] - 连接是否断开。
     * @param {number} [state.pressure] - 上下文压力 0..1（已归一）。
     * @param {boolean} [state.awaiting] - 有 `userQuestions.active` 的提问等你回应。
     * @param {{breath?: boolean, perm?: boolean, press?: boolean, queue?: boolean}} [flags] - 逐项开关，缺省全开。
     * @param {{attrs?: Object}} [prev] - 上一份写入物（迟滞用）；缺省按阈值。
     * @returns {{attrs: Object, vars: Object}} 属性与自定义变量的写入物。
     */
    function zrLiveOutput(state, flags, prev) {
      const f = flags || { breath: true, perm: true, press: true };
      const running = !!(state && state.running === true);
      // 权限：只有整窗级的危险档才提示。`auto` 也算——它的语义就是「不问就动手」。
      const perm = String((state && state.permission) || '');
      // 四档权限，各自一种边框色（宿主 preset id：read-only / workspace-write /
      // danger-full-access / auto）。workspace-write 是「正常」，不描边。
      // 用前缀匹配而不是全等：宿主给 id 加后缀（或改成 danger-full-access-2）时不至于失配。
      // startsWith(x) 与 indexOf(x) === 0 等价。
      const permLevel = !perm ? null
        : perm === 'auto' ? 'auto'
          : perm.startsWith('read') ? 'read'
            : perm.startsWith('danger') ? 'full'
              : perm.startsWith('workspace') ? 'write'
                : 'ok';
      // 上下文压力：70% 起线性压暗底纹，最多压 6%；0.85 以上再加深到 10%。
      // 只吃 0..1；读不到或不是数字就不写，宁可没效果也不猜量纲。
      // 档位走 zrCtxLevel 的迟滞：上一档从 presenter 传回的 attrs 取，直接调用时按阈值。
      const p = state && typeof state.pressure === 'number' && isFinite(state.pressure) ? state.pressure : -1;
      const prevCtx = prev && prev.attrs ? prev.attrs['data-zr-ctx'] : undefined;
      const ctxLevel = (f.press !== false && p >= 0) ? zrCtxLevel(p, prevCtx) : null;
      let dim = 0;
      if (ctxLevel === 'warn' || ctxLevel === 'hi') dim = Math.min(0.10, 0.06 + Math.max(0, p - 0.85) * 0.27);
      if (state && state.offline === true) dim = Math.max(dim, 0.10);
      const off = !!(state && state.offline === true);
      // 队列：有排队/转向中的消息时给输入框上沿一条 1px 品牌色发丝线。
      // 归在「运行态呼吸」那个开关下——两者是同一类「有活动」信号，不为它单独加一个开关。
      const queued = !!(state && zrInboxCount(state.inbox) > 0);
      const attrs = {
        'data-zr-live': (f.breath !== false && running) ? 'run' : null,
        'data-zr-queue': (f.queue !== false && queued) ? '1' : null,
        'data-zr-perm': f.perm !== false ? permLevel : null,
        'data-zr-offline': off ? '1' : null,
        'data-zr-ctx': ctxLevel,
        'data-zr-plan': (f.badges !== false && state && state.plan === true) ? '1' : null,
        'data-zr-goal': (f.badges !== false && state && state.goal === true) ? '1' : null,
        'data-zr-team': (f.badges !== false && state && state.team === true) ? '1' : null,
      };
      attrs['data-zr-attn'] = zrAttention(attrs, state);
      return {
        attrs,
        vars: { '--zr-live-press': (f.press !== false && dim > 0) ? dim.toFixed(3) : null },
      };
    }

    /**
     * presenter：把写入物落到 <html> 上，幂等，dispose 时逐项还原旧值。
     * 纪律照抄 dsh-liang-skin 的 motion.ts：先存旧值、同值不写、卸载精确回滚。
     * @returns {{set: Function, dispose: Function}} presenter 句柄。
     */
    function zrCreateLivePresenter() {
      const root = document.documentElement;
      let saved = Object.create(null);   // name -> { kind, value, priority? }
      let lastSig = '';
      let lastAttrs = null;
      let disposed = false;
      const remember = (kind, name) => {
        if (saved[name]) return;
        saved[name] = kind === 'attr'
          ? { kind, value: root.getAttribute(name) }
          : { kind, value: root.style.getPropertyValue(name), priority: root.style.getPropertyPriority(name) };
      };
      const write = (kind, name, value) => {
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
        set(state, flags) {
          if (disposed) return;
          const out = zrLiveOutput(state, flags, lastAttrs ? { attrs: lastAttrs } : undefined);
          const sig = JSON.stringify([out.attrs, out.vars]);
          if (sig === lastSig) return;
          lastSig = sig;
          lastAttrs = out.attrs;
          // attrs / vars 都是字面量对象：Object.keys = 自有可枚举键 = 原先 for...in + hasOwnProperty 筛出的那组，顺序相同。
          for (const k of Object.keys(out.attrs)) write('attr', k, out.attrs[k]);
          for (const k of Object.keys(out.vars)) write('var', k, out.vars[k]);
        },
        /** 卸载：把我们改过的属性与变量逐项还原（不是统一删掉——可能本来就有值）。 */
        dispose() {
          if (disposed) return;
          disposed = true;
          for (const name of Object.keys(saved)) {
            const s = saved[name];
            if (s.kind === 'attr') {
              if (s.value === null) root.removeAttribute(name); else root.setAttribute(name, s.value);
            } else if (s.value === '') root.style.removeProperty(name);
            else root.style.setProperty(name, s.value, s.priority || '');
          }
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
      const presenter = zrCreateLivePresenter();
      // 统一入口：所有状态写入都过这里，顺带把「逐项开关」与「断线」折进来。
      // 断线不是 React state（它来自连接层），所以在这里合并，不参与组件渲染。
      let zrLiveOffline = false;
      const apply = (state) => {
        zrLiveLast = state;
        // { ...state, offline } 等价于原先的 Object.assign({}, state, { offline })：新对象、先抄 state 再覆盖 offline。
        const merged = state ? { ...state, offline: zrLiveOffline }
          : (zrLiveOffline ? { offline: true } : null);
        presenter.set(merged, zrLiveFlags());
      };
      zrLiveApply = apply;
      // 断线：`ctx.connection.state` 是客户端**非 Remote** 的公开面（宿主文档：只有负责恢复的
      // 消费方才直接读它）。拿不到就静默跳过——不影响其余信号。
      //
      // 取值顺序**必须先 ctx.get() 再属性访问**：ctx.<service> 是 Proxy，未 inject 时直接访问会抛，
      // 而 `a || b` 在 a 抛错时根本不会求值 b —— 原来的 `ctx.connection || ctx.get(...)` 让回退
      // 分支成了死代码，断线检测从未生效（审计 2026-12-03 · P2，已用未 inject 的 Proxy 复现）。
      // 与 index.js 的 zrProfileFromContext / zrProfileDirFromContext 保持同一套写法。
      let disposeConn = function () {};
      try {
        let conn = null;
        try { conn = typeof ctx.get === 'function' ? ctx.get('connection') : null; } catch (e) { conn = null; }
        if (!conn) { try { conn = ctx.connection; } catch (e) { conn = null; } }
        const st = conn && conn.state;
        if (st && typeof st.getSnapshot === 'function' && typeof st.subscribe === 'function') {
          const readConn = function () {
            try { zrLiveOffline = st.getSnapshot() !== 'connected'; } catch (e) { zrLiveOffline = false; }
          };
          readConn();
          disposeConn = st.subscribe(function () { readConn(); apply(zrLiveLast); }) || function () {};
        }
      } catch (e) { /* 没有 connection 面 → 断线不联动 */ }
      const { createElement: h, useEffect, useState } = ReactLib;
      // 订阅「开关变化」广播并触发一次重渲染：只做自增，不参与 token 重算。
      // LiveObserver 与 HeaderCluster 原先各写一份完全相同的 effect，合并成这个自定义 hook：
      // 它内部仍只调一次 useEffect，在组件里的调用位置不变，所以 hook 顺序不变。
      function zrUseLiveFlagsTick(tick) {
        useEffect(function () {
          const fn = function () { tick(function (v) { return v + 1; }); };
          listeners.add(fn);
          return function () { listeners.delete(fn); };
        }, []);
      }
      // keyframes 是全局的、与选择器无关；绑定选择器的那条规则在 20-tokens 的 bgCssFor 里
      // （只有它知道 innerSel），这里只放 @property 与 keyframes，避免选择器两处维护。
      try {
        const id = STYLE_ID + '-live';
        let el = document.getElementById(id);
        if (!el) {
          el = document.createElement('style');
          el.id = id;
          document.head.appendChild(el);
        }
        if (el.textContent !== ZR_LIVE_CSS) el.textContent = ZR_LIVE_CSS;
      } catch (e) { /* 样式失败 → 没有呼吸，属性照写 */ }

      function LiveObserver(props) {
        const hasHook = typeof props.useSession === 'function';
        let running = false;
        try {
          running = hasHook
            ? props.useSession(function (snap) { return !!(snap && snap.running === true); }) === true
            : false;
        } catch (e) { running = false; }
        // 投影在插槽标准 props 里；缺失就当作「这个信号不存在」，不是错误。
        // 钩子必须无条件、同序调用，所以先判 存在性（挂载期恒定）再调用。
        const hasProj = typeof props.useProjection === 'function';
        let perm = null;
        let pressure = null;
        let inbox = null;
        let awaiting = false;
        try {
          if (hasProj) {
            const pv = props.useProjection('permissions');
            if (pv && typeof pv === 'object' && typeof pv.currentValue === 'string') perm = pv.currentValue;
            pressure = zrPressureRatio(props.useProjection('contextPressure'));
            inbox = props.useProjection('inbox');
            // 等你回应：宿主 0.4.0 的 userQuestions 投影（{ active, settled }）。
            // 不存在 / 读不懂一律按「没有待答」走，不影响其余信号。
            awaiting = zrPendingQuestionCount(props.useProjection('userQuestions')) > 0;
          }
        } catch (e) { /* 投影不可用 → 只留下 running */ }
        const ctxHi = typeof pressure === 'number' && pressure >= 0.7;
        // 开关变了要**立刻**反映到圆点上：订阅模块级 broadcast（listeners），
        // 只做一次自增触发重渲染，不参与 token 重算。
        const flagsTick = useState(0)[1];
        zrUseLiveFlagsTick(flagsTick);
        const flags = zrLiveFlags();
        // 诊断：真机上要能分清「没挂载 / 挂载了但没有 hook / 挂载且有 hook」三种情形。
        // 没这条属性时，界面没变化到底是哪一步断的，只能靠猜。
        useEffect(function () {
          try { document.documentElement.setAttribute('data-zr-live-hook', hasHook ? '1' : '0'); } catch (e) { /* ignore */ }
        }, []);
        useEffect(function () { apply({ running: running, permission: perm, pressure: pressure, inbox: inbox, awaiting: awaiting }); });
        useEffect(function () {
          return function () { apply(null); };
        }, []);
      // 状态点（S3）：权限改成「输入区底色」后，这里只剩上下文压力一个信号。
      const showCtx = ctxHi && flags.press !== false;
      if (!showCtx) return null;
      const dotColor = 'var(--dsw-alias-state-error-primary)';
      const label = t('panel.live.badgeCtx');
      return h('span', {
          className: 'zp-live-dot',
          role: 'img',
          'aria-label': label,
          title: label,
          style: { '--zr-live-dot': dotColor },
        });
      }

      // 项目标签 + 状态簇（计划 / 目标 / 团队）。
      // 状态簇复用同一个槽：都是「会话级、一眼可见」的信息，不往工具行里挤。
      function HeaderCluster(props) {
        // 开关变化时自增一次触发重渲染（与 LiveObserver 同一个 hook）。
        zrUseLiveFlagsTick(useState(0)[1]);
        const flags = zrLiveFlags();
        // 钩子无条件、同序调用：props 在挂载期稳定，条件调用会改变 hook 顺序。
        const useSessionsFn = typeof props.useSessions === 'function' ? props.useSessions : null;
        const useWorkspacesFn = typeof props.useWorkspaces === 'function' ? props.useWorkspaces : null;
        const useProjectionFn = typeof props.useProjection === 'function' ? props.useProjection : null;
        const useSessionFn = typeof props.useSession === 'function' ? props.useSession : null;
        const row = useSessionsFn && props.sessionId
          ? useSessionsFn(function (s) { return s && s.byId ? s.byId[props.sessionId] : undefined; })
          : undefined;
        const items = useWorkspacesFn && props.sessionId
          ? (useWorkspacesFn(function (s) { return s && s.items ? s.items : null; }) || [])
          : [];
        const planV = useProjectionFn ? useProjectionFn('plan') : undefined;
        const goalV = useProjectionFn ? useProjectionFn('goal') : undefined;
        const teamV = useProjectionFn ? useProjectionFn('agentTeam') : undefined;
        const subOn = useSessionFn ? useSessionFn(function (s) { return !!(s && s.subagent); }) === true : false;

        let project = null;
        if (flags.project !== false) {
          let cwd = (row && row.cwd) || '';
          let wsTitle = '';
          for (let wi = 0; wi < items.length; wi++) {
            const w = items[wi];
            if (w && w.sessionIds && w.sessionIds.includes(props.sessionId)) {
              wsTitle = w.title || '';
              if (!cwd) cwd = w.path || '';
              break;
            }
          }
          const name = zrProjectLabel(wsTitle, cwd) || zrProjectInitials(cwd);
          if (name) {
            project = h('span', {
              className: 'zp-proj-badge',
              title: name,
              'aria-label': name,
              role: 'img',
              style: { '--zp-hue': ZR_PROJ_HUES[zrProjectHueIndex(zrProjectHash(cwd))] },
            }, h('span', { className: 'zp-proj-mono' }, name));
          }
        }
        const chips = [];
        if (flags.badges !== false) {
          // 计划 / 目标：投影有值即视为激活（未加载是 undefined，不等于「关」）。
          if (planV !== undefined && planV !== null) chips.push([t('panel.live.chipPlan'), 'plan']);
          if (goalV !== undefined && goalV !== null) chips.push([t('panel.live.chipGoal'), 'goal']);
          if ((teamV && teamV.enabled === true) || subOn) chips.push([t('panel.live.chipTeam'), 'team']);
        }
        if (project === null && chips.length === 0) return null;
        return h('span', { className: 'zp-proj-cluster' }, project,
          chips.map(([label, kind], idx) => h('span', { key: `zpchip${idx}`, className: 'zp-live-chip', 'data-kind': kind, title: label }, label)));
      }

      // 卸载动作：「槽不可用、直接返回」与「注册成功后返回」两个出口共用同一份（原先两处各写一行）。
      const zrLiveDispose = function () { zrLiveApply = null; try { disposeConn(); } catch (e) { /* ignore */ } presenter.dispose(); };
      try {
        if (!ctx || !ctx.slots || typeof ctx.slots.inject !== 'function') {
          return zrLiveDispose;
        }
        ctx.slots.inject(ZR_LIVE_SLOT, function () {
          return ctx.slots.register({
            name: ZR_LIVE_SLOT,
            id: 'dsh-zhuoer-theme-live',
            order: 900,
          }, function (props) { return h(LiveObserver, props || {}); });
        });
        // 项目徽标走另一个槽：会话标题动作行（session 作用域、list 型）。
        // 单独 inject 的好处是：这个槽在未来宿主里缺席时，只掉徽标，不拖累呼吸。
        ctx.slots.inject('conversation.session.header.actions', function () {
          return ctx.slots.register({
            name: 'conversation.session.header.actions',
            id: 'dsh-zhuoer-theme-proj',
            order: 20,
          }, function (props) { return h(HeaderCluster, props || {}); });
        });
      } catch (e) {
        try { console.warn('[zhuoer-theme] live observer not mounted:', (e && e.message) || e); } catch (e2) { /* ignore */ }
      }
      return zrLiveDispose;
    }
