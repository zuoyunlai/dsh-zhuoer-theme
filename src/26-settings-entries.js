    // ---- 主题的设置入口（2026-11-30 修订 5：从快捷导航模块解耦出来）----
    //
    // 为什么解耦（这一版之前的结构与它的代价）：
    //   0.7.x 把三处入口注册（settings.section / settings.section.icon /
    //   plugins.bundle.config）写在**快捷导航模块**里（src/30-quicknav.js）。
    //   代价：主题的设置入口寄生在导航模块上——
    //     · 导航模块是「可缺失」的：它靠 ctx.inject(['slots','sidebarRightTabs','sidebarRight'])
    //       等服务，服务不到位时**整个模块不激活**（设计如此：导航缺失不该拖累主题）；
    //     · 于是「服务到位 → 导航挂上 → 设置入口也挂上」成了**同生共死**的关系；
    //     · 主题功能（配色、面板、编辑器）与导航功能被绑在一条激活链上，
    //       以后改导航行为会连带改设置入口的行为，反之亦然。
    //
    // 修法：入口归主题，导航归导航。两者各自注册、各自失败。
    //
    // 官方契约（以宿主 live slot 为准）：
    //   settings.section     —— 设置页里的一个分区。label 走本地化。
    //   settings.section.icon—— 分区图标走**另一个槽**（register() 上的 icon 字段无效，
    //                           宿主直接丢弃）；注册 id 必须等于分区 id，宿主才会把这份
    //                           塞进我们那一行，没有贡献时它用内置齿轮兜底。
    //   plugins.bundle.config —— keyed slot，key = bundle 的包名。宿主渲染在「插件页描述与
    //                           rows 之间」，且只在该页 view='page' 时渲染表单；
    //                           view='summary' 是那一格的一行摘要。两态由同一个注册函数分派。
    function zrRegisterSettingsEntries(ctx) {
      // 主题显示名：内置主题在 THEMES 里存的是 '@theme.<key>'（由词典渲染），
      // 自定义主题存的是用户起的名字。插件页摘要与设置页共用这一个口径 ——
      // 两处各写一份（themeLabelOf 在面板里）迟早会漂。
      function zrThemeNameOf(id) {
        try {
          if (!id) return '';
          var pref = readPref();
          var list = (pref && pref.customThemes) || [];
          for (var i = 0; i < list.length; i++) {
            if (list[i] && list[i].id === id) return list[i].label || id;
          }
          var def = THEMES[id];
          var raw = String((def && def.label) || id);
          return raw.charAt(0) === '@' ? t('theme.' + raw.slice(7)) : raw;
        } catch (e) { return ''; }
      }

      try {
        ctx.slots.inject('settings.section', function () {
          return ctx.slots.register({
            name: 'settings.section',
            id: 'zhuoer-theme',
            order: 4,
            label: function () { return t('panel.section.title'); },
            inject: function () { return {}; },
          }, function (props) { return h(PanelBoundary, null, h(SkinSettings, props)); });
        });
      } catch (e) {
        try { console.warn('[zhuoer-theme] settings.section registration failed', (e && e.message) || e); } catch (e2) { /* ignore */ }
      }

      try {
        ctx.slots.inject('settings.section.icon', function () {
          return ctx.slots.register({
            name: 'settings.section.icon',
            id: 'zhuoer-theme',
          }, function (props) {
            var size = (props && props.size) || 16;
            return h('img', {
              src: BRAND_LOGO,
              width: size,
              height: size,
              alt: '',
              'aria-hidden': 'true',
              style: { display: 'block', borderRadius: Math.max(2, Math.round(size / 8)) + 'px' },
            });
          });
        });
      } catch (e) {
        try { console.warn('[zhuoer-theme] settings.section.icon registration failed', (e && e.message) || e); } catch (e2) { /* ignore */ }
      }

      try {
        ctx.slots.inject('plugins.bundle.config', function () {
          return ctx.slots.register({
            name: 'plugins.bundle.config',
            key: 'dsh-zhuoer-theme',
          }, function (props) {
            var view = (props && props.view) || 'page';
            if (view === 'summary') {
              var name = zrThemeNameOf((readPref() || {}).theme);
              return h('span', null, name ? t('panel.section.title') + ' · ' + name : t('panel.section.title'));
            }
            // page：复用设置页的同一个面板。两处读同一份 pref，写路径都会 emitChange，
            // 所以一边改了另一边会跟着重渲染，不存在两份独立状态。
            return h(PanelBoundary, null, h(SkinSettings, props));
          });
        });
      } catch (e) {
        try { console.warn('[zhuoer-theme] plugins.bundle.config registration failed', (e && e.message) || e); } catch (e2) { /* ignore */ }
      }
    }
