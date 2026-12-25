    // ---------- 自定义主题编辑器 ----------
    // 浮层只画左侧面板，右半区全透明 + pointer-events:none，
    // 让用户一边调色一边看到真实界面在变 —— 真实界面就是预览，不造假组件。

    // 锚点行：hex 输入框有本地缓冲，才能逐字输入。
    // 之前直接把受控值绑到 draft 且只在 /^#[0-9a-f]{6}$/ 时才提交：
    // 输入中途一律不合法 → 每次按键都被 React 回弹，实际只剩「选中单个字符替换」能用。
    // 逐 token 的人话说明（「这个颜色对应界面哪一处」）。
    // 键是 tok.<去掉前缀的 token 名>；缺键时 zrT 回落键名本身，用它判断「没有说明」——
    // 否则面板上会直接印出 tok.card-fill 这种键名。
    function zrTokenNote(token) {
      const slug = String(token || '').replace('--dsw-alias-', '').replace('--dsw-', '');
      const key = 'tok.' + slug;
      const s = t(key);
      return s === key ? '' : s;
    }

    function AnchorRow(props) {
      const cur = props.value;
      const [text, setText] = useState(cur);
      const [bad, setBad] = useState(false);
      useEffect(function () { setText(cur); setBad(false); }, [cur]);
      const submit = function (raw) {
        const v = String(raw || '').trim();
        const hex = /^#/.test(v) ? v : '#' + v;
        if (/^#[0-9a-fA-F]{6}$/.test(hex)) { setBad(false); props.onChange(hex.toLowerCase()); }
        else setBad(true);
      };
      return h('div', { className: 'zp-ed-item' + (props.dirty ? ' is-dirty' : '') },
        h('div', { className: 'zp-ed-lbl', title: props.anchor }, props.label),
        h('input', {
          type: 'color', className: 'zp-color', value: cur,
          'aria-label': t('panel.ed.pickerAria', { label: props.label }),
          onChange: function (ev) { props.onChange(ev.target.value); },
        }),
        // 默认值一直可见：实线方块是当前值，旁边虚线方块是克隆主题的默认值。
        // 改了哪一行，不用展开/悬浮就能同时看到两个状态。
        h('span', {
          className: 'zp-ed-def',
          style: { background: props.defaultValue || 'transparent' },
          title: t('panel.ed.defaultAria', { hex: props.defaultValue || '' }),
        }),
        h('input', {
          type: 'text', className: 'zp-txt zp-ed-hex', value: text, maxLength: 7,
          spellCheck: false, 'aria-label': t('panel.ed.hexAria', { label: props.label }),
          'aria-invalid': bad ? 'true' : 'false',
          onChange: function (ev) { setText(ev.target.value); submit(ev.target.value); },
          onBlur: function () { submit(text); if (!/^#[0-9a-fA-F]{6}$/.test(text)) setText(cur); },
        }),
        props.ratio == null
          ? h('span', { className: 'zp-ed-ratio' }, '')
          : h('span', { className: 'zp-ed-ratio' + (props.low ? ' is-low' : ''), 'aria-live': 'polite' },
              props.ratio.toFixed(1) + ':1' + (props.low ? t('panel.ed.low') : '')),
        h('button', {
          type: 'button', className: 'zp-ed-reset', disabled: !props.dirty,
          'aria-label': t('panel.ed.resetAria', { label: props.label }),
          title: props.dirty ? t('panel.ed.resetTitleDirty') : t('panel.ed.resetTitleClean'),
          onClick: function () { if (props.dirty) props.onChange(''); },
        }, '↺'),
        // 说明单独占一整行（grid-column:1/-1）：名字那一列只有 6.8em，
        // 塞进去会把一句话挤成竖排。
        props.note ? h('div', { className: 'zp-ed-note' }, props.note) : null
      );
    }

    // 弹层通用可访问性：打开即聚焦、Tab 在面板内循环、Escape 关闭、关闭后把焦点还给打开它的元素。
    // 编辑器先有这套行为，JSON 弹层漏了 —— 现在两者共用同一份实现。
    // requestClose 用 ref 传：它每次渲染都是新闭包，塞进 [] 依赖会拿到过期版本。
    function useModalA11y(panelRef, requestCloseRef, initialFocusRef) {
      useEffect(function () {
        const prev = document.activeElement;
        const el = panelRef.current;
        try {
          if (initialFocusRef && initialFocusRef.current) initialFocusRef.current.focus();
          else if (el) {
            const first = el.querySelector('button, input, select, textarea');
            if (first) first.focus();
          }
        } catch (e) { /* ignore */ }
        const onKey = function (ev) {
          // 中文输入法组词时按 Esc 是「取消候选词」，不能当成关闭弹层。
          if (ev.key === 'Escape') {
            if (ev.isComposing) return;
            ev.preventDefault(); ev.stopPropagation();
            try { if (requestCloseRef && requestCloseRef.current) requestCloseRef.current(); } catch (e) { /* ignore */ }
            return;
          }
          if (ev.key !== 'Tab' || !el) return;
          // 焦点被点到面板外（穿透区）时，Tab 直接回收进面板，别在背景里游走。
          if (!el.contains(document.activeElement)) {
            const firstIn = el.querySelector('button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
            if (firstIn) { ev.preventDefault(); firstIn.focus(); }
            return;
          }
          const nodes = Array.prototype.slice.call(el.querySelectorAll('button, input, select, textarea, [tabindex]:not([tabindex="-1"])'))
            .filter(function (n) { return !n.disabled && n.offsetParent !== null; });
          if (!nodes.length) return;
          const first = nodes[0];
          const last = nodes[nodes.length - 1];
          if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
          else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
        };
        document.addEventListener('keydown', onKey, true);
        return function () {
          document.removeEventListener('keydown', onKey, true);
          try { if (prev && prev.focus) prev.focus(); } catch (e) { /* ignore */ }
        };
      }, []);
    }

    // 8 个锚点按 5 个语义带呈现：带是给人读的分组，不是新的数据层。
    // 顺序照着「先底子、后字、再线、品牌、最后语义」的调色直觉。
    const ANCHOR_BANDS = [
      { key: 'base', groups: ['bg'] },
      { key: 'text', groups: ['text'] },
      { key: 'line', groups: ['border'] },
      { key: 'brand', groups: ['brand', 'brand2'] },
      { key: 'semantic', groups: ['danger', 'warn', 'success'] },
    ];

    function ThemeEditor(props) {
      const [draft, setDraft] = useState(function () { return JSON.parse(JSON.stringify(props.spec)); });
      // 与面板共用同一个选项源（分组见 21-panel.js 的 zrFontChoices）
      const fontSets = zrFontChoices();
      // 模态语义（打开聚焦 / Tab 环 / Esc / 焦点归还）由 useModalA11y 统一提供，
      // 第三个参数是「打开时要聚焦的元素」——这里给名称输入框，而不是 DOM 第一个 button（× ）。
      const panelRef = useRef(null);
      const nameRef = useRef(null);
      const requestCloseRef = useRef(null);
      // 编辑器宽度：首帧从偏好读一次，之后只认 setEdW 写进 ref 的值。
      // 原来每次重渲染（拖锚点 / 调滑块）都要 JSON.parse 整份偏好（审计 R5）。
      const edWidthRef = useRef(0);
      if (!edWidthRef.current) edWidthRef.current = zrClampEdW(readPref().editorWidth);
      useModalA11y(panelRef, requestCloseRef, nameRef);
      // 默认打开浅色：自定义主题的主体就是浅色锚点，深色由 autoDark 反推。
      // 从深色开始会让用户误以为"改浅色没反应"（其实是被反推覆盖了）。
      // 例外：自带 dark 表（autoDark=false）的主题跟随宿主当前明暗打开，
      // 这样试样和右侧真实界面是同一态；autoDark 主题仍从浅色（源锚点）开始。
      const [editScheme, setEditScheme] = useState(function () {
        const spec = props.spec || {};
        const hasDark = spec.autoDark === false && spec.dark && Object.keys(spec.dark).length;
        return hasDark && props.scheme === 'dark' ? 'dark' : 'light';
      });
      // 未保存改动与「放弃确认」：× / Esc / 取消 三条路径都会丢弃 draft，
      // 以前它们直接 onClose，调色 20 分钟误按一次就全没，且没有任何提示。
      const [dirty, setDirty] = useState(false);
      // 「高级」抽屉：把 8 组锚点背后的 156 个 token 暴露出来，逐个可改。
      const [advOpen, setAdvOpen] = useState(false);
      const [advGroup, setAdvGroup] = useState({});
      const [confirmDiscard, setConfirmDiscard] = useState(false);
      // 撤销栈：只存草稿快照，不碰已保存的主题。最多 30 步，够覆盖一次连续微调。
      const [history, setHistory] = useState([]);
      // AI 与取色是「先给一组起点」的次要入口，默认收起，不抢锚点的注意力。
      const [toolsOpen, setToolsOpen] = useState(false);
      // 显示「这一套实际算出来的值」而不是 base 主题原值：
      // autoDark 时深色格子里显示的就是反推结果，用户可以直接在它基础上调。
      const baseTokens = React.useMemo(function () { return buildCustomTokens(draft, editScheme); }, [draft, editScheme]);
      // 当前明暗的「默认值」= 把当前明暗的覆盖清空后再算一遍。
      // 这样 autoDark 的深色默认值也是真实反推值，而不是 base 主题的深色原值。
      const defaultTokens = React.useMemo(function () {
        const clean = JSON.parse(JSON.stringify(draft));
        clean[editScheme] = {};
        return buildCustomTokens(clean, editScheme);
      }, [draft, editScheme]);
      const specVars = specimenVars(baseTokens);
      const bg = (draft.bg && typeof draft.bg === 'object')
        ? draft.bg
        : { source: '', key: '', opacity: null, style: '' };
      const setBg = function (patch) {
        // 以「此刻」的草稿为底：底图上传是异步的，闭包里那份几秒前的 draft
        // 会把用户期间改过的锚点/不透明度整体覆盖回旧值。
        const n = JSON.parse(JSON.stringify(draftRef.current));
        n.bg = { source: '', key: '', opacity: null, style: '', ...(n.bg || {}), ...patch };
        commit(n);
      };
      // slot: 'key'（深色/主图）或 'keyLight'（浅色，可选）。
      // 两个槽各存一张 IDB 图、各带自己的 kind（kindLight 标浅色那张的类型）：
      // 照片不能反相，所以「浅色拿深色那张临时反相」这条路对照片永远不成立（见 zrPickBgUrl）。
      const handleBgFile = function (ev, slot) {
        const file = ev.target.files && ev.target.files[0];
        try { ev.target.value = ''; } catch (e) { /* ignore */ }
        if (!file) return;
        if (file.size > IMG_MAX_BYTES) {
          // 以前这里只 console.warn：用户选了张 4 MB 的图，界面毫无反应，
          // 只会以为「这个功能坏了」。与另外两处入口统一成同一条提示。
          try { window.alert(t('panel.alert.imgMax')); } catch (e) { /* ignore */ }
          return;
        }
        const reader = new FileReader();
        reader.onload = function () {
          const rawUrl = String(reader.result || '');
          if (rawUrl.indexOf('data:image/') !== 0) return;
          // ★ 2026-11-30：**按素材类型判 kind，不能一律当照片**。
          // 以前这里写死 `kind: 'photo'`，于是用「选择图片」传进来的**矢量线稿 SVG** 也被判成照片，
          // 而照片那条路径会给侧栏加 5px 高斯磨砂（「只对照片开，纹理糊了看不出」）——
          // 用户看到的正是「侧栏有底纹，但特别模糊」。
          // 真机对照：同一张饕餮纹 SVG，走对话生成（kind='texture'）侧栏清晰；
          // 走编辑器上传（kind='photo'）侧栏糊掉。判据与单测见 zrKindForDataUrl（20-tokens.js）。
          const kind = zrKindForDataUrl(rawUrl);
          const key = 'img_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          // 同一个槽位只认最后一次上传：两次上传都成功、后完成的反而更旧时，
          // 「后到者赢」会把用户最新的那张删掉。
          const slotKey = slot === 'keyLight' ? 'keyLight' : 'key';
          const req = ++bgReqRef.current[slotKey];
          // 位图先降采样 + 重编码（2560 边 / WebP 0.92），SVG 原样保留。
          // 为什么现在做：原先原样入库，3 MiB 的照片进 IDB 还是 3 MiB，
          // 而玻璃模式下这张图会被写进注入 CSS 约 19 份（审计 2026-11-30 · P1-2）。
          // 降采样失败就退回原图 —— 宁可多占一点体积，也不让图丢了。
          zrDownscaleImage(rawUrl, 2560).then(function (smallUrl) {
            const url = smallUrl || rawUrl;
            return idbPut(key, url).then(function () {
              if (bgReqRef.current[slotKey] !== req) {
                // 已经有更新的一次上传：这张不采用，顺手清掉刚写进去的字节。
                try { idbDelete(key).then(function () { imageCache.delete(key); zrBgRevoke(key); }).catch(function () { /* ignore */ }); } catch (e) { /* ignore */ }
                return;
              }
              // 缓存里放短地址（blob:），库里仍存 data URL（导出/备份/迁移零风险）。
              // 用**入库的这份**（可能是降采样后的）建地址，否则缓存与库里的字节会不一致。
              zrBgCacheSet(key, url);
              // A2：再传一份到服务端（~/.dsh/dsh-zhuoer-theme/user-images/）。
              // 为什么：底图字节只在浏览器的 IndexedDB 里的话，换 origin 就只剩 key 没了字节。
              // **不阻塞**：传失败只记一笔，主题照常按本地那份工作（失败也不该让图消失）。
              try {
                zrPushUserImage(key, url).then(function (ok) {
                  // 诊断用英文：这条只出现在 DevTools 里，没有本地化需求，
                  // 而中文文案会撞 i18n 棘轮门（界面文案才该进 I18N）。
                  if (!ok) { try { console.warn('[zhuoer-theme] background upload to server failed (local copy still works)'); } catch (e) { /* ignore */ } }
                });
              } catch (e) { /* ignore */ }
              // 换图即回收：不删旧键的话，每换一次就在 IDB 里多压一张图。
              // （服务端那份由「恢复默认设置」整体清，不逐张删 —— 那是它的语义。）
              // 旧键按**此刻**的草稿算：上传期间用户可能已经改过底图。
              const cur = (draftRef.current && draftRef.current.bg) || {};
              const prevKey = slotKey === 'keyLight' ? cur.keyLight : cur.key;
              if (prevKey && prevKey !== key) {
                try { idbDelete(prevKey).then(function () { imageCache.delete(prevKey); zrBgRevoke(prevKey); }).catch(function () { /* ignore */ }); } catch (e) { /* ignore */ }
              }
              if (slotKey === 'keyLight') {
                // 只动浅色槽：深色那张、以及深色槽的类型都不碰。
                setBg({ keyLight: key, kindLight: kind });
              } else {
                // 换主图：若浅色槽**明确是照片**就留着（两张照片是一对，用户就是想要两态）；
                // 否则清掉——老数据里那槽可能是一张纸纹，留着就会在浅色模式里顶掉用户刚传的照片。
                const keepLight = cur.kindLight === 'photo' && cur.keyLight;
                const staleLight = keepLight ? '' : (cur.keyLight || '');
                if (staleLight) {
                  try { idbDelete(staleLight).then(function () { imageCache.delete(staleLight); zrBgRevoke(staleLight); }).catch(function () { /* ignore */ }); } catch (e) { /* ignore */ }
                }
                setBg(keepLight
                  ? { source: 'image', key: key, kind: kind }
                  : { source: 'image', key: key, keyLight: '', kindLight: '', kind: kind });
              }
            });
          }).catch(function (e) {
            try { window.alert(t('panel.alert.imgStore')); } catch (e2) { /* ignore */ }
          });
        };
        reader.readAsDataURL(file);
      };
      const anchors = draft[editScheme] || {};

      // 编辑器内的 AI 生成与图片取色：结果直接填进当前 draft，不新建主题。
      // 用户的实际流程是"新建 → 打开编辑器 → 填色 → 微调 → 保存"，
      // 所以这两件事本来就该发生在编辑器里，而不是设置面板。
      const [aiPrompt, setAiPrompt] = useState('');
      const [aiBusy, setAiBusy] = useState(false);
      const [aiResult, setAiResult] = useState(null);
      const [aiErr, setAiErr] = useState('');
      const [palette, setPalette] = useState(null);
      const [paletteBusy, setPaletteBusy] = useState(false);
      const [paletteErr, setPaletteErr] = useState('');

      const draftRef = useRef(draft);
      draftRef.current = draft;
      // 底图上传的请求序号（按槽位）：旧请求完成时不覆盖新请求的结果。
      const bgReqRef = useRef({ key: 0, keyLight: 0 });
      // 每一步草稿修改前先压栈；同一份快照连续出现（例如连续键入同一个字符）不重复记。
      const pushHistory = function (prev) {
        const snap = JSON.stringify(prev);
        setHistory(function (h) {
          if (h.length && h[h.length - 1] === snap) return h;
          const next = h.concat([snap]);
          return next.length > 30 ? next.slice(next.length - 30) : next;
        });
      };
      const commit = function (next) {
        pushHistory(draftRef.current);
        setDraft(next);
        setDirty(true);
        props.onPreview(next, editScheme);
      };
      // 切 scheme 的场景：先落 draft，再按目标 scheme 预览一次。
      // 预设/填入只跑一遍 applyTokens（26–45KB CSS 重建两次在这里合并掉）。
      const commitWith = function (next, scheme) {
        pushHistory(draftRef.current);
        setDraft(next);
        setDirty(true);
        if (scheme && scheme !== editScheme) setEditScheme(scheme);
        props.onPreview(next, scheme || editScheme);
      };
      requestCloseRef.current = function () {
        if (dirty) setConfirmDiscard(true);
        else props.onClose();
      };
      const setAnchor = function (key, value) {
        const next = JSON.parse(JSON.stringify(draft));
        next[editScheme] = { ...next[editScheme] };
        if (value) next[editScheme][key] = value;
        else delete next[editScheme][key];
        commit(next);
      };
      const undo = function () {
        if (!history.length) return;
        const prev = JSON.parse(history[history.length - 1]);
        setHistory(history.slice(0, -1));
        setDraft(prev);
        setDirty(true);
        props.onPreview(prev, editScheme);
      };
      // 只清当前明暗的锚点覆盖；base / 字体 / 圆角 / 底图保持不动。
      const resetAllAnchors = function () {
        if (!Object.keys(anchors).length) return;
        const next = JSON.parse(JSON.stringify(draft));
        next[editScheme] = {};
        commit(next);
      };
      // AI 生成的锚点一律落进 light（模型只给浅色），并强制打开 autoDark，
      // 否则深色模式下这些值不参与计算，用户会看到"只变了一点点"。
      const applyAiToDraft = function () {
        if (!aiResult) return;
        const n = JSON.parse(JSON.stringify(draft));
        n.light = { ...(n.light || {}), ...aiResult.light };
        if (aiResult.font) {
          n.font = {
            ...(n.font || {}),
            body: aiResult.font.body || (n.font && n.font.body) || '',
            chat: aiResult.font.chat || (n.font && n.font.chat) || '',
          };
        }
        if (typeof aiResult.radiusScale === 'number') n.radiusScale = aiResult.radiusScale;
        // 名称：system 提示本来就要求模型给 label，但此前只把它显示在预览里，没写回 draft，
        // 于是「名称」输入框一直停在「自定义 N」。只在用户还没自己命名时采用建议名，
        // 避免把已经手输的名字覆盖掉。
        const suggested = cleanAiLabel(aiResult.label, aiPrompt);
        if (suggested && (!n.label || /^自定义\s*\d*$/.test(String(n.label).trim()))) n.label = suggested;
        // 模型给了显式深色锚点就用它，否则退回「由浅色反推」。
        // 原来这里无条件 `autoDark = true`，于是服务端/提示词辛苦给出的深色被就地丢弃，
        // 生成出来的深色永远是反推的（评审 M4：两条路径产出不同）。
        const hasDark = aiResult.dark && typeof aiResult.dark === 'object' && Object.keys(aiResult.dark).length >= 4;
        if (hasDark) {
          n.dark = { ...(n.dark || {}), ...aiResult.dark };
          n.autoDark = false;
        } else {
          n.autoDark = true;
        }
        // AI 给的是浅色锚点；autoDark 下必须切到浅色预览，否则深色模式下看不到变化。
        commitWith(n, 'light');
        if (props.onSwitchToLight) props.onSwitchToLight();
        setAiResult(null); setAiPrompt('');
      };
      // 会话随机数：AI 生成会消耗宿主模型额度，服务端要求带上它。取一次缓存住即可。
      let aiNonce = '';
      const fetchAiNonce = function (force) {
        if (aiNonce && !force) return Promise.resolve(aiNonce);
        return fetch('/dsh-zhuoer-theme/api/nonce', { headers: { 'x-zhuoer-client': '1' } })
          .then(function (r) { return r.json(); })
          .then(function (d) { aiNonce = (d && d.nonce) || ''; return aiNonce; });
      };
      // 一次生成 = 领 nonce → 请求 → 解析。403 说明 nonce 过期（插件重载过），
      // 这时丢掉缓存重领一次再试——只重试这一次，避免和服务端互相踢皮球。
      const callGenTheme = function (prompt, nonce) {
        return fetch('/dsh-zhuoer-theme/api/gen-theme?prompt=' + encodeURIComponent(prompt), { method: 'GET', headers: { 'x-zhuoer-client': '1', 'x-zhuoer-nonce': nonce } })
          .then(function (resp) {
            return resp.json().then(function (data) { return { status: resp.status, data: data }; });
          });
      };
      const aiGenerate = function () {
        const prompt = String(aiPrompt || '').trim();
        if (!prompt) return;
        setAiBusy(true); setAiErr(''); setAiResult(null);
        // C2：记下起点，收尾时按最小可见时长补齐（见 00-core 的 zrDwellDelay）。
        const aiStartedAt = Date.now();
        // query string 传参：宿主会在 handler 之前截走 POST body。
        fetchAiNonce()
          .then(function (nonce) { return callGenTheme(prompt, nonce); })
          .then(function (r1) {
            if (!zrIsStaleNonce(r1.status)) return r1;
            // nonce 过期：清掉缓存重领一次（服务端每次装载插件都会换 sessionNonce）。
            aiNonce = '';
            return fetchAiNonce(true).then(function (nonce2) { return callGenTheme(prompt, nonce2); });
          })
          .then(function (r) {
            const data = r && r.data;
            if (!data || !data.ok) {
              throw new Error((data && (data.message || data.error)) || t('panel.ai.failed'));
            }
            // 服务端现在直接给「解析 + 体检后」的 spec（两条路径同一个解析器）。
            // 老宿主/老响应只有 text，仍走客户端解析兜底。
            const parsed = (data.spec && typeof data.spec === 'object' && data.spec.light)
              ? data.spec
              : extractAiTheme(data.text);
            if (!parsed || !parsed.light) throw new Error(t('panel.ai.badJson'));
            setAiResult(parsed);
          })
          .catch(function (e) { setAiErr((e && e.message) || t('panel.ai.failed')); })
          .then(function () {
            const wait = zrDwellDelay(Date.now() - aiStartedAt, ZR_DWELL_MS);
            if (wait > 0) setTimeout(function () { setAiBusy(false); }, wait);
            else setAiBusy(false);
          });
      };
      const pickPalette = function (ev) {
        const file = ev.target.files && ev.target.files[0];
        try { ev.target.value = ''; } catch (e) { /* ignore */ }
        if (!file) return;
        setPaletteBusy(true); setPaletteErr('');
        imageToImageData(file, 960).then(function (data) {
          const colors = extractPalette(data, 6);
          if (!colors.length) { setPaletteErr(t('panel.palette.noColors')); setPalette(null); }
          else setPalette(colors);
          setPaletteBusy(false);
        }).catch(function (e) {
          setPaletteErr((e && e.message) || t('panel.palette.failed')); setPaletteBusy(false);
        });
      };
      const applyPaletteToDraft = function () {
        if (!palette) return;
        const anchorsFromImage = paletteToAnchors(palette);
        if (!anchorsFromImage) { setPaletteErr(t('panel.palette.notEnough')); return; }
        const n = JSON.parse(JSON.stringify(draft));
        n.light = Object.assign({}, n.light || {}, anchorsFromImage);
        n.autoDark = true;
        // 取到的是照片原色，切浅色预览才能看见（否则被深色反推盖住）。
        commitWith(n, 'light');
        if (props.onSwitchToLight) props.onSwitchToLight();
        setPalette(null);
      };

      // C1：拖宽 / 方向键微调 / 双击复位。
      // 拖动期间只改 CSS 变量（不写 localStorage），松手才落盘——否则每移动一像素就序列化一次 JSON。
      const setEdW = function (w, persist) {
        const v = zrClampEdW(w);
        edWidthRef.current = v;
        try { if (panelRef.current) panelRef.current.style.setProperty('--zp-ed-w', v + 'px'); } catch (e) { /* ignore */ }
        if (persist) { try { writePref({ editorWidth: v }); } catch (e) { /* ignore */ } }
        return v;
      };
      const edWnow = function () {
        try { return panelRef.current ? panelRef.current.getBoundingClientRect().width : 0; } catch (e) { return 0; }
      };
      const onRzDown = function (ev) {
        try {
          const startX = ev.clientX;
          const base = edWnow() || zrClampEdW(readPref().editorWidth);
          const move = function (e2) { setEdW(base + (e2.clientX - startX), false); };
          const up = function () {
            document.removeEventListener('pointermove', move, true);
            document.removeEventListener('pointerup', up, true);
            setEdW(edWnow(), true);
          };
          document.addEventListener('pointermove', move, true);
          document.addEventListener('pointerup', up, true);
          if (ev.preventDefault) ev.preventDefault();
        } catch (e) { /* ignore */ }
      };
      const onRzKey = function (ev) {
        const cur = edWnow() || zrClampEdW(readPref().editorWidth);
        const step = ev.shiftKey ? 32 : 8;
        if (ev.key === 'ArrowLeft') { setEdW(cur - step, true); if (ev.preventDefault) ev.preventDefault(); }
        else if (ev.key === 'ArrowRight') { setEdW(cur + step, true); if (ev.preventDefault) ev.preventDefault(); }
        else if (ev.key === 'Home') { setEdW(ZR_ED_W_MIN, true); if (ev.preventDefault) ev.preventDefault(); }
        else if (ev.key === 'End') { setEdW(ZR_ED_W_MAX, true); if (ev.preventDefault) ev.preventDefault(); }
      };

      return h('div', { className: 'zp-ed', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('panel.ed.dialogAria') },
        h('div', {
          className: 'zp-ed-panel',
          ref: panelRef,
          // C1：宽度从偏好读，首帧就是上次的宽度（不靠 effect，避免 392 → 500 跳一帧）。
          style: { '--zp-ed-w': edWidthRef.current + 'px' },
        },
          h('button', {
            type: 'button', className: 'zp-ed-rz', tabIndex: 0,
            'aria-label': t('panel.ed.dialogAria'),
            onPointerDown: onRzDown, onKeyDown: onRzKey,
            onDoubleClick: function () { setEdW(ZR_ED_W_DEFAULT, true); },
          }),
          h('div', { className: 'zp-ed-hd' },
            h('div', { className: 'zp-ed-ttl' }, t('panel.ed.title')),
            h('button', {
              type: 'button', className: 'zp-ed-x', 'aria-label': t('panel.ed.closeAria'),
              title: t('panel.ed.closeTitle'),
              onClick: function () { requestCloseRef.current(); },
            }, '×')
          ),

          // 1. 基色：先定从哪套主题出发、编辑哪一态。试样紧跟在下面，改任何锚点先在这里显形。
          h('div', { className: 'zp-ed-sec' },
            h('div', { className: 'zp-sec-hd' },
              h('h3', { className: 'zp-sec-t' }, t('panel.ed.baseSection')),
              h('div', { className: 'zp-sec-n' }, t('panel.ed.previewNote'))
            ),
            h(Specimen, { className: 'zp-ed-spec', vars: specVars }),
            h(Row, { label: t('panel.ed.name') },
              h('input', {
                type: 'text', className: 'zp-txt', value: draft.label, maxLength: 24,
                ref: nameRef, 'aria-label': t('panel.ed.nameAria'),
                onChange: function (ev) { const n = JSON.parse(JSON.stringify(draft)); n.label = ev.target.value; setDraft(n); setDirty(true); },
              })
            ),
            h(Row, { label: t('panel.ed.base') },
              h(Select, {
                label: t('panel.ed.baseAria'),
                value: draft.base,
                options: THEME_IDS.map(function (id) { return [id, themeLabelOf((THEMES[id] && THEMES[id].label) || id)]; }),
                noEmpty: true,
                onChange: function (v) {
                  const n = JSON.parse(JSON.stringify(draft));
                  n.base = v === '__empty__' ? 'zhuoer' : v;
                  commit(n);
                },
              })
            ),
            h(Row, { label: t('panel.ed.dark') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: draft.autoDark === true,
                  onChange: function (ev) {
                    const n = JSON.parse(JSON.stringify(draft));
                    n.autoDark = Boolean(ev.target.checked);
                    commit(n);
                  },
                }),
                h('span', null, t('panel.ed.autoDark'))
              )
            ),
            h(Row, { label: t('panel.ed.editRow') },
              h(Pills, {
                label: t('panel.ed.schemeAria'),
                opts: [['light', t('panel.ed.light')], ['dark', t('panel.ed.dark')]],
                value: editScheme,
                onChange: function (v) {
                  setEditScheme(v);
                  // 切明暗立刻按新 scheme 预览，否则面板显示浅色、界面仍是深色
                  props.onPreview(JSON.parse(JSON.stringify(draftRef.current)), v);
                },
              })
            )
          ),

          // 2. 锚点：8 个锚点按 5 个语义带分组；每行永远显示当前色与默认色。
          h('div', { className: 'zp-ed-sec' },
            h('div', { className: 'zp-sec-hd' },
              h('h3', { className: 'zp-sec-t' }, t('panel.ed.anchors')),
              h('div', { className: 'zp-sec-n' }, t('panel.ed.anchorsNote'))
            ),
            h('div', { className: 'zp-bands' },
              ANCHOR_BANDS.map(function (band) {
                const bgHex = baseTokens['--dsw-alias-bg-base'] || anchors['--dsw-alias-bg-base'] || '#000000';
                const groups = band.groups.map(function (key) {
                  return ANCHOR_GROUPS.filter(function (g) { return g.key === key; })[0];
                }).filter(Boolean);
                return h('div', { key: band.key, className: 'zp-band' },
                  h('div', { className: 'zp-band-hd' }, t('panel.ed.band.' + band.key)),
                  h('div', { className: 'zp-ed-list' },
                    groups.map(function (g) {
                      const own = anchors[g.anchor];
                      const cur = baseTokens[g.anchor] || own || '#000000';
                      const def = defaultTokens[g.anchor] || cur;
                      const ratio = g.key === 'bg' ? null : zrContrast(cur, bgHex);
                      return h(AnchorRow, {
                        key: g.key, label: t('anchor.' + g.key), anchor: g.anchor, value: cur,
                        defaultValue: def,
                        ratio: ratio, low: ratio != null && ratio < 4.5,
                        dirty: Boolean(own), note: zrTokenNote(g.anchor),
                        onChange: function (v) { setAnchor(g.anchor, v); },
                      });
                    })
                  )
                );
              })
            ),
            // 关系档位（0.7.9）：8 个色值表达不了的两件事 —— 面离底色多远、幕布压多深。
            // 1× = 与克隆主题的关系完全一致；老存档没有这两项，读进来就是 1×，逐字节不变。
            (function () {
              return [['surfaceSep', 'sep'], ['veilStrength', 'veil']].map(function (r) {
                const field = r[0];
                const v = typeof draft[field] === 'number' ? draft[field] : 1;
                return h(Row, { key: field, label: t('panel.ed.' + r[1] + 'Row') },
                  h('input', {
                    type: 'range', className: 'zp-range', min: 40, max: 200, step: 10,
                    value: Math.round(v * 100),
                    style: { '--zp-pct': Math.round((v - 0.4) / 1.6 * 100) + '%' },
                    'aria-label': t('panel.ed.' + r[1] + 'Aria'),
                    onChange: function (ev) {
                      const n = JSON.parse(JSON.stringify(draft));
                      n[field] = (Number(ev.target.value) || 100) / 100;
                      commit(n);
                    },
                  }),
                  h('span', { className: 'zp-val' }, '×' + v.toFixed(1))
                );
              });
            })()
          ),

          // 3. 底图：只影响本主题。
          h('div', { className: 'zp-ed-sec' },
            h('div', { className: 'zp-sec-hd' },
              h('h3', { className: 'zp-sec-t' }, t('panel.ed.bgSection')),
              h('div', { className: 'zp-sec-n' }, t('panel.ed.bgNote'))
            ),
            h(Row, { label: t('panel.ed.bgSection') },
              h(Pills, {
                label: t('panel.ed.bgSourceAria'),
                // 顺序按「最常用 → 最少用」排，并把抽象词换成大白话：
                // 用户不需要知道「跟随全局」是什么意思，只有老数据还在用它时才看得见它。
                opts: (function () {
                  const list = [['none', t('panel.ed.bgNone')], ['theme', t('panel.ed.bgThemeOwn')], ['image', t('panel.ed.bgCustom')]];
                  if (!bg.source) list.push(['', t('panel.ed.bgFollowGlobal')]);
                  return list;
                })(),
                value: (bg.source || ''),
                onChange: function (v) {
                  // 只切「用哪种底图」，**不动**已存的图片引用。
                  // 旧实现在这里把 key 清成 ''：切到「主题自带」再切回来，图片就永久丢了
                  // （IDB 里的图还在，但主题不再引它，等于变成孤儿）。
                  setBg({ source: v });
                },
              })
            ),
            bg.source === 'image'
              ? h('div', null,
                  h(Row, { label: t('panel.ed.imageRow') },
                    h('label', { className: 'zp-btn zp-file' }, t('panel.ed.pickImage'),
                      h('input', {
                        type: 'file', accept: 'image/*',
                        onChange: function (ev) { handleBgFile(ev, 'key'); },
                      })
                    ),
                    (bg.key && imageCache.has(bg.key))
                      ? h('img', { className: 'zp-thumb', alt: t('panel.ed.bgPreviewAlt'), src: imageCache.get(bg.key) })
                      : h('span', { className: 'zp-hint' }, t('panel.ed.bgStoredHint'))
                  ),
                  // 浅色槽（可选）：两张都是照片时才按模式取；只传这一张也能用（深色模式同样用它）。
                  h(Row, { label: t('panel.ed.bgLightRow') },
                    h('label', { className: 'zp-btn zp-file' }, t('panel.ed.pickImage'),
                      h('input', {
                        type: 'file', accept: 'image/*',
                        onChange: function (ev) { handleBgFile(ev, 'keyLight'); },
                      })
                    ),
                    (bg.keyLight && imageCache.has(bg.keyLight))
                      ? h('img', { className: 'zp-thumb', alt: t('panel.ed.bgPreviewAlt'), src: imageCache.get(bg.keyLight) })
                      : h('span', { className: 'zp-hint' }, t('panel.ed.bgLightHint')),
                    bg.keyLight
                      ? h('button', {
                          type: 'button', className: 'zp-btn zp-btn-ghost',
                          title: t('panel.ed.removeImage'),
                          onClick: function () {
                            const oldKey = bg.keyLight;
                            try { idbDelete(oldKey).then(function () { imageCache.delete(oldKey); zrBgRevoke(oldKey); }).catch(function () { /* ignore */ }); } catch (e) { /* ignore */ }
                            setBg({ keyLight: '', kindLight: '' });
                          },
                        }, t('panel.ed.removeImage'))
                      : null
                  )
                )
              : null,
            // 素材类型（0.7.9）：位图线稿与照片在渲染上走两条完全不同的路 ——
            // 照片会给侧栏加 5px 磨砂、并按照片限幅压暗；线稿不加磨砂、只留比底色亮的线。
            // 判据没法可靠分开（见 scripts/test-bg-kind.mjs 的取舍：位图一律当照片，
            // 因为「照片被 lighten 吃掉」比「线稿被糊一层」更严重），所以交给用户点名。
            // 真机案例：AI 出的青花瓷 webp 经编辑器上传 → kind='photo' → 侧栏糊成团。
            (bg.source === 'image')
              ? h(Row, { label: t('panel.ed.bgKindRow') },
                  h(Pills, {
                    label: t('panel.ed.bgKindAria'),
                    opts: [['texture', t('panel.ed.bgKindTexture')], ['photo', t('panel.ed.bgKindPhoto')]],
                    value: bg.kind === 'texture' ? 'texture' : 'photo',
                    onChange: function (v) {
                      // 两个槽各存自己的类型：浅色槽有图时一起改，否则清空。
                      setBg({ kind: v, kindLight: draft.bg && draft.bg.keyLight ? v : '' });
                    },
                  }),
                  h('span', { className: 'zp-hint' }, t('panel.ed.bgKindNote'))
                )
              : null,
            (bg.source && bg.source !== 'none')
              ? h(Row, { label: t('panel.ed.opacityRow') },
                  h('input', {
                    type: 'range', className: 'zp-range', min: 0, max: 100,
                    value: typeof bg.opacity === 'number' ? bg.opacity : 85,
                    style: { '--zp-pct': (typeof bg.opacity === 'number' ? bg.opacity : 85) + '%' },
                    'aria-label': t('panel.ed.bgOpacityAria'),
                    onChange: function (ev) { setBg({ opacity: Number(ev.target.value) || 0 }); },
                  }),
                  h('span', { className: 'zp-val' }, (typeof bg.opacity === 'number' ? bg.opacity : 85) + '%')
                )
              : null
          ),

          // 4. 形状与字体：圆角、第三方控件、两套字体。
          h('div', { className: 'zp-ed-sec' },
            h('div', { className: 'zp-sec-hd' },
              h('h3', { className: 'zp-sec-t' }, t('panel.ed.shapeSection')),
              h('div', { className: 'zp-sec-n' }, t('panel.ed.shapeNote'))
            ),
            h(Row, { label: t('panel.ed.radiusRow') },
              h(Pills, {
                label: t('panel.ed.radiusAria'),
                opts: [[0, t('panel.ed.radiusSquare')], [0.6, t('panel.ed.radiusSmall')], [1, t('panel.ed.radiusNormal')], [1.5, t('panel.ed.radiusLarge')], [2, t('panel.ed.radiusXL')]],
                value: draft.radiusScale == null ? 1 : draft.radiusScale,
                onChange: function (v) {
                  const n = JSON.parse(JSON.stringify(draft));
                  n.radiusScale = v;
                  commit(n);
                },
              })
            ),
            h(Row, { label: t('panel.ed.sharpRow') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  // 2026-11-26 修：「sharp」是**全局偏好**（存在 pref 里），不属于单条自定义主题的 draft。
                  // 这一行原先从面板里复制进来，直接引用了面板作用域的 pref/set —— 编辑器里两者都不存在，
                  // 于是点「新建主题」/「编辑」一打开编辑器就抛 ReferenceError: pref is not defined。
                  type: 'checkbox', checked: props.sharp === true,
                  onChange: function (ev) { props.onSharp(Boolean(ev.target.checked)); },
                }),
                t('panel.ed.sharpOn')
              ),
              h('span', { className: 'zp-hint' }, t('panel.ed.sharpNote'))
            ),
            h(Row, { label: t('panel.ed.bodyFont') },
              h(Select, {
                label: t('panel.ed.bodyFont'),
                value: (draft.font && draft.font.body) || '',
                // 与面板共用同一个选项源：在面板里扫过系统字体，这里也就跟着有（issue #7）。
                options: fontSets.options, groups: fontSets.groups,
                emptyLabel: t('panel.ed.followBase', { theme: themeLabelOf((THEMES[draft.base] && THEMES[draft.base].label) || draft.base) }),
                onChange: function (v) {
                  const n = JSON.parse(JSON.stringify(draft));
                  n.font = n.font || {};
                  n.font.body = v === '__empty__' ? '' : v;
                  commit(n);
                },
              })
            ),
            h(Row, { label: t('panel.ed.chatFont') },
              h(Select, {
                label: t('panel.ed.chatFont'),
                value: (draft.font && draft.font.chat) || '',
                options: fontSets.options, groups: fontSets.groups,
                emptyLabel: t('panel.ed.followBase', { theme: themeLabelOf((THEMES[draft.base] && THEMES[draft.base].label) || draft.base) }),
                onChange: function (v) {
                  const n = JSON.parse(JSON.stringify(draft));
                  n.font = n.font || {};
                  n.font.chat = v === '__empty__' ? '' : v;
                  commit(n);
                },
              })
            )
          ),

          // 5. AI 与取色：次要入口，默认收起。结果仍是先预览、点「填入」才改草稿。
          h('div', { className: 'zp-ed-sec' },
            h('div', { className: 'zp-sec-hd' },
              h('h3', { className: 'zp-sec-t' }, t('panel.ed.aiSection')),
              h('div', { className: 'zp-sec-n' }, t('panel.ed.aiNote'))
            ),
            h('button', {
              type: 'button', className: 'zp-adv-toggle',
              'aria-expanded': toolsOpen ? 'true' : 'false',
              onClick: function () { setToolsOpen(!toolsOpen); },
            }, toolsOpen ? t('panel.ed.toolsHide') : t('panel.ed.toolsShow')),
            toolsOpen
              ? h('div', { className: 'zp-ed-list' },
                  h(Row, { label: t('panel.ed.aiRow') },
                    h('div', { className: 'zp-ed-ai' },
                      h('textarea', {
                        className: 'zp-json', rows: 3, 'aria-label': t('panel.ed.aiPromptAria'),
                        placeholder: t('panel.ed.aiPromptPh'),
                        value: aiPrompt,
                        onChange: function (ev) { setAiPrompt(ev.target.value); },
                      }),
                      h('div', { className: 'zp-cus-acts' },
                        h('button', {
                          type: 'button', className: 'zp-btn zp-btn-pri',
                          disabled: aiBusy,
                          onClick: function () { aiGenerate(); },
                        }, aiBusy ? t('panel.ed.generating') : t('panel.ed.generate')),
                        aiErr ? h('span', { className: 'zp-ed-err', role: 'alert' }, aiErr) : null
                      ),
                      aiResult
                        ? h('div', null,
                            h('div', { className: 'zp-hint' }, t('panel.ed.aiPreview', { label: aiResult.label }) +
                              (aiResult.dropped && aiResult.dropped.length ? t('panel.ed.aiDropped', { n: aiResult.dropped.length }) : '')),
                            h('div', { className: 'zp-pal' },
                              Object.keys(aiResult.light).map(function (k) {
                                const grp = ANCHOR_GROUPS.filter(function (g) { return g.anchor === k; })[0];
                                return h('div', { className: 'zp-pal-item', key: k },
                                  h('span', { className: 'zp-pal-sw', style: { background: aiResult.light[k] } }),
                                  h('span', { className: 'zp-pal-name' }, grp ? t('anchor.' + grp.key) : k.replace('--dsw-alias-', '')),
                                  h('span', { className: 'zp-pal-hex' }, aiResult.light[k])
                                );
                              })
                            ),
                            h('div', { className: 'zp-cus-acts' },
                              h('button', {
                                type: 'button', className: 'zp-btn zp-btn-pri',
                                onClick: function () { applyAiToDraft(); },
                              }, t('panel.ed.applyCurrent')),
                              h('button', {
                                type: 'button', className: 'zp-btn',
                                onClick: function () { setAiResult(null); },
                              }, t('panel.ed.drop'))
                            )
                          )
                        : null
                    )
                  ),
                  h(Row, { label: t('panel.ed.pickFromImage') },
                    h('div', { className: 'zp-ed-ai' },
                      h('label', { className: 'zp-btn zp-file' }, paletteBusy ? t('panel.ed.picking') : t('panel.ed.pickImage'),
                        h('input', { type: 'file', accept: 'image/*', onChange: function (ev) { pickPalette(ev); } })
                      ),
                      paletteErr ? h('span', { className: 'zp-ed-err', role: 'alert' }, paletteErr) : null,
                      palette
                        ? h('div', { className: 'zp-pal' },
                            palette.map(function (c) {
                              return h('div', { className: 'zp-pal-item', key: c.hex },
                                h('span', { className: 'zp-pal-sw', style: { background: c.hex } }),
                                h('span', { className: 'zp-pal-hex' }, c.hex),
                                h('span', { className: 'zp-pal-share' }, Math.round(c.share * 100) + '%')
                              );
                            })
                          )
                        : null,
                      palette
                        ? h('div', { className: 'zp-cus-acts' },
                            h('button', {
                              type: 'button', className: 'zp-btn zp-btn-pri',
                              onClick: function () { applyPaletteToDraft(); },
                            }, t('panel.ed.applyCurrent')),
                            h('button', {
                              type: 'button', className: 'zp-btn',
                              onClick: function () { setPalette(null); setPaletteErr(''); },
                            }, t('panel.ed.clear'))
                          )
                        : null
                    )
                  )
                )
              : null
          ),

          // 6. 高级 token：仍然保留，但默认收起。
          h('div', { className: 'zp-ed-sec' },
            h('div', { className: 'zp-sec-hd' },
              h('h3', { className: 'zp-sec-t' }, t('panel.ed.advanced')),
              h('div', { className: 'zp-sec-n' }, t('panel.ed.advancedNote'))
            ),
            h('button', {
              type: 'button', className: 'zp-adv-toggle',
              'aria-expanded': advOpen ? 'true' : 'false',
              onClick: function () { setAdvOpen(!advOpen); },
            }, advOpen ? t('panel.ed.advHide') : t('panel.ed.advShow')),
            advOpen
              ? ANCHOR_GROUPS.map(function (g) {
                  const key = g.key;
                  const open = Boolean(advGroup[key]);
                  const bgAll = baseTokens['--dsw-alias-bg-base'] || anchors['--dsw-alias-bg-base'] || '#000000';
                  return h('div', { key: key, className: 'zp-adv-grp' },
                    h('button', {
                      type: 'button', className: 'zp-adv-hd',
                      'aria-expanded': open ? 'true' : 'false',
                      onClick: function () {
                        setAdvGroup({ ...advGroup, [key]: !open });
                      },
                    },
                      h('span', { className: 'zp-adv-chev', 'aria-hidden': 'true' }, open ? '▾' : '▸'),
                      h('span', { className: 'zp-adv-nm' }, t('anchor.' + key)),
                      h('span', { className: 'zp-adv-n' }, String(g.members.length))
                    ),
                    open
                      ? h('div', { className: 'zp-ed-list' },
                          g.members.map(function (m) {
                            const token = m[0];
                            const own = anchors[token];
                            const cur = baseTokens[token] || own || '';
                            if (!cur) return null;
                            const def = defaultTokens[token] || cur;
                            const ratio = zrContrast(cur, bgAll);
                            return h(AnchorRow, {
                              key: token, label: token.replace('--dsw-alias-', '').replace('--dsw-', ''),
                              anchor: token, value: cur, defaultValue: def,
                              ratio: ratio, low: ratio != null && ratio < 4.5,
                              dirty: Boolean(own), note: zrTokenNote(token),
                              onChange: function (v) { setAnchor(token, v); },
                            });
                          })
                        )
                      : null
                  );
                })
              : null
          ),

          // 应用 / 重置 / 撤销：副动作一行，主动作一行；放弃确认占用主动作行。
          h('div', { className: 'zp-ed-ft' },
            confirmDiscard
              ? h('div', { className: 'zp-ed-ft-row' },
                  h('span', { className: 'zp-ed-confirm', role: 'alert' }, t('panel.ed.confirmDiscard')),
                  h('button', { type: 'button', className: 'zp-btn', onClick: function () { setConfirmDiscard(false); } }, t('panel.ed.keepEditing')),
                  h('button', { type: 'button', className: 'zp-btn', 'data-tone': 'danger', onClick: function () { props.onClose(); } }, t('panel.ed.discard'))
                )
              : h('div', { className: 'zp-ed-ft-row is-aux' },
                  h('button', {
                    type: 'button', className: 'zp-btn', disabled: !history.length,
                    onClick: undo,
                  }, t('panel.ed.undo')),
                  h('button', {
                    type: 'button', className: 'zp-btn', disabled: !Object.keys(anchors).length,
                    title: t('panel.ed.resetAllTitle'),
                    onClick: resetAllAnchors,
                  }, t('panel.ed.resetAll')),
                  h('span', { className: 'zp-ed-ft-note' }, dirty ? t('panel.ed.dirtyHint') : '')
                ),
            confirmDiscard
              ? null
              : h('div', { className: 'zp-ed-ft-row' },
                  h('button', { type: 'button', className: 'zp-btn', onClick: function () { requestCloseRef.current(); } }, t('panel.ed.cancel')),
                  h('button', { type: 'button', className: 'zp-btn zp-btn-pri', onClick: function () { props.onSave(draft); } }, t('panel.ed.save'))
                )
          )
        )
      );
    }

    // JSON 导入导出弹层。抽成独立组件是为了让它也能用 useModalA11y ——
    // 内联在 SkinSettings 里时没法条件调用 hook（hook 必须无条件调用）。
    function JsonModal(props) {
      const st = props.state;
      const panelRef = useRef(null);
      const closeRef = useRef(null);
      closeRef.current = function () { props.onClose(); };
      useModalA11y(panelRef, closeRef, null);
      return h('div', { className: 'zp-ed', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('panel.io.jsonAria') },
        h('div', { className: 'zp-ed-panel', ref: panelRef },
          h('div', { className: 'zp-ed-hd' },
            h('div', { className: 'zp-ed-ttl' }, st.mode === 'export' ? t('panel.io.exportTitle') : t('panel.io.importTitle')),
            h('button', {
              type: 'button', className: 'zp-ed-x', 'aria-label': t('panel.io.close'),
              onClick: function () { props.onClose(); },
            }, '×')
          ),
          st.err ? h('div', { className: 'zp-ed-err', role: 'alert' }, st.err) : null,
          h('textarea', {
            className: 'zp-json', rows: 14, spellCheck: false,
            value: st.text,
            'aria-label': t('panel.io.jsonAria'),
            onChange: function (ev) { props.onChange(ev.target.value); },
          }),
          h('div', { className: 'zp-hint' },
            st.mode === 'export'
              ? (st.backup ? t('panel.io.backupHint') : t('panel.io.exportHint'))
              : t('panel.io.importHint')
          ),
          h('div', { className: 'zp-ed-ft' },
            h('button', { type: 'button', className: 'zp-btn', onClick: function () { props.onClose(); } }, t('panel.io.close')),
            st.mode === 'import'
              ? h('button', { type: 'button', className: 'zp-btn zp-btn-pri', onClick: function () { props.onImport(); } }, t('panel.io.import'))
              : null
          )
        )
      );
    }

    // 面板错误边界：主题面板里任何一处抛错（损坏的 JSON、派生失败）都不该把整个设置页拖黑。
    // 快捷导航早有 Boundary，主题面板此前是裸挂的。
    class PanelBoundary extends React.Component {
      constructor(props) { super(props); this.state = { err: null }; }
      static getDerivedStateFromError(err) { return { err: err }; }
      // 记一笔到控制台：getDerivedStateFromError 之后 React 会清掉调用栈，
      // 不在这里留痕的话，用户只能看到那一行 message。
      componentDidCatch(err) {
        try { console.error('[zhuoer-theme] 面板渲染出错', err); } catch (e) { /* ignore */ }
      }
      render() {
        if (this.state.err) {
          const msg = String((this.state.err && this.state.err.message) || this.state.err);
          const self = this;
          return h('div', { className: 'zp-root' },
            h('div', { className: 'zp-hint' }, t('panel.err.title', { msg: msg })),
            // 以前只有一句「刷新页面」；现在可以直接重试，草稿在编辑器里、重挂载后仍在 localStorage。
            h('div', { className: 'zp-cus-acts' },
              h('button', { type: 'button', className: 'zp-btn', onClick: function () { self.setState({ err: null }); } }, t('panel.err.retry')),
              h('button', { type: 'button', className: 'zp-btn', onClick: function () { try { window.location.reload(); } catch (e) { /* ignore */ } } }, t('panel.err.reload'))
            ),
            h('div', { className: 'zp-hint' }, t('panel.err.hint'))
          );
        }
        return this.props.children;
      }
    }

    function SkinSettings() {
      const [pref, setPref] = useState(readPref());
      // 正在编辑的自定义主题草稿（null = 不开编辑器）
      const [editing, setEditing] = useState(null);
      // 进编辑器前的明暗模式：编辑器里切「编辑深/浅」只是为了盯不同 scheme，
      // 不能让它顺手把应用的明暗偏好也改掉，保存时用这个还原。
      const [modeBeforeEdit, setModeBeforeEdit] = useState(null);
      // 本次编辑器里「新建/复制」出来的主题 id：取消时回收，不进列表、不留残渣。
      const [createdId, setCreatedId] = useState(null);
      const [themeBeforeEdit, setThemeBeforeEdit] = useState(null);
      // JSON 导入导出浮层：null = 关闭
      const [jsonIO, setJsonIO] = useState(null);
      // Ztheme 链接导入：常驻输入框 + 确认。busy 期间禁用输入与按钮；
      // 出错保留输入不清空（改个链接就能重试），重新输入自动清错误。
      const [ztUrl, setZtUrl] = useState('');
      const [ztBusy, setZtBusy] = useState(false);
      const [ztErr, setZtErr] = useState('');
      // 两步确认的第二态：点「恢复默认设置」后进入待确认，3.5s 没第二下就撤销。
      // 重置会清掉底图（可能是一张用户找不到原图的自定义图），值得多问一次。
      const [resetArmed, setResetArmed] = useState(false);
      // 删除主题的两步确认：删除会连同该主题的底图一起清掉，底图没备份就找不回来，
      // 值得多问一次。照抄「恢复默认设置」的定时撤销模式（3.5 秒）。
      const [deleteArmed, setDeleteArmed] = useState(false);
      // 读取侧截断提示：被丢的主题 id 存在 pref 里，用户点「知道了」才清掉（不自动消失，避免再次静默）。
      const [droppedDismissed, setDroppedDismissed] = useState(false);
      // 底图丢失提示的关闭状态（同 droppedCustomIds 那套：一次会话内不再打扰）。
      const [bgMissingDismissed, setBgMissingDismissed] = useState(false);
      // 底图丢失的事实：applyTokens 打在 <html data-zr-bg-missing> 上（见 20-tokens.js）。
      // 读一次即可 —— 面板是长驻的，applyTokens 每次重算都会更新这个属性。
      const bgMissing = (() => {
        try {
          return document.documentElement.getAttribute('data-zr-bg-missing') === '1';
        } catch (e) { return false; }
      })();
      // 屏读播报：切主题 / 改模式后把结果说给辅助技术听（视觉用户看不到这块）。
      const [liveMsg, setLiveMsg] = useState('');
      // 窄屏判定：按**面板自身宽度**（不是视口）。宿主设置栏可能很窄，视口却宽；
      // 反过来把窗口拉窄时宿主又不渲染设置弹层。ResizeObserver 量自己的盒子才准。
      const rootRef = useRef(null);
      useEffect(function () {
        const el = rootRef.current;
        if (!el || typeof ResizeObserver !== 'function') return undefined;
        const mark = function () {
          const w = el.getBoundingClientRect().width;
          if (w > 0 && w < 360) el.setAttribute('data-zr-narrow', '1');
          else el.removeAttribute('data-zr-narrow');
        };
        mark();
        const ro = new ResizeObserver(mark);
        try { ro.observe(el); } catch (e) { return undefined; }
        return function () { try { ro.disconnect(); } catch (e) { /* ignore */ } };
      }, []);
      useEffect(function () {
        const fn = function () { setPref(readPref()); };
        listeners.add(fn);
        // 偏好镜像的同步状态变化时也走同一条重渲染路径（2026-12-02：超 512 KiB 时
        // 页脚要能显示「没同步上去」，否则用户以为换机器能带走）。
        const prevDirty = zrMirrorDirty;
        zrMirrorDirty = fn;
        return function () {
          listeners.delete(fn);
          zrMirrorDirty = prevDirty;
        };
      }, []);
      useEffect(function () {
        if (!resetArmed) return undefined;
        const t = setTimeout(function () { setResetArmed(false); }, 3500);
        return function () { clearTimeout(t); };
      }, [resetArmed]);
      useEffect(function () {
        if (!deleteArmed) return undefined;
        const t = setTimeout(function () { setDeleteArmed(false); }, 3500);
        return function () { clearTimeout(t); };
      }, [deleteArmed]);
      // 换了主题（或删完回到内置主题）就撤销待确认态，避免「上一步的删除确认」被带到下一个主题上。
      useEffect(function () { setDeleteArmed(false); }, [pref.theme]);
      // 所有写入走同一个口子：先落 localStorage，再刷新本地 state，再通知 apply()
      // 重算 token —— 少一步界面就和存储不同步。
      // 写失败（配额满）必须让人知道：以前这里静默，保存/删除全成了「看起来成功」。
      const set = function (patch) {
        const res = writePref(patch);
        setPref(readPref());
        emitChange();
        if (!res.ok) { try { alert(t('panel.alert.prefStore')); } catch (e) { /* ignore */ } }
        return res;
      };
      // ---- 系统字体（issue #7 · 方案 C）：扫描是异步+可能失败的，用两个 state 驱动 UI ----
      // fontBusy：扫描在飞（按钮置灰 + 文案换「扫描中」）；
      // fontTick：只当重渲染计数器用（扫完一次把新选项画出来）。
      const [fontBusy, setFontBusy] = useState(false);
      const [, setFontTick] = useState(0);
      const scanFonts = function () {
        if (fontBusy) return;
        setFontBusy(true);
        zrLoadSystemFonts().then(function () {
          setFontBusy(false);
          setFontTick(function (n) { return n + 1; });
        });
      };
      // 扫描结果的实况文案（三种失败分开说，别用一句「失败了」糊过去）。
      const scanHint = function () {
        if (zrSysFontsState === 'ok') return t('panel.type.scanOk', { n: (zrSysFontsCache || []).length });
        if (zrSysFontsState === 'unsupported' || zrSysFontsState === 'denied' || zrSysFontsState === 'failed') {
          return t('panel.type.scanFail');
        }
        // busy 时按钮自己写「扫描中」，这行就留通用说明，别同一句话出现两次。
        return t('panel.type.fontHint');
      };
      // 宿主外观里设的正文字体：设了就以它为准，必须在这一行说清楚（否则「选了半天没反应」）。
      const hostText = zrHostTextFont();
      // 字体下拉的选项集合（随包 + 扫描到的系统字体；系统字体按「中文字体 / 系统字体」分组，
      // 中文组置顶 —— 理由见 21-panel.js 的 font-choices 那段注释）。
      const fontSets = zrFontChoices();
      // 按时段自动换主题：三个下拉只列内置主题（理由见 10-themes 的 AUTO_SLOT_FALLBACK 注释）。
      const autoSlots = Array.isArray(pref.autoSlots) ? pref.autoSlots : AUTO_SLOT_FALLBACK;
      const autoThemeOptions = function () {
        return THEME_IDS.map(function (id) {
          return [id, themeLabelOf((THEMES[id] && THEMES[id].label) || id)];
        });
      };
      const setAutoSlot = function (index, id) {
        const next = autoSlots.slice();
        next[index] = id;
        set({ autoSlots: next });
      };
      // 对话宽度输入框：空 = 自适应（删掉宿主偏好键，宿主走自己的公式），否则夹到 [640, 1600]。
      // 值写进**宿主自己的**偏好键（dsh.conversation.contentWidth），宿主据此写内联变量 ——
      // 面板设置与拖动手柄从此共用一条通道，不会互相覆盖。此前插件用 `!important` 的样式表
      // 规则压过宿主的内联值，拖拽被压成「跟手但回弹」（issue #3，2026-12-13）。
      // 插件自己的 pref.chatWidth 仍然记一份，跟着偏好镜像走（换 origin 时由它补写回宿主键）。
      // 边打字边裁剪会把「8」立刻变成「640」，所以只在失焦/回车时提交。
      const commitChatWidth = function (raw) {
        const s = String(raw == null ? '' : raw).trim();
        if (!s) { zrSetHostWidthPref(0); set({ chatWidth: 0 }); zrApplyHostWidth(0); return; }
        const n = parseInt(s, 10);
        if (!isFinite(n)) { zrSetHostWidthPref(0); set({ chatWidth: 0 }); zrApplyHostWidth(0); return; }
        const v = Math.max(640, Math.min(1600, Math.round(n)));
        zrSetHostWidthPref(v);
        set({ chatWidth: v });
        zrApplyHostWidth(v);
      };

      // ---- 自定义主题的增删改 ----
      // 预览只 setPref（改组件 state，不落盘），保存才 writePref —— 否则「取消」会留下痕迹。
      const previewCustom = function (next, previewScheme) {
        const mergedCustoms = customs.map(function (c) { return c.id === next.id ? next : c; });
        const merged = {
          ...pref,
          theme: next.id,
          customThemes: mergedCustoms,
          mode: previewScheme === 'light' || previewScheme === 'dark' ? previewScheme : pref.mode,
        };
        setPref(merged);
        schedulePreview(merged);
      };
      // 新建/复制只进内存，保存才落盘：以前新建即写，取消只靠内存回收 ——
      // 新建后不保存直接刷新/关面板，列表里会白多一套「自定义 N」。
      const addLocalCustom = function (spec) {
        const merged = { ...pref, theme: spec.id, customThemes: customs.concat([spec]) };
        setPref(merged);
        schedulePreview(merged);
        return spec;
      };
      // 编辑器预览用的「只改宿主 + 本地 state，不落盘」的明暗切换。
      // 原来直接用 syncMode：它会把 mode 写进 localStorage，取消编辑后本地偏好也停在 light。
      const previewMode = function (v) {
        writeHostMode(v);
        setPref({ ...pref, mode: v });
      };
      // ---- 从图片取色（纯本地，不上传）----
      const openEditor = function (spec) {
        // 两个弹层互斥：同时开着会叠两层 aria-modal，键盘行为互相打架。
        setJsonIO(null);
        setModeBeforeEdit(pref.mode);
        setThemeBeforeEdit(pref.theme);
        setEditing(spec);
      };
      const newCustom = function () {
        if (customs.length >= CUSTOM_MAX) { alert(t('panel.custom.limitErr', { n: CUSTOM_MAX })); return; }
        const base = THEME_IDS.indexOf(pref.theme) !== -1 ? pref.theme : (currentCustom ? currentCustom.base : 'zhuoer');
        const spec = {
          id: 'c' + Date.now().toString(36), label: t('panel.custom.newLabel', { n: customs.length + 1 }),
          base: base, dark: {}, light: {},
          // 新建主题默认「不用底图」。
          // 老数据里的空 source 含义是「跟随全局底图」，那是历史语义，不迁移、不改变观感；
          // 但新主题不该在用户没选过的情况下突然继承一张全局底图。
          bg: { source: 'none' },
        };
        setCreatedId(spec.id);
        addLocalCustom(spec);
        openEditor(spec);
      };
      // 风格预设从编辑器挪到面板后：点一下 = 用这套配方新建一条自定义主题，
      // 随后直接打开编辑器继续微调。预设里的 __mono__ 是下拉里的「等宽」占位，
      // 落进主题前换成真正的等宽族名，否则 applyTokens 会拿到一个不存在的字族。
      const newFromPreset = function (p) {
        if (!p) return;
        if (customs.length >= CUSTOM_MAX) { alert(t('panel.custom.limitErr', { n: CUSTOM_MAX })); return; }
        const base = THEME_IDS.indexOf(pref.theme) !== -1 ? pref.theme : (currentCustom ? currentCustom.base : 'zhuoer');
        const fam = function (v) { return v === '__mono__' ? 'JetBrains Mono' : (v || ''); };
        const spec = {
          id: 'c' + Date.now().toString(36),
          label: t('preset.' + p.id),
          base: base,
          light: { ...p.light },
          dark: p.dark ? { ...p.dark } : {},
          autoDark: p.autoDark === true,
          radiusScale: p.radius,
          font: { body: fam(p.body), chat: fam(p.chat) },
          bg: { source: 'none' },
        };
        setCreatedId(spec.id);
        addLocalCustom(spec);
        openEditor(spec);
      };
      const saveCustom = function (draft) {
        // 走与 AI/导入同一条校验：token 键白名单 + 六位 hex + 字体字符白名单。
        // 以前这里直接写 draft，非法字段会绕过 sanitizeCustomSpec 进库。
        const safe = sanitizeCustomSpec(draft);
        if (!safe) return;
        const next = customs.map(function (c) { return c.id === safe.id ? safe : c; });
        // mode 用进编辑器前的值还原：预览期间它被临时改成正在编辑的 scheme。
        // 写失败就保持编辑器打开（草稿还在），别把「没保存」演成「已保存」。
        const res = set({ customThemes: next, theme: safe.id, mode: modeBeforeEdit || pref.mode });
        if (!res.ok) return;
        setCreatedId(null);
        // 保存同样要把宿主明暗还原成编辑前的值，否则两端又会不一致。
        if (modeBeforeEdit) { try { writeHostMode(modeBeforeEdit); } catch (e) { /* ignore */ } }
        setEditing(null);
        setModeBeforeEdit(null);
      };
      const cancelCustom = function () {
        // 取消必须把宿主明暗一起还原：编辑期间「填入」会调 onSwitchToLight，
        // 那是真的把宿主 preference 写成 light —— 只重置本地 state 会让整个应用停在浅色。
        const back = modeBeforeEdit;
        // 取消 = 放弃这次编辑：本次新建/复制出来的那条要从列表里收走，主题回到进编辑器之前。
        if (createdId) {
          const rest = customs.filter(function (c) { return c.id !== createdId; });
          set({ customThemes: rest, theme: themeBeforeEdit || 'zhuoer' });
        }
        setCreatedId(null);
        setEditing(null);
        setModeBeforeEdit(null);
        if (back) { try { writeHostMode(back); } catch (e) { /* ignore */ } }
        setPref(readPref());
        applyTokens(themeRef, readPref());
      };
      const duplicateCustom = function () {
        if (!currentCustom) return;
        if (customs.length >= CUSTOM_MAX) { alert(t('panel.custom.limitErr', { n: CUSTOM_MAX })); return; }
        const copy = JSON.parse(JSON.stringify(currentCustom));
        copy.id = 'c' + Date.now().toString(36);
        copy.label = (currentCustom.label + t('panel.custom.copySuffix')).slice(0, 24);
        setCreatedId(copy.id);
        addLocalCustom(copy);
        openEditor(copy);
      };
      const exportCustom = function () {
        if (!currentCustom) return;
        // 与编辑器互斥：同时开两个弹层会让 aria-modal 叠加、Tab 行为打架。
        setEditing(null);
        // 底图本体在本机 IndexedDB，JSON 里只有一个引用键；导出时把键摘掉，
        // 避免对方导入后拿到一个指向不存在图片的引用（表现为「导入成功但底图空白」）。
        const spec = JSON.parse(JSON.stringify(currentCustom));
        if (spec.bg && spec.bg.key) spec.bg = { source: 'none' };
        setJsonIO({ mode: 'export', text: JSON.stringify(spec, null, 2) });
      };
      const doImport = function () {
        let parsed = null;
        try { parsed = JSON.parse(jsonIO.text); } catch (e) { parsed = null; }
        // 整库备份（导出全部的产物）：偏好 + 底图本体一起还原。
        if (parsed && parsed.kind === 'zhuoer-backup' && parsed.pref && typeof parsed.pref === 'object' && !Array.isArray(parsed.pref)) {
          doImportAll(parsed);
          return;
        }
        let spec = null;
        try { spec = sanitizeCustomSpec(JSON.parse(jsonIO.text)); } catch (e) { spec = null; }
        if (!spec) {
          setJsonIO({ mode: 'import', text: jsonIO.text, err: t('panel.io.parseErr') });
          return;
        }
        if (customs.length >= CUSTOM_MAX) {
          setJsonIO({ mode: 'import', text: jsonIO.text, err: t('panel.custom.limitErr', { n: CUSTOM_MAX }) });
          return;
        }
        if (customs.some(function (c) { return c.id === spec.id; })) spec.id = 'c' + Date.now().toString(36);
        const res = set({ customThemes: customs.concat([spec]), theme: spec.id });
        if (!res.ok) {
          setJsonIO({ mode: 'import', text: jsonIO.text, err: t('panel.alert.prefStore') });
          return;
        }
        setJsonIO(null);
      };
      // ---- 从 Ztheme 分享链接导入（https://www.ztheme.com.cn/themes/<slug>）----
      // 抓取与转换都在宿主半边做（同源端点代理，避开 dsh-app:// 的 CSP 与跨域限制）；
      // 客户端只做三件事：轻校验 URL 形态（不对就当场提示，不发请求）→ 调端点 →
      // 拿到 spec 后走与 JSON 导入同一条 sanitize / 上限 / 落库链路。
      // id 由 slug 派生（ztheme-<slug>），所以同一链接再导入 = 覆盖更新那份自定义主题。
      // 只支持「内置 + 已发布到社区」的主题：公开 registry 查不到未发布草稿，
      // 404 统一提示「链接有误或还没发布」。
      const doZthemeImport = function () {
        if (ztBusy) return;
        const raw = ztUrl.trim();
        const m = /^https?:\/\/(www\.)?ztheme\.com\.cn\/(r\/)?themes\/([a-z0-9-]{1,64})(\.json)?\/?$/i.exec(raw);
        if (!raw || !m) {
          setZtErr(t('panel.zt.errUrl'));
          return;
        }
        setZtBusy(true);
        setZtErr('');
        // finish：统一收尾。保留输入（只清 busy），把错误码翻成人话；params 供带 {n} 的文案。
        const finish = function (errKey, params) {
          setZtBusy(false);
          setZtErr(errKey ? t(errKey, params) : '');
        };
        fetch('/dsh-zhuoer-theme/api/ztheme-import?url=' + encodeURIComponent(raw), {
          headers: { 'x-zhuoer-client': '1' }, cache: 'no-store',
        }).then(function (res) {
          // 状态码先分流（400/404/429/5xx 的响应体没有 spec，不必读）。
          if (res.status === 400) { finish('panel.zt.errUrl'); return; }
          if (res.status === 404) { finish('panel.zt.errMissing'); return; }
          if (res.status === 429 || res.status >= 502) { finish('panel.zt.errNet'); return; }
          res.json().then(function (j) {
            if (!res.ok || !j || !j.spec) { finish('panel.zt.errConvert'); return; }
            // 与 AI 生成 / JSON 导入同一条校验：token 键白名单 + 六位 hex + 字体字符白名单。
            const safe = sanitizeCustomSpec(j.spec);
            if (!safe) { finish('panel.zt.errConvert'); return; }
            const existing = customs.some(function (c) { return c.id === safe.id; });
            if (!existing && customs.length >= CUSTOM_MAX) {
              finish('panel.custom.limitErr', { n: CUSTOM_MAX });
              return;
            }
            const next = existing
              // 覆盖更新：服务端 spec 只有色板，不带 bg；整体替换会把你之前给这套主题
              // 绑的底图引用抹掉（表现为「重新导入一次，底图丢了」）。所以 bg 沿用旧值。
              ? customs.map(function (c) {
                  if (c.id !== safe.id) return c;
                  const keepBg = c.bg && (c.bg.source === 'image' || c.bg.source === 'theme');
                  return keepBg ? Object.assign({}, safe, { bg: c.bg }) : safe;
                })
              : customs.concat([safe]);
            const res2 = set({ customThemes: next, theme: safe.id });
            if (!res2 || !res2.ok) { finish('panel.alert.prefStore'); return; }
            setZtUrl('');
            setZtBusy(false);
            setZtErr('');
            setLiveMsg(t('panel.zt.done', { label: safe.label }));
          }, function () { finish('panel.zt.errNet'); });
        }, function () { finish('panel.zt.errNet'); });
      };
      // ---- 整库导出 / 导入（M1）----
      // 为什么需要：README 一直写着「自定义主题与全部偏好可导出 JSON、导入还原」，
      // 而实际只有「导出当前这一套、且把底图剥掉」。于是「恢复默认设置」这个
      // 不可逆操作之前，用户没有任何兜底手段 —— 而它删掉的正是底图本体。
      // 这里的导出**含底图本体**（从 IndexedDB 读 data URL），导入时写回去。
      const exportAll = function () {
        try {
          const raw = JSON.parse(window.localStorage.getItem(STORE) || '{}');
          const keys = {};
          for (const c of (Array.isArray(raw.customThemes) ? raw.customThemes : [])) {
            const b = c && c.bg;
            if (!b) continue;
            if (b.key) keys[b.key] = 1;
            if (b.keyLight) keys[b.keyLight] = 1;
          }
          const pack = function (images) {
            return { ezv: 1, kind: 'zhuoer-backup', at: new Date().toISOString(), pref: raw, images: images };
          };
          idbAll().then(function (pairs) {
            const images = {};
            for (const p of pairs) if (p[1] && keys[p[0]]) images[p[0]] = p[1];
            setJsonIO({ mode: 'export', backup: true, text: JSON.stringify(pack(images), null, 2) });
          }).catch(function () {
            // 读不到 IDB 也要能导出偏好：明确把 images 留空，导入时按「缺图」处理。
            setJsonIO({ mode: 'export', backup: true, text: JSON.stringify(pack({}), null, 2) });
          });
        } catch (e) { /* ignore */ }
      };
      const doImportAll = function (pack) {
        const imgs = pack.images && typeof pack.images === 'object' ? pack.images : {};
        const keys = Object.keys(imgs).filter(function (k) {
          return /^img_[a-z0-9]{4,32}$/.test(k) && typeof imgs[k] === 'string' && imgs[k].indexOf('data:image/') === 0;
        });
        Promise.all(keys.map(function (k) {
          return idbPut(k, imgs[k]).then(function () { zrBgCacheSet(k, imgs[k]); }).catch(function () { /* 单张失败不影响其余 */ });
        })).then(function () {
          // 整库导入与单套导入走同一条校验：自定义主题逐条过 sanitizeCustomSpec，
          // 再按上限截断。以前是把 pack.pref 原样写回，非法 token/超长 label 都能进库。
          const prefIn = pack.pref && typeof pack.pref === 'object' && !Array.isArray(pack.pref) ? pack.pref : {};
          const customsIn = Array.isArray(prefIn.customThemes) ? prefIn.customThemes : [];
          const cleanCustoms = customsIn.slice(0, CUSTOM_MAX).map(sanitizeCustomSpec).filter(Boolean);
          const next = { ...prefIn, customThemes: cleanCustoms, savedAt: Date.now() };
          let ok = false;
          try { window.localStorage.setItem(STORE, JSON.stringify(next)); ok = true; } catch (e) { ok = false; }
          if (!ok) {
            // 配额满：保持浮层打开并说明原因，不要关掉弹层演成「已导入」。
            setJsonIO({ mode: 'import', text: jsonIO.text, err: t('panel.alert.prefStore') });
            return;
          }
          try { zrPushPrefMirror(next); } catch (e) { /* ignore */ }
          setPref(readPref());
          emitChange();
          setJsonIO(null);
        });
      };
      const deleteCustom = function () {        if (!currentCustom) return;
        if (!deleteArmed) { setDeleteArmed(true); return; }
        setDeleteArmed(false);
        // 主题自带的底图一并从 IndexedDB 清掉，否则删一个主题留一张图，越堆越多。
        // ⚠️ 两张都要删：对话生成的主题每套**带两张**（明/暗，key + keyLight），
        // 只删 key 等于每删一套永久留下 1 张孤儿图（实测：IDB 只增不减）。
        const bg = (currentCustom && currentCustom.bg) || null;
        if (bg) {
          for (const slot of ['key', 'keyLight']) {
            const k = bg[slot];
            if (!k) continue;
            try {
              idbDelete(k).then(function () { imageCache.delete(k); zrBgRevoke(k); }).catch(function () { /* ignore */ });
            } catch (e) { /* ignore */ }
          }
        }
        set({
          customThemes: customs.filter(function (c) { return c.id !== currentCustom.id; }),
          theme: currentCustom.base,
        });
        setEditing(null);
      };

      // 顺序与宿主「设置-通用设置」的三态一致：浅色 / 深色 / 跟随系统。
      // 模式选项文案随语言变化：用函数在渲染时取。
      const modes = function () { return [['light', t('panel.theme.optLight')], ['dark', t('panel.theme.optDark')], ['auto', t('panel.theme.optAuto')]]; };
      // 选项文案随语言变化：用函数在渲染时取，避免把语言烤进常量。
        const sources = function () { return [['none', t('panel.bg.optNone')], ['theme', t('panel.bg.optTheme')], ['image', t('panel.bg.optImage')]]; };
      const styles = function () { return [['fade', t('panel.bg.optFade')], ['full', t('panel.bg.optFull')]]; };
      // 字号档位文案随语言变化：用函数在渲染时取词。
    const scales = function () {
      return [[90, t('panel.scale.small')], [100, t('panel.scale.default')], [110, t('panel.scale.large')], [125, t('panel.scale.xl')], [140, t('panel.scale.xxl')]];
    };
      const labelOf = function (list, v) {
        for (let i = 0; i < list.length; i++) { if (list[i][0] === v) return list[i][1]; }
        return String(v);
      };

      // liveScheme 由 applyTokens 写入：面板拿不到 ctx.theme，
      // 只能靠这条共享值判断「当前实际是深还是浅」。
      const scheme = liveScheme;
      // 三态显示以宿主偏好为准（通用设置里改过，这里立即跟着变）；宿主不可用时退回本地 pref。
      const modeNow = hostMode() || pref.mode;
      // 写入方向：先改宿主偏好（另一个设置页会同步），再落本地镜像，保持两端一致。
      function syncMode(v) {
        writeHostMode(v);
        set({ mode: v });
      }
      const customs = pref.customThemes || [];
      const currentCustom = customSpec(pref);
      // 自定义配色区里的试样用「这套自定义主题在当前明暗下算出来的 token」上色。
      const currentCustomTokens = currentCustom ? buildCustomTokens(currentCustom, scheme) : null;
      const themeDef = THEMES[pref.theme] || {};
      const themeName = themeLabelOf((currentCustom && currentCustom.label) || themeDef.label || pref.theme);
      const accents = accentOptions(effectiveThemeId(pref), scheme, pref.accent);
      const accentNow = pref.accent || accents[0] || '#000000';
      const bgOn = pref.bgSource !== 'none';
      // 底图不透明度有两个来源：全局 pref.bgOpacity 与「自定义主题自带的 bg.opacity」。
      // 后者在 bgCssFor 里**覆盖**前者（specBg.opacity 优先），所以面板滑块必须显示并编辑
      // 真正生效的那个数——否则用户拖了半天没反应，还以为滑块坏了（2026-11-27 实测报障）。
      const specBgOpacity = (currentCustom && currentCustom.bg && typeof currentCustom.bg.opacity === 'number')
        ? currentCustom.bg.opacity : null;
      const shownBgOpacity = specBgOpacity === null ? pref.bgOpacity : specBgOpacity;
      const setBgOpacity = function (v) {
        if (specBgOpacity === null) { set({ bgOpacity: v }); return; }
        const next = (pref.customThemes || []).map(function (c) {
          if (c.id !== currentCustom.id) return c;
          return { ...c, bg: { ...c.bg, opacity: v } };
        });
        // 同时把全局值跟上：切到别的主题时滑块停在同一个位置，不会突然跳。
        set({ customThemes: next, bgOpacity: v });
      };
      const scalePx = Math.round(16 * pref.fontScale / 100);

      // 底图：压到最长边 1280 + JPEG 0.72，原图动辄几 MB，直接塞 localStorage 会超限。
      const pickImage = function (file) {
        if (file.size > IMG_MAX_BYTES) {
          try { window.alert(t('panel.alert.imgMax')); } catch (e) { /* ignore */ }
          return;
        }
        const reader = new FileReader();
        reader.onload = function () {
          try {
            const img = new Image();
            img.onload = function () {
              const max = 1280;
              const scale = Math.min(1, max / Math.max(img.width, img.height));
              const cv = document.createElement('canvas');
              cv.width = Math.round(img.width * scale);
              cv.height = Math.round(img.height * scale);
              const cx = cv.getContext('2d');
              if (cx) cx.drawImage(img, 0, 0, cv.width, cv.height);
              const dataUrl = cv.toDataURL('image/jpeg', 0.72);
              // 先试写再真写：放不下时给明确提示，而不是让 setItem 静默失败
              try {
                const probeKey = STORE + ':probe';
                window.localStorage.setItem(probeKey, dataUrl);
                window.localStorage.removeItem(probeKey);
              } catch (err) {
                try { window.alert(t('panel.alert.imgStore')); } catch (e2) { /* ignore */ }
                return;
              }
              set({ bgImage: dataUrl, bgSource: 'image' });
            };
            img.src = String(reader.result);
          } catch (e) { set({ bgImage: String(reader.result), bgSource: 'image' }); }
        };
        reader.readAsDataURL(file);
      };

      // 品牌位图片：比底图小得多（徽标高约 24px），压到最长边 512 就够，直接存 localStorage。
      // 存 PNG 而不是 JPEG：换掉的 logo 大多是透明底，转 JPEG 会糊成一块白/黑。
      const pickBrand = function (file) {
        if (file.size > IMG_MAX_BYTES) {
          try { window.alert(t('panel.alert.imgMax')); } catch (e) { /* ignore */ }
          return;
        }
        const reader = new FileReader();
        reader.onload = function () {
          try {
            const img = new Image();
            img.onload = function () {
              const max = 512;
              const scale = Math.min(1, max / Math.max(img.width, img.height));
              const cv = document.createElement('canvas');
              cv.width = Math.max(1, Math.round(img.width * scale));
              cv.height = Math.max(1, Math.round(img.height * scale));
              const cx = cv.getContext('2d');
              if (cx) cx.drawImage(img, 0, 0, cv.width, cv.height);
              set({ brandImage: cv.toDataURL('image/png'), brandLogo: true });
            };
            img.src = String(reader.result);
          } catch (e) { /* ignore */ }
        };
        reader.readAsDataURL(file);
      };

      // 重置 = 删掉存储键本身，而不是写一份「默认值对象」：
      // readPref 对缺字段有内置默认，删键才是真正的「回到初始状态」，
      // 也避免以后新增字段时重置漏写一个。
      const resetAll = function () {
        try { window.localStorage.removeItem(STORE); } catch (e) { /* ignore */ }
        // 宿主端那份偏好镜像也要清：只清本地的话，下次启动拉取会把旧偏好拉回来，
        // 于是「重置」被撤销 —— 而且回来的主题底图永远补不上（底图字节不在镜像里）。
        try { zrClearPrefMirror(); } catch (e) { /* ignore */ }
        // localStorage 之外还有 IDB：主题底图本体在那里，不清就是无主数据。
        try { idbClearAll().then(function () { imageCache.clear(); zrBgRevokeAll(); }).catch(function () { /* ignore */ }); } catch (e) { /* ignore */ }
        // A2：用户上传的底图还有**服务端**那份（~/.dsh/dsh-zhuoer-theme/user-images/）。
        // 「恢复默认设置」的语义是「回到初始状态」，留着它就等于没重置 ——
        // 而且这是用户唯一一条明确的「把照片从磁盘上清干净」的路径（A2 选的就是这个方案）。
        try { zrDeleteUserImages(); } catch (e) { /* ignore */ }
        setPref(readPref());
        emitChange();
        setResetArmed(false);
      };

      return h('div', { className: 'zp-root', ref: rootRef },
        h('style', null, PANEL_CSS),
        jsonIO
          ? h(JsonModal, {
              state: jsonIO,
              onClose: function () { setJsonIO(null); },
              onChange: function (text) { setJsonIO({ mode: jsonIO.mode, text: text }); },
              onImport: doImport,
            })
          : null,
        editing
          ? h(ThemeEditor, {
              key: editing.id,
              spec: editing,
              scheme: scheme,
              onPreview: previewCustom,
              onSave: saveCustom,
              onClose: cancelCustom,
              // sharp 是全局偏好，编辑器只读它、并把开关结果交回面板写入（别让编辑器直接碰 pref/set）。
              sharp: pref.sharp === true,
              onSharp: function (v) { set({ sharp: v }); },
              // 填入取色/AI 结果时把应用明暗切到浅色，
              // 否则深色系统下用户看到的是反推结果，会以为"取色取错了"。
              // 只改宿主与本地 state，不落盘：modeBeforeEdit 保持「进编辑器前」的值，
              // 取消时才能回到原样（以前这里改写 modeBeforeEdit，取消后停在浅色）。
              onSwitchToLight: function () {
                if (modeNow !== 'light') previewMode('light');
              },
            })
          : null,
        h('div', { className: 'zp-hd' },
          h('div', { className: 'zp-hd-row' },
            h('div', { className: 'zp-hd-t' }, t('panel.header.title')),
            // 当前主题名前的 3px 书脊取当前主题/强调色的真实值，是一条会随主题变化的细线。
            h('span', { className: 'zp-hd-cur', style: { '--zp-hd-accent': accentNow } }, themeName)
          ),
          h('div', { className: 'zp-hd-m' },
            h('span', null, labelOf(modes(), modeNow)),
            h('span', null, t('panel.header.count', { n: THEME_IDS.length })),
            h('span', { className: 'zp-live' }, t('panel.header.live'))
          )
        ),
        // 视觉隐藏的播报区：只在内容变化时被屏读读出。
        h('div', { className: 'zp-sr', 'aria-live': 'polite', 'aria-atomic': 'true' }, liveMsg),
        // 首次引导条（2026-12-02 评审 D4）：插件装完就静默接管了配色，用户第一次进面板时
        // 给一条人话说明 + 关闭动作；关闭写 pref.introSeen，之后不再出现。
        // 位置：紧跟标题下方、其余提示条之前——它是「这是什么 / 我该怎么办」的第一句话。
        (!pref.introSeen)
          ? h('div', { className: 'zp-note', role: 'status' },
              t('panel.intro.note', { theme: themeName, reset: t('panel.reset.label') }),
              h('button', {
                type: 'button', className: 'zp-btn',
                onClick: function () {
                  try { writePref({ introSeen: true }); } catch (e) { /* ignore */ }
                  setPref(readPref());
                },
              }, t('panel.intro.close'))
            )
          : null,
        (!droppedDismissed && pref.droppedCustomIds && pref.droppedCustomIds.length)
          ? h('div', { className: 'zp-note', role: 'status' },
              t('panel.custom.dropped', {
                n: pref.droppedCustomIds.length,
                max: CUSTOM_MAX,
                // 给**主题名**而不是内部 id：id 形如 c1a2b3，用户无从对应是哪一套（评审 S4）。
                // 排队里的那几套在 customThemes 里还留着（zrMergePref 按 id 保留），所以查得到名字。
                names: pref.droppedCustomIds.map(function (id) {
                  const hit = (pref.customThemes || []).filter(function (c) { return c && c.id === id; })[0];
                  return hit ? themeLabelOf(hit.label || id) : id;
                }).join('、'),
              }),
              h('button', { type: 'button', className: 'zp-btn', onClick: function () { setDroppedDismissed(true); } }, t('panel.custom.droppedClose'))
            )
          : null,
        // 底图丢失提示（2026-12-01 真机坐实）：pref 说有底图、IndexedDB 里那张图不在
        // （换 origin / 换浏览器 / 清站点数据都会这样 —— pref 能从服务端镜像恢复，图字节不能）。
        // 以前只有诊断日志里记一笔 bgUrl:""，用户只看到「底图没了」，没有任何解释。
        // 这里给一条人话提示 + 一个「知道了」的关闭动作。
        (!bgMissingDismissed && bgMissing)
          ? h('div', { className: 'zp-note', role: 'status' },
              t('panel.bg.missing'),
              h('button', {
                type: 'button', className: 'zp-btn',
                onClick: function () { setBgMissingDismissed(true); },
              }, t('panel.bg.missingClose'))
            )
          : null,

        // 1. 主题库：内置 + 自定义 + 新建，全部用界面试样呈现。
        h(Section, { title: t('panel.theme.title'), note: t('panel.theme.note') },
          h(Row, { label: t('panel.theme.modeRow') },
            h(Pills, { label: t('panel.theme.modeAria'), opts: modes(), value: modeNow,
              onChange: function (v) { syncMode(v); } })
          ),
          h('div', { className: 'zp-ths', role: 'radiogroup', 'aria-label': t('panel.theme.title') },
            THEME_IDS.map(function (id) {
              return h(Swatch, {
                key: id, id: id, def: THEMES[id], scheme: scheme,
                active: pref.theme === id,
                onPick: function (x) { set({ theme: x }); setLiveMsg(t('panel.a11y.live', { label: themeLabelOf((THEMES[x] && THEMES[x].label) || x) })); },
              });
            }),
            customs.map(function (spec) {
              return h(Swatch, {
                key: spec.id, id: spec.id, scheme: scheme,
                def: {
                  label: spec.label,
                  dark: buildCustomTokens(spec, 'dark'),
                  light: buildCustomTokens(spec, 'light'),
                },
                active: pref.theme === spec.id,
                onPick: function (x) { set({ theme: x }); setLiveMsg(t('panel.a11y.live', { label: themeLabelOf((THEMES[x] && THEMES[x].label) || x) })); },
              });
            }),
            h('button', {
              type: 'button', className: 'zp-th zp-th-add', title: t('panel.theme.addTitle'),
              onClick: newCustom,
            },
              h('span', { className: 'zp-th-p-add', 'aria-hidden': 'true' }, '+'),
              h('span', { className: 'zp-th-n' }, h('span', { className: 'zp-th-nm' }, t('panel.theme.addLabel')))
            )
          ),
          h('div', { className: 'zp-cus-acts' },
            h('button', {
              type: 'button', className: 'zp-btn',
              onClick: function () { setEditing(null); setJsonIO({ mode: 'import', text: '' }); },
            }, t('panel.theme.importJson')),
            // Ztheme 链接导入：输入框 + 确认。回车等同点「导入」；空输入禁用按钮。
            h('div', { className: 'zp-zt' },
              h('input', {
                type: 'url', className: 'zp-zt-in', spellCheck: false,
                placeholder: t('panel.zt.placeholder'), 'aria-label': t('panel.zt.aria'),
                value: ztUrl, disabled: ztBusy,
                onChange: function (ev) { setZtUrl(ev.target.value); if (ztErr) setZtErr(''); },
                onKeyDown: function (ev) {
                  if (ev.key === 'Enter') { ev.preventDefault(); doZthemeImport(); }
                },
              }),
              h('button', {
                type: 'button', className: 'zp-btn zp-btn-pri zp-zt-btn',
                disabled: ztBusy || !ztUrl.trim(),
                onClick: doZthemeImport,
              }, ztBusy ? t('panel.zt.busy') : t('panel.zt.go'))
            )
          ),
          // 说明文字：带一条示例链接（新标签页打开 Ztheme 主题页，方便复制链接）。
          h('div', { className: 'zp-hint' },
            t('panel.zt.hint') + ' ',
            h('a', {
              href: 'https://www.ztheme.com.cn/themes/pixel-hellfire',
              target: '_blank', rel: 'noreferrer', className: 'zp-zt-link',
            }, t('panel.zt.example'))
          ),
          ztErr ? h('div', { className: 'zp-ed-err', role: 'alert' }, ztErr) : null
        ),

        // 2. 风格预设：配方签 = 三段色脊（底 / 品牌 / 次色）+ 名称。
        // 选中后生成一套可继续微调的自定义主题，而不是在编辑器深处再放一排按钮。
        h(Section, { title: t('panel.ed.presets'), note: t('panel.presets.note') },
          h('div', { className: 'zp-recipes' },
            STYLE_PRESETS.map(function (p) {
              const light = p.light || {};
              const pv = {};
              if (light['--dsw-alias-bg-base']) pv['--zp-pre-bg'] = light['--dsw-alias-bg-base'];
              if (light['--dsw-alias-brand-primary']) pv['--zp-pre-brand'] = light['--dsw-alias-brand-primary'];
              const accent = light['--dsw-alias-trajectory-accent'] || light['--dsw-alias-brand-primary'];
              if (accent) pv['--zp-pre-accent'] = accent;
              return h('button', {
                key: p.id, type: 'button', className: 'zp-recipe', style: pv,
                title: t('panel.ed.presetTitle', {
                  label: t('preset.' + p.id), radius: p.radius,
                  body: p.body === '__mono__' ? t('panel.ed.mono') : (p.body || ''),
                }),
                onClick: function () { newFromPreset(p); },
              },
                h('span', { className: 'zp-recipe-spine', 'aria-hidden': 'true' }),
                h('span', { className: 'zp-recipe-nm' }, t('preset.' + p.id))
              );
            })
          )
        ),

        // 3. 自定义配色：选中自定义主题时给出「编辑 / 复制 / 导出 / 删除」；
        // 内置主题下只留一个明确的「新建」入口，不把动作按钮悬在半空。
        h(Section, { title: t('panel.custom.title'), note: t('panel.custom.note') },
          currentCustom
            ? h('div', { className: 'zp-cus' },
                h('div', { className: 'zp-cus-hd' },
                  currentCustomTokens
                    ? h(Specimen, { className: 'zp-cus-pv', vars: specimenVars(currentCustomTokens) })
                    : null,
                  h('div', { className: 'zp-cus-info' },
                    h('div', { className: 'zp-cus-nm' }, themeName),
                    h('div', { className: 'zp-cus-note' },
                      t('panel.custom.basedOn', {
                        theme: themeLabelOf((THEMES[currentCustom.base] && THEMES[currentCustom.base].label) || currentCustom.base),
                      }))
                  )
                ),
                h('div', { className: 'zp-cus-acts' },
                  h('button', { type: 'button', className: 'zp-btn zp-btn-pri', onClick: function () { openEditor(currentCustom); } }, t('panel.theme.edit')),
                  h('button', { type: 'button', className: 'zp-btn', onClick: duplicateCustom }, t('panel.theme.duplicate')),
                  h('button', { type: 'button', className: 'zp-btn', onClick: exportCustom }, t('panel.theme.exportJson')),
                  h('button', {
                    type: 'button', className: 'zp-btn' + (deleteArmed ? ' is-armed' : ''), 'data-tone': 'danger',
                    onClick: deleteCustom,
                  }, deleteArmed ? t('panel.theme.deleteConfirm') : t('panel.theme.delete'))
                ),
                // 武装态才提示「底图一并清除、不可恢复」：平时不占地方，点了才说要失去什么。
                deleteArmed
                  ? h('div', { className: 'zp-hint is-warn' }, t('panel.theme.deleteWarn'))
                  : null
              )
            : h('div', { className: 'zp-cus' },
                h('div', { className: 'zp-hint' }, t('panel.custom.empty')),
                h('div', { className: 'zp-cus-acts' },
                  h('button', { type: 'button', className: 'zp-btn zp-btn-pri', onClick: newCustom }, t('panel.theme.addLabel'))
                )
              )
        ),

        // 4. 全局偏好：一条连续的台账，组内聚、组间用 1px 细线呼吸。
        h(Section, { title: t('panel.prefs.title'), note: t('panel.prefs.note') },
          // 纯配色模式放在最前：它是「出问题时缩回最小面」的开关，应该一眼可见。
          h(PrefGroup, { title: t('panel.pure.title'), note: t('panel.pure.note') },
            h(Row, { label: t('panel.pure.toggle') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: pref.pureColor === true,
                  onChange: function (ev) { set({ pureColor: Boolean(ev.target.checked) }); },
                }),
                t('panel.pure.toggleHint')
              ),
              pref.pureColor ? h('span', { className: 'zp-hint' }, t('panel.pure.onHint')) : null
            )
          ),
          // 纯配色模式开启时，底图整组被接管（zrEffectivePref 强制 bgSource=none、bgImage=''）。
          // 置灰而不是隐藏：让用户看得见「这些设置还在，只是当前模式不让它们生效」。
          h(PrefGroup, {
            title: t('panel.bg.title'), note: t('panel.bg.note'),
            off: pref.pureColor === true,
            offNote: pref.pureColor === true ? t('panel.pure.offHint') : '',
          },
            h(Row, { label: t('panel.bg.sourceRow') },
              h(Pills, { label: t('panel.bg.sourceAria'), opts: sources(), value: pref.bgSource,
                onChange: function (v) { set({ bgSource: v }); } })
            ),
            pref.bgSource === 'image'
              ? h(Row, { label: t('panel.bg.imageRow') },
                  h('label', { className: 'zp-btn zp-file' }, t('panel.bg.pick'),
                    h('input', {
                      type: 'file', accept: 'image/*',
                      onChange: function (ev) {
                        const file = ev.target.files && ev.target.files[0];
                        // 选同一个文件不会再触发 change，先清空 value 才能重选
                        try { ev.target.value = ''; } catch (e) { /* ignore */ }
                        if (file) pickImage(file);
                      },
                    })
                  ),
                  pref.bgImage ? h('img', { className: 'zp-thumb', alt: t('panel.bg.previewAlt'), src: pref.bgImage }) : null,
                  pref.bgImage
                    ? h('button', {
                        type: 'button', className: 'zp-btn',
                        onClick: function () { set({ bgImage: '', bgSource: 'none' }); },
                      }, t('panel.bg.remove'))
                    : h('span', { className: 'zp-hint' }, t('panel.bg.formatHint'))
                )
              : null,
            h('div', { className: 'zp-grp-b' },
              h(Row, { label: t('panel.bg.styleRow') },
                h(Pills, { label: t('panel.bg.styleAria'), opts: styles(), value: pref.bgStyle,
                  onChange: function (v) { set({ bgStyle: v }); } })
              ),
              h(Row, { label: t('panel.bg.opacityRow') },
                h('input', {
                  type: 'range', className: 'zp-range', min: 0, max: 100,
                  value: shownBgOpacity, 'aria-label': t('panel.bg.opacityAria'),
                  // 已选段长度交给 CSS 渐变：读起来是「填到哪了」，不是一根无信息的灰轨
                  style: { '--zp-pct': (Number(shownBgOpacity) || 0) + '%' },
                  onChange: function (ev) { setBgOpacity(Number(ev.target.value) || 0); },
                }),
                h('span', { className: 'zp-val' }, shownBgOpacity + '%'),
                // 滑块 85% ≠ 实际 85% 不透明度（实现是 可见度 × 0.7）。上限写在旁边而不是塞进
                // 行标签：塞进 4.8em 的标签列会把这一行撑成三行，整块的行高跟着变形。
                h('span', { className: 'zp-hint' }, currentPhotoCap < 0.699
                  ? t('panel.bg.opacityCapCapped', { p: Math.round(currentPhotoCap * 100) })
                  : t('panel.bg.opacityCap'))
              ),
              // 侧栏透明度在纯配色模式下被强制为 0（不透明的纯色面板），这一行同样置灰。
              h(Row, { label: t('panel.bg.glassRow'), off: pref.pureColor === true },
                h('input', {
                  type: 'range', className: 'zp-range', min: 0, max: 100,
                  value: Number(pref.sidebarGlass) || 0, 'aria-label': t('panel.bg.glassAria'),
                  style: { '--zp-pct': (Number(pref.sidebarGlass) || 0) + '%' },
                  onChange: function (ev) { set({ sidebarGlass: Number(ev.target.value) || 0 }); },
                }),
                h('span', { className: 'zp-val' }, (Number(pref.sidebarGlass) || 0) + '%'),
                // 上限不是写死的数字：侧栏那 280px 里照片多亮，决定了还能透多少（左侧天空 vs
                // 暗山能差一倍）。所以这里只解释语义，具体下限由 zrSolveGlassFloor 现算。
                h('span', { className: 'zp-hint' }, t('panel.bg.glassHint'))
              ),
              // 这里曾有过一行「底图取景」开关（fixed / scroll），2026-12-01 撤掉了。
              // 原因写在 20-tokens.js 的 surfRule 注释里：scroll 省下的光栅化开销（真客户端
              // RasterTask 少 21%~48%）在真机上感知不到，而它换来的错位（对话卡片、表格斑马纹
              // 里的图与主栏底图对不上）一眼可见。收益不可感知、代价一眼可见 ⇒ 不给用户这个选择。
              h(Row, { label: t('panel.bg.showRow') },
                h('label', { className: 'zp-chk' },
                  h('input', {
                    type: 'checkbox', checked: pref.bgOnEmpty !== false,
                    onChange: function (ev) { set({ bgOnEmpty: Boolean(ev.target.checked) }); },
                  }),
                  t('panel.bg.showEmpty')
                ),
                h('label', { className: 'zp-chk' },
                  h('input', {
                    type: 'checkbox', checked: pref.bgOnSession !== false,
                    onChange: function (ev) { set({ bgOnSession: Boolean(ev.target.checked) }); },
                  }),
                  t('panel.bg.showSession')
                )
              )
            ),
            bgOn ? null : h('div', { className: 'zp-hint' }, t('panel.bg.offHint'))
          ),

          // 按时段自动换主题：三段固定边界（6 / 12 / 18），只换色相不换明暗——
          // 明暗由宿主偏好决定，轮换去改它会变成「主题偷偷改了你的外观设置」。
          h(PrefGroup, { title: t('panel.auto.title'), note: t('panel.auto.note') },
            h(Row, { label: t('panel.auto.toggle') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: pref.autoTheme === true,
                  onChange: function (ev) {
                    const on = Boolean(ev.target.checked);
                    if (on) {
                      // 记下开自动之前手选的那套：关掉时按它恢复（评审 S9）。
                      set({ autoTheme: true, autoThemePrev: pref.theme });
                      return;
                    }
                    // 关自动：回到手选那套。只有它仍然存在时才回，否则保持现状
                    // （主题可能在这期间被删掉了）。
                    const back = pref.autoThemePrev;
                    const ok = zrAutoRestoreOk(back, THEME_IDS, customs.map(function (c) { return c.id; }));
                    set(ok ? { autoTheme: false, theme: back } : { autoTheme: false });
                  },
                }),
                t('panel.auto.toggleHint')
              )
            ),
            h('div', { className: 'zp-grp-b' },
              // 三个下拉分开写而不是 map：键必须写成字面量，静态门（verify:keys）才看得见
              // 它们被用到；写成 t(数组[i]) 会让这三个键变成「词典里没用到的键」。
              h(Row, { label: t('panel.auto.morning') },
                h(Select, {
                  label: t('panel.auto.morning'), value: autoSlots[0] || '', noEmpty: true,
                  options: autoThemeOptions(), onChange: function (v) { setAutoSlot(0, v); },
                })
              ),
              h(Row, { label: t('panel.auto.day') },
                h(Select, {
                  label: t('panel.auto.day'), value: autoSlots[1] || '', noEmpty: true,
                  options: autoThemeOptions(), onChange: function (v) { setAutoSlot(1, v); },
                })
              ),
              h(Row, { label: t('panel.auto.night') },
                h(Select, {
                  label: t('panel.auto.night'), value: autoSlots[2] || '', noEmpty: true,
                  options: autoThemeOptions(), onChange: function (v) { setAutoSlot(2, v); },
                })
              ),
              // 状态行：面板必须回答三个问题——现在生效的是哪套、下次几点切、能不能临时固定。
              // 原来三样都没有，用户只能靠猜（真机：勾上开关 25 秒后主题自己变了，毫无提示）。
              pref.autoTheme === true
                ? h('div', { className: 'zp-hint' }, (function () {
                  const hour = new Date().getHours();
                  const slotIdx = zrAutoSlotAt(hour);
                  const slotName = slotIdx === 0 ? t('panel.auto.morning')
                    : slotIdx === 1 ? t('panel.auto.day') : t('panel.auto.night');
                  const next = zrAutoNextBoundary(hour);
                  const cur = themeLabelOf((THEMES[pref.theme] && THEMES[pref.theme].label) || pref.theme);
                  return t('panel.auto.current', {
                    theme: cur,
                    slot: slotName,
                    next: (next < 10 ? '0' + next : String(next)) + ':00',
                  });
                })())
                : null,
              pref.autoTheme === true
                ? h('label', { className: 'zp-chk' },
                  h('input', {
                    type: 'checkbox', checked: zrAutoIsPinned(),
                    onChange: function (ev) { zrAutoSetPinned(Boolean(ev.target.checked)); emitChange(); },
                  }),
                  zrAutoIsPinned() ? t('panel.auto.pinned') : t('panel.auto.pin')
                )
                : null
            )
          ),

          h(PrefGroup, {
            title: t('panel.brand.title'), note: t('panel.brand.note'),
            off: pref.pureColor === true,
            offNote: pref.pureColor === true ? t('panel.pure.offHint') : '',
          },
            h(Row, { label: t('panel.brand.toggle') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: pref.brandLogo === true,
                  onChange: function (ev) { set({ brandLogo: Boolean(ev.target.checked) }); },
                }),
                t('panel.brand.toggleHint')
              ),
              pref.brandLogo && !pref.brandImage
                ? h('span', { className: 'zp-hint' }, t('panel.brand.builtinHint'))
                : null
            ),
            h(Row, { label: t('panel.brand.imageRow') },
              h('label', { className: 'zp-btn zp-file' }, pref.brandImage ? t('panel.brand.repick') : t('panel.brand.pick'),
                h('input', {
                  type: 'file', accept: 'image/png,image/jpeg,image/webp',
                  onChange: function (ev) {
                    const file = ev.target.files && ev.target.files[0];
                    // 选同一个文件不会再触发 change，先清空 value 才能重选
                    try { ev.target.value = ''; } catch (e) { /* ignore */ }
                    if (file) pickBrand(file);
                  },
                })
              ),
              pref.brandImage ? h('img', { className: 'zp-thumb', alt: t('panel.brand.previewAlt'), src: pref.brandImage }) : null,
              pref.brandImage
                ? h('button', {
                    type: 'button', className: 'zp-btn',
                    onClick: function () { set({ brandImage: '', brandLogo: false }); },
                  }, t('panel.brand.remove'))
                : h('span', { className: 'zp-hint' }, t('panel.brand.autoHint'))
            ),
            pref.brandLogo && pref.brandImage
              ? h('div', { className: 'zp-hint' }, t('panel.brand.replacedHint'))
              : null
          ),

          h(PrefGroup, { title: t('panel.type.title'), note: t('panel.type.note') },
            h(Row, { label: t('panel.type.sizeRow') },
              h(Pills, { label: t('panel.type.sizeAria'), opts: scales(), value: pref.fontScale,
                onChange: function (v) { set({ fontScale: v }); } }),
              h('span', { className: 'zp-hint' }, t('panel.type.pxHint', { px: scalePx })),
              // C4：告警接到 B4 的覆盖率判据上。以前只在「一条规则都没读到」时告警，
              // 而表回退（读到一部分、不足 70%）恰恰是最难自己发现的情形：字号滑块有反应，
              // 但界面文字（字面量 px 那些）只跟上了一小半。这种「半生效」必须说出来。
              pref.fontScale !== 100 && HOST_TEXT_STATS
                && (HOST_TEXT_STATS.rules === 0 || HOST_TEXT_STATS.mode !== 'cssom')
                ? h('span', { className: 'zp-hint is-warn' }, t('panel.type.scaleMiss'))
                : null
            ),
            // 行高与段距分成两行（0.7.11）：原来合成一档，「行高舒展 + 段距标准」表达不出来。
            h(Row, { label: t('panel.type.lhRow') },
              h(Pills, {
                label: t('panel.type.lhAria'),
                opts: [['compact', t('panel.type.mdCompact')], ['normal', t('panel.type.mdNormal')], ['roomy', t('panel.type.mdRoomy')]],
                value: pref.mdLineHeight || 'normal',
                onChange: function (v) { set({ mdLineHeight: v }); },
              }),
              h('span', { className: 'zp-hint' }, t('panel.type.lhNote'))
            ),
            h(Row, { label: t('panel.type.gapRow') },
              h(Pills, {
                label: t('panel.type.gapAria'),
                opts: [['compact', t('panel.type.mdCompact')], ['normal', t('panel.type.mdNormal')], ['roomy', t('panel.type.mdRoomy')]],
                value: pref.mdParaGap || 'normal',
                onChange: function (v) { set({ mdParaGap: v }); },
              }),
              h('span', { className: 'zp-hint' }, t('panel.type.gapNote'))
            ),
            h(Row, { label: t('panel.type.mdHeadRow') },
              h(Pills, {
                label: t('panel.type.mdHeadAria'),
                opts: [['follow', t('panel.type.mdHeadFollow')], ['soft', t('panel.type.mdHeadSoft')], ['brand', t('panel.type.mdHeadBrand')]],
                value: pref.mdHeading || 'soft',
                onChange: function (v) { set({ mdHeading: v }); },
              }),
              h('span', { className: 'zp-hint' }, t('panel.type.mdHeadNote'))
            ),
            h(Row, { label: t('panel.a11y.procRow') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: pref.procIconColor === true,
                  onChange: function (ev) { set({ procIconColor: Boolean(ev.target.checked) }); },
                }),
                h('span', null, t('panel.a11y.procOn'))
              ),
              h('span', { className: 'zp-hint' }, t('panel.a11y.procNote'))
            ),
            h(Row, { label: t('panel.a11y.hitRow') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: pref.a11yHit === true,
                  onChange: function (ev) { set({ a11yHit: Boolean(ev.target.checked) }); },
                }),
                h('span', null, t('panel.a11y.hitOn'))
              ),
              h('span', { className: 'zp-hint' }, t('panel.a11y.hitNote'))
            ),

            h(Row, { label: t('panel.type.widthRow') },
              // 非受控输入：边打字边裁剪会把「8」立刻变成「640」，用户只会觉得输不进去。
              // 失焦或回车才提交，清空即恢复自适应。
              h('input', {
                type: 'number', className: 'zp-txt zp-num', min: 640, max: 1600, step: 10,
                // 显示「当前实际生效的宽度」：宿主键优先（用户拖过手柄，宿主已把值落盘），
                // 宿主键没有才回落到插件自己那份（偏好镜像带回来的值）。两边同源于一条通道。
                defaultValue: (function () {
                  const cur = zrHostWidthPref() || pref.chatWidth || 0;
                  return cur > 0 ? String(cur) : '';
                })(),
                placeholder: t('panel.type.widthPh'),
                'aria-label': t('panel.type.widthAria'),
                onBlur: function (ev) { commitChatWidth(ev.target.value); },
                onKeyDown: function (ev) { if (ev.key === 'Enter') { try { ev.currentTarget.blur(); } catch (e) { /* ignore */ } } },
              }),
              h('span', { className: 'zp-hint' }, t('panel.type.widthHint'))
            ),
            h(Row, { label: t('panel.type.fontRow') },
              // 受控下拉：随包字体 + 已扫到的系统字体。不再给「自由输入」，因为写错的族名
              // 会被浏览器静默回落，用户只会觉得「这个功能没用」；系统字体只在真扫到时才出现。
              h(Select, {
                label: t('panel.type.fontAria'),
                value: pref.uiFont || '',
                options: fontSets.options, groups: fontSets.groups,
                emptyLabel: t('panel.type.fontPh'),
                onChange: function (v) { set({ uiFont: v === '__empty__' ? '' : v }); },
              }),
              h('button', {
                type: 'button', className: 'zp-btn', disabled: fontBusy,
                onClick: function () { scanFonts(); },
              }, fontBusy ? t('panel.type.scanBusy') : t('panel.type.scanFonts')),
              // 三条补充说明按优先级只出一条，避免同一行堆三句：
              // ① 宿主已设正文字体 → 这里是「不生效」的实话；
              // ② 选中的族名在本机不存在 → 会回落，必须说；
              // ③ 其余情况给扫描结果的实况。
              hostText
                ? h('span', { className: 'zp-hint is-warn' }, t('panel.type.fontHostOn', { font: hostText }))
                : (pref.uiFont && !zrFontExists(pref.uiFont)
                  ? h('span', { className: 'zp-hint is-warn' }, t('panel.type.fontMissing', { font: pref.uiFont }))
                  : h('span', { className: 'zp-hint' }, scanHint()))
            ),
            // 侧栏字体（issue #7）：宿主的字体档位里没有「侧栏」，这是插件补的一档。
            h(Row, { label: t('panel.type.sidebarRow') },
              h(Select, {
                label: t('panel.type.sidebarAria'),
                value: pref.sidebarFont || '',
                options: fontSets.options, groups: fontSets.groups,
                emptyLabel: t('panel.type.sidebarPh'),
                onChange: function (v) { set({ sidebarFont: v === '__empty__' ? '' : v }); },
              }),
              pref.sidebarFont && !zrFontExists(pref.sidebarFont)
                ? h('span', { className: 'zp-hint is-warn' }, t('panel.type.fontMissing', { font: pref.sidebarFont }))
                : h('span', { className: 'zp-hint' }, t('panel.type.sidebarHint'))
            )
          ),

          // 状态联动（2026-12-03）：逐项开关，默认全开。
          // 关掉不是卸载观察者，只是让 presenter 对那一路写 null —— 下次打开不需要重挂插槽。
          h(PrefGroup, { title: t('panel.live.title') },
            h(Row, { label: t('panel.live.breathRow') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: pref.liveBreath !== false,
                  onChange: function (ev) { set({ liveBreath: Boolean(ev.target.checked) }); },
                }),
                h('span', null, t('panel.live.breathOn'))
              ),
              h('span', { className: 'zp-hint' }, t('panel.live.breathNote'))
            ),
            h(Row, { label: t('panel.live.queueRow') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: pref.liveQueue !== false,
                  onChange: function (ev) { set({ liveQueue: Boolean(ev.target.checked) }); },
                }),
                h('span', null, t('panel.live.queueOn'))
              ),
              h('span', { className: 'zp-hint' }, t('panel.live.queueNote'))
            ),
            h(Row, { label: t('panel.live.permRow') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: pref.livePermDot !== false,
                  onChange: function (ev) { set({ livePermDot: Boolean(ev.target.checked) }); },
                }),
                h('span', null, t('panel.live.permOn'))
              ),
              h('span', { className: 'zp-hint' }, t('panel.live.permNote'))
            ),
            h(Row, { label: t('panel.live.pressRow') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: pref.livePress !== false,
                  onChange: function (ev) { set({ livePress: Boolean(ev.target.checked) }); },
                }),
                h('span', null, t('panel.live.pressOn'))
              ),
              h('span', { className: 'zp-hint' }, t('panel.live.pressNote'))
            ),
            h(Row, { label: t('panel.live.projRow') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: pref.liveProject !== false,
                  onChange: function (ev) { set({ liveProject: Boolean(ev.target.checked) }); },
                }),
                h('span', null, t('panel.live.projOn'))
              ),
              h('span', { className: 'zp-hint' }, t('panel.live.projNote'))
            ),
            h(Row, { label: t('panel.live.badgesRow') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: pref.liveBadges !== false,
                  onChange: function (ev) { set({ liveBadges: Boolean(ev.target.checked) }); },
                }),
                h('span', null, t('panel.live.badgesOn'))
              ),
              h('span', { className: 'zp-hint' }, t('panel.live.badgesNote'))
            )
          ),

          // Markdown 精细化：标题字号 / 代码块 / 表格 / 引用块。
          // 与上面的「排版节奏」分工：节奏管行距与间距（整体松紧），这里管**元素长相**。
          h(PrefGroup, { title: t('panel.mdfine.title'), note: t('panel.mdfine.note') },
            h(Row, { label: t('panel.mdfine.headRow') },
              h(Pills, {
                label: t('panel.mdfine.headAria'),
                opts: [['theme', t('panel.mdfine.headTheme')], ['compact', t('panel.mdfine.headCompact')], ['clear', t('panel.mdfine.headClear')]],
                value: pref.mdHeadSize || 'theme',
                onChange: function (v) { set({ mdHeadSize: v }); },
              }),
              h('span', { className: 'zp-hint' }, t('panel.mdfine.headNote'))
            ),
            h(Row, { label: t('panel.mdfine.codeRow') },
              h(Pills, {
                label: t('panel.mdfine.codeAria'),
                opts: [['none', t('panel.mdfine.codeNone')], ['line', t('panel.mdfine.codeLine')], ['card', t('panel.mdfine.codeCard')]],
                value: pref.mdCode || 'none',
                onChange: function (v) { set({ mdCode: v }); },
              }),
              h('span', { className: 'zp-hint' }, t('panel.mdfine.codeNote'))
            ),
            h(Row, { label: t('panel.mdfine.tableRow') },
              h(Pills, {
                label: t('panel.mdfine.tableAria'),
                opts: [['plain', t('panel.mdfine.tablePlain')], ['line', t('panel.mdfine.tableLine')], ['zebra', t('panel.mdfine.tableZebra')]],
                value: pref.mdTable || 'plain',
                onChange: function (v) { set({ mdTable: v }); },
              }),
              h('span', { className: 'zp-hint' }, t('panel.mdfine.tableNote'))
            ),
            h(Row, { label: t('panel.mdfine.quoteRow') },
              h(Pills, {
                label: t('panel.mdfine.quoteAria'),
                opts: [['plain', t('panel.mdfine.quotePlain')], ['strong', t('panel.mdfine.quoteStrong')]],
                value: pref.mdQuote || 'plain',
                onChange: function (v) { set({ mdQuote: v }); },
              }),
              h('span', { className: 'zp-hint' }, t('panel.mdfine.quoteNote'))
            )
          ),

          h(PrefGroup, { title: t('panel.accent.title'), note: t('panel.accent.note') },
            h(Row, { label: t('panel.accent.row') },
              h('div', { className: 'zp-sws' },
                accents.map(function (c) {
                  const on = String(pref.accent || '').toLowerCase() === c.toLowerCase();
                  return h('button', {
                    key: c, type: 'button', className: 'zp-sw',
                    'data-on': on ? '1' : '0', 'aria-pressed': on,
                    'aria-label': t('panel.accent.swatchAria', { hex: c }), title: c,
                    style: { background: c },
                    onClick: function () { set({ accent: c }); },
                  });
                }),
                h('input', {
                  type: 'color', className: 'zp-color', value: accentNow,
                  'aria-label': t('panel.accent.custom'), title: t('panel.accent.custom'),
                  onChange: function (ev) { set({ accent: String(ev.target.value || '') }); },
                }),
                pref.accent
                  ? h('button', {
                      type: 'button', className: 'zp-btn',
                      onClick: function () { set({ accent: '' }); },
                    }, t('panel.accent.reset'))
                  : null
              )
            )
          ),

          h(PrefGroup, { title: t('panel.qn.title'), note: t('panel.qn.note') },
            h(Row, { label: t('panel.qn.row') },
              h(Pills, {
                label: t('panel.qn.aria'),
                value: pref.quicknav || 'off',
                opts: [['three', t('panel.qn.optThree')], ['all', t('panel.qn.optAll')], ['off', t('panel.qn.optOff')]],
                onChange: function (v) { set({ quicknav: v }); },
              })
            )
          )
        ),

        h('div', { className: 'zp-foot' },
          // 「先导出全部」放在重置左边：重置是整库不可逆动作，导出是它唯一的兜底。
          h('button', { type: 'button', className: 'zp-btn', onClick: exportAll }, t('panel.reset.exportAll')),
          h('button', {
            type: 'button', className: 'zp-btn',
            'data-tone': resetArmed ? 'danger' : 'normal',
            onClick: function () { if (resetArmed) { resetAll(); } else { setResetArmed(true); } },
          }, resetArmed ? t('panel.reset.armed') : t('panel.reset.label')),
          h('div', { className: 'zp-hint', 'aria-live': 'polite' },
            resetArmed
              // 告知必须点名「几套自定义主题」和「底图不可恢复」——
              // 这是整个插件里唯一不可逆的操作（删主题只删一套，重置删全部 + 全部底图）。
              ? ((pref.customThemes || []).length > 0
                ? t('panel.reset.hint', { n: (pref.customThemes || []).length })
                : t('panel.reset.hintEmpty'))
              : t('panel.foot.build', { ver: PVERSION })
          ),
          // 「这份偏好从哪来」：换实例后外观突然变成另一端的样子，必须有一句话解释。
          zrPrefSource() === 'mirror'
            ? h('div', { className: 'zp-hint' }, t('panel.foot.fromMirror'))
            : null,
          // 镜像没同步上去时明说（2026-12-02）：/api/pref 有 512 KiB 上限，整个 pref
          // 含全局底图 data URL 超限就被拒收。原来客户端不看响应码，用户以为换机器能带走。
          zrPrefMirrorInfo().state === 'too-big'
            ? h('div', { className: 'zp-hint is-warn', role: 'status' },
                t('panel.foot.mirrorTooBig', { n: Math.round(zrPrefMirrorInfo().bytes / 1024) }))
            : null,
          zrPrefMirrorInfo().state === 'failed'
            ? h('div', { className: 'zp-hint is-warn', role: 'status' },
                t('panel.foot.mirrorFailed'))
            : null,
          // 「关于 / 反馈」入口（2026-12-17）：宿主插件详情页顶栏本来就有「查看仓库↗」，
          // 但用户日常根本不开那个页——真正的高频入口是这里。语义按「关于」写：
          // 一个绝对链接 + 一句请求，不做弹窗、不做常驻横幅、不在主界面出现。
          // 必须写绝对 URL：宿主的详情页把**相对链接**降级成纯文本，绝对链接才留得下。
          h('div', { className: 'zp-foot-links' },
            h('a', {
              className: 'zp-btn zp-btn-a',
              href: 'https://github.com/zuoyunlai/dsh-zhuoer-theme',
              target: '_blank',
              rel: 'noopener noreferrer',
            }, t('panel.foot.repo')),
            h('div', { className: 'zp-hint' }, t('panel.foot.star'))
          )
        )
      );
    }

    return {
      inject: ['slots', 'theme'],
      apply(ctx) {
        // 运行时实体在 23-runtime.js（2026-12-07 批 6 抽出）：
        // 编辑器分片回到「只定义编辑器」，装配体不再跨文件藏在 apply 里。
        return zrApplyPlugin(ctx);
      },
    };
