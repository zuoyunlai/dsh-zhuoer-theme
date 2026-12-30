















window.__ModuleLoader__.load({
  id: 'dsh-zhuoer-theme',
  factory(require) {
    'use strict';
    const React = require('react');

    let ReactDOMLib = null;
    try { ReactDOMLib = require('react-dom'); } catch (e) { ReactDOMLib = null; }
    const h = React.createElement;
    const { useEffect, useState, useRef } = React;


    const SOURCE = 'dsh-zhuoer-theme';
    const STORE = 'dsh-zhuoer-theme:v1';


    const REPORT_URL = '/dsh-zhuoer-theme/api/report';

    function zrPost(payload) {
      try {
        fetch(REPORT_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-zhuoer-client': '1' },
          body: JSON.stringify(Object.assign({ at: new Date().toISOString() }, payload)),
        }).catch(function () {});
      } catch (e) {              }
    }
    function report(payload) {



      if (typeof zrDebug === 'function' && !zrDebug()) return;
      zrPost(Object.assign({ href: String(location && location.href || '').slice(0, 200) }, payload));
    }

    function zrParseRgba(bg) {
      const m = String(bg || '').match(/rgba?\(([^)]+)\)/);
      return m ? m[1].split(',').map(function (x) { return parseFloat(x); }) : null;
    }










    const HOST_WIDTH_KEY = 'dsh.conversation.contentWidth';
    const HOST_CONTENT_MIN = 640;
    const HOST_EDGE_BUDGET = 176;

    function zrHostWidthPref() {
      try {
        const raw = window.localStorage.getItem(HOST_WIDTH_KEY);
        const n = raw == null ? NaN : Number(raw);
        return isFinite(n) && n > 0 ? n : 0;
      } catch (e) { return 0; }
    }

    function zrSetHostWidthPref(v) {
      try {
        if (v > 0) window.localStorage.setItem(HOST_WIDTH_KEY, String(Math.round(v)));
        else window.localStorage.removeItem(HOST_WIDTH_KEY);
        return true;
      } catch (e) { return false; }
    }





    function zrSyncHostWidthPref(pluginWidth) {
      const host = zrHostWidthPref();
      if (host > 0) return host;
      const mine = pluginWidth && pluginWidth > 0 ? Math.round(pluginWidth) : 0;
      if (mine > 0) { zrSetHostWidthPref(mine); return mine; }
      return 0;
    }









    function zrApplyHostWidth(width) {
      try {
        const c = document.querySelector('[style*="--dsh-conversation-column-width"]');
        if (!c) return false;
        if (!(width > 0)) {
          const stale = document.querySelectorAll('[style*="--dsh-chat-user-width"]');
          for (let i = 0; i < stale.length; i++) stale[i].style.removeProperty('--dsh-chat-user-width');
          return true;
        }
        const col = c.offsetWidth || 0;
        if (!(col > 0)) return false;
        const max = Math.max(HOST_CONTENT_MIN, col - HOST_EDGE_BUDGET);
        const w = Math.min(Math.max(Math.round(width), HOST_CONTENT_MIN), max);
        c.style.setProperty('--dsh-chat-user-width', w + 'px');
        return true;
      } catch (e) { return false; }
    }



    let zrDumpDone = false;
    function zrDumpTokensOnce(scheme, pref, tokens) {
      if (zrDumpDone) return;


      if (!zrDebug()) return;
      let c = null;
      try { c = customSpec(pref); } catch (e) { c = null; }
      if (!c) return;
      zrDumpDone = true;
      const keys = [
        '--dsw-alias-bg-base', '--dsw-alias-bg-layer-1', '--dsw-alias-bg-layer-2',
        '--dsw-alias-bg-layer-3', '--dsw-alias-bg-layer-4', '--dsw-alias-bg-mask-1',
        '--dsw-alias-settings-card-fill', '--dsw-alias-card-fill', '--dsw-specific-bubble',
        '--dsw-alias-label-primary', '--dsw-alias-label-secondary', '--dsw-alias-label-tertiary',
      ];
      const info = {
        phase: 'token-dump',
        scheme: scheme,
        base: c.base,
        autoDark: !!c.autoDark,
        lightKeys: Object.keys(c.light || {}),
        darkKeys: Object.keys(c.dark || {}),
        tokens: Object.fromEntries(keys.map(function (k) { return [k, String(tokens[k] || '')]; })),


        themes: ((pref && pref.customThemes) || []).map(function (c) {
          return {
            id: c && c.id, label: c && c.label, base: c && c.base,
            autoDark: !!(c && c.autoDark),
            light: (c && c.light) || {}, dark: (c && c.dark) || {},

            bg: c && c.bg ? { source: c.bg.source, opacity: c.bg.opacity, style: c.bg.style, key: c.bg.key ? 1 : 0, keyLight: c.bg.keyLight ? 1 : 0 } : null,
          };
        }),


        semi: (function () {
          const out = [];
          try {
            const root = document.querySelector('[class*="_centerCol"]') || document.body;
            if (!root) return out;
            const els = root.querySelectorAll('div,section,article,li');
            for (const el of els) {
              if (out.length >= 12) break;
              let cs = null;
              try { cs = getComputedStyle(el); } catch (e) { continue; }
              const bg = String(cs.backgroundColor || '');
              const parts = zrParseRgba(bg);
              if (!parts) continue;
              const a = parts.length > 3 ? parts[3] : 1;
              if (!(a > 0.02 && a < 0.98)) continue;
              const r = el.getBoundingClientRect();
              if (r.width < 160 || r.height < 50) continue;
              out.push({
                cls: String(el.className || '').slice(0, 100),
                bg: bg, alpha: a,
                w: Math.round(r.width), h: Math.round(r.height),
                color: String(cs.color || ''),
              });
            }
          } catch (e) {              }
          return out;
        })(),
      };

      zrPost(info);
    }




    function zrSemiProbe() {
      const out = [];
      try {
        const root = document.querySelector('[class*="_centerCol"]');
        if (!root) return out;
        const els = root.querySelectorAll('div,section,article,li,main');
        for (const el of els) {
          if (out.length >= 15) break;
          let cs = null;
          try { cs = getComputedStyle(el); } catch (e) { continue; }
          const r = el.getBoundingClientRect();
          if (r.width < 120 || r.height < 30) continue;
          const bg = String(cs.backgroundColor || '');
          const parts = zrParseRgba(bg);
          const a = parts ? (parts.length > 3 ? parts[3] : 1) : 1;
          const img = String(cs.backgroundImage || 'none');
          const bd = String(cs.backdropFilter || 'none');
          const op = parseFloat(cs.opacity || '1');
          const translucent = a > 0.02 && a < 0.98;
          const hasImg = img !== 'none';
          const hasBd = bd !== 'none';
          const lowOp = op < 0.95;
          if (!translucent && !hasImg && !hasBd && !lowOp) continue;
          out.push({
            cls: String(el.className || '').slice(0, 110),
            bg: bg, alpha: a,
            img: hasImg ? img.slice(0, 70) : '',
            bd: hasBd ? bd : '',
            op: op,
            color: String(cs.color || ''),
            w: Math.round(r.width), h: Math.round(r.height),
          });
        }
      } catch (e) {              }
      return out;
    }



    function zrBgProbe(payload) {
      if (!zrDebug()) return;
      zrPost(Object.assign({ phase: 'bg-probe' }, payload));
    }



    let zrIconProbed = false;












    const ZR_ISOLATION_LIMIT = 3;
    function isolationReducer(state, event) {
      const s = state && typeof state === 'object'
        ? { fails: state.fails | 0, offline: !!state.offline, tries: state.tries | 0 }
        : { fails: 0, offline: false, tries: 0 };
      const kind = event && event.kind;
      if (kind === 'success' || kind === 'reset') return { fails: 0, offline: false, tries: 0 };
      if (kind === 'fatal') return { fails: ZR_ISOLATION_LIMIT, offline: true, tries: 0 };
      if (kind === 'transient') {
        const fails = s.fails + 1;
        return { fails, offline: fails >= ZR_ISOLATION_LIMIT, tries: s.tries };
      }
      if (kind === 'tick') return { ...s, tries: s.tries + 1 };


      return s;
    }





    const ZR_TEXT_COVER_MIN = 0.7;
    function zrTextCoverage(have, total) {
      const t = total | 0;
      const h = have | 0;
      if (!t) return { have: h, total: t, ratio: 0, mode: 'unknown', pct: 0 };
      const ratio = h / t;
      return { have: h, total: t, ratio, mode: ratio >= ZR_TEXT_COVER_MIN ? 'cssom' : 'table-fallback', pct: Math.round(ratio * 100) };
    }




    const ZR_ED_W_DEFAULT = 392;
    const ZR_ED_W_MIN = 320;
    const ZR_ED_W_MAX = 640;
    function zrClampEdW(v) {
      const n = Number(v);
      if (!isFinite(n) || n <= 0) return ZR_ED_W_DEFAULT;
      return Math.min(ZR_ED_W_MAX, Math.max(ZR_ED_W_MIN, Math.round(n)));
    }





    const ZR_DWELL_MS = 600;
    function zrDwellDelay(elapsed, min) {
      const e = Number(elapsed) || 0;
      const m = Number(min) || 0;
      if (e >= m) return 0;
      return Math.max(0, Math.round(m - e));
    }






    function zrIsStaleNonce(status) {
      return Number(status) === 403;
    }







    function cssUrl(v) {




      return String(v == null ? '' : v).replace(/[\x5c\x22\x27()\s{}]/g, function (c) { return '\\' + c; });
    }
    function cssStr(v) {

      return String(v == null ? '' : v).replace(/[\x5c\x22]/g, function (c) { return '\\' + c; });
    }





    function zrHashKey(s) {


      let h = 0x811c9dc5;
      const str = String(s == null ? '' : s);
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      return h.toString(16);
    }


    const ZR_CACHE_MAX = 12;







  const ZR_TEX_NORM_EDGE = 3200;







  const ZR_TEX_NORM_EDGE_MAX = 4096;
  function zrTexNormEdge() {
    let edge = ZR_TEX_NORM_EDGE;
    try {
      const dpr = window.devicePixelRatio || 1;


      const screenW = (window.screen && window.screen.width) || window.innerWidth || 0;
      const need = Math.ceil(screenW * dpr);
      if (need > edge) edge = Math.min(ZR_TEX_NORM_EDGE_MAX, need);
    } catch (e) {                             }
    return edge;
  }
    function zrCachePut(map, key, value, protectedKeys) {
      if (map.has(key)) { map.delete(key); map.set(key, value); return value; }
      map.set(key, value);
      while (map.size > ZR_CACHE_MAX) {



        let victim = undefined;
        for (const k of map.keys()) {
          if (protectedKeys && protectedKeys.has && protectedKeys.has(k)) continue;
          victim = k;
          break;
        }
        if (victim === undefined) break;
        try { map.delete(victim); } catch (e) { break; }
      }
      return value;
    }
    function zrDpr() {
      try { return window.devicePixelRatio || 1; } catch (e) { return 1; }
    }
    function zrQ(v, dpr) {
      const d = typeof dpr === 'number' && dpr > 0 ? dpr : 1;
      const n = Number(v);
      if (!isFinite(n)) return v;
      return Math.round(n * d) / d;
    }




    function serviceOf(ctx, name) {
      if (!ctx) return undefined;
      try {
        if (typeof ctx.get === 'function') {
          const v = ctx.get(name);
          if (v != null) return v;
        }
      } catch (e) {

      }
      try {
        return ctx[name];
      } catch (e) {
        return undefined;
      }
    }






    const zrProbeTimers = [];
    const zrProbeObservers = [];
    function zrProbeTimer(fn, ms) {
      const id = setTimeout(function () {
        const i = zrProbeTimers.indexOf(id);
        if (i !== -1) zrProbeTimers.splice(i, 1);
        try { fn(); } catch (e) {              }
      }, ms);
      zrProbeTimers.push(id);
      return id;
    }
    function zrProbeObserver(mo) {
      zrProbeObservers.push(mo);
      return mo;
    }
    function zrProbeCleanup() {
      while (zrProbeTimers.length) {
        try { clearTimeout(zrProbeTimers.pop()); } catch (e) {              }
      }
      while (zrProbeObservers.length) {
        try { const mo = zrProbeObservers.pop(); if (mo && mo.disconnect) mo.disconnect(); } catch (e) {              }
      }
    }


    function zrIconProbe() {






      if (!zrDebug()) return;
      if (zrIconProbed) return;
      zrIconProbed = true;
      try {
        let sent = 0;
        const seen = new Set();
        const fire = function () {
          if (sent >= 6) return;
          const list = [];
          for (const el of document.querySelectorAll('[data-step-process-icon]')) {
            const btn = el.closest('[data-process-activity]');
            const act = btn ? btn.getAttribute('data-process-activity') : '?';
            const cs = getComputedStyle(el);
            const key = act + '=' + cs.color;
            if (seen.has(key)) continue;
            seen.add(key);
            list.push({ activity: act, color: cs.color, text: btn ? String(btn.innerText || '').slice(0, 16) : '' });
          }
          if (!list.length) return;
          sent++;
          zrPost({ phase: 'icon-probe', n: sent, icons: list });
        };
        zrProbeTimer(fire, 900);
        const root = document.body;
        if (root && typeof MutationObserver === 'function') {
          let t = 0;
          const mo = zrProbeObserver(new MutationObserver(function () { clearTimeout(t); t = setTimeout(fire, 1200); }));
          mo.observe(root, { childList: true, subtree: true });
          zrProbeTimer(function () { try { mo.disconnect(); } catch (e) {              } }, 120000);
        }
      } catch (e) {              }
    }


    let zrSemiHooked = false;
    function zrHookSemiProbe(scheme) {
      if (!zrDebug()) return;
      try {
        if (zrSemiHooked) return;
        zrSemiHooked = true;
        let sent = 0;
        let timer = 0;
        const fire = function () {
          if (sent >= 6) return;
          sent++;
          const semi = zrSemiProbe();
          zrPost({ phase: 'semi-probe', scheme: scheme, n: sent, semi: semi });
        };
        const root = document.querySelector('[class*="_centerCol"]');
        if (root && typeof MutationObserver === 'function') {
          const mo = zrProbeObserver(new MutationObserver(function () {
            clearTimeout(timer);
            timer = setTimeout(fire, 1500);
          }));
          mo.observe(root, { childList: true, subtree: true });
        }
        setTimeout(fire, 2500);
      } catch (e) {              }
    }


    const PVERSION = '0.7.40';



    function zrDebug() {
      try { return window.localStorage.getItem('dsh-zhuoer-theme:debug') === '1'; } catch (e) { return false; }
    }
    report({ phase: 'bundle-evaluated' });
    report({ phase: 'factory-entered' });

    const onWindowError = function (ev) {
      report({ phase: 'window-error', message: String((ev && ev.message) || ev).slice(0, 300), file: String((ev && ev.filename) || '').slice(0, 200), line: ev && ev.lineno });
    };






















    const ZR_BOOT_PROBE_ID = 'dsh-zhuoer-boot-probe';

    let zrBootProbeState = null;

    function zrBootProbeColor(rgb) {
      const p = zrParseRgba(rgb);
      if (!p || p.length < 3 || !isFinite(p[0])) return null;

      if (p.length > 3 && p[3] < 0.01) return null;
      return toHexColor([p[0], p[1], p[2]]);
    }


    function zrBootDeltaE(a, b) {

      const toLab = function (hex) {
        const rgb = parseHexColor(hex);
        if (!rgb) return null;
        const lin = rgb.map(zrLin);
        const X = (lin[0] * 0.4124 + lin[1] * 0.3576 + lin[2] * 0.1805) / 0.95047;
        const Y = lin[0] * 0.2126 + lin[1] * 0.7152 + lin[2] * 0.0722;
        const Z = (lin[0] * 0.0193 + lin[1] * 0.1192 + lin[2] * 0.9505) / 1.08883;
        const f = function (t) { return t > 0.008856 ? Math.pow(t, 1 / 3) : 7.787 * t + 16 / 116; };
        const fx = f(X), fy = f(Y), fz = f(Z);
        return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
      };
      const la = toLab(a), lb = toLab(b);
      if (!la || !lb) return null;
      return Math.round(Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]) * 10) / 10;
    }

    function zrBootProbeMark(phase) {
      if (typeof zrDebug === 'function' && !zrDebug()) return;
      const P = zrBootProbeState;
      if (!P) return;
      const bg = (function () {
        try {
          return String(getComputedStyle(document.documentElement).getPropertyValue('--dsw-alias-bg-base') || '').trim();
        } catch (e) { return ''; }
      })();
      P.marks.push({ phase: phase, t: Math.round(performance.now()), bg: bg });
    }


    function zrBootProbePublish(result) {
      try {
        const json = JSON.stringify(result);
        let el = document.getElementById(ZR_BOOT_PROBE_ID);
        if (!el) {
          el = document.createElement('script');
          el.id = ZR_BOOT_PROBE_ID;
          el.type = 'application/json';
          (document.body || document.documentElement).appendChild(el);
        }
        el.textContent = json;
      } catch (e) {              }
      try { report({ phase: 'boot-probe', data: result }); } catch (e) {              }
    }

    function zrBootProbeStart() {


      if (typeof zrDebug === 'function' && !zrDebug()) return;
      const P = { paints: {}, marks: [], frames: [], done: false };
      zrBootProbeState = P;
      try {
        new PerformanceObserver(function (list) {
          for (const e of list.getEntries()) P.paints[e.name] = Math.round(e.startTime);
        }).observe({ type: 'paint', buffered: true });
      } catch (e) {                             }



      const readRendered = function () {
        let el = null;
        try { el = document.querySelector('[class*="_centerCol"]'); } catch (e) { el = null; }
        if (!el) el = document.body;
        if (!el) return { where: 'none', color: null };
        const where = el === document.body ? 'body' : 'centerCol';
        let node = el;
        while (node && node.nodeType === 1) {
          try {
            const c = zrBootProbeColor(getComputedStyle(node).backgroundColor);
            if (c) return { where: where, color: c };
          } catch (e) {            }
          node = node.parentElement;
        }
        return { where: where, color: null };
      };

      const t0 = performance.now();
      const tick = function () {
        const now = performance.now();
        const r = readRendered();
        const last = P.frames.at(-1);
        if (r.color && (!last || last.color !== r.color || last.where !== r.where)) {
          P.frames.push({ t: Math.round(now), where: r.where, color: r.color });
        }
        if (now - t0 < 3000) { requestAnimationFrame(tick); return; }

        P.done = true;



        try {
          const styles = Array.from(document.head.querySelectorAll('style'));
          const hit = styles.find(function (st) { return (st.textContent || '').indexOf('dsh-zhuoer-boot-canvas') >= 0; });
          P.bootRow = { present: !!hit, text: hit ? hit.textContent.slice(0, 260) : null, styleCount: styles.length };
        } catch (e) {              }
        const paints = P.paints;
        const paintAt = paints['first-contentful-paint'] ?? paints['first-paint'];

        const where = P.frames.at(-1)?.where ?? null;
        const seq = P.frames.filter(function (f) { return f.where === where; });
        const first = seq[0] ?? null;
        const lastF = seq.at(-1) ?? null;
        let changedAt = null;
        for (let i = seq.length - 1; i > 0; i--) {
          if (seq[i].color !== seq[i - 1].color) { changedAt = seq[i].t; break; }
        }
        zrBootProbePublish({
          firstPaint: paints['first-paint'] ?? null,
          firstContentfulPaint: paints['first-contentful-paint'] ?? null,
          observedFrom: P.frames[0]?.t ?? null,
          themeLandedAt: changedAt,

          flashed: paintAt === undefined ? null : (changedAt !== null ? changedAt > paintAt : false),

          flashMs: (changedAt !== null && paintAt !== undefined) ? (changedAt - paintAt) : null,
          firstColor: first?.color ?? null,
          lastColor: lastF?.color ?? null,
          deltaE: first && lastF ? zrBootDeltaE(first.color, lastF.color) : null,
          frames: P.frames.slice(0, 16),
          marks: P.marks.slice(0, 8),
          bootRow: P.bootRow || null,
        });
      };
      requestAnimationFrame(tick);
    }
    try { zrBootProbeStart(); } catch (e) {              }











const I18N_KEYS = ["rail.ariaLabel","rail.more","rail.anchorLabel","rail.noService","rail.openFailed","panel.brand.title","panel.brand.note","panel.brand.toggle","panel.brand.toggleHint","panel.brand.builtinHint","panel.brand.imageRow","panel.brand.pick","panel.brand.repick","panel.brand.previewAlt","panel.brand.remove","panel.brand.autoHint","panel.brand.replacedHint","panel.header.title","panel.header.count","panel.header.live","panel.theme.title","panel.theme.note","panel.theme.modeRow","panel.theme.modeAria","panel.theme.optLight","panel.theme.optDark","panel.theme.optAuto","panel.theme.addTitle","panel.theme.addLabel","panel.theme.edit","panel.theme.duplicate","panel.theme.exportJson","panel.theme.delete","panel.theme.importJson","panel.zt.aria","panel.zt.placeholder","panel.zt.go","panel.zt.busy","panel.zt.hint","panel.zt.example","panel.zt.done","panel.zt.errUrl","panel.zt.errMissing","panel.zt.errNet","panel.zt.errConvert","panel.bg.title","panel.bg.note","panel.bg.sourceRow","panel.bg.sourceAria","panel.bg.optNone","panel.bg.optTheme","panel.bg.optImage","panel.bg.imageRow","panel.bg.pick","panel.bg.previewAlt","panel.bg.remove","panel.bg.formatHint","panel.bg.styleRow","panel.bg.styleAria","panel.bg.optFade","panel.bg.optFull","panel.bg.opacityRow","panel.bg.opacityCap","panel.bg.opacityAria","panel.bg.showRow","panel.bg.showEmpty","panel.bg.missing","panel.bg.missingClose","panel.bg.showSession","panel.bg.offHint","panel.section.title","panel.sel.follow","panel.sel.current","panel.ed.pickerAria","panel.ed.hexAria","panel.ed.low","panel.ed.resetAria","panel.ed.resetTitleDirty","panel.ed.resetTitleClean","panel.ed.dialogAria","panel.ed.title","panel.ed.closeAria","panel.ed.closeTitle","panel.ed.name","panel.ed.nameAria","panel.ed.dark","panel.ed.autoDark","panel.ed.editRow","panel.ed.schemeAria","panel.ed.light","panel.ed.anchors","panel.ed.anchorsNote","panel.ed.sepRow","panel.ed.sepAria","panel.ed.veilRow","panel.ed.veilAria","panel.ed.advanced","panel.ed.advancedNote","panel.ed.advShow","panel.ed.advHide","panel.ed.confirmDiscard","panel.ed.dirtyHint","panel.ed.keepEditing","panel.ed.cancel","panel.ed.discard","panel.ed.save","panel.ai.failed","panel.ai.badJson","panel.palette.noColors","panel.palette.failed","panel.palette.notEnough","panel.ed.presets","panel.ed.presetTitle","panel.ed.mono","panel.ed.aiSection","panel.ed.aiNote","panel.ed.aiRow","panel.ed.aiPromptAria","panel.ed.aiPromptPh","panel.ed.generating","panel.ed.generate","panel.ed.aiPreview","panel.ed.aiDropped","panel.ed.applyCurrent","panel.chat.apply","panel.chat.modify","panel.chat.applied","panel.chat.ovApplied","panel.chat.sampled","panel.chat.ovSoft","panel.chat.preview","panel.chat.editing","panel.chat.cancel","panel.chat.applyEdited","panel.chat.nameAria","panel.chat.fail","panel.chat.limitErr","panel.chat.texOff","panel.chat.texMissing","panel.chat.srcSampled","panel.chat.srcModel","panel.chat.useModel","panel.chat.useSampled","panel.chat.superseded","panel.ed.drop","panel.ed.pickFromImage","panel.ed.picking","panel.ed.pickImage","panel.ed.clear","panel.ed.bgSection","panel.ed.bgNote","panel.ed.bgSourceAria","panel.ed.bgFollowGlobal","panel.ed.bgThemeOwn","panel.ed.bgCustom","panel.ed.bgNone","panel.ed.imageRow","panel.ed.bgLightRow","panel.ed.bgLightHint","panel.ed.removeImage","panel.ed.bgPreviewAlt","panel.ed.bgStoredHint","panel.ed.bgKindRow","panel.ed.bgKindAria","panel.ed.bgKindTexture","panel.ed.bgKindPhoto","panel.ed.bgKindNote","panel.ed.opacityRow","panel.ed.bgOpacityAria","panel.ed.shapeSection","panel.ed.shapeNote","panel.ed.radiusRow","panel.ed.sharpRow","panel.ed.sharpOn","panel.ed.sharpNote","panel.ed.radiusAria","panel.ed.radiusSquare","panel.ed.radiusSmall","panel.ed.radiusNormal","panel.ed.radiusLarge","panel.ed.radiusXL","panel.ed.bodyFont","panel.ed.chatFont","panel.ed.followBase","panel.type.title","panel.type.note","panel.type.sizeRow","panel.type.sizeAria","panel.a11y.hitRow","panel.a11y.procRow","panel.a11y.procOn","panel.a11y.procNote","panel.type.mdHeadRow","panel.type.mdHeadAria","panel.type.mdHeadFollow","panel.type.mdHeadSoft","panel.type.mdHeadBrand","panel.type.mdHeadNote","panel.type.lhRow","panel.type.lhAria","panel.type.mdCompact","panel.type.mdNormal","panel.type.mdRoomy","panel.type.lhNote","panel.type.gapRow","panel.type.gapAria","panel.type.gapNote","panel.a11y.hitOn","panel.a11y.hitNote","panel.live.badgeCtx","panel.live.title","panel.live.breathRow","panel.live.breathOn","panel.live.breathNote","panel.live.permRow","panel.live.permOn","panel.live.permNote","panel.live.pressRow","panel.live.pressOn","panel.live.pressNote","panel.live.projRow","panel.live.projOn","panel.live.projNote","panel.live.chipPlan","panel.live.chipGoal","panel.live.chipTeam","panel.live.badgesRow","panel.live.badgesOn","panel.live.badgesNote","panel.type.pxHint","panel.type.scaleMiss","panel.type.widthRow","panel.type.widthAria","panel.type.widthPh","panel.type.widthHint","panel.type.fontRow","panel.type.fontPh","panel.type.fontAria","panel.type.scanFonts","panel.type.scanBusy","panel.type.scanOk","panel.type.scanFail","panel.type.fontHostOn","panel.type.fontMissing","panel.type.sidebarRow","panel.type.sidebarAria","panel.type.sidebarHint","panel.type.fontHint","panel.type.groupCjk","panel.type.groupSys","panel.type.sidebarPh","panel.scale.small","panel.scale.default","panel.scale.large","panel.scale.xl","panel.scale.xxl","panel.accent.title","panel.accent.note","panel.accent.row","panel.accent.swatchAria","panel.accent.custom","panel.accent.reset","panel.qn.title","panel.qn.note","panel.qn.row","panel.qn.aria","panel.qn.optThree","panel.qn.optAll","panel.qn.optOff","panel.reset.armed","panel.reset.label","panel.reset.hint","panel.reset.hintEmpty","theme.zhuoer","theme.absolutely","theme.beacon","theme.crt","theme.dash","theme.knot","theme.manuscript","theme.miami","theme.phosphor","theme.rose","theme.tide","theme.vintagePaper","panel.foot.build","panel.io.jsonAria","panel.io.exportTitle","panel.io.importTitle","panel.io.close","panel.io.exportHint","panel.io.importHint","panel.io.import","panel.io.parseErr","panel.err.title","panel.err.retry","panel.err.reload","panel.err.hint","panel.custom.newLabel","panel.custom.copySuffix","panel.custom.limitErr","panel.custom.dropped","panel.custom.droppedClose","panel.a11y.live","panel.theme.deleteConfirm","panel.theme.deleteWarn","panel.alert.imgMax","panel.alert.imgStore","panel.alert.prefStore","anchor.bg","anchor.text","anchor.border","anchor.brand","anchor.brand2","anchor.danger","anchor.warn","anchor.success","preset.glass","preset.brutal","preset.swiss","preset.editorial","preset.luxe","preset.organic","preset.morandi","preset.paper","preset.cyber","preset.aurora","preset.devterm","preset.deepspace","panel.mdfine.title","panel.mdfine.note","panel.mdfine.headRow","panel.mdfine.headAria","panel.mdfine.headTheme","panel.mdfine.headCompact","panel.mdfine.headClear","panel.mdfine.headNote","panel.mdfine.codeRow","panel.mdfine.codeAria","panel.mdfine.codeNone","panel.mdfine.codeLine","panel.mdfine.codeCard","panel.mdfine.codeNote","panel.mdfine.tableRow","panel.mdfine.tableAria","panel.mdfine.tablePlain","panel.mdfine.tableLine","panel.mdfine.tableZebra","panel.mdfine.tableNote","panel.mdfine.quoteRow","panel.mdfine.quoteAria","panel.mdfine.quotePlain","panel.mdfine.quoteStrong","panel.mdfine.quoteNote","panel.presets.note","panel.custom.title","panel.custom.note","panel.custom.empty","panel.custom.basedOn","panel.prefs.title","panel.prefs.note","panel.ed.baseSection","panel.ed.base","panel.ed.baseAria","panel.ed.previewNote","panel.ed.band.base","panel.ed.band.text","panel.ed.band.line","panel.ed.band.brand","panel.ed.band.semantic","panel.ed.defaultAria","panel.ed.undo","panel.ed.resetAll","panel.ed.resetAllTitle","panel.ed.toolsShow","panel.ed.toolsHide","panel.bg.opacityCapCapped","tok.bg-base","tok.bg-layer-1","tok.bg-layer-2","tok.bg-layer-3","tok.bg-layer-4","tok.bg-overlay","tok.bg-skeleton","tok.bg-module-platform","tok.card-fill","tok.card-tile-fill","tok.settings-card-fill","tok.onboarding-card-fill","tok.markdown-code-block","tok.markdown-code-block-banner","tok.markdown-inline-code","tok.menu-group-header-fill","tok.interactive-bg-hover","tok.interactive-bg-active","tok.turn-trigger-bg","tok.turn-trigger-bg-hover","tok.scrollbar-bg-l1","tok.scrollbar-bg-l2","tok.specific-bubble","tok.specific-input-major","tok.specific-selector","tok.specific-tip","tok.specific-menu","tok.specific-sidebar-nav-item-active","tok.menu-surface-fill","tok.button-elevated-fill","tok.button-floating-fill","tok.button-floating-hover","tok.button-ghost-active-fill","tok.button-ghost-active-hover","tok.button-ghost-active-border","tok.button-tool-bar-fill","tok.button-tool-bar-hover","tok.markdown-placeholder","tok.markdown-citation","tok.markdown-tag","tok.tooltip-bg","tok.hovercard-bg","tok.card-fill-hover","tok.bg-document-preview","tok.bg-multi-select","tok.bg-document-selection","tok.illustration-surface","tok.illustration-backing","tok.illustration-background","tok.illustration-inset","tok.onboarding-secondary-fill","tok.tooltip-key-bg","tok.json-tree-hover","tok.interactive-bg-hover-solid","tok.markdown-code-segment-selected","tok.markdown-code-segment-unselected","tok.scrollbar-hover-l1","tok.scrollbar-hover-l2","tok.switch-thumb","tok.specific-bubble-highlight","tok.specific-file-upload-track","tok.specific-guide-hero","tok.specific-login-input","tok.specific-sidebar-glass-fill","tok.specific-sidebar-glass-hover","tok.specific-sidebar-glass-collapsed-fill","tok.specific-sidebar-glass-collapsed-hover","tok.specific-sidebar-tint","tok.specific-sidebar-wash-top","tok.specific-sidebar-wash-top-clear","tok.specific-sidebar-wash-bottom","tok.specific-sidebar-wash-bottom-clear","tok.bg-mask-1","tok.bg-mask-2","tok.bg-mask-3","tok.bg-mask-photo","tok.bg-mask-drop","tok.interactive-bg-hover-accent","tok.interactive-bg-hover-danger","tok.file-diff-added-bg","tok.file-diff-deleted-bg","tok.code-diff-added","tok.code-diff-deleted","tok.file-diff-added-gutter","tok.file-diff-deleted-gutter","tok.file-diff-added-marker","tok.file-diff-deleted-marker","tok.label-primary","tok.label-secondary","tok.label-tertiary","tok.label-caption","tok.label-dimmed","tok.label-primary-dimmed","tok.button-contrast-fill","tok.hovercard-label-primary","tok.hovercard-label-secondary","tok.hovercard-label-tertiary","tok.toast-label","tok.menu-icon","tok.label-shimmer","tok.label-deep-diving-shimmer","tok.label-document-preview","tok.label-deep-diving","tok.label-primary-bluish","tok.chart-tools","tok.chart-messages","tok.state-idle-primary","tok.illustration-detail","tok.json-tree-property","tok.json-tree-punctuation","tok.json-tree-icon","tok.border-l1","tok.border-l2","tok.border-l3","tok.border-l4","tok.border-selected","tok.border-inverted","tok.border-inverted2","tok.settings-card-stroke","tok.onboarding-checkbox-border","tok.border-l2-darkmode-thin","tok.illustration-shadow","tok.brand-primary","tok.button-primary-fill","tok.button-primary-hover","tok.button-info-fill","tok.button-info-hover","tok.brand-text","tok.brand-primary-invert","tok.button-primary-dimmed","tok.link","tok.toast-action","tok.chart-system","tok.json-tree-number","tok.json-tree-keyword","tok.specific-sidebar-nav-item-active-accent","tok.brand-primary-new-colorprimary-new-color","tok.specific-sidebar-right-flash","tok.trajectory-accent","tok.onboarding-accent","tok.state-business-primary","tok.state-business-tertiary","tok.state-error-primary","tok.label-error","tok.state-error-secondary","tok.hovercard-state-error","tok.state-warn-primary","tok.state-warn-label","tok.state-warn-secondary","tok.state-warn-tertiary","tok.state-success-primary","tok.state-success-secondary","tok.state-success-tertiary","tok.state-done-primary","tok.hovercard-state-done","tok.json-tree-string","panel.bg.glassRow","panel.bg.glassAria","panel.bg.glassHint","panel.auto.title","panel.auto.note","panel.auto.toggle","panel.auto.toggleHint","panel.auto.morning","panel.auto.day","panel.auto.night","panel.pure.title","panel.pure.note","panel.pure.toggle","panel.pure.toggleHint","panel.pure.offHint","panel.pure.onHint","panel.reset.exportAll","panel.io.backupHint","panel.auto.current","panel.auto.pin","panel.auto.pinned","panel.foot.fromMirror","pick.title","pick.placeholder","pick.empty","pick.hint.move","pick.hint.pick","pick.hint.close","pick.group.theme","pick.group.custom","pick.group.toggle","panel.intro.note","panel.intro.close","panel.tag.warm","panel.tag.cool","panel.tag.neutral","panel.foot.mirrorTooBig","panel.foot.mirrorFailed","panel.foot.repo","panel.foot.star","panel.live.queueRow","panel.live.queueOn","panel.live.queueNote"];

const I18N_ZH = ["右侧栏快捷导航","更多标签","快捷导航锚点","当前宿主没有右侧栏服务，无法直达","打开失败：该标签当前不可用","品牌位","左上角 deepseek HARNESS 徽标；关闭时用宿主原生","启用","用自定义图片替换","用主题自带 logo（选图则用你的）","图片","选择图片…","更换图片…","当前品牌位预览","移除","不选图 = 用主题自带 logo；上传则压到最长边 512px","已替换。宿主若升级改动徽标结构，这里会静默回退到原生。","外观","共 {n} 套配色","改动即时生效","配色主题","选中即应用；深浅模式决定这组配色的哪一套生效","明暗","明暗模式","浅色","深色","跟随系统","新建自定义主题（克隆当前主题）","新建主题","编辑配色","复制","导出 JSON","删除","导入 JSON","Ztheme 主题链接","粘贴 Ztheme 主题链接","导入","导入中…","粘贴 Ztheme 主题分享链接（仅限已发布主题），例如","示例：焰芯像素","已导入 Ztheme 主题「{label}」","这不是 Ztheme 主题链接（形如 ztheme.com.cn/themes/xxx）","没找到这个主题：链接有误，或该主题还没发布到社区","抓取失败：网络不通或站点没响应，稍后再试","抓到了主题但转换失败；可在 Ztheme 导出 JSON 后用「导入 JSON」","背景底图","主栏与左栏共用一张底图；左栏透出多少由「侧栏通透度」决定，输入框保持主题实色","来源","底图来源","无","主题底图","自定义图片","图片","选择图片…","当前底图预览","移除","JPEG / PNG / WebP · 最大 8 MiB","样式","底图样式","淡化","全幅","可见度","满格 = 70% 不透明度","底图可见度（滑块 100% 对应实际不透明度 70%）","显示","新建会话页","底图丢了：这张主题的底图保存在浏览器的 IndexedDB 里，换浏览器、换端口或清站点数据后就没了（偏好能恢复，图不能）。请重新选一张图。","知道了","会话中","当前未启用底图，以上样式会在选中来源后生效。","Zhuoer 主题","跟随主题","{value}（当前）","{label} 取色器","{label} 十六进制色值"," 偏低","恢复{label}为克隆主题的值","恢复为克隆主题的值","当前就是克隆主题的值","自定义主题编辑器","编辑配色","关闭编辑器","关闭（有未保存改动会先确认）","名称","主题名称","深色","由浅色自动反推（底色/文字/边框反明度，品牌与语义色沿用）","编辑","编辑明暗","浅色","配色锚点","改这里，右侧真实界面实时跟着变；只有「保存」才落盘","层次分离","层次分离倍率（各层表面与底色的距离）","遮罩浓度","弹窗幕布的浓度倍率","高级 · 逐个 token","锚点背后的 156 个 token；文字类低于 3:1 会自动回退","展开全部 token","收起","有未保存改动，确定放弃？","有未保存改动","继续编辑","取消","放弃改动","保存","生成失败","模型没返回可解析的主题 JSON，换个说法再试","这张图没取到可用颜色","取色失败","色值不足以分配锚点","风格预设","{label} · 直角/圆角 {radius} · {body}","等宽","AI 与取色","生成结果先预览，点「填入」才改草稿","AI 生成","风格描述","描述风格，例如：复古终端，灰底，黄色主色蓝色次色，等宽字体，直角边框","生成中…","生成","「{label}」","（丢弃 {n} 个不认识的 key）","填入当前主题","应用","修改","已应用到 DSH","已应用 · 覆盖 {n} 键","已按参考图取色","{s} 键因对比度回退","预览","修改中","取消","应用这套","主题名","应用失败","自定义主题已达上限（{n} 套），先删一套再试","底纹：未启用 · 想要就说「加个底纹」","底纹没取到，已按纯配色应用","配色来源：按图取色","配色来源：模型配色","用模型配色","用取色","这张已被后面的新主题取代","丢弃","从图片取色","取色中…","选择图片…","清除","底图","单张 ≤ 3 MiB，存本机 IndexedDB","主题底图来源","跟随全局","用主题底纹","用我的照片","不用底图","深色（主图）","浅色（可选）","不传就用深色那张，不会自动反相","移除","主题底图预览","存 IndexedDB，单张 ≤ 3 MiB","素材类型","底图素材类型","线稿","照片","线稿不加侧栏磨砂、只留比底色亮的线；照片整张显示并加磨砂","可见度","主题底图可见度","形状与字体","只影响本主题，不动其他主题","圆角","第三方控件","压平第三方插件的硬编码圆角与描边","只影响自带圆角/边线的插件控件（如左侧栏分段按钮）；主题本身是直角时自动生效。","圆角大小","直角","小","标准","大","特大","正文字体","聊天字体","跟随 {theme}","排版","放大文字（界面文字 + 对话正文），不改布局尺寸——几何缩放会和宿主的侧栏拖拽打架，这条路已被门禁禁止","正文字号","正文字号","点击区","步骤图标","用语义色","想=紫 / 跑=蓝 / 看=绿 / 改与问=琥珀","标题配色","Markdown 标题配色","跟随正文","品牌色·淡","品牌色","从主题的品牌色与正文色推导，换主题/换强调色会自动跟着变","行高","Markdown 正文行高","紧凑","标准","舒展","只改正文行距，与段距互不影响","段距","Markdown 段落间距","段落/列表/引用/表格的间距与内边距","放大到 44×44","图标按钮最小 44px，触屏更稳；会略微撑开布局","上下文接近上限","状态联动","运行态呼吸","底纹随运行起伏","生成时底纹轻微起伏；关掉后完全静态","权限提示","输入框 1px 描边","仅可查看=绿、工作区内修改=不描边、自动审查=琥珀、完全权限=红；只改边框，不动底色","上下文压力","70% 起压暗","上下文接近上限时底纹压暗，并出现红色圆点","项目标记","标题旁显示","在会话标题旁显示当前工作区名（过长省略）+ 按项目分配的色边框；默认开，关掉即隐藏","计划","目标","团队","计划 / 目标 / 团队","标题旁显示","会话处于计划模式、有活动目标、或启用了团队时，标题旁出现对应小标签","正文约 {px}px","界面文字缩放未生效：没从宿主样式表里读到可缩放的 font-size 规则（把这条告诉我，我来补通路）","对话宽度","对话正文宽度（像素）","自适应","留空 = 跟随宿主自己的自适应宽度（窄窗口自动收窄）；填 640–1600 则写入宿主的对话宽度偏好，拖动手柄改的也是同一个值。只改宽度，不动布局","字体","用主题自带字体","界面字体族","扫描系统字体","扫描中…","已读到 {n} 个系统字体，已并入下拉","没能读取系统字体（浏览器不允许或窗口不在前台），可先在宿主外观里直接填","宿主已设正文字体：{font}，以宿主为准","本机没找到 {font}，会回落到主题字体","侧栏字体","侧栏字体族","只作用于左侧栏；宿主设了正文字体时同样以宿主为准","留空 = 跟随宿主与主题；要系统字体就点右侧扫描","中文字体","其他系统字体","跟随全局字体","小","默认","大","特大","超大","强调色","替换主题品牌色，作用于按钮与链接","颜色","强调色 {hex}","自定义强调色","恢复主题色","右侧栏快捷导航","会话标题下方、视图标签行最右端的一组快捷图标；点一下直接打开右侧栏对应标签，无需先展开侧栏","显示","快捷导航显示方式","三个常驻 · 悬停展开","全部显示","关闭","再点一次确认","恢复默认设置","将清除 {n} 套自定义主题及其底图（不可恢复），以及模式、字号、强调色与字体的自定义","将清除模式、字号、强调色与字体的自定义（当前没有自定义主题）","卓尔 · 朱砂","赤陶","长明","墨白","琥珀","绛结","灯下","南滩","流萤","烟蔷薇","潮生","陈笺","构建 {ver} · 持续保持样式表末位，压制并存插件的覆盖 · 偏好存在本机 localStorage，并同步一份到宿主目录","主题 JSON","导出主题 JSON","导入主题 JSON","关闭","全选复制即可分享；只含当前这套主题的锚点（不含派生出的 224 个 token），自定义底图不会随 JSON 导出。","粘贴对方导出的 JSON，导入后自动加进主题列表。","导入","JSON 解析失败或字段不合法（需要 id/label/base + dark/light 里的 --dsw-alias-* 颜色）","主题面板渲染出错：{msg}","重试","刷新页面","如果反复出现，把上面的信息发给作者。","自定义 {n}"," 副本","自定义主题最多 {n} 套，已达上限；先删掉一套再新建或导入。","有 {n} 套自定义主题超出上限 {max}，已排队：{names}。删掉一套可见的，排队里的会按顺序补上来。","知道了","已切换到 {label}","再点一次删除","底图会一并清除，且不可恢复","图片不能超过 3 MiB","浏览器存储（IndexedDB）配额不足，放不下这张图；请换一张更小的，或先删掉旧底图。","浏览器存储已满，这次修改没有保存。请删掉一些自定义主题或底图后重试。","底色","文字","边框","品牌主色","品牌次色","危险","警告","成功","玻璃拟态","新粗野主义","瑞士国际","编辑排版","奢华极简","有机自然","莫兰迪柔和","纸张灰白","赛博终端","极光界面","开发者终端","深空黑","Markdown 精细化","只改元素长相：标题字号、代码块、表格、引用块","标题字号","Markdown 标题字号","跟随主题","紧凑","分级明显","跟随主题＝用宿主定义的标题字号；分级明显＝标题之间拉得更开","代码块","Markdown 代码块样式","无边框","细边框","卡片","卡片＝加底色与圆角，代码块从正文里浮出来","表格","Markdown 表格样式","默认","带线","斑马纹","带线＝单元格加边框；斑马纹＝再加隔行底色与表头底色","引用块","Markdown 引用块样式","默认","加重","加重＝左边框加粗并加淡底色","选中一套风格，会新建一套可继续微调的自定义主题。","自定义配色","在自定义主题上逐色微调；保存后写入本机。","当前是内置主题。新建一套后，可以逐组改锚点色。","基于 {theme}","全局偏好","这些设置跨主题生效。","基色与明暗","克隆来源","克隆来源主题","实时预览：改锚点先落在这里，保存后才写入本机。","背景与表面","文字","描边","品牌","语义色","默认 {hex}","撤销","恢复克隆值","清空当前明暗的锚点覆盖","展开 AI 与取色","收起 AI 与取色","满格 = {p}% 不透明度（已按对比度限制）","主画布底色（整个窗口的底板，锚点本身）","一级层底色（贴底的内容面）","二级层底色（浮起一档，如输入框）","三级层底色（再浮一档）","四级层底色（最高的一层）","覆盖层底色（浮在内容之上的面）","骨架屏占位块底色","模块平台区块底色","卡片底色","卡片内宫格底色","设置页卡片底色","引导页卡片底色","代码块底色","代码块顶栏底色","行内代码底色","菜单分组标题底色","通用悬停底色","通用按下/选中底色","「本轮操作」触发区底色","触发区·悬停","滚动条槽底色（一级）","滚动条槽底色（二级）","用户气泡底色","主输入框底色","下拉选择器底色","提示条底色","菜单面板底色","侧栏导航项·选中底色","菜单浮层表面底色","浮起按钮底色","悬浮按钮底色","悬浮按钮·悬停","幽灵按钮·激活底色","幽灵按钮·激活悬停","幽灵按钮·激活描边（归在底色组）","工具栏按钮底色","工具栏按钮·悬停","Markdown 占位块底色","引用块底色","标签块底色","提示气泡底色","悬停卡底色（正文卡在列表里悬浮时）","卡片·悬停","文档预览底色","多选框底色","文档选中高亮","插画主表面","插画背衬","插画背景","插画内嵌块","引导页次级卡片底色","提示气泡里快捷键块的底","JSON 树·悬停行","不透明悬停底（压住下层）","代码分段·选中的那一页","代码分段·未选中","滚动条·悬停（一级）","滚动条·悬停（二级）","开关滑块","气泡内高亮片段","上传进度轨道","引导页主视觉区","登录页输入框","侧栏毛玻璃底色","侧栏毛玻璃·悬停","侧栏折叠态毛玻璃","侧栏折叠态·悬停","侧栏薄着色","侧栏顶部渐隐起点","侧栏顶部渐隐透明端","侧栏底部渐隐起点","侧栏底部渐隐透明端","弹窗幕布遮罩（一级）","弹窗幕布遮罩（二级）","弹窗幕布遮罩（三级）","看图模式幕布","拖拽上传幕布","强调色悬停底","危险色悬停底","diff 新增行底色","diff 删除行底色","代码 diff·新增底","代码 diff·删除底","新增行·行号侧栏","删除行·行号侧栏","新增行·标记块","删除行·标记块","正文主文字色（绝大多数文本都用它）","次级文字（说明、标签）","三级文字（最弱的提示、占位）","图注 / 小号注释文字","淡化文字（禁用流程里偏暗的那档）","主文字的淡化版（禁用态）","反色按钮上的文字色（深底浅字）","悬停卡·主文字","悬停卡·次级文字","悬停卡·三级文字","浮动提示条的文字","菜单里的图标色","「深度求索中」这类流光文字","深潜状态的流光文字","文档预览里的文字","深潜状态的文字","偏蓝的主文字（信息态）","图表里「工具调用」序列","图表里「消息」序列","空闲 / 静默状态的文字","插画里的细节线","JSON 树的键名","JSON 树的标点（冒号、括号）","JSON 树的类型图标","一级边框（最常用、最淡）","二级边框（略重，用来分区块）","三级边框（轮廓更清楚）","四级边框（最重，强强调）","选中态描边","反色边框（深底上画浅边）","反色边框·更强一档","设置页卡片的描边","引导页复选框的描边","深色模式下更细的二级边框","插画的投影","品牌主色（logo、主按钮）","主按钮底色","主按钮·悬停","信息按钮底色","信息按钮·悬停","品牌色文字（链接式强调）","品牌色反色版（浅底上的深品牌色）","主按钮·禁用 / 次要底（暗一档）","链接色","浮动提示条里的操作文字","图表里「系统」序列","JSON 树的数字","JSON 树的关键字（true / null）","侧栏导航项·选中的强调条","宿主里带重复后缀的品牌色别名（等同品牌主色）","侧栏右缘的闪光提示","品牌次色（轨迹强调、业务点缀）","引导页强调色","业务态主色","业务态弱化色","危险 / 错误主色","错误文字","危险态的浅色表层（保留红调）","悬停卡里的错误色","警告主色","警告文字","警告·次级色","警告·三级色","成功主色","成功·次级色","成功·三级色","完成态主色","悬停卡里的完成色","JSON 树的字符串","侧栏通透度","侧栏通透度","0% = 侧栏实色；侧栏透出的底图量 = 可见度 × 本滑块，100% = 该图在侧栏区域允许的最透（纹理档与主栏同等），下限按侧栏那块图的亮度自动算，保证文字不糊；图宽需 ≥1.5× 窗口，否则整窗铺开会被放大发糊","自动更换主题","按时段换：开启后立刻应用当前时段，之后在时段边界切换。边界一到会用该时段的主题替换当前主题（手选的那套可在列表里再点回来）","开关","按时段自动换主题","早上（6–12）","白天（12–18）","晚上（18–6）","纯配色模式","关掉底纹、玻璃与品牌位，只留配色；某处看着不对时用它缩到最小面","开关","只留配色","纯配色模式已开启：这些设置暂不生效","底纹、玻璃与品牌位的设置会在关闭后立即恢复","先导出全部","这是整库备份：含全部偏好与自定义主题（锚点 + 底图本体）。导入会一并还原；文件可能较大。","当前：{theme}（{slot}）· 下次 {next} 切换","本次固定（刷新前不再自动换）","已固定到本次会话结束；刷新后恢复按时段切换","本次偏好来自宿主目录里的镜像（换实例时自动接上；底图本体不在镜像里，需要重新上传）","主题速选","搜索主题、明暗、字号…","没有匹配项","移动","选中","关闭","内置主题","自定义主题","显示","卓尔主题已经接管了配色，当前是「{theme}」。想换别的，点下面的主题卡；要整个关掉，用「{reset}」。","知道了","暖色","冷色","中性","偏好镜像没同步：当前内容 {n} KB、超过 512 KiB 上限（多半是全局底图太大）。本机照常生效，但换机器带不走。","偏好镜像没同步：宿主端点在重启或不可用。本机照常生效，稍后自动重试。","GitHub ★","好用就给个 ★；坏了就开 issue","队列提示线","排队时显示","有排队或转向中的消息时，输入框内出现一条 2.4 s 呼吸的短线；清空即撤"];
const I18N_EN = ["Right sidebar quick nav","More tabs","Quick nav anchor","This host has no right-sidebar service","Could not open that tab","Brand slot","The deepseek HARNESS badge in the top-left; off means the host default","Enable","Replace it with your own image","Using the built-in logo (pick an image to override)","Image","Choose image…","Change image…","Current brand image preview","Remove","No image = built-in logo; uploads are downscaled to 512px max edge","Replaced. If a host upgrade changes the badge structure, this silently falls back to native.","Appearance","{n} palettes","Changes apply instantly","Color theme","Picking applies immediately; light/dark decides which of the two palettes applies","Light/dark","Color mode","Light","Dark","Follow system","Create a custom theme (cloned from the current one)","New theme","Edit colors","Duplicate","Export JSON","Delete","Import JSON","Ztheme theme link","Paste a Ztheme theme link","Import","Importing…","Paste a Ztheme theme share link (published themes only), e.g.","Example: Pixel Hellfire","Imported Ztheme theme \"{label}\"","Not a Ztheme theme link (expected ztheme.com.cn/themes/xxx)","Theme not found: the link is wrong, or the theme isn't published to the community yet","Fetch failed: network issue or the site didn't respond; try again later","Fetched the theme but conversion failed; export JSON in Ztheme and use Import JSON instead","Background image","One image shared by the main column and the sidebar (the sidebar share follows “Sidebar glass”); the composer keeps the theme solid color","Source","Background source","None","Theme texture","Custom image","Image","Choose image…","Current background preview","Remove","JPEG / PNG / WebP · up to 8 MiB","Style","Background style","Faded","Full bleed","Visibility","full = 70% opacity","Background visibility (100% on the slider equals 70% actual opacity)","Show on","New session page","The background image is gone: this theme's image lives in the browser's IndexedDB, so it does not survive a different browser, a different port, or clearing site data (the preferences come back, the image does not). Please pick an image again.","Got it","In session","Background is off; these styles apply once you pick a source.","Zhuoer theme","Follow theme","{value} (current)","{label} color picker","{label} hex value"," low","Reset {label} to the cloned theme value","Reset to the cloned theme value","Already the cloned theme value","Custom theme editor","Edit colors","Close editor","Close (unsaved changes are confirmed first)","Name","Theme name","Dark","Derived from the light scheme (background/text/border inverted; brand and semantic colors kept)","Edit","Editing scheme","Light","Color anchors","Edits preview on the live UI on the right; nothing is persisted until Save","Layer separation","Layer separation multiplier (distance between surfaces and the page background)","Scrim strength","Modal scrim strength multiplier","Advanced · per token","All 156 tokens behind the anchors; text below 3:1 reverts automatically","Show all tokens","Collapse","Unsaved changes — discard them?","Unsaved changes","Keep editing","Cancel","Discard changes","Save","Generation failed","The model did not return parsable theme JSON — try rephrasing","No usable colors found in this image","Color extraction failed","Not enough colors to assign anchors","Style presets","{label} · radius {radius} · {body}","monospace","AI & color picking","Results are previewed first; only Apply touches the draft","AI generation","Style description","Describe the style, e.g. retro terminal, grey background, yellow primary, blue secondary, monospace, square corners","Generating…","Generate","“{label}”"," ({n} unknown keys dropped)","Apply to current theme","Apply","Modify","Applied to DSH","Applied · overrides {n}","Sampled from the reference image","{s} reverted for contrast","Preview","Editing","Cancel","Apply these","Theme name","Failed to apply","Custom theme limit reached ({n}); delete one first","Texture: not enabled · say \"add a texture\" if you want one","Texture not available - applied colors only","Colors: sampled from image","Colors: model palette","Use model palette","Use sampled","Superseded by a newer theme below","Discard","Pick colors from image","Extracting…","Choose image…","Clear","Background image","One image ≤ 3 MiB, stored in local IndexedDB","Theme background source","Follow global","Theme texture","My photo","No background","Dark (main)","Light (optional)","Leave empty to reuse the dark image — never auto-inverted","Remove","Theme background preview","Stored in IndexedDB, ≤ 3 MiB per image","Material","Background material type","Line art","Photo","Line art skips the sidebar blur and keeps only strokes brighter than the base; a photo is shown whole and gets the blur","Visibility","Theme background visibility","Shape & fonts","Affects this theme only","Corner radius","Third-party controls","Flatten hard-coded radii and outlines in plugin UI","Only affects plugin controls that bring their own radius/borders (for example the sidebar segmented buttons). Turns on automatically when the theme itself is square.","Corner radius size","Square","Small","Normal","Large","Extra large","Body font","Chat font","Follow {theme}","Typography","Enlarges text (UI copy and message body) without touching layout geometry — geometric zoom fights the host’s sidebar drag and is banned by the gate","Message text size","Message text size","Hit target","Step icons","Semantic colours","Think = violet / run = blue / read = green / write & ask = amber","Heading colour","Markdown heading colour","Follow body","Brand (soft)","Brand","Derived from the theme brand and body colours — follows theme/accent changes","Line height","Markdown line height","Compact","Standard","Roomy","Line spacing only — independent of paragraph spacing","Paragraph spacing","Markdown paragraph spacing","Spacing and padding for paragraphs, lists, quotes and tables","Enlarge to 44×44","Icon buttons get a 44px floor for touch; layout widens slightly","Context is near its limit","Live state","Live breathing","Pulse while running","The texture gently pulses while the model runs; off = fully static","Permission cue","1 px composer outline","read-only = green, workspace-write = none, auto = amber, full access = red; border only, no background tint","Context pressure","Dim from 70%","Near the context limit the texture dims and a red dot appears","Project badge","Show beside the title","Shows the workspace name (ellipsised) plus a per-project coloured border beside the session title; on by default","Plan","Goal","Team","Plan / goal / team","Show beside the title","When the session is in plan mode, has an active goal, or has teams enabled, a small chip appears beside the title","≈{px}px body text","UI text scaling did not take effect: no scalable font-size rule was found in the host stylesheets (please report this line)","Transcript width","Transcript width in pixels","auto","Empty = follow the host's own adaptive width (narrows on small windows); 640–1600 writes the host's transcript-width preference, and the drag handle edits the same value. Only the width changes, never layout","Font","Use the theme’s own font","UI font family","Scan system fonts","Scanning…","{n} system fonts added to the list","Could not read system fonts (blocked by the browser or the window is not visible). You can type the family in Appearance instead","Appearance already sets a text font: {font} — that one wins","{font} is not installed here; it falls back to the theme font","Sidebar font","Sidebar font family","Applies to the left sidebar only; the Appearance text font still wins when set","Empty = follow Appearance and the theme. Use the scan button for system fonts","Chinese fonts","Other system fonts","Follow the global font","Small","Default","Large","Extra large","Huge","Accent color","Replaces the theme brand color on buttons and links","Color","Accent {hex}","Custom accent color","Restore theme color","Right sidebar quick nav","A group of quick icons at the far right of the view-tab row below the session title; one click opens the matching right-sidebar tab without expanding the sidebar first","Show","Quick nav display mode","Three pinned · expand on hover","Show all","Off","Click again to confirm","Restore default settings","Clears {n} custom theme(s) and their backgrounds (not recoverable), plus mode, font size, accent colour and font customizations","Clears mode, font size, accent colour and font customizations (no custom themes right now)","Zhuoer · Vermilion","Terracotta","Everlight","Ink & Ash","Amber","Crimson Knot","Lamplight","South Beach","Fireflies","Smoke Rose","Spring Tide","Old Letter","Build {ver} · keeps our stylesheet last so it wins over other plugins · settings live in local localStorage and are mirrored to the host directory","Theme JSON","Export theme JSON","Import theme JSON","Close","Select all and copy to share; contains this theme’s anchors only (not the 224 derived tokens). A custom background image is not included.","Paste JSON exported by someone else; it is added to the theme list.","Import","JSON could not be parsed or is invalid (needs id/label/base plus --dsw-alias-* colors under dark/light)","The theme panel crashed: {msg}","Retry","Reload page","If this keeps happening, send the message above to the author.","Custom {n}"," copy","At most {n} custom themes; delete one before creating or importing another.","You have {n} custom themes beyond the limit of {max}; they are queued: {names}. Delete a visible one and the queue fills in, in order.","Got it","Switched to {label}","Click again to delete","Its background will be deleted too, and cannot be recovered","Image must be under 3 MiB","The browser storage quota (IndexedDB) is full and cannot hold this image; pick a smaller one, or delete some old backgrounds first.","Browser storage is full, so this change was not saved. Delete some custom themes or backgrounds, then try again.","Background","Text","Border","Brand primary","Brand secondary","Danger","Warning","Success","Glassmorphism","Neo-brutalism","Swiss International","Editorial","Luxury minimal","Organic","Morandi","Paper","Cyber terminal","Aurora","Developer terminal","Deep space","Markdown refinement","Element looks only: heading size, code block, table, quote","Heading size","Markdown heading size","Follow theme","Compact","Clear levels","Follow theme uses the host heading sizes; Clear levels spaces them out further","Code block","Markdown code block style","No border","Thin border","Card","Card adds a background and radius so the block lifts off the text","Table","Markdown table style","Default","Bordered","Zebra","Bordered adds cell borders; Zebra adds row shading and a header background","Quote","Markdown quote style","Default","Strong","Strong thickens the left rule and adds a tinted background","Pick a style to start a customizable theme you can keep tuning.","Custom colors","Tune a custom theme color by color; saving writes it to this device.","This is a built-in theme. Create a custom one to tune its anchor colors.","Based on {theme}","Global preferences","These settings apply across themes.","Base & mode","Base theme","Base theme","Live preview: anchor changes show here first; saving writes them to this device.","Background & surfaces","Text","Borders","Brand","Semantic colors","Default {hex}","Undo","Reset to base","Clear anchor overrides for this mode","Show AI & image tools","Hide AI & image tools","full = {p}% opacity (capped for contrast)","Canvas base (window floor; the anchor itself)","Layer 1 fill (lowest content surface)","Layer 2 fill (one step up, e.g. inputs)","Layer 3 fill (another step up)","Layer 4 fill (topmost)","Overlay fill (above content)","Skeleton placeholder fill","Module platform fill","Card fill","Card tile fill","Settings card fill","Onboarding card fill","Code block fill","Code block banner fill","Inline code fill","Menu group header fill","Generic hover fill","Generic active (pressed) fill","Turn trigger fill","Turn trigger fill · hover","Scrollbar track fill (level 1)","Scrollbar track fill (level 2)","User bubble fill","Main composer fill","Selector fill","Tip fill","Menu panel fill","Sidebar nav item · active fill","Menu surface fill","Elevated button fill","Floating button fill","Floating button · hover","Ghost button · active fill","Ghost button · active hover","Ghost button · active stroke (grouped with fills)","Toolbar button fill","Toolbar button · hover","Markdown placeholder fill","Blockquote fill","Tag fill","Tooltip fill","Hover card fill","Card fill · hover","Document preview fill","Multi-select fill","Document selection highlight","Illustration surface","Illustration backing","Illustration background","Illustration inset","Onboarding secondary fill","Tooltip key cap fill","JSON tree · hover row","Opaque hover fill (covers what is under)","Code segment · selected tab","Code segment · unselected tab","Scrollbar · hover (level 1)","Scrollbar · hover (level 2)","Switch thumb","Bubble highlight","Upload progress track","Guide hero area","Login input fill","Sidebar glass fill","Sidebar glass · hover","Collapsed sidebar glass","Collapsed sidebar glass · hover","Sidebar tint","Sidebar top wash","Sidebar top wash · clear end","Sidebar bottom wash","Sidebar bottom wash · clear end","Modal mask (level 1)","Modal mask (level 2)","Modal mask (level 3)","Photo viewer mask","Drag-drop mask","Accent hover fill","Danger hover fill","Diff added line fill","Diff deleted line fill","Code diff added fill","Code diff deleted fill","Added line · gutter fill","Deleted line · gutter fill","Added line · marker fill","Deleted line · marker fill","Primary text (most text)","Secondary text (captions, labels)","Tertiary text (weakest hints)","Caption text","Dimmed text","Primary text, dimmed","Text on contrast buttons","Hover card · primary text","Hover card · secondary text","Hover card · tertiary text","Toast text","Menu icon","Shimmer text (running state)","Deep-diving shimmer text","Document preview text","Deep-diving state text","Primary text, bluish","Chart · tool-call series","Chart · message series","Idle state text","Illustration detail stroke","JSON tree · property key","JSON tree · punctuation","JSON tree · type icon","Border level 1 (most common)","Border level 2","Border level 3","Border level 4 (heaviest)","Selected outline","Inverted border","Inverted border, stronger","Settings card stroke","Onboarding checkbox border","Level 2 border, thinner in dark mode","Illustration shadow","Brand primary (logo, primary button)","Primary button fill","Primary button · hover","Info button fill","Info button · hover","Brand-coloured text","Brand primary, inverted","Primary button, dimmed","Link colour","Toast action text","Chart · system series","JSON tree · number","JSON tree · keyword","Sidebar nav item · active accent","Brand alias with a duplicated suffix (same as brand primary)","Sidebar right-edge flash","Secondary brand (trajectory accent)","Onboarding accent","Business state primary","Business state tertiary","Danger primary","Error text","Danger tinted surface","Hover card · error","Warning primary","Warning text","Warning secondary","Warning tertiary","Success primary","Success secondary","Success tertiary","Done state primary","Hover card · done","JSON tree · string","Sidebar glass","Sidebar glass transparency","0% = solid sidebar; the sidebar share of the image = visibility × this slider, 100% = the most this image allows under the sidebar (equal to the main column for line textures), solved from the brightness under the sidebar so text stays readable; the image should be at least 1.5× the window width, otherwise covering the window upscales it and it goes soft","Auto theme by time","Switches by time slot: enabling applies the current slot right away, then switches at each boundary. At a boundary the slot theme replaces whatever is active (your manual pick can be re-selected from the list)","Enable","Rotate by time of day","Morning (6–12)","Day (12–18)","Evening (18–6)","Colour-only mode","Turns texture, glass and the brand mark off, keeping just the palette; use it to shrink to the minimum when something looks wrong","Enable","Palette only","Colour-only mode is on: these settings are inactive","Texture, glass and brand settings come back as soon as you turn this off","Export everything first","This is a full backup: every preference and custom theme (anchors plus the background images themselves). Import restores all of it; the file can be large.","Now: {theme} ({slot}) · next switch at {next}","Pin for this session (no more auto switches until reload)","Pinned until this page is reloaded; time-based switching resumes after a reload","These settings came from the host-side mirror (picked up automatically when switching instances; the background images themselves are not mirrored — re-upload them)","Quick theme picker","Search themes, mode, text size…","No matches","move","apply","close","Built-in themes","Custom themes","Display","Zhuoer Theme has taken over the colours; you are on 「{theme}」. Pick another card below to switch, or use 「{reset}」 to turn it off entirely.","Got it","Warm","Cool","Neutral","Preference mirror not synced: the payload is {n} KB, over the 512 KiB limit (usually a large global background). It still works on this machine but will not travel with you.","Preference mirror not synced: the host endpoint is restarting or unavailable. It still works locally and retries later.","GitHub ★","Useful? Star it. Broken? Open an issue.","Queue line","Show while queued","A short breathing line appears inside the composer while messages are queued or steering; removed when the queue empties"];
const I18N_DE = ["Schnellnavigation in der rechten Seitenleiste","Weitere Tabs","Anker der Schnellnavigation","Dieser Host hat keinen Dienst für die rechte Seitenleiste","Dieser Tab ließ sich nicht öffnen","Markenplatz","Das deepseek HARNESS-Badge oben links; aus bedeutet die Standarddarstellung des Hosts","Aktivieren","Durch ein eigenes Bild ersetzen","Standardlogo wird verwendet (Bild wählen zum Ersetzen)","Bild","Bild wählen…","Bild ändern…","Vorschau des aktuellen Markenbilds","Entfernen","Kein Bild = Standardlogo; Uploads werden auf maximal 512 px Kantenlänge verkleinert","Ersetzt. Ändert ein Host-Update die Badge-Struktur, wird stillschweigend auf das Original zurückgefallen","Darstellung","{n} Paletten","Änderungen wirken sofort","Farbthema","Die Auswahl wirkt sofort; hell/dunkel entscheidet, welche der beiden Paletten gilt","Hell/dunkel","Farbmodus","Hell","Dunkel","System folgen","Eigenes Thema erstellen (Kopie des aktuellen)","Neues Thema","Farben bearbeiten","Duplizieren","JSON exportieren","Löschen","JSON importieren","Ztheme-Themenlink","Ztheme-Themenlink einfügen","Importieren","Importiere…","Ztheme-Theme-Link einfügen (nur veröffentlichte Themen), z. B.","Beispiel: Pixel Hellfire","Ztheme-Theme „{label}“ importiert","Kein Ztheme-Themenlink (erwartet ztheme.com.cn/themes/xxx)","Theme nicht gefunden: Link falsch oder Theme noch nicht in der Community veröffentlicht","Abruf fehlgeschlagen: Netzwerkproblem oder keine Antwort der Seite; später erneut versuchen","Theme abgerufen, aber Konvertierung fehlgeschlagen; in Ztheme als JSON exportieren und „JSON importieren“ nutzen","Hintergrundbild","Ein Bild für Hauptspalte und Seitenleiste (der Anteil der Leiste folgt „Seitenleisten-Transparenz“); das Eingabefeld behält die Volltonfarbe des Themas","Quelle","Hintergrundquelle","Keins","Thementextur","Eigenes Bild","Bild","Bild wählen…","Vorschau des aktuellen Hintergrunds","Entfernen","JPEG / PNG / WebP · bis 8 MiB","Stil","Hintergrundstil","Ausgeblendet","Randlos","Sichtbarkeit","randlos = 70 % Deckkraft","Sichtbarkeit des Hintergrunds (100 % am Regler entsprechen 70 % realer Deckkraft)","Anzeigen in","Neue Sitzungsseite","Das Hintergrundbild ist weg: Das Bild dieses Themes liegt im IndexedDB des Browsers und übersteht weder einen anderen Browser noch einen anderen Port noch das Löschen der Website-Daten (die Einstellungen kommen zurück, das Bild nicht). Bitte wähle erneut ein Bild aus.","Verstanden","In der Sitzung","Der Hintergrund ist aus; diese Stile greifen, sobald du eine Quelle wählst","Zhuoer-Thema","Dem Thema folgen","{value} (aktuell)","Farbwähler für {label}","Hex-Wert von {label}"," niedrig","{label} auf den Wert des kopierten Themas zurücksetzen","Auf den Wert des kopierten Themas zurücksetzen","Bereits der Wert des kopierten Themas","Editor für eigene Themen","Farben bearbeiten","Editor schließen","Schließen (ungespeicherte Änderungen werden bestätigt)","Name","Themenname","Dunkel","Aus dem hellen Schema abgeleitet (Hintergrund/Text/Rahmen invertiert; Marke- und Semantikfarben bleiben)","Bearbeiten","Bearbeitetes Schema","Hell","Farbanker","Änderungen sind sofort in der echten Oberfläche rechts sichtbar; gespeichert wird erst mit „Speichern“","Ebenen-Abstand","Multiplikator für den Abstand der Flächen zum Seitenhintergrund","Maskenstärke","Multiplikator für die Stärke der Dialogmaske","Erweitert · Token für Token","Alle 156 Tokens hinter den Ankern; Text unter 3:1 fällt automatisch zurück","Alle Tokens anzeigen","Einklappen","Ungespeicherte Änderungen – verwerfen?","Ungespeicherte Änderungen","Weiter bearbeiten","Abbrechen","Änderungen verwerfen","Speichern","Erzeugung fehlgeschlagen","Das Modell lieferte kein parsebares Themen-JSON – formuliere die Beschreibung neu","In diesem Bild wurden keine brauchbaren Farben gefunden","Farbextraktion fehlgeschlagen","Zu wenige Farben, um die Anker zu belegen","Stil-Voreinstellungen","{label} · Radius {radius} · {body}","Dicktengleich","KI und Farbwahl","Zuerst wird eine Vorschau gezeigt; erst „Anwenden“ ändert den Entwurf","KI-Erzeugung","Stilbeschreibung","Beschreibe den Stil, z. B. Retro-Terminal, grauer Hintergrund, gelbe Primärfarbe, blaue Sekundärfarbe, dicktengleich, eckige Ecken","Wird erzeugt…","Erzeugen","„{label}“"," ({n} unbekannte Schlüssel verworfen)","Auf das aktuelle Thema anwenden","Anwenden","Ändern","Auf DSH angewendet","Angewendet · {n} Überschreibungen","Farben aus dem Referenzbild entnommen","{s} wegen Kontrast zurückgesetzt","Vorschau","Bearbeitung","Abbrechen","Diese anwenden","Themenname","Anwenden fehlgeschlagen","Limit für eigene Themes erreicht ({n}); lösche zuerst eines","Textur: nicht aktiviert · sag „Textur hinzufügen“, wenn du eine möchtest","Textur nicht verfügbar – nur Farben angewendet","Farben: aus dem Bild entnommen","Farben: Modellpalette","Modellpalette nutzen","Entnommene nutzen","Durch ein neueres Theme ersetzt","Verwerfen","Farben aus einem Bild entnehmen","Wird entnommen…","Bild wählen…","Leeren","Hintergrundbild","Ein Bild ≤ 3 MiB, gespeichert im lokalen IndexedDB","Hintergrundquelle des Themas","Global folgen","Thementextur","Mein Foto","Kein Hintergrund","Dunkel (Haupt)","Hell (optional)","Leer lassen, um das dunkle Bild zu nutzen — nie automatisch invertiert","Entfernen","Vorschau des Themenhintergrunds","Im IndexedDB gespeichert, ≤ 3 MiB je Bild","Materialart","Art des Hintergrundbilds","Lineatur","Foto","Lineatur ohne Seitenleisten-Weichzeichner, nur hellere Linien; Foto wird ganzflächig gezeigt und weichgezeichnet","Sichtbarkeit","Sichtbarkeit des Themenhintergrunds","Formen und Schriften","Betrifft nur dieses Thema","Eckenradius","Bedienelemente anderer Plugins","Fest verdrahtete Radien und Rahmen in der Plugin-Oberfläche abflachen","Betrifft nur Bedienelemente von Plugins, die eigene Radien oder Rahmen mitbringen (z. B. die Segment-Schalter der Seitenleiste). Schaltet sich automatisch ein, wenn das Thema selbst eckig ist","Größe des Eckenradius","Eckig","Klein","Normal","Groß","Sehr groß","Textschrift","Chat-Schrift","{theme} folgen","Typografie","Vergrößert Text (Oberfläche und Nachrichtentext), ohne die Layoutgeometrie anzufassen: geometrischer Zoom bringt das Ziehen der Host-Seitenleiste durcheinander und ist durch das Gate verboten","Schriftgröße des Nachrichtentexts","Schriftgröße des Nachrichtentexts","Trefferfläche","Schritt-Symbole","Semantische Farben","Denken = Violett / Ausführen = Blau / Lesen = Grün / Schreiben und Fragen = Bernstein","Farbe der Überschriften","Farbe der Markdown-Überschriften","Wie der Text","Marke (weich)","Marke","Aus Marken- und Textfarbe des Themas abgeleitet – folgt Themen- und Akzentänderungen","Zeilenhöhe","Zeilenhöhe des Markdown-Texts","Kompakt","Standard","Weitläufig","Nur der Zeilenabstand – unabhängig vom Absatzabstand","Absatzabstand","Absatzabstand im Markdown","Abstände und Innenabstände für Absätze, Listen, Zitate und Tabellen","Auf 44×44 vergrößern","Symbolschalter bekommen eine Mindestgröße von 44 px fürs Tippen; das Layout wird etwas breiter","Kontext nähert sich dem Limit","Live-Zustand","Atmung im Lauf","Pulsieren beim Laufen","Die Textur pulsiert leicht, während das Modell läuft; aus = völlig statisch","Berechtigungs-Hinweis","1-px-Rahmen am Eingabefeld","Nur lesen = grün, Arbeitsbereich = kein Rahmen, Auto = bernstein, Vollzugriff = rot; nur Rahmen, kein Hintergrund","Kontextdruck","Abdunkeln ab 70 %","Nahe dem Kontextlimit dunkelt die Textur ab und ein roter Punkt erscheint","Projekt-Marke","Neben dem Titel zeigen","Zeigt neben dem Sitzungstitel den Arbeitsbereichsnamen (gekürzt) mit einer projektbezogenen farbigen Umrandung; standardmäßig an","Plan","Ziel","Team","Plan / Ziel / Team","Neben dem Titel zeigen","Im Planmodus, bei aktivem Ziel oder aktiviertem Team erscheint ein kleiner Chip neben dem Titel","Text ≈ {px} px","Die Skalierung des Oberflächentexts hat nicht gegriffen: In den Stylesheets des Hosts wurde keine skalierbare font-size-Regel gefunden (bitte diese Zeile melden)","Breite des Verlaufs","Breite des Verlaufs in Pixeln","Auto","Leer = der eigenen adaptiven Breite des Hosts folgen (verengt sich in kleinen Fenstern); 640–1600 schreibt die Breitenvorgabe des Hosts, und der Ziehgriff ändert denselben Wert. Nur die Breite ändert sich, nie das Layout","Schrift","Schrift des Themas verwenden","Schriftfamilie der Oberfläche","Systemschriften einlesen","Wird eingelesen…","{n} Systemschriften zur Liste hinzugefügt","Systemschriften konnten nicht gelesen werden (vom Browser gesperrt oder Fenster nicht sichtbar). Alternativ in den Darstellungseinstellungen eintragen","In den Darstellungseinstellungen ist bereits eine Textschrift gesetzt: {font} – diese gilt","{font} ist hier nicht installiert; es wird auf die Theme-Schrift zurückgefallen","Seitenleisten-Schrift","Schriftfamilie der Seitenleiste","Gilt nur für die linke Seitenleiste; eine gesetzte Textschrift gewinnt weiterhin","Leer = Darstellungseinstellungen und Theme folgen. Systemschriften über die Schaltfläche einlesen","Chinesische Schriften","Weitere Systemschriften","Globaler Schrift folgen","Klein","Standard","Groß","Sehr groß","Riesig","Akzentfarbe","Ersetzt die Markenfarbe des Themas an Buttons und Links","Farbe","Akzent {hex}","Eigene Akzentfarbe","Themenfarbe wiederherstellen","Schnellnavigation in der rechten Seitenleiste","Eine Gruppe von Schnellzugriffen ganz rechts in der Ansichts-Tab-Reihe unter dem Sitzungstitel; ein Klick öffnet den passenden Tab der rechten Seitenleiste, ohne sie vorher auszuklappen","Anzeigen","Anzeigemodus der Schnellnavigation","Drei angeheftet · klappt beim Überfahren auf","Alle anzeigen","Aus","Noch einmal klicken zum Bestätigen","Standardeinstellungen wiederherstellen","Löscht {n} eigene(s) Thema(s) samt Hintergrund (nicht wiederherstellbar) sowie Anpassungen an Modus, Schriftgröße, Akzentfarbe und Schrift","Löscht Anpassungen an Modus, Schriftgröße, Akzentfarbe und Schrift (derzeit keine eigenen Themen)","Zhuoer · Zinnober","Terrakotta","Ewiges Licht","Tusche & Asche","Bernstein","Karmesinknoten","Lampenlicht","South Beach","Glühwürmchen","Rauchrose","Frühlingsflut","Alter Brief","Build {ver} · hält unser Stylesheet zuletzt, damit es andere Plugins überstimmt · Einstellungen liegen im lokalen localStorage und werden in das Host-Verzeichnis gespiegelt","Themen-JSON","Themen-JSON exportieren","Themen-JSON importieren","Schließen","Alles markieren und zum Teilen kopieren; enthält nur die Anker dieses Themas (nicht die 224 abgeleiteten Tokens). Ein eigenes Hintergrundbild ist nicht enthalten","JSON einfügen, das jemand exportiert hat; es wird der Themenliste hinzugefügt","Importieren","JSON konnte nicht gelesen werden oder ist ungültig (nötig sind id/label/base sowie --dsw-alias-*-Farben unter dark/light)","Das Themen-Panel ist abgestürzt: {msg}","Erneut versuchen","Seite neu laden","Falls das weiterhin passiert, schicke die obige Meldung an die Autorin oder den Autor","Eigenes {n}"," Kopie","Höchstens {n} eigene Themes; lösche eines, bevor du ein weiteres anlegst oder importierst","Es gibt {n} eigene Themen über dem Limit von {max}; sie stehen in der Warteschlange: {names}. Löschen Sie ein sichtbares, rücken die wartenden der Reihe nach nach.","Verstanden","Zu {label} gewechselt","Noch einmal klicken zum Löschen","Der Hintergrund wird mitgelöscht und kann nicht wiederhergestellt werden","Das Bild muss kleiner als 3 MiB sein","Das Browser-Speicher-Kontingent (IndexedDB) ist voll und fasst dieses Bild nicht; bitte ein kleineres wählen oder zuerst alte Hintergründe löschen.","Der Browserspeicher ist voll; diese Änderung wurde nicht gespeichert. Löschen Sie einige eigene Themes oder Hintergründe und versuchen Sie es erneut.","Hintergrund","Text","Rahmen","Primäre Markenfarbe","Sekundäre Markenfarbe","Gefahr","Warnung","Erfolg","Glasmorphismus","Neobrutalismus","International Style","Editorial","Minimaler Luxus","Organisch","Morandi","Papier","Cyber-Terminal","Polarlicht","Entwicklerterminal","Tiefenraum","Markdown-Verfeinerung","Nur das Aussehen: Überschriftengröße, Codeblock, Tabelle, Zitat","Überschriftengröße","Größe der Markdown-Überschriften","Wie das Thema","Kompakt","Klare Stufen","Wie das Thema nutzt die Größen des Hosts; Klare Stufen spreizt die Überschriften weiter auseinander","Codeblock","Stil des Markdown-Codeblocks","Ohne Rahmen","Dünner Rahmen","Karte","Karte ergänzt Fläche und Radius – der Block hebt sich vom Text ab","Tabelle","Stil der Markdown-Tabelle","Standard","Mit Linien","Zebra","Mit Linien setzt Zellrahmen; Zebra ergänzt Zeilenschattierung und Kopfzeile","Zitat","Stil des Markdown-Zitats","Standard","Deutlich","Deutlich verdickt den linken Strich und legt einen zarten Hintergrund dazu","Wähle einen Stil, um ein anpassbares Thema zu erstellen, das du weiter verfeinern kannst.","Eigene Farben","Passe ein eigenes Thema Farbe für Farbe an; beim Speichern wird es auf diesem Gerät abgelegt.","Dies ist ein eingebautes Thema. Erstelle ein eigenes, um seine Ankerfarben anzupassen.","Basiert auf {theme}","Globale Einstellungen","Diese Einstellungen gelten für alle Themen.","Basis und Modus","Basis-Thema","Basis-Thema","Live-Vorschau: Ankeränderungen erscheinen zuerst hier; beim Speichern werden sie auf diesem Gerät abgelegt.","Hintergrund und Flächen","Text","Rahmen","Marke","Semantische Farben","Standard {hex}","Rückgängig","Auf Basis zurücksetzen","Anker-Überschreibungen dieses Modus löschen","KI- und Bildwerkzeuge einblenden","KI- und Bildwerkzeuge ausblenden","randlos = {p} % Deckkraft (kontrastbedingt begrenzt)","Fensterhintergrund","Ebene 1 (unterste Fläche)","Ebene 2 (eine Stufe höher)","Ebene 3 (noch eine Stufe höher)","Ebene 4 (oberste Fläche)","Overlay-Fläche (über dem Inhalt)","Skelett-Platzhalter","Modulplattform-Fläche","Kartenfläche","Kachel in der Karte","Einstellungs-Karte","Onboarding-Karte","Codeblock-Fläche","Codeblock-Kopfleiste","Inline-Code-Fläche","Menü-Gruppenkopf","Allgemeiner Hover","Allgemein gedrückt/aktiv","Auslöser der Runde","Auslöser · Hover","Bildlaufspur (Stufe 1)","Bildlaufspur (Stufe 2)","Nutzerblase","Haupteingabefeld","Auswahlfeld","Hinweisleiste","Menüpanel","Seitenleiste · aktiv","Menü-Oberfläche","Angehobene Schaltfläche","Schwebende Schaltfläche","Schwebend · Hover","Ghost-Schaltfläche · aktiv","Ghost · aktiver Hover","Ghost · aktiver Rahmen","Werkzeugleisten-Schaltfläche","Werkzeugleiste · Hover","Markdown-Platzhalter","Zitatfläche","Tag-Fläche","Tooltip-Fläche","Hover-Karte","Karte · Hover","Dokumentvorschau","Mehrfachauswahl","Dokumentauswahl","Illustration: Fläche","Illustration: Träger","Illustration: Hintergrund","Illustration: Einsatz","Onboarding, sekundäre Karte","Tastenkürzel im Tooltip","JSON-Baum · Hover-Zeile","Deckender Hover (verdeckt)","Code-Segment · aktiv","Code-Segment · inaktiv","Bildlauf · Hover (1)","Bildlauf · Hover (2)","Schalterknopf","Markierung in der Blase","Upload-Fortschrittsspur","Leitfaden-Hauptbereich","Anmelde-Eingabefeld","Seitenleiste Milchglas","Milchglas · Hover","Eingeklappt Milchglas","Eingeklappt · Hover","Leichte Seitentönung","Seitenleiste oben: Start","oben: transparentes Ende","unten: Start","unten: transparentes Ende","Dialogmaske (Stufe 1)","Dialogmaske (Stufe 2)","Dialogmaske (Stufe 3)","Bildansicht-Maske","Ziehen-und-Ablegen-Maske","Akzent-Hover","Gefahr-Hover","Diff: hinzugefügte Zeile","Diff: entfernte Zeile","Code-Diff: hinzugefügt","Code-Diff: entfernt","Hinzugefügt · Rand","Entfernt · Rand","Hinzugefügt · Marke","Entfernt · Marke","Haupttextfarbe","Sekundärtext","Tertiärtext","Bildunterschrift","Gedimmter Text","Haupttext, gedimmt","Text auf Kontrastknopf","Hover-Karte · Haupttext","Hover-Karte · Sekundärtext","Hover-Karte · Tertiärtext","Toast-Text","Menüsymbol","Schimmer-Text (läuft)","Deep-Dive-Schimmer","Dokumentvorschau-Text","Deep-Dive-Text","Haupttext, bläulich","Diagramm: Werkzeuge","Diagramm: Nachrichten","Leerlauf-Text","Illustration: Detail","JSON-Baum: Schlüssel","JSON-Baum: Satzzeichen","JSON-Baum: Typ-Symbol","Rahmenstufe 1 (häufigste)","Rahmenstufe 2","Rahmenstufe 3","Rahmenstufe 4 (kräftigste)","Auswahlrahmen","Invertierter Rahmen","Invertiert, stärker","Rahmen der Einstellungskarte","Onboarding-Kontrollkästchen","Stufe 2, dünn im Dunkelmodus","Illustration: Schatten","Markenhauptfarbe","Hauptschaltfläche","Hauptschaltfläche · Hover","Info-Schaltfläche","Info-Schaltfläche · Hover","Markenfarbener Text","Markenfarbe, invertiert","Hauptschaltfläche, gedimmt","Linkfarbe","Toast-Aktion","Diagramm: System","JSON-Baum: Zahl","JSON-Baum: Schlüsselwort","Seitenleiste · aktiver Akzent","Brand-Alias mit doppeltem Suffix (wie Hauptfarbe)","Blitz am rechten Seitenrand","Sekundärfarbe (Verlauf)","Onboarding-Akzent","Geschäftsstatus-Farbe","Geschäftsstatus, tertiär","Gefahr-/Fehlerfarbe","Fehlertext","Gefahrfläche (rötlich)","Hover-Karte: Fehler","Warnfarbe","Warntext","Warnung, sekundär","Warnung, tertiär","Erfolgsfarbe","Erfolg, sekundär","Erfolg, tertiär","Erledigt-Farbe","Hover-Karte: erledigt","JSON-Baum: Zeichenkette","Seitenleisten-Transparenz","Seitenleisten-Transparenz","0 % = deckende Leiste; der Bildanteil der Leiste = Sichtbarkeit × dieser Regler, 100 % = das Maximum, das dieses Bild unter der Leiste zulässt (bei Linien-Texturen gleich der Hauptspalte), die Untergrenze wird aus der Helligkeit unter der Leiste berechnet, damit Text lesbar bleibt; das Bild sollte mindestens 1,5× so breit wie das Fenster sein, sonst wird es hochskaliert und unscharf","Thema nach Tageszeit","Wechselt nach Zeitfenster: beim Einschalten gilt sofort das aktuelle Fenster, danach wird an jeder Grenze gewechselt. An der Grenze ersetzt das Fenster-Thema das aktive (die eigene Wahl lässt sich in der Liste erneut anklicken)","Aktivieren","Nach Tageszeit wechseln","Morgen (6–12)","Tag (12–18)","Abend (18–6)","Nur-Farben-Modus","Schaltet Textur, Glas und Markenzeichen aus und lässt nur die Farbpalette übrig; damit lässt sich bei Problemen auf das Minimum zurückgehen","Aktivieren","Nur Farbpalette","Farbmodus aktiv: Diese Einstellungen sind inaktiv","Textur-, Glas- und Marken-Einstellungen gelten sofort wieder, sobald du das abschaltest","Zuerst alles exportieren","Das ist eine Komplettsicherung: alle Einstellungen und eigenen Themen (Anker plus die Hintergrundbilder selbst). Der Import stellt alles wieder her; die Datei kann groß sein.","Jetzt: {theme} ({slot}) · nächster Wechsel um {next}","Für diese Sitzung festhalten (kein automatischer Wechsel bis zum Neuladen)","Bis zum Neuladen festgehalten; danach greift der Zeitwechsel wieder","Diese Einstellungen stammen aus der Spiegeldatei im Host-Verzeichnis (wird beim Instanzwechsel automatisch übernommen; die Hintergrundbilder selbst sind nicht gespiegelt und müssen neu hochgeladen werden)","Schnellthemenauswahl","Themes, Modus, Schriftgröße suchen…","Keine Treffer","bewegen","anwenden","schließen","Eingebaute Themes","Eigene Themes","Anzeige","Zhuoer Theme hat die Farben übernommen; du bist bei 「{theme}」. Wähle unten eine andere Karte, oder nutze 「{reset}」, um alles abzuschalten.","Verstanden","Warm","Kühl","Neutral","Einstellungs-Spiegel nicht synchronisiert: der Inhalt ist {n} KB groß und überschreitet das Limit von 512 KiB (meist ein zu großes globales Hintergrundbild). Lokal wirkt es, wandert aber nicht mit.","Einstellungs-Spiegel nicht synchronisiert: der Host-Endpunkt startet neu oder ist nicht erreichbar. Lokal wirkt es weiter, ein erneuter Versuch folgt.","GitHub ★","Nützlich? Ein Stern. Kaputt? Ein Issue.","Warteschlangen-Linie","Bei Warteschlange zeigen","Bei wartenden Nachrichten erscheint eine kurze atmende Linie im Eingabefeld; Queue leer = weg"];
const I18N_ES = ["Navegación rápida de la barra lateral derecha","Más pestañas","Ancla de navegación rápida","Este host no tiene servicio de barra lateral derecha","No se pudo abrir esa pestaña","Espacio de marca","La insignia deepseek HARNESS de la esquina superior izquierda; desactivado = la del host","Activar","Sustituirlo por tu propia imagen","Usando el logotipo integrado (elige una imagen para sustituirlo)","Imagen","Elegir imagen…","Cambiar imagen…","Vista previa de la imagen de marca actual","Quitar","Sin imagen = logotipo integrado; las subidas se reducen a 512 px de lado máximo","Sustituido. Si una actualización del host cambia la estructura de la insignia, vuelve silenciosamente a la original","Apariencia","{n} paletas","Los cambios se aplican al instante","Tema de color","Al elegir se aplica de inmediato; claro/oscuro decide cuál de las dos paletas se usa","Claro/oscuro","Modo de color","Claro","Oscuro","Seguir al sistema","Crear un tema personalizado (clonado del actual)","Nuevo tema","Editar colores","Duplicar","Exportar JSON","Eliminar","Importar JSON","Enlace de tema de Ztheme","Pega un enlace de tema de Ztheme","Importar","Importando…","Pega un enlace de tema compartido de Ztheme (solo temas publicados), p. ej.","Ejemplo: Pixel Hellfire","Tema de Ztheme «{label}» importado","No es un enlace de tema de Ztheme (se esperaba ztheme.com.cn/themes/xxx)","Tema no encontrado: el enlace es incorrecto o el tema aún no está publicado en la comunidad","Error al obtener: problema de red o el sitio no respondió; inténtalo más tarde","Se obtuvo el tema pero la conversión falló; exporta JSON en Ztheme y usa Importar JSON","Imagen de fondo","Una sola imagen para la columna principal y la barra lateral (la parte de la barra la marca «Transparencia de la barra lateral»); el compositor mantiene el color sólido del tema","Origen","Origen del fondo","Ninguno","Textura del tema","Imagen personalizada","Imagen","Elegir imagen…","Vista previa del fondo actual","Quitar","JPEG / PNG / WebP · hasta 8 MiB","Estilo","Estilo del fondo","Atenuado","A sangre","Visibilidad","a sangre = 70 % de opacidad","Visibilidad del fondo (100 % en el control equivale a 70 % de opacidad real)","Mostrar en","Página de sesión nueva","La imagen de fondo ha desaparecido: la imagen de este tema vive en el IndexedDB del navegador, así que no sobrevive a otro navegador, otro puerto ni a borrar los datos del sitio (las preferencias vuelven, la imagen no). Vuelve a elegir una imagen.","Entendido","En sesión","El fondo está desactivado; estos estilos se aplican cuando elijas un origen","Tema Zhuoer","Seguir al tema","{value} (actual)","Selector de color de {label}","Valor hexadecimal de {label}"," bajo","Restablecer {label} al valor del tema clonado","Restablecer al valor del tema clonado","Ya es el valor del tema clonado","Editor de tema personalizado","Editar colores","Cerrar el editor","Cerrar (los cambios sin guardar se confirman antes)","Nombre","Nombre del tema","Oscuro","Derivado del esquema claro (fondo/texto/borde invertidos; se mantienen el color de marca y los semánticos)","Editar","Esquema en edición","Claro","Anclajes de color","Los cambios se previsualizan en la interfaz real de la derecha; no se guarda nada hasta pulsar Guardar","Separación de capas","Multiplicador de separación entre las superficies y el fondo de página","Intensidad del velo","Multiplicador de intensidad del velo de los diálogos","Avanzado · token a token","Los 156 tokens que hay detrás de los anclajes; el texto por debajo de 3:1 se revierte solo","Mostrar todos los tokens","Contraer","Hay cambios sin guardar. ¿Descartarlos?","Cambios sin guardar","Seguir editando","Cancelar","Descartar cambios","Guardar","Error al generar","El modelo no devolvió un JSON de tema válido: prueba a reformularlo","No se han encontrado colores utilizables en esta imagen","Error al extraer los colores","No hay suficientes colores para asignar a los anclajes","Estilos predefinidos","{label} · radio {radius} · {body}","monoespaciada","IA y extracción de color","Primero se previsualiza; solo Aplicar toca el borrador","Generación con IA","Descripción del estilo","Describe el estilo, p. ej. terminal retro, fondo gris, primario amarillo, secundario azul, monoespaciada, esquinas rectas","Generando…","Generar","«{label}»"," ({n} claves desconocidas descartadas)","Aplicar al tema actual","Aplicar","Modificar","Aplicado a DSH","Aplicado · {n} anulaciones","Colores extraídos de la imagen de referencia","{s} revertidos por contraste","Vista previa","Editando","Cancelar","Aplicar estos","Nombre del tema","No se pudo aplicar","Se alcanzó el límite de temas personalizados ({n}); elimina uno primero","Textura: no activada · di «añade una textura» si la quieres","Textura no disponible: solo se aplicaron los colores","Colores: extraídos de la imagen","Colores: paleta del modelo","Usar paleta del modelo","Usar extraídos","Reemplazado por un tema más reciente","Descartar","Extraer colores de una imagen","Extrayendo…","Elegir imagen…","Limpiar","Imagen de fondo","Una imagen de ≤ 3 MiB, guardada en el IndexedDB local","Origen del fondo del tema","Seguir al global","Textura del tema","Mi foto","Sin fondo","Oscuro (principal)","Claro (opcional)","Si queda vacío se usa la imagen oscura, sin invertir automáticamente","Quitar","Vista previa del fondo del tema","Guardada en IndexedDB, ≤ 3 MiB por imagen","Tipo de material","Tipo de la imagen de fondo","Dibujo lineal","Foto","El dibujo lineal no lleva desenfoque en la barra lateral y solo deja los trazos más claros; la foto se muestra entera y se desenfoca","Visibilidad","Visibilidad del fondo del tema","Forma y tipografías","Solo afecta a este tema","Radio de las esquinas","Controles de otros plugins","Aplanar radios y bordes escritos a fuego en la interfaz de plugins","Solo afecta a los controles de plugins que traen su propio radio o borde (por ejemplo, los botones segmentados de la barra lateral). Se activa solo cuando el tema es recto","Tamaño del radio","Recto","Pequeño","Normal","Grande","Muy grande","Fuente del texto","Fuente del chat","Seguir a {theme}","Tipografía","Amplía el texto (interfaz y cuerpo del mensaje) sin tocar la geometría del diseño: el zoom geométrico estorba al arrastre de la barra lateral del host y está prohibido por la puerta de calidad","Tamaño del texto del mensaje","Tamaño del texto del mensaje","Área táctil","Iconos de paso","Colores semánticos","pensar = violeta / ejecutar = azul / leer = verde / escribir y preguntar = ámbar","Color de los títulos","Color de los títulos Markdown","Seguir al texto","Marca (suave)","Marca","Se deriva de los colores de marca y de texto del tema: sigue los cambios de tema y de acento","Interlineado","Interlineado del texto Markdown","Compacto","Estándar","Amplio","Solo el interlineado, independiente del espacio entre párrafos","Espacio entre párrafos","Espacio entre párrafos Markdown","Espaciado y relleno de párrafos, listas, citas y tablas","Ampliar a 44×44","Los botones de icono ganan un mínimo de 44 px para el tacto; el diseño se ensancha un poco","El contexto está cerca del límite","Estado en vivo","Respiración en ejecución","Pulso al ejecutar","La textura pulsa suavemente mientras el modelo ejecuta; desactivado = totalmente estática","Aviso de permiso","Borde de 1 px en el compositor","Solo lectura = verde, espacio de trabajo = sin borde, automático = ámbar, acceso total = rojo; solo el borde, sin fondo","Presión de contexto","Atenuar desde 70 %","Cerca del límite del contexto la textura se atenúa y aparece un punto rojo","Marca de proyecto","Mostrar junto al título","Muestra junto al título el nombre del espacio de trabajo (recortado) con un borde de color por proyecto; activado por defecto","Plan","Objetivo","Equipo","Plan / objetivo / equipo","Mostrar junto al título","Con modo plan, objetivo activo o equipo activado aparece una pequeña etiqueta junto al título","Texto ≈{px} px","El escalado del texto de la interfaz no ha tenido efecto: no se ha encontrado ninguna regla de font-size ampliable en las hojas de estilo del host (informa de esta línea)","Ancho de la conversación","Ancho de la conversación en píxeles","auto","Vacío = sigue el ancho adaptativo del host (se estrecha en ventanas pequeñas); 640–1600 escribe la preferencia de ancho del host, y el tirador edita el mismo valor. Solo cambia el ancho, nunca el diseño","Fuente","Usar la fuente del tema","Familia tipográfica de la interfaz","Leer fuentes del sistema","Leyendo…","{n} fuentes del sistema añadidas a la lista","No se pudieron leer las fuentes del sistema (bloqueado por el navegador o ventana no visible). Puedes escribirlas en Apariencia","Apariencia ya define una fuente de texto: {font}; esa manda","No se encontró {font}; se usará la fuente del tema","Fuente de la barra lateral","Familia de la barra lateral","Solo afecta a la barra izquierda; la fuente de texto de Apariencia sigue mandando","Vacío = seguir Apariencia y el tema. Usa el botón para leer las fuentes del sistema","Fuentes chinas","Otras fuentes del sistema","Seguir la fuente global","Pequeño","Normal","Grande","Muy grande","Enorme","Color de acento","Sustituye el color de marca del tema en botones y enlaces","Color","Acento {hex}","Color de acento personalizado","Restaurar el color del tema","Navegación rápida de la barra lateral derecha","Un grupo de iconos rápidos en el extremo derecho de la fila de pestañas de vista, bajo el título de la sesión; un clic abre la pestaña correspondiente de la barra lateral derecha sin expandirla antes","Mostrar","Modo de la navegación rápida","Tres fijados · se despliegan al pasar el cursor","Mostrar todo","Desactivada","Pulsa otra vez para confirmar","Restaurar los ajustes por defecto","Borra {n} tema(s) personalizado(s) y sus fondos (no se pueden recuperar), además de las personalizaciones de modo, tamaño de letra, color de acento y tipografía","Borra las personalizaciones de modo, tamaño de letra, color de acento y tipografía (ahora no hay temas personalizados)","Zhuoer · Cinabrio","Terracota","Luz Eterna","Tinta y Ceniza","Ámbar","Nudo Carmesí","Lámpara","South Beach","Luciérnagas","Rosa Ahumada","Marea de Primavera","Papel Viejo","Compilación {ver} · mantiene nuestra hoja de estilos al final para que gane a otros plugins · los ajustes viven en el localStorage local y se reflejan en el directorio del host","JSON del tema","Exportar el JSON del tema","Importar el JSON del tema","Cerrar","Selecciona todo y copia para compartir; contiene solo los anclajes de este tema (no los 224 tokens derivados). No se incluye la imagen de fondo personalizada","Pega un JSON exportado por otra persona; se añadirá a la lista de temas","Importar","No se ha podido analizar el JSON o no es válido (hace falta id/label/base y los colores --dsw-alias-* bajo dark/light)","El panel de temas ha fallado: {msg}","Reintentar","Recargar la página","Si sigue pasando, envía el mensaje anterior al autor","Personalizado {n}"," copia","Como máximo {n} temas personalizados; elimina uno antes de crear o importar otro","Tienes {n} temas personalizados por encima del límite de {max}; están en cola: {names}. Borra uno visible y la cola se rellena en orden.","Entendido","Cambiado a {label}","Pulsa otra vez para eliminar","Su fondo también se borrará y no se podrá recuperar","La imagen debe pesar menos de 3 MiB","La cuota del almacenamiento del navegador (IndexedDB) está llena y no cabe esta imagen; elige una más pequeña o borra primero algunos fondos antiguos.","El almacenamiento del navegador está lleno, así que este cambio no se guardó. Elimina algunos temas personalizados o fondos e inténtalo de nuevo.","Fondo","Texto","Borde","Color de marca principal","Color de marca secundario","Peligro","Advertencia","Éxito","Cristal","Neo-brutalismo","Suizo internacional","Editorial","Lujo minimalista","Orgánico","Morandi","Papel","Terminal futurista","Aurora","Terminal de desarrollo","Espacio profundo","Refinado de Markdown","Solo el aspecto: tamaño de títulos, bloque de código, tabla y cita","Tamaño de títulos","Tamaño de títulos Markdown","Según el tema","Compacto","Niveles marcados","Según el tema usa los tamaños del host; Niveles marcados separa más los títulos","Bloque de código","Estilo del bloque de código Markdown","Sin borde","Borde fino","Tarjeta","Tarjeta añade fondo y radio, y el bloque se despega del texto","Tabla","Estilo de tabla Markdown","Normal","Con bordes","Cebra","Con bordes añade bordes a las celdas; Zebra suma filas alternas y fondo de cabecera","Cita","Estilo de cita Markdown","Normal","Marcada","Marcada engrosa la línea izquierda y añade un fondo tenue","Elige un estilo para crear un tema personalizable que puedes seguir ajustando.","Colores personalizados","Ajusta un tema personalizado color a color; al guardar se escribe en este dispositivo.","Este es un tema integrado. Crea uno personalizado para ajustar sus anclajes de color.","Basado en {theme}","Preferencias globales","Estos ajustes se aplican a todos los temas.","Base y modo","Tema base","Tema base","Vista previa en vivo: los cambios de anclaje aparecen aquí primero; al guardar se escriben en este dispositivo.","Fondo y superficies","Texto","Bordes","Marca","Colores semánticos","Predeterminado {hex}","Deshacer","Restaurar valor base","Borrar los cambios de anclaje de este modo","Mostrar herramientas de IA e imagen","Ocultar herramientas de IA e imagen","a sangre = {p} % de opacidad (limitado por contraste)","fondo de la ventana","capa 1 (superficie más baja)","capa 2 (un nivel por encima)","capa 3 (otro nivel más)","capa 4 (la más alta)","fondo de superposición","fondo del esqueleto","fondo de la plataforma de módulos","fondo de tarjeta","mosaico en la tarjeta","tarjeta de ajustes","tarjeta de bienvenida","fondo del bloque de código","cabecera del bloque de código","fondo de código en línea","cabecera de grupo del menú","hover genérico","pulsado/seleccionado genérico","disparador del turno","disparador · hover","pista de desplazamiento (nivel 1)","pista de desplazamiento (nivel 2)","burbuja del usuario","campo de entrada principal","selector","franja de sugerencia","panel del menú","elemento lateral · activo","superficie del menú","botón elevado","botón flotante","flotante · hover","botón fantasma · activo","fantasma · hover activo","fantasma · borde activo","botón de barra de herramientas","barra de herramientas · hover","fondo de marcador Markdown","fondo de cita","fondo de etiqueta","fondo de tooltip","tarjeta al pasar","tarjeta · hover","vista previa de documento","selección múltiple","selección de documento","superficie de ilustración","respaldo de ilustración","fondo de ilustración","recuadro de ilustración","tarjeta secundaria de bienvenida","atajo en el tooltip","árbol JSON · fila hover","hover opaco (tapa)","segmento de código · activo","segmento de código · inactivo","desplazamiento · hover (1)","desplazamiento · hover (2)","control del interruptor","resaltado en la burbuja","pista de progreso de carga","zona principal de la guía","campo de inicio de sesión","vidrio esmerilado lateral","vidrio esmerilado · hover","vidrio esmerilado plegado","plegado · hover","tinte lateral suave","parte superior: inicio","superior: extremo transparente","parte inferior: inicio","inferior: extremo transparente","máscara de diálogo (1)","máscara de diálogo (2)","máscara de diálogo (3)","máscara del visor de fotos","máscara de arrastrar y soltar","hover de acento","hover de peligro","diff: línea añadida","diff: línea eliminada","diff de código: añadido","diff de código: eliminado","añadida · margen","eliminada · margen","añadida · marcador","eliminada · marcador","texto principal","texto secundario","texto terciario","leyenda","texto atenuado","texto principal atenuado","texto del botón invertido","tarjeta al pasar · texto principal","tarjeta al pasar · texto secundario","tarjeta al pasar · texto terciario","texto del aviso","icono del menú","texto brillante (en curso)","brillo de análisis","texto de vista previa","texto de análisis","texto principal azulado","serie herramientas del gráfico","serie mensajes del gráfico","texto en reposo","detalle de ilustración","clave del árbol JSON","puntuación del árbol JSON","icono de tipo JSON","borde nivel 1","borde nivel 2","borde nivel 3","borde nivel 4","borde de selección","borde invertido","invertido, más fuerte","borde de tarjeta de ajustes","borde de casilla de bienvenida","nivel 2 fino en oscuro","sombra de ilustración","color de marca","botón principal","botón principal · hover","botón de información","botón de información · hover","texto color de marca","marca invertida","botón principal atenuado","color de enlace","acción del aviso","serie sistema del gráfico","número del árbol JSON","palabra clave del árbol JSON","acento del elemento activo","alias de marca con sufijo duplicado (igual)","destello del borde derecho","color secundario (trayectoria)","acento de bienvenida","color de negocio","negocio terciario","color de peligro","texto de error","superficie de peligro","tarjeta al pasar: error","color de aviso","texto de aviso","aviso secundario","aviso terciario","color de éxito","éxito secundario","éxito terciario","color de hecho","tarjeta al pasar: hecho","cadena del árbol JSON","Transparencia de la barra lateral","Transparencia de la barra lateral","0% = barra sólida; la parte de la imagen que se ve en la barra = visibilidad × este control, 100% = lo máximo que permite la imagen bajo la barra (igual a la columna principal en tramas de línea); el límite se calcula con el brillo bajo la barra para que el texto siga legible; la imagen debe medir al menos 1,5× el ancho de la ventana, o al cubrirla se ampliará y se verá borrosa","Tema según la hora","Cambia por franja horaria: al activarlo se aplica la franja actual de inmediato y luego cambia en cada límite. En el límite, el tema de la franja sustituye al activo (tu elección manual se puede volver a seleccionar en la lista)","Activar","Rotar según la hora del día","Mañana (6–12)","Día (12–18)","Noche (18–6)","Modo solo color","Desactiva textura, cristal y marca y deja solo la paleta; úsalo para reducir al mínimo cuando algo se vea mal","Activar","Solo paleta","Modo solo color activo: estos ajustes están inactivos","Los ajustes de textura, cristal y marca vuelven en cuanto lo desactives","Exportar todo primero","Es una copia completa: todas las preferencias y temas personalizados (anclas y las imágenes de fondo). Al importar se restaura todo; el archivo puede ser grande.","Ahora: {theme} ({slot}) · próximo cambio a las {next}","Fijar en esta sesión (sin cambios automáticos hasta recargar)","Fijado hasta recargar la página; el cambio por franja se reanuda al recargar","Estos ajustes vienen de la copia espejo del host (se recogen automáticamente al cambiar de instancia; las imágenes de fondo no se reflejan, hay que volver a subirlas)","Selector rápido de temas","Buscar temas, modo, tamaño de texto…","Sin coincidencias","mover","aplicar","cerrar","Temas integrados","Temas personalizados","Visualización","Zhuoer Theme se ha hecho cargo de los colores; ahora está en 「{theme}」. Elige otra tarjeta abajo para cambiar, o usa 「{reset}」 para desactivarlo por completo.","Entendido","Cálido","Frío","Neutro","El espejo de preferencias no se sincronizó: el contenido ocupa {n} KB y supera el límite de 512 KiB (normalmente un fondo global demasiado grande). Funciona en este equipo pero no viajará con usted.","El espejo de preferencias no se sincronizó: el endpoint del host se está reiniciando o no está disponible. Funciona en local y se reintentará.","GitHub ★","¿Útil? Una estrella. ¿Roto? Abre un issue.","Línea de cola","Mostrar con cola","Con mensajes en cola aparece una línea corta que respira dentro del compositor; al vaciarse desaparece"];
const I18N_FR = ["Navigation rapide de la barre latérale droite","Autres onglets","Ancre de navigation rapide","Cet hôte n'a pas de service de barre latérale droite","Impossible d'ouvrir cet onglet","Emplacement de marque","Le badge deepseek HARNESS en haut à gauche ; désactivé = celui de l'hôte","Activer","Remplacer par votre propre image","Logo intégré utilisé (choisissez une image pour le remplacer)","Image","Choisir une image…","Changer l'image…","Aperçu de l'image de marque actuelle","Retirer","Pas d'image = logo intégré ; les envois sont réduits à 512 px de côté maximal","Remplacé. Si une mise à jour de l'hôte change la structure du badge, retour silencieux à l'original","Apparence","{n} palettes","Les changements s'appliquent immédiatement","Thème de couleurs","Le choix s'applique aussitôt ; clair/sombre décide laquelle des deux palettes est active","Clair/sombre","Mode de couleur","Clair","Sombre","Suivre le système","Créer un thème personnalisé (cloné depuis l'actuel)","Nouveau thème","Modifier les couleurs","Dupliquer","Exporter le JSON","Supprimer","Importer un JSON","Lien de thème Ztheme","Coller un lien de thème Ztheme","Importer","Importation…","Coller un lien de thème partagé Ztheme (thèmes publiés uniquement), p. ex.","Exemple : Pixel Hellfire","Thème Ztheme « {label} » importé","Ce n'est pas un lien de thème Ztheme (attendu ztheme.com.cn/themes/xxx)","Thème introuvable : lien incorrect ou thème pas encore publié dans la communauté","Échec de la récupération : problème réseau ou site sans réponse ; réessayez plus tard","Thème récupéré mais conversion échouée ; exportez le JSON dans Ztheme et utilisez Importer un JSON","Image de fond","Une seule image pour la colonne principale et la barre latérale (la part de la barre suit « Transparence de la barre latérale ») ; la zone de saisie garde la couleur pleine du thème","Source","Source du fond","Aucun","Texture du thème","Image personnalisée","Image","Choisir une image…","Aperçu du fond actuel","Retirer","JPEG / PNG / WebP · jusqu'à 8 MiB","Style","Style du fond","Estompé","Plein écran","Visibilité","plein écran = 70 % d'opacité","Visibilité du fond (100 % sur le curseur = 70 % d'opacité réelle)","Afficher dans","Page de nouvelle session","L'image de fond a disparu : l'image de ce thème vit dans l'IndexedDB du navigateur, elle ne survit donc ni à un autre navigateur, ni à un autre port, ni à l'effacement des données du site (les préférences reviennent, l'image non). Veuillez choisir une image à nouveau.","Compris","En session","Le fond est désactivé ; ces styles s'appliquent dès que vous choisissez une source","Thème Zhuoer","Suivre le thème","{value} (actuel)","Sélecteur de couleur pour {label}","Valeur hexadécimale de {label}"," faible","Réinitialiser {label} à la valeur du thème cloné","Réinitialiser à la valeur du thème cloné","Déjà la valeur du thème cloné","Éditeur de thème personnalisé","Modifier les couleurs","Fermer l'éditeur","Fermer (les modifications non enregistrées sont confirmées d'abord)","Nom","Nom du thème","Sombre","Dérivé du schéma clair (fond/texte/bordure inversés ; la couleur de marque et les couleurs sémantiques sont conservées)","Modifier","Schéma en cours de modification","Clair","Ancres de couleur","Les modifications s'aperçoivent sur l'interface réelle à droite ; rien n'est enregistré avant « Enregistrer »","Séparation des surfaces","Multiplicateur d'écart entre les surfaces et le fond de page","Intensité du voile","Multiplicateur d'intensité du voile des boîtes de dialogue","Avancé · jeton par jeton","Les 156 jetons derrière les ancres ; le texte sous 3:1 revient automatiquement à sa valeur","Afficher tous les jetons","Replier","Modifications non enregistrées — les abandonner ?","Modifications non enregistrées","Continuer à modifier","Annuler","Abandonner les modifications","Enregistrer","Échec de la génération","Le modèle n'a pas renvoyé de JSON de thème exploitable — reformulez la demande","Aucune couleur exploitable n'a été trouvée dans cette image","Échec de l'extraction des couleurs","Pas assez de couleurs pour attribuer les ancres","Préréglages de style","{label} · rayon {radius} · {body}","à chasse fixe","IA et prélèvement de couleurs","Résultat prévisualisé d'abord ; seul « Appliquer » touche au brouillon","Génération par IA","Description du style","Décrivez le style, p. ex. terminal rétro, fond gris, primaire jaune, secondaire bleu, à chasse fixe, angles droits","Génération…","Générer","« {label} »"," ({n} clés inconnues ignorées)","Appliquer au thème actuel","Appliquer","Modifier","Appliqué à DSH","Appliqué · {n} surcharges","Couleurs prélevées sur l'image de référence","{s} restaurés pour le contraste","Aperçu","Modification","Annuler","Appliquer ceux-ci","Nom du thème","Échec de l'application","Limite de thèmes personnalisés atteinte ({n}) ; supprimez-en un d'abord","Texture : désactivée · dites « ajoute une texture » si vous en voulez une","Texture indisponible — seules les couleurs ont été appliquées","Couleurs : prélevées sur l'image","Couleurs : palette du modèle","Utiliser la palette du modèle","Utiliser les prélevées","Remplacé par un thème plus récent","Abandonner","Prélever les couleurs d'une image","Extraction…","Choisir une image…","Effacer","Image de fond","Une image ≤ 3 MiB, stockée dans l'IndexedDB local","Source du fond du thème","Suivre le global","Texture du thème","Ma photo","Pas de fond","Sombre (principale)","Clair (facultatif)","Laisser vide réutilise l’image sombre, sans inversion automatique","Retirer","Aperçu du fond du thème","Stockée dans l'IndexedDB, ≤ 3 MiB par image","Type de matériau","Type de l'image de fond","Dessin au trait","Photo","Le dessin au trait n'applique pas de flou à la barre latérale et ne garde que les traits plus clairs ; la photo s'affiche en entier avec le flou","Visibilité","Visibilité du fond du thème","Formes et polices","N'affecte que ce thème","Rayon des coins","Contrôles des autres plugins","Aplatir les rayons et bordures codés en dur dans l'interface des plugins","N'affecte que les contrôles de plugins qui apportent leur propre rayon ou bordure (par ex. les boutons segmentés de la barre latérale). S'active automatiquement quand le thème est carré","Taille du rayon","Carré","Petit","Normal","Grand","Très grand","Police du texte","Police de la discussion","Suivre {theme}","Typographie","Agrandit le texte (interface et corps des messages) sans toucher à la géométrie de la mise en page : le zoom géométrique gêne le glissement de la barre latérale de l'hôte et est interdit par la porte de qualité","Taille du texte des messages","Taille du texte des messages","Zone tactile","Icônes d'étape","Couleurs sémantiques","réfléchir = violet / exécuter = bleu / lire = vert / écrire et demander = ambre","Couleur des titres","Couleur des titres Markdown","Suivre le texte","Marque (douce)","Marque","Dérivée des couleurs de marque et de texte du thème — suit les changements de thème et d'accent","Interligne","Interligne du texte Markdown","Compact","Standard","Aéré","Seul l'interligne, indépendant de l'espacement des paragraphes","Espacement des paragraphes","Espacement des paragraphes Markdown","Espacements et marges internes des paragraphes, listes, citations et tableaux","Agrandir à 44×44","Les boutons d'icône gagnent un minimum de 44 px pour le tactile ; la mise en page s'élargit un peu","Le contexte approche de sa limite","État en direct","Respiration en cours","Pulsation pendant l’exécution","La texture pulse doucement pendant l’exécution ; désactivé = totalement statique","Indice de permission","Bordure de 1 px du compositeur","Lecture seule = vert, espace de travail = pas de bordure, auto = ambre, accès total = rouge ; bordure seule, sans fond","Pression du contexte","Assombrir dès 70 %","Près de la limite du contexte, la texture s’assombrit et un point rouge apparaît","Badge de projet","Afficher près du titre","Affiche près du titre le nom de l’espace de travail (tronqué) avec une bordure colorée par projet ; activé par défaut","Plan","Objectif","Équipe","Plan / objectif / équipe","Afficher près du titre","En mode plan, avec un objectif actif ou une équipe activée, une petite étiquette apparaît près du titre","Texte ≈ {px} px","La mise à l'échelle du texte de l'interface n'a pas pris effet : aucune règle de font-size agrandissable n'a été trouvée dans les feuilles de style de l'hôte (merci de signaler cette ligne)","Largeur de la discussion","Largeur de la discussion en pixels","auto","Vide = suivre la largeur adaptative de l’hôte (rétrécit sur les petites fenêtres) ; 640–1600 écrit la préférence de largeur de l’hôte, et la poignée de glissement modifie la même valeur. Seule la largeur change, jamais la mise en page","Police","Utiliser la police du thème","Famille de police de l'interface","Lire les polices système","Lecture…","{n} polices système ajoutées à la liste","Impossible de lire les polices système (bloqué par le navigateur ou fenêtre non visible). Vous pouvez la saisir dans Apparence","Apparence définit déjà une police de texte : {font} — c est elle qui s applique","{font} est introuvable ici ; retour à la police du thème","Police de la barre latérale","Famille de la barre latérale","S applique uniquement à la barre de gauche ; la police de texte d Apparence reste prioritaire","Vide = suivre Apparence et le thème. Utilisez le bouton pour lire les polices système","Polices chinoises","Autres polices système","Suivre la police globale","Petit","Normal","Grand","Très grand","Énorme","Couleur d'accent","Remplace la couleur de marque du thème sur les boutons et les liens","Couleur","Accent {hex}","Couleur d'accent personnalisée","Rétablir la couleur du thème","Navigation rapide de la barre latérale droite","Un groupe d'icônes rapides tout à droite de la rangée d'onglets de vue, sous le titre de la session ; un clic ouvre directement l'onglet correspondant dans la barre latérale droite, sans l'ouvrir d'abord","Afficher","Mode d'affichage de la navigation rapide","Trois épinglés · se déploient au survol","Tout afficher","Désactivée","Cliquez encore pour confirmer","Rétablir les réglages par défaut","Efface {n} thème(s) personnalisé(s) et leur(s) fond(s) (irrécupérables), ainsi que les personnalisations de mode, taille de texte, couleur d'accent et police","Efface les personnalisations de mode, taille de texte, couleur d'accent et police (aucun thème personnalisé actuellement)","Zhuoer · Vermillon","Terre cuite","Veilleuse","Encre & Cendre","Ambre","Nœud de Carmin","Lampe","South Beach","Lucioles","Rose Fumée","Marée de Printemps","Vieux Papier","Compilation {ver} · garde notre feuille de styles en dernier pour qu'elle l'emporte sur les autres plugins · les réglages restent dans le localStorage local et sont copiés dans le dossier de l'hôte","JSON du thème","Exporter le JSON du thème","Importer le JSON du thème","Fermer","Tout sélectionner et copier pour partager ; ne contient que les ancres de ce thème (pas les 224 jetons dérivés). L'image de fond personnalisée n'est pas incluse","Collez un JSON exporté par quelqu'un d'autre ; il sera ajouté à la liste des thèmes","Importer","JSON illisible ou invalide (il faut id/label/base plus les couleurs --dsw-alias-* sous dark/light)","Le panneau de thèmes a planté : {msg}","Réessayer","Recharger la page","Si cela persiste, envoyez le message ci-dessus à l'auteur","Personnalisé {n}"," copie","Au plus {n} thèmes personnalisés ; supprimez-en un avant d'en créer ou d'en importer un autre","Vous avez {n} thèmes personnalisés au-delà de la limite de {max} ; ils sont en file d'attente : {names}. Supprimez-en un visible et la file se complète dans l'ordre.","Compris","Basculé vers {label}","Cliquez encore pour supprimer","Son fond sera supprimé lui aussi, sans possibilité de le récupérer","L'image doit peser moins de 3 MiB","Le quota de stockage du navigateur (IndexedDB) est plein et ne peut pas contenir cette image ; choisissez-en une plus petite ou supprimez d'abord d'anciens fonds.","Le stockage du navigateur est plein ; cette modification n'a pas été enregistrée. Supprimez des thèmes personnalisés ou des fonds, puis réessayez.","Fond","Texte","Bordure","Couleur de marque principale","Couleur de marque secondaire","Danger","Avertissement","Succès","Vitrail","Néo-brutalisme","Suisse international","Éditorial","Luxe minimal","Organique","Morandi","Papier","Terminal cyber","Aurore","Terminal développeur","Espace profond","Finitions Markdown","L'apparence seule : taille des titres, bloc de code, tableau, citation","Taille des titres","Taille des titres Markdown","Selon le thème","Compact","Niveaux nets","Selon le thème utilise les tailles du host ; Niveaux nets espace davantage les titres","Bloc de code","Style du bloc de code Markdown","Sans bordure","Bordure fine","Carte","Carte ajoute un fond et des angles arrondis : le bloc se détache du texte","Tableau","Style de tableau Markdown","Normal","Bordé","Zébré","Bordé ajoute des bordures aux cellules ; Zébré ajoute des lignes alternées et un en-tête","Citation","Style de citation Markdown","Normal","Marquée","Marquée épaissit le trait de gauche et ajoute un fond teinté","Choisissez un style pour créer un thème personnalisable que vous pourrez ajuster.","Couleurs personnalisées","Ajustez un thème personnalisé couleur par couleur ; l'enregistrement l'écrit sur cet appareil.","Ceci est un thème intégré. Créez-en un personnalisé pour ajuster ses ancres de couleur.","D'après {theme}","Préférences globales","Ces réglages s'appliquent à tous les thèmes.","Base et mode","Thème de base","Thème de base","Aperçu en direct : les changements d'ancres apparaissent ici d'abord ; l'enregistrement les écrit sur cet appareil.","Fond et surfaces","Texte","Bordures","Marque","Couleurs sémantiques","Par défaut {hex}","Défaire","Rétablir la base","Effacer les ancres modifiées dans ce mode","Afficher les outils IA et image","Masquer les outils IA et image","plein écran = {p} % d'opacité (limité pour le contraste)","fond de la fenêtre","couche 1 (surface la plus basse)","couche 2 (un cran au-dessus)","couche 3 (encore un cran)","couche 4 (la plus haute)","fond de superposition","fond du squelette","fond de la plateforme de modules","fond de carte","tuile dans la carte","carte des réglages","carte d'accueil","fond du bloc de code","bandeau du bloc de code","fond du code en ligne","en-tête de groupe de menu","survol générique","appui/sélection générique","déclencheur du tour","déclencheur · survol","piste de défilement (niveau 1)","piste de défilement (niveau 2)","bulle utilisateur","champ de saisie principal","sélecteur","bandeau d'astuce","panneau de menu","élément de barre latérale · actif","surface du menu","bouton surélevé","bouton flottant","flottant · survol","bouton fantôme · actif","fantôme · survol actif","fantôme · bordure active","bouton de barre d'outils","barre d'outils · survol","fond de substitution Markdown","fond de citation","fond d'étiquette","fond d'infobulle","carte au survol","carte · survol","aperçu de document","sélection multiple","sélection de document","surface d'illustration","support d'illustration","arrière-plan d'illustration","encart d'illustration","carte secondaire d'accueil","raccourci dans l'infobulle","arbre JSON · ligne survolée","survol opaque (masque)","segment de code · actif","segment de code · inactif","défilement · survol (1)","défilement · survol (2)","curseur d'interrupteur","surlignage dans la bulle","piste de progression d'envoi","zone principale du guide","champ de connexion","verre dépoli latéral","verre dépoli · survol","verre dépoli replié","replié · survol","teinte latérale légère","haut de la barre : début","haut : extrémité transparente","bas de la barre : début","bas : extrémité transparente","masque de boîte de dialogue (1)","masque de boîte de dialogue (2)","masque de boîte de dialogue (3)","masque de la visionneuse","masque du glisser-déposer","survol accent","survol danger","diff : ligne ajoutée","diff : ligne supprimée","diff de code : ajouté","diff de code : supprimé","ajoutée · marge","supprimée · marge","ajoutée · marqueur","supprimée · marqueur","texte principal","texte secondaire","texte tertiaire","légende","texte atténué","texte principal atténué","texte du bouton inversé","carte au survol · texte principal","carte au survol · texte secondaire","carte au survol · texte tertiaire","texte du message éphémère","icône du menu","texte scintillant (en cours)","scintillement d'analyse","texte d'aperçu","texte d'analyse","texte principal bleuté","série outils du graphique","série messages du graphique","texte au repos","détail d'illustration","clé de l'arbre JSON","ponctuation de l'arbre JSON","icône de type JSON","bordure niveau 1","bordure niveau 2","bordure niveau 3","bordure niveau 4","bordure de sélection","bordure inversée","inversée, plus forte","bordure de carte de réglages","bordure de case d'accueil","niveau 2, fin en sombre","ombre d'illustration","couleur de marque","bouton principal","bouton principal · survol","bouton d'information","bouton d'information · survol","texte couleur de marque","marque inversée","bouton principal atténué","couleur de lien","action du message éphémère","série système du graphique","nombre de l'arbre JSON","mot-clé de l'arbre JSON","accent de l'élément actif","alias de marque à suffixe doublé (idem)","flash du bord droit","couleur secondaire (trajectoire)","accent d'accueil","couleur métier","métier tertiaire","couleur de danger","texte d'erreur","surface danger teintée","carte au survol : erreur","couleur d'avertissement","texte d'avertissement","avertissement secondaire","avertissement tertiaire","couleur de succès","succès secondaire","succès tertiaire","couleur terminée","carte au survol : terminé","chaîne de l'arbre JSON","Transparence de la barre latérale","Transparence de la barre latérale","0 % = barre opaque ; la part de l’image visible dans la barre = visibilité × ce curseur, 100 % = le maximum que l’image autorise sous la barre (égal à la colonne principale pour les trames de lignes) ; la limite est calculée d’après la luminosité sous la barre pour garder le texte lisible ; l’image doit faire au moins 1,5× la largeur de la fenêtre, sinon elle sera agrandie et floue","Thème selon l'heure","Change selon la tranche horaire : à l'activation, la tranche actuelle s'applique immédiatement, puis le changement a lieu à chaque limite. À la limite, le thème de la tranche remplace celui en cours (votre choix manuel reste sélectionnable dans la liste)","Activer","Rotation selon l'heure","Matin (6–12)","Jour (12–18)","Soir (18–6)","Mode couleur seule","Désactive texture, verre et marque pour ne garder que la palette ; à utiliser pour revenir au minimum quand quelque chose semble anormal","Activer","Palette seule","Mode couleur seule actif : ces réglages sont inactifs","Les réglages de texture, verre et marque reviennent dès que vous désactivez","Tout exporter d'abord","C'est une sauvegarde complète : toutes les préférences et thèmes personnalisés (ancres et les images de fond). L'import restaure tout ; le fichier peut être volumineux.","Actuel : {theme} ({slot}) · prochain changement à {next}","Épingler pour cette session (plus de changement automatique avant rechargement)","Épinglé jusqu'au rechargement de la page ; le changement par tranche reprend ensuite","Ces réglages proviennent du miroir côté hôte (repris automatiquement lors d'un changement d'instance ; les images de fond ne sont pas copiées, il faut les renvoyer)","Sélecteur de thème rapide","Rechercher thèmes, mode, taille du texte…","Aucune correspondance","déplacer","appliquer","fermer","Thèmes intégrés","Thèmes personnalisés","Affichage","Zhuoer Theme a pris en charge les couleurs ; vous êtes sur 「{theme}」. Choisissez une autre carte ci-dessous pour changer, ou utilisez 「{reset}」 pour tout désactiver.","C'est compris","Chaud","Froid","Neutre","Miroir des préférences non synchronisé : le contenu fait {n} Ko, au-delà de la limite de 512 Kio (souvent un fond global trop lourd). Il fonctionne sur cette machine mais ne vous suivra pas ailleurs.","Miroir des préférences non synchronisé : le point de terminaison de l'hôte redémarre ou est indisponible. Il fonctionne en local et réessaiera.","GitHub ★","Utile ? Une étoile. Cassé ? Ouvrez une issue.","Ligne de file","Afficher quand en file","Avec des messages en file, une courte ligne respirante apparaît dans le compositeur ; file vide = disparaît"];
const I18N_JA = ["右サイドバーのクイックナビ","その他のタブ","クイックナビのアンカー","このホストには右サイドバー機能がありません","そのタブを開けませんでした","ブランド枠","左上の deepseek HARNESS バッジ。オフならホスト既定の表示","有効にする","任意の画像に差し替えます","内蔵ロゴを使用中（画像を選ぶと差し替わります）","画像","画像を選ぶ…","画像を変更…","現在のブランド画像","削除","画像なし＝内蔵ロゴ。アップロードは最長辺 512px に縮小されます","差し替え済み。ホストの更新でバッジ構造が変わると自動的に元の表示に戻ります","外観","{n} 套配色","変更は即座に適用","配色をテーマ","選ぶと即座に適用。ライト／ダークで 2 組のうちどちらを使うかが決まります","明暗","配色モード","ライト","ダーク","システムに合わせる","カスタムテーマを作成（現在のテーマから複製）","新しいテーマ","配色を編集","複製","JSON を書き出す","削除","JSON を読み込む","Ztheme テーマリンク","Ztheme テーマリンクを貼り付け","読み込む","読み込み中…","Ztheme のテーマ共有リンクを貼り付け（公開テーマのみ）。例：","例：焰芯像素","Ztheme テーマ「{label}」を読み込みました","Ztheme のテーマリンクではありません（ztheme.com.cn/themes/xxx の形式）","テーマが見つかりません：リンクが誤りか、テーマがまだコミュニティに公開されていません","取得に失敗：ネットワークまたはサイトが応答していません。後でもう一度お試しください","テーマは取得したが変換に失敗。Ztheme で JSON を書き出して「JSON を読み込む」をご利用ください","背景画像","メイン列とサイドバーで同じ背景画像を共有します（サイドバーの透け具合は「サイドバーの透明度」で決まります）。入力欄はテーマの単色のままです","ソース","背景のソース","なし","テーマのテクスチャ","カスタム画像","画像","画像を選ぶ…","現在の背景","削除","JPEG / PNG / WebP · 最大 8 MiB","スタイル","背景のスタイル","フェード","全画面","濃度","全画面＝不透明度 70%","背景の濃度（スライダー 100%＝実際の不透明度 70%）","表示場所","新しいセッション画面","背景画像が消えました：このテーマの画像はブラウザの IndexedDB に保存されているため、別のブラウザ・別のポート・サイトデータの削除では残りません（設定は復元されますが、画像は復元されません）。もう一度画像を選んでください。","了解","セッション中","背景はオフ。ソースを選ぶとこれらの設定が使われます","Zhuoer テーマ","テーマに合わせる","{value}（現在）","{label} カラーピッカー","{label} の 16 進値","低い","{label} を複製元の値に戻す","複製元の値に戻す","すでに複製元の値です","カスタムテーマエディター","配色を編集","エディターを閉じる","閉じる（未保存の変更は確認されます）","名前","テーマ名","ダーク","ライトから逆算（背景・文字・枠は反転、ブランドと意味色は維持）","編集","編集するモード","ライト","アンカー色","変更は右側の実画面でプレビュー。保存するまで反映されません","面の分離","各面と背景の距離の倍率","マスクの濃さ","ダイアログのマスクの濃さの倍率","詳細 · token 単位","アンカー背後の 156 token。文字が 3:1 を下回ると自動で元に戻ります","すべての token を表示","閉じる","未保存の変更があります。破棄しますか？","未保存の変更","編集を続ける","キャンセル","変更を破棄","保存","生成に失敗しました","モデルが解析可能なテーマ JSON を返しませんでした。表現を変えてお試しください","この画像から使える色が見つかりません","色の抽出に失敗しました","アンカーに割り当てる十分な色がありません","スタイルプリセット","{label} · 角丸 {radius} · {body}","等幅","AI と色の抽出","まずプレビュー。適用は下書きにのみ反映されます","AI 生成","スタイルの説明","スタイルを説明してください（例：レトロ端末、灰色の背景、黄色の主色、青い副色、等幅フォント、角のない角）","生成中…","生成","「{label}」","（不明のキー {n} 件を破棄）","現在のテーマに適用","適用","変更","DSH に適用しました","適用済み · {n} 件の上書き","参考画像から色を取得しました","コントラストのため {s} 件を元に戻しました","プレビュー","編集中","キャンセル","これを適用","テーマ名","適用に失敗しました","カスタムテーマの上限（{n}）に達しました。先に 1 つ削除してください","テクスチャ：未使用 · 必要なら「テクスチャを追加」と伝えてください","テクスチャを取得できず、配色のみ適用しました","配色：画像から取得","配色：モデル","モデル配色を使う","取得色を使う","新しいテーマに置き換えられました","破棄","画像から色を抽出","抽出中…","画像を選ぶ…","クリア","背景画像","1 枚 3 MiB 以下。本地の IndexedDB に保存されます","テーマの背景ソース","全体設定に従う","テーマのテクスチャ","自分の写真","背景なし","ダーク（メイン）","ライト（任意）","空欄ならダーク側の画像を使用（自動反転はしません）","削除","テーマの背景プレビュー","IndexedDB に保存。1 枚あたり 3 MiB 以下","素材タイプ","背景画像の種類","線画","写真","線画はサイドバーのぼかしを付けず、背景より明るい線だけを残します。写真は全体を表示してぼかします","濃度","テーマの背景の濃度","形状とフォント","このテーマにだけ反映されます","角丸","他プラグインの制御","プラグイン UI のハードコードされた角丸と枠を平たくする","角丸や枠を自前で持つプラグインの制御にだけ影響します（例：サイドバーのセグメントボタン）。テーマ自体が直角のときは自動的に有効になります","角丸の大きさ","直角","小","標準","大","特大","本文フォント","チャットフォント","{theme} に合わせる","タイポグラフィ","レイアウト寸法を変えずに文字（UI と本文）を拡大します。幾何学的ズームはホストのサイドバードラッグと衝突するため門禁で禁止しています","メッセージ文字サイズ","メッセージ文字サイズ","クリック領域","ステップアイコン","意味の色を使う","思考=紫 / 実行=青 / 閲覧=緑 / 変更と質問=琥珀","見出しの色","Markdown の見出し色","本文に合わせる","ブランド（淡）","ブランド","テーマのブランド色と本文色から導出。テーマやアクセント色の変更に追従します","行間","Markdown 本文の行間","コンパクト","標準","ゆったり","行間だけ。段落の間隔とは独立です","段落の間隔","Markdown の段落間隔","段落・リスト・引用・表の余白と内側の余白","44×44 に拡大","アイコンボタンの最小サイズを 44px に。レイアウトはわずかに広がります","コンテキストが上限に近づいています","実行中の状態","実行中の呼吸","実行中は脈動","モデル実行中だけ背景がゆっくり明滅します。オフで完全に静止","権限の表示","入力欄の 1px 枠","閲覧のみ=緑、ワークスペース内=枠なし、自動=琥珀、全権限=赤。枠のみで背景は変えません","コンテキスト負荷","70% から暗く","コンテキストが上限に近づくと背景が暗くなり、赤い点が出ます","プロジェクト印","タイトル横に表示","セッションタイトルの横にワークスペース名（長い場合は省略）とプロジェクトごとの色枠を表示します（既定でオン）","計画","目標","チーム","計画 / 目標 / チーム","タイトル横に表示","計画モード・目標あり・チーム有効のとき、タイトル横に小さなラベルが出ます","本文 ≈{px}px","UI の文字拡大が効いていません：ホストのスタイルシートに拡大可能な font-size ルールが見つかりません（この行を報告してください）","本文の幅","本文の幅（ピクセル）","自動","空欄＝ホスト自身の自動幅に従います（狭い画面では自動的に縮みます）。640〜1600 を入力するとホストの幅設定に書き込み、ドラッグハンドルも同じ値を編集します。幅だけを変え、レイアウトは変えません","フォント","テーマのフォントを使う","UI フォント","システムフォントを読み取る","読み取り中…","{n} 個のシステムフォントを一覧に追加しました","システムフォントを読み取れませんでした（ブラウザの制限、またはウィンドウが前面にない）。外観設定で直接入力できます","外観設定の本文フォント（{font}）が優先されます","{font} が見つかりません。テーマのフォントにフォールバックします","サイドバーのフォント","サイドバーのフォントファミリー","左サイドバーだけに適用。外観設定の本文フォントがある場合はそちらが優先","空欄 = 外観設定とテーマに従う。システムフォントは右のボタンで読み取り","中国語フォント","その他のシステムフォント","全体のフォントに従う","小","標準","大","特大","特大","アクセントカラー","ボタンとリンクのテーマブランド色を置き換えます","色","アクセント {hex}","任意のアクセント色","テーマの色に戻す","右サイドバーのクイックナビ","セッションタイトルの下にあるビュータブ行の右端にあるクイックアイコン群。クリックすると右サイドバーを開かずに該当タブへ直接移動します","表示","クイックナビの表示モード","3 つ固定 · ホバーで展開","すべて表示","オフ","もう一度クリックで確定","既定の設定に戻す","自定义テーマ {n} 件とその背景（復元不可）、およびモード・文字サイズ・アクセントカラー・フォントの設定をすべて消去します","モード・文字サイズ・アクセントカラー・フォントの設定を消去します（現在のところカスタムテーマはありません）","朱砂","テラコッタ","常夜灯","墨白","琥珀","緋結び","灯下","サウスビーチ","蛍火","煙薔薇","潮騒","古い便箋","ビルド {ver} · スタイルシートを最後に適用して他プラグインより優先 · 設定はローカルの localStorage に保存され、ホストディレクトリにも複製されます","テーマ JSON","テーマ JSON を書き出す","テーマ JSON を読み込む","閉じる","全選択してコピーして共有できます。含まれるのはこのテーマのアンカーだけで、派生した 224 token は含みません。カスタム背景画像も含まれません","他の人が書き出した JSON を貼り付けると、テーマの一覧に追加されます","読み込む","JSON を解析できないか不正です（id／label／base と dark／light 配下の --dsw-alias-* の色が必要）","テーマパネルがクラッシュしました：{msg}","再試行","ページを再読み込み","続く場合は上のメッセージを作者に送ってください","カスタム {n}","コピー","カスタムテーマは最大 {n} 件です。作成・読み込みの前に 1 件削除してください","上限 {max} を超えるカスタムテーマが {n} 件あり、順番待ちです：{names}。表示中のものを 1 つ削除すると、待ち行列から順に繰り上がります。","了解","{label} に切り替えました","もう一度クリックで削除","背景も一緒に削除され、元に戻せません","画像は 3 MiB 未満にしてください","ブラウザの保存容量（IndexedDB）が足りず、この画像を保存できません。より小さい画像を選ぶか、古い背景を先に削除してください。","ブラウザの保存容量がいっぱいのため、この変更は保存されませんでした。カスタムテーマや背景をいくつか削除してから、もう一度お試しください。","背景","文字","枠","ブランド主色","ブランド副色","危険","警告","成功","ガラスモーフィズム","ネオブルータリズム","スイスインターナショナル","エディトリアル","ラグジュアリーミニマル","オーガニック","モランディ","ペーパー","サイバーターミナル","オーロラ","開発者ターミナル","ディープスペース","Markdown の微調整","見た目だけ：見出しサイズ、コードブロック、表、引用","見出しサイズ","Markdown の見出しサイズ","テーマに合わせる","コンパクト","段階を明確化","テーマに合わせる＝ホストの見出しサイズを使う／段階を明確化＝見出し間の差を広く","コードブロック","Markdown のコードブロックスタイル","枠なし","細い枠","カード","カードは背景と角丸を足し、本文から浮かせる","表","Markdown の表スタイル","標準","罫線","斑馬","罫線＝セルに境界線／斑馬はさらに交互の背景とヘッダ背景","引用","Markdown の引用スタイル","標準","強調","強調は左罫を太くし淡い背景を足す","スタイルを選ぶと、あとから微調整できるカスタムテーマが新規作成されます。","カスタム配色","カスタムテーマを色ごとに微調整します。保存するとこの端末に書き込まれます。","現在は組み込みテーマです。新規作成するとアンカー色を個別に調整できます。","{theme} をベースに","全体の設定","これらの設定はすべてのテーマに適用されます。","ベースと表示モード","ベーステーマ","ベーステーマ","リアルタイムプレビュー。アンカーの変更はまずここに反映され、保存すると端末に書き込まれます。","背景と表面","文字","境界線","ブランド","セマンティックカラー","既定 {hex}","元に戻す","ベース値に戻す","この表示モードのアンカー上書きを消去","AI と画像ツールを開く","AI と画像ツールを閉じる","全画面＝不透明度 {p}%（コントラストのため制限）","ウィンドウ全体の下地","第1層の背景（最下層の面）","第2層の背景（入力欄など一段上）","第3層の背景（さらに一段上）","第4層の背景（最上層）","オーバーレイの背景（内容の上に重なる面）","スケルトン表示の背景","モジュール基盤ブロックの背景","カードの背景","カード内タイルの背景","設定ページのカード背景","オンボーディングのカード背景","コードブロックの背景","コードブロック上部バーの背景","インラインコードの背景","メニューのグループ見出し背景","汎用ホバー背景","汎用の押下・選択背景","「今回の操作」トリガー背景","トリガー・ホバー","スクロールバーの溝（第1段）","スクロールバーの溝（第2段）","ユーザー吹き出しの背景","メイン入力欄の背景","セレクターの背景","ヒントバーの背景","メニューパネルの背景","サイドバー項目・選択中","メニュー浮層の表面","浮き上がったボタンの背景","フローティングボタンの背景","フローティングボタン・ホバー","ゴーストボタン・アクティブ","ゴーストボタン・アクティブのホバー","ゴーストボタン・アクティブの枠線","ツールバーボタンの背景","ツールバーボタン・ホバー","Markdown プレースホルダの背景","引用ブロックの背景","タグブロックの背景","ツールチップの背景","ホバーカードの背景","カード・ホバー","ドキュメントプレビューの背景","複数選択の背景","ドキュメント選択のハイライト","イラストの主要面","イラストの下地","イラストの背景","イラストの内側ブロック","オンボーディング副次カード","ツールチップ内ショートカットの背景","JSON ツリー・ホバー行","不透明ホバー背景（下を隠す）","コード区分・選択中","コード区分・未選択","スクロールバー・ホバー（第1段）","スクロールバー・ホバー（第2段）","スイッチのつまみ","吹き出し内のハイライト","アップロード進捗トラック","ガイドのメインビジュアル","ログイン入力欄","サイドバーすりガラス","サイドバーすりガラス・ホバー","折りたたみ時すりガラス","折りたたみ時・ホバー","サイドバーの薄い色付け","サイドバー上部フェード開始","サイドバー上部フェードの透明端","サイドバー下部フェード開始","サイドバー下部フェードの透明端","モーダルのマスク（第1段）","モーダルのマスク（第2段）","モーダルのマスク（第3段）","写真表示モードのマスク","ドラッグ＆ドロップのマスク","アクセント色のホバー背景","危険色のホバー背景","diff 追加行の背景","diff 削除行の背景","コード diff・追加","コード diff・削除","追加行・行番号側","削除行・行番号側","追加行・マーカー","削除行・マーカー","本文の主要テキスト色","副次テキスト（説明・ラベル）","三次テキスト（最も弱い補足）","キャプション・小さな注記","淡いテキスト（無効時の暗い段）","主要テキストの淡色版（無効時）","反転ボタンの文字色","ホバーカード・主要テキスト","ホバーカード・副次テキスト","ホバーカード・三次テキスト","トースト（一時通知）のテキスト","メニューのアイコン色","「深度求索中」などの流れるテキスト","深掘り状態の流れるテキスト","ドキュメントプレビューのテキスト","深掘り状態のテキスト","青みがかった主要テキスト（情報状態）","グラフの「ツール呼び出し」系列","グラフの「メッセージ」系列","待機・静止状態のテキスト","イラストの細部線","JSON ツリーのキー名","JSON ツリーの記号（コロン・括弧）","JSON ツリーの型アイコン","第1段の枠線（最頻・最も淡い）","第2段の枠線（やや強く、区切り用）","第3段の枠線（輪郭が明瞭）","第4段の枠線（最強・強い強調）","選択中の枠線","反転枠線（濃色地に明るい線）","反転枠線・一段強く","設定カードの枠線","オンボーディングのチェック枠線","ダークモードの細い第2段枠線","イラストの影","ブランド主色（ロゴ・主ボタン）","主ボタンの背景","主ボタン・ホバー","情報ボタンの背景","情報ボタン・ホバー","ブランド色のテキスト","ブランド色の反転版","主ボタン・無効／副次用","リンク色","トーストの操作テキスト","グラフの「システム」系列","JSON ツリーの数値","JSON ツリーのキーワード（true/null）","サイドバー項目・選択中のアクセント","宿主の重複サフィックス付きブランド別名（主色と同じ）","サイドバー右端のフラッシュ","ブランド副色（軌跡の強調）","オンボーディングのアクセント","業務状態の主色","業務状態の弱い色","危険・エラーの主色","エラーのテキスト","危険の淡い面（赤味を保つ）","ホバーカード内のエラー色","警告の主色","警告のテキスト","警告の副色","警告の三次色","成功の主色","成功の副色","成功の三次色","完了状態の主色","ホバーカード内の完了色","JSON ツリーの文字列","サイドバーの透明度","サイドバーの透明度","0% = 不透明。サイドバーに見える背景の量 = 可視度 × このスライダー。100% = 画像がサイドバー部分で許す最大の透明度（線画ではメイン列と同等）。下限はサイドバー部分の明るさから自動計算し、文字が読める範囲に収めます。画像の幅はウィンドウ幅の 1.5 倍以上が必要（それ未満だと拡大されてぼやけます）","時間帯でテーマを切り替え","時間帯ごとに切り替えます：オンにすると現在の時間帯がすぐに適用され、以降は境界で切り替わります。境界では時間帯のテーマが現在のテーマを置き換えます（手動で選んだものは一覧から選び直せます）","有効にする","時間帯で自動切り替え","朝（6–12）","昼（12–18）","夜（18–6）","配色のみモード","テクスチャ・ガラス・ブランドマークを切り、配色だけを残します。表示がおかしいとき最小構成に戻すのに使います","有効にする","配色のみ","配色のみモードが有効です：この設定は現在反映されません","テクスチャ・ガラス・ブランドの設定はオフにするとすぐ戻ります","まず全部を書き出す","これは全体バックアップです：すべての設定とカスタムテーマ（アンカー＋背景画像そのもの）を含みます。読み込むとすべて復元されます。ファイルが大きくなることがあります。","現在：{theme}（{slot}）· 次回 {next} に切り替え","このセッションでは固定（再読み込みまで自動切替しない）","このページを再読み込みするまで固定。再読み込み後は時間帯切り替えに戻ります","この設定はホスト側のミラーから復元されました（インスタンスを切り替えると自動で引き継ぎます。背景画像そのものはミラーされないため再アップロードが必要です）","テーマクイック選択","テーマ・モード・文字サイズを検索…","一致する項目がありません","移動","適用","閉じる","組み込みテーマ","カスタムテーマ","表示","卓尔テーマが配色を管理しています。現在のテーマは「{theme}」です。下から別のテーマを選ぶか、「{reset}」で完全にオフにしてください。","了解","暖色","寒色","ニュートラル","設定ミラーの同期に失敗：内容が {n} KB で上限 512 KiB を超えています（多くは全体背景画像が大きすぎるため）。この端末では有効ですが、別の端末には引き継がれません。","設定ミラーの同期に失敗：ホストのエンドポイントが再起動中か利用できません。この端末では有効で、後で自動再試行します。","GitHub ★","役に立ったら ★ を。壊れていたら issue を。","キューの線","キューがあるとき表示","キューやステアリング中のメッセージがあると、入力欄内に 2.4 秒で呼吸する短い線が出ます。空になると消えます"];
const I18N_PT = ["Navegação rápida da barra lateral direita","Mais separadores","Ancora da navegação rápida","Este host não tem serviço de barra lateral direita","Não foi possível abrir esse separador","Espaço de marca","O emblema deepseek HARNESS no canto superior esquerdo; desativado = o do host","Ativar","Substituir pela sua própria imagem","A usar o logótipo incluído (escolha uma imagem para substituir)","Imagem","Escolher imagem…","Trocar imagem…","Pré-visualização da imagem de marca atual","Remover","Sem imagem = logótipo incluído; os envios são reduzidos a 512 px no lado maior","Substituído. Se uma atualização do host mudar a estrutura do emblema, volta silenciosamente ao original","Aparência","{n} paletas","As alterações aplicam-se de imediato","Tema de cor","A escolha aplica-se logo; claro/escuro decide qual das duas paletas fica em uso","Claro/escuro","Modo de cor","Claro","Escuro","Seguir o sistema","Criar um tema personalizado (clonado do atual)","Novo tema","Editar cores","Duplicar","Exportar JSON","Eliminar","Importar JSON","Link de tema do Ztheme","Cole um link de tema do Ztheme","Importar","Importando…","Cole um link de tema partilhado do Ztheme (apenas temas publicados), por ex.","Exemplo: Pixel Hellfire","Tema do Ztheme «{label}» importado","Não é um link de tema do Ztheme (esperado ztheme.com.cn/themes/xxx)","Tema não encontrado: link incorreto ou tema ainda não publicado na comunidade","Falha ao obter: problema de rede ou o site não respondeu; tente novamente mais tarde","Tema obtido mas a conversão falhou; exporte o JSON no Ztheme e use Importar JSON","Imagem de fundo","Uma só imagem para a coluna principal e a barra lateral (a parte da barra segue «Transparência da barra lateral»); a caixa de escrita mantém a cor sólida do tema","Origem","Origem do fundo","Nenhum","Textura do tema","Imagem personalizada","Imagem","Escolher imagem…","Pré-visualização do fundo atual","Remover","JPEG / PNG / WebP · até 8 MiB","Estilo","Estilo do fundo","Esbatido","Sem margens","Visibilidade","sem margens = 70 % de opacidade","Visibilidade do fundo (100 % no cursor = 70 % de opacidade real)","Mostrar em","Página de nova sessão","A imagem de fundo desapareceu: a imagem deste tema vive no IndexedDB do navegador, por isso não sobrevive a outro navegador, outra porta ou à limpeza dos dados do site (as preferências voltam, a imagem não). Escolha uma imagem novamente.","Entendi","Em sessão","O fundo está desligado; estes estilos aplicam-se assim que escolher uma origem","Tema Zhuoer","Seguir o tema","{value} (atual)","Seletor de cor de {label}","Valor hexadecimal de {label}"," baixo","Repor {label} ao valor do tema clonado","Repor ao valor do tema clonado","Já é o valor do tema clonado","Editor de tema personalizado","Editar cores","Fechar o editor","Fechar (alterações por guardar são confirmadas primeiro)","Nome","Nome do tema","Escuro","Derivado do esquema claro (fundo/texto/moldura invertidos; cor de marca e cores semânticas mantidas)","Editar","Esquema em edição","Claro","Âncoras de cor","As alterações mostram-se na interface real à direita; nada é gravado até carregar em Guardar","Separação de camadas","Multiplicador de separação entre as superfícies e o fundo da página","Intensidade do véu","Multiplicador de intensidade do véu dos diálogos","Avançado · token a token","Todos os 156 tokens por trás das âncoras; texto abaixo de 3:1 volta automaticamente ao valor anterior","Mostrar todos os tokens","Recolher","Há alterações por guardar — descartá-las?","Alterações por guardar","Continuar a editar","Cancelar","Descartar alterações","Guardar","Falha na geração","O modelo não devolveu JSON de tema analisável — tente reformular","Não foram encontradas cores utilizáveis nesta imagem","Falha ao extrair as cores","Cores insuficientes para atribuir às âncoras","Predefinições de estilo","{label} · raio {radius} · {body}","monoespaçado","IA e extração de cores","O resultado é pré-visualizado primeiro; só «Aplicar» toca no rascunho","Geração por IA","Descrição do estilo","Descreva o estilo, p. ex. terminal retro, fundo cinzento, primário amarelo, secundário azul, monoespaçado, cantos retos","A gerar…","Gerar","«{label}»"," ({n} chaves desconhecidas descartadas)","Aplicar ao tema atual","Aplicar","Modificar","Aplicado ao DSH","Aplicado · {n} substituições","Cores extraídas da imagem de referência","{s} revertidos por contraste","Pré-visualização","A editar","Cancelar","Aplicar estes","Nome do tema","Falha ao aplicar","Atingiu o limite de temas personalizados ({n}); elimine um primeiro","Textura: desativada · diga «adiciona uma textura» se quiser uma","Textura indisponível — aplicadas apenas as cores","Cores: extraídas da imagem","Cores: paleta do modelo","Usar paleta do modelo","Usar extraídas","Substituído por um tema mais recente","Descartar","Extrair cores de uma imagem","A extrair…","Escolher imagem…","Limpar","Imagem de fundo","Uma imagem ≤ 3 MiB, guardada no IndexedDB local","Origem do fundo do tema","Seguir o global","Textura do tema","A minha foto","Sem fundo","Escuro (principal)","Claro (opcional)","Se vazio, usa a imagem escura — nunca inverte automaticamente","Remover","Pré-visualização do fundo do tema","Guardada no IndexedDB, ≤ 3 MiB por imagem","Tipo de material","Tipo da imagem de fundo","Traço","Foto","O traço não aplica desfoque na barra lateral e mantém só os traços mais claros; a foto aparece inteira e recebe o desfoque","Visibilidade","Visibilidade do fundo do tema","Formas e tipos de letra","Affects apenas este tema","Raio dos cantos","Controlos de outros plugins","Achatar raios e molduras fixos no código da interface de plugins","Affects apenas os controlos de plugins que trazem o próprio raio ou moldura (por exemplo os botões segmentados da barra lateral). Liga-se automaticamente quando o tema é reto","Tamanho do raio","Reto","Pequeno","Normal","Grande","Muito grande","Tipo de letra do texto","Tipo de letra da conversa","Seguir {theme}","Tipografia","Aumenta o texto (interface e corpo das mensagens) sem mexer na geometria do desenho: o zoom geométrico atrapalha o arrastar da barra lateral do host e está proibido pela porta de qualidade","Tamanho do texto das mensagens","Tamanho do texto das mensagens","Área de toque","Ícones de passo","Cores semânticas","pensar = violeta / executar = azul / ler = verde / escrever e perguntar = âmbar","Cor dos títulos","Cor dos títulos Markdown","Seguir o texto","Marca (suave)","Marca","Derivada das cores de marca e de texto do tema — segue as mudanças de tema e de destaque","Entrelinha","Entrelinha do texto Markdown","Compacto","Padrão","Espaço","Só a entrelinha, independente do espaço entre parágrafos","Espaço entre parágrafos","Espaço entre parágrafos no Markdown","Espaçamento e preenchimento de parágrafos, listas, citações e tabelas","Aumentar para 44×44","Os botões de ícone ganham um mínimo de 44 px para o toque; o desenho alarga-se um pouco","O contexto está perto do limite","Estado ao vivo","Respiração em execução","Pulsar ao executar","A textura pulsa suavemente enquanto o modelo executa; desligado = totalmente estática","Aviso de permissão","Contorno de 1 px no compositor","Apenas leitura = verde, área de trabalho = sem contorno, automático = âmbar, acesso total = vermelho; só o contorno, sem fundo","Pressão de contexto","Escurecer a partir de 70%","Perto do limite do contexto a textura escurece e surge um ponto vermelho","Marca de projeto","Mostrar ao lado do título","Mostra junto ao título o nome da área de trabalho (truncado) com uma borda colorida por projeto; ligado por padrão","Plano","Objetivo","Equipa","Plano / objetivo / equipa","Mostrar ao lado do título","Em modo plano, com objetivo ativo ou equipa ativada, surge uma pequena etiqueta ao lado do título","Texto ≈ {px} px","O dimensionamento do texto da interface não teve efeito: não foi encontrada nenhuma regra de font-size escalável nas folhas de estilo do host (envie esta linha, por favor)","Largura da conversa","Largura da conversa em píxeis","auto","Vazio = seguir a largura adaptativa do host (estreita-se em janelas pequenas); 640–1600 escreve a preferência de largura do host, e o puxador edita o mesmo valor. Só muda a largura, nunca o desenho","Tipo de letra","Usar o tipo de letra do tema","Família de letra da interface","Ler fontes do sistema","Lendo…","{n} fontes do sistema adicionadas à lista","Não foi possível ler as fontes do sistema (bloqueado pelo navegador ou janela não visível). Você pode digitá-la em Aparência","A Aparência já define uma fonte de texto: {font} — ela prevalece","{font} não foi encontrada aqui; vai cair na fonte do tema","Fonte da barra lateral","Família da barra lateral","Vale só para a barra esquerda; a fonte de texto da Aparência continua prevalecendo","Vazio = seguir Aparência e o tema. Use o botão para ler as fontes do sistema","Fontes chinesas","Outras fontes do sistema","Seguir a fonte global","Pequeno","Normal","Grande","Muito grande","Enorme","Cor de destaque","Substitui a cor de marca do tema nos botões e nas ligações","Cor","Destaque {hex}","Cor de destaque personalizada","Restaurar a cor do tema","Navegação rápida da barra lateral direita","Um grupo de ícones rápidos no extremo direito da linha de separadores de vista, por baixo do título da sessão; um clique abre o separador correspondente da barra lateral direita sem a expandir primeiro","Mostrar","Modo de exibição da navegação rápida","Três fixos · expandem ao pairar o rato","Mostrar todos","Desligada","Clique outra vez para confirmar","Repor as predefinições","Elimina {n} tema(s) personalizado(s) e o(s) respetivo(s) fundo(s) (não recuperáveis), além das personalizações de modo, tamanho de letra, cor de destaque e tipografia","Limpa as personalizações de modo, tamanho de letra, cor de destaque e tipografia (não há temas personalizados de momento)","Zhuoer · Cinábrio","Terracota","Luz Eterna","Tinta e Cinza","Âmbar","Nó Carmesim","Luz de Lâmpada","South Beach","Vaga-lumes","Rosa Fumê","Maré de Primavera","Papel Antigo","Compilação {ver} · mantém a nossa folha de estilos no fim para ganhar aos outros plugins · as definições ficam no localStorage local e são espelhadas na pasta do host","JSON do tema","Exportar o JSON do tema","Importar o JSON do tema","Fechar","Selecione tudo e copie para partilhar; contém apenas as âncoras deste tema (não os 224 tokens derivados). A imagem de fundo personalizada não é incluída","Cole um JSON exportado por outra pessoa; será acrescentado à lista de temas","Importar","Não foi possível analisar o JSON ou é inválido (precisa de id/label/base e das cores --dsw-alias-* em dark/light)","O painel de temas falhou: {msg}","Tentar de novo","Recarregar a página","Se continuar, envie a mensagem acima ao autor","Personalizado {n}"," cópia","No máximo {n} temas personalizados; elimine um antes de criar ou importar outro","Tem {n} temas personalizados acima do limite de {max}; estão em fila: {names}. Elimine um visível e a fila avança por ordem.","Entendido","Mudou para {label}","Clique outra vez para eliminar","O respetivo fundo também será eliminado e não poderá ser recuperado","A imagem tem de ter menos de 3 MiB","A quota do armazenamento do navegador (IndexedDB) está cheia e não comporta esta imagem; escolha uma menor ou elimine primeiro alguns fundos antigos.","O armazenamento do navegador está cheio, então esta alteração não foi salva. Exclua alguns temas personalizados ou fundos e tente novamente.","Fundo","Texto","Moldura","Cor de marca principal","Cor de marca secundária","Perigo","Aviso","Sucesso","Glassmorphism","Neo-brutalismo","Suíça internacional","Editorial","Luxo minimalista","Orgânico","Morandi","Papel","Terminal futurista","Aurora","Terminal de programador","Espaço profundo","Refinamento de Markdown","Apenas a aparência: tamanho dos títulos, bloco de código, tabela e citação","Tamanho dos títulos","Tamanho dos títulos Markdown","Según o tema","Compacto","Níveis marcados","Según o tema usa os tamanhos do host; Níveis marcados afasta mais os títulos","Bloco de código","Estilo do bloco de código Markdown","Sem borda","Borda fina","Cartão","Cartão adiciona fundo e cantos arredondados, separando o bloco do texto","Tabela","Estilo da tabela Markdown","Normal","Com linhas","Zebra","Com linhas acrescenta bordas às células; Zebra soma linhas alternadas e fundo do cabeçalho","Citação","Estilo da citação Markdown","Normal","Destacada","Destacada engrossa a barra esquerda e adiciona fundo suave","Escolha um estilo para criar um tema personalizável que pode continuar a ajustar.","Cores personalizadas","Ajuste um tema personalizado cor a cor; ao guardar, fica escrito neste dispositivo.","Este é um tema integrado. Crie um personalizado para ajustar as suas âncoras de cor.","Baseado em {theme}","Preferências globais","Estas definições aplicam-se a todos os temas.","Base e modo","Tema base","Tema base","Pré-visualização ao vivo: as alterações às âncoras aparecem aqui primeiro; ao guardar, ficam escritas neste dispositivo.","Fundo e superfícies","Texto","Contornos","Marca","Cores semânticas","Predefinido {hex}","Desfazer","Repor valor base","Limpar as âncoras alteradas neste modo","Mostrar ferramentas de IA e imagem","Ocultar ferramentas de IA e imagem","sem margens = {p} % de opacidade (limitado por contraste)","fundo da janela","camada 1 (superfície mais baixa)","camada 2 (um nível acima)","camada 3 (mais um nível)","camada 4 (a mais alta)","fundo de sobreposição","fundo do esqueleto","fundo da plataforma de módulos","fundo do cartão","bloco no cartão","cartão de configurações","cartão de boas-vindas","fundo do bloco de código","cabeçalho do bloco de código","fundo de código em linha","cabeçalho de grupo do menu","hover genérico","pressionado/selecionado genérico","acionador do turno","acionador · hover","trilha de rolagem (nível 1)","trilha de rolagem (nível 2)","balão do usuário","campo de entrada principal","seletor","faixa de dica","painel do menu","item lateral · ativo","superfície do menu","botão elevado","botão flutuante","flutuante · hover","botão fantasma · ativo","fantasma · hover ativo","fantasma · borda ativa","botão da barra de ferramentas","barra de ferramentas · hover","fundo de marcador Markdown","fundo de citação","fundo de etiqueta","fundo de dica","cartão ao passar","cartão · hover","prévia de documento","seleção múltipla","seleção de documento","superfície de ilustração","respaldo de ilustração","fundo de ilustração","recorte de ilustração","cartão secundário de boas-vindas","atalho na dica","árvore JSON · linha em hover","hover opaco (cobre)","segmento de código · ativo","segmento de código · inativo","rolagem · hover (1)","rolagem · hover (2)","controle do interruptor","destaque no balão","trilha de progresso de envio","área principal do guia","campo de login","vidro fosco lateral","vidro fosco · hover","vidro fosco recolhido","recolhido · hover","tingimento lateral leve","topo da barra: início","topo: extremo transparente","base da barra: início","base: extremo transparente","máscara de diálogo (1)","máscara de diálogo (2)","máscara de diálogo (3)","máscara do visualizador","máscara de arrastar e soltar","hover de destaque","hover de perigo","diff: linha adicionada","diff: linha removida","diff de código: adicionado","diff de código: removido","adicionada · margem","removida · margem","adicionada · marcador","removida · marcador","texto principal","texto secundário","texto terciário","legenda","texto esmaecido","texto principal esmaecido","texto do botão invertido","cartão ao passar · texto principal","cartão ao passar · texto secundário","cartão ao passar · texto terciário","texto do aviso","ícone do menu","texto cintilante (em curso)","cintilação de análise","texto de prévia","texto de análise","texto principal azulado","série ferramentas do gráfico","série mensagens do gráfico","texto em repouso","detalhe de ilustração","chave da árvore JSON","pontuação da árvore JSON","ícone de tipo JSON","borda nível 1","borda nível 2","borda nível 3","borda nível 4","borda de seleção","borda invertida","invertida, mais forte","borda do cartão de configurações","borda da caixa de boas-vindas","nível 2 fino no escuro","sombra de ilustração","cor da marca","botão principal","botão principal · hover","botão de informação","botão de informação · hover","texto na cor da marca","marca invertida","botão principal esmaecido","cor de link","ação do aviso","série sistema do gráfico","número da árvore JSON","palavra-chave da árvore JSON","destaque do item ativo","alias de marca com sufixo duplicado (igual)","flash da borda direita","cor secundária (trajetória)","destaque de boas-vindas","cor de negócio","negócio terciário","cor de perigo","texto de erro","superfície de perigo","cartão ao passar: erro","cor de aviso","texto de aviso","aviso secundário","aviso terciário","cor de sucesso","sucesso secundário","sucesso terciário","cor de concluído","cartão ao passar: concluído","cadeia da árvore JSON","Transparência da barra lateral","Transparência da barra lateral","0% = barra sólida; a parte da imagem que aparece na barra = visibilidade × este controle, 100% = o máximo que a imagem permite sob a barra (igual à coluna principal em tramas de linha); o limite é calculado pela luminosidade sob a barra para manter o texto legível; a imagem deve ter pelo menos 1,5× a largura da janela, senão será ampliada e ficará desfocada","Tema conforme a hora","Muda por período do dia: ao ativar, o período atual aplica-se de imediato e depois muda em cada limite. No limite, o tema do período substitui o ativo (a sua escolha manual pode ser novamente selecionada na lista)","Ativar","Rodar por hora do dia","Manhã (6–12)","Dia (12–18)","Noite (18–6)","Modo só cor","Desliga textura, vidro e marca, deixando só a paleta; use para reduzir ao mínimo quando algo parecer errado","Ativar","Só paleta","Modo somente cor ativo: estes ajustes estão inativos","As definições de textura, vidro e marca voltam assim que desligar","Exportar tudo primeiro","É uma cópia completa: todas as definições e temas personalizados (âncoras e as imagens de fundo). Importar restaura tudo; o ficheiro pode ser grande.","Agora: {theme} ({slot}) · próxima mudança às {next}","Fixar nesta sessão (sem mudanças automáticas até recarregar)","Fixado até recarregar a página; a mudança por período retoma depois de recarregar","Estas definições vieram da cópia espelho no host (retomadas automaticamente ao mudar de instância; as imagens de fundo não são espelhadas, é preciso voltar a carregá-las)","Seletor rápido de tema","Procurar temas, modo, tamanho do texto…","Sem correspondências","mover","aplicar","fechar","Temas integrados","Temas personalizados","Exibição","O Zhuoer Theme assumiu as cores; está a usar 「{theme}」. Escolha outro cartão abaixo ou use 「{reset}」 para desativar tudo.","Entendido","Quente","Fria","Neutra","Espelho de preferências não sincronizado: o conteúdo tem {n} KB e excede o limite de 512 KiB (normalmente um fundo global grande demais). Funciona nesta máquina mas não viaja consigo.","Espelho de preferências não sincronizado: o endpoint do host está a reiniciar ou indisponível. Funciona localmente e volta a tentar.","GitHub ★","Útil? Uma estrela. Quebrado? Abra uma issue.","Linha de fila","Mostrar com fila","Com mensagens em fila surge uma linha curta a respirar dentro do compositor; fila vazia = desaparece"];
const I18N_RU = ["Быстрая навигация по правой боковой панели","Другие вкладки","Якорь быстрой навигации","У этого хоста нет правой боковой панели","Не удалось открыть эту вкладку","Место под бренд","Значок deepseek HARNESS в левом верхнем углу; выключено — значит стандартный значок хоста","Включить","Заменить своим изображением","Используется встроенный логотип (выберите изображение, чтобы заменить)","Изображение","Выбрать изображение…","Сменить изображение…","Предпросмотр текущего изображения бренда","Убрать","Без изображения — встроенный логотип; загруженные файлы уменьшаются до 512 px по длинной стороне","Заменено. Если после обновления хоста изменится структура значка, оно тихо вернётся к исходному","Оформление","{n} палитр","Изменения применяются сразу","Цветовая тема","Выбор применяется сразу; светлая/тёмная решает, какая из двух палитр действует","Светлая/тёмная","Цветовой режим","Светлая","Тёмная","Как в системе","Создать свою тему (копия текущей)","Новая тема","Изменить цвета","Дублировать","Экспорт JSON","Удалить","Импорт JSON","Ссылка на тему Ztheme","Вставьте ссылку на тему Ztheme","Импорт","Импорт…","Вставьте ссылку на опубликованную тему Ztheme, например","Пример: Pixel Hellfire","Импортирована тема Ztheme «{label}»","Это не ссылка на тему Ztheme (ожидается ztheme.com.cn/themes/xxx)","Тема не найдена: ссылка неверна или тема ещё не опубликована в сообществе","Не удалось получить: проблема сети или сайт не ответил; попробуйте позже","Тема получена, но конвертация не удалась; экспортируйте JSON в Ztheme и используйте импорт JSON","Фоновое изображение","Одно изображение на основную колонку и боковую панель (долю панели задаёт «Прозрачность боковой панели»); поле ввода остаётся сплошным цветом темы","Источник","Источник фона","Нет","Текстура темы","Своё изображение","Изображение","Выбрать изображение…","Предпросмотр текущего фона","Убрать","JPEG / PNG / WebP · до 8 МиБ","Стиль","Стиль фона","Затухание","Во всю площадь","Видимость","во всю площадь = 70 % непрозрачности","Видимость фона (100 % на ползунке = 70 % фактической непрозрачности)","Показывать в","Страница новой сессии","Фоновое изображение потерялось: картинка этой темы хранится в IndexedDB браузера, поэтому не переживает смену браузера, смену порта или очистку данных сайта (настройки восстановятся, изображение — нет). Выберите изображение заново.","Понятно","В сессии","Фон выключен; эти стили заработают, как только выберете источник","Тема Zhuoer","Как в теме","{value} (текущая)","Палитра цвета: {label}","Hex-значение: {label}"," низкий","Сбросить {label} к значению скопированной темы","Сбросить к значению скопированной темы","Уже значение скопированной темы","Редактор своих тем","Изменить цвета","Закрыть редактор","Закрыть (несохранённые изменения подтверждаются)","Название","Название темы","Тёмная","Выводится из светлой схемы (фон/текст/рамка инвертируются; фирменные и смысловые цвета сохраняются)","Редактировать","Редактируемая схема","Светлая","Цветовые якоря","Изменения видны на настоящем интерфейсе справа; до «Сохранить» ничего не записывается","Разделение слоёв","Множитель расстояния между поверхностями и фоном страницы","Плотность маски","Множитель плотности маски диалогов","Дополнительно · по токенам","Все 156 токенов за якорями; текст ниже 3:1 откатывается автоматически","Показать все токены","Свернуть","Есть несохранённые изменения — отменить их?","Несохранённые изменения","Продолжить редактирование","Отмена","Отменить изменения","Сохранить","Не удалось создать тему","Модель вернула нечитаемый JSON темы — попробуйте переформулировать","На этом изображении не нашлось пригодных цветов","Не удалось извлечь цвета","Недостаточно цветов, чтобы заполнить якоря","Стилевые пресеты","{label} · радиус {radius} · {body}","моноширинный","ИИ и подбор цвета","Сначала показывается предпросмотр; только «Применить» меняет черновик","Создание через ИИ","Описание стиля","Опишите стиль, например: ретро-терминал, серый фон, жёлтый основной, синий дополнительный, моноширинный, прямые углы","Создание…","Создать","«{label}»"," (отброшено неизвестных ключей: {n})","Применить к текущей теме","Применить","Изменить","Применено в DSH","Применено · переопределений: {n}","Цвета взяты с эталонного изображения","{s} откачено из-за контраста","Предпросмотр","Правка","Отмена","Применить это","Название темы","Не удалось применить","Достигнут предел своих тем ({n}); сначала удалите одну","Текстура: не включена · скажите «добавь текстуру», если она нужна","Текстура недоступна — применены только цвета","Цвета: с изображения","Цвета: палитра модели","Взять палитру модели","Взять с изображения","Заменено более новым оформлением","Отбросить","Взять цвета с изображения","Извлечение…","Выбрать изображение…","Очистить","Фоновое изображение","Одно изображение ≤ 3 МиБ хранится в локальной IndexedDB","Источник фона темы","Как в общих настройках","Текстура темы","Моё фото","Без фона","Тёмная (основная)","Светлая (необязательно)","Если пусто — используется тёмное изображение, без автоинверсии","Удалить","Предпросмотр фона темы","Хранится в IndexedDB, ≤ 3 МиБ на изображение","Тип материала","Тип фонового изображения","Линия","Фото","Линия не размывает боковую панель и оставляет только штрихи светлее фона; фото показывается целиком и размывается","Видимость","Видимость фона темы","Формы и шрифты","Влияет только на эту тему","Скругление углов","Элементы других плагинов","Сплющить жёстко зашитые радиусы и рамки в интерфейсе плагинов","Влияет только на элементы плагинов со своими радиусами или рамками (например, сегментированные кнопки боковой панели). Включается автоматически, когда сама тема угловатая","Размер скругления","Прямые углы","Малый","Обычный","Большой","Очень большой","Шрифт текста","Шрифт чата","Как в {theme}","Типографика","Увеличивает текст (интерфейс и сообщения), не трогая геометрию вёрстки: геометрический зум мешает перетаскиванию боковой панели хоста и запрещён проверкой","Размер текста сообщений","Размер текста сообщений","Область нажатия","Иконки шагов","Семантические цвета","размышление = фиолетовый / выполнение = синий / чтение = зелёный / запись и вопрос = янтарный","Цвет заголовков","Цвет заголовков Markdown","Как основной текст","Фирменный (мягко)","Фирменный","Вычисляется из фирменного и текстового цветов темы — следует за сменой темы и акцента","Межстрочный интервал","Межстрочный интервал текста Markdown","Плотный","Обычный","Свободный","Только междустрочный интервал, независимо от отступов абзацев","Отступы абзацев","Отступы абзацев в Markdown","Отступы и внутренние поля абзацев, списков, цитат и таблиц","Увеличить до 44×44","У кнопок-иконок появляется минимум 44 px для касания; вёрстка немного расширяется","Контекст близок к пределу","Состояние в работе","Дыхание при работе","Пульсация при работе","Пока модель работает, текстура плавно пульсирует; выкл. — полностью статична","Индикатор прав","Обводка поля ввода 1 px","Только чтение = зелёная, рабочая область = без обводки, авто = янтарная, полный доступ = красная; только обводка, без фона","Давление контекста","Затемнять с 70%","У предела контекста текстура темнеет и появляется красная точка","Метка проекта","Показывать у заголовка","Рядом с заголовком сеанса показывается имя рабочей области (с сокращением) с цветной рамкой проекта; включено по умолчанию","План","Цель","Команда","План / цель / команда","Показывать у заголовка","В режиме плана, при активной цели или включённой команде рядом с заголовком появляется метка","Текст ≈ {px} px","Масштабирование текста интерфейса не сработало: в таблицах стилей хоста не найдено масштабируемого правила font-size (сообщите, пожалуйста, эту строку)","Ширина переписки","Ширина переписки в пикселях","авто","Пусто = следуем собственной адаптивной ширине хоста (в узких окнах она сужается); 640–1600 записывает настройку ширины хоста, и маркер перетаскивания меняет то же значение. Меняется только ширина, никогда — вёрстка","Шрифт","Использовать шрифт темы","Шрифт интерфейса","Прочитать системные шрифты","Чтение…","В список добавлено системных шрифтов: {n}","Не удалось прочитать системные шрифты (запрет браузера или окно не на переднем плане). Можно вписать в разделе оформления","В оформлении уже задан шрифт текста: {font} — действует он","{font} не найден; используется шрифт темы","Шрифт боковой панели","Семейство шрифта боковой панели","Только для левой панели; заданный шрифт текста по-прежнему в приоритете","Пусто = следовать оформлению и теме. Системные шрифты — кнопкой справа","Китайские шрифты","Прочие системные шрифты","Как общий шрифт","Мелкий","Обычный","Крупный","Очень крупный","Огромный","Акцентный цвет","Заменяет фирменный цвет темы на кнопках и ссылках","Цвет","Акцент {hex}","Свой акцентный цвет","Вернуть цвет темы","Быстрая навигация по правой боковой панели","Группа значков быстрого доступа в правом конце строки вкладок представления под заголовком сеанса; один щелчок открывает нужную вкладку правой боковой панели, не раскрывая её заранее","Показывать","Режим показа быстрой навигации","Три закреплены · раскрываются при наведении","Показывать все","Выключено","Нажмите ещё раз для подтверждения","Вернуть настройки по умолчанию","Удаляет {n} пользовательскую тему (или темы) с её фонами (восстановить нельзя), а также настройки режима, размера шрифта, акцентного цвета и шрифта","Сбрасывает настройки режима, размера шрифта, акцентного цвета и шрифта (пользовательских тем сейчас нет)","Zhuoer · Киноварь","Терракота","Вечный свет","Тушь и пепел","Янтарь","Карминовый узел","Лампа","Саут-Бич","Светлячки","Дымная роза","Весенний прилив","Старое письмо","Сборка {ver} · наша таблица стилей идёт последней и побеждает другие плагины · настройки лежат в локальном localStorage и копируются в каталог хоста","JSON темы","Экспорт JSON темы","Импорт JSON темы","Закрыть","Выделите всё и скопируйте, чтобы поделиться; в файле только якоря этой темы (не 224 производных токена). Своё фоновое изображение не включается","Вставьте JSON, выгруженный кем-то ещё, — тема добавится в список","Импорт","JSON не разобран или недействителен (нужны id/label/base и цвета --dsw-alias-* в dark/light)","Панель тем упала: {msg}","Повторить","Перезагрузить страницу","Если это повторяется, отправьте сообщение выше автору","Своя {n}"," копия","Не больше {n} своих тем; удалите одну, прежде чем создавать или импортировать следующую","Пользовательских тем больше лимита {max} на {n}; они в очереди: {names}. Удалите одну из видимых — очередь поднимется по порядку.","Понятно","Переключено на {label}","Нажмите ещё раз для удаления","Её фон тоже будет удалён, восстановить его нельзя","Изображение должно быть меньше 3 МиБ","Квота хранилища браузера (IndexedDB) исчерпана, это изображение не поместится; выберите меньше или сначала удалите старые фоны.","Хранилище браузера заполнено, поэтому изменение не сохранено. Удалите несколько пользовательских тем или фонов и повторите попытку.","Фон","Текст","Рамка","Основной фирменный цвет","Дополнительный фирменный цвет","Опасность","Предупреждение","Успех","Стекломорфизм","Необрутализм","Швейцарский стиль","Редакционный","Минималистичная роскошь","Органичный","Моранди","Бумага","Кибертерминал","Сияние","Терминал разработчика","Глубокий космос","Тонкая настройка Markdown","Только внешний вид: размер заголовков, блок кода, таблица, цитата","Размер заголовков","Размер заголовков Markdown","Как в теме","Компактно","Чёткие уровни","Как в теме — размеры заголовков хоста; Чёткие уровни разводит заголовки сильнее","Блок кода","Стиль блока кода Markdown","Без рамки","Тонкая рамка","Карточка","Карточка добавляет фон и скругление — блок отделяется от текста","Таблица","Стиль таблицы Markdown","Обычная","С границами","Зебра","С границами — рамки у ячеек; Зебра добавляет чередование строк и фон заголовка","Цитата","Стиль цитаты Markdown","Обычная","Выделенная","Выделенная утолщает левую линию и добавляет лёгкий фон","Выберите стиль, чтобы создать настраиваемую тему, которую можно продолжить дорабатывать.","Свои цвета","Настройте свою тему по цветам; при сохранении она записывается на это устройство.","Сейчас выбрана встроенная тема. Создайте свою, чтобы настроить цвета-якоря.","На основе {theme}","Общие настройки","Эти настройки действуют для всех тем.","База и режим","Базовая тема","Базовая тема","Живой предпросмотр: изменения якорей сначала видны здесь; при сохранении они записываются на это устройство.","Фон и поверхности","Текст","Границы","Бренд","Семантические цвета","По умолчанию {hex}","Отменить","Вернуть базовые значения","Очистить переопределения якорей для этого режима","Показать инструменты ИИ и изображений","Скрыть инструменты ИИ и изображений","во всю площадь = {p} % непрозрачности (ограничено ради контраста)","фон окна","слой 1 (самая нижняя поверхность)","слой 2 (на уровень выше)","слой 3 (ещё выше)","слой 4 (самый верхний)","фон наложения","фон скелетона","фон платформы модулей","фон карточки","плитка в карточке","карточка настроек","карточка онбординга","фон блока кода","шапка блока кода","фон встроенного кода","заголовок группы меню","общее наведение","нажатие/выбор, общее","триггер хода","триггер · наведение","дорожка прокрутки (уровень 1)","дорожка прокрутки (уровень 2)","пузырь пользователя","основное поле ввода","селектор","полоса подсказки","панель меню","пункт боковой панели · выбран","поверхность меню","приподнятая кнопка","плавающая кнопка","плавающая · наведение","призрачная кнопка · активна","призрачная · наведение","призрачная · обводка","кнопка панели инструментов","панель инструментов · наведение","фон заглушки Markdown","фон цитаты","фон тега","фон подсказки","карточка при наведении","карточка · наведение","предпросмотр документа","множественный выбор","выделение в документе","поверхность иллюстрации","подложка иллюстрации","фон иллюстрации","вставка иллюстрации","вторичная карточка онбординга","клавиша в подсказке","дерево JSON · строка наведения","непрозрачное наведение","сегмент кода · выбран","сегмент кода · не выбран","прокрутка · наведение (1)","прокрутка · наведение (2)","ползунок переключателя","выделение в пузыре","дорожка прогресса загрузки","главная зона руководства","поле входа","матовое стекло панели","матовое стекло · наведение","свёрнутое матовое стекло","свёрнутое · наведение","лёгкая тонировка панели","верх панели: начало","верх: прозрачный край","низ панели: начало","низ: прозрачный край","маска диалога (1)","маска диалога (2)","маска диалога (3)","маска просмотра фото","маска перетаскивания","наведение акцентом","наведение опасности","diff: добавленная строка","diff: удалённая строка","diff кода: добавлено","diff кода: удалено","добавлено · поля","удалено · поля","добавлено · маркер","удалено · маркер","основной текст","вторичный текст","третичный текст","подпись","приглушённый текст","основной текст, приглушён","текст контрастной кнопки","карточка · основной текст","карточка · вторичный текст","карточка · третичный текст","текст тоста","значок меню","мерцающий текст","мерцание анализа","текст предпросмотра","текст анализа","основной текст, синеватый","график: инструменты","график: сообщения","текст состояния покоя","деталь иллюстрации","дерево JSON: ключ","дерево JSON: знаки","дерево JSON: значок типа","рамка уровня 1","рамка уровня 2","рамка уровня 3","рамка уровня 4","обводка выбора","инвертированная рамка","инвертированная, сильнее","обводка карточки настроек","рамка флажка онбординга","уровень 2, тонкая в тёмной теме","тень иллюстрации","основной цвет бренда","основная кнопка","основная кнопка · наведение","кнопка информации","кнопка информации · наведение","текст цветом бренда","инвертированный цвет бренда","основная кнопка, приглушена","цвет ссылки","действие в тосте","график: система","дерево JSON: число","дерево JSON: ключевое слово","акцент активного пункта","алиас бренда с дублем суффикса (как основной)","вспышка правого края","вторичный цвет (траектория)","акцент онбординга","цвет бизнес-состояния","бизнес-состояние, третичный","цвет опасности","текст ошибки","поверхность опасности","карточка: ошибка","цвет предупреждения","текст предупреждения","предупреждение, вторичный","предупреждение, третичный","цвет успеха","успех, вторичный","успех, третичный","цвет «готово»","карточка: готово","дерево JSON: строка","Прозрачность боковой панели","Прозрачность боковой панели","0 % = панель непрозрачна; доля изображения в панели = видимость × этот ползунок, 100 % = максимум, который изображение допускает под панелью (для линейных текстур — как в основной колонке); нижняя граница считается по яркости под панелью, чтобы текст оставался читаемым; ширина изображения должна быть не меньше 1,5× ширины окна, иначе оно растянется и станет размытым","Тема по времени суток","Переключает по времени суток: при включении сразу применяется текущий слот, далее переключение на каждой границе. На границе тема слота заменяет активную (свой выбор можно снова выбрать в списке)","Включить","Ротация по времени суток","Утро (6–12)","День (12–18)","Вечер (18–6)","Режим только цвет","Отключает текстуру, стекло и знак бренда, оставляя только палитру; используйте, чтобы вернуться к минимуму, если что-то выглядит не так","Включить","Только палитра","Включён режим «только цвета»: эти настройки неактивны","Настройки текстуры, стекла и бренда вернутся сразу после выключения","Сначала выгрузить всё","Это полная резервная копия: все настройки и пользовательские темы (якоря и сами фоновые изображения). Импорт восстановит всё; файл может быть большим.","Сейчас: {theme} ({slot}) · следующее переключение в {next}","Закрепить на эту сессию (без автопереключения до перезагрузки)","Закреплено до перезагрузки страницы; после перезагрузки снова включится переключение по времени","Эти настройки взяты из зеркала на стороне хоста (подхватывается при смене экземпляра; сами фоновые изображения не зеркалируются — их нужно загрузить заново)","Быстрый выбор темы","Поиск тем, режима, размера текста…","Совпадений нет","перемещение","применить","закрыть","Встроенные темы","Свои темы","Отображение","Zhuoer Theme взял на себя оформление; сейчас активна тема 「{theme}」. Выберите другую карточку ниже или нажмите 「{reset}」, чтобы отключить всё.","Понятно","Тёплая","Холодная","Нейтральная","Зеркало настроек не синхронизировано: размер {n} КБ превышает лимит 512 КиБ (обычно из-за слишком большого общего фона). Здесь работает, но на другое устройство не переедет.","Зеркало настроек не синхронизировано: эндпоинт хоста перезапускается или недоступен. Локально работает, повторная попытка позже.","GitHub ★","Полезно? Поставьте ★. Сломалось? Откройте issue.","Линия очереди","Показывать при очереди","При наличии очереди внутри поля ввода появляется короткая «дышащая» линия; очередь пуста — исчезает"];


const I18N = {};
I18N.zh = {};
I18N.en = {};
I18N.de = {};
I18N.es = {};
I18N.fr = {};
I18N.ja = {};
I18N.pt = {};
I18N.ru = {};
I18N_KEYS.forEach(function (k, i) {
  I18N.zh[k] = I18N_ZH[i];
  I18N.en[k] = I18N_EN[i];
  I18N.de[k] = I18N_DE[i];
  I18N.es[k] = I18N_ES[i];
  I18N.fr[k] = I18N_FR[i];
  I18N.ja[k] = I18N_JA[i];
  I18N.pt[k] = I18N_PT[i];
  I18N.ru[k] = I18N_RU[i];
});




    const ZR_LOCALES = ['en', 'zh', 'ja', 'es', 'fr', 'de', 'ru', 'pt']

    function zrNormalizeLang(tag) {
      const s = String(tag || '').toLowerCase().replace('_', '-')
      if (!s) return 'en'
      if (s === 'zh' || s.indexOf('zh-') === 0 || s.indexOf('zh_') === 0) return 'zh'
      const base = s.split('-')[0]
      return ZR_LOCALES.indexOf(base) !== -1 ? base : 'en'
    }

    let ZR_LANG = (function () {
      try {
        const l = typeof navigator !== 'undefined' && navigator.language ? String(navigator.language) : ''
        return zrNormalizeLang(l)
      } catch (e) {
        return 'en'
      }
    })()


    function zrLang() {
      return ZR_LANG
    }


    function zrSetLang(next) {
      ZR_LANG = zrNormalizeLang(next)
    }


    function zrT(key, vars) {
      const dict = I18N[ZR_LANG] || I18N.en
      let s = dict[key] || I18N.en[key] || key
      if (vars) {
        s = String(s).replace(/\{([a-zA-Z0-9_]+)\}/g, function (m, name) {
          return vars[name] === undefined ? m : String(vars[name])
        })
      }
      return s
    }







    const t = zrT





    function zrLangFromHost(ctx) {
      try {


        const loc = serviceOf(ctx, 'locale')
        const snap = loc && typeof loc.getSnapshot === 'function' ? loc.getSnapshot() : null
        const active = snap && snap.active ? String(snap.active).toLowerCase() : ''
        if (!active) return null
        return zrNormalizeLang(active)
      } catch (e) {
        return null
      }
    }






    function zrRegisterLocale(ctx, ns, keys) {
      try {

        const loc = serviceOf(ctx, 'locale')
        if (!loc || typeof loc.register !== 'function') return null

        const bundle = {}
        for (const lang of ZR_LOCALES) {
          const src = I18N[lang]
          if (!src) continue
          const dst = {}
          for (const k of keys) {
            if (src[k] !== undefined) dst[k] = src[k]
            else if (I18N.en[k] !== undefined) dst[k] = I18N.en[k]
          }
          bundle[lang] = dst
        }
        return loc.register(ns, bundle)
      } catch (e) {
        return null
      }
    }











    function zrLin(v) { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }


    function parseHexColor(c) {
      const s = String(c || '').trim().replace(/^#/, '');
      const full = s.length === 3 ? s.split('').map(function (x) { return x + x; }).join('') : s;
      if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
      return [0, 2, 4].map(function (i) { return parseInt(full.slice(i, i + 2), 16); });
    }


    function toHexColor(rgb) {
      return '#' + rgb.map(function (v) {
        return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
      }).join('');
    }





    function zrMixHex(a, b, w) {
      const ca = parseHexColor(a);
      const cb = parseHexColor(b);
      if (!ca || !cb) return b;
      const t = Math.max(0, Math.min(1, Number(w) || 0));
      return toHexColor(ca.map(function (c, i) { return c * t + cb[i] * (1 - t); }));
    }














    function zrNormalizeSemanticLadder(t) {
      if (!t || typeof t !== 'object') return t;
      const bg = t['--dsw-alias-bg-base'];
      if (!bg) return t;
      for (const fam of ['error', 'success', 'warn', 'idle', 'done', 'business']) {
        const stem = '--dsw-alias-state-' + fam + '-';
        const p = t[stem + 'primary'];
        if (!p) continue;

        t[stem + 'tertiary'] = zrMixHex(p, bg, 0.12);


        const sec = t[stem + 'secondary'];
        if (sec && sec.toLowerCase() === p.toLowerCase()) {
          t[stem + 'secondary'] = zrMixHex(p, bg, 0.45);
        }
      }


      const warnP = t['--dsw-alias-state-warn-primary'];
      if (warnP) t['--dsw-alias-state-warn-label'] = warnP;
      const info = t['--dsw-alias-button-info-fill'];
      if (info) t['--dsw-specific-sidebar-nav-item-active-accent'] = zrMixHex(info, bg, 0.14);
      t['--dsw-alias-label-primary-inverted'] = bg;
      return t;
    }


















    const ZR_HOST_CHIP_PAIRS = [
      ['warning-strip', '--dsw-alias-state-warn-primary', '--dsw-alias-state-warn-tertiary'],
      ['warning-label-on-tint', '--dsw-alias-state-warn-label', '--dsw-alias-state-warn-tertiary'],
      ['warning-secondary-on-tint', '--dsw-alias-label-secondary', '--dsw-alias-state-warn-tertiary'],
      ['success-on-tint', '--dsw-alias-state-success-primary', '--dsw-alias-state-success-tertiary'],
      ['business-chip', '--dsw-alias-state-business-primary', '--dsw-alias-state-business-tertiary'],
      ['business-bluish-on-tint', '--dsw-alias-label-primary-bluish', '--dsw-alias-state-business-tertiary'],
      ['recommend-badge', '--dsw-alias-button-info-fill', '--dsw-specific-sidebar-nav-item-active-accent'],
      ['version-badge', '--dsw-alias-label-primary-inverted', '--dsw-alias-label-primary'],
      ['remove-btn', '--dsw-alias-label-primary-inverted', '--dsw-alias-button-contrast-fill'],
    ];


    function zrNormalizeHostChips(t) {
      if (!t || typeof t !== 'object') return t;
      for (let i = 0; i < ZR_HOST_CHIP_PAIRS.length; i++) {
        const pair = ZR_HOST_CHIP_PAIRS[i];
        zrEnsureInk(t, pair[1], pair[2], 4.5, true);
      }
      return t;
    }




























    function zrNormalizeDocumentSelection(t) {
      if (!t || typeof t !== 'object') return t;
      const KEY = '--dsw-alias-bg-document-selection';
      const cur = t[KEY];
      if (typeof cur !== 'string') return t;

      if (/transparent/i.test(cur) || /rgba\([^)]*,\s*0?\.\d+\s*\)/i.test(cur)) return t;
      const m = /^#([0-9a-f]{6})$/i.exec(cur.trim());
      if (!m) { delete t[KEY]; return t; }
      const bm = /^#([0-9a-f]{6})$/i.exec(String(t['--dsw-alias-brand-primary'] || '').trim());
      if (!bm) { delete t[KEY]; return t; }
      const n = parseInt(bm[1], 16);
      t[KEY] = 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',0.4)';
      return t;
    }





























    function zrNormalizeOverlayMasks(t, scheme, strength) {
      if (!t || typeof t !== 'object') return t;
      const k = (typeof strength === 'number' && isFinite(strength) && strength > 0)
        ? Math.max(0.4, Math.min(2, strength)) : 1;
      const dark = scheme === 'dark';
      const rows = dark
        ? [
          ['--dsw-alias-bg-mask-1', '0,0,0', 0.5],
          ['--dsw-alias-bg-mask-2', '0,0,0', 0.2],
          ['--dsw-alias-bg-mask-3', '0,0,0', 0.48],
          ['--dsw-alias-bg-mask-photo', '0,0,0', 0.88],
          ['--dsw-alias-bg-mask-drop', '39,39,48', 0.7],
        ]
        : [
          ['--dsw-alias-bg-mask-1', '0,0,0', 0.24],
          ['--dsw-alias-bg-mask-2', '0,0,0', 0.12],
          ['--dsw-alias-bg-mask-3', '0,0,0', 0.48],
          ['--dsw-alias-bg-mask-photo', '0,0,0', 0.88],
          ['--dsw-alias-bg-mask-drop', '255,255,255', 0.7],
        ];
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const a = Math.round(Math.min(1, row[2] * k) * 1000) / 1000;
        t[row[0]] = 'rgba(' + row[1] + ',' + a + ')';
      }
      return t;
    }


























    function zrLiftInk(fg, bg, min) {
      const hsl = hexHsl(fg);
      const bgLum = zrHexLum(bg);
      if (!hsl || bgLum === null) return null;
      const towardWhite = bgLum < 0.2;




      let lo = towardWhite ? hsl[2] : 0;
      let hi = towardWhite ? 1 : hsl[2];
      let best = null;
      for (let i = 0; i < 26; i++) {
        const mid = (lo + hi) / 2;
        const c = hslHex(hsl[0], hsl[1], mid);
        if (zrContrast(c, bg) >= min) {
          best = c;
          if (towardWhite) hi = mid; else lo = mid;
        } else if (towardWhite) lo = mid; else hi = mid;
      }
      return best || (towardWhite ? '#ffffff' : '#000000');
    }





    function zrEnsureInk(t, fgKey, bgKey, min, keepHue) {
      const bg = t[bgKey], fg = t[fgKey];
      if (!bg || !fg) return false;
      const r = zrContrast(fg, bg);
      if (r !== null && r >= min) return false;
      const primary = t['--dsw-alias-label-primary'];
      const primaryOk = primary ? (zrContrast(primary, bg) || 0) >= min : false;
      if (!keepHue && primaryOk) { t[fgKey] = primary; return true; }
      const lifted = zrLiftInk(fg, bg, min);
      if (lifted) { t[fgKey] = lifted; return true; }
      if (primaryOk) { t[fgKey] = primary; return true; }
      return false;
    }






    function zrEnsureKeycap(t, min) {
      const label = t['--dsw-alias-tooltip-label'];
      const key = t['--dsw-alias-tooltip-key-bg'];
      const bg = t['--dsw-alias-tooltip-bg'];
      if (!label || !key) return false;
      const r = zrContrast(label, key);
      if (r !== null && r >= min) return false;
      const labelLum = zrHexLum(label), keyLum = zrHexLum(key);
      if (labelLum === null || keyLum === null) return false;
      const away = labelLum > keyLum ? '#000000' : '#ffffff';
      for (let w = 0.08; w <= 0.6; w += 0.04) {
        const c = zrMixHex(away, key, w);
        if ((zrContrast(label, c) || 0) >= min) { t['--dsw-alias-tooltip-key-bg'] = c; return true; }
      }
      t['--dsw-alias-tooltip-key-bg'] = zrMixHex(away, bg || key, 0.5);
      return true;
    }





    function zrNormalizeInverseSurfaces(t) {
      if (!t || typeof t !== 'object') return t;
      const min = 4.5;
      zrEnsureInk(t, '--dsw-alias-tooltip-label', '--dsw-alias-tooltip-bg', min, false);
      zrEnsureKeycap(t, min);
      zrEnsureInk(t, '--dsw-alias-toast-label', '--dsw-alias-toast-bg', min, false);
      zrEnsureInk(t, '--dsw-alias-toast-action', '--dsw-alias-toast-bg', min, true);
      return t;
    }



















    function zrNormalizeHovercardInk(t) {
      if (!t || typeof t !== 'object') return t;
      if (!t['--dsw-alias-hovercard-bg']) return t;
      const TARGET = { primary: 4.5, secondary: 5.5, tertiary: 4.6 };
      for (const level of ['primary', 'secondary', 'tertiary']) {
        zrEnsureInk(t, '--dsw-alias-hovercard-label-' + level, '--dsw-alias-hovercard-bg', TARGET[level], true);
      }
      return t;
    }


    function zrHexLum(hex) {
      const c = parseHexColor(hex);
      if (!c) return null;
      return 0.2126 * zrLin(c[0]) + 0.7152 * zrLin(c[1]) + 0.0722 * zrLin(c[2]);
    }


    function zrRatio(a, b) { return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }


    function zrContrast(a, b) {
      const la = zrHexLum(a), lb = zrHexLum(b);
      if (la === null || lb === null) return null;
      return zrRatio(la, lb);
    }





















    function zrTempTag(tk) {
      if (!tk || typeof tk !== 'object') return '';
      const hsl = hexHsl(String(tk['--dsw-alias-brand-primary'] || ''));
      if (!hsl) return '';
      const [h, s] = hsl;
      if (s < 0.12) return 'neutral';
      return h < 90 || h >= 300 ? 'warm' : 'cool';
    }


    function hexHsl(hex) {
      const m = String(hex || '').match(/^#([0-9a-fA-F]{6})$/);
      if (!m) return null;
      const [r, g, b] = [0, 2, 4].map(function (i) { return parseInt(m[1].slice(i, i + 2), 16) / 255; });
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const l = (mx + mn) / 2;
      if (mx === mn) return [0, 0, l];
      const d = mx - mn;
      const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      let h;
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      return [(h * 60) % 360, s, l];
    }


    function hslHex(h, s, l) {
      const k = function (n) {
        const m = (n + h / 30) % 12;
        const a = s * Math.min(l, 1 - l);
        const v = l - a * Math.max(-1, Math.min(m - 3, Math.min(9 - m, 1)));
        return Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
      };
      return '#' + k(0) + k(8) + k(4);
    }

















    const ZR_ASSET_MANIFEST = {
      "bg/bg-absolutely.webp": "bg/bg-absolutely-669efc93a82a.webp",
      "bg/bg-beacon.webp": "bg/bg-beacon-560378422d1a.webp",
      "bg/bg-crt.webp": "bg/bg-crt-3f1e5638fbfb.webp",
      "bg/bg-dash.svg": "bg/bg-dash-dc442e64f3a0.svg",
      "bg/bg-knot.webp": "bg/bg-knot-a3bdf29aff06.webp",
      "bg/bg-manuscript.webp": "bg/bg-manuscript-ace842998e78.webp",
      "bg/bg-miami.webp": "bg/bg-miami-16f8e61f46fa.webp",
      "bg/bg-phosphor.webp": "bg/bg-phosphor-31ee773503fd.webp",
      "bg/bg-rose.webp": "bg/bg-rose-abbe7d6211aa.webp",
      "bg/bg-soft-absolutely.webp": "bg/bg-soft-absolutely-b73d5a642acd.webp",
      "bg/bg-soft-beacon.webp": "bg/bg-soft-beacon-090358509c6b.webp",
      "bg/bg-soft-crt.webp": "bg/bg-soft-crt-149d19b01b3c.webp",
      "bg/bg-soft-dash.svg": "bg/bg-soft-dash-e1a6fa98d886.svg",
      "bg/bg-soft-knot.webp": "bg/bg-soft-knot-3f7cb5fbd595.webp",
      "bg/bg-soft-manuscript.webp": "bg/bg-soft-manuscript-728c0c725209.webp",
      "bg/bg-soft-miami.webp": "bg/bg-soft-miami-efbc46c7e0f6.webp",
      "bg/bg-soft-phosphor.webp": "bg/bg-soft-phosphor-f9de9f712b75.webp",
      "bg/bg-soft-rose.webp": "bg/bg-soft-rose-1b337021a87a.webp",
      "bg/bg-soft-tide.webp": "bg/bg-soft-tide-5ee7488e55d5.webp",
      "bg/bg-soft-vintage-paper.webp": "bg/bg-soft-vintage-paper-134fbe1cdb1e.webp",
      "bg/bg-soft-zhuoer.webp": "bg/bg-soft-zhuoer-fadaf6e96856.webp",
      "bg/bg-tide.webp": "bg/bg-tide-00a8ad3e2cdc.webp",
      "bg/bg-vintage-paper.webp": "bg/bg-vintage-paper-66e4907142ab.webp",
      "bg/bg-zhuoer.webp": "bg/bg-zhuoer-b84a9d307aee.webp",
      "logo/zhuoer.svg": "logo/zhuoer-ae42dcbc95f3.svg"
    };
const THEMES = {"zhuoer":{"dark":{"--dsw-alias-bg-base":"#0e1015","--dsw-alias-bg-layer-1":"#13151a","--dsw-alias-bg-layer-2":"#17191e","--dsw-alias-bg-layer-3":"#1a1c21","--dsw-alias-bg-layer-4":"#1e1f24","--dsw-alias-bg-overlay":"#1c1e23","--dsw-alias-bg-skeleton":"#181a1f","--dsw-alias-bg-module-platform":"#181a1f","--dsw-alias-bg-mask-drop":"#0b0d11","--dsw-alias-label-primary":"#bcbcc0","--dsw-alias-label-primary-dimmed":"#f0f0f2","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#f0f0f2","--dsw-alias-label-secondary":"#8b8b94","--dsw-alias-label-tertiary":"#83838b","--dsw-alias-label-caption":"#7f7f87","--dsw-alias-label-dimmed":"#7f7f88","--dsw-alias-label-error":"#ef4444","--dsw-alias-brand-primary":"#d13c3c","--dsw-alias-brand-primary-invert":"#ff5c5c","--dsw-alias-brand-text":"#d13c3c","--dsw-alias-link":"#d13c3c","--dsw-alias-border-l1":"#1f2126","--dsw-alias-border-l2":"#26282d","--dsw-alias-border-l3":"#2d2f34","--dsw-alias-border-l4":"#38393e","--dsw-alias-interactive-bg-hover":"#1a1c21","--dsw-alias-interactive-bg-hover-solid":"#1e1f24","--dsw-alias-interactive-bg-active":"#212328","--dsw-alias-interactive-bg-hover-accent":"#29161a","--dsw-alias-interactive-bg-hover-danger":"#2e171c","--dsw-alias-button-primary-fill":"#d13c3c","--dsw-alias-button-primary-hover":"#ff5c5c","--dsw-alias-button-primary-dimmed":"#2d171b","--dsw-alias-button-elevated-fill":"#17191e","--dsw-alias-button-floating-fill":"#1c1e23","--dsw-alias-button-floating-hover":"#212328","--dsw-alias-button-contrast-fill":"#f4f4f5","--dsw-alias-button-ghost-active-fill":"#1c1e23","--dsw-alias-button-ghost-active-hover":"#212328","--dsw-alias-button-ghost-active-border":"#2a2c30","--dsw-alias-state-error-primary":"#ef4444","--dsw-alias-state-error-secondary":"#37191d","--dsw-alias-state-success-primary":"#3fb950","--dsw-alias-state-warn-primary":"#f59e0b","--dsw-alias-state-warn-label":"#f59e0b","--dsw-alias-markdown-code-block":"#17191e","--dsw-alias-markdown-code-block-banner":"#1c1e23","--dsw-alias-markdown-citation":"#181a1f","--dsw-alias-markdown-placeholder":"#1a1c21","--dsw-alias-markdown-tag":"#1e1f24","--dsw-alias-markdown-code-segment-selected":"#1c1e23","--dsw-alias-markdown-code-segment-unselected":"#15171c","--dsw-alias-scrollbar-bg-l1":"#1c1e23","--dsw-alias-scrollbar-bg-l2":"#23252a","--dsw-alias-scrollbar-hover-l1":"#26282d","--dsw-alias-scrollbar-hover-l2":"#2d2f34","--dsw-alias-switch-thumb":"#6e6f73","--dsw-alias-toast-bg":"#23252a","--dsw-alias-toast-label":"#bcbcc0","--dsw-alias-tooltip-bg":"#26282d","--dsw-alias-menu-group-header-fill":"#17191e","--dsw-menu-surface-fill":"#1a1c21","--dsw-specific-sidebar-fill":"#15171c","--dsw-specific-sidebar-nav-item-active":"#1f2126","--dsw-specific-bubble":"#17191e","--dsw-specific-input-major":"#181a1f","--dsw-specific-menu":"#1a1c21","--dsw-specific-selector":"#181a1f","--dsw-specific-tip":"#17191e","--dsw-alias-file-diff-added-bg":"#14241c","--dsw-alias-file-diff-deleted-bg":"#29161b","--dsw-alias-code-diff-added":"#172e20","--dsw-alias-code-diff-deleted":"#37191d","--dsw-font-markdown-base-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(28, 18, 18, 0.20), 0 4px 16px rgba(28, 18, 18, 0.30)","--dsw-elevation-panel":"0 0 0 .5px rgba(28, 18, 18, 0.20), 0 12px 32px rgba(28, 18, 18, 0.40)","--dsw-elevation-prominent":"0 0 0 .5px rgba(28, 18, 18, 0.20), 0 24px 48px rgba(28, 18, 18, 0.50)","--dsw-alias-markdown-inline-code":"#1e1f24","--dsw-alias-json-tree-hover":"#1a1c21","--dsw-alias-json-tree-property":"#8b8b94","--dsw-alias-json-tree-punctuation":"#72727b","--dsw-alias-json-tree-number":"#d13c3c","--dsw-alias-json-tree-keyword":"#d13c3c","--dsw-alias-json-tree-icon":"#72727b","--dsw-alias-state-idle-primary":"#72727b","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#d95d5d","--dsw-alias-state-warn-secondary":"#f59e0b","--dsw-alias-state-warn-tertiary":"#f59e0b","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#d13c3c","--dsw-alias-border-inverted":"#1f2126","--dsw-alias-border-inverted2":"#1f2126","--dsw-alias-card-fill":"#13151a","--dsw-alias-card-tile-fill":"#17191e","--dsw-alias-settings-card-fill":"#13151a","--dsw-alias-settings-card-stroke":"#26282d","--dsw-alias-onboarding-card-fill":"#13151a","--dsw-alias-label-document-preview":"#8b8b94","--dsw-alias-label-primary-bluish":"#bcbcc0","--dsw-alias-label-shimmer":"#72727b","--dsw-alias-label-deep-diving-shimmer":"#72727b","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#bcbcc0","--dsw-alias-hovercard-label-secondary":"#8b8b94","--dsw-alias-hovercard-label-tertiary":"#72727b","--dsw-alias-hovercard-state-error":"#ef4444","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#0b0d11","--dsw-alias-bg-mask-2":"#0b0d11","--dsw-alias-bg-mask-3":"#0b0d11","--dsw-alias-bg-mask-photo":"#0b0d11","--dsw-alias-bg-document-selection":"#29161a","--dsw-alias-button-info-fill":"#da6161","--dsw-alias-button-info-hover":"#ff5c5c","--dsw-alias-button-tool-bar-fill":"#1c1e23","--dsw-alias-button-tool-bar-fill-invisible":"#0b0d11","--dsw-alias-button-tool-bar-hover":"#212328","--dsw-alias-chart-tools":"#72727b","--dsw-alias-chart-messages":"#8b8b94","--dsw-alias-chart-system":"#d13c3c","--dsw-alias-illustration-surface":"#17191e","--dsw-alias-illustration-shadow":"#26282d","--dsw-alias-illustration-backing":"#1a1c21","--dsw-alias-trajectory-accent":"#d13c3c","--dsw-alias-menu-icon":"#8b8b94","--dsw-alias-tooltip-label":"#ffffff","--dsw-alias-tooltip-key-bg":"#1a1c21","--dsw-alias-toast-action":"#d13c3c","--dsw-alias-onboarding-accent":"#d13c3c","--dsw-alias-onboarding-checkbox-border":"#2d2f34","--dsw-alias-turn-trigger-bg":"#1a1c21","--dsw-alias-turn-trigger-bg-hover":"#1e1f24","--dsw-alias-file-diff-added-gutter":"#14241c","--dsw-alias-file-diff-deleted-gutter":"#29161b","--dsw-alias-file-diff-added-marker":"#172e20","--dsw-alias-file-diff-deleted-marker":"#37191d","--dsw-alias-bg-document-preview":"#17191e","--dsw-alias-bg-multi-select":"#1a1c21","--dsw-alias-border-l2-darkmode-thin":"#1f2125","--dsw-alias-card-fill-hover":"#1e2027","--dsw-alias-hovercard-bg":"#1f2126","--dsw-alias-illustration-background":"#13151a","--dsw-alias-illustration-detail":"#8b8b94","--dsw-alias-illustration-inset":"#1a1c21","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#72727b","--dsw-alias-onboarding-secondary-fill":"#17191e","--dsw-alias-state-business-tertiary":"#e38686","--dsw-specific-bubble-highlight":"#24272f","--dsw-specific-file-upload-track":"#17191e","--dsw-specific-guide-hero":"#13151a","--dsw-specific-login-input":"#17191e","--dsw-specific-sidebar-glass-fill":"#1c1e25","--dsw-specific-sidebar-glass-hover":"#181a1f","--dsw-specific-sidebar-glass-collapsed-fill":"#191c22","--dsw-specific-sidebar-glass-collapsed-hover":"#181a1f","--dsw-specific-sidebar-nav-item-active-accent":"#d13c3c","--dsw-specific-sidebar-right-flash":"#b02a2a","--dsw-specific-sidebar-tint":"#15171c","--dsw-specific-sidebar-wash-top":"#15171c","--dsw-specific-sidebar-wash-top-clear":"#15171c","--dsw-specific-sidebar-wash-bottom":"#15171c","--dsw-specific-sidebar-wash-bottom-clear":"#15171c","--dsw-alias-brand-primary-new-colorprimary-new-color":"#d13c3c","--dsw-linear-gradient-think":"linear-gradient(180deg, #0e1015 20.19%, #0e101500 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #17191e 20.19%, #17191e00 100%)"},"light":{"--dsw-alias-bg-base":"#f4f1ec","--dsw-alias-bg-layer-1":"#f0ede8","--dsw-alias-bg-layer-2":"#efece7","--dsw-alias-bg-layer-3":"#edeae5","--dsw-alias-bg-layer-4":"#ebe8e3","--dsw-alias-bg-overlay":"#edeae5","--dsw-alias-bg-skeleton":"#edeae5","--dsw-alias-bg-module-platform":"#efece7","--dsw-alias-bg-mask-drop":"#c3c1bd","--dsw-alias-label-primary":"#403c35","--dsw-alias-label-primary-dimmed":"#211e1a","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#211e1a","--dsw-alias-label-secondary":"#666159","--dsw-alias-label-tertiary":"#6e6963","--dsw-alias-label-caption":"#726e67","--dsw-alias-label-dimmed":"#6f6b63","--dsw-alias-label-error":"#cf2121","--dsw-alias-brand-primary":"#bd4531","--dsw-alias-brand-primary-invert":"#bd4531","--dsw-alias-brand-text":"#bd4531","--dsw-alias-link":"#bd4531","--dsw-alias-border-l1":"#e6e3dd","--dsw-alias-border-l2":"#e0ddd8","--dsw-alias-border-l3":"#dbd8d2","--dsw-alias-border-l4":"#d4d0cb","--dsw-alias-interactive-bg-hover":"#edeae5","--dsw-alias-interactive-bg-hover-solid":"#e9e6e1","--dsw-alias-interactive-bg-active":"#e7e4df","--dsw-alias-interactive-bg-hover-accent":"#efe0d9","--dsw-alias-interactive-bg-hover-danger":"#f2ddd8","--dsw-alias-button-primary-fill":"#bd4531","--dsw-alias-button-primary-hover":"#bd4531","--dsw-alias-button-primary-dimmed":"#eddcd6","--dsw-alias-button-elevated-fill":"#f0ede8","--dsw-alias-button-floating-fill":"#efece7","--dsw-alias-button-floating-hover":"#e9e6e1","--dsw-alias-button-contrast-fill":"#5b5750","--dsw-alias-button-ghost-active-fill":"#ebe8e3","--dsw-alias-button-ghost-active-hover":"#e7e4df","--dsw-alias-button-ghost-active-border":"#dedbd6","--dsw-alias-state-error-primary":"#cf2121","--dsw-alias-state-error-secondary":"#f1d9d4","--dsw-alias-state-success-primary":"#267030","--dsw-alias-state-warn-primary":"#92400e","--dsw-alias-state-warn-label":"#92400e","--dsw-alias-markdown-code-block":"#efece7","--dsw-alias-markdown-code-block-banner":"#edeae5","--dsw-alias-markdown-citation":"#efece7","--dsw-alias-markdown-placeholder":"#edeae5","--dsw-alias-markdown-tag":"#ebe8e3","--dsw-alias-markdown-code-segment-selected":"#edeae5","--dsw-alias-markdown-code-segment-unselected":"#f0ede8","--dsw-alias-scrollbar-bg-l1":"#ebe8e3","--dsw-alias-scrollbar-bg-l2":"#e6e3dd","--dsw-alias-scrollbar-hover-l1":"#e2dfda","--dsw-alias-scrollbar-hover-l2":"#ddd9d4","--dsw-alias-switch-thumb":"#ffffff","--dsw-alias-toast-bg":"#5b5750","--dsw-alias-toast-label":"#f4f1ec","--dsw-alias-tooltip-bg":"#605d56","--dsw-alias-menu-group-header-fill":"#efece7","--dsw-menu-surface-fill":"#efece7","--dsw-specific-sidebar-fill":"#efece7","--dsw-specific-sidebar-nav-item-active":"#e9e6e1","--dsw-specific-bubble":"#efece7","--dsw-specific-input-major":"#efece7","--dsw-specific-menu":"#efece7","--dsw-specific-selector":"#efece7","--dsw-specific-tip":"#efece7","--dsw-alias-file-diff-added-bg":"#e6ede0","--dsw-alias-file-diff-deleted-bg":"#f2e1dc","--dsw-alias-code-diff-added":"#deead9","--dsw-alias-code-diff-deleted":"#f1d9d4","--dsw-font-markdown-base-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(40, 28, 26, 0.15), 0 4px 14px rgba(40, 28, 26, 0.07)","--dsw-elevation-panel":"0 0 0 .5px rgba(40, 28, 26, 0.15), 0 12px 30px rgba(40, 28, 26, 0.09)","--dsw-elevation-prominent":"0 0 0 .5px rgba(40, 28, 26, 0.15), 0 24px 50px rgba(40, 28, 26, 0.11)","--dsw-alias-markdown-inline-code":"#ebe8e3","--dsw-alias-json-tree-hover":"#edeae5","--dsw-alias-json-tree-property":"#6e6960","--dsw-alias-json-tree-punctuation":"#908b83","--dsw-alias-json-tree-number":"#bd4531","--dsw-alias-json-tree-keyword":"#bd4531","--dsw-alias-json-tree-icon":"#908b83","--dsw-alias-state-idle-primary":"#908b83","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#ab3e2c","--dsw-alias-state-warn-secondary":"#92400e","--dsw-alias-state-warn-tertiary":"#92400e","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#bd4531","--dsw-alias-border-inverted":"#e6e3dd","--dsw-alias-border-inverted2":"#e6e3dd","--dsw-alias-card-fill":"#f0ede8","--dsw-alias-card-tile-fill":"#efece7","--dsw-alias-settings-card-fill":"#f0ede8","--dsw-alias-settings-card-stroke":"#e0ddd8","--dsw-alias-onboarding-card-fill":"#f0ede8","--dsw-alias-label-document-preview":"#6e6960","--dsw-alias-label-primary-bluish":"#403c35","--dsw-alias-label-shimmer":"#908b83","--dsw-alias-label-deep-diving-shimmer":"#908b83","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#403c35","--dsw-alias-hovercard-label-secondary":"#6e6960","--dsw-alias-hovercard-label-tertiary":"#908b83","--dsw-alias-hovercard-state-error":"#dc2626","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#c3c1bd","--dsw-alias-bg-mask-2":"#c3c1bd","--dsw-alias-bg-mask-3":"#c3c1bd","--dsw-alias-bg-mask-photo":"#c3c1bd","--dsw-alias-bg-document-selection":"#efe0d9","--dsw-alias-button-info-fill":"#a63d2b","--dsw-alias-button-info-hover":"#bd4531","--dsw-alias-button-tool-bar-fill":"#efece7","--dsw-alias-button-tool-bar-fill-invisible":"#c3c1bd","--dsw-alias-button-tool-bar-hover":"#e9e6e1","--dsw-alias-chart-tools":"#908b83","--dsw-alias-chart-messages":"#6e6960","--dsw-alias-chart-system":"#bd4531","--dsw-alias-illustration-surface":"#efece7","--dsw-alias-illustration-shadow":"#e0ddd8","--dsw-alias-illustration-backing":"#edeae5","--dsw-alias-trajectory-accent":"#bd4531","--dsw-alias-menu-icon":"#6e6960","--dsw-alias-tooltip-label":"#ffffff","--dsw-alias-tooltip-key-bg":"#edeae5","--dsw-alias-toast-action":"#bd4531","--dsw-alias-onboarding-accent":"#bd4531","--dsw-alias-onboarding-checkbox-border":"#dbd8d2","--dsw-alias-turn-trigger-bg":"#edeae5","--dsw-alias-turn-trigger-bg-hover":"#e9e6e1","--dsw-alias-file-diff-added-gutter":"#e6ede0","--dsw-alias-file-diff-deleted-gutter":"#f2e1dc","--dsw-alias-file-diff-added-marker":"#deead9","--dsw-alias-file-diff-deleted-marker":"#f1d9d4","--dsw-alias-bg-document-preview":"#efece7","--dsw-alias-bg-multi-select":"#edeae5","--dsw-alias-border-l2-darkmode-thin":"#d9d6cf","--dsw-alias-card-fill-hover":"#f5f3f0","--dsw-alias-hovercard-bg":"#ebe8e3","--dsw-alias-illustration-background":"#f0ede8","--dsw-alias-illustration-detail":"#6e6960","--dsw-alias-illustration-inset":"#edeae5","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#908b83","--dsw-alias-onboarding-secondary-fill":"#efece7","--dsw-alias-state-business-tertiary":"#da7f70","--dsw-specific-bubble-highlight":"#fbfaf9","--dsw-specific-file-upload-track":"#efece7","--dsw-specific-guide-hero":"#f0ede8","--dsw-specific-login-input":"#efece7","--dsw-specific-sidebar-glass-fill":"#f5f3f0","--dsw-specific-sidebar-glass-hover":"#edeae5","--dsw-specific-sidebar-glass-collapsed-fill":"#f3f1ed","--dsw-specific-sidebar-glass-collapsed-hover":"#edeae5","--dsw-specific-sidebar-nav-item-active-accent":"#bd4531","--dsw-specific-sidebar-right-flash":"#953627","--dsw-specific-sidebar-tint":"#efece7","--dsw-specific-sidebar-wash-top":"#efece7","--dsw-specific-sidebar-wash-top-clear":"#efece7","--dsw-specific-sidebar-wash-bottom":"#efece7","--dsw-specific-sidebar-wash-bottom-clear":"#efece7","--dsw-alias-brand-primary-new-colorprimary-new-color":"#bd4531","--dsw-linear-gradient-think":"linear-gradient(180deg, #f4f1ec 20.19%, #f4f1ec00 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #efece7 20.19%, #efece700 100%)"},"label":"@theme.zhuoer"},"absolutely":{"dark":{"--dsw-alias-bg-base":"#1b1b1a","--dsw-alias-bg-layer-1":"#212120","--dsw-alias-bg-layer-2":"#252523","--dsw-alias-bg-layer-3":"#292927","--dsw-alias-bg-layer-4":"#2c2c2b","--dsw-alias-bg-overlay":"#2b2b29","--dsw-alias-bg-skeleton":"#272725","--dsw-alias-bg-module-platform":"#272725","--dsw-alias-bg-mask-drop":"#161615","--dsw-alias-label-primary":"#ddddd7","--dsw-alias-label-primary-dimmed":"#e8e8e2","--dsw-alias-label-primary-foreground":"#241f1b","--dsw-alias-label-primary-inverted":"#e8e8e2","--dsw-alias-label-secondary":"#a09f98","--dsw-alias-label-tertiary":"#8a8a84","--dsw-alias-label-caption":"#93928b","--dsw-alias-label-dimmed":"#878681","--dsw-alias-label-error":"#df6767","--dsw-alias-brand-primary":"#d97757","--dsw-alias-brand-primary-invert":"#d97757","--dsw-alias-brand-text":"#d97757","--dsw-alias-link":"#d97757","--dsw-alias-border-l1":"#2e2e2d","--dsw-alias-border-l2":"#363634","--dsw-alias-border-l3":"#3e3e3c","--dsw-alias-border-l4":"#4a4a47","--dsw-alias-interactive-bg-hover":"#292927","--dsw-alias-interactive-bg-hover-solid":"#2c2c2b","--dsw-alias-interactive-bg-active":"#30302f","--dsw-alias-interactive-bg-hover-accent":"#362823","--dsw-alias-interactive-bg-hover-danger":"#351e1d","--dsw-alias-button-primary-fill":"#d97757","--dsw-alias-button-primary-hover":"#e68b6b","--dsw-alias-button-primary-dimmed":"#392a24","--dsw-alias-button-elevated-fill":"#252523","--dsw-alias-button-floating-fill":"#2b2b29","--dsw-alias-button-floating-hover":"#30302f","--dsw-alias-button-contrast-fill":"#f3f3ee","--dsw-alias-button-ghost-active-fill":"#2b2b29","--dsw-alias-button-ghost-active-hover":"#30302f","--dsw-alias-button-ghost-active-border":"#3a3a38","--dsw-alias-state-error-primary":"#df6767","--dsw-alias-state-error-secondary":"#3c1f1e","--dsw-alias-state-success-primary":"#3fb950","--dsw-alias-state-warn-primary":"#f59e0b","--dsw-alias-state-warn-label":"#f59e0b","--dsw-alias-markdown-code-block":"#252523","--dsw-alias-markdown-code-block-banner":"#2b2b29","--dsw-alias-markdown-citation":"#272725","--dsw-alias-markdown-placeholder":"#292927","--dsw-alias-markdown-tag":"#2c2c2b","--dsw-alias-markdown-code-segment-selected":"#2b2b29","--dsw-alias-markdown-code-segment-unselected":"#232322","--dsw-alias-scrollbar-bg-l1":"#2b2b29","--dsw-alias-scrollbar-bg-l2":"#323231","--dsw-alias-scrollbar-hover-l1":"#363634","--dsw-alias-scrollbar-hover-l2":"#3e3e3c","--dsw-alias-switch-thumb":"#868682","--dsw-alias-toast-bg":"#323231","--dsw-alias-toast-label":"#ddddd7","--dsw-alias-tooltip-bg":"#363634","--dsw-alias-menu-group-header-fill":"#252523","--dsw-menu-surface-fill":"#292927","--dsw-specific-sidebar-fill":"#232322","--dsw-specific-sidebar-nav-item-active":"#2e2e2d","--dsw-specific-bubble":"#252523","--dsw-specific-input-major":"#272725","--dsw-specific-menu":"#292927","--dsw-specific-selector":"#272725","--dsw-specific-tip":"#252523","--dsw-alias-file-diff-added-bg":"#1f2e20","--dsw-alias-file-diff-deleted-bg":"#311d1d","--dsw-alias-code-diff-added":"#213724","--dsw-alias-code-diff-deleted":"#3c1f1e","--dsw-font-markdown-base-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(28, 20, 18, 0.20), 0 4px 16px rgba(28, 20, 18, 0.30)","--dsw-elevation-panel":"0 0 0 .5px rgba(28, 20, 18, 0.20), 0 12px 32px rgba(28, 20, 18, 0.40)","--dsw-elevation-prominent":"0 0 0 .5px rgba(28, 20, 18, 0.20), 0 24px 48px rgba(28, 20, 18, 0.50)","--dsw-alias-markdown-inline-code":"#2c2c2b","--dsw-alias-json-tree-hover":"#292927","--dsw-alias-json-tree-property":"#a09f98","--dsw-alias-json-tree-punctuation":"#85857f","--dsw-alias-json-tree-number":"#d97757","--dsw-alias-json-tree-keyword":"#d97757","--dsw-alias-json-tree-icon":"#85857f","--dsw-alias-state-idle-primary":"#85857f","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#d97757","--dsw-alias-state-warn-secondary":"#f59e0b","--dsw-alias-state-warn-tertiary":"#f59e0b","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#d97757","--dsw-alias-border-inverted":"#2e2e2d","--dsw-alias-border-inverted2":"#2e2e2d","--dsw-alias-card-fill":"#212120","--dsw-alias-card-tile-fill":"#252523","--dsw-alias-settings-card-fill":"#212120","--dsw-alias-settings-card-stroke":"#363634","--dsw-alias-onboarding-card-fill":"#212120","--dsw-alias-label-document-preview":"#a09f98","--dsw-alias-label-primary-bluish":"#ddddd7","--dsw-alias-label-shimmer":"#85857f","--dsw-alias-label-deep-diving-shimmer":"#85857f","--dsw-alias-label-on-color":"#241f1b","--dsw-alias-hovercard-label-primary":"#ddddd7","--dsw-alias-hovercard-label-secondary":"#a09f98","--dsw-alias-hovercard-label-tertiary":"#85857f","--dsw-alias-hovercard-state-error":"#d32f2f","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#161615","--dsw-alias-bg-mask-2":"#161615","--dsw-alias-bg-mask-3":"#161615","--dsw-alias-bg-mask-photo":"#161615","--dsw-alias-bg-document-selection":"#362823","--dsw-alias-button-info-fill":"#d97757","--dsw-alias-button-info-hover":"#d97757","--dsw-alias-button-tool-bar-fill":"#2b2b29","--dsw-alias-button-tool-bar-fill-invisible":"#161615","--dsw-alias-button-tool-bar-hover":"#30302f","--dsw-alias-chart-tools":"#85857f","--dsw-alias-chart-messages":"#a09f98","--dsw-alias-chart-system":"#d97757","--dsw-alias-illustration-surface":"#252523","--dsw-alias-illustration-shadow":"#363634","--dsw-alias-illustration-backing":"#292927","--dsw-alias-trajectory-accent":"#d97757","--dsw-alias-menu-icon":"#a09f98","--dsw-alias-tooltip-label":"#241f1b","--dsw-alias-tooltip-key-bg":"#292927","--dsw-alias-toast-action":"#d97757","--dsw-alias-onboarding-accent":"#d97757","--dsw-alias-onboarding-checkbox-border":"#3e3e3c","--dsw-alias-turn-trigger-bg":"#292927","--dsw-alias-turn-trigger-bg-hover":"#2c2c2b","--dsw-alias-file-diff-added-gutter":"#1f2e20","--dsw-alias-file-diff-deleted-gutter":"#311d1d","--dsw-alias-file-diff-added-marker":"#213724","--dsw-alias-file-diff-deleted-marker":"#3c1f1e","--dsw-alias-bg-document-preview":"#252523","--dsw-alias-bg-multi-select":"#292927","--dsw-alias-border-l2-darkmode-thin":"#2e2e2c","--dsw-alias-card-fill-hover":"#2d2d2a","--dsw-alias-hovercard-bg":"#2e2e2d","--dsw-alias-illustration-background":"#212120","--dsw-alias-illustration-detail":"#a09f98","--dsw-alias-illustration-inset":"#292927","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#85857f","--dsw-alias-onboarding-secondary-fill":"#252523","--dsw-alias-state-business-tertiary":"#eab4a2","--dsw-specific-bubble-highlight":"#353532","--dsw-specific-file-upload-track":"#252523","--dsw-specific-guide-hero":"#212120","--dsw-specific-login-input":"#252523","--dsw-specific-sidebar-glass-fill":"#2b2b2a","--dsw-specific-sidebar-glass-hover":"#272725","--dsw-specific-sidebar-glass-collapsed-fill":"#282827","--dsw-specific-sidebar-glass-collapsed-hover":"#272725","--dsw-specific-sidebar-nav-item-active-accent":"#d97757","--dsw-specific-sidebar-right-flash":"#ce562f","--dsw-specific-sidebar-tint":"#232322","--dsw-specific-sidebar-wash-top":"#232322","--dsw-specific-sidebar-wash-top-clear":"#232322","--dsw-specific-sidebar-wash-bottom":"#232322","--dsw-specific-sidebar-wash-bottom-clear":"#232322","--dsw-alias-brand-primary-new-colorprimary-new-color":"#d97757","--dsw-linear-gradient-think":"linear-gradient(180deg, #1b1b1a 20.19%, #1b1b1a00 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #252523 20.19%, #25252300 100%)"},"light":{"--dsw-alias-bg-base":"#f7f6f5","--dsw-alias-bg-layer-1":"#f3f2f1","--dsw-alias-bg-layer-2":"#f1f0ef","--dsw-alias-bg-layer-3":"#efeeed","--dsw-alias-bg-layer-4":"#edeceb","--dsw-alias-bg-overlay":"#efeeed","--dsw-alias-bg-skeleton":"#efeeed","--dsw-alias-bg-module-platform":"#f1f0ef","--dsw-alias-bg-mask-drop":"#c6c5c4","--dsw-alias-label-primary":"#353531","--dsw-alias-label-primary-dimmed":"#20201e","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#20201e","--dsw-alias-label-secondary":"#5e5e58","--dsw-alias-label-tertiary":"#6f6f6b","--dsw-alias-label-caption":"#70706b","--dsw-alias-label-dimmed":"#706f6b","--dsw-alias-label-error":"#d32222","--dsw-alias-brand-primary":"#a5654b","--dsw-alias-brand-primary-invert":"#cc7d5d","--dsw-alias-brand-text":"#a5654b","--dsw-alias-link":"#a5654b","--dsw-alias-border-l1":"#e7e7e5","--dsw-alias-border-l2":"#e2e1df","--dsw-alias-border-l3":"#dcdbda","--dsw-alias-border-l4":"#d4d3d2","--dsw-alias-interactive-bg-hover":"#efeeed","--dsw-alias-interactive-bg-hover-solid":"#ebeae9","--dsw-alias-interactive-bg-active":"#e9e8e7","--dsw-alias-interactive-bg-hover-accent":"#efe8e4","--dsw-alias-interactive-bg-hover-danger":"#f4e1e0","--dsw-alias-button-primary-fill":"#a5654b","--dsw-alias-button-primary-hover":"#995d45","--dsw-alias-button-primary-dimmed":"#ede5e1","--dsw-alias-button-elevated-fill":"#f3f2f1","--dsw-alias-button-floating-fill":"#f1f0ef","--dsw-alias-button-floating-hover":"#ebeae9","--dsw-alias-button-contrast-fill":"#52524e","--dsw-alias-button-ghost-active-fill":"#edeceb","--dsw-alias-button-ghost-active-hover":"#e9e8e7","--dsw-alias-button-ghost-active-border":"#e0dfdd","--dsw-alias-state-error-primary":"#d32222","--dsw-alias-state-error-secondary":"#f4dddc","--dsw-alias-state-success-primary":"#277331","--dsw-alias-state-warn-primary":"#92400e","--dsw-alias-state-warn-label":"#92400e","--dsw-alias-markdown-code-block":"#f1f0ef","--dsw-alias-markdown-code-block-banner":"#efeeed","--dsw-alias-markdown-citation":"#f1f0ef","--dsw-alias-markdown-placeholder":"#efeeed","--dsw-alias-markdown-tag":"#edeceb","--dsw-alias-markdown-code-segment-selected":"#efeeed","--dsw-alias-markdown-code-segment-unselected":"#f3f2f1","--dsw-alias-scrollbar-bg-l1":"#edeceb","--dsw-alias-scrollbar-bg-l2":"#e7e7e5","--dsw-alias-scrollbar-hover-l1":"#e4e3e1","--dsw-alias-scrollbar-hover-l2":"#dedddc","--dsw-alias-switch-thumb":"#ffffff","--dsw-alias-toast-bg":"#52524e","--dsw-alias-toast-label":"#f7f6f5","--dsw-alias-tooltip-bg":"#585854","--dsw-alias-menu-group-header-fill":"#f1f0ef","--dsw-menu-surface-fill":"#f1f0ef","--dsw-specific-sidebar-fill":"#f1f0ef","--dsw-specific-sidebar-nav-item-active":"#ebeae9","--dsw-specific-bubble":"#f1f0ef","--dsw-specific-input-major":"#f1f0ef","--dsw-specific-menu":"#f1f0ef","--dsw-specific-selector":"#f1f0ef","--dsw-specific-tip":"#f1f0ef","--dsw-alias-file-diff-added-bg":"#e8f1e8","--dsw-alias-file-diff-deleted-bg":"#f5e5e4","--dsw-alias-code-diff-added":"#e1efe1","--dsw-alias-code-diff-deleted":"#f4dddc","--dsw-font-markdown-base-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(40, 30, 26, 0.15), 0 4px 14px rgba(40, 30, 26, 0.07)","--dsw-elevation-panel":"0 0 0 .5px rgba(40, 30, 26, 0.15), 0 12px 30px rgba(40, 30, 26, 0.09)","--dsw-elevation-prominent":"0 0 0 .5px rgba(40, 30, 26, 0.15), 0 24px 50px rgba(40, 30, 26, 0.11)","--dsw-alias-markdown-inline-code":"#edeceb","--dsw-alias-json-tree-hover":"#efeeed","--dsw-alias-json-tree-property":"#5e5e58","--dsw-alias-json-tree-punctuation":"#84847f","--dsw-alias-json-tree-number":"#a5654b","--dsw-alias-json-tree-keyword":"#a5654b","--dsw-alias-json-tree-icon":"#84847f","--dsw-alias-state-idle-primary":"#84847f","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#8f5841","--dsw-alias-state-warn-secondary":"#92400e","--dsw-alias-state-warn-tertiary":"#92400e","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#a5654b","--dsw-alias-border-inverted":"#e7e7e5","--dsw-alias-border-inverted2":"#e7e7e5","--dsw-alias-card-fill":"#f3f2f1","--dsw-alias-card-tile-fill":"#f1f0ef","--dsw-alias-settings-card-fill":"#f3f2f1","--dsw-alias-settings-card-stroke":"#e2e1df","--dsw-alias-onboarding-card-fill":"#f3f2f1","--dsw-alias-label-document-preview":"#5e5e58","--dsw-alias-label-primary-bluish":"#353531","--dsw-alias-label-shimmer":"#84847f","--dsw-alias-label-deep-diving-shimmer":"#84847f","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#353531","--dsw-alias-hovercard-label-secondary":"#5e5e58","--dsw-alias-hovercard-label-tertiary":"#84847f","--dsw-alias-hovercard-state-error":"#dc2626","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#c6c5c4","--dsw-alias-bg-mask-2":"#c6c5c4","--dsw-alias-bg-mask-3":"#c6c5c4","--dsw-alias-bg-mask-photo":"#c6c5c4","--dsw-alias-bg-document-selection":"#efe8e4","--dsw-alias-button-info-fill":"#8d5640","--dsw-alias-button-info-hover":"#cc7d5d","--dsw-alias-button-tool-bar-fill":"#f1f0ef","--dsw-alias-button-tool-bar-fill-invisible":"#c6c5c4","--dsw-alias-button-tool-bar-hover":"#ebeae9","--dsw-alias-chart-tools":"#84847f","--dsw-alias-chart-messages":"#5e5e58","--dsw-alias-chart-system":"#a5654b","--dsw-alias-illustration-surface":"#f1f0ef","--dsw-alias-illustration-shadow":"#e2e1df","--dsw-alias-illustration-backing":"#efeeed","--dsw-alias-trajectory-accent":"#a5654b","--dsw-alias-menu-icon":"#5e5e58","--dsw-alias-tooltip-label":"#ffffff","--dsw-alias-tooltip-key-bg":"#efeeed","--dsw-alias-toast-action":"#a5654b","--dsw-alias-onboarding-accent":"#a5654b","--dsw-alias-onboarding-checkbox-border":"#dcdbda","--dsw-alias-turn-trigger-bg":"#efeeed","--dsw-alias-turn-trigger-bg-hover":"#ebeae9","--dsw-alias-file-diff-added-gutter":"#e8f1e8","--dsw-alias-file-diff-deleted-gutter":"#f5e5e4","--dsw-alias-file-diff-added-marker":"#e1efe1","--dsw-alias-file-diff-deleted-marker":"#f4dddc","--dsw-alias-bg-document-preview":"#f1f0ef","--dsw-alias-bg-multi-select":"#efeeed","--dsw-alias-border-l2-darkmode-thin":"#dbd9d7","--dsw-alias-card-fill-hover":"#f8f8f7","--dsw-alias-hovercard-bg":"#edeceb","--dsw-alias-illustration-background":"#f3f2f1","--dsw-alias-illustration-detail":"#5e5e58","--dsw-alias-illustration-inset":"#efeeed","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#84847f","--dsw-alias-onboarding-secondary-fill":"#f1f0ef","--dsw-alias-state-business-tertiary":"#c79884","--dsw-specific-bubble-highlight":"#fafafa","--dsw-specific-file-upload-track":"#f1f0ef","--dsw-specific-guide-hero":"#f3f2f1","--dsw-specific-login-input":"#f1f0ef","--dsw-specific-sidebar-glass-fill":"#f8f8f7","--dsw-specific-sidebar-glass-hover":"#efeeed","--dsw-specific-sidebar-glass-collapsed-fill":"#f6f5f4","--dsw-specific-sidebar-glass-collapsed-hover":"#efeeed","--dsw-specific-sidebar-nav-item-active-accent":"#a5654b","--dsw-specific-sidebar-right-flash":"#82503b","--dsw-specific-sidebar-tint":"#f1f0ef","--dsw-specific-sidebar-wash-top":"#f1f0ef","--dsw-specific-sidebar-wash-top-clear":"#f1f0ef","--dsw-specific-sidebar-wash-bottom":"#f1f0ef","--dsw-specific-sidebar-wash-bottom-clear":"#f1f0ef","--dsw-alias-brand-primary-new-colorprimary-new-color":"#a5654b","--dsw-linear-gradient-think":"linear-gradient(180deg, #f7f6f5 20.19%, #f7f6f500 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #f1f0ef 20.19%, #f1f0ef00 100%)"},"label":"@theme.absolutely"},"beacon":{"dark":{"--dsw-alias-bg-base":"#000000","--dsw-alias-bg-layer-1":"#080808","--dsw-alias-bg-layer-2":"#0d0d0d","--dsw-alias-bg-layer-3":"#121212","--dsw-alias-bg-layer-4":"#171717","--dsw-alias-bg-overlay":"#141414","--dsw-alias-bg-skeleton":"#0f0f0f","--dsw-alias-bg-module-platform":"#0f0f0f","--dsw-alias-bg-mask-drop":"#000000","--dsw-alias-label-primary":"#ffffff","--dsw-alias-label-primary-dimmed":"#ffffff","--dsw-alias-label-primary-foreground":"#000000","--dsw-alias-label-primary-inverted":"#ffffff","--dsw-alias-label-secondary":"#c9c9c9","--dsw-alias-label-tertiary":"#a1a1a1","--dsw-alias-label-caption":"#b5b5b5","--dsw-alias-label-dimmed":"#8d8d8d","--dsw-alias-label-error":"#ffabab","--dsw-alias-brand-primary":"#ffc233","--dsw-alias-brand-primary-invert":"#ffc233","--dsw-alias-brand-text":"#ffc233","--dsw-alias-link":"#ffc233","--dsw-alias-border-l1":"#191919","--dsw-alias-border-l2":"#242424","--dsw-alias-border-l3":"#2e2e2e","--dsw-alias-border-l4":"#3d3d3d","--dsw-alias-interactive-bg-hover":"#121212","--dsw-alias-interactive-bg-hover-solid":"#171717","--dsw-alias-interactive-bg-active":"#1c1c1c","--dsw-alias-interactive-bg-hover-accent":"#241b07","--dsw-alias-interactive-bg-hover-danger":"#241818","--dsw-alias-button-primary-fill":"#ffc233","--dsw-alias-button-primary-hover":"#ffd45e","--dsw-alias-button-primary-dimmed":"#291f08","--dsw-alias-button-elevated-fill":"#0d0d0d","--dsw-alias-button-floating-fill":"#141414","--dsw-alias-button-floating-hover":"#1c1c1c","--dsw-alias-button-contrast-fill":"#ffffff","--dsw-alias-button-ghost-active-fill":"#141414","--dsw-alias-button-ghost-active-hover":"#1c1c1c","--dsw-alias-button-ghost-active-border":"#292929","--dsw-alias-state-error-primary":"#ffabab","--dsw-alias-state-error-secondary":"#2e1f1f","--dsw-alias-state-success-primary":"#3fb950","--dsw-alias-state-warn-primary":"#ffc233","--dsw-alias-state-warn-label":"#ffc233","--dsw-alias-markdown-code-block":"#0d0d0d","--dsw-alias-markdown-code-block-banner":"#141414","--dsw-alias-markdown-citation":"#0f0f0f","--dsw-alias-markdown-placeholder":"#121212","--dsw-alias-markdown-tag":"#171717","--dsw-alias-markdown-code-segment-selected":"#141414","--dsw-alias-markdown-code-segment-unselected":"#0a0a0a","--dsw-alias-scrollbar-bg-l1":"#141414","--dsw-alias-scrollbar-bg-l2":"#1f1f1f","--dsw-alias-scrollbar-hover-l1":"#242424","--dsw-alias-scrollbar-hover-l2":"#2e2e2e","--dsw-alias-switch-thumb":"#8c8c8c","--dsw-alias-toast-bg":"#1f1f1f","--dsw-alias-toast-label":"#ffffff","--dsw-alias-tooltip-bg":"#242424","--dsw-alias-menu-group-header-fill":"#0d0d0d","--dsw-menu-surface-fill":"#121212","--dsw-specific-sidebar-fill":"#0a0a0a","--dsw-specific-sidebar-nav-item-active":"#191919","--dsw-specific-bubble":"#0d0d0d","--dsw-specific-input-major":"#0f0f0f","--dsw-specific-menu":"#121212","--dsw-specific-selector":"#0f0f0f","--dsw-specific-tip":"#0d0d0d","--dsw-alias-file-diff-added-bg":"#08160a","--dsw-alias-file-diff-deleted-bg":"#1f1515","--dsw-alias-code-diff-added":"#0b210e","--dsw-alias-code-diff-deleted":"#2e1f1f","--dsw-font-markdown-base-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(28, 25, 18, 0.20), 0 4px 16px rgba(28, 25, 18, 0.30)","--dsw-elevation-panel":"0 0 0 .5px rgba(28, 25, 18, 0.20), 0 12px 32px rgba(28, 25, 18, 0.40)","--dsw-elevation-prominent":"0 0 0 .5px rgba(28, 25, 18, 0.20), 0 24px 48px rgba(28, 25, 18, 0.50)","--dsw-alias-markdown-inline-code":"#171717","--dsw-alias-json-tree-hover":"#121212","--dsw-alias-json-tree-property":"#c9c9c9","--dsw-alias-json-tree-punctuation":"#a1a1a1","--dsw-alias-json-tree-number":"#ffc233","--dsw-alias-json-tree-keyword":"#ffc233","--dsw-alias-json-tree-icon":"#a1a1a1","--dsw-alias-state-idle-primary":"#a1a1a1","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#ffc233","--dsw-alias-state-warn-secondary":"#ffc233","--dsw-alias-state-warn-tertiary":"#ffc233","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#ffc233","--dsw-alias-border-inverted":"#191919","--dsw-alias-border-inverted2":"#191919","--dsw-alias-card-fill":"#080808","--dsw-alias-card-tile-fill":"#0d0d0d","--dsw-alias-settings-card-fill":"#080808","--dsw-alias-settings-card-stroke":"#242424","--dsw-alias-onboarding-card-fill":"#080808","--dsw-alias-label-document-preview":"#c9c9c9","--dsw-alias-label-primary-bluish":"#ffffff","--dsw-alias-label-shimmer":"#a1a1a1","--dsw-alias-label-deep-diving-shimmer":"#a1a1a1","--dsw-alias-label-on-color":"#000000","--dsw-alias-hovercard-label-primary":"#ffffff","--dsw-alias-hovercard-label-secondary":"#c9c9c9","--dsw-alias-hovercard-label-tertiary":"#a1a1a1","--dsw-alias-hovercard-state-error":"#ffabab","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#000000","--dsw-alias-bg-mask-2":"#000000","--dsw-alias-bg-mask-3":"#000000","--dsw-alias-bg-mask-photo":"#000000","--dsw-alias-bg-document-selection":"#241b07","--dsw-alias-button-info-fill":"#ffc233","--dsw-alias-button-info-hover":"#ffc233","--dsw-alias-button-tool-bar-fill":"#141414","--dsw-alias-button-tool-bar-fill-invisible":"#000000","--dsw-alias-button-tool-bar-hover":"#1c1c1c","--dsw-alias-chart-tools":"#a1a1a1","--dsw-alias-chart-messages":"#c9c9c9","--dsw-alias-chart-system":"#ffc233","--dsw-alias-illustration-surface":"#0d0d0d","--dsw-alias-illustration-shadow":"#242424","--dsw-alias-illustration-backing":"#121212","--dsw-alias-trajectory-accent":"#ffc233","--dsw-alias-menu-icon":"#c9c9c9","--dsw-alias-tooltip-label":"#000000","--dsw-alias-tooltip-key-bg":"#121212","--dsw-alias-toast-action":"#ffc233","--dsw-alias-onboarding-accent":"#ffc233","--dsw-alias-onboarding-checkbox-border":"#2e2e2e","--dsw-alias-turn-trigger-bg":"#121212","--dsw-alias-turn-trigger-bg-hover":"#171717","--dsw-alias-file-diff-added-gutter":"#08160a","--dsw-alias-file-diff-deleted-gutter":"#1f1515","--dsw-alias-file-diff-added-marker":"#0b210e","--dsw-alias-file-diff-deleted-marker":"#2e1f1f","--dsw-alias-bg-document-preview":"#0d0d0d","--dsw-alias-bg-multi-select":"#121212","--dsw-alias-border-l2-darkmode-thin":"#1c1c1c","--dsw-alias-card-fill-hover":"#151515","--dsw-alias-hovercard-bg":"#191919","--dsw-alias-illustration-background":"#080808","--dsw-alias-illustration-detail":"#c9c9c9","--dsw-alias-illustration-inset":"#121212","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#a1a1a1","--dsw-alias-onboarding-secondary-fill":"#0d0d0d","--dsw-alias-state-business-tertiary":"#ffdd8f","--dsw-specific-bubble-highlight":"#1c1c1c","--dsw-specific-file-upload-track":"#0d0d0d","--dsw-specific-guide-hero":"#080808","--dsw-specific-login-input":"#0d0d0d","--dsw-specific-sidebar-glass-fill":"#121212","--dsw-specific-sidebar-glass-hover":"#0f0f0f","--dsw-specific-sidebar-glass-collapsed-fill":"#0f0f0f","--dsw-specific-sidebar-glass-collapsed-hover":"#0f0f0f","--dsw-specific-sidebar-nav-item-active-accent":"#ffc233","--dsw-specific-sidebar-right-flash":"#ffb300","--dsw-specific-sidebar-tint":"#0a0a0a","--dsw-specific-sidebar-wash-top":"#0a0a0a","--dsw-specific-sidebar-wash-top-clear":"#0a0a0a","--dsw-specific-sidebar-wash-bottom":"#0a0a0a","--dsw-specific-sidebar-wash-bottom-clear":"#0a0a0a","--dsw-alias-brand-primary-new-colorprimary-new-color":"#ffc233","--dsw-linear-gradient-think":"linear-gradient(180deg, #000000 20.19%, #00000000 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #0d0d0d 20.19%, #0d0d0d00 100%)"},"light":{"--dsw-alias-bg-base":"#f8f8f8","--dsw-alias-bg-layer-1":"#f3f3f3","--dsw-alias-bg-layer-2":"#f1f1f1","--dsw-alias-bg-layer-3":"#eeeeee","--dsw-alias-bg-layer-4":"#ececec","--dsw-alias-bg-overlay":"#eeeeee","--dsw-alias-bg-skeleton":"#eeeeee","--dsw-alias-bg-module-platform":"#f1f1f1","--dsw-alias-bg-mask-drop":"#c6c6c6","--dsw-alias-label-primary":"#000000","--dsw-alias-label-primary-dimmed":"#000000","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#000000","--dsw-alias-label-secondary":"#3a3a3a","--dsw-alias-label-tertiary":"#6a6a6a","--dsw-alias-label-caption":"#575757","--dsw-alias-label-dimmed":"#6e6e6e","--dsw-alias-label-error":"#8c0f0f","--dsw-alias-brand-primary":"#6e4a00","--dsw-alias-brand-primary-invert":"#6e4a00","--dsw-alias-brand-text":"#6e4a00","--dsw-alias-link":"#6e4a00","--dsw-alias-border-l1":"#e4e4e4","--dsw-alias-border-l2":"#dddddd","--dsw-alias-border-l3":"#d5d5d5","--dsw-alias-border-l4":"#cbcbcb","--dsw-alias-interactive-bg-hover":"#eeeeee","--dsw-alias-interactive-bg-hover-solid":"#e9e9e9","--dsw-alias-interactive-bg-active":"#e7e7e7","--dsw-alias-interactive-bg-hover-accent":"#eae7df","--dsw-alias-interactive-bg-hover-danger":"#ede1e1","--dsw-alias-button-primary-fill":"#6e4a00","--dsw-alias-button-primary-hover":"#6e4a00","--dsw-alias-button-primary-dimmed":"#e7e3da","--dsw-alias-button-elevated-fill":"#f3f3f3","--dsw-alias-button-floating-fill":"#f1f1f1","--dsw-alias-button-floating-hover":"#e9e9e9","--dsw-alias-button-contrast-fill":"#252525","--dsw-alias-button-ghost-active-fill":"#ececec","--dsw-alias-button-ghost-active-hover":"#e7e7e7","--dsw-alias-button-ghost-active-border":"#dadada","--dsw-alias-state-error-primary":"#8c0f0f","--dsw-alias-state-error-secondary":"#ebdcdc","--dsw-alias-state-success-primary":"#287532","--dsw-alias-state-warn-primary":"#613d00","--dsw-alias-state-warn-label":"#613d00","--dsw-alias-markdown-code-block":"#f1f1f1","--dsw-alias-markdown-code-block-banner":"#eeeeee","--dsw-alias-markdown-citation":"#f1f1f1","--dsw-alias-markdown-placeholder":"#eeeeee","--dsw-alias-markdown-tag":"#ececec","--dsw-alias-markdown-code-segment-selected":"#eeeeee","--dsw-alias-markdown-code-segment-unselected":"#f3f3f3","--dsw-alias-scrollbar-bg-l1":"#ececec","--dsw-alias-scrollbar-bg-l2":"#e4e4e4","--dsw-alias-scrollbar-hover-l1":"#dfdfdf","--dsw-alias-scrollbar-hover-l2":"#d8d8d8","--dsw-alias-switch-thumb":"#ffffff","--dsw-alias-toast-bg":"#252525","--dsw-alias-toast-label":"#f8f8f8","--dsw-alias-tooltip-bg":"#2d2d2d","--dsw-alias-menu-group-header-fill":"#f1f1f1","--dsw-menu-surface-fill":"#f1f1f1","--dsw-specific-sidebar-fill":"#f1f1f1","--dsw-specific-sidebar-nav-item-active":"#e9e9e9","--dsw-specific-bubble":"#f1f1f1","--dsw-specific-input-major":"#f1f1f1","--dsw-specific-menu":"#f1f1f1","--dsw-specific-selector":"#f1f1f1","--dsw-specific-tip":"#f1f1f1","--dsw-alias-file-diff-added-bg":"#e9f3eb","--dsw-alias-file-diff-deleted-bg":"#efe5e5","--dsw-alias-code-diff-added":"#e2f0e4","--dsw-alias-code-diff-deleted":"#ebdcdc","--dsw-font-markdown-base-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(40, 36, 26, 0.15), 0 4px 14px rgba(40, 36, 26, 0.07)","--dsw-elevation-panel":"0 0 0 .5px rgba(40, 36, 26, 0.15), 0 12px 30px rgba(40, 36, 26, 0.09)","--dsw-elevation-prominent":"0 0 0 .5px rgba(40, 36, 26, 0.15), 0 24px 50px rgba(40, 36, 26, 0.11)","--dsw-alias-markdown-inline-code":"#ececec","--dsw-alias-json-tree-hover":"#eeeeee","--dsw-alias-json-tree-property":"#3a3a3a","--dsw-alias-json-tree-punctuation":"#6a6a6a","--dsw-alias-json-tree-number":"#6e4a00","--dsw-alias-json-tree-keyword":"#6e4a00","--dsw-alias-json-tree-icon":"#6a6a6a","--dsw-alias-state-idle-primary":"#6a6a6a","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#6e4a00","--dsw-alias-state-warn-secondary":"#613d00","--dsw-alias-state-warn-tertiary":"#613d00","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#6e4a00","--dsw-alias-border-inverted":"#e4e4e4","--dsw-alias-border-inverted2":"#e4e4e4","--dsw-alias-card-fill":"#f3f3f3","--dsw-alias-card-tile-fill":"#f1f1f1","--dsw-alias-settings-card-fill":"#f3f3f3","--dsw-alias-settings-card-stroke":"#dddddd","--dsw-alias-onboarding-card-fill":"#f3f3f3","--dsw-alias-label-document-preview":"#3a3a3a","--dsw-alias-label-primary-bluish":"#000000","--dsw-alias-label-shimmer":"#6a6a6a","--dsw-alias-label-deep-diving-shimmer":"#6a6a6a","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#000000","--dsw-alias-hovercard-label-secondary":"#3a3a3a","--dsw-alias-hovercard-label-tertiary":"#6a6a6a","--dsw-alias-hovercard-state-error":"#8c0f0f","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#c6c6c6","--dsw-alias-bg-mask-2":"#c6c6c6","--dsw-alias-bg-mask-3":"#c6c6c6","--dsw-alias-bg-mask-photo":"#c6c6c6","--dsw-alias-bg-document-selection":"#eae7df","--dsw-alias-button-info-fill":"#6e4a00","--dsw-alias-button-info-hover":"#6e4a00","--dsw-alias-button-tool-bar-fill":"#f1f1f1","--dsw-alias-button-tool-bar-fill-invisible":"#c6c6c6","--dsw-alias-button-tool-bar-hover":"#e9e9e9","--dsw-alias-chart-tools":"#6a6a6a","--dsw-alias-chart-messages":"#3a3a3a","--dsw-alias-chart-system":"#6e4a00","--dsw-alias-illustration-surface":"#f1f1f1","--dsw-alias-illustration-shadow":"#dddddd","--dsw-alias-illustration-backing":"#eeeeee","--dsw-alias-trajectory-accent":"#6e4a00","--dsw-alias-menu-icon":"#3a3a3a","--dsw-alias-tooltip-label":"#ffffff","--dsw-alias-tooltip-key-bg":"#eeeeee","--dsw-alias-toast-action":"#6e4a00","--dsw-alias-onboarding-accent":"#6e4a00","--dsw-alias-onboarding-checkbox-border":"#d5d5d5","--dsw-alias-turn-trigger-bg":"#eeeeee","--dsw-alias-turn-trigger-bg-hover":"#e9e9e9","--dsw-alias-file-diff-added-gutter":"#e9f3eb","--dsw-alias-file-diff-deleted-gutter":"#efe5e5","--dsw-alias-file-diff-added-marker":"#e2f0e4","--dsw-alias-file-diff-deleted-marker":"#ebdcdc","--dsw-alias-bg-document-preview":"#f1f1f1","--dsw-alias-bg-multi-select":"#eeeeee","--dsw-alias-border-l2-darkmode-thin":"#d5d5d5","--dsw-alias-card-fill-hover":"#f9f9f9","--dsw-alias-hovercard-bg":"#ececec","--dsw-alias-illustration-background":"#f3f3f3","--dsw-alias-illustration-detail":"#3a3a3a","--dsw-alias-illustration-inset":"#eeeeee","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#6a6a6a","--dsw-alias-onboarding-secondary-fill":"#f1f1f1","--dsw-alias-state-business-tertiary":"#ca8800","--dsw-specific-bubble-highlight":"#fafafa","--dsw-specific-file-upload-track":"#f1f1f1","--dsw-specific-guide-hero":"#f3f3f3","--dsw-specific-login-input":"#f1f1f1","--dsw-specific-sidebar-glass-fill":"#f9f9f9","--dsw-specific-sidebar-glass-hover":"#eeeeee","--dsw-specific-sidebar-glass-collapsed-fill":"#f6f6f6","--dsw-specific-sidebar-glass-collapsed-hover":"#eeeeee","--dsw-specific-sidebar-nav-item-active-accent":"#6e4a00","--dsw-specific-sidebar-right-flash":"#3b2800","--dsw-specific-sidebar-tint":"#f1f1f1","--dsw-specific-sidebar-wash-top":"#f1f1f1","--dsw-specific-sidebar-wash-top-clear":"#f1f1f1","--dsw-specific-sidebar-wash-bottom":"#f1f1f1","--dsw-specific-sidebar-wash-bottom-clear":"#f1f1f1","--dsw-alias-brand-primary-new-colorprimary-new-color":"#6e4a00","--dsw-linear-gradient-think":"linear-gradient(180deg, #f8f8f8 20.19%, #f8f8f800 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #f1f1f1 20.19%, #f1f1f100 100%)"},"label":"@theme.beacon"},"crt":{"dark":{"--dsw-alias-bg-base":"#090a09","--dsw-alias-bg-layer-1":"#0f100f","--dsw-alias-bg-layer-2":"#121312","--dsw-alias-bg-layer-3":"#161716","--dsw-alias-bg-layer-4":"#1a1b1a","--dsw-alias-bg-overlay":"#181918","--dsw-alias-bg-skeleton":"#141514","--dsw-alias-bg-module-platform":"#141514","--dsw-alias-bg-mask-drop":"#070807","--dsw-alias-label-primary":"#c6c6c6","--dsw-alias-label-primary-dimmed":"#ececec","--dsw-alias-label-primary-foreground":"#111111","--dsw-alias-label-primary-inverted":"#ececec","--dsw-alias-label-secondary":"#999999","--dsw-alias-label-tertiary":"#808080","--dsw-alias-label-caption":"#8b8b8b","--dsw-alias-label-dimmed":"#7d7d7d","--dsw-alias-label-error":"#d84f49","--dsw-alias-brand-primary":"#e8e8e8","--dsw-alias-brand-primary-invert":"#e8e8e8","--dsw-alias-brand-text":"#e8e8e8","--dsw-alias-link":"#e8e8e8","--dsw-alias-border-l1":"#1c1d1c","--dsw-alias-border-l2":"#232423","--dsw-alias-border-l3":"#2b2c2b","--dsw-alias-border-l4":"#363736","--dsw-alias-interactive-bg-hover":"#161716","--dsw-alias-interactive-bg-hover-solid":"#1a1b1a","--dsw-alias-interactive-bg-active":"#1e1f1e","--dsw-alias-interactive-bg-hover-accent":"#282928","--dsw-alias-interactive-bg-hover-danger":"#25100e","--dsw-alias-button-primary-fill":"#e8e8e8","--dsw-alias-button-primary-hover":"#ffffff","--dsw-alias-button-primary-dimmed":"#2d2e2d","--dsw-alias-button-elevated-fill":"#121312","--dsw-alias-button-floating-fill":"#181918","--dsw-alias-button-floating-hover":"#1e1f1e","--dsw-alias-button-contrast-fill":"#ececec","--dsw-alias-button-ghost-active-fill":"#181918","--dsw-alias-button-ghost-active-hover":"#1e1f1e","--dsw-alias-button-ghost-active-border":"#272827","--dsw-alias-state-error-primary":"#d84f49","--dsw-alias-state-error-secondary":"#2d120f","--dsw-alias-state-success-primary":"#3fb950","--dsw-alias-state-warn-primary":"#f59e0b","--dsw-alias-state-warn-label":"#f59e0b","--dsw-alias-markdown-code-block":"#121312","--dsw-alias-markdown-code-block-banner":"#181918","--dsw-alias-markdown-citation":"#141514","--dsw-alias-markdown-placeholder":"#161716","--dsw-alias-markdown-tag":"#1a1b1a","--dsw-alias-markdown-code-segment-selected":"#181918","--dsw-alias-markdown-code-segment-unselected":"#111211","--dsw-alias-scrollbar-bg-l1":"#181918","--dsw-alias-scrollbar-bg-l2":"#202120","--dsw-alias-scrollbar-hover-l1":"#232423","--dsw-alias-scrollbar-hover-l2":"#2b2c2b","--dsw-alias-switch-thumb":"#717171","--dsw-alias-toast-bg":"#202120","--dsw-alias-toast-label":"#c6c6c6","--dsw-alias-tooltip-bg":"#232423","--dsw-alias-menu-group-header-fill":"#121312","--dsw-menu-surface-fill":"#161716","--dsw-specific-sidebar-fill":"#111211","--dsw-specific-sidebar-nav-item-active":"#1c1d1c","--dsw-specific-bubble":"#121312","--dsw-specific-input-major":"#141514","--dsw-specific-menu":"#161716","--dsw-specific-selector":"#141514","--dsw-specific-tip":"#121312","--dsw-alias-file-diff-added-bg":"#0f1f12","--dsw-alias-file-diff-deleted-bg":"#210f0d","--dsw-alias-code-diff-added":"#132a16","--dsw-alias-code-diff-deleted":"#2d120f","--dsw-font-markdown-base-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(28, 18, 18, 0.20), 0 4px 16px rgba(28, 18, 18, 0.30)","--dsw-elevation-panel":"0 0 0 .5px rgba(28, 18, 18, 0.20), 0 12px 32px rgba(28, 18, 18, 0.40)","--dsw-elevation-prominent":"0 0 0 .5px rgba(28, 18, 18, 0.20), 0 24px 48px rgba(28, 18, 18, 0.50)","--dsw-alias-markdown-inline-code":"#1a1b1a","--dsw-alias-json-tree-hover":"#161716","--dsw-alias-json-tree-property":"#999999","--dsw-alias-json-tree-punctuation":"#7c7c7c","--dsw-alias-json-tree-number":"#e8e8e8","--dsw-alias-json-tree-keyword":"#e8e8e8","--dsw-alias-json-tree-icon":"#7c7c7c","--dsw-alias-state-idle-primary":"#7c7c7c","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#e8e8e8","--dsw-alias-state-warn-secondary":"#f59e0b","--dsw-alias-state-warn-tertiary":"#f59e0b","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#e8e8e8","--dsw-alias-border-inverted":"#1c1d1c","--dsw-alias-border-inverted2":"#1c1d1c","--dsw-alias-card-fill":"#0f100f","--dsw-alias-card-tile-fill":"#121312","--dsw-alias-settings-card-fill":"#0f100f","--dsw-alias-settings-card-stroke":"#232423","--dsw-alias-onboarding-card-fill":"#0f100f","--dsw-alias-label-document-preview":"#999999","--dsw-alias-label-primary-bluish":"#c6c6c6","--dsw-alias-label-shimmer":"#7c7c7c","--dsw-alias-label-deep-diving-shimmer":"#7c7c7c","--dsw-alias-label-on-color":"#111111","--dsw-alias-hovercard-label-primary":"#c6c6c6","--dsw-alias-hovercard-label-secondary":"#999999","--dsw-alias-hovercard-label-tertiary":"#7c7c7c","--dsw-alias-hovercard-state-error":"#d0342d","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#070807","--dsw-alias-bg-mask-2":"#070807","--dsw-alias-bg-mask-3":"#070807","--dsw-alias-bg-mask-photo":"#070807","--dsw-alias-bg-document-selection":"#282928","--dsw-alias-button-info-fill":"#e8e8e8","--dsw-alias-button-info-hover":"#e8e8e8","--dsw-alias-button-tool-bar-fill":"#181918","--dsw-alias-button-tool-bar-fill-invisible":"#070807","--dsw-alias-button-tool-bar-hover":"#1e1f1e","--dsw-alias-chart-tools":"#7c7c7c","--dsw-alias-chart-messages":"#999999","--dsw-alias-chart-system":"#e8e8e8","--dsw-alias-illustration-surface":"#121312","--dsw-alias-illustration-shadow":"#232423","--dsw-alias-illustration-backing":"#161716","--dsw-alias-trajectory-accent":"#e8e8e8","--dsw-alias-menu-icon":"#999999","--dsw-alias-tooltip-label":"#111111","--dsw-alias-tooltip-key-bg":"#161716","--dsw-alias-toast-action":"#e8e8e8","--dsw-alias-onboarding-accent":"#e8e8e8","--dsw-alias-onboarding-checkbox-border":"#2b2c2b","--dsw-alias-turn-trigger-bg":"#161716","--dsw-alias-turn-trigger-bg-hover":"#1a1b1a","--dsw-alias-file-diff-added-gutter":"#0f1f12","--dsw-alias-file-diff-deleted-gutter":"#210f0d","--dsw-alias-file-diff-added-marker":"#132a16","--dsw-alias-file-diff-deleted-marker":"#2d120f","--dsw-alias-bg-document-preview":"#121312","--dsw-alias-bg-multi-select":"#161716","--dsw-alias-border-l2-darkmode-thin":"#1b1c1b","--dsw-alias-card-fill-hover":"#191b19","--dsw-alias-hovercard-bg":"#1c1d1c","--dsw-alias-illustration-background":"#0f100f","--dsw-alias-illustration-detail":"#999999","--dsw-alias-illustration-inset":"#161716","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#7c7c7c","--dsw-alias-onboarding-secondary-fill":"#121312","--dsw-alias-state-business-tertiary":"#fafafa","--dsw-specific-bubble-highlight":"#212321","--dsw-specific-file-upload-track":"#121312","--dsw-specific-guide-hero":"#0f100f","--dsw-specific-login-input":"#121312","--dsw-specific-sidebar-glass-fill":"#181a18","--dsw-specific-sidebar-glass-hover":"#141514","--dsw-specific-sidebar-glass-collapsed-fill":"#161716","--dsw-specific-sidebar-glass-collapsed-hover":"#141514","--dsw-specific-sidebar-nav-item-active-accent":"#e8e8e8","--dsw-specific-sidebar-right-flash":"#cfcfcf","--dsw-specific-sidebar-tint":"#111211","--dsw-specific-sidebar-wash-top":"#111211","--dsw-specific-sidebar-wash-top-clear":"#111211","--dsw-specific-sidebar-wash-bottom":"#111211","--dsw-specific-sidebar-wash-bottom-clear":"#111211","--dsw-alias-brand-primary-new-colorprimary-new-color":"#e8e8e8","--dsw-linear-gradient-think":"linear-gradient(180deg, #090a09 20.19%, #090a0900 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #121312 20.19%, #12131200 100%)"},"light":{"--dsw-alias-bg-base":"#f4f4f4","--dsw-alias-bg-layer-1":"#f0f0f0","--dsw-alias-bg-layer-2":"#eeeeee","--dsw-alias-bg-layer-3":"#ececec","--dsw-alias-bg-layer-4":"#ebebeb","--dsw-alias-bg-overlay":"#ececec","--dsw-alias-bg-skeleton":"#ececec","--dsw-alias-bg-module-platform":"#eeeeee","--dsw-alias-bg-mask-drop":"#c3c3c3","--dsw-alias-label-primary":"#373737","--dsw-alias-label-primary-dimmed":"#1b1b1b","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#1b1b1b","--dsw-alias-label-secondary":"#5f5f5f","--dsw-alias-label-tertiary":"#707070","--dsw-alias-label-caption":"#707070","--dsw-alias-label-dimmed":"#6f6f6f","--dsw-alias-label-error":"#d12222","--dsw-alias-brand-primary":"#1f1f1f","--dsw-alias-brand-primary-invert":"#1f1f1f","--dsw-alias-brand-text":"#1f1f1f","--dsw-alias-link":"#1f1f1f","--dsw-alias-border-l1":"#e5e5e5","--dsw-alias-border-l2":"#dfdfdf","--dsw-alias-border-l3":"#dadada","--dsw-alias-border-l4":"#d2d2d2","--dsw-alias-interactive-bg-hover":"#ececec","--dsw-alias-interactive-bg-hover-solid":"#e9e9e9","--dsw-alias-interactive-bg-active":"#e7e7e7","--dsw-alias-interactive-bg-hover-accent":"#dfdfdf","--dsw-alias-interactive-bg-hover-danger":"#f2dfdf","--dsw-alias-button-primary-fill":"#1f1f1f","--dsw-alias-button-primary-hover":"#1f1f1f","--dsw-alias-button-primary-dimmed":"#dadada","--dsw-alias-button-elevated-fill":"#f0f0f0","--dsw-alias-button-floating-fill":"#eeeeee","--dsw-alias-button-floating-hover":"#e9e9e9","--dsw-alias-button-contrast-fill":"#535353","--dsw-alias-button-ghost-active-fill":"#ebebeb","--dsw-alias-button-ghost-active-hover":"#e7e7e7","--dsw-alias-button-ghost-active-border":"#dddddd","--dsw-alias-state-error-primary":"#d12222","--dsw-alias-state-error-secondary":"#f1dbdb","--dsw-alias-state-success-primary":"#277231","--dsw-alias-state-warn-primary":"#92400e","--dsw-alias-state-warn-label":"#92400e","--dsw-alias-markdown-code-block":"#eeeeee","--dsw-alias-markdown-code-block-banner":"#ececec","--dsw-alias-markdown-citation":"#eeeeee","--dsw-alias-markdown-placeholder":"#ececec","--dsw-alias-markdown-tag":"#ebebeb","--dsw-alias-markdown-code-segment-selected":"#ececec","--dsw-alias-markdown-code-segment-unselected":"#f0f0f0","--dsw-alias-scrollbar-bg-l1":"#ebebeb","--dsw-alias-scrollbar-bg-l2":"#e5e5e5","--dsw-alias-scrollbar-hover-l1":"#e1e1e1","--dsw-alias-scrollbar-hover-l2":"#dbdbdb","--dsw-alias-switch-thumb":"#ffffff","--dsw-alias-toast-bg":"#535353","--dsw-alias-toast-label":"#f4f4f4","--dsw-alias-tooltip-bg":"#595959","--dsw-alias-menu-group-header-fill":"#eeeeee","--dsw-menu-surface-fill":"#eeeeee","--dsw-specific-sidebar-fill":"#eeeeee","--dsw-specific-sidebar-nav-item-active":"#e9e9e9","--dsw-specific-bubble":"#eeeeee","--dsw-specific-input-major":"#eeeeee","--dsw-specific-menu":"#eeeeee","--dsw-specific-selector":"#eeeeee","--dsw-specific-tip":"#eeeeee","--dsw-alias-file-diff-added-bg":"#e6efe7","--dsw-alias-file-diff-deleted-bg":"#f2e4e4","--dsw-alias-code-diff-added":"#deede0","--dsw-alias-code-diff-deleted":"#f1dbdb","--dsw-font-markdown-base-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(40, 26, 26, 0.15), 0 4px 14px rgba(40, 26, 26, 0.07)","--dsw-elevation-panel":"0 0 0 .5px rgba(40, 26, 26, 0.15), 0 12px 30px rgba(40, 26, 26, 0.09)","--dsw-elevation-prominent":"0 0 0 .5px rgba(40, 26, 26, 0.15), 0 24px 50px rgba(40, 26, 26, 0.11)","--dsw-alias-markdown-inline-code":"#ebebeb","--dsw-alias-json-tree-hover":"#ececec","--dsw-alias-json-tree-property":"#5f5f5f","--dsw-alias-json-tree-punctuation":"#848484","--dsw-alias-json-tree-number":"#1f1f1f","--dsw-alias-json-tree-keyword":"#1f1f1f","--dsw-alias-json-tree-icon":"#848484","--dsw-alias-state-idle-primary":"#848484","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#1f1f1f","--dsw-alias-state-warn-secondary":"#92400e","--dsw-alias-state-warn-tertiary":"#92400e","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#1f1f1f","--dsw-alias-border-inverted":"#e5e5e5","--dsw-alias-border-inverted2":"#e5e5e5","--dsw-alias-card-fill":"#f0f0f0","--dsw-alias-card-tile-fill":"#eeeeee","--dsw-alias-settings-card-fill":"#f0f0f0","--dsw-alias-settings-card-stroke":"#dfdfdf","--dsw-alias-onboarding-card-fill":"#f0f0f0","--dsw-alias-label-document-preview":"#5f5f5f","--dsw-alias-label-primary-bluish":"#373737","--dsw-alias-label-shimmer":"#848484","--dsw-alias-label-deep-diving-shimmer":"#848484","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#373737","--dsw-alias-hovercard-label-secondary":"#5f5f5f","--dsw-alias-hovercard-label-tertiary":"#848484","--dsw-alias-hovercard-state-error":"#dc2626","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#c3c3c3","--dsw-alias-bg-mask-2":"#c3c3c3","--dsw-alias-bg-mask-3":"#c3c3c3","--dsw-alias-bg-mask-photo":"#c3c3c3","--dsw-alias-bg-document-selection":"#dfdfdf","--dsw-alias-button-info-fill":"#1f1f1f","--dsw-alias-button-info-hover":"#1f1f1f","--dsw-alias-button-tool-bar-fill":"#eeeeee","--dsw-alias-button-tool-bar-fill-invisible":"#c3c3c3","--dsw-alias-button-tool-bar-hover":"#e9e9e9","--dsw-alias-chart-tools":"#848484","--dsw-alias-chart-messages":"#5f5f5f","--dsw-alias-chart-system":"#1f1f1f","--dsw-alias-illustration-surface":"#eeeeee","--dsw-alias-illustration-shadow":"#dfdfdf","--dsw-alias-illustration-backing":"#ececec","--dsw-alias-trajectory-accent":"#1f1f1f","--dsw-alias-menu-icon":"#5f5f5f","--dsw-alias-tooltip-label":"#ffffff","--dsw-alias-tooltip-key-bg":"#ececec","--dsw-alias-toast-action":"#1f1f1f","--dsw-alias-onboarding-accent":"#1f1f1f","--dsw-alias-onboarding-checkbox-border":"#dadada","--dsw-alias-turn-trigger-bg":"#ececec","--dsw-alias-turn-trigger-bg-hover":"#e9e9e9","--dsw-alias-file-diff-added-gutter":"#e6efe7","--dsw-alias-file-diff-deleted-gutter":"#f2e4e4","--dsw-alias-file-diff-added-marker":"#deede0","--dsw-alias-file-diff-deleted-marker":"#f1dbdb","--dsw-alias-bg-document-preview":"#eeeeee","--dsw-alias-bg-multi-select":"#ececec","--dsw-alias-border-l2-darkmode-thin":"#d7d7d7","--dsw-alias-card-fill-hover":"#f6f6f6","--dsw-alias-hovercard-bg":"#ebebeb","--dsw-alias-illustration-background":"#f0f0f0","--dsw-alias-illustration-detail":"#5f5f5f","--dsw-alias-illustration-inset":"#ececec","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#848484","--dsw-alias-onboarding-secondary-fill":"#eeeeee","--dsw-alias-state-business-tertiary":"#4d4d4d","--dsw-specific-bubble-highlight":"#fafafa","--dsw-specific-file-upload-track":"#eeeeee","--dsw-specific-guide-hero":"#f0f0f0","--dsw-specific-login-input":"#eeeeee","--dsw-specific-sidebar-glass-fill":"#f6f6f6","--dsw-specific-sidebar-glass-hover":"#ececec","--dsw-specific-sidebar-glass-collapsed-fill":"#f3f3f3","--dsw-specific-sidebar-glass-collapsed-hover":"#ececec","--dsw-specific-sidebar-nav-item-active-accent":"#1f1f1f","--dsw-specific-sidebar-right-flash":"#050505","--dsw-specific-sidebar-tint":"#eeeeee","--dsw-specific-sidebar-wash-top":"#eeeeee","--dsw-specific-sidebar-wash-top-clear":"#eeeeee","--dsw-specific-sidebar-wash-bottom":"#eeeeee","--dsw-specific-sidebar-wash-bottom-clear":"#eeeeee","--dsw-alias-brand-primary-new-colorprimary-new-color":"#1f1f1f","--dsw-linear-gradient-think":"linear-gradient(180deg, #f4f4f4 20.19%, #f4f4f400 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #eeeeee 20.19%, #eeeeee00 100%)"},"label":"@theme.crt"},"dash":{"dark":{"--dsw-alias-bg-base":"#1a1210","--dsw-alias-bg-layer-1":"#201715","--dsw-alias-bg-layer-2":"#241b18","--dsw-alias-bg-layer-3":"#271f1c","--dsw-alias-bg-layer-4":"#2b221f","--dsw-alias-bg-overlay":"#29211d","--dsw-alias-bg-skeleton":"#251d1a","--dsw-alias-bg-module-platform":"#251d1a","--dsw-alias-bg-mask-drop":"#150e0d","--dsw-alias-label-primary":"#d8c8b8","--dsw-alias-label-primary-dimmed":"#ece0d8","--dsw-alias-label-primary-foreground":"#1a1210","--dsw-alias-label-primary-inverted":"#ece0d8","--dsw-alias-label-secondary":"#a39182","--dsw-alias-label-tertiary":"#9b8d80","--dsw-alias-label-caption":"#958477","--dsw-alias-label-dimmed":"#907f72","--dsw-alias-label-error":"#dc5b5b","--dsw-alias-brand-primary":"#cf8b4d","--dsw-alias-brand-primary-invert":"#cf8b4d","--dsw-alias-brand-text":"#cf8b4d","--dsw-alias-link":"#cf8b4d","--dsw-alias-border-l1":"#2d2421","--dsw-alias-border-l2":"#352b28","--dsw-alias-border-l3":"#3c332e","--dsw-alias-border-l4":"#483e38","--dsw-alias-interactive-bg-hover":"#271f1c","--dsw-alias-interactive-bg-hover-solid":"#2b221f","--dsw-alias-interactive-bg-active":"#2f2622","--dsw-alias-interactive-bg-hover-accent":"#332319","--dsw-alias-interactive-bg-hover-danger":"#341614","--dsw-alias-button-primary-fill":"#cf8b4d","--dsw-alias-button-primary-hover":"#cf8b4d","--dsw-alias-button-primary-dimmed":"#37251a","--dsw-alias-button-elevated-fill":"#241b18","--dsw-alias-button-floating-fill":"#29211d","--dsw-alias-button-floating-hover":"#2f2622","--dsw-alias-button-contrast-fill":"#f0e4da","--dsw-alias-button-ghost-active-fill":"#29211d","--dsw-alias-button-ghost-active-hover":"#2f2622","--dsw-alias-button-ghost-active-border":"#382f2b","--dsw-alias-state-error-primary":"#dc5b5b","--dsw-alias-state-error-secondary":"#3b1716","--dsw-alias-state-success-primary":"#3fb950","--dsw-alias-state-warn-primary":"#f59e0b","--dsw-alias-state-warn-label":"#f59e0b","--dsw-alias-markdown-code-block":"#241b18","--dsw-alias-markdown-code-block-banner":"#29211d","--dsw-alias-markdown-citation":"#251d1a","--dsw-alias-markdown-placeholder":"#271f1c","--dsw-alias-markdown-tag":"#2b221f","--dsw-alias-markdown-code-segment-selected":"#29211d","--dsw-alias-markdown-code-segment-unselected":"#221917","--dsw-alias-scrollbar-bg-l1":"#29211d","--dsw-alias-scrollbar-bg-l2":"#312824","--dsw-alias-scrollbar-hover-l1":"#352b28","--dsw-alias-scrollbar-hover-l2":"#3c332e","--dsw-alias-switch-thumb":"#83766c","--dsw-alias-toast-bg":"#312824","--dsw-alias-toast-label":"#d8c8b8","--dsw-alias-tooltip-bg":"#352b28","--dsw-alias-menu-group-header-fill":"#241b18","--dsw-menu-surface-fill":"#271f1c","--dsw-specific-sidebar-fill":"#221917","--dsw-specific-sidebar-nav-item-active":"#2d2421","--dsw-specific-bubble":"#241b18","--dsw-specific-input-major":"#251d1a","--dsw-specific-menu":"#271f1c","--dsw-specific-selector":"#251d1a","--dsw-specific-tip":"#241b18","--dsw-alias-file-diff-added-bg":"#1e2618","--dsw-alias-file-diff-deleted-bg":"#301514","--dsw-alias-code-diff-added":"#21301c","--dsw-alias-code-diff-deleted":"#3b1716","--dsw-font-markdown-base-strong-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(28, 23, 18, 0.20), 0 4px 16px rgba(28, 23, 18, 0.30)","--dsw-elevation-panel":"0 0 0 .5px rgba(28, 23, 18, 0.20), 0 12px 32px rgba(28, 23, 18, 0.40)","--dsw-elevation-prominent":"0 0 0 .5px rgba(28, 23, 18, 0.20), 0 24px 48px rgba(28, 23, 18, 0.50)","--dsw-alias-markdown-inline-code":"#2b221f","--dsw-alias-json-tree-hover":"#271f1c","--dsw-alias-json-tree-property":"#a39182","--dsw-alias-json-tree-punctuation":"#88786b","--dsw-alias-json-tree-number":"#cf8b4d","--dsw-alias-json-tree-keyword":"#cf8b4d","--dsw-alias-json-tree-icon":"#88786b","--dsw-alias-state-idle-primary":"#88786b","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#cf8b4d","--dsw-alias-state-warn-secondary":"#f59e0b","--dsw-alias-state-warn-tertiary":"#f59e0b","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#cf8b4d","--dsw-alias-border-inverted":"#2d2421","--dsw-alias-border-inverted2":"#2d2421","--dsw-alias-card-fill":"#201715","--dsw-alias-card-tile-fill":"#241b18","--dsw-alias-settings-card-fill":"#201715","--dsw-alias-settings-card-stroke":"#352b28","--dsw-alias-onboarding-card-fill":"#201715","--dsw-alias-label-document-preview":"#a39182","--dsw-alias-label-primary-bluish":"#d8c8b8","--dsw-alias-label-shimmer":"#88786b","--dsw-alias-label-deep-diving-shimmer":"#88786b","--dsw-alias-label-on-color":"#1a1210","--dsw-alias-hovercard-label-primary":"#d8c8b8","--dsw-alias-hovercard-label-secondary":"#a39182","--dsw-alias-hovercard-label-tertiary":"#88786b","--dsw-alias-hovercard-state-error":"#d32f2f","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#150e0d","--dsw-alias-bg-mask-2":"#150e0d","--dsw-alias-bg-mask-3":"#150e0d","--dsw-alias-bg-mask-photo":"#150e0d","--dsw-alias-bg-document-selection":"#332319","--dsw-alias-button-info-fill":"#cf8b4d","--dsw-alias-button-info-hover":"#cf8b4d","--dsw-alias-button-tool-bar-fill":"#29211d","--dsw-alias-button-tool-bar-fill-invisible":"#150e0d","--dsw-alias-button-tool-bar-hover":"#2f2622","--dsw-alias-chart-tools":"#88786b","--dsw-alias-chart-messages":"#a39182","--dsw-alias-chart-system":"#cf8b4d","--dsw-alias-illustration-surface":"#241b18","--dsw-alias-illustration-shadow":"#352b28","--dsw-alias-illustration-backing":"#271f1c","--dsw-alias-trajectory-accent":"#cf8b4d","--dsw-alias-menu-icon":"#a39182","--dsw-alias-tooltip-label":"#1a1210","--dsw-alias-tooltip-key-bg":"#271f1c","--dsw-alias-toast-action":"#cf8b4d","--dsw-alias-onboarding-accent":"#cf8b4d","--dsw-alias-onboarding-checkbox-border":"#3c332e","--dsw-alias-turn-trigger-bg":"#271f1c","--dsw-alias-turn-trigger-bg-hover":"#2b221f","--dsw-alias-file-diff-added-gutter":"#1e2618","--dsw-alias-file-diff-deleted-gutter":"#301514","--dsw-alias-file-diff-added-marker":"#21301c","--dsw-alias-file-diff-deleted-marker":"#3b1716","--dsw-alias-bg-document-preview":"#241b18","--dsw-alias-bg-multi-select":"#271f1c","--dsw-alias-border-l2-darkmode-thin":"#2c2421","--dsw-alias-card-fill-hover":"#2d221e","--dsw-alias-hovercard-bg":"#2d2421","--dsw-alias-illustration-background":"#201715","--dsw-alias-illustration-detail":"#a39182","--dsw-alias-illustration-inset":"#271f1c","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#88786b","--dsw-alias-onboarding-secondary-fill":"#241b18","--dsw-alias-state-business-tertiary":"#e2ba95","--dsw-specific-bubble-highlight":"#362924","--dsw-specific-file-upload-track":"#241b18","--dsw-specific-guide-hero":"#201715","--dsw-specific-login-input":"#241b18","--dsw-specific-sidebar-glass-fill":"#2b201d","--dsw-specific-sidebar-glass-hover":"#251d1a","--dsw-specific-sidebar-glass-collapsed-fill":"#281d1b","--dsw-specific-sidebar-glass-collapsed-hover":"#251d1a","--dsw-specific-sidebar-nav-item-active-accent":"#cf8b4d","--dsw-specific-sidebar-right-flash":"#b87131","--dsw-specific-sidebar-tint":"#221917","--dsw-specific-sidebar-wash-top":"#221917","--dsw-specific-sidebar-wash-top-clear":"#221917","--dsw-specific-sidebar-wash-bottom":"#221917","--dsw-specific-sidebar-wash-bottom-clear":"#221917","--dsw-alias-brand-primary-new-colorprimary-new-color":"#cf8b4d","--dsw-linear-gradient-think":"linear-gradient(180deg, #1a1210 20.19%, #1a121000 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #241b18 20.19%, #241b1800 100%)"},"light":{"--dsw-alias-bg-base":"#ebe5e0","--dsw-alias-bg-layer-1":"#e8e2dc","--dsw-alias-bg-layer-2":"#e6e0da","--dsw-alias-bg-layer-3":"#e5ded9","--dsw-alias-bg-layer-4":"#e3dcd7","--dsw-alias-bg-overlay":"#e5ded9","--dsw-alias-bg-skeleton":"#e5ded9","--dsw-alias-bg-module-platform":"#e6e0da","--dsw-alias-bg-mask-drop":"#bcb7b3","--dsw-alias-label-primary":"#4a3828","--dsw-alias-label-primary-dimmed":"#2c2118","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#2c2118","--dsw-alias-label-secondary":"#6b5748","--dsw-alias-label-tertiary":"#6e6157","--dsw-alias-label-caption":"#736256","--dsw-alias-label-dimmed":"#726459","--dsw-alias-label-error":"#c11f1f","--dsw-alias-brand-primary":"#8a512c","--dsw-alias-brand-primary-invert":"#8a512c","--dsw-alias-brand-text":"#8a512c","--dsw-alias-link":"#8a512c","--dsw-alias-border-l1":"#ded7d1","--dsw-alias-border-l2":"#d9d2cc","--dsw-alias-border-l3":"#d4cdc6","--dsw-alias-border-l4":"#cec6bf","--dsw-alias-interactive-bg-hover":"#e5ded9","--dsw-alias-interactive-bg-hover-solid":"#e1dbd5","--dsw-alias-interactive-bg-active":"#e0d9d3","--dsw-alias-interactive-bg-hover-accent":"#e1d6ce","--dsw-alias-interactive-bg-hover-danger":"#ead2cd","--dsw-alias-button-primary-fill":"#8a512c","--dsw-alias-button-primary-hover":"#8a512c","--dsw-alias-button-primary-dimmed":"#dfd3ca","--dsw-alias-button-elevated-fill":"#e8e2dc","--dsw-alias-button-floating-fill":"#e6e0da","--dsw-alias-button-floating-hover":"#e1dbd5","--dsw-alias-button-contrast-fill":"#625244","--dsw-alias-button-ghost-active-fill":"#e3dcd7","--dsw-alias-button-ghost-active-hover":"#e0d9d3","--dsw-alias-button-ghost-active-border":"#d8d0ca","--dsw-alias-state-error-primary":"#c11f1f","--dsw-alias-state-error-secondary":"#e9ceca","--dsw-alias-state-success-primary":"#24682d","--dsw-alias-state-warn-primary":"#92400e","--dsw-alias-state-warn-label":"#92400e","--dsw-alias-markdown-code-block":"#e6e0da","--dsw-alias-markdown-code-block-banner":"#e5ded9","--dsw-alias-markdown-citation":"#e6e0da","--dsw-alias-markdown-placeholder":"#e5ded9","--dsw-alias-markdown-tag":"#e3dcd7","--dsw-alias-markdown-code-segment-selected":"#e5ded9","--dsw-alias-markdown-code-segment-unselected":"#e8e2dc","--dsw-alias-scrollbar-bg-l1":"#e3dcd7","--dsw-alias-scrollbar-bg-l2":"#ded7d1","--dsw-alias-scrollbar-hover-l1":"#dbd4ce","--dsw-alias-scrollbar-hover-l2":"#d6cfc8","--dsw-alias-switch-thumb":"#ffffff","--dsw-alias-toast-bg":"#625244","--dsw-alias-toast-label":"#ebe5e0","--dsw-alias-tooltip-bg":"#675749","--dsw-alias-menu-group-header-fill":"#e6e0da","--dsw-menu-surface-fill":"#e6e0da","--dsw-specific-sidebar-fill":"#e6e0da","--dsw-specific-sidebar-nav-item-active":"#e1dbd5","--dsw-specific-bubble":"#e6e0da","--dsw-specific-input-major":"#e6e0da","--dsw-specific-menu":"#e6e0da","--dsw-specific-selector":"#e6e0da","--dsw-specific-tip":"#e6e0da","--dsw-alias-file-diff-added-bg":"#dde1d4","--dsw-alias-file-diff-deleted-bg":"#ead6d1","--dsw-alias-code-diff-added":"#d6e0cf","--dsw-alias-code-diff-deleted":"#e9ceca","--dsw-font-markdown-base-strong-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(40, 32, 26, 0.15), 0 4px 14px rgba(40, 32, 26, 0.07)","--dsw-elevation-panel":"0 0 0 .5px rgba(40, 32, 26, 0.15), 0 12px 30px rgba(40, 32, 26, 0.09)","--dsw-elevation-prominent":"0 0 0 .5px rgba(40, 32, 26, 0.15), 0 24px 50px rgba(40, 32, 26, 0.11)","--dsw-alias-markdown-inline-code":"#e3dcd7","--dsw-alias-json-tree-hover":"#e5ded9","--dsw-alias-json-tree-property":"#725d4d","--dsw-alias-json-tree-punctuation":"#907f72","--dsw-alias-json-tree-number":"#8a512c","--dsw-alias-json-tree-keyword":"#8a512c","--dsw-alias-json-tree-icon":"#907f72","--dsw-alias-state-idle-primary":"#907f72","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#864e2b","--dsw-alias-state-warn-secondary":"#92400e","--dsw-alias-state-warn-tertiary":"#92400e","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#8a512c","--dsw-alias-border-inverted":"#ded7d1","--dsw-alias-border-inverted2":"#ded7d1","--dsw-alias-card-fill":"#e8e2dc","--dsw-alias-card-tile-fill":"#e6e0da","--dsw-alias-settings-card-fill":"#e8e2dc","--dsw-alias-settings-card-stroke":"#d9d2cc","--dsw-alias-onboarding-card-fill":"#e8e2dc","--dsw-alias-label-document-preview":"#725d4d","--dsw-alias-label-primary-bluish":"#4a3828","--dsw-alias-label-shimmer":"#907f72","--dsw-alias-label-deep-diving-shimmer":"#907f72","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#4a3828","--dsw-alias-hovercard-label-secondary":"#725d4d","--dsw-alias-hovercard-label-tertiary":"#907f72","--dsw-alias-hovercard-state-error":"#dc2626","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#bcb7b3","--dsw-alias-bg-mask-2":"#bcb7b3","--dsw-alias-bg-mask-3":"#bcb7b3","--dsw-alias-bg-mask-photo":"#bcb7b3","--dsw-alias-bg-document-selection":"#e1d6ce","--dsw-alias-button-info-fill":"#824d2a","--dsw-alias-button-info-hover":"#8a512c","--dsw-alias-button-tool-bar-fill":"#e6e0da","--dsw-alias-button-tool-bar-fill-invisible":"#bcb7b3","--dsw-alias-button-tool-bar-hover":"#e1dbd5","--dsw-alias-chart-tools":"#907f72","--dsw-alias-chart-messages":"#725d4d","--dsw-alias-chart-system":"#8a512c","--dsw-alias-illustration-surface":"#e6e0da","--dsw-alias-illustration-shadow":"#d9d2cc","--dsw-alias-illustration-backing":"#e5ded9","--dsw-alias-trajectory-accent":"#8a512c","--dsw-alias-menu-icon":"#725d4d","--dsw-alias-tooltip-label":"#ffffff","--dsw-alias-tooltip-key-bg":"#e5ded9","--dsw-alias-toast-action":"#8a512c","--dsw-alias-onboarding-accent":"#8a512c","--dsw-alias-onboarding-checkbox-border":"#d4cdc6","--dsw-alias-turn-trigger-bg":"#e5ded9","--dsw-alias-turn-trigger-bg-hover":"#e1dbd5","--dsw-alias-file-diff-added-gutter":"#dde1d4","--dsw-alias-file-diff-deleted-gutter":"#ead6d1","--dsw-alias-file-diff-added-marker":"#d6e0cf","--dsw-alias-file-diff-deleted-marker":"#e9ceca","--dsw-alias-bg-document-preview":"#e6e0da","--dsw-alias-bg-multi-select":"#e5ded9","--dsw-alias-border-l2-darkmode-thin":"#d2cac3","--dsw-alias-card-fill-hover":"#ece8e3","--dsw-alias-hovercard-bg":"#e3dcd7","--dsw-alias-illustration-background":"#e8e2dc","--dsw-alias-illustration-detail":"#725d4d","--dsw-alias-illustration-inset":"#e5ded9","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#907f72","--dsw-alias-onboarding-secondary-fill":"#e6e0da","--dsw-alias-state-business-tertiary":"#c67c4c","--dsw-specific-bubble-highlight":"#f2efec","--dsw-specific-file-upload-track":"#e6e0da","--dsw-specific-guide-hero":"#e8e2dc","--dsw-specific-login-input":"#e6e0da","--dsw-specific-sidebar-glass-fill":"#ece8e3","--dsw-specific-sidebar-glass-hover":"#e5ded9","--dsw-specific-sidebar-glass-collapsed-fill":"#eae5e0","--dsw-specific-sidebar-glass-collapsed-hover":"#e5ded9","--dsw-specific-sidebar-nav-item-active-accent":"#8a512c","--dsw-specific-sidebar-right-flash":"#633a20","--dsw-specific-sidebar-tint":"#e6e0da","--dsw-specific-sidebar-wash-top":"#e6e0da","--dsw-specific-sidebar-wash-top-clear":"#e6e0da","--dsw-specific-sidebar-wash-bottom":"#e6e0da","--dsw-specific-sidebar-wash-bottom-clear":"#e6e0da","--dsw-alias-brand-primary-new-colorprimary-new-color":"#8a512c","--dsw-linear-gradient-think":"linear-gradient(180deg, #ebe5e0 20.19%, #ebe5e000 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #e6e0da 20.19%, #e6e0da00 100%)"},"label":"@theme.dash"},"knot":{"dark":{"--dsw-alias-bg-base":"#080808","--dsw-alias-bg-layer-1":"#0e0e0e","--dsw-alias-bg-layer-2":"#121212","--dsw-alias-bg-layer-3":"#151516","--dsw-alias-bg-layer-4":"#19191a","--dsw-alias-bg-overlay":"#171718","--dsw-alias-bg-skeleton":"#131314","--dsw-alias-bg-module-platform":"#131314","--dsw-alias-bg-mask-drop":"#060606","--dsw-alias-label-primary":"#c6c6cb","--dsw-alias-label-primary-dimmed":"#f0f0f2","--dsw-alias-label-primary-foreground":"#fafafa","--dsw-alias-label-primary-inverted":"#f0f0f2","--dsw-alias-label-secondary":"#8a8a94","--dsw-alias-label-tertiary":"#7d7d86","--dsw-alias-label-caption":"#7d7d86","--dsw-alias-label-dimmed":"#77777f","--dsw-alias-label-error":"#da4e4e","--dsw-alias-brand-primary":"#d92a3f","--dsw-alias-brand-primary-invert":"#e5243b","--dsw-alias-brand-text":"#d92a3f","--dsw-alias-link":"#d92a3f","--dsw-alias-border-l1":"#1b1b1b","--dsw-alias-border-l2":"#232323","--dsw-alias-border-l3":"#2a2a2b","--dsw-alias-border-l4":"#363637","--dsw-alias-interactive-bg-hover":"#151516","--dsw-alias-interactive-bg-hover-solid":"#19191a","--dsw-alias-interactive-bg-active":"#1d1d1d","--dsw-alias-interactive-bg-hover-accent":"#250d10","--dsw-alias-interactive-bg-hover-danger":"#240d0d","--dsw-alias-button-primary-fill":"#d92a3f","--dsw-alias-button-primary-hover":"#c22537","--dsw-alias-button-primary-dimmed":"#290d11","--dsw-alias-button-elevated-fill":"#121212","--dsw-alias-button-floating-fill":"#171718","--dsw-alias-button-floating-hover":"#1d1d1d","--dsw-alias-button-contrast-fill":"#f5f5f7","--dsw-alias-button-ghost-active-fill":"#171718","--dsw-alias-button-ghost-active-hover":"#1d1d1d","--dsw-alias-button-ghost-active-border":"#262627","--dsw-alias-state-error-primary":"#da4e4e","--dsw-alias-state-error-secondary":"#2d0f0f","--dsw-alias-state-success-primary":"#3fb950","--dsw-alias-state-warn-primary":"#f59e0b","--dsw-alias-state-warn-label":"#f59e0b","--dsw-alias-markdown-code-block":"#121212","--dsw-alias-markdown-code-block-banner":"#171718","--dsw-alias-markdown-citation":"#131314","--dsw-alias-markdown-placeholder":"#151516","--dsw-alias-markdown-tag":"#19191a","--dsw-alias-markdown-code-segment-selected":"#171718","--dsw-alias-markdown-code-segment-unselected":"#101010","--dsw-alias-scrollbar-bg-l1":"#171718","--dsw-alias-scrollbar-bg-l2":"#1f1f1f","--dsw-alias-scrollbar-hover-l1":"#232323","--dsw-alias-scrollbar-hover-l2":"#2a2a2b","--dsw-alias-switch-thumb":"#717173","--dsw-alias-toast-bg":"#1f1f1f","--dsw-alias-toast-label":"#c6c6cb","--dsw-alias-tooltip-bg":"#232323","--dsw-alias-menu-group-header-fill":"#121212","--dsw-menu-surface-fill":"#151516","--dsw-specific-sidebar-fill":"#101010","--dsw-specific-sidebar-nav-item-active":"#1b1b1b","--dsw-specific-bubble":"#121212","--dsw-specific-input-major":"#131314","--dsw-specific-menu":"#151516","--dsw-specific-selector":"#131314","--dsw-specific-tip":"#121212","--dsw-alias-file-diff-added-bg":"#0f1d11","--dsw-alias-file-diff-deleted-bg":"#200d0d","--dsw-alias-code-diff-added":"#122815","--dsw-alias-code-diff-deleted":"#2d0f0f","--dsw-font-markdown-base-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(28, 18, 19, 0.20), 0 4px 16px rgba(28, 18, 19, 0.30)","--dsw-elevation-panel":"0 0 0 .5px rgba(28, 18, 19, 0.20), 0 12px 32px rgba(28, 18, 19, 0.40)","--dsw-elevation-prominent":"0 0 0 .5px rgba(28, 18, 19, 0.20), 0 24px 48px rgba(28, 18, 19, 0.50)","--dsw-alias-markdown-inline-code":"#19191a","--dsw-alias-json-tree-hover":"#151516","--dsw-alias-json-tree-property":"#8a8a94","--dsw-alias-json-tree-punctuation":"#707078","--dsw-alias-json-tree-number":"#d92a3f","--dsw-alias-json-tree-keyword":"#d92a3f","--dsw-alias-json-tree-icon":"#707078","--dsw-alias-state-idle-primary":"#707078","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#df495b","--dsw-alias-state-warn-secondary":"#f59e0b","--dsw-alias-state-warn-tertiary":"#f59e0b","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#d92a3f","--dsw-alias-border-inverted":"#1b1b1b","--dsw-alias-border-inverted2":"#1b1b1b","--dsw-alias-card-fill":"#0e0e0e","--dsw-alias-card-tile-fill":"#121212","--dsw-alias-settings-card-fill":"#0e0e0e","--dsw-alias-settings-card-stroke":"#232323","--dsw-alias-onboarding-card-fill":"#0e0e0e","--dsw-alias-label-document-preview":"#8a8a94","--dsw-alias-label-primary-bluish":"#c6c6cb","--dsw-alias-label-shimmer":"#707078","--dsw-alias-label-deep-diving-shimmer":"#707078","--dsw-alias-label-on-color":"#fafafa","--dsw-alias-hovercard-label-primary":"#c6c6cb","--dsw-alias-hovercard-label-secondary":"#8a8a94","--dsw-alias-hovercard-label-tertiary":"#707078","--dsw-alias-hovercard-state-error":"#d32f2f","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#060606","--dsw-alias-bg-mask-2":"#060606","--dsw-alias-bg-mask-3":"#060606","--dsw-alias-bg-mask-photo":"#060606","--dsw-alias-bg-document-selection":"#250d10","--dsw-alias-button-info-fill":"#df4e5f","--dsw-alias-button-info-hover":"#e5243b","--dsw-alias-button-tool-bar-fill":"#171718","--dsw-alias-button-tool-bar-fill-invisible":"#060606","--dsw-alias-button-tool-bar-hover":"#1d1d1d","--dsw-alias-chart-tools":"#707078","--dsw-alias-chart-messages":"#8a8a94","--dsw-alias-chart-system":"#d92a3f","--dsw-alias-illustration-surface":"#121212","--dsw-alias-illustration-shadow":"#232323","--dsw-alias-illustration-backing":"#151516","--dsw-alias-trajectory-accent":"#d92a3f","--dsw-alias-menu-icon":"#8a8a94","--dsw-alias-tooltip-label":"#fafafa","--dsw-alias-tooltip-key-bg":"#151516","--dsw-alias-toast-action":"#d92a3f","--dsw-alias-onboarding-accent":"#d92a3f","--dsw-alias-onboarding-checkbox-border":"#2a2a2b","--dsw-alias-turn-trigger-bg":"#151516","--dsw-alias-turn-trigger-bg-hover":"#19191a","--dsw-alias-file-diff-added-gutter":"#0f1d11","--dsw-alias-file-diff-deleted-gutter":"#200d0d","--dsw-alias-file-diff-added-marker":"#122815","--dsw-alias-file-diff-deleted-marker":"#2d0f0f","--dsw-alias-bg-document-preview":"#121212","--dsw-alias-bg-multi-select":"#151516","--dsw-alias-border-l2-darkmode-thin":"#1b1b1b","--dsw-alias-card-fill-hover":"#1a1a1a","--dsw-alias-hovercard-bg":"#1b1b1b","--dsw-alias-illustration-background":"#0e0e0e","--dsw-alias-illustration-detail":"#8a8a94","--dsw-alias-illustration-inset":"#151516","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#707078","--dsw-alias-onboarding-secondary-fill":"#121212","--dsw-alias-state-business-tertiary":"#e77885","--dsw-specific-bubble-highlight":"#212121","--dsw-specific-file-upload-track":"#121212","--dsw-specific-guide-hero":"#0e0e0e","--dsw-specific-login-input":"#121212","--dsw-specific-sidebar-glass-fill":"#181818","--dsw-specific-sidebar-glass-hover":"#131314","--dsw-specific-sidebar-glass-collapsed-fill":"#151515","--dsw-specific-sidebar-glass-collapsed-hover":"#131314","--dsw-specific-sidebar-nav-item-active-accent":"#d92a3f","--dsw-specific-sidebar-right-flash":"#b11f31","--dsw-specific-sidebar-tint":"#101010","--dsw-specific-sidebar-wash-top":"#101010","--dsw-specific-sidebar-wash-top-clear":"#101010","--dsw-specific-sidebar-wash-bottom":"#101010","--dsw-specific-sidebar-wash-bottom-clear":"#101010","--dsw-alias-brand-primary-new-colorprimary-new-color":"#d92a3f","--dsw-linear-gradient-think":"linear-gradient(180deg, #080808 20.19%, #08080800 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #121212 20.19%, #12121200 100%)"},"light":{"--dsw-alias-bg-base":"#f4f4f7","--dsw-alias-bg-layer-1":"#f0f0f3","--dsw-alias-bg-layer-2":"#eeeef2","--dsw-alias-bg-layer-3":"#ededf0","--dsw-alias-bg-layer-4":"#ebebee","--dsw-alias-bg-overlay":"#ededf0","--dsw-alias-bg-skeleton":"#ededf0","--dsw-alias-bg-module-platform":"#eeeef2","--dsw-alias-bg-mask-drop":"#c3c3c6","--dsw-alias-label-primary":"#3a3a42","--dsw-alias-label-primary-dimmed":"#18181b","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#18181b","--dsw-alias-label-secondary":"#63626a","--dsw-alias-label-tertiary":"#6d6b72","--dsw-alias-label-caption":"#6e6d73","--dsw-alias-label-dimmed":"#706f77","--dsw-alias-label-error":"#d12222","--dsw-alias-brand-primary":"#c41e30","--dsw-alias-brand-primary-invert":"#c41e30","--dsw-alias-brand-text":"#c41e30","--dsw-alias-link":"#c41e30","--dsw-alias-border-l1":"#e5e5e9","--dsw-alias-border-l2":"#e0e0e3","--dsw-alias-border-l3":"#dadade","--dsw-alias-border-l4":"#d3d3d6","--dsw-alias-interactive-bg-hover":"#ededf0","--dsw-alias-interactive-bg-hover-solid":"#e9e9ec","--dsw-alias-interactive-bg-active":"#e7e7ea","--dsw-alias-interactive-bg-hover-accent":"#efdfe3","--dsw-alias-interactive-bg-hover-danger":"#f2dfe2","--dsw-alias-button-primary-fill":"#c41e30","--dsw-alias-button-primary-hover":"#c41e30","--dsw-alias-button-primary-dimmed":"#eedadf","--dsw-alias-button-elevated-fill":"#f0f0f3","--dsw-alias-button-floating-fill":"#eeeef2","--dsw-alias-button-floating-hover":"#e9e9ec","--dsw-alias-button-contrast-fill":"#56565d","--dsw-alias-button-ghost-active-fill":"#ebebee","--dsw-alias-button-ghost-active-hover":"#e7e7ea","--dsw-alias-button-ghost-active-border":"#dedee1","--dsw-alias-state-error-primary":"#d12222","--dsw-alias-state-error-secondary":"#f1dbde","--dsw-alias-state-success-primary":"#277231","--dsw-alias-state-warn-primary":"#92400e","--dsw-alias-state-warn-label":"#92400e","--dsw-alias-markdown-code-block":"#eeeef2","--dsw-alias-markdown-code-block-banner":"#ededf0","--dsw-alias-markdown-citation":"#eeeef2","--dsw-alias-markdown-placeholder":"#ededf0","--dsw-alias-markdown-tag":"#ebebee","--dsw-alias-markdown-code-segment-selected":"#ededf0","--dsw-alias-markdown-code-segment-unselected":"#f0f0f3","--dsw-alias-scrollbar-bg-l1":"#ebebee","--dsw-alias-scrollbar-bg-l2":"#e5e5e9","--dsw-alias-scrollbar-hover-l1":"#e1e1e5","--dsw-alias-scrollbar-hover-l2":"#dcdcdf","--dsw-alias-switch-thumb":"#ffffff","--dsw-alias-toast-bg":"#56565d","--dsw-alias-toast-label":"#f4f4f7","--dsw-alias-tooltip-bg":"#5b5b63","--dsw-alias-menu-group-header-fill":"#eeeef2","--dsw-menu-surface-fill":"#eeeef2","--dsw-specific-sidebar-fill":"#eeeef2","--dsw-specific-sidebar-nav-item-active":"#e9e9ec","--dsw-specific-bubble":"#eeeef2","--dsw-specific-input-major":"#eeeef2","--dsw-specific-menu":"#eeeef2","--dsw-specific-selector":"#eeeef2","--dsw-specific-tip":"#eeeef2","--dsw-alias-file-diff-added-bg":"#e6efea","--dsw-alias-file-diff-deleted-bg":"#f2e4e6","--dsw-alias-code-diff-added":"#deede3","--dsw-alias-code-diff-deleted":"#f1dbde","--dsw-font-markdown-base-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(40, 26, 27, 0.15), 0 4px 14px rgba(40, 26, 27, 0.07)","--dsw-elevation-panel":"0 0 0 .5px rgba(40, 26, 27, 0.15), 0 12px 30px rgba(40, 26, 27, 0.09)","--dsw-elevation-prominent":"0 0 0 .5px rgba(40, 26, 27, 0.15), 0 24px 50px rgba(40, 26, 27, 0.11)","--dsw-alias-markdown-inline-code":"#ebebee","--dsw-alias-json-tree-hover":"#ededf0","--dsw-alias-json-tree-property":"#68676f","--dsw-alias-json-tree-punctuation":"#8b8a91","--dsw-alias-json-tree-number":"#c41e30","--dsw-alias-json-tree-keyword":"#c41e30","--dsw-alias-json-tree-icon":"#8b8a91","--dsw-alias-state-idle-primary":"#8b8a91","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#bf1d2f","--dsw-alias-state-warn-secondary":"#92400e","--dsw-alias-state-warn-tertiary":"#92400e","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#c41e30","--dsw-alias-border-inverted":"#e5e5e9","--dsw-alias-border-inverted2":"#e5e5e9","--dsw-alias-card-fill":"#f0f0f3","--dsw-alias-card-tile-fill":"#eeeef2","--dsw-alias-settings-card-fill":"#f0f0f3","--dsw-alias-settings-card-stroke":"#e0e0e3","--dsw-alias-onboarding-card-fill":"#f0f0f3","--dsw-alias-label-document-preview":"#68676f","--dsw-alias-label-primary-bluish":"#3a3a42","--dsw-alias-label-shimmer":"#8b8a91","--dsw-alias-label-deep-diving-shimmer":"#8b8a91","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#3a3a42","--dsw-alias-hovercard-label-secondary":"#68676f","--dsw-alias-hovercard-label-tertiary":"#8b8a91","--dsw-alias-hovercard-state-error":"#dc2626","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#c3c3c6","--dsw-alias-bg-mask-2":"#c3c3c6","--dsw-alias-bg-mask-3":"#c3c3c6","--dsw-alias-bg-mask-photo":"#c3c3c6","--dsw-alias-bg-document-selection":"#efdfe3","--dsw-alias-button-info-fill":"#bb1d2e","--dsw-alias-button-info-hover":"#c41e30","--dsw-alias-button-tool-bar-fill":"#eeeef2","--dsw-alias-button-tool-bar-fill-invisible":"#c3c3c6","--dsw-alias-button-tool-bar-hover":"#e9e9ec","--dsw-alias-chart-tools":"#8b8a91","--dsw-alias-chart-messages":"#68676f","--dsw-alias-chart-system":"#c41e30","--dsw-alias-illustration-surface":"#eeeef2","--dsw-alias-illustration-shadow":"#e0e0e3","--dsw-alias-illustration-backing":"#ededf0","--dsw-alias-trajectory-accent":"#c41e30","--dsw-alias-menu-icon":"#68676f","--dsw-alias-tooltip-label":"#ffffff","--dsw-alias-tooltip-key-bg":"#ededf0","--dsw-alias-toast-action":"#c41e30","--dsw-alias-onboarding-accent":"#c41e30","--dsw-alias-onboarding-checkbox-border":"#dadade","--dsw-alias-turn-trigger-bg":"#ededf0","--dsw-alias-turn-trigger-bg-hover":"#e9e9ec","--dsw-alias-file-diff-added-gutter":"#e6efea","--dsw-alias-file-diff-deleted-gutter":"#f2e4e6","--dsw-alias-file-diff-added-marker":"#deede3","--dsw-alias-file-diff-deleted-marker":"#f1dbde","--dsw-alias-bg-document-preview":"#eeeef2","--dsw-alias-bg-multi-select":"#ededf0","--dsw-alias-border-l2-darkmode-thin":"#d8d8dc","--dsw-alias-card-fill-hover":"#f7f7f9","--dsw-alias-hovercard-bg":"#ebebee","--dsw-alias-illustration-background":"#f0f0f3","--dsw-alias-illustration-detail":"#68676f","--dsw-alias-illustration-inset":"#ededf0","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#8b8a91","--dsw-alias-onboarding-secondary-fill":"#eeeef2","--dsw-alias-state-business-tertiary":"#e55868","--dsw-specific-bubble-highlight":"#f9f9fb","--dsw-specific-file-upload-track":"#eeeef2","--dsw-specific-guide-hero":"#f0f0f3","--dsw-specific-login-input":"#eeeef2","--dsw-specific-sidebar-glass-fill":"#f7f7f9","--dsw-specific-sidebar-glass-hover":"#ededf0","--dsw-specific-sidebar-glass-collapsed-fill":"#f4f4f6","--dsw-specific-sidebar-glass-collapsed-hover":"#ededf0","--dsw-specific-sidebar-nav-item-active-accent":"#c41e30","--dsw-specific-sidebar-right-flash":"#981725","--dsw-specific-sidebar-tint":"#eeeef2","--dsw-specific-sidebar-wash-top":"#eeeef2","--dsw-specific-sidebar-wash-top-clear":"#eeeef2","--dsw-specific-sidebar-wash-bottom":"#eeeef2","--dsw-specific-sidebar-wash-bottom-clear":"#eeeef2","--dsw-alias-brand-primary-new-colorprimary-new-color":"#c41e30","--dsw-linear-gradient-think":"linear-gradient(180deg, #f4f4f7 20.19%, #f4f4f700 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #eeeef2 20.19%, #eeeef200 100%)"},"label":"@theme.knot"},"manuscript":{"dark":{"--dsw-alias-bg-base":"#211e18","--dsw-alias-bg-layer-1":"#26231d","--dsw-alias-bg-layer-2":"#2a2720","--dsw-alias-bg-layer-3":"#2e2a23","--dsw-alias-bg-layer-4":"#312e27","--dsw-alias-bg-overlay":"#302c25","--dsw-alias-bg-skeleton":"#2c2922","--dsw-alias-bg-module-platform":"#2c2922","--dsw-alias-bg-mask-drop":"#1a1813","--dsw-alias-label-primary":"#d8d0bc","--dsw-alias-label-primary-dimmed":"#efe8d6","--dsw-alias-label-primary-foreground":"#101c33","--dsw-alias-label-primary-inverted":"#efe8d6","--dsw-alias-label-secondary":"#ab9f84","--dsw-alias-label-tertiary":"#948c75","--dsw-alias-label-caption":"#9d9279","--dsw-alias-label-dimmed":"#938872","--dsw-alias-label-error":"#db6f67","--dsw-alias-brand-primary":"#8fa8e0","--dsw-alias-brand-primary-invert":"#8fa8e0","--dsw-alias-brand-text":"#8fa8e0","--dsw-alias-link":"#8fa8e0","--dsw-alias-border-l1":"#333028","--dsw-alias-border-l2":"#3b372f","--dsw-alias-border-l3":"#423e36","--dsw-alias-border-l4":"#4d493f","--dsw-alias-interactive-bg-hover":"#2e2a23","--dsw-alias-interactive-bg-hover-solid":"#312e27","--dsw-alias-interactive-bg-active":"#35322a","--dsw-alias-interactive-bg-hover-accent":"#303134","--dsw-alias-interactive-bg-hover-danger":"#39221b","--dsw-alias-button-primary-fill":"#8fa8e0","--dsw-alias-button-primary-hover":"#a8bce9","--dsw-alias-button-primary-dimmed":"#333438","--dsw-alias-button-elevated-fill":"#2a2720","--dsw-alias-button-floating-fill":"#302c25","--dsw-alias-button-floating-hover":"#35322a","--dsw-alias-button-contrast-fill":"#efe8d6","--dsw-alias-button-ghost-active-fill":"#302c25","--dsw-alias-button-ghost-active-hover":"#35322a","--dsw-alias-button-ghost-active-border":"#3e3a32","--dsw-alias-state-error-primary":"#db6f67","--dsw-alias-state-error-secondary":"#3f231c","--dsw-alias-state-success-primary":"#3fb950","--dsw-alias-state-warn-primary":"#f59e0b","--dsw-alias-state-warn-label":"#f59e0b","--dsw-alias-markdown-code-block":"#2a2720","--dsw-alias-markdown-code-block-banner":"#302c25","--dsw-alias-markdown-citation":"#2c2922","--dsw-alias-markdown-placeholder":"#2e2a23","--dsw-alias-markdown-tag":"#312e27","--dsw-alias-markdown-code-segment-selected":"#302c25","--dsw-alias-markdown-code-segment-unselected":"#28251f","--dsw-alias-scrollbar-bg-l1":"#302c25","--dsw-alias-scrollbar-bg-l2":"#37332c","--dsw-alias-scrollbar-hover-l1":"#3b372f","--dsw-alias-scrollbar-hover-l2":"#423e36","--dsw-alias-switch-thumb":"#868072","--dsw-alias-toast-bg":"#37332c","--dsw-alias-toast-label":"#d8d0bc","--dsw-alias-tooltip-bg":"#3b372f","--dsw-alias-menu-group-header-fill":"#2a2720","--dsw-menu-surface-fill":"#2e2a23","--dsw-specific-sidebar-fill":"#28251f","--dsw-specific-sidebar-nav-item-active":"#333028","--dsw-specific-bubble":"#2a2720","--dsw-specific-input-major":"#2c2922","--dsw-specific-menu":"#2e2a23","--dsw-specific-selector":"#2c2922","--dsw-specific-tip":"#2a2720","--dsw-alias-file-diff-added-bg":"#25311f","--dsw-alias-file-diff-deleted-bg":"#35211b","--dsw-alias-code-diff-added":"#263a22","--dsw-alias-code-diff-deleted":"#3f231c","--dsw-font-markdown-base-strong-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small":"12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-m-18-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-11":"11px/14px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-16":"16px/24px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-strong-11-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-s-14-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-11-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-strong-13-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-strong-16":"500 16px/24px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-12":"12px/18px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-strong-16-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-s-strong-14-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xl-24":"600 24px/32px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-s-strong-14":"500 14px/22px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-l-20-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-strong-12-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-13-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h2-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xl-24-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-13":"13px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-16-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-s-14":"14px/22px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h1-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table-head-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h3-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-strong-13":"500 13px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-m-18":"500 16px/28px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-family-brand":"\"Manrope\", \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-l-20":"500 20px/28px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h4-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-12-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-elevation-soft":"0 0 0 .5px rgba(18, 21, 28, 0.20), 0 4px 16px rgba(18, 21, 28, 0.30)","--dsw-elevation-panel":"0 0 0 .5px rgba(18, 21, 28, 0.20), 0 12px 32px rgba(18, 21, 28, 0.40)","--dsw-elevation-prominent":"0 0 0 .5px rgba(18, 21, 28, 0.20), 0 24px 48px rgba(18, 21, 28, 0.50)","--dsw-alias-markdown-inline-code":"#312e27","--dsw-alias-json-tree-hover":"#2e2a23","--dsw-alias-json-tree-property":"#ab9f84","--dsw-alias-json-tree-punctuation":"#8f856e","--dsw-alias-json-tree-number":"#8fa8e0","--dsw-alias-json-tree-keyword":"#8fa8e0","--dsw-alias-json-tree-icon":"#8f856e","--dsw-alias-state-idle-primary":"#8f856e","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#8fa8e0","--dsw-alias-state-warn-secondary":"#f59e0b","--dsw-alias-state-warn-tertiary":"#f59e0b","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#8fa8e0","--dsw-alias-border-inverted":"#333028","--dsw-alias-border-inverted2":"#333028","--dsw-alias-card-fill":"#26231d","--dsw-alias-card-tile-fill":"#2a2720","--dsw-alias-settings-card-fill":"#26231d","--dsw-alias-settings-card-stroke":"#3b372f","--dsw-alias-onboarding-card-fill":"#26231d","--dsw-alias-label-document-preview":"#ab9f84","--dsw-alias-label-primary-bluish":"#d8d0bc","--dsw-alias-label-shimmer":"#8f856e","--dsw-alias-label-deep-diving-shimmer":"#8f856e","--dsw-alias-label-on-color":"#101c33","--dsw-alias-hovercard-label-primary":"#d8d0bc","--dsw-alias-hovercard-label-secondary":"#ab9f84","--dsw-alias-hovercard-label-tertiary":"#8f856e","--dsw-alias-hovercard-state-error":"#c93a30","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#1a1813","--dsw-alias-bg-mask-2":"#1a1813","--dsw-alias-bg-mask-3":"#1a1813","--dsw-alias-bg-mask-photo":"#1a1813","--dsw-alias-bg-document-selection":"#303134","--dsw-alias-button-info-fill":"#8fa8e0","--dsw-alias-button-info-hover":"#8fa8e0","--dsw-alias-button-tool-bar-fill":"#302c25","--dsw-alias-button-tool-bar-fill-invisible":"#1a1813","--dsw-alias-button-tool-bar-hover":"#35322a","--dsw-alias-chart-tools":"#8f856e","--dsw-alias-chart-messages":"#ab9f84","--dsw-alias-chart-system":"#8fa8e0","--dsw-alias-illustration-surface":"#2a2720","--dsw-alias-illustration-shadow":"#3b372f","--dsw-alias-illustration-backing":"#2e2a23","--dsw-alias-trajectory-accent":"#8fa8e0","--dsw-alias-menu-icon":"#ab9f84","--dsw-alias-tooltip-label":"#101c33","--dsw-alias-tooltip-key-bg":"#2e2a23","--dsw-alias-toast-action":"#8fa8e0","--dsw-alias-onboarding-accent":"#8fa8e0","--dsw-alias-onboarding-checkbox-border":"#423e36","--dsw-alias-turn-trigger-bg":"#2e2a23","--dsw-alias-turn-trigger-bg-hover":"#312e27","--dsw-alias-file-diff-added-gutter":"#25311f","--dsw-alias-file-diff-deleted-gutter":"#35211b","--dsw-alias-file-diff-added-marker":"#263a22","--dsw-alias-file-diff-deleted-marker":"#3f231c","--dsw-alias-bg-document-preview":"#2a2720","--dsw-alias-bg-multi-select":"#2e2a23","--dsw-alias-border-l2-darkmode-thin":"#322f28","--dsw-alias-card-fill-hover":"#332f27","--dsw-alias-hovercard-bg":"#333028","--dsw-alias-illustration-background":"#26231d","--dsw-alias-illustration-detail":"#ab9f84","--dsw-alias-illustration-inset":"#2e2a23","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#8f856e","--dsw-alias-onboarding-secondary-fill":"#2a2720","--dsw-alias-state-business-tertiary":"#d7e0f4","--dsw-specific-bubble-highlight":"#3b372d","--dsw-specific-file-upload-track":"#2a2720","--dsw-specific-guide-hero":"#26231d","--dsw-specific-login-input":"#2a2720","--dsw-specific-sidebar-glass-fill":"#312d26","--dsw-specific-sidebar-glass-hover":"#2c2922","--dsw-specific-sidebar-glass-collapsed-fill":"#2e2a23","--dsw-specific-sidebar-glass-collapsed-hover":"#2c2922","--dsw-specific-sidebar-nav-item-active-accent":"#8fa8e0","--dsw-specific-sidebar-right-flash":"#6789d5","--dsw-specific-sidebar-tint":"#28251f","--dsw-specific-sidebar-wash-top":"#28251f","--dsw-specific-sidebar-wash-top-clear":"#28251f","--dsw-specific-sidebar-wash-bottom":"#28251f","--dsw-specific-sidebar-wash-bottom-clear":"#28251f","--dsw-alias-brand-primary-new-colorprimary-new-color":"#8fa8e0","--dsw-linear-gradient-think":"linear-gradient(180deg, #211e18 20.19%, #211e1800 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #2a2720 20.19%, #2a272000 100%)"},"light":{"--dsw-alias-bg-base":"#f1f0ea","--dsw-alias-bg-layer-1":"#edece6","--dsw-alias-bg-layer-2":"#ebeae4","--dsw-alias-bg-layer-3":"#e9e8e2","--dsw-alias-bg-layer-4":"#e7e6e0","--dsw-alias-bg-overlay":"#e9e8e2","--dsw-alias-bg-skeleton":"#e9e8e2","--dsw-alias-bg-module-platform":"#ebeae4","--dsw-alias-bg-mask-drop":"#c1c0bb","--dsw-alias-label-primary":"#322d22","--dsw-alias-label-primary-dimmed":"#1d1a12","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#1d1a12","--dsw-alias-label-secondary":"#6a604e","--dsw-alias-label-tertiary":"#706a5e","--dsw-alias-label-caption":"#736b5c","--dsw-alias-label-dimmed":"#6f695d","--dsw-alias-label-error":"#bc2f26","--dsw-alias-brand-primary":"#31549b","--dsw-alias-brand-primary-invert":"#31549b","--dsw-alias-brand-text":"#31549b","--dsw-alias-link":"#31549b","--dsw-alias-border-l1":"#e2e0da","--dsw-alias-border-l2":"#dcdbd4","--dsw-alias-border-l3":"#d6d5ce","--dsw-alias-border-l4":"#cfcdc6","--dsw-alias-interactive-bg-hover":"#e9e8e2","--dsw-alias-interactive-bg-hover-solid":"#e6e4de","--dsw-alias-interactive-bg-active":"#e4e2dc","--dsw-alias-interactive-bg-hover-accent":"#dee0e2","--dsw-alias-interactive-bg-hover-danger":"#ecddd6","--dsw-alias-button-primary-fill":"#31549b","--dsw-alias-button-primary-hover":"#31549b","--dsw-alias-button-primary-dimmed":"#dadde1","--dsw-alias-button-elevated-fill":"#edece6","--dsw-alias-button-floating-fill":"#ebeae4","--dsw-alias-button-floating-hover":"#e6e4de","--dsw-alias-button-contrast-fill":"#4f4a40","--dsw-alias-button-ghost-active-fill":"#e7e6e0","--dsw-alias-button-ghost-active-hover":"#e4e2dc","--dsw-alias-button-ghost-active-border":"#dad9d2","--dsw-alias-state-error-primary":"#bc2f26","--dsw-alias-state-error-secondary":"#ebd9d2","--dsw-alias-state-success-primary":"#267030","--dsw-alias-state-warn-primary":"#92400e","--dsw-alias-state-warn-label":"#92400e","--dsw-alias-markdown-code-block":"#ebeae4","--dsw-alias-markdown-code-block-banner":"#e9e8e2","--dsw-alias-markdown-citation":"#ebeae4","--dsw-alias-markdown-placeholder":"#e9e8e2","--dsw-alias-markdown-tag":"#e7e6e0","--dsw-alias-markdown-code-segment-selected":"#e9e8e2","--dsw-alias-markdown-code-segment-unselected":"#edece6","--dsw-alias-scrollbar-bg-l1":"#e7e6e0","--dsw-alias-scrollbar-bg-l2":"#e2e0da","--dsw-alias-scrollbar-hover-l1":"#deddd6","--dsw-alias-scrollbar-hover-l2":"#d8d7d0","--dsw-alias-switch-thumb":"#ffffff","--dsw-alias-toast-bg":"#4f4a40","--dsw-alias-toast-label":"#f1f0ea","--dsw-alias-tooltip-bg":"#545046","--dsw-alias-menu-group-header-fill":"#ebeae4","--dsw-menu-surface-fill":"#ebeae4","--dsw-specific-sidebar-fill":"#ebeae4","--dsw-specific-sidebar-nav-item-active":"#e6e4de","--dsw-specific-bubble":"#ebeae4","--dsw-specific-input-major":"#ebeae4","--dsw-specific-menu":"#ebeae4","--dsw-specific-selector":"#ebeae4","--dsw-specific-tip":"#ebeae4","--dsw-alias-file-diff-added-bg":"#e3ecde","--dsw-alias-file-diff-deleted-bg":"#ede1da","--dsw-alias-code-diff-added":"#dce9d8","--dsw-alias-code-diff-deleted":"#ebd9d2","--dsw-font-markdown-base-strong-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small":"12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-m-18-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-11":"11px/14px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-16":"16px/24px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-strong-11-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-s-14-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-11-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-strong-13-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-strong-16":"500 16px/24px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-12":"12px/18px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-strong-16-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-s-strong-14-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xl-24":"600 24px/32px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-s-strong-14":"500 14px/22px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-l-20-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-strong-12-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-13-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h2-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xl-24-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-13":"13px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-16-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-s-14":"14px/22px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h1-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table-head-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h3-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-strong-13":"500 13px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-m-18":"500 16px/28px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-family-brand":"\"Manrope\", \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-l-20":"500 20px/28px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h4-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-12-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-elevation-soft":"0 0 0 .5px rgba(26, 31, 40, 0.15), 0 4px 14px rgba(26, 31, 40, 0.07)","--dsw-elevation-panel":"0 0 0 .5px rgba(26, 31, 40, 0.15), 0 12px 30px rgba(26, 31, 40, 0.09)","--dsw-elevation-prominent":"0 0 0 .5px rgba(26, 31, 40, 0.15), 0 24px 50px rgba(26, 31, 40, 0.11)","--dsw-alias-markdown-inline-code":"#e7e6e0","--dsw-alias-json-tree-hover":"#e9e8e2","--dsw-alias-json-tree-property":"#6a604e","--dsw-alias-json-tree-punctuation":"#8c8475","--dsw-alias-json-tree-number":"#31549b","--dsw-alias-json-tree-keyword":"#31549b","--dsw-alias-json-tree-icon":"#8c8475","--dsw-alias-state-idle-primary":"#8c8475","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#31549b","--dsw-alias-state-warn-secondary":"#92400e","--dsw-alias-state-warn-tertiary":"#92400e","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#31549b","--dsw-alias-border-inverted":"#e2e0da","--dsw-alias-border-inverted2":"#e2e0da","--dsw-alias-card-fill":"#edece6","--dsw-alias-card-tile-fill":"#ebeae4","--dsw-alias-settings-card-fill":"#edece6","--dsw-alias-settings-card-stroke":"#dcdbd4","--dsw-alias-onboarding-card-fill":"#edece6","--dsw-alias-label-document-preview":"#6a604e","--dsw-alias-label-primary-bluish":"#322d22","--dsw-alias-label-shimmer":"#8c8475","--dsw-alias-label-deep-diving-shimmer":"#8c8475","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#322d22","--dsw-alias-hovercard-label-secondary":"#6a604e","--dsw-alias-hovercard-label-tertiary":"#8c8475","--dsw-alias-hovercard-state-error":"#bc2f26","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#c1c0bb","--dsw-alias-bg-mask-2":"#c1c0bb","--dsw-alias-bg-mask-3":"#c1c0bb","--dsw-alias-bg-mask-photo":"#c1c0bb","--dsw-alias-bg-document-selection":"#dee0e2","--dsw-alias-button-info-fill":"#31549b","--dsw-alias-button-info-hover":"#31549b","--dsw-alias-button-tool-bar-fill":"#ebeae4","--dsw-alias-button-tool-bar-fill-invisible":"#c1c0bb","--dsw-alias-button-tool-bar-hover":"#e6e4de","--dsw-alias-chart-tools":"#8c8475","--dsw-alias-chart-messages":"#6a604e","--dsw-alias-chart-system":"#31549b","--dsw-alias-illustration-surface":"#ebeae4","--dsw-alias-illustration-shadow":"#dcdbd4","--dsw-alias-illustration-backing":"#e9e8e2","--dsw-alias-trajectory-accent":"#31549b","--dsw-alias-menu-icon":"#6a604e","--dsw-alias-tooltip-label":"#ffffff","--dsw-alias-tooltip-key-bg":"#e9e8e2","--dsw-alias-toast-action":"#31549b","--dsw-alias-onboarding-accent":"#31549b","--dsw-alias-onboarding-checkbox-border":"#d6d5ce","--dsw-alias-turn-trigger-bg":"#e9e8e2","--dsw-alias-turn-trigger-bg-hover":"#e6e4de","--dsw-alias-file-diff-added-gutter":"#e3ecde","--dsw-alias-file-diff-deleted-gutter":"#ede1da","--dsw-alias-file-diff-added-marker":"#dce9d8","--dsw-alias-file-diff-deleted-marker":"#ebd9d2","--dsw-alias-bg-document-preview":"#ebeae4","--dsw-alias-bg-multi-select":"#e9e8e2","--dsw-alias-border-l2-darkmode-thin":"#d5d4cc","--dsw-alias-card-fill-hover":"#f2f1ed","--dsw-alias-hovercard-bg":"#e7e6e0","--dsw-alias-illustration-background":"#edece6","--dsw-alias-illustration-detail":"#6a604e","--dsw-alias-illustration-inset":"#e9e8e2","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#8c8475","--dsw-alias-onboarding-secondary-fill":"#ebeae4","--dsw-alias-state-business-tertiary":"#5c81cc","--dsw-specific-bubble-highlight":"#f8f8f6","--dsw-specific-file-upload-track":"#ebeae4","--dsw-specific-guide-hero":"#edece6","--dsw-specific-login-input":"#ebeae4","--dsw-specific-sidebar-glass-fill":"#f2f1ed","--dsw-specific-sidebar-glass-hover":"#e9e8e2","--dsw-specific-sidebar-glass-collapsed-fill":"#efefea","--dsw-specific-sidebar-glass-collapsed-hover":"#e9e8e2","--dsw-specific-sidebar-nav-item-active-accent":"#31549b","--dsw-specific-sidebar-right-flash":"#253f74","--dsw-specific-sidebar-tint":"#ebeae4","--dsw-specific-sidebar-wash-top":"#ebeae4","--dsw-specific-sidebar-wash-top-clear":"#ebeae4","--dsw-specific-sidebar-wash-bottom":"#ebeae4","--dsw-specific-sidebar-wash-bottom-clear":"#ebeae4","--dsw-alias-brand-primary-new-colorprimary-new-color":"#31549b","--dsw-linear-gradient-think":"linear-gradient(180deg, #f1f0ea 20.19%, #f1f0ea00 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #ebeae4 20.19%, #ebeae400 100%)"},"label":"@theme.manuscript"},"miami":{"dark":{"--dsw-alias-bg-base":"#140f1e","--dsw-alias-bg-layer-1":"#1a1524","--dsw-alias-bg-layer-2":"#1d1828","--dsw-alias-bg-layer-3":"#211c2c","--dsw-alias-bg-layer-4":"#252030","--dsw-alias-bg-overlay":"#231e2e","--dsw-alias-bg-skeleton":"#1f1a2a","--dsw-alias-bg-module-platform":"#1f1a2a","--dsw-alias-bg-mask-drop":"#100c18","--dsw-alias-label-primary":"#cfc7e8","--dsw-alias-label-primary-dimmed":"#efeaf9","--dsw-alias-label-primary-foreground":"#3c0a24","--dsw-alias-label-primary-inverted":"#efeaf9","--dsw-alias-label-secondary":"#968bbd","--dsw-alias-label-tertiary":"#887ea5","--dsw-alias-label-caption":"#897fad","--dsw-alias-label-dimmed":"#847ca0","--dsw-alias-label-error":"#ef5d78","--dsw-alias-brand-primary":"#f472b6","--dsw-alias-brand-primary-invert":"#f472b6","--dsw-alias-brand-text":"#f472b6","--dsw-alias-link":"#f472b6","--dsw-alias-border-l1":"#272132","--dsw-alias-border-l2":"#2e293a","--dsw-alias-border-l3":"#363042","--dsw-alias-border-l4":"#413b4e","--dsw-alias-interactive-bg-hover":"#211c2c","--dsw-alias-interactive-bg-hover-solid":"#252030","--dsw-alias-interactive-bg-active":"#292334","--dsw-alias-interactive-bg-hover-accent":"#331d33","--dsw-alias-interactive-bg-hover-danger":"#331a2b","--dsw-alias-button-primary-fill":"#f472b6","--dsw-alias-button-primary-hover":"#f78fc5","--dsw-alias-button-primary-dimmed":"#381f36","--dsw-alias-button-elevated-fill":"#1d1828","--dsw-alias-button-floating-fill":"#231e2e","--dsw-alias-button-floating-hover":"#292334","--dsw-alias-button-contrast-fill":"#efeaf9","--dsw-alias-button-ghost-active-fill":"#231e2e","--dsw-alias-button-ghost-active-hover":"#292334","--dsw-alias-button-ghost-active-border":"#322c3e","--dsw-alias-state-error-primary":"#ef5d78","--dsw-alias-state-error-secondary":"#3b1d2e","--dsw-alias-state-success-primary":"#3fb950","--dsw-alias-state-warn-primary":"#f59e0b","--dsw-alias-state-warn-label":"#f59e0b","--dsw-alias-markdown-code-block":"#1d1828","--dsw-alias-markdown-code-block-banner":"#231e2e","--dsw-alias-markdown-citation":"#1f1a2a","--dsw-alias-markdown-placeholder":"#211c2c","--dsw-alias-markdown-tag":"#252030","--dsw-alias-markdown-code-segment-selected":"#231e2e","--dsw-alias-markdown-code-segment-unselected":"#1b1626","--dsw-alias-scrollbar-bg-l1":"#231e2e","--dsw-alias-scrollbar-bg-l2":"#2a2536","--dsw-alias-scrollbar-hover-l1":"#2e293a","--dsw-alias-scrollbar-hover-l2":"#363042","--dsw-alias-switch-thumb":"#7b748d","--dsw-alias-toast-bg":"#2a2536","--dsw-alias-toast-label":"#cfc7e8","--dsw-alias-tooltip-bg":"#2e293a","--dsw-alias-menu-group-header-fill":"#1d1828","--dsw-menu-surface-fill":"#211c2c","--dsw-specific-sidebar-fill":"#1b1626","--dsw-specific-sidebar-nav-item-active":"#272132","--dsw-specific-bubble":"#1d1828","--dsw-specific-input-major":"#1f1a2a","--dsw-specific-menu":"#211c2c","--dsw-specific-selector":"#1f1a2a","--dsw-specific-tip":"#1d1828","--dsw-alias-file-diff-added-bg":"#192324","--dsw-alias-file-diff-deleted-bg":"#2e1829","--dsw-alias-code-diff-added":"#1c2e27","--dsw-alias-code-diff-deleted":"#3b1d2e","--dsw-font-markdown-base-strong-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(28, 18, 23, 0.20), 0 4px 16px rgba(28, 18, 23, 0.30)","--dsw-elevation-panel":"0 0 0 .5px rgba(28, 18, 23, 0.20), 0 12px 32px rgba(28, 18, 23, 0.40)","--dsw-elevation-prominent":"0 0 0 .5px rgba(28, 18, 23, 0.20), 0 24px 48px rgba(28, 18, 23, 0.50)","--dsw-alias-markdown-inline-code":"#252030","--dsw-alias-json-tree-hover":"#211c2c","--dsw-alias-json-tree-property":"#968bbd","--dsw-alias-json-tree-punctuation":"#7c729d","--dsw-alias-json-tree-number":"#f472b6","--dsw-alias-json-tree-keyword":"#f472b6","--dsw-alias-json-tree-icon":"#7c729d","--dsw-alias-state-idle-primary":"#7c729d","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#f472b6","--dsw-alias-state-warn-secondary":"#f59e0b","--dsw-alias-state-warn-tertiary":"#f59e0b","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#f472b6","--dsw-alias-border-inverted":"#272132","--dsw-alias-border-inverted2":"#272132","--dsw-alias-card-fill":"#1a1524","--dsw-alias-card-tile-fill":"#1d1828","--dsw-alias-settings-card-fill":"#1a1524","--dsw-alias-settings-card-stroke":"#2e293a","--dsw-alias-onboarding-card-fill":"#1a1524","--dsw-alias-label-document-preview":"#968bbd","--dsw-alias-label-primary-bluish":"#cfc7e8","--dsw-alias-label-shimmer":"#7c729d","--dsw-alias-label-deep-diving-shimmer":"#7c729d","--dsw-alias-label-on-color":"#3c0a24","--dsw-alias-hovercard-label-primary":"#cfc7e8","--dsw-alias-hovercard-label-secondary":"#968bbd","--dsw-alias-hovercard-label-tertiary":"#7c729d","--dsw-alias-hovercard-state-error":"#ef5d78","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#100c18","--dsw-alias-bg-mask-2":"#100c18","--dsw-alias-bg-mask-3":"#100c18","--dsw-alias-bg-mask-photo":"#100c18","--dsw-alias-bg-document-selection":"#331d33","--dsw-alias-button-info-fill":"#f472b6","--dsw-alias-button-info-hover":"#f472b6","--dsw-alias-button-tool-bar-fill":"#231e2e","--dsw-alias-button-tool-bar-fill-invisible":"#100c18","--dsw-alias-button-tool-bar-hover":"#292334","--dsw-alias-chart-tools":"#7c729d","--dsw-alias-chart-messages":"#968bbd","--dsw-alias-chart-system":"#f472b6","--dsw-alias-illustration-surface":"#1d1828","--dsw-alias-illustration-shadow":"#2e293a","--dsw-alias-illustration-backing":"#211c2c","--dsw-alias-trajectory-accent":"#f472b6","--dsw-alias-menu-icon":"#968bbd","--dsw-alias-tooltip-label":"#3c0a24","--dsw-alias-tooltip-key-bg":"#211c2c","--dsw-alias-toast-action":"#f472b6","--dsw-alias-onboarding-accent":"#f472b6","--dsw-alias-onboarding-checkbox-border":"#363042","--dsw-alias-turn-trigger-bg":"#211c2c","--dsw-alias-turn-trigger-bg-hover":"#252030","--dsw-alias-file-diff-added-gutter":"#192324","--dsw-alias-file-diff-deleted-gutter":"#2e1829","--dsw-alias-file-diff-added-marker":"#1c2e27","--dsw-alias-file-diff-deleted-marker":"#3b1d2e","--dsw-alias-bg-document-preview":"#1d1828","--dsw-alias-bg-multi-select":"#211c2c","--dsw-alias-border-l2-darkmode-thin":"#272331","--dsw-alias-card-fill-hover":"#241e32","--dsw-alias-hovercard-bg":"#272132","--dsw-alias-illustration-background":"#1a1524","--dsw-alias-illustration-detail":"#968bbd","--dsw-alias-illustration-inset":"#211c2c","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#7c729d","--dsw-alias-onboarding-secondary-fill":"#1d1828","--dsw-alias-state-business-tertiary":"#fbc7e2","--dsw-specific-bubble-highlight":"#2b233b","--dsw-specific-file-upload-track":"#1d1828","--dsw-specific-guide-hero":"#1a1524","--dsw-specific-login-input":"#1d1828","--dsw-specific-sidebar-glass-fill":"#221c30","--dsw-specific-sidebar-glass-hover":"#1f1a2a","--dsw-specific-sidebar-glass-collapsed-fill":"#201a2c","--dsw-specific-sidebar-glass-collapsed-hover":"#1f1a2a","--dsw-specific-sidebar-nav-item-active-accent":"#f472b6","--dsw-specific-sidebar-right-flash":"#f0439e","--dsw-specific-sidebar-tint":"#1b1626","--dsw-specific-sidebar-wash-top":"#1b1626","--dsw-specific-sidebar-wash-top-clear":"#1b1626","--dsw-specific-sidebar-wash-bottom":"#1b1626","--dsw-specific-sidebar-wash-bottom-clear":"#1b1626","--dsw-alias-brand-primary-new-colorprimary-new-color":"#f472b6","--dsw-linear-gradient-think":"linear-gradient(180deg, #140f1e 20.19%, #140f1e00 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #1d1828 20.19%, #1d182800 100%)"},"light":{"--dsw-alias-bg-base":"#f6f2f5","--dsw-alias-bg-layer-1":"#f2eef1","--dsw-alias-bg-layer-2":"#f0ecf0","--dsw-alias-bg-layer-3":"#efeaee","--dsw-alias-bg-layer-4":"#ede8ec","--dsw-alias-bg-overlay":"#efeaee","--dsw-alias-bg-skeleton":"#efeaee","--dsw-alias-bg-module-platform":"#f0ecf0","--dsw-alias-bg-mask-drop":"#c5c2c4","--dsw-alias-label-primary":"#3c3244","--dsw-alias-label-primary-dimmed":"#241c2b","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#241c2b","--dsw-alias-label-secondary":"#6b5f74","--dsw-alias-label-tertiary":"#756b7a","--dsw-alias-label-caption":"#766c7c","--dsw-alias-label-dimmed":"#736879","--dsw-alias-label-error":"#c22f4f","--dsw-alias-brand-primary":"#b0246f","--dsw-alias-brand-primary-invert":"#b0246f","--dsw-alias-brand-text":"#b0246f","--dsw-alias-link":"#b0246f","--dsw-alias-border-l1":"#e7e3e7","--dsw-alias-border-l2":"#e2dde2","--dsw-alias-border-l3":"#dcd7dc","--dsw-alias-border-l4":"#d5cfd5","--dsw-alias-interactive-bg-hover":"#efeaee","--dsw-alias-interactive-bg-hover-solid":"#ebe6ea","--dsw-alias-interactive-bg-active":"#e9e5e9","--dsw-alias-interactive-bg-hover-accent":"#efdde8","--dsw-alias-interactive-bg-hover-danger":"#f1dfe4","--dsw-alias-button-primary-fill":"#b0246f","--dsw-alias-button-primary-hover":"#b0246f","--dsw-alias-button-primary-dimmed":"#eed9e5","--dsw-alias-button-elevated-fill":"#f2eef1","--dsw-alias-button-floating-fill":"#f0ecf0","--dsw-alias-button-floating-hover":"#ebe6ea","--dsw-alias-button-contrast-fill":"#584f5f","--dsw-alias-button-ghost-active-fill":"#ede8ec","--dsw-alias-button-ghost-active-hover":"#e9e5e9","--dsw-alias-button-ghost-active-border":"#e0dbe0","--dsw-alias-state-error-primary":"#c22f4f","--dsw-alias-state-error-secondary":"#f0dbe1","--dsw-alias-state-success-primary":"#277231","--dsw-alias-state-warn-primary":"#92400e","--dsw-alias-state-warn-label":"#92400e","--dsw-alias-markdown-code-block":"#f0ecf0","--dsw-alias-markdown-code-block-banner":"#efeaee","--dsw-alias-markdown-citation":"#f0ecf0","--dsw-alias-markdown-placeholder":"#efeaee","--dsw-alias-markdown-tag":"#ede8ec","--dsw-alias-markdown-code-segment-selected":"#efeaee","--dsw-alias-markdown-code-segment-unselected":"#f2eef1","--dsw-alias-scrollbar-bg-l1":"#ede8ec","--dsw-alias-scrollbar-bg-l2":"#e7e3e7","--dsw-alias-scrollbar-hover-l1":"#e3dfe3","--dsw-alias-scrollbar-hover-l2":"#ded9de","--dsw-alias-switch-thumb":"#ffffff","--dsw-alias-toast-bg":"#584f5f","--dsw-alias-toast-label":"#f6f2f5","--dsw-alias-tooltip-bg":"#5d5564","--dsw-alias-menu-group-header-fill":"#f0ecf0","--dsw-menu-surface-fill":"#f0ecf0","--dsw-specific-sidebar-fill":"#f0ecf0","--dsw-specific-sidebar-nav-item-active":"#ebe6ea","--dsw-specific-bubble":"#f0ecf0","--dsw-specific-input-major":"#f0ecf0","--dsw-specific-menu":"#f0ecf0","--dsw-specific-selector":"#f0ecf0","--dsw-specific-tip":"#f0ecf0","--dsw-alias-file-diff-added-bg":"#e7ede8","--dsw-alias-file-diff-deleted-bg":"#f2e2e8","--dsw-alias-code-diff-added":"#e0ebe1","--dsw-alias-code-diff-deleted":"#f0dbe1","--dsw-font-markdown-base-strong-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Space Grotesk\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(40, 26, 34, 0.15), 0 4px 14px rgba(40, 26, 34, 0.07)","--dsw-elevation-panel":"0 0 0 .5px rgba(40, 26, 34, 0.15), 0 12px 30px rgba(40, 26, 34, 0.09)","--dsw-elevation-prominent":"0 0 0 .5px rgba(40, 26, 34, 0.15), 0 24px 50px rgba(40, 26, 34, 0.11)","--dsw-alias-markdown-inline-code":"#ede8ec","--dsw-alias-json-tree-hover":"#efeaee","--dsw-alias-json-tree-property":"#6b5f74","--dsw-alias-json-tree-punctuation":"#8e8494","--dsw-alias-json-tree-number":"#b0246f","--dsw-alias-json-tree-keyword":"#b0246f","--dsw-alias-json-tree-icon":"#8e8494","--dsw-alias-state-idle-primary":"#8e8494","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#b0246f","--dsw-alias-state-warn-secondary":"#92400e","--dsw-alias-state-warn-tertiary":"#92400e","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#b0246f","--dsw-alias-border-inverted":"#e7e3e7","--dsw-alias-border-inverted2":"#e7e3e7","--dsw-alias-card-fill":"#f2eef1","--dsw-alias-card-tile-fill":"#f0ecf0","--dsw-alias-settings-card-fill":"#f2eef1","--dsw-alias-settings-card-stroke":"#e2dde2","--dsw-alias-onboarding-card-fill":"#f2eef1","--dsw-alias-label-document-preview":"#6b5f74","--dsw-alias-label-primary-bluish":"#3c3244","--dsw-alias-label-shimmer":"#8e8494","--dsw-alias-label-deep-diving-shimmer":"#8e8494","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#3c3244","--dsw-alias-hovercard-label-secondary":"#6b5f74","--dsw-alias-hovercard-label-tertiary":"#8e8494","--dsw-alias-hovercard-state-error":"#c22f4f","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#c5c2c4","--dsw-alias-bg-mask-2":"#c5c2c4","--dsw-alias-bg-mask-3":"#c5c2c4","--dsw-alias-bg-mask-photo":"#c5c2c4","--dsw-alias-bg-document-selection":"#efdde8","--dsw-alias-button-info-fill":"#b0246f","--dsw-alias-button-info-hover":"#b0246f","--dsw-alias-button-tool-bar-fill":"#f0ecf0","--dsw-alias-button-tool-bar-fill-invisible":"#c5c2c4","--dsw-alias-button-tool-bar-hover":"#ebe6ea","--dsw-alias-chart-tools":"#8e8494","--dsw-alias-chart-messages":"#6b5f74","--dsw-alias-chart-system":"#b0246f","--dsw-alias-illustration-surface":"#f0ecf0","--dsw-alias-illustration-shadow":"#e2dde2","--dsw-alias-illustration-backing":"#efeaee","--dsw-alias-trajectory-accent":"#b0246f","--dsw-alias-menu-icon":"#6b5f74","--dsw-alias-tooltip-label":"#ffffff","--dsw-alias-tooltip-key-bg":"#efeaee","--dsw-alias-toast-action":"#b0246f","--dsw-alias-onboarding-accent":"#b0246f","--dsw-alias-onboarding-checkbox-border":"#dcd7dc","--dsw-alias-turn-trigger-bg":"#efeaee","--dsw-alias-turn-trigger-bg-hover":"#ebe6ea","--dsw-alias-file-diff-added-gutter":"#e7ede8","--dsw-alias-file-diff-deleted-gutter":"#f2e2e8","--dsw-alias-file-diff-added-marker":"#e0ebe1","--dsw-alias-file-diff-deleted-marker":"#f0dbe1","--dsw-alias-bg-document-preview":"#f0ecf0","--dsw-alias-bg-multi-select":"#efeaee","--dsw-alias-border-l2-darkmode-thin":"#dbd5db","--dsw-alias-card-fill-hover":"#f7f5f7","--dsw-alias-hovercard-bg":"#ede8ec","--dsw-alias-illustration-background":"#f2eef1","--dsw-alias-illustration-detail":"#6b5f74","--dsw-alias-illustration-inset":"#efeaee","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#8e8494","--dsw-alias-onboarding-secondary-fill":"#f0ecf0","--dsw-alias-state-business-tertiary":"#dc549d","--dsw-specific-bubble-highlight":"#fbf9fb","--dsw-specific-file-upload-track":"#f0ecf0","--dsw-specific-guide-hero":"#f2eef1","--dsw-specific-login-input":"#f0ecf0","--dsw-specific-sidebar-glass-fill":"#f7f5f7","--dsw-specific-sidebar-glass-hover":"#efeaee","--dsw-specific-sidebar-glass-collapsed-fill":"#f4f2f4","--dsw-specific-sidebar-glass-collapsed-hover":"#efeaee","--dsw-specific-sidebar-nav-item-active-accent":"#b0246f","--dsw-specific-sidebar-right-flash":"#861b54","--dsw-specific-sidebar-tint":"#f0ecf0","--dsw-specific-sidebar-wash-top":"#f0ecf0","--dsw-specific-sidebar-wash-top-clear":"#f0ecf0","--dsw-specific-sidebar-wash-bottom":"#f0ecf0","--dsw-specific-sidebar-wash-bottom-clear":"#f0ecf0","--dsw-alias-brand-primary-new-colorprimary-new-color":"#b0246f","--dsw-linear-gradient-think":"linear-gradient(180deg, #f6f2f5 20.19%, #f6f2f500 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #f0ecf0 20.19%, #f0ecf000 100%)"},"label":"@theme.miami"},"phosphor":{"dark":{"--dsw-alias-bg-base":"#0a0f0a","--dsw-alias-bg-layer-1":"#101510","--dsw-alias-bg-layer-2":"#141914","--dsw-alias-bg-layer-3":"#181e18","--dsw-alias-bg-layer-4":"#1c221c","--dsw-alias-bg-overlay":"#1a201a","--dsw-alias-bg-skeleton":"#161c16","--dsw-alias-bg-module-platform":"#161c16","--dsw-alias-bg-mask-drop":"#080c08","--dsw-alias-label-primary":"#cfe0cf","--dsw-alias-label-primary-dimmed":"#e8f5e9","--dsw-alias-label-primary-foreground":"#07120a","--dsw-alias-label-primary-inverted":"#e8f5e9","--dsw-alias-label-secondary":"#93ac95","--dsw-alias-label-tertiary":"#788d79","--dsw-alias-label-caption":"#859c87","--dsw-alias-label-dimmed":"#6f8370","--dsw-alias-label-error":"#db5454","--dsw-alias-brand-primary":"#4ade80","--dsw-alias-brand-primary-invert":"#4ade80","--dsw-alias-brand-text":"#4ade80","--dsw-alias-link":"#4ade80","--dsw-alias-border-l1":"#1e241e","--dsw-alias-border-l2":"#262c26","--dsw-alias-border-l3":"#2d352d","--dsw-alias-border-l4":"#394139","--dsw-alias-interactive-bg-hover":"#181e18","--dsw-alias-interactive-bg-hover-solid":"#1c221c","--dsw-alias-interactive-bg-active":"#202620","--dsw-alias-interactive-bg-hover-accent":"#132c1b","--dsw-alias-interactive-bg-hover-danger":"#26130f","--dsw-alias-button-primary-fill":"#4ade80","--dsw-alias-button-primary-hover":"#6ee79b","--dsw-alias-button-primary-dimmed":"#14301d","--dsw-alias-button-elevated-fill":"#141914","--dsw-alias-button-floating-fill":"#1a201a","--dsw-alias-button-floating-hover":"#202620","--dsw-alias-button-contrast-fill":"#e8f5e9","--dsw-alias-button-ghost-active-fill":"#1a201a","--dsw-alias-button-ghost-active-hover":"#202620","--dsw-alias-button-ghost-active-border":"#2a302a","--dsw-alias-state-error-primary":"#db5454","--dsw-alias-state-error-secondary":"#2e1511","--dsw-alias-state-success-primary":"#3fb950","--dsw-alias-state-warn-primary":"#f59e0b","--dsw-alias-state-warn-label":"#f59e0b","--dsw-alias-markdown-code-block":"#141914","--dsw-alias-markdown-code-block-banner":"#1a201a","--dsw-alias-markdown-citation":"#161c16","--dsw-alias-markdown-placeholder":"#181e18","--dsw-alias-markdown-tag":"#1c221c","--dsw-alias-markdown-code-segment-selected":"#1a201a","--dsw-alias-markdown-code-segment-unselected":"#121712","--dsw-alias-scrollbar-bg-l1":"#1a201a","--dsw-alias-scrollbar-bg-l2":"#222822","--dsw-alias-scrollbar-hover-l1":"#262c26","--dsw-alias-scrollbar-hover-l2":"#2d352d","--dsw-alias-switch-thumb":"#768276","--dsw-alias-toast-bg":"#222822","--dsw-alias-toast-label":"#cfe0cf","--dsw-alias-tooltip-bg":"#262c26","--dsw-alias-menu-group-header-fill":"#141914","--dsw-menu-surface-fill":"#181e18","--dsw-specific-sidebar-fill":"#121712","--dsw-specific-sidebar-nav-item-active":"#1e241e","--dsw-specific-bubble":"#141914","--dsw-specific-input-major":"#161c16","--dsw-specific-menu":"#181e18","--dsw-specific-selector":"#161c16","--dsw-specific-tip":"#141914","--dsw-alias-file-diff-added-bg":"#102312","--dsw-alias-file-diff-deleted-bg":"#22130e","--dsw-alias-code-diff-added":"#142e17","--dsw-alias-code-diff-deleted":"#2e1511","--dsw-font-markdown-base-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(18, 28, 22, 0.20), 0 4px 16px rgba(18, 28, 22, 0.30)","--dsw-elevation-panel":"0 0 0 .5px rgba(18, 28, 22, 0.20), 0 12px 32px rgba(18, 28, 22, 0.40)","--dsw-elevation-prominent":"0 0 0 .5px rgba(18, 28, 22, 0.20), 0 24px 48px rgba(18, 28, 22, 0.50)","--dsw-alias-markdown-inline-code":"#1c221c","--dsw-alias-json-tree-hover":"#181e18","--dsw-alias-json-tree-property":"#93ac95","--dsw-alias-json-tree-punctuation":"#788d79","--dsw-alias-json-tree-number":"#4ade80","--dsw-alias-json-tree-keyword":"#4ade80","--dsw-alias-json-tree-icon":"#788d79","--dsw-alias-state-idle-primary":"#788d79","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#4ade80","--dsw-alias-state-warn-secondary":"#f59e0b","--dsw-alias-state-warn-tertiary":"#f59e0b","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#4ade80","--dsw-alias-border-inverted":"#1e241e","--dsw-alias-border-inverted2":"#1e241e","--dsw-alias-card-fill":"#101510","--dsw-alias-card-tile-fill":"#141914","--dsw-alias-settings-card-fill":"#101510","--dsw-alias-settings-card-stroke":"#262c26","--dsw-alias-onboarding-card-fill":"#101510","--dsw-alias-label-document-preview":"#93ac95","--dsw-alias-label-primary-bluish":"#cfe0cf","--dsw-alias-label-shimmer":"#788d79","--dsw-alias-label-deep-diving-shimmer":"#788d79","--dsw-alias-label-on-color":"#07120a","--dsw-alias-hovercard-label-primary":"#cfe0cf","--dsw-alias-hovercard-label-secondary":"#93ac95","--dsw-alias-hovercard-label-tertiary":"#788d79","--dsw-alias-hovercard-state-error":"#d32f2f","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#080c08","--dsw-alias-bg-mask-2":"#080c08","--dsw-alias-bg-mask-3":"#080c08","--dsw-alias-bg-mask-photo":"#080c08","--dsw-alias-bg-document-selection":"#132c1b","--dsw-alias-button-info-fill":"#4ade80","--dsw-alias-button-info-hover":"#4ade80","--dsw-alias-button-tool-bar-fill":"#1a201a","--dsw-alias-button-tool-bar-fill-invisible":"#080c08","--dsw-alias-button-tool-bar-hover":"#202620","--dsw-alias-chart-tools":"#788d79","--dsw-alias-chart-messages":"#93ac95","--dsw-alias-chart-system":"#4ade80","--dsw-alias-illustration-surface":"#141914","--dsw-alias-illustration-shadow":"#262c26","--dsw-alias-illustration-backing":"#181e18","--dsw-alias-trajectory-accent":"#4ade80","--dsw-alias-menu-icon":"#93ac95","--dsw-alias-tooltip-label":"#07120a","--dsw-alias-tooltip-key-bg":"#181e18","--dsw-alias-toast-action":"#4ade80","--dsw-alias-onboarding-accent":"#4ade80","--dsw-alias-onboarding-checkbox-border":"#2d352d","--dsw-alias-turn-trigger-bg":"#181e18","--dsw-alias-turn-trigger-bg-hover":"#1c221c","--dsw-alias-file-diff-added-gutter":"#102312","--dsw-alias-file-diff-deleted-gutter":"#22130e","--dsw-alias-file-diff-added-marker":"#142e17","--dsw-alias-file-diff-deleted-marker":"#2e1511","--dsw-alias-bg-document-preview":"#141914","--dsw-alias-bg-multi-select":"#181e18","--dsw-alias-border-l2-darkmode-thin":"#1f241f","--dsw-alias-card-fill-hover":"#1b221b","--dsw-alias-hovercard-bg":"#1e241e","--dsw-alias-illustration-background":"#101510","--dsw-alias-illustration-detail":"#93ac95","--dsw-alias-illustration-inset":"#181e18","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#788d79","--dsw-alias-onboarding-secondary-fill":"#141914","--dsw-alias-state-business-tertiary":"#98ecb6","--dsw-specific-bubble-highlight":"#222a22","--dsw-specific-file-upload-track":"#141914","--dsw-specific-guide-hero":"#101510","--dsw-specific-login-input":"#141914","--dsw-specific-sidebar-glass-fill":"#192019","--dsw-specific-sidebar-glass-hover":"#161c16","--dsw-specific-sidebar-glass-collapsed-fill":"#161d16","--dsw-specific-sidebar-glass-collapsed-hover":"#161c16","--dsw-specific-sidebar-nav-item-active-accent":"#4ade80","--dsw-specific-sidebar-right-flash":"#26cf64","--dsw-specific-sidebar-tint":"#121712","--dsw-specific-sidebar-wash-top":"#121712","--dsw-specific-sidebar-wash-top-clear":"#121712","--dsw-specific-sidebar-wash-bottom":"#121712","--dsw-specific-sidebar-wash-bottom-clear":"#121712","--dsw-alias-brand-primary-new-colorprimary-new-color":"#4ade80","--dsw-linear-gradient-think":"linear-gradient(180deg, #0a0f0a 20.19%, #0a0f0a00 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #141914 20.19%, #14191400 100%)"},"light":{"--dsw-alias-bg-base":"#f1f4f1","--dsw-alias-bg-layer-1":"#edf0ed","--dsw-alias-bg-layer-2":"#ebeeeb","--dsw-alias-bg-layer-3":"#e9ece9","--dsw-alias-bg-layer-4":"#e7eae7","--dsw-alias-bg-overlay":"#e9ece9","--dsw-alias-bg-skeleton":"#e9ece9","--dsw-alias-bg-module-platform":"#ebeeeb","--dsw-alias-bg-mask-drop":"#c1c3c1","--dsw-alias-label-primary":"#2a352b","--dsw-alias-label-primary-dimmed":"#16201a","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#16201a","--dsw-alias-label-secondary":"#536755","--dsw-alias-label-tertiary":"#647365","--dsw-alias-label-caption":"#5f6f61","--dsw-alias-label-dimmed":"#637265","--dsw-alias-label-error":"#cf2121","--dsw-alias-brand-primary":"#10693a","--dsw-alias-brand-primary-invert":"#10693a","--dsw-alias-brand-text":"#10693a","--dsw-alias-link":"#10693a","--dsw-alias-border-l1":"#e1e5e1","--dsw-alias-border-l2":"#dbdfdb","--dsw-alias-border-l3":"#d5d9d5","--dsw-alias-border-l4":"#cdd2cd","--dsw-alias-interactive-bg-hover":"#e9ece9","--dsw-alias-interactive-bg-hover-solid":"#e5e9e5","--dsw-alias-interactive-bg-active":"#e3e7e3","--dsw-alias-interactive-bg-hover-accent":"#dbe6df","--dsw-alias-interactive-bg-hover-danger":"#efdfdd","--dsw-alias-button-primary-fill":"#10693a","--dsw-alias-button-primary-hover":"#10693a","--dsw-alias-button-primary-dimmed":"#d6e3db","--dsw-alias-button-elevated-fill":"#edf0ed","--dsw-alias-button-floating-fill":"#ebeeeb","--dsw-alias-button-floating-hover":"#e5e9e5","--dsw-alias-button-contrast-fill":"#485249","--dsw-alias-button-ghost-active-fill":"#e7eae7","--dsw-alias-button-ghost-active-hover":"#e3e7e3","--dsw-alias-button-ghost-active-border":"#d9ddd9","--dsw-alias-state-error-primary":"#cf2121","--dsw-alias-state-error-secondary":"#eedbd9","--dsw-alias-state-success-primary":"#267131","--dsw-alias-state-warn-primary":"#92400e","--dsw-alias-state-warn-label":"#92400e","--dsw-alias-markdown-code-block":"#ebeeeb","--dsw-alias-markdown-code-block-banner":"#e9ece9","--dsw-alias-markdown-citation":"#ebeeeb","--dsw-alias-markdown-placeholder":"#e9ece9","--dsw-alias-markdown-tag":"#e7eae7","--dsw-alias-markdown-code-segment-selected":"#e9ece9","--dsw-alias-markdown-code-segment-unselected":"#edf0ed","--dsw-alias-scrollbar-bg-l1":"#e7eae7","--dsw-alias-scrollbar-bg-l2":"#e1e5e1","--dsw-alias-scrollbar-hover-l1":"#dde1dd","--dsw-alias-scrollbar-hover-l2":"#d7dbd7","--dsw-alias-switch-thumb":"#ffffff","--dsw-alias-toast-bg":"#485249","--dsw-alias-toast-label":"#f1f4f1","--dsw-alias-tooltip-bg":"#4e574f","--dsw-alias-menu-group-header-fill":"#ebeeeb","--dsw-menu-surface-fill":"#ebeeeb","--dsw-specific-sidebar-fill":"#ebeeeb","--dsw-specific-sidebar-nav-item-active":"#e5e9e5","--dsw-specific-bubble":"#ebeeeb","--dsw-specific-input-major":"#ebeeeb","--dsw-specific-menu":"#ebeeeb","--dsw-specific-selector":"#ebeeeb","--dsw-specific-tip":"#ebeeeb","--dsw-alias-file-diff-added-bg":"#e3efe4","--dsw-alias-file-diff-deleted-bg":"#efe4e1","--dsw-alias-code-diff-added":"#dcedde","--dsw-alias-code-diff-deleted":"#eedbd9","--dsw-font-markdown-base-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"Instrument Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(26, 40, 33, 0.15), 0 4px 14px rgba(26, 40, 33, 0.07)","--dsw-elevation-panel":"0 0 0 .5px rgba(26, 40, 33, 0.15), 0 12px 30px rgba(26, 40, 33, 0.09)","--dsw-elevation-prominent":"0 0 0 .5px rgba(26, 40, 33, 0.15), 0 24px 50px rgba(26, 40, 33, 0.11)","--dsw-alias-markdown-inline-code":"#e7eae7","--dsw-alias-json-tree-hover":"#e9ece9","--dsw-alias-json-tree-property":"#566b58","--dsw-alias-json-tree-punctuation":"#7d8d7e","--dsw-alias-json-tree-number":"#10693a","--dsw-alias-json-tree-keyword":"#10693a","--dsw-alias-json-tree-icon":"#7d8d7e","--dsw-alias-state-idle-primary":"#7d8d7e","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#10693a","--dsw-alias-state-warn-secondary":"#92400e","--dsw-alias-state-warn-tertiary":"#92400e","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#10693a","--dsw-alias-border-inverted":"#e1e5e1","--dsw-alias-border-inverted2":"#e1e5e1","--dsw-alias-card-fill":"#edf0ed","--dsw-alias-card-tile-fill":"#ebeeeb","--dsw-alias-settings-card-fill":"#edf0ed","--dsw-alias-settings-card-stroke":"#dbdfdb","--dsw-alias-onboarding-card-fill":"#edf0ed","--dsw-alias-label-document-preview":"#566b58","--dsw-alias-label-primary-bluish":"#2a352b","--dsw-alias-label-shimmer":"#7d8d7e","--dsw-alias-label-deep-diving-shimmer":"#7d8d7e","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#2a352b","--dsw-alias-hovercard-label-secondary":"#566b58","--dsw-alias-hovercard-label-tertiary":"#7d8d7e","--dsw-alias-hovercard-state-error":"#dc2626","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#c1c3c1","--dsw-alias-bg-mask-2":"#c1c3c1","--dsw-alias-bg-mask-3":"#c1c3c1","--dsw-alias-bg-mask-photo":"#c1c3c1","--dsw-alias-bg-document-selection":"#dbe6df","--dsw-alias-button-info-fill":"#10693a","--dsw-alias-button-info-hover":"#10693a","--dsw-alias-button-tool-bar-fill":"#ebeeeb","--dsw-alias-button-tool-bar-fill-invisible":"#c1c3c1","--dsw-alias-button-tool-bar-hover":"#e5e9e5","--dsw-alias-chart-tools":"#7d8d7e","--dsw-alias-chart-messages":"#566b58","--dsw-alias-chart-system":"#10693a","--dsw-alias-illustration-surface":"#ebeeeb","--dsw-alias-illustration-shadow":"#dbdfdb","--dsw-alias-illustration-backing":"#e9ece9","--dsw-alias-trajectory-accent":"#10693a","--dsw-alias-menu-icon":"#566b58","--dsw-alias-tooltip-label":"#ffffff","--dsw-alias-tooltip-key-bg":"#e9ece9","--dsw-alias-toast-action":"#10693a","--dsw-alias-onboarding-accent":"#10693a","--dsw-alias-onboarding-checkbox-border":"#d5d9d5","--dsw-alias-turn-trigger-bg":"#e9ece9","--dsw-alias-turn-trigger-bg-hover":"#e5e9e5","--dsw-alias-file-diff-added-gutter":"#e3efe4","--dsw-alias-file-diff-deleted-gutter":"#efe4e1","--dsw-alias-file-diff-added-marker":"#dcedde","--dsw-alias-file-diff-deleted-marker":"#eedbd9","--dsw-alias-bg-document-preview":"#ebeeeb","--dsw-alias-bg-multi-select":"#e9ece9","--dsw-alias-border-l2-darkmode-thin":"#d3d8d3","--dsw-alias-card-fill-hover":"#f3f5f3","--dsw-alias-hovercard-bg":"#e7eae7","--dsw-alias-illustration-background":"#edf0ed","--dsw-alias-illustration-detail":"#566b58","--dsw-alias-illustration-inset":"#e9ece9","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#7d8d7e","--dsw-alias-onboarding-secondary-fill":"#ebeeeb","--dsw-alias-state-business-tertiary":"#1cb966","--dsw-specific-bubble-highlight":"#f9faf9","--dsw-specific-file-upload-track":"#ebeeeb","--dsw-specific-guide-hero":"#edf0ed","--dsw-specific-login-input":"#ebeeeb","--dsw-specific-sidebar-glass-fill":"#f3f5f3","--dsw-specific-sidebar-glass-hover":"#e9ece9","--dsw-specific-sidebar-glass-collapsed-fill":"#f1f3f1","--dsw-specific-sidebar-glass-collapsed-hover":"#e9ece9","--dsw-specific-sidebar-nav-item-active-accent":"#10693a","--dsw-specific-sidebar-right-flash":"#093d22","--dsw-specific-sidebar-tint":"#ebeeeb","--dsw-specific-sidebar-wash-top":"#ebeeeb","--dsw-specific-sidebar-wash-top-clear":"#ebeeeb","--dsw-specific-sidebar-wash-bottom":"#ebeeeb","--dsw-specific-sidebar-wash-bottom-clear":"#ebeeeb","--dsw-alias-brand-primary-new-colorprimary-new-color":"#10693a","--dsw-linear-gradient-think":"linear-gradient(180deg, #f1f4f1 20.19%, #f1f4f100 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #ebeeeb 20.19%, #ebeeeb00 100%)"},"label":"@theme.phosphor"},"rose":{"dark":{"--dsw-alias-bg-base":"#191724","--dsw-alias-bg-layer-1":"#1f1d2a","--dsw-alias-bg-layer-2":"#22202e","--dsw-alias-bg-layer-3":"#262432","--dsw-alias-bg-layer-4":"#2a2836","--dsw-alias-bg-overlay":"#282634","--dsw-alias-bg-skeleton":"#242230","--dsw-alias-bg-module-platform":"#242230","--dsw-alias-bg-mask-drop":"#14121d","--dsw-alias-label-primary":"#d5d2eb","--dsw-alias-label-primary-dimmed":"#efedfa","--dsw-alias-label-primary-foreground":"#3f2224","--dsw-alias-label-primary-inverted":"#efedfa","--dsw-alias-label-secondary":"#9b97b4","--dsw-alias-label-tertiary":"#8e8ca3","--dsw-alias-label-caption":"#8e8aa6","--dsw-alias-label-dimmed":"#848197","--dsw-alias-label-error":"#eb6f92","--dsw-alias-brand-primary":"#ebbcba","--dsw-alias-brand-primary-invert":"#ebbcba","--dsw-alias-brand-text":"#ebbcba","--dsw-alias-link":"#ebbcba","--dsw-alias-border-l1":"#2c2a38","--dsw-alias-border-l2":"#333140","--dsw-alias-border-l3":"#3b3948","--dsw-alias-border-l4":"#464454","--dsw-alias-interactive-bg-hover":"#262432","--dsw-alias-interactive-bg-hover-solid":"#2a2836","--dsw-alias-interactive-bg-active":"#2e2c3a","--dsw-alias-interactive-bg-hover-accent":"#362e39","--dsw-alias-interactive-bg-hover-danger":"#362333","--dsw-alias-button-primary-fill":"#ebbcba","--dsw-alias-button-primary-hover":"#f2d0ce","--dsw-alias-button-primary-dimmed":"#3b313c","--dsw-alias-button-elevated-fill":"#22202e","--dsw-alias-button-floating-fill":"#282634","--dsw-alias-button-floating-hover":"#2e2c3a","--dsw-alias-button-contrast-fill":"#efedfa","--dsw-alias-button-ghost-active-fill":"#282634","--dsw-alias-button-ghost-active-hover":"#2e2c3a","--dsw-alias-button-ghost-active-border":"#373544","--dsw-alias-state-error-primary":"#eb6f92","--dsw-alias-state-error-secondary":"#3f2738","--dsw-alias-state-success-primary":"#3fb950","--dsw-alias-state-warn-primary":"#f59e0b","--dsw-alias-state-warn-label":"#f59e0b","--dsw-alias-markdown-code-block":"#22202e","--dsw-alias-markdown-code-block-banner":"#282634","--dsw-alias-markdown-citation":"#242230","--dsw-alias-markdown-placeholder":"#262432","--dsw-alias-markdown-tag":"#2a2836","--dsw-alias-markdown-code-segment-selected":"#282634","--dsw-alias-markdown-code-segment-unselected":"#211e2c","--dsw-alias-scrollbar-bg-l1":"#282634","--dsw-alias-scrollbar-bg-l2":"#302d3c","--dsw-alias-scrollbar-hover-l1":"#333140","--dsw-alias-scrollbar-hover-l2":"#3b3948","--dsw-alias-switch-thumb":"#807e91","--dsw-alias-toast-bg":"#302d3c","--dsw-alias-toast-label":"#d5d2eb","--dsw-alias-tooltip-bg":"#333140","--dsw-alias-menu-group-header-fill":"#22202e","--dsw-menu-surface-fill":"#262432","--dsw-specific-sidebar-fill":"#211e2c","--dsw-specific-sidebar-nav-item-active":"#2c2a38","--dsw-specific-bubble":"#22202e","--dsw-specific-input-major":"#242230","--dsw-specific-menu":"#262432","--dsw-specific-selector":"#242230","--dsw-specific-tip":"#22202e","--dsw-alias-file-diff-added-bg":"#1e2a29","--dsw-alias-file-diff-deleted-bg":"#322231","--dsw-alias-code-diff-added":"#20342c","--dsw-alias-code-diff-deleted":"#3f2738","--dsw-font-markdown-base-strong-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(28, 18, 18, 0.20), 0 4px 16px rgba(28, 18, 18, 0.30)","--dsw-elevation-panel":"0 0 0 .5px rgba(28, 18, 18, 0.20), 0 12px 32px rgba(28, 18, 18, 0.40)","--dsw-elevation-prominent":"0 0 0 .5px rgba(28, 18, 18, 0.20), 0 24px 48px rgba(28, 18, 18, 0.50)","--dsw-alias-markdown-inline-code":"#2a2836","--dsw-alias-json-tree-hover":"#262432","--dsw-alias-json-tree-property":"#9b97b4","--dsw-alias-json-tree-punctuation":"#817d97","--dsw-alias-json-tree-number":"#ebbcba","--dsw-alias-json-tree-keyword":"#ebbcba","--dsw-alias-json-tree-icon":"#817d97","--dsw-alias-state-idle-primary":"#817d97","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#ebbcba","--dsw-alias-state-warn-secondary":"#f59e0b","--dsw-alias-state-warn-tertiary":"#f59e0b","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#ebbcba","--dsw-alias-border-inverted":"#2c2a38","--dsw-alias-border-inverted2":"#2c2a38","--dsw-alias-card-fill":"#1f1d2a","--dsw-alias-card-tile-fill":"#22202e","--dsw-alias-settings-card-fill":"#1f1d2a","--dsw-alias-settings-card-stroke":"#333140","--dsw-alias-onboarding-card-fill":"#1f1d2a","--dsw-alias-label-document-preview":"#9b97b4","--dsw-alias-label-primary-bluish":"#d5d2eb","--dsw-alias-label-shimmer":"#817d97","--dsw-alias-label-deep-diving-shimmer":"#817d97","--dsw-alias-label-on-color":"#3f2224","--dsw-alias-hovercard-label-primary":"#d5d2eb","--dsw-alias-hovercard-label-secondary":"#9b97b4","--dsw-alias-hovercard-label-tertiary":"#817d97","--dsw-alias-hovercard-state-error":"#eb6f92","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#14121d","--dsw-alias-bg-mask-2":"#14121d","--dsw-alias-bg-mask-3":"#14121d","--dsw-alias-bg-mask-photo":"#14121d","--dsw-alias-bg-document-selection":"#362e39","--dsw-alias-button-info-fill":"#ebbcba","--dsw-alias-button-info-hover":"#ebbcba","--dsw-alias-button-tool-bar-fill":"#282634","--dsw-alias-button-tool-bar-fill-invisible":"#14121d","--dsw-alias-button-tool-bar-hover":"#2e2c3a","--dsw-alias-chart-tools":"#817d97","--dsw-alias-chart-messages":"#9b97b4","--dsw-alias-chart-system":"#ebbcba","--dsw-alias-illustration-surface":"#22202e","--dsw-alias-illustration-shadow":"#333140","--dsw-alias-illustration-backing":"#262432","--dsw-alias-trajectory-accent":"#ebbcba","--dsw-alias-menu-icon":"#9b97b4","--dsw-alias-tooltip-label":"#3f2224","--dsw-alias-tooltip-key-bg":"#262432","--dsw-alias-toast-action":"#ebbcba","--dsw-alias-onboarding-accent":"#ebbcba","--dsw-alias-onboarding-checkbox-border":"#3b3948","--dsw-alias-turn-trigger-bg":"#262432","--dsw-alias-turn-trigger-bg-hover":"#2a2836","--dsw-alias-file-diff-added-gutter":"#1e2a29","--dsw-alias-file-diff-deleted-gutter":"#322231","--dsw-alias-file-diff-added-marker":"#20342c","--dsw-alias-file-diff-deleted-marker":"#3f2738","--dsw-alias-bg-document-preview":"#22202e","--dsw-alias-bg-multi-select":"#262432","--dsw-alias-border-l2-darkmode-thin":"#2c2a37","--dsw-alias-card-fill-hover":"#292637","--dsw-alias-hovercard-bg":"#2c2a38","--dsw-alias-illustration-background":"#1f1d2a","--dsw-alias-illustration-detail":"#9b97b4","--dsw-alias-illustration-inset":"#262432","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#817d97","--dsw-alias-onboarding-secondary-fill":"#22202e","--dsw-alias-state-business-tertiary":"#fdf7f7","--dsw-specific-bubble-highlight":"#2f2d40","--dsw-specific-file-upload-track":"#22202e","--dsw-specific-guide-hero":"#1f1d2a","--dsw-specific-login-input":"#22202e","--dsw-specific-sidebar-glass-fill":"#282435","--dsw-specific-sidebar-glass-hover":"#242230","--dsw-specific-sidebar-glass-collapsed-fill":"#262232","--dsw-specific-sidebar-glass-collapsed-hover":"#242230","--dsw-specific-sidebar-nav-item-active-accent":"#ebbcba","--dsw-specific-sidebar-right-flash":"#e09692","--dsw-specific-sidebar-tint":"#211e2c","--dsw-specific-sidebar-wash-top":"#211e2c","--dsw-specific-sidebar-wash-top-clear":"#211e2c","--dsw-specific-sidebar-wash-bottom":"#211e2c","--dsw-specific-sidebar-wash-bottom-clear":"#211e2c","--dsw-alias-brand-primary-new-colorprimary-new-color":"#ebbcba","--dsw-linear-gradient-think":"linear-gradient(180deg, #191724 20.19%, #19172400 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #22202e 20.19%, #22202e00 100%)"},"light":{"--dsw-alias-bg-base":"#f1eeea","--dsw-alias-bg-layer-1":"#edeae7","--dsw-alias-bg-layer-2":"#ece9e6","--dsw-alias-bg-layer-3":"#eae7e4","--dsw-alias-bg-layer-4":"#e8e5e3","--dsw-alias-bg-overlay":"#eae7e4","--dsw-alias-bg-skeleton":"#eae7e4","--dsw-alias-bg-module-platform":"#ece9e6","--dsw-alias-bg-mask-drop":"#c1bebb","--dsw-alias-label-primary":"#3e3857","--dsw-alias-label-primary-dimmed":"#292339","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#292339","--dsw-alias-label-secondary":"#635a83","--dsw-alias-label-tertiary":"#6f6688","--dsw-alias-label-caption":"#6c6486","--dsw-alias-label-dimmed":"#6d6584","--dsw-alias-label-error":"#a63d57","--dsw-alias-brand-primary":"#9c4f66","--dsw-alias-brand-primary-invert":"#9c4f66","--dsw-alias-brand-text":"#9c4f66","--dsw-alias-link":"#9c4f66","--dsw-alias-border-l1":"#e3dfde","--dsw-alias-border-l2":"#dddada","--dsw-alias-border-l3":"#d8d5d5","--dsw-alias-border-l4":"#d1cdd0","--dsw-alias-interactive-bg-hover":"#eae7e4","--dsw-alias-interactive-bg-hover-solid":"#e6e3e1","--dsw-alias-interactive-bg-active":"#e4e1e0","--dsw-alias-interactive-bg-hover-accent":"#e9dedd","--dsw-alias-interactive-bg-hover-danger":"#eadcdb","--dsw-alias-button-primary-fill":"#9c4f66","--dsw-alias-button-primary-hover":"#9c4f66","--dsw-alias-button-primary-dimmed":"#e7dbda","--dsw-alias-button-elevated-fill":"#edeae7","--dsw-alias-button-floating-fill":"#ece9e6","--dsw-alias-button-floating-hover":"#e6e3e1","--dsw-alias-button-contrast-fill":"#59536d","--dsw-alias-button-ghost-active-fill":"#e8e5e3","--dsw-alias-button-ghost-active-hover":"#e4e1e0","--dsw-alias-button-ghost-active-border":"#dcd8d8","--dsw-alias-state-error-primary":"#a63d57","--dsw-alias-state-error-secondary":"#e8d9d8","--dsw-alias-state-success-primary":"#256f2f","--dsw-alias-state-warn-primary":"#92400e","--dsw-alias-state-warn-label":"#92400e","--dsw-alias-markdown-code-block":"#ece9e6","--dsw-alias-markdown-code-block-banner":"#eae7e4","--dsw-alias-markdown-citation":"#ece9e6","--dsw-alias-markdown-placeholder":"#eae7e4","--dsw-alias-markdown-tag":"#e8e5e3","--dsw-alias-markdown-code-segment-selected":"#eae7e4","--dsw-alias-markdown-code-segment-unselected":"#edeae7","--dsw-alias-scrollbar-bg-l1":"#e8e5e3","--dsw-alias-scrollbar-bg-l2":"#e3dfde","--dsw-alias-scrollbar-hover-l1":"#dfdcdb","--dsw-alias-scrollbar-hover-l2":"#dad6d7","--dsw-alias-switch-thumb":"#ffffff","--dsw-alias-toast-bg":"#59536d","--dsw-alias-toast-label":"#f1eeea","--dsw-alias-tooltip-bg":"#5e5971","--dsw-alias-menu-group-header-fill":"#ece9e6","--dsw-menu-surface-fill":"#ece9e6","--dsw-specific-sidebar-fill":"#ece9e6","--dsw-specific-sidebar-nav-item-active":"#e6e3e1","--dsw-specific-bubble":"#ece9e6","--dsw-specific-input-major":"#ece9e6","--dsw-specific-menu":"#ece9e6","--dsw-specific-selector":"#ece9e6","--dsw-specific-tip":"#ece9e6","--dsw-alias-file-diff-added-bg":"#e3eade","--dsw-alias-file-diff-deleted-bg":"#ebe0de","--dsw-alias-code-diff-added":"#dce8d8","--dsw-alias-code-diff-deleted":"#e8d9d8","--dsw-font-markdown-base-strong-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(40, 26, 30, 0.15), 0 4px 14px rgba(40, 26, 30, 0.07)","--dsw-elevation-panel":"0 0 0 .5px rgba(40, 26, 30, 0.15), 0 12px 30px rgba(40, 26, 30, 0.09)","--dsw-elevation-prominent":"0 0 0 .5px rgba(40, 26, 30, 0.15), 0 24px 50px rgba(40, 26, 30, 0.11)","--dsw-alias-markdown-inline-code":"#e8e5e3","--dsw-alias-json-tree-hover":"#eae7e4","--dsw-alias-json-tree-property":"#665d87","--dsw-alias-json-tree-punctuation":"#8981a0","--dsw-alias-json-tree-number":"#9c4f66","--dsw-alias-json-tree-keyword":"#9c4f66","--dsw-alias-json-tree-icon":"#8981a0","--dsw-alias-state-idle-primary":"#8981a0","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#924a60","--dsw-alias-state-warn-secondary":"#92400e","--dsw-alias-state-warn-tertiary":"#92400e","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#9c4f66","--dsw-alias-border-inverted":"#e3dfde","--dsw-alias-border-inverted2":"#e3dfde","--dsw-alias-card-fill":"#edeae7","--dsw-alias-card-tile-fill":"#ece9e6","--dsw-alias-settings-card-fill":"#edeae7","--dsw-alias-settings-card-stroke":"#dddada","--dsw-alias-onboarding-card-fill":"#edeae7","--dsw-alias-label-document-preview":"#665d87","--dsw-alias-label-primary-bluish":"#3e3857","--dsw-alias-label-shimmer":"#8981a0","--dsw-alias-label-deep-diving-shimmer":"#8981a0","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#3e3857","--dsw-alias-hovercard-label-secondary":"#665d87","--dsw-alias-hovercard-label-tertiary":"#8981a0","--dsw-alias-hovercard-state-error":"#a63d57","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#c1bebb","--dsw-alias-bg-mask-2":"#c1bebb","--dsw-alias-bg-mask-3":"#c1bebb","--dsw-alias-bg-mask-photo":"#c1bebb","--dsw-alias-bg-document-selection":"#e9dedd","--dsw-alias-button-info-fill":"#8f495e","--dsw-alias-button-info-hover":"#9c4f66","--dsw-alias-button-tool-bar-fill":"#ece9e6","--dsw-alias-button-tool-bar-fill-invisible":"#c1bebb","--dsw-alias-button-tool-bar-hover":"#e6e3e1","--dsw-alias-chart-tools":"#8981a0","--dsw-alias-chart-messages":"#665d87","--dsw-alias-chart-system":"#9c4f66","--dsw-alias-illustration-surface":"#ece9e6","--dsw-alias-illustration-shadow":"#dddada","--dsw-alias-illustration-backing":"#eae7e4","--dsw-alias-trajectory-accent":"#9c4f66","--dsw-alias-menu-icon":"#665d87","--dsw-alias-tooltip-label":"#ffffff","--dsw-alias-tooltip-key-bg":"#eae7e4","--dsw-alias-toast-action":"#9c4f66","--dsw-alias-onboarding-accent":"#9c4f66","--dsw-alias-onboarding-checkbox-border":"#d8d5d5","--dsw-alias-turn-trigger-bg":"#eae7e4","--dsw-alias-turn-trigger-bg-hover":"#e6e3e1","--dsw-alias-file-diff-added-gutter":"#e3eade","--dsw-alias-file-diff-deleted-gutter":"#ebe0de","--dsw-alias-file-diff-added-marker":"#dce8d8","--dsw-alias-file-diff-deleted-marker":"#e8d9d8","--dsw-alias-bg-document-preview":"#ece9e6","--dsw-alias-bg-multi-select":"#eae7e4","--dsw-alias-border-l2-darkmode-thin":"#d6d2d2","--dsw-alias-card-fill-hover":"#f3f1ef","--dsw-alias-hovercard-bg":"#e8e5e3","--dsw-alias-illustration-background":"#edeae7","--dsw-alias-illustration-detail":"#665d87","--dsw-alias-illustration-inset":"#eae7e4","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#8981a0","--dsw-alias-onboarding-secondary-fill":"#ece9e6","--dsw-alias-state-business-tertiary":"#c18597","--dsw-specific-bubble-highlight":"#f9f8f7","--dsw-specific-file-upload-track":"#ece9e6","--dsw-specific-guide-hero":"#edeae7","--dsw-specific-login-input":"#ece9e6","--dsw-specific-sidebar-glass-fill":"#f3f1ef","--dsw-specific-sidebar-glass-hover":"#eae7e4","--dsw-specific-sidebar-glass-collapsed-fill":"#f0eeec","--dsw-specific-sidebar-glass-collapsed-hover":"#eae7e4","--dsw-specific-sidebar-nav-item-active-accent":"#9c4f66","--dsw-specific-sidebar-right-flash":"#7a3e50","--dsw-specific-sidebar-tint":"#ece9e6","--dsw-specific-sidebar-wash-top":"#ece9e6","--dsw-specific-sidebar-wash-top-clear":"#ece9e6","--dsw-specific-sidebar-wash-bottom":"#ece9e6","--dsw-specific-sidebar-wash-bottom-clear":"#ece9e6","--dsw-alias-brand-primary-new-colorprimary-new-color":"#9c4f66","--dsw-linear-gradient-think":"linear-gradient(180deg, #f1eeea 20.19%, #f1eeea00 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #ece9e6 20.19%, #ece9e600 100%)"},"label":"@theme.rose"},"tide":{"dark":{"--dsw-alias-bg-base":"#10151b","--dsw-alias-bg-layer-1":"#161b21","--dsw-alias-bg-layer-2":"#191e25","--dsw-alias-bg-layer-3":"#1d2228","--dsw-alias-bg-layer-4":"#21262c","--dsw-alias-bg-overlay":"#1f242a","--dsw-alias-bg-skeleton":"#1b2026","--dsw-alias-bg-module-platform":"#1b2026","--dsw-alias-bg-mask-drop":"#0d1116","--dsw-alias-label-primary":"#c9d2da","--dsw-alias-label-primary-dimmed":"#eef3f8","--dsw-alias-label-primary-foreground":"#0b1116","--dsw-alias-label-primary-inverted":"#eef3f8","--dsw-alias-label-secondary":"#9dabb9","--dsw-alias-label-tertiary":"#818d99","--dsw-alias-label-caption":"#8f9ca9","--dsw-alias-label-dimmed":"#78838f","--dsw-alias-label-error":"#dd5d5d","--dsw-alias-brand-primary":"#5ab6d8","--dsw-alias-brand-primary-invert":"#5ab6d8","--dsw-alias-brand-text":"#5ab6d8","--dsw-alias-link":"#5ab6d8","--dsw-alias-border-l1":"#22282e","--dsw-alias-border-l2":"#2a2f36","--dsw-alias-border-l3":"#31373d","--dsw-alias-border-l4":"#3c4249","--dsw-alias-interactive-bg-hover":"#1d2228","--dsw-alias-interactive-bg-hover-solid":"#21262c","--dsw-alias-interactive-bg-active":"#242a30","--dsw-alias-interactive-bg-hover-accent":"#1a2c35","--dsw-alias-interactive-bg-hover-danger":"#2b191e","--dsw-alias-button-primary-fill":"#5ab6d8","--dsw-alias-button-primary-hover":"#7ac8e4","--dsw-alias-button-primary-dimmed":"#1c2f39","--dsw-alias-button-elevated-fill":"#191e25","--dsw-alias-button-floating-fill":"#1f242a","--dsw-alias-button-floating-hover":"#242a30","--dsw-alias-button-contrast-fill":"#f2f6fa","--dsw-alias-button-ghost-active-fill":"#1f242a","--dsw-alias-button-ghost-active-hover":"#242a30","--dsw-alias-button-ghost-active-border":"#2e333a","--dsw-alias-state-error-primary":"#dd5d5d","--dsw-alias-state-error-secondary":"#331a1f","--dsw-alias-state-success-primary":"#3fb950","--dsw-alias-state-warn-primary":"#f59e0b","--dsw-alias-state-warn-label":"#f59e0b","--dsw-alias-markdown-code-block":"#191e25","--dsw-alias-markdown-code-block-banner":"#1f242a","--dsw-alias-markdown-citation":"#1b2026","--dsw-alias-markdown-placeholder":"#1d2228","--dsw-alias-markdown-tag":"#21262c","--dsw-alias-markdown-code-segment-selected":"#1f242a","--dsw-alias-markdown-code-segment-unselected":"#171d23","--dsw-alias-scrollbar-bg-l1":"#1f242a","--dsw-alias-scrollbar-bg-l2":"#262c32","--dsw-alias-scrollbar-hover-l1":"#2a2f36","--dsw-alias-scrollbar-hover-l2":"#31373d","--dsw-alias-switch-thumb":"#767d84","--dsw-alias-toast-bg":"#262c32","--dsw-alias-toast-label":"#c9d2da","--dsw-alias-tooltip-bg":"#2a2f36","--dsw-alias-menu-group-header-fill":"#191e25","--dsw-menu-surface-fill":"#1d2228","--dsw-specific-sidebar-fill":"#171d23","--dsw-specific-sidebar-nav-item-active":"#22282e","--dsw-specific-bubble":"#191e25","--dsw-specific-input-major":"#1b2026","--dsw-specific-menu":"#1d2228","--dsw-specific-selector":"#1b2026","--dsw-specific-tip":"#191e25","--dsw-alias-file-diff-added-bg":"#162921","--dsw-alias-file-diff-deleted-bg":"#27181d","--dsw-alias-code-diff-added":"#183325","--dsw-alias-code-diff-deleted":"#331a1f","--dsw-font-markdown-base-strong-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(18, 25, 28, 0.20), 0 4px 16px rgba(18, 25, 28, 0.30)","--dsw-elevation-panel":"0 0 0 .5px rgba(18, 25, 28, 0.20), 0 12px 32px rgba(18, 25, 28, 0.40)","--dsw-elevation-prominent":"0 0 0 .5px rgba(18, 25, 28, 0.20), 0 24px 48px rgba(18, 25, 28, 0.50)","--dsw-alias-markdown-inline-code":"#21262c","--dsw-alias-json-tree-hover":"#1d2228","--dsw-alias-json-tree-property":"#9dabb9","--dsw-alias-json-tree-punctuation":"#818d99","--dsw-alias-json-tree-number":"#5ab6d8","--dsw-alias-json-tree-keyword":"#5ab6d8","--dsw-alias-json-tree-icon":"#818d99","--dsw-alias-state-idle-primary":"#818d99","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#5ab6d8","--dsw-alias-state-warn-secondary":"#f59e0b","--dsw-alias-state-warn-tertiary":"#f59e0b","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#5ab6d8","--dsw-alias-border-inverted":"#22282e","--dsw-alias-border-inverted2":"#22282e","--dsw-alias-card-fill":"#161b21","--dsw-alias-card-tile-fill":"#191e25","--dsw-alias-settings-card-fill":"#161b21","--dsw-alias-settings-card-stroke":"#2a2f36","--dsw-alias-onboarding-card-fill":"#161b21","--dsw-alias-label-document-preview":"#9dabb9","--dsw-alias-label-primary-bluish":"#c9d2da","--dsw-alias-label-shimmer":"#818d99","--dsw-alias-label-deep-diving-shimmer":"#818d99","--dsw-alias-label-on-color":"#0b1116","--dsw-alias-hovercard-label-primary":"#c9d2da","--dsw-alias-hovercard-label-secondary":"#9dabb9","--dsw-alias-hovercard-label-tertiary":"#818d99","--dsw-alias-hovercard-state-error":"#d32f2f","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#0d1116","--dsw-alias-bg-mask-2":"#0d1116","--dsw-alias-bg-mask-3":"#0d1116","--dsw-alias-bg-mask-photo":"#0d1116","--dsw-alias-bg-document-selection":"#1a2c35","--dsw-alias-button-info-fill":"#5ab6d8","--dsw-alias-button-info-hover":"#5ab6d8","--dsw-alias-button-tool-bar-fill":"#1f242a","--dsw-alias-button-tool-bar-fill-invisible":"#0d1116","--dsw-alias-button-tool-bar-hover":"#242a30","--dsw-alias-chart-tools":"#818d99","--dsw-alias-chart-messages":"#9dabb9","--dsw-alias-chart-system":"#5ab6d8","--dsw-alias-illustration-surface":"#191e25","--dsw-alias-illustration-shadow":"#2a2f36","--dsw-alias-illustration-backing":"#1d2228","--dsw-alias-trajectory-accent":"#5ab6d8","--dsw-alias-menu-icon":"#9dabb9","--dsw-alias-tooltip-label":"#0b1116","--dsw-alias-tooltip-key-bg":"#1d2228","--dsw-alias-toast-action":"#5ab6d8","--dsw-alias-onboarding-accent":"#5ab6d8","--dsw-alias-onboarding-checkbox-border":"#31373d","--dsw-alias-turn-trigger-bg":"#1d2228","--dsw-alias-turn-trigger-bg-hover":"#21262c","--dsw-alias-file-diff-added-gutter":"#162921","--dsw-alias-file-diff-deleted-gutter":"#27181d","--dsw-alias-file-diff-added-marker":"#183325","--dsw-alias-file-diff-deleted-marker":"#331a1f","--dsw-alias-bg-document-preview":"#191e25","--dsw-alias-bg-multi-select":"#1d2228","--dsw-alias-border-l2-darkmode-thin":"#23282d","--dsw-alias-card-fill-hover":"#1f252e","--dsw-alias-hovercard-bg":"#22282e","--dsw-alias-illustration-background":"#161b21","--dsw-alias-illustration-detail":"#9dabb9","--dsw-alias-illustration-inset":"#1d2228","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#818d99","--dsw-alias-onboarding-secondary-fill":"#191e25","--dsw-alias-state-business-tertiary":"#a4d7ea","--dsw-specific-bubble-highlight":"#252d37","--dsw-specific-file-upload-track":"#191e25","--dsw-specific-guide-hero":"#161b21","--dsw-specific-login-input":"#191e25","--dsw-specific-sidebar-glass-fill":"#1d252c","--dsw-specific-sidebar-glass-hover":"#1b2026","--dsw-specific-sidebar-glass-collapsed-fill":"#1b2229","--dsw-specific-sidebar-glass-collapsed-hover":"#1b2026","--dsw-specific-sidebar-nav-item-active-accent":"#5ab6d8","--dsw-specific-sidebar-right-flash":"#31a4ce","--dsw-specific-sidebar-tint":"#171d23","--dsw-specific-sidebar-wash-top":"#171d23","--dsw-specific-sidebar-wash-top-clear":"#171d23","--dsw-specific-sidebar-wash-bottom":"#171d23","--dsw-specific-sidebar-wash-bottom-clear":"#171d23","--dsw-alias-brand-primary-new-colorprimary-new-color":"#5ab6d8","--dsw-linear-gradient-think":"linear-gradient(180deg, #10151b 20.19%, #10151b00 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #191e25 20.19%, #191e2500 100%)"},"light":{"--dsw-alias-bg-base":"#f1f3f5","--dsw-alias-bg-layer-1":"#edeff1","--dsw-alias-bg-layer-2":"#ebeef0","--dsw-alias-bg-layer-3":"#e9ecee","--dsw-alias-bg-layer-4":"#e8eaec","--dsw-alias-bg-overlay":"#e9ecee","--dsw-alias-bg-skeleton":"#e9ecee","--dsw-alias-bg-module-platform":"#ebeef0","--dsw-alias-bg-mask-drop":"#c1c2c4","--dsw-alias-label-primary":"#333c45","--dsw-alias-label-primary-dimmed":"#1b232b","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#1b232b","--dsw-alias-label-secondary":"#59646e","--dsw-alias-label-tertiary":"#666e77","--dsw-alias-label-caption":"#677078","--dsw-alias-label-dimmed":"#646d75","--dsw-alias-label-error":"#cf2121","--dsw-alias-brand-primary":"#1f6f8f","--dsw-alias-brand-primary-invert":"#1f6f8f","--dsw-alias-brand-text":"#1f6f8f","--dsw-alias-link":"#1f6f8f","--dsw-alias-border-l1":"#e2e4e7","--dsw-alias-border-l2":"#dcdfe2","--dsw-alias-border-l3":"#d6d9dc","--dsw-alias-border-l4":"#cfd2d5","--dsw-alias-interactive-bg-hover":"#e9ecee","--dsw-alias-interactive-bg-hover-solid":"#e6e8ea","--dsw-alias-interactive-bg-active":"#e4e6e9","--dsw-alias-interactive-bg-hover-accent":"#dce6eb","--dsw-alias-interactive-bg-hover-danger":"#efdfe0","--dsw-alias-button-primary-fill":"#1f6f8f","--dsw-alias-button-primary-hover":"#1f6f8f","--dsw-alias-button-primary-dimmed":"#d8e3e9","--dsw-alias-button-elevated-fill":"#edeff1","--dsw-alias-button-floating-fill":"#ebeef0","--dsw-alias-button-floating-hover":"#e6e8ea","--dsw-alias-button-contrast-fill":"#50575f","--dsw-alias-button-ghost-active-fill":"#e8eaec","--dsw-alias-button-ghost-active-hover":"#e4e6e9","--dsw-alias-button-ghost-active-border":"#dadde0","--dsw-alias-state-error-primary":"#cf2121","--dsw-alias-state-error-secondary":"#eedadc","--dsw-alias-state-success-primary":"#267231","--dsw-alias-state-warn-primary":"#92400e","--dsw-alias-state-warn-label":"#92400e","--dsw-alias-markdown-code-block":"#ebeef0","--dsw-alias-markdown-code-block-banner":"#e9ecee","--dsw-alias-markdown-citation":"#ebeef0","--dsw-alias-markdown-placeholder":"#e9ecee","--dsw-alias-markdown-tag":"#e8eaec","--dsw-alias-markdown-code-segment-selected":"#e9ecee","--dsw-alias-markdown-code-segment-unselected":"#edeff1","--dsw-alias-scrollbar-bg-l1":"#e8eaec","--dsw-alias-scrollbar-bg-l2":"#e2e4e7","--dsw-alias-scrollbar-hover-l1":"#dee1e3","--dsw-alias-scrollbar-hover-l2":"#d8dbde","--dsw-alias-switch-thumb":"#ffffff","--dsw-alias-toast-bg":"#50575f","--dsw-alias-toast-label":"#f1f3f5","--dsw-alias-tooltip-bg":"#555d65","--dsw-alias-menu-group-header-fill":"#ebeef0","--dsw-menu-surface-fill":"#ebeef0","--dsw-specific-sidebar-fill":"#ebeef0","--dsw-specific-sidebar-nav-item-active":"#e6e8ea","--dsw-specific-bubble":"#ebeef0","--dsw-specific-input-major":"#ebeef0","--dsw-specific-menu":"#ebeef0","--dsw-specific-selector":"#ebeef0","--dsw-specific-tip":"#ebeef0","--dsw-alias-file-diff-added-bg":"#e3eee8","--dsw-alias-file-diff-deleted-bg":"#efe3e4","--dsw-alias-code-diff-added":"#dcece1","--dsw-alias-code-diff-deleted":"#eedadc","--dsw-font-markdown-base-strong-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small":"12px/20px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11":"11px/14px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16":"16px/24px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-11-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16":"500 16px/24px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12":"12px/18px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong":"600 12px/20px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-strong-16-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24":"600 24px/32px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-strong-14":"500 14px/22px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h2-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xl-24-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-13":"13px/20px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-base-16-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-s-14":"14px/22px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h1-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h3-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-strong-12":"500 12px/18px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xs-strong-13":"500 13px/20px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-m-18":"500 16px/28px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-small-italic-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-family-brand":"\"Manrope\", \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-l-20":"500 20px/28px \"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-markdown-h4-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-font-xxs-12-font-family":"\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif","--dsw-elevation-soft":"0 0 0 .5px rgba(26, 36, 40, 0.15), 0 4px 14px rgba(26, 36, 40, 0.07)","--dsw-elevation-panel":"0 0 0 .5px rgba(26, 36, 40, 0.15), 0 12px 30px rgba(26, 36, 40, 0.09)","--dsw-elevation-prominent":"0 0 0 .5px rgba(26, 36, 40, 0.15), 0 24px 50px rgba(26, 36, 40, 0.11)","--dsw-alias-markdown-inline-code":"#e8eaec","--dsw-alias-json-tree-hover":"#e9ecee","--dsw-alias-json-tree-property":"#5f6b76","--dsw-alias-json-tree-punctuation":"#848d96","--dsw-alias-json-tree-number":"#1f6f8f","--dsw-alias-json-tree-keyword":"#1f6f8f","--dsw-alias-json-tree-icon":"#848d96","--dsw-alias-state-idle-primary":"#848d96","--dsw-alias-state-done-primary":"#3fb950","--dsw-alias-state-business-primary":"#1e6b8a","--dsw-alias-state-warn-secondary":"#92400e","--dsw-alias-state-warn-tertiary":"#92400e","--dsw-alias-state-success-secondary":"#3fb950","--dsw-alias-state-success-tertiary":"#3fb950","--dsw-alias-border-selected":"#1f6f8f","--dsw-alias-border-inverted":"#e2e4e7","--dsw-alias-border-inverted2":"#e2e4e7","--dsw-alias-card-fill":"#edeff1","--dsw-alias-card-tile-fill":"#ebeef0","--dsw-alias-settings-card-fill":"#edeff1","--dsw-alias-settings-card-stroke":"#dcdfe2","--dsw-alias-onboarding-card-fill":"#edeff1","--dsw-alias-label-document-preview":"#5f6b76","--dsw-alias-label-primary-bluish":"#333c45","--dsw-alias-label-shimmer":"#848d96","--dsw-alias-label-deep-diving-shimmer":"#848d96","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#333c45","--dsw-alias-hovercard-label-secondary":"#5f6b76","--dsw-alias-hovercard-label-tertiary":"#848d96","--dsw-alias-hovercard-state-error":"#dc2626","--dsw-alias-hovercard-state-done":"#3fb950","--dsw-alias-bg-mask-1":"#c1c2c4","--dsw-alias-bg-mask-2":"#c1c2c4","--dsw-alias-bg-mask-3":"#c1c2c4","--dsw-alias-bg-mask-photo":"#c1c2c4","--dsw-alias-bg-document-selection":"#dce6eb","--dsw-alias-button-info-fill":"#1d6987","--dsw-alias-button-info-hover":"#1f6f8f","--dsw-alias-button-tool-bar-fill":"#ebeef0","--dsw-alias-button-tool-bar-fill-invisible":"#c1c2c4","--dsw-alias-button-tool-bar-hover":"#e6e8ea","--dsw-alias-chart-tools":"#848d96","--dsw-alias-chart-messages":"#5f6b76","--dsw-alias-chart-system":"#1f6f8f","--dsw-alias-illustration-surface":"#ebeef0","--dsw-alias-illustration-shadow":"#dcdfe2","--dsw-alias-illustration-backing":"#e9ecee","--dsw-alias-trajectory-accent":"#1f6f8f","--dsw-alias-menu-icon":"#5f6b76","--dsw-alias-tooltip-label":"#ffffff","--dsw-alias-tooltip-key-bg":"#e9ecee","--dsw-alias-toast-action":"#1f6f8f","--dsw-alias-onboarding-accent":"#1f6f8f","--dsw-alias-onboarding-checkbox-border":"#d6d9dc","--dsw-alias-turn-trigger-bg":"#e9ecee","--dsw-alias-turn-trigger-bg-hover":"#e6e8ea","--dsw-alias-file-diff-added-gutter":"#e3eee8","--dsw-alias-file-diff-deleted-gutter":"#efe3e4","--dsw-alias-file-diff-added-marker":"#dcece1","--dsw-alias-file-diff-deleted-marker":"#eedadc","--dsw-alias-bg-document-preview":"#ebeef0","--dsw-alias-bg-multi-select":"#e9ecee","--dsw-alias-border-l2-darkmode-thin":"#d4d7db","--dsw-alias-card-fill-hover":"#f4f5f7","--dsw-alias-hovercard-bg":"#e8eaec","--dsw-alias-illustration-background":"#edeff1","--dsw-alias-illustration-detail":"#5f6b76","--dsw-alias-illustration-inset":"#e9ecee","--dsw-alias-json-tree-string":"#3fb950","--dsw-alias-label-deep-diving":"#848d96","--dsw-alias-onboarding-secondary-fill":"#ebeef0","--dsw-alias-state-business-tertiary":"#36a7d3","--dsw-specific-bubble-highlight":"#f9fafb","--dsw-specific-file-upload-track":"#ebeef0","--dsw-specific-guide-hero":"#edeff1","--dsw-specific-login-input":"#ebeef0","--dsw-specific-sidebar-glass-fill":"#f4f5f7","--dsw-specific-sidebar-glass-hover":"#e9ecee","--dsw-specific-sidebar-glass-collapsed-fill":"#f1f3f4","--dsw-specific-sidebar-glass-collapsed-hover":"#e9ecee","--dsw-specific-sidebar-nav-item-active-accent":"#1f6f8f","--dsw-specific-sidebar-right-flash":"#164e65","--dsw-specific-sidebar-tint":"#ebeef0","--dsw-specific-sidebar-wash-top":"#ebeef0","--dsw-specific-sidebar-wash-top-clear":"#ebeef0","--dsw-specific-sidebar-wash-bottom":"#ebeef0","--dsw-specific-sidebar-wash-bottom-clear":"#ebeef0","--dsw-alias-brand-primary-new-colorprimary-new-color":"#1f6f8f","--dsw-linear-gradient-think":"linear-gradient(180deg, #f1f3f5 20.19%, #f1f3f500 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #ebeef0 20.19%, #ebeef000 100%)"},"label":"@theme.tide"},"vintage-paper":{"dark":{"--dsw-alias-bg-base":"#2d2621","--dsw-alias-bg-layer-1":"#3a322c","--dsw-alias-bg-layer-2":"#362f29","--dsw-alias-bg-layer-3":"#312b26","--dsw-alias-bg-layer-4":"#453a32","--dsw-alias-bg-overlay":"#3a322c","--dsw-alias-bg-skeleton":"#312b26","--dsw-alias-bg-module-platform":"#2d2621","--dsw-alias-bg-mask-drop":"#201b17","--dsw-alias-label-primary":"#ece5d8","--dsw-alias-label-primary-dimmed":"#aaa59c","--dsw-alias-label-primary-foreground":"#2d2621","--dsw-alias-label-primary-inverted":"#aaa59c","--dsw-alias-label-secondary":"#c5bcac","--dsw-alias-label-tertiary":"#ccc3b4","--dsw-alias-label-caption":"#cfc7b7","--dsw-alias-label-dimmed":"#cdc4b5","--dsw-alias-label-error":"#d68272","--dsw-alias-brand-primary":"#c0a080","--dsw-alias-brand-primary-invert":"#c0a080","--dsw-alias-brand-text":"#c0a080","--dsw-alias-link":"#c0a080","--dsw-alias-border-l1":"#3a322c","--dsw-alias-border-l2":"#3a322c","--dsw-alias-border-l3":"#4a4039","--dsw-alias-border-l4":"#5d544c","--dsw-alias-interactive-bg-hover":"#3a332e","--dsw-alias-interactive-bg-hover-solid":"#39312b","--dsw-alias-interactive-bg-active":"#423c37","--dsw-alias-interactive-bg-hover-accent":"#3f352c","--dsw-alias-interactive-bg-hover-danger":"#402b24","--dsw-alias-button-primary-fill":"#c0a080","--dsw-alias-button-primary-hover":"#c8ab8f","--dsw-alias-button-primary-dimmed":"#4d4136","--dsw-alias-button-elevated-fill":"#3a322c","--dsw-alias-button-floating-fill":"#3a322c","--dsw-alias-button-floating-hover":"#453d36","--dsw-alias-button-contrast-fill":"#ece5d8","--dsw-alias-button-ghost-active-fill":"#3c3530","--dsw-alias-button-ghost-active-hover":"#443d37","--dsw-alias-button-ghost-active-border":"#5a5149","--dsw-alias-state-error-primary":"#d68272","--dsw-alias-state-error-secondary":"#412b24","--dsw-alias-state-success-primary":"#7fc98a","--dsw-alias-state-warn-primary":"#e0a341","--dsw-alias-state-warn-label":"#e0a341","--dsw-alias-markdown-code-block":"#362f29","--dsw-alias-markdown-code-block-banner":"#453e37","--dsw-alias-markdown-citation":"#55483d","--dsw-alias-markdown-placeholder":"#837c73","--dsw-alias-markdown-tag":"#3f352c","--dsw-alias-markdown-code-segment-selected":"#453a30","--dsw-alias-markdown-code-segment-unselected":"#38312c","--dsw-alias-scrollbar-bg-l1":"#403933","--dsw-alias-scrollbar-bg-l2":"#48413b","--dsw-alias-scrollbar-hover-l1":"#4f4842","--dsw-alias-scrollbar-hover-l2":"#5b544d","--dsw-alias-switch-thumb":"#2d2621","--dsw-alias-toast-bg":"#3a322c","--dsw-alias-toast-label":"#ece5d8","--dsw-alias-tooltip-bg":"#423c37","--dsw-alias-menu-group-header-fill":"#352e28","--dsw-menu-surface-fill":"#3a322c","--dsw-specific-sidebar-fill":"#2d2621","--dsw-specific-sidebar-nav-item-active":"#42372e","--dsw-specific-bubble":"#393029","--dsw-specific-input-major":"#4a4039","--dsw-specific-menu":"#3a322c","--dsw-specific-selector":"#37302a","--dsw-specific-tip":"#3c322b","--dsw-alias-file-diff-added-bg":"#2c3928","--dsw-alias-file-diff-deleted-bg":"#3d2a23","--dsw-alias-code-diff-added":"#7fc98a","--dsw-alias-code-diff-deleted":"#b54a35","--dsw-font-markdown-base-strong-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small":"12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-m-18-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-markdown-table-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-11":"11px/14px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-16":"16px/24px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-strong-11-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-s-14-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-11-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-strong-13-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-base-strong-16":"500 16px/24px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-12":"12px/18px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-strong-16-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-s-strong-14-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-xl-24":"600 24px/32px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-s-strong-14":"500 14px/22px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-l-20-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-xxs-strong-12-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-13-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h2-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xl-24-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-xs-13":"13px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-16-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-s-14":"14px/22px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h1-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table-head-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h3-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-strong-13":"500 13px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-m-18":"500 16px/28px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-family-brand":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-l-20":"500 20px/28px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h4-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-12-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-elevation-soft":"0 0 0 .5px rgba(28, 23, 18, 0.20), 0 4px 16px rgba(28, 23, 18, 0.30)","--dsw-elevation-panel":"0 0 0 .5px rgba(28, 23, 18, 0.20), 0 12px 32px rgba(28, 23, 18, 0.40)","--dsw-elevation-prominent":"0 0 0 .5px rgba(28, 23, 18, 0.20), 0 24px 48px rgba(28, 23, 18, 0.50)","--dsw-alias-markdown-inline-code":"#3c3530","--dsw-alias-json-tree-hover":"#38312c","--dsw-alias-json-tree-property":"#c0a080","--dsw-alias-json-tree-punctuation":"#c5bcac","--dsw-alias-json-tree-number":"#7cc7d8","--dsw-alias-json-tree-keyword":"#c9a0e0","--dsw-alias-json-tree-icon":"#c5bcac","--dsw-alias-state-idle-primary":"#c5bcac","--dsw-alias-state-done-primary":"#7fc98a","--dsw-alias-state-business-primary":"#c0a080","--dsw-alias-state-warn-secondary":"#483926","--dsw-alias-state-warn-tertiary":"#3a2f23","--dsw-alias-state-success-secondary":"#393e31","--dsw-alias-state-success-tertiary":"#333128","--dsw-alias-border-selected":"#c0a080","--dsw-alias-border-inverted":"#c4c2c1","--dsw-alias-border-inverted2":"#aba8a6","--dsw-alias-card-fill":"#3a322c","--dsw-alias-card-tile-fill":"#362f2a","--dsw-alias-settings-card-fill":"#3a322c","--dsw-alias-settings-card-stroke":"#574d46","--dsw-alias-onboarding-card-fill":"#3a322c","--dsw-alias-label-document-preview":"#ece5d8","--dsw-alias-label-primary-bluish":"#ddcdb9","--dsw-alias-label-shimmer":"#8f856e","--dsw-alias-label-deep-diving-shimmer":"#8f856e","--dsw-alias-label-on-color":"#2d2621","--dsw-alias-hovercard-label-primary":"#ece5d8","--dsw-alias-hovercard-label-secondary":"#c5bcac","--dsw-alias-hovercard-label-tertiary":"#ccc3b4","--dsw-alias-hovercard-state-error":"#b54a35","--dsw-alias-hovercard-state-done":"#7fc98a","--dsw-alias-bg-mask-1":"rgba(45,38,33,0.6)","--dsw-alias-bg-mask-2":"rgba(45,38,33,0.8)","--dsw-alias-bg-mask-3":"rgba(45,38,33,0.92)","--dsw-alias-bg-mask-photo":"rgba(45,38,33,0.4)","--dsw-alias-bg-document-selection":"#453a30","--dsw-alias-button-info-fill":"#c0a080","--dsw-alias-button-info-hover":"#c8ab8f","--dsw-alias-button-tool-bar-fill":"#37302a","--dsw-alias-button-tool-bar-fill-invisible":"transparent","--dsw-alias-button-tool-bar-hover":"#403933","--dsw-alias-chart-tools":"#c0a080","--dsw-alias-chart-messages":"#b3906f","--dsw-alias-chart-system":"#a67c52","--dsw-alias-illustration-surface":"#3a322c","--dsw-alias-illustration-shadow":"#4a433c","--dsw-alias-illustration-backing":"#241e1a","--dsw-alias-trajectory-accent":"#c0a080","--dsw-alias-menu-icon":"#c5bcac","--dsw-alias-tooltip-label":"#ece5d8","--dsw-alias-tooltip-key-bg":"#5c5753","--dsw-alias-toast-action":"#c0a080","--dsw-alias-onboarding-accent":"#c0a080","--dsw-alias-onboarding-checkbox-border":"#4a4039","--dsw-alias-turn-trigger-bg":"#352e28","--dsw-alias-turn-trigger-bg-hover":"#3c3530","--dsw-alias-brand-primary-new-colorprimary-new-color":"#c0a080","--dsw-alias-file-diff-added-gutter":"#2b462d","--dsw-alias-file-diff-deleted-gutter":"#482d25","--dsw-alias-file-diff-added-marker":"#1a7f37","--dsw-alias-file-diff-deleted-marker":"#b54a35","--dsw-alias-bg-document-preview":"#3a322c","--dsw-alias-bg-multi-select":"#3c322b","--dsw-alias-border-l2-darkmode-thin":"#544a43","--dsw-alias-card-fill-hover":"#413933","--dsw-alias-hovercard-bg":"#3a322c","--dsw-alias-illustration-background":"#3a322c","--dsw-alias-illustration-detail":"#c0a080","--dsw-alias-illustration-inset":"#352e28","--dsw-alias-json-tree-string":"#9ed07a","--dsw-alias-label-deep-diving":"#8f856e","--dsw-alias-onboarding-secondary-fill":"#37302a","--dsw-alias-state-business-tertiary":"#372f28","--dsw-specific-bubble-highlight":"#615954","--dsw-specific-file-upload-track":"#443d37","--dsw-specific-guide-hero":"#3c322b","--dsw-specific-login-input":"#4a4039","--dsw-specific-sidebar-glass-fill":"rgba(45,38,33,0.72)","--dsw-specific-sidebar-glass-hover":"rgba(45,38,33,0.86)","--dsw-specific-sidebar-glass-collapsed-fill":"rgba(45,38,33,0.9)","--dsw-specific-sidebar-glass-collapsed-hover":"rgba(45,38,33,0.95)","--dsw-specific-sidebar-nav-item-active-accent":"#4d4136","--dsw-specific-sidebar-right-flash":"#4a3e34","--dsw-specific-sidebar-tint":"#362d27","--dsw-specific-sidebar-wash-top":"#38312c","--dsw-specific-sidebar-wash-top-clear":"rgba(45,38,33,0)","--dsw-specific-sidebar-wash-bottom":"#38312c","--dsw-specific-sidebar-wash-bottom-clear":"rgba(45,38,33,0)","--dsw-linear-gradient-think":"linear-gradient(180deg, #2d2621 20.19%, #2d262100 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #362f29 20.19%, #362f2900 100%)"},"light":{"--dsw-alias-bg-base":"#f5f1e6","--dsw-alias-bg-layer-1":"#fffcf5","--dsw-alias-bg-layer-2":"#f6f1e7","--dsw-alias-bg-layer-3":"#ece5d8","--dsw-alias-bg-layer-4":"#e0d7c1","--dsw-alias-bg-overlay":"#fffcf5","--dsw-alias-bg-skeleton":"#ece5d8","--dsw-alias-bg-module-platform":"#ece5d8","--dsw-alias-bg-mask-drop":"#c2bcb1","--dsw-alias-label-primary":"#4a3f35","--dsw-alias-label-primary-dimmed":"#382f28","--dsw-alias-label-primary-foreground":"#ffffff","--dsw-alias-label-primary-inverted":"#382f28","--dsw-alias-label-secondary":"#6f5f4d","--dsw-alias-label-tertiary":"#746350","--dsw-alias-label-caption":"#70604d","--dsw-alias-label-dimmed":"#73624f","--dsw-alias-label-error":"#b54a35","--dsw-alias-brand-primary":"#7e5e3e","--dsw-alias-brand-primary-invert":"#7e5e3e","--dsw-alias-brand-text":"#7e5e3e","--dsw-alias-link":"#7e5e3e","--dsw-alias-border-l1":"#e9e2d2","--dsw-alias-border-l2":"#e9e2d2","--dsw-alias-border-l3":"#dbd0ba","--dsw-alias-border-l4":"#cabfaa","--dsw-alias-interactive-bg-hover":"#ebe6db","--dsw-alias-interactive-bg-hover-solid":"#e7dfcf","--dsw-alias-interactive-bg-active":"#e4dfd4","--dsw-alias-interactive-bg-hover-accent":"#e7dfd2","--dsw-alias-interactive-bg-hover-danger":"#ecdacd","--dsw-alias-button-primary-fill":"#7e5e3e","--dsw-alias-button-primary-hover":"#6f5337","--dsw-alias-button-primary-dimmed":"#dbd1c1","--dsw-alias-button-elevated-fill":"#fffcf5","--dsw-alias-button-floating-fill":"#fffcf5","--dsw-alias-button-floating-hover":"#f4f1e9","--dsw-alias-button-contrast-fill":"#4a3f35","--dsw-alias-button-ghost-active-fill":"#e7e3d8","--dsw-alias-button-ghost-active-hover":"#e0dcd1","--dsw-alias-button-ghost-active-border":"#cdc2ad","--dsw-alias-state-error-primary":"#b54a35","--dsw-alias-state-error-secondary":"#ebd8cb","--dsw-alias-state-success-primary":"#267030","--dsw-alias-state-warn-primary":"#92400e","--dsw-alias-state-warn-label":"#92400e","--dsw-alias-markdown-code-block":"#f6f1e7","--dsw-alias-markdown-code-block-banner":"#e8e3d9","--dsw-alias-markdown-citation":"#d1c3b2","--dsw-alias-markdown-placeholder":"#a8a196","--dsw-alias-markdown-tag":"#e7dfd2","--dsw-alias-markdown-code-segment-selected":"#e2d9cb","--dsw-alias-markdown-code-segment-unselected":"#ebe6db","--dsw-alias-scrollbar-bg-l1":"#e4dfd4","--dsw-alias-scrollbar-bg-l2":"#ddd8cd","--dsw-alias-scrollbar-hover-l1":"#d6d1c6","--dsw-alias-scrollbar-hover-l2":"#ccc6bc","--dsw-alias-switch-thumb":"#f5f1e6","--dsw-alias-toast-bg":"#fffcf5","--dsw-alias-toast-label":"#4a3f35","--dsw-alias-tooltip-bg":"#5f544a","--dsw-alias-menu-group-header-fill":"#eeeadf","--dsw-menu-surface-fill":"#fffcf5","--dsw-specific-sidebar-fill":"#ece5d8","--dsw-specific-sidebar-nav-item-active":"#ddd2c2","--dsw-specific-bubble":"#ebe5d9","--dsw-specific-input-major":"#dbd0ba","--dsw-specific-menu":"#fffcf5","--dsw-specific-selector":"#ece8dd","--dsw-specific-tip":"#e9e2d5","--dsw-alias-file-diff-added-bg":"#dcecd6","--dsw-alias-file-diff-deleted-bg":"#edddd1","--dsw-alias-code-diff-added":"#1a7f37","--dsw-alias-code-diff-deleted":"#b54a35","--dsw-font-markdown-base-strong-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small":"12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-m-18-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-markdown-table-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-11":"11px/14px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-16":"16px/24px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h4":"600 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h2":"700 calc(19px + calc(14px - 14px)) / calc(28px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-strong":"600 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-strong-11-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-markdown-base-italic":"italic 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h1":"700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-s-14-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-markdown-h3":"700 calc(18px + calc(14px - 14px)) / calc(26px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-11-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-markdown-base":"14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-strong-13-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-base-strong-16":"500 16px/24px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-12":"12px/18px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong":"600 12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-strong-16-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-s-strong-14-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-xl-24":"600 24px/32px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-s-strong-14":"500 14px/22px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-base-strong-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-l-20-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-xxs-strong-12-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-markdown-small-italic":"italic 12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxxs-strong-11":"500 11px/14px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-13-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-markdown-base-strong-italic":"italic 600 14px / calc(24px + calc(14px - 14px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-strong-italic":"italic 600 12px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table":"min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h2-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xl-24-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-xs-13":"13px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-base-16-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-font-s-14":"14px/22px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h1-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table-head-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h3-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-strong-12":"500 12px/18px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-table-head":"500 min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xs-strong-13":"500 13px/20px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-m-18":"500 16px/28px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-small-italic-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-family-brand":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-l-20":"500 20px/28px \"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-markdown-h4-font-family":"\"Lora\", Georgia, \"Times New Roman\", serif","--dsw-font-xxs-12-font-family":"\"Libre Baskerville\", \"Lora\", Georgia, serif","--dsw-elevation-soft":"0 0 0 .5px rgba(40, 33, 26, 0.15), 0 4px 14px rgba(40, 33, 26, 0.07)","--dsw-elevation-panel":"0 0 0 .5px rgba(40, 33, 26, 0.15), 0 12px 30px rgba(40, 33, 26, 0.09)","--dsw-elevation-prominent":"0 0 0 .5px rgba(40, 33, 26, 0.15), 0 24px 50px rgba(40, 33, 26, 0.11)","--dsw-alias-markdown-inline-code":"#e7e3d8","--dsw-alias-json-tree-hover":"#ebe6db","--dsw-alias-json-tree-property":"#7e5e3e","--dsw-alias-json-tree-punctuation":"#7d6b56","--dsw-alias-json-tree-number":"#0b7285","--dsw-alias-json-tree-keyword":"#8250df","--dsw-alias-json-tree-icon":"#7d6b56","--dsw-alias-state-idle-primary":"#7d6b56","--dsw-alias-state-done-primary":"#2a7c35","--dsw-alias-state-business-primary":"#7c5c3d","--dsw-alias-state-warn-secondary":"#e6d6c6","--dsw-alias-state-warn-tertiary":"#eee5d7","--dsw-alias-state-success-secondary":"#d7dfcb","--dsw-alias-state-success-tertiary":"#e7e9da","--dsw-alias-border-selected":"#7e5e3e","--dsw-alias-border-inverted":"#454340","--dsw-alias-border-inverted2":"#62605c","--dsw-alias-card-fill":"#fffcf5","--dsw-alias-card-tile-fill":"#f7f3e9","--dsw-alias-settings-card-fill":"#fffcf5","--dsw-alias-settings-card-stroke":"#cfc4af","--dsw-alias-onboarding-card-fill":"#fffcf5","--dsw-alias-label-document-preview":"#4a3f35","--dsw-alias-label-primary-bluish":"#5c4a38","--dsw-alias-label-shimmer":"#8c8475","--dsw-alias-label-deep-diving-shimmer":"#8c8475","--dsw-alias-label-on-color":"#ffffff","--dsw-alias-hovercard-label-primary":"#4a3f35","--dsw-alias-hovercard-label-secondary":"#7d6b56","--dsw-alias-hovercard-label-tertiary":"#746350","--dsw-alias-hovercard-state-error":"#b54a35","--dsw-alias-hovercard-state-done":"#2a7c35","--dsw-alias-bg-mask-1":"rgba(245,241,230,0.6)","--dsw-alias-bg-mask-2":"rgba(245,241,230,0.8)","--dsw-alias-bg-mask-3":"rgba(245,241,230,0.92)","--dsw-alias-bg-mask-photo":"rgba(245,241,230,0.4)","--dsw-alias-bg-document-selection":"#e2d9cb","--dsw-alias-button-info-fill":"#7a5b3c","--dsw-alias-button-info-hover":"#6f5337","--dsw-alias-button-tool-bar-fill":"#ece8dd","--dsw-alias-button-tool-bar-fill-invisible":"transparent","--dsw-alias-button-tool-bar-hover":"#e4dfd4","--dsw-alias-chart-tools":"#a67c52","--dsw-alias-chart-messages":"#8d6e4c","--dsw-alias-chart-system":"#735a3a","--dsw-alias-illustration-surface":"#fffcf5","--dsw-alias-illustration-shadow":"#dbd6cb","--dsw-alias-illustration-backing":"#e6e3d8","--dsw-alias-trajectory-accent":"#7e5e3e","--dsw-alias-menu-icon":"#7d6b56","--dsw-alias-tooltip-label":"#f5f1e6","--dsw-alias-tooltip-key-bg":"#524840","--dsw-alias-toast-action":"#7e5e3e","--dsw-alias-onboarding-accent":"#7e5e3e","--dsw-alias-onboarding-checkbox-border":"#dbd0ba","--dsw-alias-turn-trigger-bg":"#eeeadf","--dsw-alias-turn-trigger-bg-hover":"#e7e3d8","--dsw-alias-brand-primary-new-colorprimary-new-color":"#7e5e3e","--dsw-alias-file-diff-added-gutter":"#cbe8cb","--dsw-alias-file-diff-deleted-gutter":"#e8d0c3","--dsw-alias-file-diff-added-marker":"#1a7f37","--dsw-alias-file-diff-deleted-marker":"#b54a35","--dsw-alias-bg-document-preview":"#fffcf5","--dsw-alias-bg-multi-select":"#e9e2d5","--dsw-alias-border-l2-darkmode-thin":"#d2c7b2","--dsw-alias-card-fill-hover":"#f8f4ed","--dsw-alias-hovercard-bg":"#fffcf5","--dsw-alias-illustration-background":"#fffcf5","--dsw-alias-illustration-detail":"#7e5e3e","--dsw-alias-illustration-inset":"#eeeadf","--dsw-alias-json-tree-string":"#1a7f37","--dsw-alias-label-deep-diving":"#8c8475","--dsw-alias-onboarding-secondary-fill":"#f9f5ec","--dsw-alias-state-business-tertiary":"#ede7da","--dsw-specific-bubble-highlight":"#efeae1","--dsw-specific-file-upload-track":"#e0dcd1","--dsw-specific-guide-hero":"#e9e2d5","--dsw-specific-login-input":"#dbd0ba","--dsw-specific-sidebar-glass-fill":"rgba(236,229,216,0.72)","--dsw-specific-sidebar-glass-hover":"rgba(236,229,216,0.86)","--dsw-specific-sidebar-glass-collapsed-fill":"rgba(236,229,216,0.9)","--dsw-specific-sidebar-glass-collapsed-hover":"rgba(236,229,216,0.95)","--dsw-specific-sidebar-nav-item-active-accent":"#d4c7b6","--dsw-specific-sidebar-right-flash":"#ddd4c4","--dsw-specific-sidebar-tint":"#e5ddcf","--dsw-specific-sidebar-wash-top":"#e0dacd","--dsw-specific-sidebar-wash-top-clear":"rgba(236,229,216,0)","--dsw-specific-sidebar-wash-bottom":"#e0dacd","--dsw-specific-sidebar-wash-bottom-clear":"rgba(236,229,216,0)","--dsw-linear-gradient-think":"linear-gradient(180deg, #f5f1e6 20.19%, #f5f1e600 100%)","--dsw-linear-think-select":"linear-gradient(180deg, #f6f1e7 20.19%, #f6f1e700 100%)"},"label":"@theme.vintagePaper"}};
    const THEME_IDS = Object.keys(THEMES);




    const SHAPES = {


      absolutely: { '--dsw-radius-xs': '0px', '--dsw-radius-sm': '0px', '--dsw-radius-md': '0px', '--dsw-radius-lg': '0px', '--dsw-radius-xl': '0px', '--dsw-radius-panel': '0px' },
      manuscript: { '--dsw-radius-xs': '2px', '--dsw-radius-sm': '4px', '--dsw-radius-md': '6px', '--dsw-radius-lg': '8px', '--dsw-radius-xl': '12px', '--dsw-radius-panel': '16px' },

      'vintage-paper': { '--dsw-radius-xs': '2px', '--dsw-radius-sm': '4px', '--dsw-radius-md': '6px', '--dsw-radius-lg': '8px', '--dsw-radius-xl': '12px', '--dsw-radius-panel': '16px' },
      crt: {
        '--dsw-radius-xs': '2px', '--dsw-radius-sm': '2px', '--dsw-radius-md': '3px',
        '--dsw-radius-lg': '4px', '--dsw-radius-xl': '6px', '--dsw-radius-panel': '8px',
        '--dsw-corner-shape': 'superellipse(1)',
      },
      knot: { '--dsw-radius-xs': '4px', '--dsw-radius-sm': '6px', '--dsw-radius-md': '10px', '--dsw-radius-lg': '14px', '--dsw-radius-xl': '18px', '--dsw-radius-panel': '24px' },
      dash: { '--dsw-radius-xs': '4px', '--dsw-radius-sm': '6px', '--dsw-radius-md': '8px', '--dsw-radius-lg': '10px', '--dsw-radius-xl': '14px', '--dsw-radius-panel': '18px' },
      miami: { '--dsw-radius-xs': '6px', '--dsw-radius-sm': '10px', '--dsw-radius-md': '14px', '--dsw-radius-lg': '18px', '--dsw-radius-xl': '22px', '--dsw-radius-panel': '28px' },
      tide: { '--dsw-radius-xs': '4px', '--dsw-radius-sm': '8px', '--dsw-radius-md': '12px', '--dsw-radius-lg': '16px', '--dsw-radius-xl': '20px', '--dsw-radius-panel': '24px' },
      phosphor: { '--dsw-radius-xs': '2px', '--dsw-radius-sm': '2px', '--dsw-radius-md': '3px', '--dsw-radius-lg': '4px', '--dsw-radius-xl': '6px', '--dsw-radius-panel': '8px' },
      rose: { '--dsw-radius-xs': '8px', '--dsw-radius-sm': '12px', '--dsw-radius-md': '16px', '--dsw-radius-lg': '20px', '--dsw-radius-xl': '24px', '--dsw-radius-panel': '32px' },
      beacon: {
        '--dsw-alias-border-l1': '#4a4a4a', '--dsw-alias-border-l2': '#6e6e6e',
        '--dsw-alias-border-l3': '#8a8a8a', '--dsw-alias-border-l4': '#9a9a9a',
        '--dsw-alias-border-selected': '#9a9a9a',
      },
    };


    const MONO_STACK = '"JetBrains Mono", ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, monospace';


    function ocSans(family) {
      return '"' + family + '", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    }
    function ocSerif(family) {
      return '"' + family + '", Georgia, "Times New Roman", serif';
    }





    const FONTS = {
      zhuoer:       { body: ocSans('DM Sans'), chat: ocSans('DM Sans') },
      knot:       { body: ocSans('Geist') },
      absolutely: { body: ocSans('Space Grotesk'), chat: ocSerif('Lora') },
      beacon:     { body: ocSans('Atkinson Hyperlegible Next'), chat: ocSans('Atkinson Hyperlegible Next') },
      phosphor:   { body: MONO_STACK, chat: MONO_STACK },
      crt:        { body: MONO_STACK, chat: MONO_STACK },
      dash:       { body: ocSans('DM Sans'), chat: ocSerif('Fraunces') },
      manuscript: { body: ocSerif('Lora'), chat: ocSerif('Lora') },
      miami:      { body: ocSans('Space Grotesk'), chat: ocSans('Space Grotesk') },
      rose:       { body: ocSans('DM Sans'), chat: ocSans('DM Sans') },
      tide:       { body: ocSans('IBM Plex Sans') },
    };


    const FONT_CHOICES = [
      ['DM Sans', 'DM Sans'],
      ['Geist', 'Geist'],
      ['Space Grotesk', 'Space Grotesk'],
      ['Atkinson Hyperlegible Next', 'Atkinson Hyperlegible Next'],
      ['IBM Plex Sans', 'IBM Plex Sans'],
      ['Instrument Sans', 'Instrument Sans'],
      ['Inter', 'Inter'],
      ['Manrope', 'Manrope'],
      ['Lora', 'Lora（衬线）'],
      ['Fraunces', 'Fraunces（衬线）'],
      ['Source Serif 4', 'Source Serif 4（衬线）'],
      ['Fira Code', 'Fira Code（等宽）'],
      ['Geist Mono', 'Geist Mono（等宽）'],
      ['DM Sans, Zhuoer Kai SC', 'Zhuoer 楷体（中文）'],
      ['__mono__', '等宽'],
    ];



    const CJK_SANS = '"Zhuoer Sans SC", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", "DengXian", sans-serif';
    const CJK_SERIF = '"Zhuoer Serif SC", "Noto Serif SC", "Songti SC", "SimSun", serif';
    const CJK_MONO = '"Sarasa Mono SC", "Zhuoer Sans SC", "Noto Sans SC", "Microsoft YaHei", ui-monospace, monospace';
    function withCJK(stack) {
      const s = String(stack);
      if (/sans-serif\s*$/.test(s)) return s.replace(/sans-serif\s*$/, CJK_SANS);
      if (/serif\s*$/.test(s)) return s.replace(/serif\s*$/, CJK_SERIF);
      if (/monospace\s*$/.test(s)) return s.replace(/monospace\s*$/, CJK_MONO);
      return s;
    }





















    const ZR_ASSET_BASE = 'dsh-zhuoer-theme/assets/';

    const ZR_PKG_ASSET_BASE = 'plugins/dsh-zhuoer-theme/assets/';


    const FONT_FACES = [
      ['JetBrains Mono', 'jetbrains-mono-latin.woff2', 'jetbrains-mono-italic-latin.woff2'],
      ['Lora', 'lora-latin.woff2', 'lora-italic-latin.woff2'],
      ['DM Sans', 'dm-sans-latin.woff2', 'dm-sans-italic-latin.woff2'],
      ['Space Grotesk', 'space-grotesk-latin.woff2', ''],
      ['IBM Plex Sans', 'ibm-plex-sans-latin.woff2', 'ibm-plex-sans-italic-latin.woff2'],
      ['Atkinson Hyperlegible Next', 'atkinson-hyperlegible-next-latin.woff2', 'atkinson-hyperlegible-next-italic-latin.woff2'],
      ['Geist', 'geist-latin.woff2', ''],
      ['Fraunces', 'fraunces-latin.woff2', 'fraunces-italic-latin.woff2'],
      ['Instrument Sans', 'instrument-sans-latin.woff2', ''],
      ['Inter', 'inter-latin.woff2', ''],
      ['Manrope', 'manrope-latin.woff2', ''],
      ['Source Serif 4', 'source-serif-4-latin.woff2', ''],
      ['Fira Code', 'fira-code-latin.woff2', ''],
      ['Geist Mono', 'geist-mono-latin.woff2', ''],
      ['Zhuoer Sans SC', 'noto-sans-sc-subset.woff2', ''],
      ['Zhuoer Serif SC', 'noto-serif-sc-subset.woff2', ''],

      ['Zhuoer Kai SC', 'zhuoer-kai-sc-subset.woff2', '', '400'],
    ];
    const FONT_BASE = ZR_ASSET_BASE + 'fonts/';


    const BRAND_LOGO = ZR_PKG_ASSET_BASE + ZR_ASSET_MANIFEST['logo/zhuoer.svg'];
    const fontFaceCss = FONT_FACES.map(function ([family, file, italic, weight]) {
      const face = function (src, style) {
        return '@font-face{font-family:"' + family + '";src:url("' + FONT_BASE + src + '") format("woff2");font-weight:'
          + (style === 'italic' ? '100 900' : (weight || '100 900')) + ';font-style:' + style + ';font-display:swap;}';
      };
      return face(file, 'normal') + (italic ? face(italic, 'italic') : '');
    }).join('');
    // #region font-family  (scripts/test-font-family.mjs 会抠出这一段做无头验证，别把标记删了)

    function swapFamily(value, stack) {
      const m = String(value).match(/"[^"]+"[\s\S]*$/);



      const safe = String(stack == null ? '' : stack)
        .replace(/[\x7b\x7d\x3b\x3c\x3e\x5c]/g, '')
        .replace(/[\x00-\x1f\x7f]/g, '');
      return m ? String(value).slice(0, m.index) + safe : value;
    }






























    const ZR_FONT_FAMILY_VAR_RE = /"[^"]+"[\s\S]*$/;

    function zrFontTail(value) {
      const m = String(value).match(ZR_FONT_FAMILY_VAR_RE);
      return m ? m[0] : '';
    }






    function zrFontFinal(uiTail, chatTail) {
      const ui = String(uiTail || '');
      const chat = String(chatTail || '') || ui;
      const out = { ui: '', chat: '' };
      if (ui) out.ui = 'var(--dsh-font-family-text, var(--zr-font-ui, ' + ui + ')), ' + ui;
      if (chat) out.chat = 'var(--dsh-font-family-text, var(--zr-font-chat, var(--zr-font-ui, '
        + chat + '))), ' + chat;
      return out;
    }






    function zrDeferFontFamily(key, value) {
      const s = String(value);
      const tail = zrFontTail(s);

      if (!tail) return s;
      if (key === '--dsw-font-family-brand') return s;

      const fam = /-markdown/.test(key) ? 'var(--zr-font-chat-final)' : 'var(--zr-font-ui-final)';
      return swapFamily(s, fam);
    }







    function zrFontStack(fam) {


      const s = String(fam == null ? '' : fam)
        .replace(/[\x7b\x7d\x3b\x3c\x3e\x5c]/g, '')
        .replace(/[\x00-\x1f\x7f]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (!s) return '';
      return /(?:sans-serif|serif|monospace|cursive|fantasy|system-ui)\s*$/i.test(s)
        ? s : s + ', sans-serif';
    }
    // #endregion font-family





    function scaleShadow(css, k) {
      if (!css) return css;
      return String(css)


        .replace(/#([0-9a-fA-F]{4})\b/g, function (m, h) { return '#' + [...h].map(function (c) { return c + c; }).join(''); })
        .replace(/#([0-9a-fA-F]{3})\b/g, function (m, h) { return '#' + [...h].map(function (c) { return c + c; }).join(''); })
        .replace(/rgba\(([^)]+)\)/g, function (m, body) {
          const p = body.split(',').map(function (s) { return s.trim(); });
          if (p.length < 4) return m;
          const a = parseFloat(p[3]);
          if (!isFinite(a)) return m;
          return 'rgba(' + p[0] + ', ' + p[1] + ', ' + p[2] + ', ' + Math.max(0, Math.min(1, a * k)).toFixed(3) + ')';
        })
        .replace(/#([0-9a-fA-F]{6})([0-9a-fA-F]{2})\b/g, function (m, rgb, aa) {
          const a = (parseInt(aa, 16) / 255) * k;
          const hex = Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
          return '#' + rgb + hex;
        });
    }




    const SHADOW_STRENGTH = { dark: 0.48, light: 0.22 };



    const CUSTOM_MAX = 24;
    const SHADOWS = {"zhuoer":{"sm":"0 1px 2px #00000040","lg":"0 12px 32px #0006","xl":"0 24px 48px #00000080"},"absolutely":{"sm":"0 1px 2px rgba(0, 0, 0, 0.35)","lg":"0 12px 32px rgba(0, 0, 0, 0.55)","xl":"0 24px 48px rgba(0, 0, 0, 0.65)"},"beacon":{"sm":"0 1px 2px rgba(0, 0, 0, 0.9)","lg":"0 12px 32px rgba(0, 0, 0, 0.95)","xl":"0 24px 48px rgba(0, 0, 0, 0.98)"},"crt":{"sm":"0 1px 2px rgba(0, 0, 0, 0.45)","lg":"0 12px 32px rgba(0, 0, 0, 0.65)","xl":"0 24px 48px rgba(0, 0, 0, 0.75)"},"dash":{"sm":"0 1px 2px rgba(10, 6, 4, 0.35)","lg":"0 12px 32px rgba(10, 6, 4, 0.55)","xl":"0 24px 48px rgba(10, 6, 4, 0.65)"},"knot":{"sm":"0 1px 2px rgba(0, 0, 0, 0.4)","lg":"0 12px 32px rgba(0, 0, 0, 0.6)","xl":"0 24px 48px rgba(0, 0, 0, 0.7)"},"manuscript":{"sm":"0 1px 2px rgba(60, 45, 20, 0.06)","lg":"0 12px 28px rgba(60, 45, 20, 0.1)","xl":"0 24px 48px rgba(60, 45, 20, 0.14)"},"miami":{"sm":"0 1px 2px rgba(4, 0, 14, 0.45)","lg":"0 12px 32px rgba(4, 0, 14, 0.65)","xl":"0 24px 48px rgba(4, 0, 14, 0.75)"},"phosphor":{"sm":"0 1px 2px rgba(0, 6, 2, 0.4)","lg":"0 12px 32px rgba(0, 6, 2, 0.6)","xl":"0 24px 48px rgba(0, 6, 2, 0.7)"},"rose":{"sm":"0 1px 2px rgba(6, 4, 12, 0.4)","lg":"0 12px 32px rgba(6, 4, 12, 0.6)","xl":"0 24px 48px rgba(6, 4, 12, 0.7)"},"tide":{"sm":"0 1px 2px rgba(2, 6, 12, 0.4)","lg":"0 12px 32px rgba(2, 6, 12, 0.6)","xl":"0 24px 48px rgba(2, 6, 12, 0.7)"},"vintage-paper":{"sm":"2px 3px 5px 0px hsl(28 13% 20% / 0.12), 2px 1px 2px -1px hsl(28 13% 20% / 0.12)","lg":"2px 3px 5px 0px hsl(28 13% 20% / 0.12), 2px 4px 6px -1px hsl(28 13% 20% / 0.12)","xl":"2px 3px 5px 0px hsl(28 13% 20% / 0.12), 2px 8px 10px -1px hsl(28 13% 20% / 0.12)"}};









    const SPEC_V = 1;












    function zrMergePref(raw, patch, maxCount, specV) {
      const base = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
      const p = (patch && typeof patch === 'object') ? patch : {};
      const next = Object.assign({}, base, p);

      try { delete next.droppedCustomIds; } catch (e) {              }
      try { delete next.specFromNewer; } catch (e) {              }

      const stored = (typeof base.specV === 'number' && isFinite(base.specV)) ? base.specV : 0;
      const cur = (typeof specV === 'number' && isFinite(specV)) ? specV : 0;
      next.specV = Math.max(stored, cur);


      if (Object.prototype.hasOwnProperty.call(p, 'customThemes')) {
        const visible = Array.isArray(p.customThemes) ? p.customThemes : [];
        const rawList = Array.isArray(base.customThemes) ? base.customThemes : [];
        const limit = (typeof maxCount === 'number' && maxCount >= 0) ? maxCount : 0;
        const idOf = function (c) { return c && typeof c.id === 'string' ? c.id : ''; };
        const seen = new Set(visible.map(idOf).filter(Boolean));

        const keep = rawList.slice(limit).filter(function (c) { const id = idOf(c); return id && !seen.has(id); });
        next.customThemes = visible.concat(keep);
      }
      return next;
    }







    // #region autoslot
    const AUTO_SLOT_FALLBACK = ['zhuoer', 'tide', 'manuscript'];
    const AUTO_SLOT_HOURS = [6, 12, 18];
    const zrFloorHour = function (hour) { return typeof hour === 'number' && isFinite(hour) ? Math.floor(hour) : 0; };
    function zrAutoSlotAt(hour) {
      const h = zrFloorHour(hour);


      const passed = AUTO_SLOT_HOURS.filter(function (b) { return h >= b; }).length;
      return passed === 0 ? AUTO_SLOT_HOURS.length - 1 : passed - 1;
    }
    function zrAutoSlots(raw) {
      const out = AUTO_SLOT_FALLBACK.slice();
      if (!Array.isArray(raw)) return out;
      out.forEach((id, i) => { if (typeof raw[i] === 'string' && THEME_IDS.includes(raw[i])) out[i] = raw[i]; });
      return out;
    }
    function zrAutoThemeFor(pref, hour) {
      if (!pref || pref.autoTheme !== true) return '';
      const slots = Array.isArray(pref.autoSlots) ? pref.autoSlots : AUTO_SLOT_FALLBACK;
      const id = slots[zrAutoSlotAt(hour)];
      return typeof id === 'string' ? id : '';
    }


    function zrAutoNextBoundary(hour) {
      return AUTO_SLOT_HOURS.find(function (b) { return b > zrFloorHour(hour); }) ?? AUTO_SLOT_HOURS[0];
    }



    let zrAutoPinned = false;
    function zrAutoSetPinned(v) { zrAutoPinned = v === true; }
    function zrAutoIsPinned() { return zrAutoPinned; }


    function zrAutoRestoreOk(prev, themeIds, customIds) {
      if (typeof prev !== 'string' || !prev) return false;
      return [themeIds, customIds].some(function (ids) { return Array.isArray(ids) && ids.includes(prev); });
    }
    // #endregion autoslot







    function mdAxisOf(v, legacy) {
      if (v === 'compact' || v === 'roomy') return v;
      if (v === 'normal') return 'normal';
      return v === undefined || v === null ? legacy : 'normal';
    }




    function zrQuicknavDecode(v, hasStore) {
      if (v === 'off' || v === 'all' || v === 'three') return v;
      return (hasStore === true && (v === undefined || v === null)) ? 'three' : 'off';
    }

















































    function defaultPref() {
      return {
        theme: 'zhuoer', customThemes: [], mode: 'auto', bgSource: 'none', bgStyle: 'fade',
        bgOpacity: 85, bgImage: '', bgOnEmpty: true, bgOnSession: true, sidebarGlass: 0, sharp: false,
        a11yHit: false, mdLineHeight: 'normal', mdParaGap: 'normal', mdHeadSize: 'theme', mdCode: 'none',
        mdTable: 'plain', mdQuote: 'plain', procIconColor: false, mdHeading: 'soft',
        fontScale: 100, chatWidth: 0, accent: '', uiFont: '', sidebarFont: '', quicknav: 'off',
        brandLogo: false, brandImage: '', editorWidth: ZR_ED_W_DEFAULT,
        autoTheme: false, autoSlots: AUTO_SLOT_FALLBACK.slice(), autoThemePrev: '', pureColor: false,

        liveBreath: true, livePermDot: true, livePress: true, liveProject: true, liveBadges: true, liveQueue: true,


        introSeen: false,
        specV: SPEC_V, droppedCustomIds: [], specFromNewer: false,
      };
    }
    function normalizeSpec(customs) {
      for (const c of customs) {
        const bg = c && c.bg;
        if (bg && bg.kind !== 'photo' && bg.kind !== 'texture') {
          bg.kind = bg.source === 'theme' ? 'texture' : 'photo';
        }
      }
      return customs;
    }
    function readPref() {
      try {
        const raw = window.localStorage.getItem(STORE);
        const p = raw ? JSON.parse(raw) : {};

        const rawCustoms = Array.isArray(p.customThemes) ? p.customThemes : [];



        const storedSpecV = (typeof p.specV === 'number' && isFinite(p.specV)) ? p.specV : 0;
        const specFromNewer = storedSpecV > SPEC_V;

        const customs = rawCustoms.slice(0, CUSTOM_MAX).map(sanitizeCustomSpec).filter(Boolean);



        if (!specFromNewer) normalizeSpec(customs);
        const dropped = rawCustoms.slice(CUSTOM_MAX).map(function (c) { return c && typeof c.id === 'string' ? c.id : ''; }).filter(Boolean);
        const themeKnown = THEME_IDS.includes(p.theme)
          || customs.some(function (c) { return c.id === p.theme; });

        const zrLegacyMd = p.mdDensity === 'compact' || p.mdDensity === 'roomy' ? p.mdDensity : 'normal';



        const live = function (k) { return p[k] !== undefined ? p[k] === true : p.liveState !== false; };
        return {
          theme: themeKnown ? p.theme : 'zhuoer',
          customThemes: customs,


          specV: storedSpecV,
          specFromNewer: specFromNewer,

          editorWidth: zrClampEdW(p.editorWidth),
          droppedCustomIds: dropped,
          mode: p.mode === 'light' || p.mode === 'dark' ? p.mode : 'auto',
          bgSource: ['none', 'theme', 'image'].includes(p.bgSource) ? p.bgSource : 'none',
          bgStyle: p.bgStyle === 'full' ? 'full' : 'fade',
          bgOpacity: typeof p.bgOpacity === 'number' && p.bgOpacity >= 0 && p.bgOpacity <= 100 ? p.bgOpacity : 85,
          sidebarGlass: typeof p.sidebarGlass === 'number' && p.sidebarGlass >= 0 && p.sidebarGlass <= 100 ? p.sidebarGlass : 0,


          bgImage: typeof p.bgImage === 'string' && p.bgImage.indexOf('data:image/') === 0 ? p.bgImage : '',
          bgOnEmpty: p.bgOnEmpty !== false,
          bgOnSession: p.bgOnSession !== false,

          sharp: p.sharp === true,

          a11yHit: p.a11yHit === true,
          liveBreath: live('liveBreath'),
          livePermDot: live('livePermDot'),
          livePress: live('livePress'),
          liveProject: live('liveProject'),
          liveBadges: live('liveBadges'),
          liveQueue: live('liveQueue'),


          mdLineHeight: mdAxisOf(p.mdLineHeight, zrLegacyMd),
          mdParaGap: mdAxisOf(p.mdParaGap, zrLegacyMd),

          mdHeadSize: p.mdHeadSize === 'compact' || p.mdHeadSize === 'clear' ? p.mdHeadSize : 'theme',
          mdCode: p.mdCode === 'line' || p.mdCode === 'card' ? p.mdCode : 'none',
          mdTable: p.mdTable === 'line' || p.mdTable === 'zebra' ? p.mdTable : 'plain',
          mdQuote: p.mdQuote === 'strong' ? 'strong' : 'plain',

          procIconColor: p.procIconColor === true,


          mdHeading: p.mdHeading === 'follow' || p.mdHeading === 'brand' ? p.mdHeading : 'soft',
          fontScale: [90, 100, 110, 125, 140].includes(p.fontScale) ? p.fontScale : 100,



          chatWidth: typeof p.chatWidth === 'number' && p.chatWidth >= 640 && p.chatWidth <= 1600 ? Math.round(p.chatWidth) : 0,
          accent: typeof p.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.accent) ? p.accent : '',
          uiFont: typeof p.uiFont === 'string' ? p.uiFont.slice(0, 60) : '',


          sidebarFont: typeof p.sidebarFont === 'string' ? p.sidebarFont.slice(0, 60) : '',



          quicknav: zrQuicknavDecode(p.quicknav, !!raw),


          brandLogo: p.brandLogo === true,
          brandImage: typeof p.brandImage === 'string' && p.brandImage.indexOf('data:image/') === 0 ? p.brandImage : '',

          autoTheme: p.autoTheme === true,
          autoSlots: zrAutoSlots(p.autoSlots),



          autoThemePrev: typeof p.autoThemePrev === 'string' ? p.autoThemePrev.slice(0, 40) : '',


          pureColor: p.pureColor === true,

          introSeen: p.introSeen === true,
        };
      } catch (e) {
        return defaultPref();
      }
    }







    function zrClearPrefMirror() {
      try {
        if (!window.fetch) return Promise.resolve(false);
        return window.fetch('/dsh-zhuoer-theme/api/pref', {
          method: 'DELETE',
          headers: { 'x-zhuoer-client': '1' },
          keepalive: true,
        }).then(function (r) { return r.ok || r.status === 204; })
          .catch(function () { return false; });
      } catch (e) { return Promise.resolve(false); }
    }



    let zrMirrorTimer = 0;
    let zrMirrorPending = null;






    let zrPrefPullDone = false;
    function zrPrefSettlePull(adopted) {
      zrPrefPullDone = true;
      try {
        const p = zrMirrorPending;
        zrMirrorPending = null;

        if (p && !adopted && ZR_LOCAL_STORE_AT_BOOT) zrPushPrefMirror(p);
      } catch (e) {              }
    }



    let zrPullSettleTimer = 0;
    try {
      zrPullSettleTimer = (window.setTimeout || setTimeout)(function () {
        zrPullSettleTimer = 0;
        if (!zrPrefPullDone) zrPrefSettlePull(false);
      }, 4000);
    } catch (e) {              }
    function zrPushPrefMirror(payload) {
      try {
        if (!window.fetch || !payload) return;
        zrMirrorPending = payload;

        if (!zrPrefPullDone) return;
        if (zrMirrorTimer) return;
        zrMirrorTimer = (window.setTimeout || setTimeout)(function () {
          zrMirrorTimer = 0;
          const p = zrMirrorPending;
          zrMirrorPending = null;
          if (!p) return;
          try {
            const body = Object.assign({}, p, { savedAt: Date.now() });
            const text = JSON.stringify(body);
            const bytes = zrUtf8Bytes(text);
            const plan = zrMirrorPlan(bytes, ZR_PREF_MIRROR_MAX);


            if (plan !== 'ok') { zrMirrorSetState(plan, bytes); return; }
            window.fetch('/dsh-zhuoer-theme/api/pref', {
              method: 'POST',
              headers: { 'content-type': 'application/json', 'x-zhuoer-client': '1' },
              body: text,
              keepalive: true,
            }).then(function (r) {
              if (!r) return;


              zrMirrorSetState(r.ok ? 'ok' : (r.status === 413 ? 'too-big' : 'failed'), bytes);
            }).catch(function () {

              zrMirrorSetState('failed', bytes);
            });
          } catch (e) {              }
        }, 400);
      } catch (e) {              }
    }


    let zrPrefFromMirror = false;
    function zrPrefSource() { return zrPrefFromMirror ? 'mirror' : 'local'; }








    const ZR_PREF_MIRROR_MAX = 524288;
    let zrMirrorState = '';
    let zrMirrorBytes = 0;


    function zrUtf8Bytes(s) {
      try {
        if (typeof TextEncoder === 'function') return new TextEncoder().encode(String(s == null ? '' : s)).length;
      } catch (e) {                   }
      return String(s == null ? '' : s).length;
    }







    function zrMirrorPlan(bytes, max) {
      const n = typeof bytes === 'number' && isFinite(bytes) ? bytes : -1;
      const limit = typeof max === 'number' && max > 0 ? max : ZR_PREF_MIRROR_MAX;
      if (n <= 0) return 'failed';
      return n > limit ? 'too-big' : 'ok';
    }

    function zrPrefMirrorInfo() {
      return { state: zrMirrorState, bytes: zrMirrorBytes, max: ZR_PREF_MIRROR_MAX };
    }

    function zrMirrorSetState(next, bytes) {
      const changed = next !== zrMirrorState;
      zrMirrorState = next;
      zrMirrorBytes = typeof bytes === 'number' ? bytes : zrMirrorBytes;
      if (changed) { try { zrMirrorDirty(); } catch (e) {              } }
    }

    let zrMirrorDirty = function () {};












    function zrPrefShouldTakeRemote(remoteSavedAt, localSavedAt, localStoreAtBoot) {
      const remote = Number(remoteSavedAt || 0);
      if (!(remote > 0)) return false;
      if (localStoreAtBoot === false) return true;
      return remote > Number(localSavedAt || 0);
    }


    const ZR_LOCAL_STORE_AT_BOOT = (function () {
      try { return !!window.localStorage.getItem(STORE); } catch (e) { return true; }
    })();
    function zrPullPrefMirror() {
      try {
        if (!window.fetch) return;




        try {
          if (window.localStorage.getItem('dsh-zhuoer-theme:no-pull') === '1') { zrPrefPullDone = true; return; }
        } catch (e) {              }
        window.fetch('/dsh-zhuoer-theme/api/pref', { headers: { 'x-zhuoer-client': '1' }, cache: 'no-store' })
          .then(function (r) {

            if (r.status === 204) return null;
            return r.ok ? r.json() : null;
          })
          .then(function (remote) {
            let adopted = false;
            try {
              if (!remote || typeof remote !== 'object' || Array.isArray(remote)) return;
              let localSaved = 0;
              try { localSaved = JSON.parse(window.localStorage.getItem(STORE) || '{}').savedAt || 0; } catch (e) { localSaved = 0; }


              if (!zrPrefShouldTakeRemote(remote.savedAt, localSaved, ZR_LOCAL_STORE_AT_BOOT)) return;
              try { window.localStorage.setItem(STORE, JSON.stringify(remote)); } catch (e) { return; }


              zrPrefFromMirror = true;
              adopted = true;
              try { emitChange(); } catch (e) {              }
            } finally {

              zrPrefSettlePull(adopted);
            }
          })
          .catch(function () { zrPrefSettlePull(false); });
      } catch (e) {              }
    }


    function writePref(patch) {
      const res = { ok: false, error: null };
      try {


        let raw = {};
        try { raw = JSON.parse(window.localStorage.getItem(STORE) || '{}'); } catch (e) { raw = {}; }
        const payload = zrMergePref(raw, patch, CUSTOM_MAX, SPEC_V);



        payload.savedAt = Date.now();
        window.localStorage.setItem(STORE, JSON.stringify(payload));
        res.ok = true;

        try { zrPushPrefMirror(payload); } catch (e) {              }
      } catch (e) { res.error = e; }

      try { window.dispatchEvent(new CustomEvent('dsh-zhuoer-theme:pref')); } catch (e) {              }
      return res;
    }





    function zrEffectivePref(pref) {
      if (!pref || pref.pureColor !== true) return pref;
      return { ...pref, bgSource: 'none', bgImage: '', sidebarGlass: 0, brandLogo: false, pureColor: true };
    }
    function systemScheme() {
      try { return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) { return 'dark'; }
    }
    function resolveScheme(mode, theme) {
      if (mode === 'light' || mode === 'dark') return mode;

      try {
        const pref = theme && typeof theme.getTheme === 'function' ? theme.getTheme() : null;
        const p = pref && (pref.preference || pref.mode || pref.scheme);
        if (p === 'light' || p === 'dark') return p;
      } catch (e) {              }
      return systemScheme();
    }
    // #region derive  (scripts/test-derive.mjs 会抠出这一段做无头验证，别把标记删了)





    const BG_DB = 'dsh-zhuoer-theme-bg';
    const BG_STORE = 'images';



    const IMG_MAX_BYTES = 3 * 1024 * 1024;
    const BG_MAX_BYTES = IMG_MAX_BYTES;
    const imageCache = new Map();
    let bgDbPromise = null;
    let bgReady = false;







    const zrBgBlobUrls = new Map();
    const zrBgMimes = new Map();

    function zrBgRevoke(key) {
      const u = zrBgBlobUrls.get(key);
      if (!u) return;
      zrBgBlobUrls.delete(key);
      zrBgMimes.delete(u);
      try { URL.revokeObjectURL(u); } catch (e) {              }
    }

    function zrBgRevokeAll() {
      zrBgBlobUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) {              } });
      zrBgBlobUrls.clear();
      zrBgMimes.clear();
    }


    function zrBgPrune() {
      zrBgBlobUrls.forEach((u, k) => { if (!imageCache.has(k)) zrBgRevoke(k); });
    }


    function zrDataUrlToBlob(u) {
      const m = /^data:([^;,]*)(;base64)?,/.exec(u);
      if (!m) return null;
      const body = u.slice(m[0].length);
      const mime = m[1] || 'application/octet-stream';
      if (!m[2]) return new Blob([decodeURIComponent(body)], { type: mime });
      const bin = atob(body);


      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) & 0xff;
      return new Blob([bytes], { type: mime });
    }



    function zrBgCacheSet(key, value, keep) {
      let blob = null;
      try {
        if (typeof Blob !== 'undefined' && value instanceof Blob) blob = value;
        else if (typeof value === 'string' && value.indexOf('data:') === 0) blob = zrDataUrlToBlob(value);
      } catch (e) { blob = null; }
      if (!blob) {
        zrCachePut(imageCache, key, value, keep);
        zrBgPrune();
        return value;
      }
      zrBgRevoke(key);
      let url = '';

      try { url = URL.createObjectURL(blob); } catch (e) { url = ''; }
      if (!url) {
        zrCachePut(imageCache, key, value, keep);
        zrBgPrune();
        return value;
      }
      zrBgBlobUrls.set(key, url);
      zrBgMimes.set(url, blob.type || '');
      zrCachePut(imageCache, key, url, keep);
      zrBgPrune();
      return url;
    }

    function zrBgMimeOf(url) {
      return (typeof url === 'string' && zrBgMimes.get(url)) || '';
    }














    function zrPushUserImage(key, dataUrlOrBlob) {
      try {
        if (!window.fetch) return Promise.resolve(false);
        if (!key) return Promise.resolve(false);
        return Promise.resolve().then(function () {

          return new Promise(function (resolve) {
            if (typeof dataUrlOrBlob === 'string' && dataUrlOrBlob.indexOf('data:') === 0) {
              const comma = dataUrlOrBlob.indexOf(',');
              const mime = dataUrlOrBlob.slice(5, comma).split(';')[0] || 'image/png';
              const b64 = comma >= 0 ? dataUrlOrBlob.slice(comma + 1) : '';
              resolve({ mime: mime, data: b64 });
              return;
            }
            if (typeof Blob !== 'undefined' && dataUrlOrBlob instanceof Blob) {
              const reader = new FileReader();
              reader.onload = function () {
                const s = String(reader.result || '');
                const comma = s.indexOf(',');
                resolve({ mime: dataUrlOrBlob.type || 'image/png', data: comma >= 0 ? s.slice(comma + 1) : '' });
              };
              reader.onerror = function () { resolve(null); };
              reader.readAsDataURL(dataUrlOrBlob);
              return;
            }
            resolve(null);
          });
        }).then(function (payload) {
          if (!payload || !payload.data) return false;
          return window.fetch('/dsh-zhuoer-theme/api/user-image', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-zhuoer-client': '1' },
            body: JSON.stringify({ key: key, mime: payload.mime, data: payload.data }),
          }).then(function (r) { return !!r && r.ok; }).catch(function () { return false; });
        }).catch(function () { return false; });
      } catch (e) { return Promise.resolve(false); }
    }


    function zrFetchUserImage(key) {
      try {
        if (!window.fetch || !key) return Promise.resolve('');
        return window.fetch('/dsh-zhuoer-theme/api/user-image?key=' + encodeURIComponent(key), {
          headers: { 'x-zhuoer-client': '1' },
          cache: 'no-store',
        }).then(function (r) {
          if (!r || !r.ok) return '';
          return r.blob().then(function (b) {
            if (!b || !b.size) return '';
            return new Promise(function (resolve) {
              const reader = new FileReader();
              reader.onload = function () { resolve(String(reader.result || '')); };
              reader.onerror = function () { resolve(''); };
              reader.readAsDataURL(b);
            });
          });
        }).catch(function () { return ''; });
      } catch (e) { return Promise.resolve(''); }
    }


    function zrDeleteUserImages() {
      try {
        if (!window.fetch) return Promise.resolve(false);
        return window.fetch('/dsh-zhuoer-theme/api/user-image', {
          method: 'DELETE',
          headers: { 'x-zhuoer-client': '1' },
          keepalive: true,
        }).then(function (r) { return !!r && (r.ok || r.status === 204); })
          .catch(function () { return false; });
      } catch (e) { return Promise.resolve(false); }
    }







    function zrRestoreUserImages(keys) {
      const list = (keys || []).filter(function (k) { return typeof k === 'string' && k.indexOf('img_') === 0; });
      if (!list.length) return Promise.resolve([]);
      return Promise.all(list.map(function (k) {
        return zrFetchUserImage(k).then(function (dataUrl) {
          if (!dataUrl) return '';
          return idbPut(k, dataUrl).then(function () {
            try { zrBgCacheSet(k, dataUrl); } catch (e) {              }
            return k;
          }).catch(function () { return ''; });
        }).catch(function () { return ''; });
      })).then(function (rs) { return rs.filter(Boolean); });
    }












    function zrDownscaleImage(dataUrl, maxEdge) {
      return new Promise(function (resolve) {
        try {
          if (typeof dataUrl !== 'string' || dataUrl.indexOf('data:image/') !== 0) { resolve(null); return; }
          if (dataUrl.indexOf('data:image/svg') === 0) { resolve(null); return; }
          const img = new Image();
          img.onload = function () {
            try {
              const w0 = img.naturalWidth || img.width || 0;
              const h0 = img.naturalHeight || img.height || 0;
              if (!w0 || !h0) { resolve(null); return; }
              const scale = Math.min(1, (maxEdge || 2560) / Math.max(w0, h0));
              const w = Math.max(1, Math.round(w0 * scale));
              const h = Math.max(1, Math.round(h0 * scale));
              const cv = document.createElement('canvas');
              cv.width = w; cv.height = h;
              const cx = cv.getContext('2d');
              if (!cx) { resolve(null); return; }
              cx.drawImage(img, 0, 0, w, h);
              const out = cv.toDataURL('image/webp', 0.92);


              if (typeof out !== 'string' || out.indexOf('data:image/webp') !== 0) { resolve(null); return; }
              resolve(out);
            } catch (e) { resolve(null); }
          };
          img.onerror = function () { resolve(null); };
          img.src = dataUrl;
        } catch (e) { resolve(null); }
      });
    }

    function bgDb() {
      if (!bgDbPromise) {
        bgDbPromise = new Promise(function (resolve, reject) {
          try {
            if (typeof indexedDB === 'undefined') { reject(new Error('indexedDB 不可用')); return; }
            const req = indexedDB.open(BG_DB, 1);
            req.onupgradeneeded = function () {
              const db = req.result;
              if (!db.objectStoreNames.contains(BG_STORE)) db.createObjectStore(BG_STORE);
            };
            req.onsuccess = function () { resolve(req.result); };
            req.onerror = function () { reject(req.error || new Error('open failed')); };
          } catch (e) { reject(e); }
        });
      }
      return bgDbPromise;
    }





    function idbTx(mode, run) {
      return bgDb().then(function (db) {
        return new Promise(function (resolve, reject) {
          const tx = db.transaction(BG_STORE, mode);
          const collect = run(tx.objectStore(BG_STORE));
          tx.oncomplete = function () { resolve(collect()); };
          tx.onerror = function () { reject(tx.error); };
        });
      });
    }
    function idbPut(key, value) {
      return idbTx('readwrite', function (store) { store.put(value, key); return function () { return true; }; });
    }



    function idbClearAll() {
      return new Promise(function (resolve) {
        try {
          const req = indexedDB.open(BG_DB, 1);
          req.onerror = function () { resolve(false); };
          req.onsuccess = function () {
            try {
              const db = req.result;
              const tx = db.transaction([BG_STORE], 'readwrite');
              tx.objectStore(BG_STORE).clear();
              tx.oncomplete = function () { try { db.close(); } catch (e) {              } resolve(true); };
              tx.onerror = function () { try { db.close(); } catch (e) {              } resolve(false); };
            } catch (e) { resolve(false); }
          };
        } catch (e) { resolve(false); }
      });
    }

    function idbDelete(key) {
      return idbTx('readwrite', function (store) { store.delete(key); return function () { return true; }; });
    }

    function idbAll() {
      return idbTx('readonly', function (store) {
        const keysReq = store.getAllKeys();
        const valsReq = store.getAll();
        return function () { return (keysReq.result || []).map(function (k, i) { return [k, (valsReq.result || [])[i]]; }); };
      });
    }


    function idbKeys() {
      return idbTx('readonly', function (store) {
        const req = store.getAllKeys();
        return function () { return req.result || []; };
      });
    }


    function idbGetMany(keys) {
      if (!keys || !keys.length) return Promise.resolve([]);
      return idbTx('readonly', function (store) {
        const reqs = keys.map(function (k) { return store.get(k); });
        return function () {
          return keys.map(function (k, i) { return [k, reqs[i] ? reqs[i].result : undefined]; })
            .filter(function (p) { return p[1]; });
        };
      });
    }



    function zrReferencedBgKeys() {
      const set = new Set();
      try {
        const list = (readPref() || {}).customThemes || [];
        for (const c of list) {
          const b = c && c.bg;
          if (!b) continue;
          for (const k of [b.key, b.keyLight]) if (k) set.add(k);
        }
      } catch (e) {              }
      return set;
    }




    function zrBgKeysToLoad(pairs, keep) {
      const keys = (pairs || []).filter(function (p) { return p && p[1]; }).map(function (p) { return p[0]; });
      const referenced = function (k) { return keep && keep.has(k); };
      const out = keys.filter(referenced);
      const orphans = keys.filter(function (k) { return !referenced(k); });
      if (orphans.length === 1) out.push(orphans[0]);
      return out;
    }

    function preloadBgImages() {


      return idbKeys().then(function (keys) {
        const keep = zrReferencedBgKeys();


        const want = zrBgKeysToLoad(keys.map(function (k) { return [k, true]; }), keep);
        return idbGetMany(want).then(function (pairs) {





        const byKey = new Map(pairs);
        for (const k of want) {
          const v = byKey.get(k);
          if (v) zrBgCacheSet(k, v, keep);
        }
        bgReady = true;
        emitChange();




        try {
          const missing = [...keep].filter(function (k) { return !byKey.has(k); });
          if (missing.length) {
            zrRestoreUserImages(missing).then(function (restored) {
              if (restored.length) { try { emitChange(); } catch (e) {              } }
            });
          }
        } catch (e) {              }
      });
      }).catch(function (e) {
        bgReady = true;
        try { console.warn('[zhuoer-theme] 底图索引库不可用，按无底图处理', (e && e.message) || e); } catch (e2) {              }
      });
    }




    function imageToImageData(file, maxEdge) {
      return new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onerror = function () { reject(new Error('读取文件失败')); };
        reader.onload = function () {
          const img = new Image();
          img.onerror = function () { reject(new Error('图片解码失败')); };
          img.onload = function () {
            try {
              const scale = Math.min(1, (maxEdge || 960) / Math.max(img.width, img.height));
              const w = Math.max(1, Math.round(img.width * scale));
              const h = Math.max(1, Math.round(img.height * scale));
              const canvas = document.createElement('canvas');
              canvas.width = w; canvas.height = h;
              const ctx = canvas.getContext('2d');
              if (!ctx) { reject(new Error('canvas 2d 不可用')); return; }
              ctx.drawImage(img, 0, 0, w, h);
              resolve(ctx.getImageData(0, 0, w, h));
            } catch (e) { reject(e); }
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      });
    }

    // #region palette  (scripts/test-derive.mjs 会抠出纯函数部分做无头验证)
    function medianCut(pixels, count) {
      let boxes = [pixels];
      while (boxes.length < count) {
        let bestIdx = -1, bestRange = -1, bestCh = 'r';
        boxes.forEach((box, i) => {
          if (box.length < 2) return;
          ['r', 'g', 'b'].forEach((ch) => {
            let mn = 255, mx = 0;
            box.forEach((p) => { if (p[ch] < mn) mn = p[ch]; if (p[ch] > mx) mx = p[ch]; });
            if (mx - mn > bestRange) { bestRange = mx - mn; bestIdx = i; bestCh = ch; }
          });
        });
        if (bestIdx < 0 || bestRange <= 0) break;
        const box = boxes[bestIdx];
        box.sort(function (a, b) { return a[bestCh] - b[bestCh]; });



        const totalN = box.reduce(function (s, p) { return s + p.n; }, 0);
        let gapIdx = -1, gapMax = 0;
        for (let i = 1; i < box.length; i++) {
          const gap = box[i][bestCh] - box[i - 1][bestCh];

          if (gap > gapMax) { gapMax = gap; gapIdx = i; }
        }
        let mid = -1;
        if (gapMax >= 8 && gapIdx > 0 && gapIdx < box.length) {
          mid = gapIdx;
        } else {
          let acc = 0;
          for (let i = 0; i < box.length; i++) {
            acc += box[i].n;
            if (acc * 2 >= totalN) { mid = i + 1; break; }
          }
        }
        if (mid <= 0 || mid >= box.length) break;
        boxes.splice(bestIdx, 1, box.slice(0, mid), box.slice(mid));
      }
      const total = pixels.reduce(function (s, p) { return s + p.n; }, 0) || 1;
      return boxes.filter(function (b) { return b.length; }).map(function (box) {
        const n = paletteMass(box);
        return { hex: zrTexHex(paletteCentroid(box)), share: n / total };
      }).sort(function (a, b) { return b.share - a.share; });
    }










    function zrTexHex(rgb) {
      return '#' + [rgb[0], rgb[1], rgb[2]].map(function (v) {
        return Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
      }).join('');
    }

    const paletteCentroid = function (box) {
      let r = 0, g = 0, b = 0, n = 0;
      box.forEach((p) => { r += p.r * p.n; g += p.g * p.n; b += p.b * p.n; n += p.n; });
      return n ? [r / n, g / n, b / n] : [0, 0, 0];
    };
    const paletteMass = function (box) {
      return box.reduce(function (s, p) { return s + p.n; }, 0);
    };

    const paletteNearest = function (p, centers) {
      let bi = 0, bd = Infinity;
      centers.forEach((c, i) => {
        const dr = p.r - c[0], dg = p.g - c[1], db = p.b - c[2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bd) { bd = d; bi = i; }
      });
      return bi;
    };

    const paletteAccumulate = function (p, centers, acc) {
      const a = acc[paletteNearest(p, centers)];
      a.r += p.r * p.n; a.g += p.g * p.n; a.b += p.b * p.n; a.n += p.n;
    };
    function medianCutWeighted(pixels, count) {
      let boxes = [pixels];
      while (boxes.length < count) {
        let bestIdx = -1, bestScore = 0, bestCh = 'r';
        boxes.forEach((box, i) => {
          if (box.length < 2) return;
          const mass = Math.sqrt(paletteMass(box));
          ['r', 'g', 'b'].forEach((ch) => {
            let mn = 255, mx = 0;
            box.forEach((p) => { if (p[ch] < mn) mn = p[ch]; if (p[ch] > mx) mx = p[ch]; });
            const rng = mx - mn;
            if (rng <= 0) return;
            const score = rng * mass;
            if (score > bestScore) { bestScore = score; bestIdx = i; bestCh = ch; }
          });
        });
        if (bestIdx < 0) break;
        const box = boxes[bestIdx];
        box.sort(function (a, b) { return a[bestCh] - b[bestCh]; });
        const totalN = paletteMass(box);
        let acc = 0, mid = -1;
        for (let i = 0; i < box.length; i++) {
          acc += box[i].n;
          if (acc * 2 >= totalN) { mid = i + 1; break; }
        }
        if (mid <= 0) mid = 1;
        if (mid >= box.length) mid = box.length - 1;
        boxes.splice(bestIdx, 1, box.slice(0, mid), box.slice(mid));
      }
      return boxes.filter(function (b) { return b.length; });
    }



    function paletteLloyd(pixels, centers, rounds) {
      let cs = centers.map(function (c) { return [c[0], c[1], c[2]]; });
      for (let it = 0; it < rounds; it++) {
        const acc = cs.map(function () { return { r: 0, g: 0, b: 0, n: 0 }; });
        pixels.forEach((p) => { paletteAccumulate(p, cs, acc); });
        cs = cs.map(function (c, i) {
          const a = acc[i];
          return a.n ? [a.r / a.n, a.g / a.n, a.b / a.n] : c;
        });
      }
      return cs;
    }



    function paletteBrightFloor(pixels, centers) {
      const total = paletteMass(pixels) || 1;
      let best = null;
      pixels.forEach((p) => {
        if (p.n / total < 0.02) return;
        const l = 0.299 * p.r + 0.587 * p.g + 0.114 * p.b;
        if (!best || l > best.l) best = { l: l, rgb: [p.r, p.g, p.b] };
      });
      if (!best) return centers;
      let near = Infinity;
      centers.forEach((c) => {
        const dr = c[0] - best.rgb[0], dg = c[1] - best.rgb[1], db = c[2] - best.rgb[2];
        const d = Math.sqrt(dr * dr + dg * dg + db * db);
        if (d < near) near = d;
      });
      if (near <= 40) return centers;

      const mass = centers.map(function (c, ci) {
        let s = 0;
        pixels.forEach((p) => { if (paletteNearest(p, centers) === ci) s += p.n; });
        return s;
      });
      let minI = 0;
      for (let i = 1; i < mass.length; i++) if (mass[i] < mass[minI]) minI = i;
      const out = centers.slice();
      out[minI] = best.rgb;
      return out;
    }


    function paletteShares(pixels, centers) {
      const total = paletteMass(pixels) || 1;
      const acc = centers.map(function () { return { r: 0, g: 0, b: 0, n: 0 }; });
      pixels.forEach((p) => { paletteAccumulate(p, centers, acc); });
      const merged = new Map();
      acc.forEach((a) => {
        if (!a.n) return;
        const hex = zrTexHex([a.r / a.n, a.g / a.n, a.b / a.n]);
        const cur = merged.get(hex);
        if (cur) cur.share += a.n / total;
        else merged.set(hex, { hex: hex, share: a.n / total });
      });
      return Array.from(merged.values()).sort(function (a, b) { return b.share - a.share; });
    }

    function faithfulPalette(pixels, count) {
      const n = Math.max(1, count || 6);
      if (pixels.length <= n) return paletteShares(pixels, pixels.map(function (p) { return [p.r, p.g, p.b]; }));
      const boxes = medianCutWeighted(pixels, n);
      let centers = boxes.map(paletteCentroid);
      centers = paletteLloyd(pixels, centers, 2);
      centers = paletteBrightFloor(pixels, centers);
      return paletteShares(pixels, centers);
    }


    function extractPalette(imageData, count, opts) {
      const tier = (opts && opts.tier === 'faithful') ? 'faithful' : 'fast';
      const data = imageData.data;
      const px = imageData.width * imageData.height;

      const step = Math.max(1, Math.floor(Math.sqrt(px / 12000)));


      const mask = tier === 'faithful' ? 0xfc : 0xf8;
      const buckets = new Map();
      for (let y = 0; y < imageData.height; y += step) {
        for (let x = 0; x < imageData.width; x += step) {
          const i = (y * imageData.width + x) * 4;
          if (data[i + 3] < 128) continue;

          const r = data[i] & mask, g = data[i + 1] & mask, b = data[i + 2] & mask;
          const key = r + ',' + g + ',' + b;
          const cur = buckets.get(key);
          if (cur) cur.n++;
          else buckets.set(key, { r: r, g: g, b: b, n: 1 });
        }
      }
      const pixels = Array.from(buckets.values());
      if (!pixels.length) return [];
      if (tier === 'faithful') return faithfulPalette(pixels, count || 6);
      return medianCut(pixels, count || 6);
    }



    function shadeColor(hex, deltaL) {
      const hsl = hexHsl(hex);
      if (!hsl) return hex;
      const l = Math.max(0.02, Math.min(0.98, hsl[2] + deltaL));
      return hslHex(hsl[0], hsl[1], l);
    }

    function paletteToAnchors(palette, forceScheme) {
      if (!palette || !palette.length) return null;

      const lum01 = function (hex) {
        const c = parseHexColor(hex) || [0, 0, 0];
        return (c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114) / 255;
      };

      const relLum = function (hex) {
        const c = parseHexColor(hex) || [0, 0, 0];
        const f = function (v) {
          const n = v / 255;
          return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
      };
      const ratio = function (a, b) {
        const la = relLum(a), lb = relLum(b);
        const hi = Math.max(la, lb), lo = Math.min(la, lb);
        return (hi + 0.05) / (lo + 0.05);
      };
      const sat = function (hex) {
        const hsl = hexHsl(hex);
        return hsl ? hsl[1] : 0;
      };




      const mainLum = lum01(palette[0].hex);


      const lightPhoto = forceScheme ? forceScheme === 'light' : mainLum >= 0.5;

      const byLum = palette.slice().sort(function (a, b) { return lum01(a.hex) - lum01(b.hex); });
      const darkest = byLum[0].hex;
      const lightest = byLum[byLum.length - 1].hex;


      let bg = lightPhoto ? lightest : darkest;
      if (forceScheme === 'dark') {

        const mh = hexHsl(palette[0].hex);
        bg = mh ? hslHex(mh[0], Math.min(0.45, Math.max(0.10, mh[1])), 0.12) : '#141414';
      } else if (lightPhoto) {





        const mainHsl = hexHsl(palette[0].hex);
        if (mainHsl) {
          const h = mainHsl[0];
          const s = Math.min(0.55, Math.max(0.18, mainHsl[1]));
          bg = hslHex(h, s, 0.92);
        } else {
          let guard = 0;
          while (lum01(bg) < 0.93 && guard < 10) { bg = shadeColor(bg, 0.05); guard++; }
        }
      }
      let text = lightPhoto ? darkest : lightest;



      if (lightPhoto) {

        if (lum01(text) > 0.22 || text === '#000000') text = '#14161a';
      } else {
        if (lum01(text) < 0.72) text = '#f2f2f2';
      }

      if (ratio(text, bg) < 4.5) text = lum01(bg) > 0.5 ? '#14161a' : '#f2f2f2';




      const ensureVisible = function (hex, minRatio) {
        let out = hex;
        let guard = 0;
        const dir = lum01(bg) > 0.5 ? -1 : 1;
        while (ratio(out, bg) < minRatio && guard < 6) {
          out = shadeColor(out, dir * 0.10);
          guard++;
        }
        return out;
      };




      const ensureOnWhite = function (hex, minRatio) {
        let out = hex;
        let guard = 0;
        while (ratio(out, '#ffffff') < minRatio && guard < 6) {
          out = shadeColor(out, -0.08);
          guard++;
        }
        return out;
      };
      const bySat = palette.slice().sort(function (a, b) { return sat(b.hex) - sat(a.hex); });

      let brand = bySat.length ? ensureOnWhite(bySat[0].hex, 2.5) : text;

      const brand2 = bySat.length > 1 ? ensureVisible(bySat[1].hex, 2.2) : brand;






      if (!lightPhoto) brand = ensureVisible(brand, 3.0);

      const foreground = !lightPhoto && lum01(brand) > 0.45 ? shadeColor(bg, -0.04) : '';



      const border = shadeColor(bg, lum01(bg) > 0.5 ? -0.16 : 0.16);



      const danger = ensureVisible('#d92b2b', 3.0);
      const warn = ensureVisible('#b45309', 3.0);



      const greenish = palette.filter(function (p) {
        const c = parseHexColor(p.hex) || [0, 0, 0];
        return c[1] - Math.max(c[0], c[2]) > 12;
      }).sort(function (a, b) { return b.share - a.share; });
      const success = greenish.length ? ensureVisible(greenish[0].hex, 3.0) : ensureVisible('#2e7d32', 3.0);
      const out = {
        '--dsw-alias-bg-base': bg,
        '--dsw-alias-label-primary': text,
        '--dsw-alias-border-l1': border,
        '--dsw-alias-brand-primary': brand,
        '--dsw-alias-trajectory-accent': brand2,
        '--dsw-alias-state-error-primary': danger,
        '--dsw-alias-state-warn-primary': warn,
        '--dsw-alias-state-success-primary': success,
      };


      if (foreground) out['--dsw-alias-label-primary-foreground'] = foreground;
      return out;
    }

    // #endregion palette
    // #region texture-normalize












    function zrTexBaseRgb(data, w, h) {
      if (!data || !w || !h || data.length < w * h * 4) return null;
      const band = Math.max(1, Math.min(6, Math.round(Math.min(w, h) * 0.03)));
      const buckets = new Map();
      const add = function (x, y) {
        const i = (y * w + x) * 4;
        if (data[i + 3] < 16) return;
        const key = (data[i] >> 4) + ',' + (data[i + 1] >> 4) + ',' + (data[i + 2] >> 4);
        const cur = buckets.get(key);
        if (cur) { cur.n++; cur.r += data[i]; cur.g += data[i + 1]; cur.b += data[i + 2]; }
        else buckets.set(key, { n: 1, r: data[i], g: data[i + 1], b: data[i + 2] });
      };
      for (let y = 0; y < h; y++) {
        const edgeY = y < band || y >= h - band;
        for (let x = 0; x < w; x++) {
          if (edgeY || x < band || x >= w - band) add(x, y);
        }
      }
      let best = null;
      buckets.forEach((b) => { if (!best || b.n > best.n) best = b; });
      if (!best) return null;
      return [Math.round(best.r / best.n), Math.round(best.g / best.n), Math.round(best.b / best.n)];
    }




    function zrTexNormalizePixels(data, w, h, targetHex, wantDark) {
      const dark = wantDark === true;
      const tgt = parseHexColor(targetHex);
      if (!tgt || !data || !w || !h || data.length < w * h * 4) return { ok: false, reason: 'bad-input' };
      const base = zrTexBaseRgb(data, w, h);
      if (!base) return { ok: false, reason: 'no-base' };
      const delta = [tgt[0] - base[0], tgt[1] - base[1], tgt[2] - base[2]];
      const lum = function (r, g, b) { return 0.299 * r + 0.587 * g + 0.114 * b; };
      const clamp = function (v) { return v < 0 ? 0 : (v > 255 ? 255 : v); };
      const tgtLum = lum(tgt[0], tgt[1], tgt[2]);
      const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 12000)));



      const offs = [];
      let inkN = 0, inkSum = 0;
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const i = (y * w + x) * 4;
          if (data[i + 3] < 16) continue;
          const off = lum(clamp(data[i] + delta[0]), clamp(data[i + 1] + delta[1]), clamp(data[i + 2] + delta[2])) - tgtLum;
          if (off > 6 || off < -6) { inkN++; inkSum += off; offs.push(Math.abs(off)); }
        }
      }




      const inkMean = inkN > 0 ? inkSum / inkN : 0;
      const flipped = inkN > 0 && (dark ? inkMean > 0 : inkMean < 0);




      let p98 = 0;
      if (offs.length) {
        offs.sort(function (a, b) { return a - b; });
        p98 = offs[Math.floor(0.98 * (offs.length - 1))] || 0;
      }
      const lumMargin = Math.max(4, dark ? tgtLum : 255 - tgtLum);
      let k = p98 > 0 ? Math.min(1, (lumMargin * 0.92) / p98) : 1;


      if (!(k > 0.02)) k = 0.02;
      const sign = flipped ? -1 : 1;
      let changed = false, inkMax = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = Math.round(clamp(tgt[0] + sign * k * (clamp(data[i] + delta[0]) - tgt[0])));
        const g = Math.round(clamp(tgt[1] + sign * k * (clamp(data[i + 1] + delta[1]) - tgt[1])));
        const b = Math.round(clamp(tgt[2] + sign * k * (clamp(data[i + 2] + delta[2]) - tgt[2])));
        if (r !== data[i] || g !== data[i + 1] || b !== data[i + 2]) changed = true;
        if (data[i + 3] >= 16) {
          const d = Math.abs(lum(r, g, b) - tgtLum);
          if (d > inkMax) inkMax = d;
        }
        data[i] = r; data[i + 1] = g; data[i + 2] = b;
      }
      return {
        ok: true,
        base: zrTexHex(base),
        target: String(targetHex).toLowerCase(),

        blend: dark ? 'multiply' : 'lighten',
        delta: delta,
        flipped: flipped,
        k: Math.round(k * 1000) / 1000,
        inkDelta: Math.round(inkMax * 10) / 10,
        changed: changed,
      };
    }



    function zrTexNormalizeUrl(url, targetHex, wantDark) {
      const dark = wantDark === true;
      return new Promise(function (resolve) {
        if (!url || typeof url !== 'string') { resolve(''); return; }
        if (!targetHex) { resolve(url); return; }
        try {
          if (typeof document === 'undefined' || typeof Image === 'undefined') { resolve(url); return; }
          const img = new Image();
          img.onerror = function () { resolve(url); };
          img.onload = function () {
            try {
              const scale = Math.min(1, zrTexNormEdge() / Math.max(img.width, img.height));
              const w = Math.max(1, Math.round(img.width * scale));
              const h = Math.max(1, Math.round(img.height * scale));
              const cv = document.createElement('canvas');
              cv.width = w; cv.height = h;
              const ctx = cv.getContext('2d');
              if (!ctx) { resolve(url); return; }
              ctx.drawImage(img, 0, 0, w, h);
              const id = ctx.getImageData(0, 0, w, h);
              const rep = zrTexNormalizePixels(id.data, w, h, targetHex, dark);
              if (!rep.ok || !rep.changed) { resolve(url); return; }
              ctx.putImageData(id, 0, 0);

              resolve(cv.toDataURL('image/png') || url);
            } catch (e) { resolve(url); }
          };
          img.src = url;
        } catch (e) { resolve(url); }
      });
    }


    function zrTexTargetBg(spec, scheme, baseId) {
      const a = (spec && spec[scheme]) || {};
      const v = a['--dsw-alias-bg-base'];
      if (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)) return v.toLowerCase();
      try {
        const toks = tokensFor(baseId, scheme);
        const b = toks && toks['--dsw-alias-bg-base'];
        if (typeof b === 'string' && /^#[0-9a-fA-F]{6}$/.test(b)) return b.toLowerCase();
      } catch (e) {              }
      return '';
    }
    // #endregion texture-normalize







    // #region presets
    const STYLE_PRESETS = [
      { id: 'glass', label: '玻璃拟态', radius: 2, body: 'DM Sans', chat: '', autoDark: true,
        light: { '--dsw-alias-bg-base': '#eef4fa', '--dsw-alias-label-primary': '#1a2b3c',
          '--dsw-alias-border-l1': '#cfdded', '--dsw-alias-brand-primary': '#4a7fd4',
          '--dsw-alias-trajectory-accent': '#8b6cd9', '--dsw-alias-state-error-primary': '#d93a45',
          '--dsw-alias-state-warn-primary': '#c47d16' } },
      { id: 'brutal', label: '新粗野主义', radius: 0, body: 'Space Grotesk', chat: '', autoDark: true,
        light: { '--dsw-alias-bg-base': '#fff8e7', '--dsw-alias-label-primary': '#0a0a0a',
          '--dsw-alias-border-l1': '#0a0a0a', '--dsw-alias-brand-primary': '#ff3d00',
          '--dsw-alias-trajectory-accent': '#0055ff', '--dsw-alias-state-error-primary': '#c00000',
          '--dsw-alias-state-warn-primary': '#8a4b00' } },
      { id: 'swiss', label: '瑞士国际', radius: 0, body: 'IBM Plex Sans', chat: '', autoDark: true,
        light: { '--dsw-alias-bg-base': '#f5f5f5', '--dsw-alias-label-primary': '#1a1a1a',
          '--dsw-alias-border-l1': '#d0d0d0', '--dsw-alias-brand-primary': '#e30613',
          '--dsw-alias-trajectory-accent': '#1a1a1a', '--dsw-alias-state-error-primary': '#e30613',
          '--dsw-alias-state-warn-primary': '#a36a00' } },
      { id: 'editorial', label: '编辑排版', radius: 1, body: 'Lora', chat: '', autoDark: true,
        light: { '--dsw-alias-bg-base': '#faf7f0', '--dsw-alias-label-primary': '#1a1614',
          '--dsw-alias-border-l1': '#e0d8c8', '--dsw-alias-brand-primary': '#8b1a1a',
          '--dsw-alias-trajectory-accent': '#2a2a2a', '--dsw-alias-state-error-primary': '#a52a2a',
          '--dsw-alias-state-warn-primary': '#8a5a00' } },
      { id: 'luxe', label: '奢华极简', radius: 1, body: 'Fraunces', chat: '', autoDark: true,
        light: { '--dsw-alias-bg-base': '#f7f4ef', '--dsw-alias-label-primary': '#1c1a17',
          '--dsw-alias-border-l1': '#ddd6c8', '--dsw-alias-brand-primary': '#a8894a',
          '--dsw-alias-trajectory-accent': '#2a2620', '--dsw-alias-state-error-primary': '#9e2b25',
          '--dsw-alias-state-warn-primary': '#8a6510' } },
      { id: 'organic', label: '有机自然', radius: 2, body: 'Atkinson Hyperlegible Next', chat: '', autoDark: true,
        light: { '--dsw-alias-bg-base': '#f2efe6', '--dsw-alias-label-primary': '#2a2f24',
          '--dsw-alias-border-l1': '#d5d0be', '--dsw-alias-brand-primary': '#5a7247',
          '--dsw-alias-trajectory-accent': '#b8956a', '--dsw-alias-state-error-primary': '#a83a2a',
          '--dsw-alias-state-warn-primary': '#9a6a10' } },
      { id: 'morandi', label: '莫兰迪柔和', radius: 2, body: 'DM Sans', chat: '', autoDark: true,
        light: { '--dsw-alias-bg-base': '#eeeae8', '--dsw-alias-label-primary': '#3a3532',
          '--dsw-alias-border-l1': '#d6cfc9', '--dsw-alias-brand-primary': '#a67c7c',
          '--dsw-alias-trajectory-accent': '#7d8a7a', '--dsw-alias-state-error-primary': '#a5564f',
          '--dsw-alias-state-warn-primary': '#9c7a3a' } },
      { id: 'paper', label: '纸张灰白', radius: 1, body: 'Geist', chat: '', autoDark: true,
        light: { '--dsw-alias-bg-base': '#f4f3f0', '--dsw-alias-label-primary': '#22211f',
          '--dsw-alias-border-l1': '#dcdad4', '--dsw-alias-brand-primary': '#4a5568',
          '--dsw-alias-trajectory-accent': '#718096', '--dsw-alias-state-error-primary': '#b03a2e',
          '--dsw-alias-state-warn-primary': '#946a1a' } },

      { id: 'cyber', label: '赛博终端', radius: 0, body: '__mono__', chat: '__mono__', autoDark: false,
        light: { '--dsw-alias-bg-base': '#f0fff4', '--dsw-alias-label-primary': '#0a1a0e',
          '--dsw-alias-border-l1': '#b8ddc0', '--dsw-alias-brand-primary': '#00853a',
          '--dsw-alias-trajectory-accent': '#0066b8', '--dsw-alias-state-error-primary': '#c02626',
          '--dsw-alias-state-warn-primary': '#8a6a00' },
        dark: { '--dsw-alias-bg-base': '#070b08', '--dsw-alias-label-primary': '#7dff9b',
          '--dsw-alias-border-l1': '#1d3a24', '--dsw-alias-brand-primary': '#00ff41',
          '--dsw-alias-trajectory-accent': '#00c8ff', '--dsw-alias-state-error-primary': '#ff4d4d',
          '--dsw-alias-state-warn-primary': '#ffcc00' } },
      { id: 'aurora', label: '极光界面', radius: 2, body: 'Geist', chat: '', autoDark: false,
        light: { '--dsw-alias-bg-base': '#f0f2fb', '--dsw-alias-label-primary': '#1b2140',
          '--dsw-alias-border-l1': '#ccd3ee', '--dsw-alias-brand-primary': '#6a4ce0',
          '--dsw-alias-trajectory-accent': '#0e9aa8', '--dsw-alias-state-error-primary': '#c0392b',
          '--dsw-alias-state-warn-primary': '#a07000' },
        dark: { '--dsw-alias-bg-base': '#0b1020', '--dsw-alias-label-primary': '#e8eaf6',
          '--dsw-alias-border-l1': '#2a3350', '--dsw-alias-brand-primary': '#7c5cff',
          '--dsw-alias-trajectory-accent': '#22d3ee', '--dsw-alias-state-error-primary': '#ff6b6b',
          '--dsw-alias-state-warn-primary': '#f0b429' } },
      { id: 'devterm', label: '开发者终端', radius: 0, body: '__mono__', chat: '__mono__', autoDark: false,
        light: { '--dsw-alias-bg-base': '#f6f6f6', '--dsw-alias-label-primary': '#252526',
          '--dsw-alias-border-l1': '#d4d4d4', '--dsw-alias-brand-primary': '#8a5a00',
          '--dsw-alias-trajectory-accent': '#00727a', '--dsw-alias-state-error-primary': '#a12a2a',
          '--dsw-alias-state-warn-primary': '#8a6a00' },
        dark: { '--dsw-alias-bg-base': '#1e1e1e', '--dsw-alias-label-primary': '#d4d4d4',
          '--dsw-alias-border-l1': '#3a3a3a', '--dsw-alias-brand-primary': '#e6a432',
          '--dsw-alias-trajectory-accent': '#4ec9b0', '--dsw-alias-state-error-primary': '#f48771',
          '--dsw-alias-state-warn-primary': '#dcdcaa' } },
      { id: 'deepspace', label: '深空黑', radius: 1, body: 'Geist', chat: '', autoDark: false,
        light: { '--dsw-alias-bg-base': '#f4f4f6', '--dsw-alias-label-primary': '#1a1a1e',
          '--dsw-alias-border-l1': '#d8d8de', '--dsw-alias-brand-primary': '#2f6ad9',
          '--dsw-alias-trajectory-accent': '#8040c0', '--dsw-alias-state-error-primary': '#c02b2b',
          '--dsw-alias-state-warn-primary': '#96700a' },
        dark: { '--dsw-alias-bg-base': '#0a0a0c', '--dsw-alias-label-primary': '#e6e6e8',
          '--dsw-alias-border-l1': '#242428', '--dsw-alias-brand-primary': '#5b8def',
          '--dsw-alias-trajectory-accent': '#a855f7', '--dsw-alias-state-error-primary': '#f0616d',
          '--dsw-alias-state-warn-primary': '#e0a030' } },
    ];
    // #endregion presets







    function cleanAiLabel(label, prompt) {
      const strip = function (s) {
        return String(s == null ? '' : s)
          .replace(/[\r\n\t]+/g, ' ')
          .trim()
          .replace(/^[「『“‘"'（(\[]+/, '')
          .replace(/[」』”’"'）)\]]+$/, '')
          .replace(/^\d+[.、)．]\s*/, '')
          .replace(/[，。；;,.!！?？:：]+$/, '')
          .trim();
      };
      const given = strip(label);
      const from = given || strip(prompt);
      return from ? Array.from(from).slice(0, 12).join('') : '';
    }

    function extractAiTheme(raw) {
      if (!raw || typeof raw !== 'string') return null;
      const s = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
      const start = s.indexOf('{');
      const end = s.lastIndexOf('}');
      if (start < 0 || end <= start) return null;
      let obj = null;
      try { obj = JSON.parse(s.slice(start, end + 1)); } catch (e) { return null; }
      if (!obj || typeof obj !== 'object') return null;
      const allowed = new Set(ANCHOR_GROUPS.map(function (g) { return g.anchor; }));

      const EXTRA_RE = /^--dsw-(alias|specific)-[a-z0-9-]+$/;
      const MAX_EXTRA = 4;

      const hex6 = function (v) {
        return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim().toLowerCase() : '';
      };
      const pick = function (srcLike) {
        const out = {};
        const src = srcLike && typeof srcLike === 'object' ? srcLike : {};
        for (const k of Object.keys(src)) {
          if (!allowed.has(k)) continue;
          const v = hex6(src[k]);
          if (v) out[k] = v;
        }
        return out;
      };
      const pickExtras = function (srcLike, anchors) {
        const out = {};
        const src = srcLike && typeof srcLike === 'object' ? srcLike : {};
        for (const k of Object.keys(src)) {
          if (Object.keys(out).length >= MAX_EXTRA) break;
          if (allowed.has(k) || anchors[k]) continue;
          if (!EXTRA_RE.test(k)) continue;
          const v = hex6(src[k]);
          if (v) out[k] = v;
        }
        return out;
      };
      const light = pick(obj.light);
      if (Object.keys(light).length < 4) return null;
      Object.assign(light, pickExtras(obj.light, light));



      const dark = pick(obj.dark);
      const darkOk = Object.keys(dark).length >= 4;
      if (darkOk) Object.assign(dark, pickExtras(obj.dark, dark));
      const font = obj.font && typeof obj.font === 'object' ? obj.font : {};
      return {
        label: typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim().slice(0, 24) : 'AI 主题',
        light: light,
        dark: darkOk ? dark : {},
        font: { body: typeof font.body === 'string' ? font.body : '', chat: typeof font.chat === 'string' ? font.chat : '' },
        radiusScale: typeof obj.radiusScale === 'number' ? Math.max(0, Math.min(3, obj.radiusScale)) : 1,
        dropped: Object.keys(obj.light || {}).filter(function (k) { return !light[k]; }),
      };
    }

    function tokensFor(themeId, scheme) {
      const t = THEMES[themeId] || THEMES[THEME_IDS[0]] || {};
      return (t && (t[scheme] || t.dark)) || {};
    }






    const ANCHOR_GROUPS = [
      {
        key: 'bg', label: '底色', anchor: '--dsw-alias-bg-base',


        members: [
          ['--dsw-alias-bg-layer-1', 'shift'], ['--dsw-alias-bg-layer-2', 'shift'],
          ['--dsw-alias-bg-layer-3', 'shift'], ['--dsw-alias-bg-layer-4', 'shift'],
          ['--dsw-alias-bg-overlay', 'shift'], ['--dsw-alias-bg-skeleton', 'shift'],
          ['--dsw-alias-bg-module-platform', 'shift'],
          ['--dsw-alias-card-fill', 'shift'], ['--dsw-alias-card-tile-fill', 'shift'],
          ['--dsw-alias-settings-card-fill', 'shift'], ['--dsw-alias-onboarding-card-fill', 'shift'],
          ['--dsw-alias-markdown-code-block', 'shift'], ['--dsw-alias-markdown-code-block-banner', 'shift'],
          ['--dsw-alias-markdown-inline-code', 'shift'], ['--dsw-alias-menu-group-header-fill', 'shift'],
          ['--dsw-alias-interactive-bg-hover', 'shift'], ['--dsw-alias-interactive-bg-active', 'shift'],
          ['--dsw-alias-turn-trigger-bg', 'shift'], ['--dsw-alias-turn-trigger-bg-hover', 'shift'],
          ['--dsw-alias-scrollbar-bg-l1', 'shift'], ['--dsw-alias-scrollbar-bg-l2', 'shift'],



          ['--dsw-specific-bubble', 'shift'], ['--dsw-specific-input-major', 'shift'],
          ['--dsw-specific-selector', 'shift'], ['--dsw-specific-tip', 'shift'],
          ['--dsw-specific-menu', 'shift'], ['--dsw-specific-sidebar-nav-item-active', 'shift'],
          ['--dsw-menu-surface-fill', 'shift'],


          ['--dsw-alias-button-elevated-fill', 'shift'],
          ['--dsw-alias-button-floating-fill', 'shift'], ['--dsw-alias-button-floating-hover', 'shift'],
          ['--dsw-alias-button-ghost-active-fill', 'shift'], ['--dsw-alias-button-ghost-active-hover', 'shift'],
          ['--dsw-alias-button-ghost-active-border', 'shift'],
          ['--dsw-alias-button-tool-bar-fill', 'shift'], ['--dsw-alias-button-tool-bar-hover', 'shift'],

          ['--dsw-alias-markdown-placeholder', 'shift'], ['--dsw-alias-markdown-citation', 'shift'],
          ['--dsw-alias-markdown-tag', 'shift'], ['--dsw-alias-tooltip-bg', 'shift'],




          ['--dsw-alias-hovercard-bg', 'shift'],
          ['--dsw-alias-card-fill-hover', 'shift'],
          ['--dsw-alias-bg-document-preview', 'shift'], ['--dsw-alias-bg-multi-select', 'shift'],
          ['--dsw-alias-bg-document-selection', 'shift'],
          ['--dsw-alias-illustration-surface', 'shift'], ['--dsw-alias-illustration-backing', 'shift'],
          ['--dsw-alias-illustration-background', 'shift'], ['--dsw-alias-illustration-inset', 'shift'],
          ['--dsw-alias-onboarding-secondary-fill', 'shift'],
          ['--dsw-alias-tooltip-key-bg', 'shift'], ['--dsw-alias-json-tree-hover', 'shift'],
          ['--dsw-alias-interactive-bg-hover-solid', 'shift'],
          ['--dsw-alias-markdown-code-segment-selected', 'shift'],
          ['--dsw-alias-markdown-code-segment-unselected', 'shift'],
          ['--dsw-alias-scrollbar-hover-l1', 'shift'], ['--dsw-alias-scrollbar-hover-l2', 'shift'],
          ['--dsw-alias-switch-thumb', 'shift'],
          ['--dsw-specific-bubble-highlight', 'shift'],
          ['--dsw-specific-file-upload-track', 'shift'], ['--dsw-specific-guide-hero', 'shift'],
          ['--dsw-specific-login-input', 'shift'],
          ['--dsw-specific-sidebar-glass-fill', 'shift'], ['--dsw-specific-sidebar-glass-hover', 'shift'],
          ['--dsw-specific-sidebar-glass-collapsed-fill', 'shift'],
          ['--dsw-specific-sidebar-glass-collapsed-hover', 'shift'],
          ['--dsw-specific-sidebar-tint', 'shift'],
          ['--dsw-specific-sidebar-wash-top', 'shift'], ['--dsw-specific-sidebar-wash-top-clear', 'shift'],
          ['--dsw-specific-sidebar-wash-bottom', 'shift'], ['--dsw-specific-sidebar-wash-bottom-clear', 'shift'],


          ['--dsw-alias-bg-mask-1', 'veil'], ['--dsw-alias-bg-mask-2', 'veil'],
          ['--dsw-alias-bg-mask-3', 'veil'], ['--dsw-alias-bg-mask-photo', 'veil'],
          ['--dsw-alias-bg-mask-drop', 'veil'],


          ['--dsw-alias-interactive-bg-hover-accent', 'tint'],
          ['--dsw-alias-interactive-bg-hover-danger', 'tint'],
          ['--dsw-alias-file-diff-added-bg', 'tint'], ['--dsw-alias-file-diff-deleted-bg', 'tint'],
          ['--dsw-alias-code-diff-added', 'tint'], ['--dsw-alias-code-diff-deleted', 'tint'],
          ['--dsw-alias-file-diff-added-gutter', 'tint'], ['--dsw-alias-file-diff-deleted-gutter', 'tint'],
          ['--dsw-alias-file-diff-added-marker', 'tint'], ['--dsw-alias-file-diff-deleted-marker', 'tint'],
        ],
      },
      {
        key: 'text', label: '文字', anchor: '--dsw-alias-label-primary',
        members: [
          ['--dsw-alias-label-secondary', 'shift'], ['--dsw-alias-label-tertiary', 'shift'],

          ['--dsw-alias-label-caption', 'shift'], ['--dsw-alias-label-dimmed', 'shift'],
          ['--dsw-alias-label-primary-dimmed', 'shift'],

          ['--dsw-alias-button-contrast-fill', 'shift'],






          ['--dsw-alias-hovercard-label-primary', 'shift'], ['--dsw-alias-hovercard-label-secondary', 'shift'],
          ['--dsw-alias-hovercard-label-tertiary', 'shift'],
          ['--dsw-alias-toast-label', 'shift'], ['--dsw-alias-menu-icon', 'shift'],



          ['--dsw-alias-label-shimmer', 'shift'], ['--dsw-alias-label-deep-diving-shimmer', 'shift'],

          ['--dsw-alias-label-document-preview', 'shift'], ['--dsw-alias-label-deep-diving', 'shift'],
          ['--dsw-alias-label-primary-bluish', 'shift'],
          ['--dsw-alias-chart-tools', 'shift'], ['--dsw-alias-chart-messages', 'shift'],
          ['--dsw-alias-state-idle-primary', 'shift'],
          ['--dsw-alias-illustration-detail', 'shift'],
          ['--dsw-alias-json-tree-property', 'shift'], ['--dsw-alias-json-tree-punctuation', 'shift'],
          ['--dsw-alias-json-tree-icon', 'shift'],
        ],
      },
      {
        key: 'border', label: '边框', anchor: '--dsw-alias-border-l1',
        members: [
          ['--dsw-alias-border-l2', 'shift'], ['--dsw-alias-border-l3', 'shift'],
          ['--dsw-alias-border-l4', 'shift'], ['--dsw-alias-border-selected', 'shift'],

          ['--dsw-alias-border-inverted', 'shift'], ['--dsw-alias-border-inverted2', 'shift'],
          ['--dsw-alias-settings-card-stroke', 'shift'],
          ['--dsw-alias-onboarding-checkbox-border', 'shift'],
          ['--dsw-alias-border-l2-darkmode-thin', 'shift'],
          ['--dsw-alias-illustration-shadow', 'shift'],
        ],
      },
      {
        key: 'brand', label: '品牌主色', anchor: '--dsw-alias-brand-primary',
        members: [
          ['--dsw-alias-button-primary-fill', 'same'], ['--dsw-alias-button-primary-hover', 'same'],
          ['--dsw-alias-button-info-fill', 'same'], ['--dsw-alias-button-info-hover', 'same'],
          ['--dsw-alias-brand-text', 'same'], ['--dsw-alias-brand-primary-invert', 'same'],

          ['--dsw-alias-button-primary-dimmed', 'shift'],

          ['--dsw-alias-link', 'same'], ['--dsw-alias-toast-action', 'same'],
          ['--dsw-alias-chart-system', 'same'],
          ['--dsw-alias-json-tree-number', 'same'], ['--dsw-alias-json-tree-keyword', 'same'],
          ['--dsw-specific-sidebar-nav-item-active-accent', 'same'],



          ['--dsw-alias-brand-primary-new-colorprimary-new-color', 'same'],
          ['--dsw-specific-sidebar-right-flash', 'shift'],
        ],
      },
      {

        key: 'brand2', label: '品牌次色', anchor: '--dsw-alias-trajectory-accent',
        members: [
          ['--dsw-alias-onboarding-accent', 'same'],
          ['--dsw-alias-state-business-primary', 'same'],
          ['--dsw-alias-state-business-tertiary', 'shift'],
        ],
      },
      {
        key: 'danger', label: '危险', anchor: '--dsw-alias-state-error-primary',
        members: [
          ['--dsw-alias-label-error', 'same'],

          ['--dsw-alias-state-error-secondary', 'tint'],
          ['--dsw-alias-hovercard-state-error', 'tint'],
        ],
      },
      {
        key: 'warn', label: '警告', anchor: '--dsw-alias-state-warn-primary',
        members: [['--dsw-alias-state-warn-label', 'same'], ['--dsw-alias-state-warn-secondary', 'same'],
                  ['--dsw-alias-state-warn-tertiary', 'shift']],
      },
      {


        key: 'success', label: '成功', anchor: '--dsw-alias-state-success-primary',
        members: [
          ['--dsw-alias-state-success-secondary', 'same'],
          ['--dsw-alias-state-success-tertiary', 'same'],
          ['--dsw-alias-state-done-primary', 'same'],
          ['--dsw-alias-hovercard-state-done', 'same'],
          ['--dsw-alias-json-tree-string', 'same'],
        ],
      },
    ];



















    function zrDarkSatCap(l) {
      if (!(l > 0)) return 0.06;
      if (l <= 0.15) return 0.06;
      if (l >= 0.22) return 1;
      return 0.06 + ((l - 0.15) / 0.07) * 0.94;
    }




    function shiftMember(memberHex, baseAnchorHex, newAnchorHex, spread) {
      const m = hexHsl(memberHex);
      const ba = hexHsl(baseAnchorHex);
      const na = hexHsl(newAnchorHex);
      if (!m || !ba || !na) return memberHex;
      const k = (typeof spread === 'number' && spread > 0) ? spread : 1;
      const dL = (m[2] - ba[2]) * k;
      const l = Math.max(0.02, Math.min(0.98, na[2] + dL));

      const s = Math.min(1, Math.max(na[1] * 0.9, m[1]), zrDarkSatCap(l));
      return hslHex(na[0], s, l);
    }




    function tintMember(memberHex, baseAnchorHex, newAnchorHex) {
      const m = hexHsl(memberHex);
      const ba = hexHsl(baseAnchorHex);
      const na = hexHsl(newAnchorHex);
      if (!m || !ba || !na) return memberHex;
      const l = Math.max(0.02, Math.min(0.98, m[2] + (na[2] - ba[2])));
      return hslHex(m[0], m[1], l);
    }













    function parseRgbaColor(v) {
      const m = String(v || '').match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([0-9.]+)\s*)?\)$/i);
      if (!m) return null;
      const ch = [m[1], m[2], m[3]].map(function (x) { return parseInt(x, 10); });
      if (ch.some(function (x) { return isNaN(x) || x < 0 || x > 255; })) return null;
      const a = m[4] === undefined ? 1 : parseFloat(m[4]);
      if (isNaN(a) || a < 0 || a > 1) return null;
      return [ch[0], ch[1], ch[2], a];
    }
    function veilMember(memberValue, baseAnchorHex, newAnchorHex, strength) {
      const k = (typeof strength === 'number' && strength > 0) ? strength : 1;
      const rgba = parseRgbaColor(memberValue);
      if (rgba) {
        const nw = parseHexColor(newAnchorHex);
        if (!nw) return memberValue;
        const a = Math.max(0.02, Math.min(1, rgba[3] * k));
        return 'rgba(' + nw[0] + ',' + nw[1] + ',' + nw[2] + ',' + (Math.round(a * 1000) / 1000) + ')';
      }
      const m = hexHsl(memberValue);
      const ba = hexHsl(baseAnchorHex);
      const na = hexHsl(newAnchorHex);
      if (!m || !ba || !na) return memberValue;

      let dir = (m[2] - ba[2]) < 0 ? -1 : 1;
      if (dir > 0 && na[2] > 0.93) dir = -1;


      const baseGap = Math.max(Math.abs(m[2] - ba[2]), 0.04);
      const gap = baseGap * k;
      const l = Math.max(0.02, Math.min(0.97, na[2] + dir * gap));


      const s = l < 0.5
        ? Math.min(0.5, Math.max(na[1] * 3, na[1] + 0.15))
        : Math.max(0, Math.min(0.45, m[1] + (na[1] - ba[1]) * k));
      return hslHex(na[0], s, l);
    }



    function sepMember(memberHex, anchorHex, k) {
      const m = hexHsl(memberHex);
      const a = hexHsl(anchorHex);
      if (!m || !a || k === 1) return memberHex;
      const l = Math.max(0.02, Math.min(0.98, a[2] + (m[2] - a[2]) * k));
      return hslHex(m[0], m[1], l);
    }




    function applyKnobPass(out, opts) {
      if (!opts || (opts.spread === 1 && opts.veil === 1)) return out;
      const g = ANCHOR_GROUPS.filter(function (x) { return x.key === 'bg'; })[0];
      if (!g) return out;
      const cur = out[g.anchor];
      if (!cur) return out;
      applyGroup(out, g, cur, cur, opts);
      return out;
    }







    function applyGroup(out, g, oldHex, nwHex, opts) {
      out[g.anchor] = nwHex;
      const sameAnchor = !oldHex || String(oldHex).toLowerCase() === String(nwHex).toLowerCase();
      const isBg = g.key === 'bg';
      const spread = isBg ? ((opts && opts.spread) || 1) : 1;
      const veilK = isBg ? ((opts && opts.veil) || 1) : 1;
      if (sameAnchor && spread === 1 && veilK === 1) return;
      g.members.forEach((pair) => {
        const key = pair[0];
        const cur = out[key];
        if (!cur) return;
        if (sameAnchor) {

          if (pair[1] === 'shift' && spread !== 1) { out[key] = sepMember(cur, nwHex, spread); return; }
          if (pair[1] === 'veil') { out[key] = veilMember(cur, oldHex, nwHex, veilK); return; }
          return;
        }
        if (pair[1] === 'same') { out[key] = nwHex; return; }
        if (pair[1] === 'tint') { out[key] = tintMember(cur, oldHex, nwHex); return; }
        if (pair[1] === 'veil') { out[key] = veilMember(cur, oldHex, nwHex, veilK); return; }
        out[key] = shiftMember(cur, oldHex, nwHex, spread);
      });
    }






    function zrFinishTokens(out, orig, overrides, opts, scheme) {
      const touchBg = String(out['--dsw-alias-bg-base']).toLowerCase() !== String(orig['--dsw-alias-bg-base']).toLowerCase();

      if (!touchBg) applyKnobPass(out, opts);
      const touchText = String(out['--dsw-alias-label-primary']).toLowerCase() !== String(orig['--dsw-alias-label-primary']).toLowerCase();
      const withDepth = enforceDepth(ensureReadableOn(out), scheme, touchBg || opts.spread !== 1, opts.spread);
      const withOverrides = applyOverrides(withDepth, overrides);


      const skip = {};
      zrOverrideReport.applied.forEach((k) => { skip[k] = true; });
      return enforceTextFloor(withOverrides, touchText, skip);
    }



    function flipLightness(hex) {
      const hsl = hexHsl(hex);
      if (!hsl) return hex;
      const l = Math.min(0.97, Math.max(0.03, 1 - hsl[2]));
      return hslHex(hsl[0], hsl[1], l);
    }





    function flipBgLightness(hex) {
      const hsl = hexHsl(hex);
      if (!hsl) return hex;
      const raw = Math.max(0, Math.min(1, 1 - hsl[2]));
      const l = 0.11 + raw * 0.11;
      return hslHex(hsl[0], hsl[1], l);
    }




    function pickOnColor(fillHex) {
      const L = zrHexLum(fillHex);
      if (L === null) return '#ffffff';
      const onWhite = 1.05 / (L + 0.05);
      const onInk = (L + 0.05) / 0.05;
      return onWhite >= onInk ? '#ffffff' : '#0b0b0c';
    }


    function ensureReadableOn(out) {
      const fill = out['--dsw-alias-button-primary-fill'] || out['--dsw-alias-brand-primary'];
      if (!fill) return out;
      for (const k of ['--dsw-alias-label-primary-foreground', '--dsw-alias-label-on-color']) {
        const cur = out[k];

        const ratio = zrContrast(fill, cur);
        if (cur && ratio !== null && ratio >= 4.5) continue;
        out[k] = pickOnColor(fill);
      }
      return out;
    }





    const DEPTH_LADDER = [



      ['--dsw-alias-bg-layer-1', 0.04], ['--dsw-alias-bg-layer-2', 0.08],
      ['--dsw-alias-bg-layer-3', 0.12], ['--dsw-alias-bg-layer-4', 0.16],
      ['--dsw-alias-card-fill', 0.055], ['--dsw-alias-settings-card-fill', 0.055],
      ['--dsw-alias-card-tile-fill', 0.05], ['--dsw-alias-hovercard-bg', 0.09],
      ['--dsw-specific-menu', 0.08], ['--dsw-menu-surface-fill', 0.08],
      ['--dsw-alias-markdown-code-block', 0.08],
    ];
    function enforceDepth(out, scheme, on, spread) {
      if (!on || scheme !== 'dark') return out;
      const bg = hexHsl(out['--dsw-alias-bg-base']);
      if (!bg) return out;


      const k = (typeof spread === 'number' && spread > 0) ? spread : 1;
      for (const [key, step] of DEPTH_LADDER) {
        const cur = hexHsl(out[key]);
        if (!cur) continue;
        const target = Math.min(0.62, bg[2] + step * k);
        if (cur[2] >= target) continue;
        out[key] = hslHex(cur[0], cur[1], target);
      }
      return out;
    }




    const TEXT_FLOOR = [
      ['--dsw-alias-label-primary', 7],
      ['--dsw-alias-label-secondary', 6],
      ['--dsw-alias-label-tertiary', 4.5],
      ['--dsw-alias-label-caption', 4.5],
      ['--dsw-alias-label-dimmed', 4],
      ['--dsw-alias-label-primary-dimmed', 6],
      ['--dsw-alias-hovercard-label-secondary', 6],
      ['--dsw-alias-hovercard-label-tertiary', 4.5],
      ['--dsw-alias-toast-label', 6],
      ['--dsw-alias-menu-icon', 4.5],
      ['--dsw-alias-chart-tools', 4.5], ['--dsw-alias-chart-messages', 4.5],




      ['--dsw-alias-hovercard-label-primary', 6],
      ['--dsw-alias-label-primary-bluish', 6],
      ['--dsw-alias-label-shimmer', 4.5],
      ['--dsw-alias-label-deep-diving', 4.5],
      ['--dsw-alias-label-deep-diving-shimmer', 4.5],
      ['--dsw-alias-label-document-preview', 4.5],
      ['--dsw-alias-state-idle-primary', 4.5],
      ['--dsw-alias-json-tree-property', 4.5],
      ['--dsw-alias-json-tree-punctuation', 4.5],
      ['--dsw-alias-json-tree-icon', 4.5],




      ['--dsw-alias-label-error', 4.5],
      ['--dsw-alias-state-warn-label', 4.5],
      ['--dsw-alias-link', 4.5],
      ['--dsw-alias-brand-text', 4.5],
      ['--dsw-alias-markdown-placeholder', 3],
      ['--dsw-alias-json-tree-string', 4.5],
      ['--dsw-alias-json-tree-number', 4.5],
      ['--dsw-alias-json-tree-keyword', 4.5],




    ];
    function relLumOf(hex) {
      const rgb = parseHexColor(hex);
      if (!rgb) return null;
      const ch = rgb.map(function (v) {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    }
    function contrastOn(a, b) {
      const la = relLumOf(a), lb = relLumOf(b);
      if (la === null || lb === null) return 0;
      const hi = Math.max(la, lb), lo = Math.min(la, lb);
      return (hi + 0.05) / (lo + 0.05);
    }






    function apcaContrast(fgHex, bgHex) {
      const TRC = 2.4, R = 0.2126729, G = 0.7151522, B = 0.072175;
      const NORM_BG = 0.56, NORM_TXT = 0.57, REV_TXT = 0.62, REV_BG = 0.65;
      const BLK_THRS = 0.022, BLK_CLMP = 1.414, SCALE = 1.14;
      const LO_OFF = 0.027, LO_CLIP = 0.1, DELTA_Y_MIN = 0.0005;
      const yOf = function (hex) {
        const rgb = parseHexColor(hex);
        if (!rgb) return null;
        const trc = rgb.map(function (v) { return Math.pow(v / 255, TRC); });
        return R * trc[0] + G * trc[1] + B * trc[2];
      };
      let txt = yOf(fgHex), bg = yOf(bgHex);
      if (txt === null || bg === null) return 0;
      txt = txt > BLK_THRS ? txt : txt + Math.pow(BLK_THRS - txt, BLK_CLMP);
      bg = bg > BLK_THRS ? bg : bg + Math.pow(BLK_THRS - bg, BLK_CLMP);
      if (Math.abs(bg - txt) < DELTA_Y_MIN) return 0;
      let out;
      if (bg > txt) {
        out = (Math.pow(bg, NORM_BG) - Math.pow(txt, NORM_TXT)) * SCALE;
        out = out < LO_CLIP ? 0 : out - LO_OFF;
      } else {
        out = (Math.pow(bg, REV_BG) - Math.pow(txt, REV_TXT)) * SCALE;
        out = out > -LO_CLIP ? 0 : out + LO_OFF;
      };

      return Math.round(out * 10000) / 100;
    }






    function floorSurfaces(out, bgH) {
      const list = [out['--dsw-alias-bg-base']];
      for (const k of ['--dsw-alias-bg-layer-2', '--dsw-alias-hovercard-bg', '--dsw-alias-card-fill']) {
        const h = hexHsl(out[k]);
        if (!h) continue;
        if (Math.abs(h[2] - bgH[2]) <= 0.15) list.push(out[k]);
      }
      return list;
    }

    function worstContrast(hex, surfaces) {
      let w = Infinity;
      for (const s of surfaces) {
        const c = contrastOn(hex, s);
        if (c < w) w = c;
      }
      return w;
    }
    function solveFloor(cur, surfaces, target, darkBg) {
      const hsl = hexHsl(cur);
      if (!hsl) return '';
      if (worstContrast(cur, surfaces) >= target) return cur;

      const limit = darkBg ? 1 : 0;
      let lo = 0;
      let hi = Math.abs(limit - hsl[2]);
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2;
        const l = darkBg ? Math.min(1, hsl[2] + mid) : Math.max(0, hsl[2] - mid);
        if (worstContrast(hslHex(hsl[0], hsl[1], l), surfaces) >= target) hi = mid; else lo = mid;
      }
      const lHit = darkBg ? Math.min(1, hsl[2] + hi) : Math.max(0, hsl[2] - hi);
      const hit = hslHex(hsl[0], hsl[1], lHit);
      return worstContrast(hit, surfaces) >= target ? hit : hslHex(hsl[0], hsl[1], limit);
    }
    function enforceTextFloor(out, on, skip) {
      if (!on) return out;
      const bg = out['--dsw-alias-bg-base'];
      const bgH = hexHsl(bg);
      if (!bg || !bgH) return out;
      const darkBg = bgH[2] < 0.5;
      const surfaces = floorSurfaces(out, bgH);
      for (const [key, min] of TEXT_FLOOR) {
        if (skip && skip[key]) continue;
        const cur = out[key];
        if (!cur) continue;
        if (worstContrast(cur, surfaces) >= min) continue;
        const solved = solveFloor(cur, surfaces, min, darkBg);
        if (solved) out[key] = solved;
      }
      return out;
    }





    let zrOverrideReport = { applied: [], softened: [], weak: [] };
    function overrideReport() { return zrOverrideReport; }


    const TEXT_TOKEN_SET = new Set(
      ANCHOR_GROUPS.filter(function (g) { return g.key === 'text'; })
        .flatMap(function (g) { return [g.anchor].concat(g.members || []).map(function (m) { return m[0]; }); })
    );







    function applyOverrides(out, table) {
      zrOverrideReport = { applied: [], softened: [], weak: [] };
      if (!table || typeof table !== 'object') return out;
      const anchorSet = new Set(ANCHOR_GROUPS.map(function (g) { return g.anchor; }));
      const refBg = out['--dsw-alias-bg-base'];
      Object.keys(table).forEach((k) => {
        if (anchorSet.has(k)) return;
        if (!/^--dsw-(alias|specific)-[a-z0-9-]+$/.test(k)) return;
        if (!/^#[0-9a-fA-F]{6}$/.test(String(table[k]))) return;
        const next = String(table[k]);
        if (TEXT_TOKEN_SET.has(k)) {
          const r = contrastOn(next, refBg);
          if (r !== null && r < 3.0) {
            zrOverrideReport.softened.push({ token: k, tried: next, kept: out[k], ratio: Math.round(r * 100) / 100 });
            return;
          }
          if (r !== null && r < 4.5) zrOverrideReport.weak.push({ token: k, ratio: Math.round(r * 100) / 100 });
        }
        out[k] = next;
        zrOverrideReport.applied.push(k);
      });
      return out;
    }


    function zrNum(v, lo, hi, def) {
      return typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def;
    }

    function buildCustomTokens(spec, scheme) {


      const opts = {
        spread: zrNum(spec && spec.surfaceSep, 0.4, 2, 1),
        veil: zrNum(spec && spec.veilStrength, 0.4, 2, 1),
      };


      if (scheme === 'dark' && spec && spec.autoDark) {



        const origDark = tokensFor(spec.base, 'dark');
        const out = Object.assign({}, origDark);
        const light = buildCustomTokens(Object.assign({}, spec, { autoDark: false }), 'light');

        ANCHOR_GROUPS.forEach((g) => {
          const lightVal = light[g.anchor];
          if (!lightVal) return;

          const nwHex = g.key === 'bg' ? flipBgLightness(lightVal) : flipLightness(lightVal);
          const oldHex = out[g.anchor];
          const old = parseHexColor(oldHex);
          const nw = parseHexColor(nwHex);
          if (!old || !nw) { out[g.anchor] = nwHex; return; }
          applyGroup(out, g, oldHex, nwHex, opts);
        });


        const darkOver = (spec && spec.dark) || {};
        ANCHOR_GROUPS.forEach((g) => {
          const nwHex = darkOver[g.anchor];
          if (!nwHex) return;
          const nw = parseHexColor(nwHex);
          if (!nw) return;
          applyGroup(out, g, out[g.anchor], nwHex, opts);
        });


        return zrFinishTokens(out, origDark, darkOver, opts, 'dark');
      }


      const orig = tokensFor(spec.base, scheme);
      const base = Object.assign({}, orig);
      const anchors = (spec && spec[scheme]) || {};
      ANCHOR_GROUPS.forEach((g) => {
        const nwHex = anchors[g.anchor];
        if (!nwHex) return;
        const nw = parseHexColor(nwHex);
        if (!nw) return;
        applyGroup(base, g, base[g.anchor], nwHex, opts);
      });
      return zrFinishTokens(base, orig, anchors, opts, scheme);
    }

    // #endregion derive




























    function sanitizeCustomSpec(v) {
      if (!v || typeof v !== 'object') return null;
      if (typeof v.id !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(v.id)) return null;
      if (THEME_IDS.indexOf(v.id) !== -1) return null;
      const pick = function (o) {
        const out = {};
        if (o && typeof o === 'object') {
          Object.keys(o).forEach((k) => {


            if (/^--dsw-(alias|specific)-[a-z0-9-]+$/.test(k) && /^#[0-9a-fA-F]{6}$/.test(String(o[k]))) out[k] = String(o[k]);
          });
        }
        return out;
      };
      const font = v.font && typeof v.font === 'object' ? v.font : {};






      const zrFontName = function (x) {
        if (typeof x !== 'string') return '';
        const s = x.slice(0, 200);
        let out = '';
        for (let i = 0; i < s.length; i++) {
          const ch = s[i];
          const code = ch.charCodeAt(0);
          if (code < 0x20 || code === 0x7f) continue;
          if (code > 0x7f) { out += ch; continue; }
          if (' ,._-'.indexOf(ch) !== -1 || /[0-9A-Za-z]/.test(ch)) out += ch;
        }
        return out.replace(/\s+/g, ' ').trim().slice(0, 80);
      };
      return {
        id: v.id,
        label: typeof v.label === 'string' && v.label.trim() ? v.label.trim().slice(0, 24) : v.id,
        base: THEME_IDS.indexOf(v.base) !== -1 ? v.base : 'zhuoer',
        dark: pick(v.dark),
        light: pick(v.light),

        font: {
          body: zrFontName(font.body),
          chat: zrFontName(font.chat),
        },

        radiusScale: typeof v.radiusScale === 'number' && v.radiusScale >= 0 && v.radiusScale <= 3
          ? Math.round(v.radiusScale * 100) / 100 : 1,


        surfaceSep: typeof v.surfaceSep === 'number' && v.surfaceSep >= 0.4 && v.surfaceSep <= 2
          ? Math.round(v.surfaceSep * 100) / 100 : 1,
        veilStrength: typeof v.veilStrength === 'number' && v.veilStrength >= 0.4 && v.veilStrength <= 2
          ? Math.round(v.veilStrength * 100) / 100 : 1,

        autoDark: v.autoDark === true,

        bg: (function () {
          const b = v.bg && typeof v.bg === 'object' ? v.bg : {};
          return {
            source: b.source === 'image' || b.source === 'theme' || b.source === 'none' ? b.source : '',
            key: typeof b.key === 'string' && /^img_[a-z0-9]{4,32}$/.test(b.key) ? b.key : '',
            keyLight: typeof b.keyLight === 'string' && /^img_[a-z0-9]{4,32}$/.test(b.keyLight) ? b.keyLight : '',
            kind: b.kind === 'photo' ? 'photo' : (b.kind === 'texture' ? 'texture' : ''),


            kindLight: b.kindLight === 'photo' ? 'photo' : (b.kindLight === 'texture' ? 'texture' : ''),
            opacity: typeof b.opacity === 'number' && b.opacity >= 0 && b.opacity <= 100 ? Math.round(b.opacity) : null,
            style: b.style === 'full' || b.style === 'fade' ? b.style : '',
          };
        })(),
      };
    }

    function customSpec(pref) {
      const list = (pref && pref.customThemes) || [];
      for (let i = 0; i < list.length; i++) if (list[i].id === pref.theme) return list[i];
      return null;
    }

    function effectiveThemeId(pref) {
      const c = customSpec(pref);
      return c ? c.base : pref.theme;
    }
    function tokensForPref(pref, scheme) {
      const c = customSpec(pref);
      return c ? buildCustomTokens(c, scheme) : tokensFor(pref.theme, scheme);
    }

    const listeners = new Set();
    function emitChange() { listeners.forEach((fn) => { try { fn(); } catch (e) {              } }); }

    // #region mode-sync




    let hostThemeApi = null;

    function hostMode() {
      return mapHostPref(hostPrefRaw());
    }





    function writeHostMode(mode) {
      const raw = mode === 'auto' ? 'system' : mode;
      try {
        if (hostThemeApi && typeof hostThemeApi.setTheme === 'function') {
          hostThemeApi.setTheme(raw);
          hostPrefSeen = raw;
          return true;
        }
      } catch (e) {              }
      return false;
    }

    function mapHostPref(p) {
      if (p === 'light' || p === 'dark') return p;
      if (p === 'system') return 'auto';
      return '';
    }





    let hostPrefSeen = '';
    let hostSubscribed = false;
    let hostReapplyQueued = false;
    let hostReapplyTimer = 0;

    function hostPrefRaw() {
      try {
        if (hostThemeApi && typeof hostThemeApi.getTheme === 'function') {
          const p = hostThemeApi.getTheme();
          return (p && p.preference) || '';
        }
      } catch (e) {              }
      return '';
    }




    function hostFontKey() {
      try {
        const sizes = zrHostFontSizes(hostThemeApi);
        return [sizes.text, sizes.code, sizes.terminal].join('/');
      } catch (e) { return ''; }
    }
    let hostFontSeen = '';

    function mirrorHostMode(raw) {
      const mapped = mapHostPref(raw);
      if (mapped && readPref().mode !== mapped) writePref({ mode: mapped });
    }
    function subscribeHostChange(ctx) {
      if (hostSubscribed) return;


      try { if (window.localStorage.getItem('dsh-zhuoer-theme:mute-sync') === '1') return; } catch (e) {              }
      if (!ctx || typeof ctx.on !== 'function' || !hostThemeApi) return;
      hostSubscribed = true;



      try { mirrorHostMode(hostPrefRaw()); } catch (e) {              }
      hostPrefSeen = hostPrefRaw();
      hostFontSeen = hostFontKey();
      try {
        ctx.on('theme/change', function () {
          try {
            const p = hostPrefRaw();
            const fk = hostFontKey();





            if (p === hostPrefSeen && fk === hostFontSeen) return;
            hostPrefSeen = p;
            hostFontSeen = fk;



            if (hostReapplyQueued) return;
            hostReapplyQueued = true;
            hostReapplyTimer = setTimeout(function () {
              hostReapplyTimer = 0;
              hostReapplyQueued = false;
              try {
                mirrorHostMode(hostPrefSeen);
                applyTokens(themeRef, readPref());
                emitChange();
              } catch (e) {              }
            }, 0);
          } catch (e) {              }
        });
      } catch (e) {              }
    }
    // #endregion mode-sync

    const STYLE_ID = 'dsh-zhuoer-theme-tokens';

    // #region live-state
















    const ZR_LIVE_SLOT = 'conversation.input.right';





    const ZR_LIVE_CSS = '@property --zr-live-amp{syntax:"<number>";inherits:false;initial-value:1;}'
      + '@keyframes zr-live-breathe{from{--zr-live-amp:var(--zr-live-amp-low,.92);}to{--zr-live-amp:1;}}'
      + '@keyframes zr-queue-pulse{0%,100%{background-size:32px 2px;}50%{background-size:120px 2px;}}'


      + '.zp-live-dot{display:inline-block;width:6px;height:6px;border-radius:50%;margin:0 6px;'
      + 'vertical-align:middle;pointer-events:none;background:var(--zr-live-dot,var(--dsw-alias-state-warn-primary));'
      + 'box-shadow:0 0 0 1px color-mix(in srgb,var(--zr-live-dot,var(--dsw-alias-state-warn-primary)) 40%,transparent);}'





      + 'html[data-zr-perm="read"] [data-composer-seat] [class*="_card"]{outline:1px solid color-mix(in srgb,var(--dsw-alias-state-success-primary) 70%,transparent);outline-offset:-1px;}'
      + 'html[data-zr-perm="auto"] [data-composer-seat] [class*="_card"]{outline:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 70%,transparent);outline-offset:-1px;}'
      + 'html[data-zr-perm="full"] [data-composer-seat] [class*="_card"]{outline:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 70%,transparent);outline-offset:-1px;}'







      + 'html[data-zr-queue="1"] [data-composer-seat] [class*="_card"],html[data-zr-attn="ask"] [data-composer-seat] [class*="_card"]{'
      + 'background-image:linear-gradient(90deg,color-mix(in srgb,var(--dsw-alias-brand-primary) 60%,transparent),color-mix(in srgb,var(--dsw-alias-brand-primary) 60%,transparent));'
      + 'background-size:64px 2px;background-position:16px 10px;background-repeat:no-repeat;}'


      + 'html[data-zr-queue="1"][data-zr-attn="queue"] [data-composer-seat] [class*="_card"]{'
      + 'animation:zr-queue-pulse 2.4s ease-in-out infinite;}'


      + 'html[data-zr-attn="ask"] [data-composer-seat] [class*="_card"]{'
      + 'animation:zr-queue-pulse 2.4s ease-in-out infinite;}'

      + 'html[data-zr-queue="1"][data-zr-attn="queue"] [data-composer-seat]:focus-within [class*="_card"]{animation:none;background-size:64px 2px;}'


      + '@media (prefers-reduced-motion: reduce){html[data-zr-queue="1"][data-zr-attn="queue"] [data-composer-seat] [class*="_card"],html[data-zr-attn="ask"] [data-composer-seat] [class*="_card"]{animation:none;background-size:64px 2px;}}'








      + 'html[data-zr-bg="off"][data-zr-attn="run"] [data-composer-seat] [class*="_card"]::before{'
      + 'content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;'
      + 'box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent),0 0 18px 2px color-mix(in srgb,var(--dsw-alias-brand-primary) 24%,transparent);'
      + 'opacity:var(--zr-live-amp,1);--zr-live-amp-low:0.45;'
      + 'animation:zr-live-breathe 4.2s ease-in-out infinite alternate;}'

      + '@media (prefers-reduced-motion: reduce){html[data-zr-bg="off"][data-zr-attn="run"] [data-composer-seat] [class*="_card"]::before{animation:none;opacity:.6;}}'


      + 'html[data-zr-offline="1"] [data-composer-seat] [class*="_card"]{'
      + 'outline:1px dashed color-mix(in srgb,var(--dsw-alias-state-error-primary) 55%,transparent);outline-offset:-1px;}'


      + '.zp-proj-cluster{display:inline-flex;align-items:center;gap:6px;}'
      + '.zp-live-chip{display:inline-flex;align-items:center;padding:1px 6px;border-radius:999px;'
      + 'border:1px solid color-mix(in srgb,var(--dsw-alias-label-tertiary) 45%,transparent);'
      + 'color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:15px;user-select:none;}'
      + '.zp-proj-badge{display:inline-flex;align-items:center;padding:1px 6px;border-radius:999px;'
      + 'border:1px solid color-mix(in oklab,var(--zp-hue,#8a7f6a) 60%,var(--dsw-alias-label-primary));'
      + 'color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:15px;letter-spacing:.02em;'
      + 'user-select:none;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}';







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



    let zrLiveApply = null;
    let zrLiveLast = null;


    function zrLiveFlagsAll() {
      return { breath: true, perm: true, press: true, project: true, badges: true, queue: true };
    }





    function zrLiveFlags() {
      try {
        const p = readPref();
        if (!p) return zrLiveFlagsAll();
        const legacy = p.liveState;
        const pick = (v) => (v !== undefined ? v === true : legacy !== false);
        return { breath: pick(p.liveBreath), perm: pick(p.livePermDot), press: pick(p.livePress), project: pick(p.liveProject), badges: pick(p.liveBadges), queue: pick(p.liveQueue) };
      } catch (e) { return zrLiveFlagsAll(); }
    }

    function zrLiveRefresh() { if (zrLiveApply) zrLiveApply(zrLiveLast); }







    function zrInboxCount(v) {
      if (!v) return 0;
      if (Array.isArray(v)) return v.length;
      if (typeof v !== 'object') return 0;
      let n = 0;

      for (const a of Object.values(v)) n += Array.isArray(a) ? a.length : (a ? 1 : 0);
      return n;
    }







    function zrPendingQuestionCount(v) {
      if (!v || typeof v !== 'object') return 0;
      return Array.isArray(v.active) ? v.active.length : 0;
    }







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






    var ZR_PROJ_HUES = ['#d1495b', '#d97a45', '#c9a227', '#6f9e4f', '#3f9d8f', '#4f86c6', '#7b6cc4', '#b565a7', '#8a7f6a'];






    function zrProjectHueIndex(hash) {
      const n = ZR_PROJ_HUES.length;
      return ((hash >>> 0) % n + n) % n;
    }








    function zrProjectLabel(title, cwd) {
      const t = String(title || '').trim();
      if (t) return t;
      const p = String(cwd || '').replace(/[\\/]+$/, '');
      return p.split(/[\\/]/).pop() || '';
    }








    function zrCtxLevel(p, prevCtx) {
      if (typeof p !== 'number' || !isFinite(p) || p < 0) return null;
      if (p >= 0.85) return 'hi';
      if (prevCtx === 'hi' && p >= 0.80) return 'hi';
      if (p >= 0.70) return 'warn';
      if ((prevCtx === 'warn' || prevCtx === 'hi') && p >= 0.65) return 'warn';
      return 'ok';
    }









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















    function zrLiveOutput(state, flags, prev) {
      const f = flags || { breath: true, perm: true, press: true };
      const running = !!(state && state.running === true);

      const perm = String((state && state.permission) || '');




      const permLevel = !perm ? null
        : perm === 'auto' ? 'auto'
          : perm.startsWith('read') ? 'read'
            : perm.startsWith('danger') ? 'full'
              : perm.startsWith('workspace') ? 'write'
                : 'ok';



      const p = state && typeof state.pressure === 'number' && isFinite(state.pressure) ? state.pressure : -1;
      const prevCtx = prev && prev.attrs ? prev.attrs['data-zr-ctx'] : undefined;
      const ctxLevel = (f.press !== false && p >= 0) ? zrCtxLevel(p, prevCtx) : null;
      let dim = 0;
      if (ctxLevel === 'warn' || ctxLevel === 'hi') dim = Math.min(0.10, 0.06 + Math.max(0, p - 0.85) * 0.27);
      if (state && state.offline === true) dim = Math.max(dim, 0.10);
      const off = !!(state && state.offline === true);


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






    function zrCreateLivePresenter() {
      const root = document.documentElement;
      let saved = Object.create(null);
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

        set(state, flags) {
          if (disposed) return;
          const out = zrLiveOutput(state, flags, lastAttrs ? { attrs: lastAttrs } : undefined);
          const sig = JSON.stringify([out.attrs, out.vars]);
          if (sig === lastSig) return;
          lastSig = sig;
          lastAttrs = out.attrs;

          for (const k of Object.keys(out.attrs)) write('attr', k, out.attrs[k]);
          for (const k of Object.keys(out.vars)) write('var', k, out.vars[k]);
        },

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







    function zrMountLiveState(ctx, ReactLib) {
      const presenter = zrCreateLivePresenter();


      let zrLiveOffline = false;
      const apply = (state) => {
        zrLiveLast = state;

        const merged = state ? { ...state, offline: zrLiveOffline }
          : (zrLiveOffline ? { offline: true } : null);
        presenter.set(merged, zrLiveFlags());
      };
      zrLiveApply = apply;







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
      } catch (e) {                               }
      const { createElement: h, useEffect, useState } = ReactLib;



      function zrUseLiveFlagsTick(tick) {
        useEffect(function () {
          const fn = function () { tick(function (v) { return v + 1; }); };
          listeners.add(fn);
          return function () { listeners.delete(fn); };
        }, []);
      }


      try {
        const id = STYLE_ID + '-live';
        let el = document.getElementById(id);
        if (!el) {
          el = document.createElement('style');
          el.id = id;
          document.head.appendChild(el);
        }
        if (el.textContent !== ZR_LIVE_CSS) el.textContent = ZR_LIVE_CSS;
      } catch (e) {                        }

      function LiveObserver(props) {
        const hasHook = typeof props.useSession === 'function';
        let running = false;
        try {
          running = hasHook
            ? props.useSession(function (snap) { return !!(snap && snap.running === true); }) === true
            : false;
        } catch (e) { running = false; }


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


            awaiting = zrPendingQuestionCount(props.useProjection('userQuestions')) > 0;
          }
        } catch (e) {                           }
        const ctxHi = typeof pressure === 'number' && pressure >= 0.7;


        const flagsTick = useState(0)[1];
        zrUseLiveFlagsTick(flagsTick);
        const flags = zrLiveFlags();


        useEffect(function () {
          try { document.documentElement.setAttribute('data-zr-live-hook', hasHook ? '1' : '0'); } catch (e) {              }
        }, []);
        useEffect(function () { apply({ running: running, permission: perm, pressure: pressure, inbox: inbox, awaiting: awaiting }); });
        useEffect(function () {
          return function () { apply(null); };
        }, []);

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



      function HeaderCluster(props) {

        zrUseLiveFlagsTick(useState(0)[1]);
        const flags = zrLiveFlags();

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

          if (planV !== undefined && planV !== null) chips.push([t('panel.live.chipPlan'), 'plan']);
          if (goalV !== undefined && goalV !== null) chips.push([t('panel.live.chipGoal'), 'goal']);
          if ((teamV && teamV.enabled === true) || subOn) chips.push([t('panel.live.chipTeam'), 'team']);
        }
        if (project === null && chips.length === 0) return null;
        return h('span', { className: 'zp-proj-cluster' }, project,
          chips.map(([label, kind], idx) => h('span', { key: `zpchip${idx}`, className: 'zp-live-chip', 'data-kind': kind, title: label }, label)));
      }


      const zrLiveDispose = function () { zrLiveApply = null; try { disposeConn(); } catch (e) {              } presenter.dispose(); };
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


        ctx.slots.inject('conversation.session.header.actions', function () {
          return ctx.slots.register({
            name: 'conversation.session.header.actions',
            id: 'dsh-zhuoer-theme-proj',
            order: 20,
          }, function (props) { return h(HeaderCluster, props || {}); });
        });
      } catch (e) {
        try { console.warn('[zhuoer-theme] live observer not mounted:', (e && e.message) || e); } catch (e2) {              }
      }
      return zrLiveDispose;
    }




const HOST_ASAR_STAMP = '248395180';

const HOST_TEXT_RULES = [
  ["[class*=\"_accountInfo\"]", 13],
  ["[class*=\"_accountStatus\"]", 13],
  ["[class*=\"_actionControl\"]", 13],
  ["[class*=\"_actionDiagnostic\"]", 13],
  ["[class*=\"_activeBadge\"],[class*=\"_shadowedBadge\"]", 10],
  ["[class*=\"_activeVersion\"]", 11],
  ["[class*=\"_activityComposer\"] textarea", 13],
  ["[class*=\"_activityComposerHint\"]", 12],
  ["[class*=\"_activityComposerKeys\"]", 12],
  ["[class*=\"_activityEnd\"]", 12],
  ["[class*=\"_activityError\"]", 12],
  ["[class*=\"_activityMessage\"]", 12],
  ["[class*=\"_activityMore\"]", 12],
  ["[class*=\"_activityOlder\"]", 12],
  ["[class*=\"_activityTag\"]", 11],
  ["[class*=\"_activityTime\"]", 12],
  ["[class*=\"_add\"]", 13],
  ["[class*=\"_addButton\"],[class*=\"_addPrimary\"],[class*=\"_addMore\"]", 13],
  ["[class*=\"_addFolder\"]", 13],
  ["[class*=\"_addMenuDescription\"]", 12],
  ["[class*=\"_addModelButton\"]", 12],
  ["[class*=\"_addServer\"]", 13],
  ["[class*=\"_advancedHint\"]", 12],
  ["[class*=\"_af3m1_6\"]", 14],
  ["[class*=\"_amount\"]", 18],
  ["[class*=\"_approvalCaution\"]", 12.5],
  ["[class*=\"_approvalList\"] code", 12],
  ["[class*=\"_approvalPrompt\"]", 12],
  ["[class*=\"_approvalText\"]", 12.5],
  ["[class*=\"_approvalTitle\"]", 13],
  ["[class*=\"_archiveActivity\"]", 13],
  ["[class*=\"_attachmentMetadata\"]", 11],
  ["[class*=\"_attachmentName\"]", 12],
  ["[class*=\"_attemptBadge\"]", 11],
  ["[class*=\"_auxiliary\"][data-plugin-models] [class*=\"_rowName\"],[class*=\"_auxiliary\"][data-plugin-models] [class*=\"_auxiliaryRow\"]", 13],
  ["[class*=\"_auxiliaryRow\"]", 14],
  ["[class*=\"_avatar\"]", 10],
  ["[class*=\"_back\"]", 13],
  ["[class*=\"_back\"]", 14],
  ["[class*=\"_badge\"]", 8],
  ["[class*=\"_badge\"]", 14],
  ["[class*=\"_badge\"]", 10],
  ["[class*=\"_badge\"]", 11],
  ["[class*=\"_badge\"]", 12],
  ["[class*=\"_badgeCount\"]", 12],
  ["[class*=\"_billing\"]", 12],
  ["[class*=\"_body\"]", 12],
  ["[class*=\"_body\"]", 11],
  ["[class*=\"_branch\"],[class*=\"_code\"]", 12],
  ["[class*=\"_brandName\"]", 18],
  ["[class*=\"_brokenBadge\"]", 11],
  ["[class*=\"_brokenTip\"]", 11],
  ["[class*=\"_buildVersion\"]", 6],
  ["[class*=\"_button\"]", 14],
  ["[class*=\"_button\"]", 12],
  ["[class*=\"_buttonOff\"]", 12],
  ["[class*=\"_candidateEmpty\"]", 13],
  ["[class*=\"_candidateId\"]", 13],
  ["[class*=\"_caption\"]", 12],
  ["[class*=\"_card\"]", 14],
  ["[class*=\"_card\"]", 13],
  ["[class*=\"_card\"] [class*=\"_title\"]", 14],
  ["[class*=\"_cardDesc\"]", 13],
  ["[class*=\"_cardDescription\"]", 10],
  ["[class*=\"_cardDescription\"]", 15],
  ["[class*=\"_cardId\"]", 11],
  ["[class*=\"_cardName\"]", 15],
  ["[class*=\"_cardOpen\"]", 12],
  ["[class*=\"_cardOpen\"]", 14],
  ["[class*=\"_cardTitle\"]", 13],
  ["[class*=\"_cardTitle\"]", 14],
  ["[class*=\"_cardTitle\"]", 20],
  ["[class*=\"_cautionTitle\"]", 13],
  ["[class*=\"_cell\"]", 13],
  ["[class*=\"_changed\"]", 12],
  ["[class*=\"_check\"]", 13],
  ["[class*=\"_checkTime\"]", 12],
  ["[class*=\"_chip\"]", 13],
  ["[class*=\"_chip\"],[class*=\"_chipOn\"]", 10],
  ["[class*=\"_close\"]", 18],
  ["[class*=\"_code\"]", 16],
  ["[class*=\"_collapsedTurnContent\"]", 12],
  ["[class*=\"_columnHeaders\"] button,[class*=\"_rowHeaders\"] button", 11],
  ["[class*=\"_command\"]", 13],
  ["[class*=\"_commandText\"]", 12],
  ["[class*=\"_compactCard\"]", 12],
  ["[class*=\"_compactCardTitle\"]", 13],
  ["[class*=\"_compactList\"] [class*=\"_item\"]", 11],
  ["[class*=\"_compactList\"] [class*=\"_label\"]", 10],
  ["[class*=\"_compactTime\"]", 10],
  ["[class*=\"_confirmPrompt\"]", 13],
  ["[class*=\"_confirmation\"] [class*=\"_acknowledgement\"]", 14],
  ["[class*=\"_confirmation\"] h2", 16],
  ["[class*=\"_confirmation\"] p", 14],
  ["[class*=\"_contentLabel\"]", 12],
  ["[class*=\"_copied\"]", 14],
  ["[class*=\"_copy\"]", 14],
  ["[class*=\"_copy\"] h1", 28],
  ["[class*=\"_copy\"] h1", 26],
  ["[class*=\"_count\"]", 13],
  ["[class*=\"_count\"]", 12],
  ["[class*=\"_count\"]", 10],
  ["[class*=\"_count\"]", 11],
  ["[class*=\"_countBadge\"]", 10],
  ["[class*=\"_createIn\"]", 14],
  ["[class*=\"_createInput\"]", 14],
  ["[class*=\"_createTitle\"]", 16],
  ["[class*=\"_creatorButton\"]", 14],
  ["[class*=\"_credentialMissing\"]", 12],
  ["[class*=\"_crumb\"]", 14],
  ["[class*=\"_crumb\"]", 13],
  ["[class*=\"_crumb\"]", 11],
  ["[class*=\"_crumb\"]", 12.5],
  ["[class*=\"_crumbSep\"]", 14],
  ["[class*=\"_customLocation\"] textarea", 13],
  ["[class*=\"_customizedSummary\"]", 12],
  ["[class*=\"_dangerButton\"]", 14],
  ["[class*=\"_deleteStatus\"]", 12],
  ["[class*=\"_delivery\"]", 14],
  ["[class*=\"_deliveryTime\"]", 14],
  ["[class*=\"_dependents\"]", 13],
  ["[class*=\"_desc\"]", 12],
  ["[class*=\"_description\"]", 12],
  ["[class*=\"_description\"]", 13],
  ["[class*=\"_description\"]", 10],
  ["[class*=\"_description\"]", 14],
  ["[class*=\"_description\"],[class*=\"_qrDetails\"],[class*=\"_notice\"],[class*=\"_warning\"],[class*=\"_error\"]", 13],
  ["[class*=\"_description\"],[class*=\"_warning\"]", 10],
  ["[class*=\"_detail\"]", 11],
  ["[class*=\"_detail\"]", 14],
  ["[class*=\"_detail\"],[class*=\"_hint\"],[class*=\"_failure\"]", 13],
  ["[class*=\"_detailDesc\"]", 14],
  ["[class*=\"_detailDescription\"]", 14],
  ["[class*=\"_detailMeta\"]", 12],
  ["[class*=\"_detailName\"]", 12],
  ["[class*=\"_detailNotice\"]", 12],
  ["[class*=\"_detailRow\"] dd", 11],
  ["[class*=\"_detailRow\"] dt", 11],
  ["[class*=\"_detailTab\"]", 13],
  ["[class*=\"_detailTitle\"]", 16],
  ["[class*=\"_detailTitle\"]", 20],
  ["[class*=\"_details\"]", 11],
  ["[class*=\"_details\"]", 12],
  ["[class*=\"_detailsName\"]", 12],
  ["[class*=\"_detailsToggle\"]", 13],
  ["[class*=\"_deviceError\"]", 12],
  ["[class*=\"_diagnostics\"]", 12],
  ["[class*=\"_directory\"]", 11],
  ["[class*=\"_disclosure\"]", 12],
  ["[class*=\"_document\"]", 14],
  ["[class*=\"_drillHint\"]", 10],
  ["[class*=\"_drillHintText\"]", 10],
  ["[class*=\"_editorField\"]", 14],
  ["[class*=\"_editorRoute\"]", 12],
  ["[class*=\"_editorTitle\"]", 14],
  ["[class*=\"_empty\"]", 13],
  ["[class*=\"_empty\"]", 14],
  ["[class*=\"_empty\"] h2", 16],
  ["[class*=\"_empty\"] h2,[class*=\"_empty\"] h3,[class*=\"_empty\"] [class*=\"_emptyTitle\"]", 14],
  ["[class*=\"_empty\"] p", 14],
  ["[class*=\"_empty\"],[class*=\"_groupTitle\"]", 13],
  ["[class*=\"_emptyAction\"]", 13],
  ["[class*=\"_emptyHint\"]", 12],
  ["[class*=\"_emptyState\"]", 13],
  ["[class*=\"_emptyTitle\"]", 14],
  ["[class*=\"_entry\"]", 13],
  ["[class*=\"_entryDescription\"]", 11],
  ["[class*=\"_entryTitle\"]", 14],
  ["[class*=\"_entryTitle\"]", 11],
  ["[class*=\"_error\"]", 12],
  ["[class*=\"_error\"]", 11],
  ["[class*=\"_error\"]", 13],
  ["[class*=\"_error\"]", 14],
  ["[class*=\"_error\"],[class*=\"_notice\"]", 12],
  ["[class*=\"_error\"],[class*=\"_warning\"]", 11],
  ["[class*=\"_errorSummary\"]", 14],
  ["[class*=\"_expand\"]", 12],
  ["[class*=\"_eyebrow\"]", 11],
  ["[class*=\"_facts\"] code", 12],
  ["[class*=\"_facts\"] dd", 12],
  ["[class*=\"_facts\"] dd", 13],
  ["[class*=\"_facts\"] dt", 12],
  ["[class*=\"_facts\"] dt", 13],
  ["[class*=\"_failPill\"]", 10],
  ["[class*=\"_failed\"]", 12],
  ["[class*=\"_failure\"]", 12],
  ["[class*=\"_failure\"]", 13],
  ["[class*=\"_failure\"]", 14],
  ["[class*=\"_failureText\"]", 13],
  ["[class*=\"_fallback\"]", 11],
  ["[class*=\"_fallbackBrandName\"]", 17],
  ["[class*=\"_feedback\"]", 11],
  ["[class*=\"_fetchUrl\"]", 13],
  ["[class*=\"_field\"] input", 16],
  ["[class*=\"_field\"] input", 13],
  ["[class*=\"_field\"] label", 13],
  ["[class*=\"_field\"]>*", 14],
  ["[class*=\"_fieldLabel\"]", 12],
  ["[class*=\"_fileMeta\"]", 12],
  ["[class*=\"_fileName\"]", 14],
  ["[class*=\"_fileName\"]", 13],
  ["[class*=\"_fileSize\"]", 10],
  ["[class*=\"_fileSize\"]", 12],
  ["[class*=\"_filterTab\"]", 14],
  ["[class*=\"_foldMeta\"]", 12],
  ["[class*=\"_foldToggle\"],[class*=\"_foldTitle\"]", 13],
  ["[class*=\"_folderRow\"]", 13],
  ["[class*=\"_footer\"]", 12],
  ["[class*=\"_frequency\"]", 10],
  ["[class*=\"_gap\"],[class*=\"_gapSteps\"],[class*=\"_fileNote\"]", 12],
  ["[class*=\"_group\"]", 11],
  ["[class*=\"_group\"]", 12],
  ["[class*=\"_groupHead\"]", 12],
  ["[class*=\"_groupLabel\"]", 11],
  ["[class*=\"_groupMore\"]", 14],
  ["[class*=\"_groupTitle\"]", 11],
  ["[class*=\"_groupTitle\"]", 14],
  ["[class*=\"_groupTitle\"]", 13],
  ["[class*=\"_guideExample\"]", 12],
  ["[class*=\"_guideHint\"]", 12],
  ["[class*=\"_guideIntro\"]", 14],
  ["[class*=\"_guideNote\"]", 12],
  ["[class*=\"_guidePanel\"]", 16],
  ["[class*=\"_guidePanel\"] h3", 16],
  ["[class*=\"_guidePanel\"] p", 16],
  ["[class*=\"_guideTitle\"]", 20],
  ["[class*=\"_guideTitle\"]", 13],
  ["[class*=\"_guideToggle\"]", 12.5],
  ["[class*=\"_header\"]", 13],
  ["[class*=\"_headerAction\"]", 13],
  ["[class*=\"_headerTitle\"]", 13],
  ["[class*=\"_heading\"]", 14],
  ["[class*=\"_heading\"]", 11],
  ["[class*=\"_heading\"]", 13],
  ["[class*=\"_headingRow\"] h3", 22],
  ["[class*=\"_headingRow\"] h3", 20],
  ["[class*=\"_headline\"]", 15],
  ["[class*=\"_headline\"]", 26],
  ["[class*=\"_help\"]", 12],
  ["[class*=\"_helpButton\"]", 12],
  ["[class*=\"_helpButton\"]", 11],
  ["[class*=\"_heroDescription\"]", 16],
  ["[class*=\"_hint\"]", 12],
  ["[class*=\"_hint\"],[class*=\"_invalid\"]", 12],
  ["[class*=\"_hint\"],[class*=\"_notice\"],[class*=\"_invalid\"],[class*=\"_conflict\"]", 12],
  ["[class*=\"_hostSessionFooter\"]", 13],
  ["[class*=\"_hostStatus\"]", 12],
  ["[class*=\"_hoverBranch\"]", 12],
  ["[class*=\"_hoverNote\"]", 12],
  ["[class*=\"_hoverNote\"],[class*=\"_hoverMore\"]", 12],
  ["[class*=\"_hoverPath\"]", 12],
  ["[class*=\"_hoverStatus\"]", 12],
  ["[class*=\"_hoverTime\"]", 12],
  ["[class*=\"_hoverTitle\"]", 14],
  ["[class*=\"_hoverTitle\"]", 12],
  ["[class*=\"_iconAction\"],[class*=\"_textAction\"]", 12],
  ["[class*=\"_info\"]", 13],
  ["[class*=\"_infostring\"]", 11],
  ["[class*=\"_inlineAction\"]", 12],
  ["[class*=\"_input\"]", 13],
  ["[class*=\"_input\"]", 16],
  ["[class*=\"_input\"]", 14],
  ["[class*=\"_inputError\"]", 12],
  ["[class*=\"_inspectButton\"]", 11],
  ["[class*=\"_installField\"]", 13],
  ["[class*=\"_installLocation\"]", 12],
  ["[class*=\"_installSafety\"]", 12],
  ["[class*=\"_instruction\"]", 14],
  ["[class*=\"_instructionsHeader\"]", 11],
  ["[class*=\"_intro\"]", 14],
  ["[class*=\"_invalid\"]", 12],
  ["[class*=\"_item\"]", 13],
  ["[class*=\"_itemAlias\"]", 12],
  ["[class*=\"_itemCounts\"],[class*=\"_counts\"]", 12],
  ["[class*=\"_itemDesc\"]", 12],
  ["[class*=\"_itemDescription\"]", 12],
  ["[class*=\"_itemHint\"]", 12],
  ["[class*=\"_itemMeta\"]", 12],
  ["[class*=\"_itemName\"]", 13],
  ["[class*=\"_keyDisplayValue\"]", 14],
  ["[class*=\"_kind\"]", 11],
  ["[class*=\"_kindTag\"]", 10],
  ["[class*=\"_label\"]", 13],
  ["[class*=\"_label\"]", 11],
  ["[class*=\"_label\"]", 12],
  ["[class*=\"_labelMore\"]", 12],
  ["[class*=\"_labels\"]", 10],
  ["[class*=\"_lead\"]", 14],
  ["[class*=\"_lead\"],[class*=\"_hint\"]", 13],
  ["[class*=\"_line\"]", 12],
  ["[class*=\"_link\"]", 12],
  ["[class*=\"_linkButton\"]", 14],
  ["[class*=\"_linkUrl\"]", 13],
  ["[class*=\"_listTitle\"]", 15],
  ["[class*=\"_loading\"],[class*=\"_error\"]", 12],
  ["[class*=\"_localBuildTitle\"]", 12],
  ["[class*=\"_locationButton\"]", 13],
  ["[class*=\"_locationLabel\"]", 12],
  ["[class*=\"_main\"],[class*=\"_chevron\"]", 11],
  ["[class*=\"_menuHint\"]", 12],
  ["[class*=\"_menuLabel\"]", 11],
  ["[class*=\"_menuRoot\"]", 12],
  ["[class*=\"_menuStatus\"]", 12],
  ["[class*=\"_menuValue\"]", 12],
  ["[class*=\"_message\"]", 12],
  ["[class*=\"_message\"]", 14],
  ["[class*=\"_meta\"]", 12],
  ["[class*=\"_meta\"]", 10],
  ["[class*=\"_meta\"]", 11],
  ["[class*=\"_metadata\"]", 13],
  ["[class*=\"_metadata\"],[class*=\"_nextRun\"]", 10],
  ["[class*=\"_methodDescription\"]", 11],
  ["[class*=\"_methodNote\"]", 12],
  ["[class*=\"_methodTitle\"]", 14],
  ["[class*=\"_metric\"]", 12],
  ["[class*=\"_metrics\"]", 10],
  ["[class*=\"_missing\"]", 14],
  ["[class*=\"_modalError\"]", 12],
  ["[class*=\"_modalError\"],[class*=\"_menuStatus\"]", 12],
  ["[class*=\"_modalInput\"]", 14],
  ["[class*=\"_modelEmpty\"]", 12],
  ["[class*=\"_modelFieldLabel\"]", 12],
  ["[class*=\"_modelName\"]", 13],
  ["[class*=\"_modelReasoningValueInput\"]", 13],
  ["[class*=\"_modelSummaryId\"]", 14],
  ["[class*=\"_modelSummaryName\"]", 13],
  ["[class*=\"_models\"] legend", 12],
  ["[class*=\"_more\"]", 12],
  ["[class*=\"_moreCount\"]", 11],
  ["[class*=\"_muted\"],[class*=\"_meta\"]", 13],
  ["[class*=\"_name\"]", 14],
  ["[class*=\"_name\"]", 13],
  ["[class*=\"_nameInput\"]", 14],
  ["[class*=\"_nameInput\"]", 16],
  ["[class*=\"_navCell\"]", 14],
  ["[class*=\"_navCount\"]", 12],
  ["[class*=\"_navTitle\"]", 16],
  ["[class*=\"_navigation\"] button", 16],
  ["[class*=\"_newSession\"]", 14],
  ["[class*=\"_nextRun\"]", 13],
  ["[class*=\"_noRequests\"]", 12],
  ["[class*=\"_noSettings\"]", 13],
  ["[class*=\"_note\"]", 12],
  ["[class*=\"_note\"]", 11],
  ["[class*=\"_note\"],[class*=\"_error\"]", 12],
  ["[class*=\"_note\"],[class*=\"_readError\"]", 12],
  ["[class*=\"_notice\"]", 13],
  ["[class*=\"_notice\"]", 12],
  ["[class*=\"_notice\"]", 11],
  ["[class*=\"_notice\"],[class*=\"_error\"]", 11],
  ["[class*=\"_number\"]", 12],
  ["[class*=\"_objective\"]", 13],
  ["[class*=\"_occupantIdentity\"]", 11],
  ["[class*=\"_occupantMeta\"]", 10],
  ["[class*=\"_occurrenceIndex\"]", 10],
  ["[class*=\"_occurrencePlugin\"]", 10],
  ["[class*=\"_older\"]", 11],
  ["[class*=\"_older\"] button", 12],
  ["[class*=\"_omitted\"]", 12],
  ["[class*=\"_option\"]", 13],
  ["[class*=\"_optionLabel\"]", 14],
  ["[class*=\"_outdatedAnnotationsTitle\"]", 12],
  ["[class*=\"_outgoingItem\"]", 12],
  ["[class*=\"_output\"]", 12],
  ["[class*=\"_owner\"]", 10],
  ["[class*=\"_packageErrorDiagnostic\"]", 12],
  ["[class*=\"_page\"] [class*=\"_action\"]", 14],
  ["[class*=\"_pageBarWorkspace\"] [class*=\"_pageTitle\"]", 16],
  ["[class*=\"_pageHeading\"] h1", 20],
  ["[class*=\"_pageTitle\"]", 20],
  ["[class*=\"_panel\"]", 12],
  ["[class*=\"_panel\"] h3", 14],
  ["[class*=\"_panel\"] h4", 13],
  ["[class*=\"_panelHeader\"] h3", 14],
  ["[class*=\"_panelHint\"]", 11],
  ["[class*=\"_panelLabel\"]", 13],
  ["[class*=\"_panelTitle\"]", 15],
  ["[class*=\"_panelTrailing\"]", 12],
  ["[class*=\"_part\"]>*", 13],
  ["[class*=\"_path\"]", 12],
  ["[class*=\"_pathInput\"]", 13],
  ["[class*=\"_picked\"]", 13],
  ["[class*=\"_pill\"]", 10],
  ["[class*=\"_place\"]", 13],
  ["[class*=\"_place\"]", 12],
  ["[class*=\"_popoverText\"]", 14],
  ["[class*=\"_preferences\"]", 13],
  ["[class*=\"_preparation\"]", 13],
  ["[class*=\"_preparationError\"]", 12],
  ["[class*=\"_previewBadge\"]", 12],
  ["[class*=\"_previewName\"]", 12],
  ["[class*=\"_previewPath\"]", 12],
  ["[class*=\"_primaryAction\"]", 13],
  ["[class*=\"_primaryButton\"],[class*=\"_secondaryButton\"]", 14],
  ["[class*=\"_primaryButton\"],[class*=\"_secondaryButton\"],[class*=\"_addButton\"]", 14],
  ["[class*=\"_probe\"]", 12],
  ["[class*=\"_problems\"]", 13],
  ["[class*=\"_progress\"]", 13],
  ["[class*=\"_progress\"]", 14],
  ["[class*=\"_progressHint\"]", 12],
  ["[class*=\"_progressText\"]", 13],
  ["[class*=\"_propSummary\"]", 11],
  ["[class*=\"_prose\"],[class*=\"_code\"]", 13],
  ["[class*=\"_providerName\"]", 11],
  ["[class*=\"_purpose\"]", 13],
  ["[class*=\"_purpose\"] [class*=\"_copy\"] h1,[class*=\"_process\"] [class*=\"_copy\"] h1", 28],
  ["[class*=\"_rail\"] h3", 15],
  ["[class*=\"_readOnly\"],[class*=\"_unavailable\"]", 12],
  ["[class*=\"_readonlyName\"]", 20],
  ["[class*=\"_readyAction\"]", 13],
  ["[class*=\"_reason\"]", 12],
  ["[class*=\"_recommendationDescription\"]", 13],
  ["[class*=\"_recommendationWhen\"]", 13],
  ["[class*=\"_recommendationsHeading\"]", 13],
  ["[class*=\"_record\"],[class*=\"_presence\"],[class*=\"_current\"]", 12],
  ["[class*=\"_recorder\"]", 12],
  ["[class*=\"_registryCustomField\"]", 13],
  ["[class*=\"_registryHint\"]", 12],
  ["[class*=\"_registryTitle\"]", 13],
  ["[class*=\"_registryToggle\"]", 12.5],
  ["[class*=\"_rejected\"]", 11],
  ["[class*=\"_remember\"]", 13],
  ["[class*=\"_renameError\"]", 12],
  ["[class*=\"_renameInput\"]", 14],
  ["[class*=\"_repository\"]", 12],
  ["[class*=\"_requestError\"]", 12],
  ["[class*=\"_requestItem\"]", 12],
  ["[class*=\"_reset\"]", 12],
  ["[class*=\"_result\"],[class*=\"_resultWarn\"]", 13],
  ["[class*=\"_resultName\"]", 14],
  ["[class*=\"_resultOutcome\"]", 13],
  ["[class*=\"_retentionEnd\"]", 12],
  ["[class*=\"_retry\"]", 11],
  ["[class*=\"_retry\"]", 12],
  ["[class*=\"_retry\"][class*=\"_retry\"]", 13],
  ["[class*=\"_review\"]", 12],
  ["[class*=\"_reviewFile\"]>h3", 12],
  ["[class*=\"_reviewNote\"]", 14],
  ["[class*=\"_reviewer\"]", 12],
  ["[class*=\"_root\"]", 12],
  ["[class*=\"_route\"]", 11],
  ["[class*=\"_row\"]", 13],
  ["[class*=\"_row\"]", 12],
  ["[class*=\"_row\"]", 11],
  ["[class*=\"_rowAction\"]", 14],
  ["[class*=\"_rowActions\"] [class*=\"_secondaryButton\"],[class*=\"_rowActions\"] [class*=\"_dangerButton\"]", 12],
  ["[class*=\"_rowCount\"]", 12],
  ["[class*=\"_rowDescription\"]", 12],
  ["[class*=\"_rowError\"]", 12],
  ["[class*=\"_rowFailure\"]", 12],
  ["[class*=\"_rowId\"]", 11],
  ["[class*=\"_rowId\"]", 13.5],
  ["[class*=\"_rowKind\"]", 10],
  ["[class*=\"_rowModule\"]", 11.5],
  ["[class*=\"_rowName\"]", 13],
  ["[class*=\"_rowName\"]", 14],
  ["[class*=\"_rowPurpose\"]", 12],
  ["[class*=\"_rowState\"]", 12.5],
  ["[class*=\"_rowStatus\"]", 11],
  ["[class*=\"_rowSummary\"]", 13],
  ["[class*=\"_rowTag\"]", 11],
  ["[class*=\"_rowTitle\"]", 14],
  ["[class*=\"_rowTrailing\"]", 12],
  ["[class*=\"_rows\"]", 12],
  ["[class*=\"_ruleInput\"]", 14],
  ["[class*=\"_ruleLabel\"]", 14],
  ["[class*=\"_ruleValue\"]", 14],
  ["[class*=\"_save\"]", 13],
  ["[class*=\"_saveFailure\"]", 12],
  ["[class*=\"_saveFooter\"]>button", 13],
  ["[class*=\"_saveNotice\"]", 12],
  ["[class*=\"_savedNotice\"]", 12],
  ["[class*=\"_savedPrompt\"]", 13],
  ["[class*=\"_savedPromptToggle\"]", 12],
  ["[class*=\"_search\"]", 12],
  ["[class*=\"_search\"]", 13],
  ["[class*=\"_search\"] input", 16],
  ["[class*=\"_searchEmpty\"]", 13],
  ["[class*=\"_searchField\"] input,[class*=\"_editorField\"] input,[class*=\"_instruction\"],[class*=\"_ruleInput\"],[class*=\"_zoneSearch\"]", 16],
  ["[class*=\"_searchInput\"]", 13],
  ["[class*=\"_searchInput\"]", 16],
  ["[class*=\"_searchInput\"],[class*=\"_renameInput\"]", 16],
  ["[class*=\"_searchInput\"],[class*=\"_ruleInput\"]", 16],
  ["[class*=\"_searchResultMeta\"]", 12],
  ["[class*=\"_searchResultTitle\"]", 14],
  ["[class*=\"_searchRow\"] [class*=\"_search\"] input", 12],
  ["[class*=\"_searchRow\"] [class*=\"_search\"] input", 16],
  ["[class*=\"_searchStatus\"]", 13],
  ["[class*=\"_seat\"]", 13],
  ["[class*=\"_sectionCount\"]", 12],
  ["[class*=\"_sectionEmpty\"]", 11],
  ["[class*=\"_sectionEmpty\"],[class*=\"_sectionMore\"]", 12],
  ["[class*=\"_sectionHeader\"]", 12],
  ["[class*=\"_sectionLabel\"]", 11],
  ["[class*=\"_sectionTitle\"]", 11],
  ["[class*=\"_sectionTitle\"]", 14],
  ["[class*=\"_select\"]", 13],
  ["[class*=\"_selectionHint\"]", 12],
  ["[class*=\"_selector\"]", 14],
  ["[class*=\"_selector\"]", 13],
  ["[class*=\"_selector\"]", 11],
  ["[class*=\"_selectorButton\"]", 12],
  ["[class*=\"_selectorLabel\"]", 12],
  ["[class*=\"_sessionOverflowButton\"]", 12],
  ["[class*=\"_sessionTitle\"]", 12],
  ["[class*=\"_settingDescription\"]", 12],
  ["[class*=\"_settingTitle\"]", 14],
  ["[class*=\"_settings\"]", 13],
  ["[class*=\"_settingsCard\"]>p", 13],
  ["[class*=\"_setupEstimate\"] small", 12],
  ["[class*=\"_shellFacts\"] h4", 14],
  ["[class*=\"_shellFactsList\"] dd", 12],
  ["[class*=\"_shellFactsList\"] dt", 12],
  ["[class*=\"_shortcut\"] [class*=\"_shortcutKeys\"]", 11],
  ["[class*=\"_showHiddenToggle\"]", 13],
  ["[class*=\"_signedOutDescription\"]", 12],
  ["[class*=\"_signedOutTitle\"]", 14],
  ["[class*=\"_sm\"]", 12],
  ["[class*=\"_snippet\"]", 13],
  ["[class*=\"_so0he_31\"]", 16],
  ["[class*=\"_so0he_39\"]", 12],
  ["[class*=\"_so0he_80\"]", 14],
  ["[class*=\"_so0he_87\"]", 12],
  ["[class*=\"_source\"]", 13],
  ["[class*=\"_sourceError\"]", 12],
  ["[class*=\"_sourceField\"]", 13],
  ["[class*=\"_sourceLink\"]", 14],
  ["[class*=\"_stackHint\"]", 12],
  ["[class*=\"_stackTitle\"]", 14],
  ["[class*=\"_stage\"]", 13],
  ["[class*=\"_stat\"]", 10],
  ["[class*=\"_state\"],[class*=\"_unsaved\"]", 12.5],
  ["[class*=\"_stateChip\"]", 12],
  ["[class*=\"_status\"]", 12],
  ["[class*=\"_status\"]", 13],
  ["[class*=\"_status\"]", 14],
  ["[class*=\"_status\"]", 11],
  ["[class*=\"_status\"]", 16],
  ["[class*=\"_status\"],[class*=\"_empty\"]", 12],
  ["[class*=\"_status\"],[class*=\"_empty\"]", 13],
  ["[class*=\"_status\"],[class*=\"_error\"]", 12],
  ["[class*=\"_status\"],[class*=\"_facts\"]", 12],
  ["[class*=\"_statusAction\"]", 12],
  ["[class*=\"_statusFold\"]", 12],
  ["[class*=\"_statusHead\"]", 12],
  ["[class*=\"_statusLabel\"]", 12],
  ["[class*=\"_statusTag\"]", 10],
  ["[class*=\"_statusText\"]", 12],
  ["[class*=\"_stepProgress\"] small", 11],
  ["[class*=\"_stopLabel\"]", 11],
  ["[class*=\"_stopped\"]", 11],
  ["[class*=\"_strip\"]", 13],
  ["[class*=\"_strip\"]", 14],
  ["[class*=\"_strong\"]", 14],
  ["[class*=\"_subject\"]", 16],
  ["[class*=\"_subjectChip\"]", 12],
  ["[class*=\"_subjectDesc\"],[class*=\"_subjectMeta\"]", 13],
  ["[class*=\"_subjectName\"]", 15],
  ["[class*=\"_subjectSpec\"]", 12],
  ["[class*=\"_submit\"]", 14],
  ["[class*=\"_subtitle\"]", 16],
  ["[class*=\"_subtitle\"]", 12],
  ["[class*=\"_summary\"]", 14],
  ["[class*=\"_summary\"],[class*=\"_error\"]", 13],
  ["[class*=\"_summary\"],[class*=\"_reason\"]", 13],
  ["[class*=\"_summaryFailed\"]", 12],
  ["[class*=\"_summaryNote\"]", 12],
  ["[class*=\"_switch\"]", 12],
  ["[class*=\"_switcherTrigger\"]", 14],
  ["[class*=\"_tab\"]", 13],
  ["[class*=\"_tab\"]", 14],
  ["[class*=\"_tabBadge\"]", 10],
  ["[class*=\"_tableScroll\"] table code", 11],
  ["[class*=\"_tabs\"] button", 14],
  ["[class*=\"_tag\"]", 11],
  ["[class*=\"_targetMenuDescription\"]", 12],
  ["[class*=\"_taskName\"]", 12],
  ["[class*=\"_taskTiming\"]", 12],
  ["[class*=\"_templateHint\"]", 12],
  ["[class*=\"_testFail\"]", 12],
  ["[class*=\"_testOk\"]", 12],
  ["[class*=\"_testWarn\"]", 12],
  ["[class*=\"_testing\"]", 12],
  ["[class*=\"_text\"]", 13],
  ["[class*=\"_textAction\"]", 12],
  ["[class*=\"_themeCube\"]", 14],
  ["[class*=\"_threadCount\"]", 11],
  ["[class*=\"_threads\"]", 11],
  ["[class*=\"_threadsTotal\"]", 11],
  ["[class*=\"_time\"]", 12],
  ["[class*=\"_time\"]", 13],
  ["[class*=\"_time\"]", 10],
  ["[class*=\"_title\"]", 14],
  ["[class*=\"_title\"]", 16],
  ["[class*=\"_title\"]", 13],
  ["[class*=\"_title\"]", 18],
  ["[class*=\"_title\"]", 20],
  ["[class*=\"_title\"]", 15],
  ["[class*=\"_toggle\"]", 12],
  ["[class*=\"_toggle\"],[class*=\"_base\"],[class*=\"_current\"]", 13],
  ["[class*=\"_toggleRow\"]", 13],
  ["[class*=\"_tooltip\"]", 11],
  ["[class*=\"_total\"]", 11],
  ["[class*=\"_transition\"]", 11],
  ["[class*=\"_transitions\"]", 13],
  ["[class*=\"_trigger\"]", 13],
  ["[class*=\"_trigger\"]", 14],
  ["[class*=\"_typeBadge\"]", 10],
  ["[class*=\"_typeFilterPanel\"]", 11],
  ["[class*=\"_unavailable\"]", 11],
  ["[class*=\"_unbound\"]", 12],
  ["[class*=\"_unit\"]", 14],
  ["[class*=\"_updateOutput\"]", 11.5],
  ["[class*=\"_updateStep\"]", 13],
  ["[class*=\"_updateText\"]", 13],
  ["[class*=\"_updateVersions\"] [class*=\"_versionNumber\"]", 16],
  ["[class*=\"_value\"]", 14],
  ["[class*=\"_version\"]", 9],
  ["[class*=\"_versionDate\"]", 12.5],
  ["[class*=\"_versionFact\"]", 12],
  ["[class*=\"_versionLog\"]", 11.5],
  ["[class*=\"_versionNote\"]", 12],
  ["[class*=\"_versionNumber\"]", 13],
  ["[class*=\"_versionPicker\"]", 11],
  ["[class*=\"_versionSummaryEnd\"]", 12],
  ["[class*=\"_versionSummarySub\"]", 12],
  ["[class*=\"_versionSummaryTitle\"]", 13],
  ["[class*=\"_viewerCode\"]", 12.5],
  ["[class*=\"_viewerTool\"]", 12],
  ["[class*=\"_voiceError\"]", 12],
  ["[class*=\"_waitStatus\"]", 12],
  ["[class*=\"_warning\"]", 12],
  ["[class*=\"_warningTitle\"]", 15],
  ["[class*=\"_weekday\"]", 11],
  ["[class*=\"_welcome\"] [class*=\"_copy\"] h1", 28],
  ["[class*=\"_wizardBack\"]", 15],
  ["[class*=\"_wizardSub\"]", 13],
  ["[class*=\"_wizardTitle\"]", 18],
  ["[class*=\"_wordmark\"]", 12],
  ["[class*=\"_workspace\"]", 13],
  ["[class*=\"_workspaceButton\"]", 14],
  ["[class*=\"_zoneSearch\"]", 13],
];




























    const ZR_FONT_ROLES = ['text', 'code', 'terminal'];
    const ZR_FONT_SPECS = {
      text: { variable: '--dsh-content-font-size', min: 10, max: 22, default: 14 },
      code: { variable: '--dsh-code-font-size', min: 10, max: 16, default: 11 },
      terminal: { variable: '--dsh-terminal-font-size', min: 10, max: 20, default: 13 },
    };


    const ZR_FONT_DEFAULTS = { text: 14, code: 11, terminal: 13 };



    const ZR_FONT_BASE = 14;


    const ZR_FONT_SCALES = [90, 100, 110, 125, 140];








    let zrFontTakenOver = false;
    function zrFontTakenOverNow() { return zrFontTakenOver; }




    function zrHostFontSizes(theme) {
      const out = {};
      try {
        const snap = theme && typeof theme.getTheme === 'function' ? theme.getTheme() : null;
        const src = snap && snap.fontSizes ? snap.fontSizes : null;
        for (const role of ZR_FONT_ROLES) {
          const spec = ZR_FONT_SPECS[role];
          const v = src ? Number(src[role]) : NaN;
          out[role] = (isFinite(v) && v >= spec.min && v <= spec.max)
            ? Math.round(v)
            : ZR_FONT_DEFAULTS[role];
        }
      } catch (e) {
        for (const role of ZR_FONT_ROLES) out[role] = ZR_FONT_DEFAULTS[role];
      }
      return out;
    }







    function zrHostFontsKnown(theme) {
      try {
        const snap = theme && typeof theme.getTheme === 'function' ? theme.getTheme() : null;
        const src = snap && snap.fontSizes ? snap.fontSizes : null;
        if (!src) return false;

        return ZR_FONT_ROLES.every((role) => {
          const spec = ZR_FONT_SPECS[role];
          const v = Number(src[role]);
          return isFinite(v) && v >= spec.min && v <= spec.max;
        });
      } catch (e) { return false; }
    }





    function zrScaleFontSizes(hostSizes, scalePct) {
      const k = (Number(scalePct) || 100) / 100;
      const out = {};
      for (const role of ZR_FONT_ROLES) {
        const spec = ZR_FONT_SPECS[role];
        const base = isFinite(Number(hostSizes && hostSizes[role]))
          ? Number(hostSizes[role])
          : ZR_FONT_DEFAULTS[role];
        const raw = base * k;
        out[role] = Math.max(spec.min, Math.min(spec.max, Math.round(raw)));
      }
      return out;
    }





















    function zrApplyFontSizes(sizes) {
      const written = [];
      try {
        const body = document.body;
        if (!body || !body.style) return written;
        for (const role of ZR_FONT_ROLES) {
          const spec = ZR_FONT_SPECS[role];
          const px = Number(sizes && sizes[role]);
          if (!isFinite(px)) continue;
          body.style.setProperty(spec.variable, px + 'px');
          written.push(spec.variable);
        }
      } catch (e) {              }
      return written;
    }






    function zrRestoreFontSizes(hostSizes) {
      try {
        const body = document.body;
        if (!body || !body.style) return;
        for (const role of ZR_FONT_ROLES) {
          const spec = ZR_FONT_SPECS[role];
          const v = Number(hostSizes && hostSizes[role]);
          body.style.setProperty(spec.variable, (isFinite(v) ? Math.round(v) : ZR_FONT_DEFAULTS[role]) + 'px');
        }
      } catch (e) {              }
    }






    function zrClearFontSizes() {
      try {
        const body = document.body;
        if (!body || !body.style) return;
        for (const role of ZR_FONT_ROLES) {
          body.style.removeProperty(ZR_FONT_SPECS[role].variable);
        }
      } catch (e) {              }
    }


























    function zrUnfreezeFontDelta(value) {

      let v = String(value ?? '');
      if (!v) return v;

      v = v.replace(
        /min\(calc\(14px - 1px\), max\(13px, calc\(14px - 2px\)\)\)\/calc\(22px \+ calc\(min\(calc\(14px - 1px\), max\(13px, calc\(14px - 2px\)\)\) - 13px\)\)/g,
        'var(--dsh-content-font-size-secondary,13px)/calc(22px + var(--dsh-content-font-delta-secondary,0px))');

      v = v.replace(/calc\(14px - 14px\)/g, 'var(--dsh-content-font-delta)');

      v = v.replace(/(^|[\s\/])14px(?=[\s\/]|$)/g, '$1var(--dsh-content-font-size,14px)');
      return v;
    }




    function zrUnfreezeFontTokens(tokens) {
      const out = {};
      for (const k of Object.keys(tokens)) {
        if (!/^--dsw-font-markdown/.test(k)) { out[k] = tokens[k]; continue; }

        if (/-font-family$/.test(k)) { out[k] = tokens[k]; continue; }
        out[k] = zrUnfreezeFontDelta(tokens[k]);
      }
      return out;
    }





















    const ZR_PICK_KEY = 'k';


    function zrPickRows(pref) {
      const p = pref || {};
      const customs = Array.isArray(p.customThemes) ? p.customThemes : [];

      const themeRows = THEME_IDS.map((id) => {
        const def = THEMES[id];
        const raw = String((def && def.label) || id);
        const label = raw.charAt(0) === '@' ? t('theme.' + raw.slice(7)) : raw;
        return { kind: 'theme', id: id, label: label, group: 'theme', on: p.theme === id };
      });

      const customRows = customs.filter((c) => c && c.id).map((c) => ({ kind: 'theme', id: c.id, label: c.label || c.id, group: 'custom', on: p.theme === c.id }));

      const modeRows = [
        ['light', 'panel.theme.optLight'],
        ['dark', 'panel.theme.optDark'],
        ['auto', 'panel.theme.optAuto'],
      ].map((m) => ({ kind: 'mode', value: m[0], label: t(m[1]), group: 'mode', on: p.mode === m[0] }));

      const pureRow = { kind: 'pureColor', value: !p.pureColor, label: t('panel.pure.title'), group: 'toggle', on: p.pureColor === true };

      const fontRows = ZR_FONT_SCALES.map((v) => ({ kind: 'fontScale', value: v, label: t('panel.type.sizeRow') + ' ' + v + '%', group: 'font', on: p.fontScale === v }));
      return [...themeRows, ...customRows, ...modeRows, pureRow, ...fontRows];
    }




    function zrPickFilter(rows, query) {
      const q = String(query || '').trim().toLowerCase();
      if (!q) return rows;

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



    function zrPickAction(row) {
      if (!row) return null;
      const kind = row.kind;
      if (kind === 'theme') return { theme: row.id };

      if (kind === 'pureColor') return { pureColor: row.value === true };
      if (kind === 'mode' || kind === 'fontScale') return { [kind]: row.value };
      return null;
    }






































    const ZR_SHORTCUT_ID = 'zhuoer-theme.quickPick';



    const ZR_PICK_MODAL = 'zhuoer-theme-pick';


    const ZR_SHORTCUT_DEFAULTS = {
      'desktop:macos': { code: 'KeyK', modifiers: ['primary', 'shift'] },
      'desktop:windows': { code: 'KeyK', modifiers: ['primary', 'shift'] },
      'desktop:linux': { code: 'KeyK', modifiers: ['primary', 'shift'] },
      'web:macos': { code: 'KeyK', modifiers: ['primary', 'shift'] },
      'web:windows': { code: 'KeyK', modifiers: ['primary', 'shift'] },
    };















    function zrShortcutShouldYield(target) {
      try {
        if (!target) return false;

        if (target.classList && target.classList.contains('zp-pk-in')) return false;
        const tag = String(target.tagName || '').toLowerCase();
        if (['input', 'textarea', 'select'].includes(tag)) return true;
        if (target.isContentEditable) return true;


        if (/xterm/i.test(String(target.className || ''))) return true;
        return false;
      } catch (e) {
        return false;
      }
    }









    function zrRegisterQuickPickShortcut(ctx, onToggle, onReady) {
      try {
        if (!ctx || typeof ctx.inject !== 'function') return null;

        let off = null;
        ctx.inject(['shortcuts'], (injected) => {
          try {
            const sc = injected && (injected.shortcuts || (typeof injected.get === 'function' ? injected.get('shortcuts') : null));
            if (!sc || typeof sc.register !== 'function') return;
            off = sc.register({
              id: ZR_SHORTCUT_ID,
              label: () => t('pick.title'),
              aliases: ['theme', 'quick pick', 'zhuoer'],
              defaults: ZR_SHORTCUT_DEFAULTS,






              regions: ['page', 'editable'],


              modals: [ZR_PICK_MODAL],
              resolve: (context) => {


                if (zrShortcutShouldYield(context && context.target)) return { status: 'pass' };
                return {
                  status: 'handled',
                  run: () => { try { onToggle(); } catch (e) {              } },
                };
              },
            });
            try { if (typeof onReady === 'function') onReady(true); } catch (e) {              }
          } catch (e) {

            try { console.warn('[zhuoer-theme] shortcut registration failed, keeping Cmd/Ctrl+Shift+K fallback:', (e && e.message) || e); } catch (e2) {              }
            off = null;
            try { if (typeof onReady === 'function') onReady(false); } catch (e2) {              }
          }
        });
        return () => {
          try { if (off) off(); } catch (e) {              }
          off = null;
        };
      } catch (e) {
        return null;
      }
    }















    const ZR_PICK_CSS = [

      '.zp-pk-mask{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.42);',
      'display:flex;align-items:flex-start;justify-content:center;padding-top:12vh;',
      'font-size:13px;line-height:1.5;}',

      '.zp-pk{width:min(520px,92vw);max-height:70vh;display:flex;flex-direction:column;gap:0;',
      'background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);',
      'border-radius:12px;box-shadow:var(--dsw-elevation-prominent,0 16px 48px rgba(0,0,0,.28));overflow:hidden;',
      'color:var(--dsw-alias-label-primary);}',



      '.zp-pk-in{width:100%;border:0;border-bottom:1px solid var(--dsw-alias-label-tertiary);',
      'background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);',
      'font:inherit;font-size:13px;padding:12px 14px;outline:none;}',
      '.zp-pk-in:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px;}',
      '.zp-pk-in::placeholder{color:var(--dsw-alias-label-tertiary);}',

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

      '.zp-pk-on{margin-left:auto;width:6px;height:6px;border-radius:999px;flex:0 0 auto;',
      'background:var(--dsw-alias-brand-primary);}',

      '.zp-pk-ft{padding:8px 12px;border-top:1px solid var(--dsw-alias-border-l1);',
      'font-size:11px;color:var(--dsw-alias-label-tertiary);display:flex;gap:12px;flex-wrap:wrap;}',
      '.zp-pk-ft-i{display:inline-flex;align-items:center;gap:4px;}',
      '.zp-pk-ft-t{margin-left:2px;}',
      '.zp-pk-kbd{display:inline-block;padding:0 4px;border:1px solid var(--dsw-alias-border-l2);',
      'border-radius:4px;font-size:11px;line-height:16px;}',
      '.zp-pk-empty{padding:18px 12px;text-align:center;font-size:12px;',
      'color:var(--dsw-alias-label-tertiary);}',
    ].join('');



    function QuickPick(props) {
      const { useState, useEffect, useRef, useMemo } = React;

      const [query, setQuery] = useState('');
      const [sel, setSel] = useState(0);
      const inputRef = useRef(null);
      const listRef = useRef(null);
      const panelRef = useRef(null);
      const closeRef = useRef(null);
      closeRef.current = props && props.onClose;

      useModalA11y(panelRef, closeRef, inputRef);



      const rows = useMemo(() => zrPickFilter(zrPickRows(readPref()), query), [query]);

      useEffect(() => {
        try { if (inputRef.current) inputRef.current.focus(); } catch (e) {              }
      }, []);


      useEffect(() => {
        try {
          const el = listRef.current;
          if (!el) return;
          const node = el.querySelector('[aria-selected="true"]');
          if (node && node.scrollIntoView) node.scrollIntoView({ block: 'nearest' });
        } catch (e) {              }
      }, [sel, query]);

      const commit = (row) => {
        if (!row) return;
        const patch = zrPickAction(row);
        if (!patch) return;

        try { writePref(patch); } catch (e) {              }






        if (patch.mode !== undefined) {
          try { writeHostMode(patch.mode); } catch (e) {              }
        }
        try { emitChange(); } catch (e) {              }
        try { if (props && props.onClose) props.onClose(); } catch (e) {              }
      };

      const onKeyDown = (ev) => {
        if (ev.key === 'Escape') {
          if (ev.isComposing) return;
          ev.preventDefault();
          try { if (props && props.onClose) props.onClose(); } catch (e) {              }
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

          if (ev.target !== ev.currentTarget) return;
          try { if (props && props.onClose) props.onClose(); } catch (e) {              }
        },
      }, h('div', {
        className: 'zp-pk',
        ref: panelRef,
        role: 'dialog',
        'aria-modal': 'true',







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


    function zrPickGroupLabel(group) {
      const key = {
        theme: 'pick.group.theme',
        custom: 'pick.group.custom',
        mode: 'panel.theme.modeRow',
        toggle: 'pick.group.toggle',
        font: 'panel.type.sizeRow',
      }[group];

      return typeof key === 'string' ? t(key) : '';
    }
















    function zrMountQuickPick(ctx, ReactLib) {
      const { createElement: h, useState, useEffect } = ReactLib;
      let disposed = false;



      let open = false;
      const subs = new Set();
      const notify = () => { subs.forEach((fn) => { try { fn(); } catch (e) {              } }); };
      const setOpen = (v) => {
        open = v === true;
        notify();
      };

      const toggle = () => setOpen(!open);


      function PickOverlay(props) {
        const [on, setOn] = useState(open);
        useEffect(() => {
          const fn = () => setOn(open);
          subs.add(fn);
          return () => { subs.delete(fn); };
        }, []);



        useEffect(() => {
          try { document.documentElement.setAttribute('data-zr-pick-mounted', '1'); } catch (e) {              }
        }, []);
        try {
          document.documentElement.setAttribute('data-zr-pick-open', on ? '1' : '0');
          document.documentElement.setAttribute('data-zr-pick-subs', String(subs.size));
        } catch (e) {              }
        if (!on) return null;
        return h(QuickPick, { onClose: () => setOpen(false) });
      }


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
      } catch (e) {                 }


      try {
        ctx.slots.inject('shell.overlay', () => {
          return ctx.slots.register({
            name: 'shell.overlay',
            id: 'dsh-zhuoer-theme-pick',
            order: 310,
            label: () => t('pick.title'),
          }, (props) => h(PickOverlay, props || {}));
        });
      } catch (e) {
        try { console.warn('[zhuoer-theme] quick pick failed to mount:', (e && e.message) || e); } catch (e2) {              }
      }













      let domBound = false;
      const onKey = (ev) => {
        try {
          if (!ev || ev.isComposing) return;
          const key = String(ev.key || '').toLowerCase();
          if (key !== ZR_PICK_KEY) return;

          const primary = ev.metaKey || ev.ctrlKey;
          if (!primary || !ev.shiftKey) return;
          if (ev.altKey) return;

          if (zrShortcutShouldYield(ev.target)) return;
          ev.preventDefault();
          ev.stopPropagation();
          toggle();
        } catch (e) {              }
      };
      const bindDom = () => {
        if (domBound) return;
        domBound = true;
        try { document.addEventListener('keydown', onKey, true); } catch (e) {              }
      };
      const unbindDom = () => {
        if (!domBound) return;
        domBound = false;
        try { document.removeEventListener('keydown', onKey, true); } catch (e) {              }
      };
      bindDom();


      let disposeShortcut = null;
      try {
        disposeShortcut = zrRegisterQuickPickShortcut(ctx, toggle, (ok) => {
          if (ok) unbindDom();
        });
      } catch (e) {                        }

      return () => {
        disposed = true;
        unbindDom();
        try { if (disposeShortcut) disposeShortcut(); } catch (e) {              }
        try { subs.clear(); } catch (e) {              }
      };
    }






    function zrPkgAssetUrl(key) {
      const emitted = ZR_ASSET_MANIFEST[key];
      return emitted ? ZR_PKG_ASSET_BASE + emitted : '';
    }
    const BG_SOFT = {"absolutely":zrPkgAssetUrl('bg/bg-soft-absolutely.webp'),"knot":zrPkgAssetUrl('bg/bg-soft-knot.webp'),"beacon":zrPkgAssetUrl('bg/bg-soft-beacon.webp'),"zhuoer":zrPkgAssetUrl('bg/bg-soft-zhuoer.webp'),"crt":zrPkgAssetUrl('bg/bg-soft-crt.webp'),"dash":zrPkgAssetUrl('bg/bg-soft-dash.svg'),"manuscript":zrPkgAssetUrl('bg/bg-soft-manuscript.webp'),"miami":zrPkgAssetUrl('bg/bg-soft-miami.webp'),"phosphor":zrPkgAssetUrl('bg/bg-soft-phosphor.webp'),"rose":zrPkgAssetUrl('bg/bg-soft-rose.webp'),"tide":zrPkgAssetUrl('bg/bg-soft-tide.webp'),"vintage-paper":zrPkgAssetUrl('bg/bg-soft-vintage-paper.webp')};;
    const BG = {"zhuoer":zrPkgAssetUrl('bg/bg-zhuoer.webp'),"knot":zrPkgAssetUrl('bg/bg-knot.webp'),"dash":zrPkgAssetUrl('bg/bg-dash.svg'),"absolutely":zrPkgAssetUrl('bg/bg-absolutely.webp'),"tide":zrPkgAssetUrl('bg/bg-tide.webp'),"beacon":zrPkgAssetUrl('bg/bg-beacon.webp'),"phosphor":zrPkgAssetUrl('bg/bg-phosphor.webp'),"crt":zrPkgAssetUrl('bg/bg-crt.webp'),"manuscript":zrPkgAssetUrl('bg/bg-manuscript.webp'),"rose":zrPkgAssetUrl('bg/bg-rose.webp'),"miami":zrPkgAssetUrl('bg/bg-miami.webp'),"vintage-paper":zrPkgAssetUrl('bg/bg-vintage-paper.webp')};;

    function ensureStyleById(id) {
      let el = document.getElementById(id);
      if (!el) {
        el = document.createElement('style');
        el.id = id;
      }
      (document.head || document.documentElement).appendChild(el);
      return el;
    }

    function ensureStyle() {
      let el = document.getElementById(STYLE_ID);
      if (!el) {
        el = document.createElement('style');
        el.id = STYLE_ID;
      }



      (document.head || document.documentElement).appendChild(el);
      return el;
    }



    let liveScheme = 'dark';




let ZR_SCALE = 1;

let HOST_TEXT_STATS = null;

let lateProbeTimer = 0;


let zrSkinDispose = null;
let zrSkinObs = null;
let zrSkinT = 0;

let zrBgProbedUrl = '';




let zrExtraSheet = null;
let zrExtraCached = '';
const ZR_SHEET_MARK = 'zhuoer-extra-v1';
function findZrExtraSheet() {
  try {
    const list = document.adoptedStyleSheets || [];
    for (let i = 0; i < list.length; i++) {
      if (list[i] && list[i].__zrMark === ZR_SHEET_MARK) return list[i];
    }
  } catch (e) {              }
  return null;
}



    let themeRef = null;





    let zrBootColorsKey = '';
    function zrReportBootColors(pref) {
      try {



        const themeId = String(pref.theme || 'zhuoer');


        const key = themeId + '|' + (pref.mode || 'auto') + '|' + (pref.accent || '');
        if (key === zrBootColorsKey) return;
        const light = tokensForPref(pref, 'light')['--dsw-alias-bg-base'];
        const dark = tokensForPref(pref, 'dark')['--dsw-alias-bg-base'];
        const hexOk = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
        if (!hexOk(light) || !hexOk(dark)) return;
        zrBootColorsKey = key;
        fetch('/dsh-zhuoer-theme/api/boot-colors', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-zhuoer-client': '1' },
          body: JSON.stringify({
            light: String(light).toLowerCase(),
            dark: String(dark).toLowerCase(),


            mode: pref.mode === 'light' || pref.mode === 'dark' ? pref.mode : 'auto',
            theme: String(themeId).slice(0, 40),
            at: new Date().toISOString(),
          }),
        }).catch(function () {              });
      } catch (e) {              }
    }










    let zrIso = { fails: 0, offline: false, tries: 0 };
    let zrConflictState = null;
    let zrConflictRaf = 0;


    function zrConflictOf(key, wrote, read) {
      const w = String(wrote == null ? '' : wrote).trim().toLowerCase();
      const r = String(read == null ? '' : read).trim().toLowerCase();
      if (!w || !r) return { key: key, wrote: w, read: r, conflict: false, reason: 'unknown' };
      return { key: key, wrote: w, read: r, conflict: w !== r, reason: w === r ? 'ok' : 'overridden' };
    }
    function zrReadVar(name) {
      try { return String(getComputedStyle(document.documentElement).getPropertyValue(name) || '').trim(); } catch (e) { return ''; }
    }

    function scheduleConflictProbe(tokens) {
      const key = '--dsw-alias-label-primary';
      const wrote = tokens && tokens[key];
      if (!wrote || zrConflictRaf) return;
      zrConflictRaf = window.requestAnimationFrame(function () {
        const a = zrReadVar(key);
        window.requestAnimationFrame(function () {
          const b = zrReadVar(key);
          zrConflictRaf = 0;
          if (a !== b) return;
          const st = zrConflictOf(key, wrote, b);
          st.at = Date.now();
          zrConflictState = st;
          if (st.conflict) { try { report({ phase: 'theme-conflict', key: st.key, wrote: st.wrote, read: st.read }); } catch (e) {              } }
        });
      });
    }
    let previewPending = null;
    let previewRaf = 0;
    function schedulePreview(spec) {
      previewPending = spec;
      if (previewRaf) return;
      previewRaf = window.requestAnimationFrame(function () {
        previewRaf = 0;
        const s = previewPending;
        previewPending = null;

        try { applyTokens(themeRef, s); } catch (e) { try { console.warn('[zhuoer-theme] preview apply failed:', e && e.message); } catch (e2) {              } }
      });
    }




    function applySurfaceFills(tokens) {
      const text = tokens['--dsw-alias-label-primary'] || tokens['--dsw-alias-brand-primary'];
      const base = tokens['--dsw-alias-bg-base'];
      const toRgb = function (c) {
        const m = String(c || '').trim().match(/^#([0-9a-f]{6})$/i);
        if (!m) return null;
        return [0, 2, 4].map(function (i) { return parseInt(m[1].slice(i, i + 2), 16); });
      };
      const hex = function (arr) {
        return '#' + arr.map(function (v) {
          return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
        }).join('');
      };
      const T = toRgb(text), B = toRgb(base);
      if (!T || !B) return;



      tokens['--dsw-specific-sidebar-fill'] = hex(T.map(function (v, i) { return v * 0.04 + B[i] * 0.96; }));



      tokens['--zr-topbar-fill'] = hex(T.map(function (v, i) { return v * 0.10 + B[i] * 0.90; }));
      tokens['--zr-frame-fill'] = hex(T.map(function (v, i) { return v * 0.10 + B[i] * 0.90; }));
      tokens['--zr-btn-fill-base'] = hex(T.map(function (v, i) { return v * 0.05 + B[i] * 0.95; }));
      tokens['--zr-rail-fill'] = hex(B.map(function (v) { return v * 0.82; }));
    }




    function applyElevations(tokens, effTheme, scheme) {
      const sh = SHADOWS[effTheme];
      if (!sh) return;
      const k = SHADOW_STRENGTH[scheme] || SHADOW_STRENGTH.dark;
      tokens['--dsw-elevation-soft'] = scaleShadow(sh.sm, k);
      tokens['--dsw-elevation-panel'] = scaleShadow(sh.lg, k);
      tokens['--dsw-elevation-prominent'] = scaleShadow(sh.xl, k);
      tokens['--dsw-shadow-lv3'] = scaleShadow(sh.lg, k);
    }








    function importantDecls(tokens) {
      const dropped = [];
      const decls = [];
      Object.keys(tokens || {}).forEach((k) => {
        const v = tokens[k];
        const s = typeof v === 'string' ? v : (typeof v === 'number' && isFinite(v) ? String(v) : '');
        if (!s || !/^--[A-Za-z0-9-]+$/.test(k) || /[\x7b\x7d\x3b]/.test(s)) { dropped.push(k); return; }
        decls.push(k + ':' + s + ' !important;');
      });
      if (dropped.length) {


        try { console.warn('[zhuoer-theme] dropped ' + dropped.length + ' declaration(s) with structural chars: ' + dropped.slice(0, 5).join(',')); } catch (e) {              }
      }
      return decls.join('');
    }





function extraCssFor() {


  const menuFix =
    '[role="menu"]:not(.dsh-pet-menu):not([class*="zp-"]),' +
    '[class*="_menu"]:not(.dsh-pet-menu):not([class*="zp-"]),' +
    '[class*="-menu"]:not(.dsh-pet-menu):not([class*="zp-"]):not([class*="dsh-pet"])' +
    '{background-color:var(--dsw-specific-menu) !important;}';
























  const selRow = 'html [class*="sessionRow"]:is([class*="selected"],[aria-selected="true"])';
  const selBar = 'inset 3px 0 0 0 var(--dsw-alias-brand-primary,currentColor)';
  const selRowCss =
    selRow + '{box-shadow:' + selBar + ',inset 0 0 0 100px rgba(127,127,127,.18);'
    + 'box-shadow:' + selBar + ',inset 0 0 0 100px color-mix(in srgb,var(--dsw-alias-brand-primary) 28%,transparent);}'
    + selRow + ' [class*="title"]{font-weight:600;}';
  return menuFix + selRowCss +
    ' [class*="_markdown"] :not(pre) > code{background:var(--dsw-alias-markdown-inline-code) !important;}' +
    ' [class*="_markdown"] .md-code-block{background:var(--dsw-alias-markdown-code-block) !important;}' +
    ' [class*="_markdown"] pre{background:transparent !important;}';
}





















function zrSidebarFontCss(prefixMap, uiTail) {
  if (!uiTail || !prefixMap || !Object.keys(prefixMap).length) return '';


  const stack = 'var(--dsh-font-family-text,var(--zr-font-sidebar,var(--zr-font-ui,'
    + uiTail + '))), ' + uiTail;
  let body = 'font-family:var(--zr-font-sidebar-stack);'
    + '--zr-font-sidebar-stack:' + stack + ';';
  Object.keys(prefixMap).forEach((k) => {
    body += k + ':' + prefixMap[k] + 'var(--zr-font-sidebar-stack);';
  });

  return 'html :is([class*="sidebarCol"],div:has(> [data-slot="sidebar"])){' + body + '}';
}






function zrBrandSizeFor(ratio) {
  return (typeof ratio === 'number' && isFinite(ratio) && ratio >= 4) ? '100% auto' : 'contain';
}


let zrBrandMeasuredSrc = '';
function zrMeasureBrandSize(pref) {
  try {
    if (!pref || !pref.brandLogo) return;
    const src = pref.brandImage || BRAND_LOGO;
    if (!src || src === zrBrandMeasuredSrc) return;
    zrBrandMeasuredSrc = src;
    const img = new Image();
    img.onload = function () {
      try {
        document.documentElement.style.setProperty(
          '--zr-brand-size',
          zrBrandSizeFor(img.naturalWidth / Math.max(1, img.naturalHeight)),
        );
      } catch (e) {              }
    };
    img.src = src;
  } catch (e) {              }
}

function brandCssFor(pref) {
  const src = pref.brandLogo ? (pref.brandImage || BRAND_LOGO) : '';
  if (!src) return '';






  return 'html [data-slot="sidebar.brand.mark"] svg{display:none;}'
    + 'html svg:has(#dsh-wordmark-badge-clip)>*{opacity:0 !important;}'
    + 'html svg:has(#dsh-wordmark-badge-clip){background-image:url("' + cssUrl(src) + '") !important;'
    + 'background-size:var(--zr-brand-size,contain) !important;background-position:left center !important;'
    + 'background-repeat:no-repeat !important;}';
}








const PHOTO_CONTRAST_TARGET = 4.5;


const PHOTO_ALLOWED_FRACTION = 0.12;
const PHOTO_WORST_FLOOR = 3.0;
const PHOTO_CAP_MAX = 0.7;
const photoCapCache = new Map();

let ZR_CAP_INFO = null;

let currentPhotoCap = PHOTO_CAP_MAX;
let zrReapply = null;





function zrSolvePhotoCap(pixels, textHex, baseHex) {
  const textLum = zrHexLum(textHex);
  const b = parseHexColor(baseHex);
  if (textLum === null || !b) return PHOTO_CAP_MAX;


  const count = Math.floor(pixels.length / 4);
  const budget = Math.floor(count * PHOTO_ALLOWED_FRACTION);
  let firstFail = null;
  for (let a = PHOTO_CAP_MAX; a >= 0.049; a -= 0.01) {
    let worst = Infinity;
    let below = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const l = 0.2126 * zrLin(a * pixels[i] + (1 - a) * b[0])
        + 0.7152 * zrLin(a * pixels[i + 1] + (1 - a) * b[1])
        + 0.0722 * zrLin(a * pixels[i + 2] + (1 - a) * b[2]);
      const c = zrRatio(textLum, l);
      if (c < worst) worst = c;
      if (c < PHOTO_CONTRAST_TARGET) {
        below++;
        if (below > budget) break;
      }
      if (worst < PHOTO_WORST_FLOOR) break;
    }
    if (worst >= PHOTO_WORST_FLOOR && below <= budget) {

      ZR_CAP_INFO = {
        cap: +a.toFixed(2), worst: +worst.toFixed(2), below, count, budget,
        next: firstFail,
      };
      return +a.toFixed(2);
    }
    firstFail = { a: +a.toFixed(2), worst: +(worst === Infinity ? 0 : worst).toFixed(2), below, brokeBy: worst < PHOTO_WORST_FLOOR ? 'floor' : 'budget' };
  }
  ZR_CAP_INFO = { cap: 0.05, worst: 0, below: 0, count, budget, next: firstFail };
  return 0.05;
}

function zrPhotoCapFor(url, textHex, baseHex, kind) {
  if (!url || kind === 'texture') return PHOTO_CAP_MAX;



  const key = zrHashKey(url) + '|' + textHex + '|' + baseHex;
  if (photoCapCache.has(key)) return photoCapCache.get(key);
  zrCachePut(photoCapCache, key, PHOTO_CAP_MAX);
  try {
    const img = new Image();
    img.onload = function () {
      let cap = PHOTO_CAP_MAX;
      try {
        const S = 64;
        const cv = document.createElement('canvas');
        cv.width = S; cv.height = S;
        const cx = cv.getContext('2d', { willReadFrequently: true });
        cx.drawImage(img, 0, 0, S, S);
        cap = zrSolvePhotoCap(cx.getImageData(0, 0, S, S).data, textHex, baseHex);
      } catch (e) { cap = PHOTO_CAP_MAX; }
      const changed = Math.abs(cap - photoCapCache.get(key)) >= 0.01;
      zrCachePut(photoCapCache, key, cap);
      if (changed && typeof zrReapply === 'function') { try { zrReapply(); } catch (e) {              } }
    };
    img.onerror = function () { zrCachePut(photoCapCache, key, PHOTO_CAP_MAX); };
    img.src = url;
  } catch (e) {              }
  return PHOTO_CAP_MAX;
}





















const GLASS_BLUR_PX = 3;

















const GLASS_FLOOR_FALLBACK = 0.45;
const GLASS_FLOOR_TEXTURE = 0.30;
const glassFloorCache = new Map();




















function zrGlassBaseAlpha(glass, floor, vis) {
  const g = Math.max(0, Math.min(100, typeof glass === 'number' ? glass : 0)) / 100;
  const f = Math.max(0, Math.min(1, typeof floor === 'number' ? floor : 0));
  const v = (typeof vis === 'number') ? Math.max(0, Math.min(1, vis)) : 1;
  return +(1 - g * (1 - f) * v).toFixed(3);
}
function zrGlassKeepRatio(glass, floor, vis) {
  return +(1 - zrGlassBaseAlpha(glass, floor, vis)).toFixed(4);
}



function zrFoldVisAlpha(alpha, vis) {
  const a = Math.max(0, Math.min(1, typeof alpha === 'number' ? alpha : 0));
  const v = (typeof vis === 'number') ? Math.max(0, Math.min(1, vis)) : 1;
  return +(1 - (1 - a) * v).toFixed(3);
}








function zrKindForDataUrl(url) {
  return (typeof url === 'string' && url.indexOf('data:image/svg') === 0) ? 'texture' : 'photo';
}








function zrKindWithHeal(declared, url, mime) {
  if (declared === 'texture') return 'texture';
  if (mime) return String(mime).indexOf('image/svg') === 0 ? 'texture' : 'photo';
  return zrKindForDataUrl(url) === 'texture' ? 'texture' : 'photo';
}



function zrMainKeepRatio(vis, capMax) {
  return +(Math.max(0, Math.min(1, typeof vis === 'number' ? vis : 0))
    * Math.max(0, Math.min(1, typeof capMax === 'number' ? capMax : 0))).toFixed(4);
}

function zrSolveGlassFloor(pixels, iw, ih, textHex, baseHex) {
  const textLum = zrHexLum(textHex);
  const b = parseHexColor(baseHex);
  if (textLum === null || !b) return GLASS_FLOOR_FALLBACK;

  const S = 64;
  const vw = (typeof window !== 'undefined' && window.innerWidth) || 1264;
  const vh = (typeof window !== 'undefined' && window.innerHeight) || 771;
  const sidebarPx = Math.min(vw, 280);
  const scale = Math.max(vw / iw, vh / ih);
  const dw = iw * scale;
  const dx = (vw - dw) / 2;
  const x0 = Math.max(0, (0 - dx) / scale);
  const x1 = Math.min(iw, (sidebarPx - dx) / scale);
  const c0 = Math.max(0, Math.floor(x0 / iw * S));
  const c1 = Math.min(S, Math.max(c0 + 1, Math.ceil(x1 / iw * S)));

  for (let a = PHOTO_CAP_MAX; a >= 0.049; a -= 0.01) {
    let worst = Infinity;
    for (let y = 0; y < S; y++) {
      for (let x = c0; x < c1; x++) {
        const i = (y * S + x) * 4;
        const l = 0.2126 * zrLin(a * pixels[i] + (1 - a) * b[0])
          + 0.7152 * zrLin(a * pixels[i + 1] + (1 - a) * b[1])
          + 0.0722 * zrLin(a * pixels[i + 2] + (1 - a) * b[2]);
        const c = zrRatio(textLum, l);
        if (c < worst) worst = c;
        if (worst < PHOTO_CONTRAST_TARGET) break;
      }
      if (worst < PHOTO_CONTRAST_TARGET) break;
    }
    if (worst >= PHOTO_CONTRAST_TARGET) return +(1 - a).toFixed(2);
  }
  return 0.95;
}







function zrProbeBgFit(url) {
  try {
    if (!url) { document.documentElement.removeAttribute('data-zr-bg-fit'); return; }
    const mark = String(url).slice(-64);
    const prev = document.documentElement.getAttribute('data-zr-bg-fit');
    if (prev) {
      try { if (JSON.parse(prev).mark === mark) return; } catch (e) {               }
    }
    const img = new Image();
    img.onload = function () {
      try {
        const col = document.querySelector('[class*="_centerCol"]');
        const boxW = col ? Math.round(col.getBoundingClientRect().width) : 0;
        const winW = Math.round(window.innerWidth || 0);
        const natW = img.naturalWidth || img.width || 0;
        const boxScale = (natW && boxW) ? +(boxW / natW).toFixed(2) : null;
        const winScale = (natW && winW) ? +(winW / natW).toFixed(2) : null;
        document.documentElement.setAttribute('data-zr-bg-fit', JSON.stringify({
          mark: mark, natW: natW, natH: img.naturalHeight || 0,
          boxW: boxW, winW: winW, boxScale: boxScale, winScale: winScale,
          warn: (boxScale !== null && boxScale > 1) ? 'source narrower than container: cover upscales (may look soft)' : '',
        }));
      } catch (e) {              }
    };
    img.onerror = function () {
      try {
        document.documentElement.setAttribute('data-zr-bg-fit', JSON.stringify({ mark: mark, error: 'load-failed' }));
      } catch (e) {              }
    };
    img.src = url;
  } catch (e) {              }
}

function zrGlassFloorFor(url, textHex, baseHex, kind) {


  if (kind === 'texture') return GLASS_FLOOR_TEXTURE;
  const key = zrHashKey(url) + '|glass';
  if (glassFloorCache.has(key)) return glassFloorCache.get(key);
  zrCachePut(glassFloorCache, key, GLASS_FLOOR_FALLBACK);
  try {
    const img = new Image();
    img.onload = function () {
      let floor = GLASS_FLOOR_FALLBACK;
      try {
        const S = 64;
        const cv = document.createElement('canvas');
        cv.width = S; cv.height = S;
        const cx = cv.getContext('2d', { willReadFrequently: true });
        cx.drawImage(img, 0, 0, S, S);



        floor = zrSolveGlassFloor(cx.getImageData(0, 0, S, S).data, img.naturalWidth || 1600, img.naturalHeight || 1000, textHex, baseHex);
      } catch (e) { floor = GLASS_FLOOR_FALLBACK; }
      const changed = Math.abs(floor - (glassFloorCache.get(key) || 0)) >= 0.01;
      zrCachePut(glassFloorCache, key, floor);
      if (changed && typeof zrReapply === 'function') { try { zrReapply(); } catch (e) {              } }
    };
    img.onerror = function () { zrCachePut(glassFloorCache, key, GLASS_FLOOR_FALLBACK); };
    img.src = url;
  } catch (e) {              }
  return GLASS_FLOOR_FALLBACK;
}


const ZR_MDC = 'html body [class*="_markdown"]';










function zrPickBgUrl(o) {
  const scheme = o.scheme === 'light' ? 'light' : 'dark';
  const kind = o.kind === 'texture' ? 'texture' : 'photo';
  const kindLight = o.kindLight === 'texture' ? 'texture' : (o.kindLight === 'photo' ? 'photo' : '');
  const darkUrl = o.darkUrl || '';
  const lightUrl = o.lightUrl || '';

  const lightKind = kindLight || (kind === 'texture' ? 'texture' : '');
  const usableLight = (lightKind && lightUrl) ? { url: lightUrl, kind: lightKind } : null;
  if (scheme === 'light') {
    if (usableLight) return { url: usableLight.url, kind: usableLight.kind, invert: false };
    if (darkUrl) {

      return { url: darkUrl, kind: kind, invert: kind === 'texture' };
    }
    if (lightUrl) return { url: lightUrl, kind: lightKind || 'photo', invert: false };
    return { url: '', kind: kind, invert: false };
  }
  if (darkUrl) return { url: darkUrl, kind: kind, invert: false };
  if (usableLight) return { url: usableLight.url, kind: usableLight.kind, invert: false };
  if (lightUrl) return { url: lightUrl, kind: lightKind || 'photo', invert: lightKind === 'texture' };
  return { url: '', kind: kind, invert: false };
}

function bgCssFor(o) {  const bgUrl = o.bgUrl;
  if (!bgUrl) return '';
  const bgOpacity = o.bgOpacity;
  const bgStyle = o.bgStyle;
  const tokens = o.tokens;

  const vis = Math.max(0, Math.min(100, bgOpacity)) / 100;











  const isImageBg = !!o.bgIsImage;









  const isTexture = o.bgKind === 'texture';


  const baseRgbEarly = parseHexColor(tokens['--dsw-alias-bg-base']) || [0, 0, 0];
  const zrSeatGrad = (function () {
    const ts = [0, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 1];
    const parts = [];
    for (let i = 0; i < ts.length; i++) {
      const a = (0.95 * ts[i] * ts[i]).toFixed(3);
      parts.push('rgba(' + baseRgbEarly[0] + ',' + baseRgbEarly[1] + ',' + baseRgbEarly[2] + ',' + a + ') ' + Math.round(ts[i] * 100) + '%');
    }
    return 'linear-gradient(180deg,' + parts.join(',') + ')';
  })();
  const zrSeatCss = 'html[data-zr-state="session"] [data-composer-seat]{background-image:' + zrSeatGrad + ' !important;}'
    + 'html[data-zr-state="empty"] [data-composer-seat]{background-image:none !important;}';
  const blendMode = o.scheme === 'light' ? 'normal' : 'lighten';
  const blendCss = (isImageBg && isTexture && blendMode !== 'normal') ? ('mix-blend-mode:' + blendMode + ' !important;') : '';

  const invertCss = (o.bgInvert && isTexture) ? 'filter:invert(1);' : '';

  const capMax = (typeof o.photoCap === 'number') ? Math.min(PHOTO_CAP_MAX, o.photoCap) : PHOTO_CAP_MAX;
  const imgOpacity = +(vis * capMax).toFixed(3);
















  const isEmpty = o.empty === true;
  const seatTop = (typeof o.seatPx === 'number' && o.seatPx > 60) ? Math.round(o.seatPx) : 190;
  const ZR_FADE_TO = 8;
  const ZR_FADE_FROM = seatTop + 40;
  const zrMaskFor = function (mul) {
    const span = ZR_FADE_FROM - ZR_FADE_TO;
    const ts = [0, 0.18, 0.36, 0.54, 0.7, 0.84, 0.94, 1];
    const parts = [];
    for (let i = 0; i < ts.length; i++) {
      const s = 3 * ts[i] * ts[i] - 2 * ts[i] * ts[i] * ts[i];
      const a = (1 - s) * mul;
      const d = Math.round(ZR_FADE_FROM - span * ts[i]);
      parts.push('rgba(0,0,0,' + (Math.round(a * 1000) / 1000) + ') calc(100% - ' + d + 'px)');
    }
    return 'linear-gradient(180deg,#000 0%,' + parts.join(',') + ')';
  };
  const maskVal = bgStyle === 'fade' ? zrMaskFor(0.55) : 'none';
  const fadeMask = maskVal === 'none' ? '' : ('-webkit-mask-image:' + maskVal + ' !important;mask-image:' + maskVal + ' !important;');
  const mainSel = ':is([class*="_centerCol"],[class*="_mainPanel"],div:has(> [data-slot="main"]))';




  const hiddenInEmpty = function (sel) {
    return 'html[data-zr-state="empty"][data-zr-bg-empty="0"] ' + sel + '::before,'
      + 'html[data-zr-state="session"][data-zr-bg-session="0"] ' + sel + '::before{display:none !important;}';
  };









  const innerSel = mainSel + ':not(:has(' + mainSel + '))';









  const liveLow = isTexture ? 0.3 : 0.9;
  const photoDecl = 'content:"" !important;' + blendCss + 'position:absolute !important;inset:0 !important;background-image:url("' + cssUrl(bgUrl) + '") !important;background-size:cover !important;background-position:50% 50% !important;background-repeat:no-repeat !important;--zr-live-base:' + imgOpacity + ';--zr-live-amp-low:' + liveLow + ';opacity:calc(var(--zr-live-base,0) * var(--zr-live-amp,1) * (1 - var(--zr-live-press,0))) !important;' + invertCss + fadeMask + 'pointer-events:none !important;z-index:0 !important;';
  const mainRules = function (sel) {
    return sel + '{background-color:var(--dsw-alias-bg-base) !important;background-image:none !important;position:relative !important;isolation:isolate !important;}'
      + innerSel + '::before{' + photoDecl + '}'
      + sel + ' [class*="_root"]{background-color:transparent !important;}'
      + zrSeatCss



      + 'html[data-zr-live="run"] ' + innerSel + '::before{animation:zr-live-breathe 4.2s ease-in-out infinite alternate;}'


      + 'html[data-zr-live="run"][data-zr-attn]:not([data-zr-attn="run"]) ' + innerSel + '::before{animation:none;}'
      + hiddenInEmpty(sel);
  };
  const glass = (typeof o.glass === 'number') ? Math.max(0, Math.min(100, o.glass)) : 0;
  if (glass <= 0) return mainRules(mainSel);











  if (!bgUrl) return mainRules(mainSel);








  const sideSel = ':is([class*="sidebarCol" i],[class*="sidebarSurface" i])';
  const floor = (typeof o.glassFloor === 'number') ? Math.min(0.9, Math.max(0.05, o.glassFloor)) : GLASS_FLOOR_FALLBACK;



  const glassAlpha = zrGlassBaseAlpha(glass, floor, vis);
  const baseRgb = parseHexColor(tokens['--dsw-alias-bg-base']) || [0, 0, 0];

























  const sideMinAlpha = o.scheme === 'light' ? 0.45 : 0.12;
  const paneAlpha = +Math.max(sideMinAlpha, Math.min(1, 1 - (glass / 100) * vis * 1.35)).toFixed(3);











  const rightAlpha = paneAlpha;







  const appFrame = '[class*="_frame"]:has(> [class*="sidebarCol" i])';



  const layer1Rgb = parseHexColor(tokens['--dsw-alias-bg-layer-1']);
  const layer2Rgb = parseHexColor(tokens['--dsw-alias-bg-layer-2']);
  const layer1Alpha = +(1 - (1 - glassAlpha) * 0.55).toFixed(3);
  const layer2Alpha = +(1 - (1 - glassAlpha) * 0.35).toFixed(3);

  const cardAlpha = +Math.max(0.35, 1 - (1 - glassAlpha) * 1.15).toFixed(3);

  const smallAlpha = +Math.max(0.55, 1 - (1 - glassAlpha) * 0.40).toFixed(3);

  const hoverRgb = parseHexColor(tokens['--dsw-alias-interactive-bg-hover']);
  const activeRgb = parseHexColor(tokens['--dsw-alias-interactive-bg-active']);
  const hoverCss = (hoverRgb && activeRgb)
    ? '--dsw-alias-interactive-bg-hover:rgba(' + hoverRgb[0] + ',' + hoverRgb[1] + ',' + hoverRgb[2] + ',' + smallAlpha + ') !important;'
      + '--dsw-alias-interactive-bg-active:rgba(' + activeRgb[0] + ',' + activeRgb[1] + ',' + activeRgb[2] + ',' + smallAlpha + ') !important;'
    : '';












  const attach = 'fixed';










  const zebraAlpha = +Math.max(0.25, 1 - (1 - glassAlpha) * 1.60).toFixed(3);






  const thAlpha = +Math.max(0.45, 1 - (1 - glassAlpha) * 1.20).toFixed(3);



  const brandRgb = parseHexColor(tokens['--dsw-alias-brand-primary']) || [209, 60, 60];
  const surfRuleTinted = function (sel, alpha, tintAlpha) {
    const a = (typeof alpha === 'number') ? alpha : cardAlpha;
    const tint = 'rgba(' + (layer2Rgb ? layer2Rgb.join(',') : '0,0,0') + ',' + a + ')';
    const brand = 'rgba(' + brandRgb[0] + ',' + brandRgb[1] + ',' + brandRgb[2] + ',' + tintAlpha + ')';
    return 'html ' + sel + '{background-color:transparent !important;'
      + 'background-image:linear-gradient(' + brand + ',' + brand + '),'
      + 'linear-gradient(' + tint + ',' + tint + '),url("' + cssUrl(bgUrl) + '") !important;'
      + 'background-attachment:' + attach + ',' + attach + ',' + attach + ' !important;background-size:cover,cover,cover !important;'
      + 'background-position:50% 50%,50% 50%,50% 50% !important;background-repeat:no-repeat,no-repeat,no-repeat !important;}';
  };
  const surfRule = function (sel, alpha) {
    const a = (typeof alpha === 'number') ? alpha : cardAlpha;
    const tint = 'rgba(' + (layer2Rgb ? layer2Rgb.join(',') : '0,0,0') + ',' + a + ')';
    return 'html ' + sel + '{background-color:transparent !important;'
      + 'background-image:linear-gradient(' + tint + ',' + tint + '),url("' + cssUrl(bgUrl) + '") !important;'
      + 'background-attachment:' + attach + ',' + attach + ' !important;background-size:cover,cover !important;'
      + 'background-position:50% 50%,50% 50% !important;background-repeat:no-repeat,no-repeat !important;}';
  };
  const surfacesCss = (layer1Rgb && layer2Rgb)



    ? 'html,html body,html body[style*="--dsw-alias-"]{'
      + '--dsw-alias-bg-layer-1:rgba(' + layer1Rgb[0] + ',' + layer1Rgb[1] + ',' + layer1Rgb[2] + ',' + layer1Alpha + ') !important;'
      + '--dsw-alias-bg-layer-2:rgba(' + layer2Rgb[0] + ',' + layer2Rgb[1] + ',' + layer2Rgb[2] + ',' + layer2Alpha + ') !important;'
      + hoverCss + '}'















      + surfRule('[class*="_card"]:not([data-composer-seat] *):not([role="dialog"] *):not([class*="_overlay"] *):not([data-dsh-boot] *)')






      + surfRule('[class*="_bubble"]:not([role="tooltip"])')
      + surfRule('[class*="bannerWrap"]')



      + surfRule('[data-code-block-banner="true"]')






      + surfRule('[class*="_card"] [class*="_header"]:not([role="dialog"] *):not([class*="_overlay"] *):not([data-dsh-boot] *)')





      + surfRule('[class*="_card"] > :first-child:not([role="dialog"] *):not([class*="_overlay"] *):not([data-dsh-boot] *)')











      + surfRule('[class*="_indicator"]', smallAlpha)


      + surfRuleTinted('[class*="_tabs"] [aria-selected="true"]', smallAlpha, 0.16)
      + surfRule('[class*="_tabs"] button:hover', smallAlpha)



      + surfRule('[class*="shell-tabs-wrap"]', smallAlpha)
      + surfRule('[class*="shell-segmented"]', smallAlpha)




      + surfRule('[class*="shell-tabs-wrap"] [class*="_tabs"]', smallAlpha)



      + ZR_MDC + ' thead th{background-color:transparent !important;'
        + 'background-image:linear-gradient(' + 'rgba(' + layer1Rgb.join(',') + ',' + thAlpha + ')' + ',' + 'rgba(' + layer1Rgb.join(',') + ',' + thAlpha + ')' + '),url("' + cssUrl(bgUrl) + '") !important;'
        + 'background-attachment:' + attach + ',' + attach + ' !important;background-size:cover,cover !important;'
        + 'background-position:50% 50%,50% 50% !important;background-repeat:no-repeat,no-repeat !important;}'
      + ZR_MDC + ' tbody tr:nth-child(even){background-color:transparent !important;'
        + 'background-image:linear-gradient(' + 'rgba(' + layer1Rgb.join(',') + ',' + zebraAlpha + ')' + ',' + 'rgba(' + layer1Rgb.join(',') + ',' + zebraAlpha + ')' + '),url("' + cssUrl(bgUrl) + '") !important;'
        + 'background-attachment:' + attach + ',' + attach + ' !important;background-size:cover,cover !important;'
        + 'background-position:50% 50%,50% 50% !important;background-repeat:no-repeat,no-repeat !important;}'


      + surfRule('[class*="_newSession"]', smallAlpha)

      + surfRule(':is([class*="sessionRow"]:hover, [class*="sessionRow"][class*="selected"])', smallAlpha)

























      + 'html [data-rightbar-col] :is([class*="_pane "],[class$="_pane"]):not([class*="_paneBody"]),'
      + 'html [data-rightbar-col] [class*="_emptyTabHost"]{background-color:rgba(' + baseRgb.join(',') + ',' + rightAlpha + ') !important;'
      + 'max-width:100%;min-width:0;}'






    : '';






















  const glassBlur = 'blur(' + GLASS_BLUR_PX + 'px) saturate(110%)';








  const frostOn = (o.bgIsImage === true && isTexture !== true && vis > 0 && paneAlpha < 0.999);
  const sideGlass = frostOn
    ? 'html ' + sideSel + '{position:relative;}'
      + 'html ' + sideSel + '::before{content:"";position:absolute;inset:0;'
      + 'pointer-events:none;z-index:0;'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
      + 'html ' + sideSel + '> :not([data-slot]),'
      + 'html ' + sideSel + '> [data-slot] > *{position:relative;}'
    : '';






  const rightGlass = frostOn



    ? 'html [data-rightbar-col] :is([class*="_pane "],[class$="_pane"]):not([class*="_paneBody"]){position:relative;min-height:100%;}'
      + 'html [data-rightbar-col] :is([class*="_pane "],[class$="_pane"]):not([class*="_paneBody"])::before{content:"";position:absolute;inset:0;'
      + 'pointer-events:none;z-index:0;'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
      + 'html [data-rightbar-col] :is([class*="_pane "],[class$="_pane"]):not([class*="_paneBody"]) > *{position:relative;}'










      + 'html [data-rightbar-col] [data-sidebar-right-guide]{position:relative;'
      + 'background-color:transparent !important;}'









      + (layer1Rgb ? 'html [data-rightbar-col] [data-sidebar-right-guide] [class*="_entry"]{'
        + 'background-color:rgba(' + layer1Rgb.join(',') + ',0.92) !important;}' : '')
      + 'html [data-rightbar-col] [data-sidebar-right-guide]::before{content:"";position:absolute;inset:0;'
      + 'pointer-events:none;z-index:0;'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
      + 'html [data-rightbar-col] [data-sidebar-right-guide] > *{position:relative;}'
    : '';







  const COMPOSER_SEL = '[data-composer-card]';
  const composerGlass = frostOn
    ? 'html ' + COMPOSER_SEL + '{position:relative;isolation:isolate;'
      + 'background-color:rgba(' + baseRgb.join(',') + ',0.66) !important;}'
      + 'html ' + COMPOSER_SEL + '::before{content:"";position:absolute;inset:0;z-index:-1;'
      + 'pointer-events:none;border-radius:inherit;'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
    : '';







  const PAGEBAR_SEL = '[class*="_pageBar"][data-natural]';
  const pageBarGlass = frostOn


    ? 'html:not([data-zr-state="empty"][data-zr-bg-empty="0"]):not([data-zr-state="session"][data-zr-bg-session="0"]) '
      + PAGEBAR_SEL + '::before{position:absolute;inset:0 0 auto;pointer-events:none;'
      + 'background:rgba(' + baseRgb.join(',') + ',' + +(1 - imgOpacity).toFixed(3) + ');'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
    : '';








  const MARKET_ROOT = '[data-dsh-market-root]';
  const MARKET_GUARD = 'html:not([data-zr-state="empty"][data-zr-bg-empty="0"]):not([data-zr-state="session"][data-zr-bg-session="0"]) ';
  const marketGlass = frostOn
    ? MARKET_GUARD + MARKET_ROOT + '{--dshm-sticky-bg:transparent;'
      + '--dshm-stuck-bg:rgba(' + baseRgb.join(',') + ',' + +(1 - imgOpacity).toFixed(3) + ');}'
      + MARKET_GUARD + MARKET_ROOT + ' [data-dshm-stuck="true"]{'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
    : '';








  const LUNHENG_SEL = '[data-slot="conversation.input.dock"] [data-plugin="lunheng-article-pipeline"] > div > div';
  const lunhengGlass = frostOn
    ? MARKET_GUARD + LUNHENG_SEL + '{position:relative;isolation:isolate;'
      + '--dsw-alias-bg-layer-1:rgba(' + (layer1Rgb ? layer1Rgb.join(',') : baseRgb.join(',')) + ',0.45) !important;}'
      + MARKET_GUARD + LUNHENG_SEL + '::before{content:"";position:absolute;inset:0;z-index:-1;'
      + 'pointer-events:none;border-radius:inherit;'
      + 'backdrop-filter:' + glassBlur + ';-webkit-backdrop-filter:' + glassBlur + ';}'
    : '';


  return surfacesCss















    + 'html ' + appFrame + '{background-color:transparent !important;background-image:none !important;}'
    + 'html body{background:url("' + cssUrl(bgUrl) + '")'
      + ' 50% 50%/cover no-repeat fixed,var(--dsw-alias-bg-base) !important;}'









    + mainSel + '::before{display:none !important;}'



    + mainSel + '{background-color:transparent !important;}'
    + 'html [class*="_centerCol"]{background-color:rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',' + (1 - imgOpacity).toFixed(3) + ') !important;}'

    + 'html ' + sideSel + ' [class*="_root"],' + mainSel + ' [class*="_root"]{background:transparent !important;}'
    + 'html ' + sideSel + '{background:rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',' + paneAlpha + ') !important;'



      + 'background-image:'
      + 'linear-gradient(180deg,'
      + 'rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',0) calc(100% - 170px),'
      + 'rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',0.06) calc(100% - 116px),'
      + 'rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',0.17) calc(100% - 82px),'
      + 'rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',0.38) calc(100% - 51px),'
      + 'rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',0.66) calc(100% - 27px),'
      + 'rgba(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ',0.95) 100%),'
      + 'linear-gradient(180deg,rgba(255,255,255,.05),transparent 42%) !important;'
      + '}'


    + 'html[data-zr-state="empty"] ' + sideSel + '{background-image:linear-gradient(180deg,rgba(255,255,255,.05),transparent 42%) !important;}'



    + 'html ' + sideSel + ' [class*="scrollFade"]{background-image:none !important;}'
    + sideGlass
    + rightGlass
    + composerGlass
    + pageBarGlass
    + marketGlass
    + lunhengGlass



    + zrSeatCss




    + hiddenInEmpty(sideSel)

    + hiddenInEmpty('[data-rightbar-col] :is([class*="_pane "],[class$="_pane"]):not([class*="_paneBody"])')

    + (frostOn ? hiddenInEmpty(COMPOSER_SEL) : '')


    + 'html[data-zr-state="empty"][data-zr-bg-empty="0"] ' + appFrame + ','
    + 'html[data-zr-state="session"][data-zr-bg-session="0"] ' + appFrame + '{background-image:none !important;}';




}









function zrTableFineCss(prefix, mode) {
  if (mode !== 'line' && mode !== 'zebra') return '';
  const p = String(prefix || '');
  let css = p + ' table{border-collapse:collapse;}'
    + p + ' :where(th,td){border:1px solid var(--dsw-alias-border-l2);padding:6px 10px;}'
    + p + ' :where(th,td):first-child{padding-left:10px;}'
    + p + ' :where(th,td):last-child{padding-right:10px;}';
  if (mode === 'zebra') {
    css += p + ' thead th{background:var(--dsw-alias-bg-layer-1);font-weight:600;}'
      + p + ' tbody tr:nth-child(even){background:var(--dsw-alias-bg-layer-1);}';
  }
  return css;
}











function zrMdRhythm(pref) {
  const LH = { compact: 1.5, normal: 1.7, roomy: 1.9 };
  const PARA = {
    compact: { p: 0.45, gap: 0.2, pad: 10 },
    normal: { p: 0.7, gap: 0.4, pad: 12 },
    roomy: { p: 1.0, gap: 0.6, pad: 14 },
  };
  const own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  const pb = pref && typeof pref === 'object' ? pref : {};
  const legacy = (pb.mdDensity === 'compact' || pb.mdDensity === 'roomy') ? pb.mdDensity : 'normal';
  const lhKey = own(LH, pb.mdLineHeight) ? pb.mdLineHeight : (pb.mdLineHeight === undefined ? legacy : 'normal');
  const gapKey = own(PARA, pb.mdParaGap) ? pb.mdParaGap : (pb.mdParaGap === undefined ? legacy : 'normal');
  const g = PARA[gapKey];
  return { lh: LH[lhKey], p: g.p, gap: g.gap, pad: g.pad, lhKey: lhKey, gapKey: gapKey };
}
function applyTokens(theme, prefIn) {




      const pref = zrEffectivePref(prefIn);

      try { zrBootProbeMark('before'); } catch (e) {              }
      theme = theme || themeRef;
      const scheme = resolveScheme(pref.mode, theme);
      liveScheme = scheme;
      const tokens = Object.assign({}, tokensForPref(pref, scheme));




      zrNormalizeSemanticLadder(tokens);




      zrNormalizeInverseSurfaces(tokens);


      zrNormalizeHovercardInk(tokens);



      zrNormalizeHostChips(tokens);



      zrNormalizeDocumentSelection(tokens);




      const veilSpec = customSpec(pref);
      zrNormalizeOverlayMasks(tokens, scheme, veilSpec ? veilSpec.veilStrength : 1);





      Object.assign(tokens, zrUnfreezeFontTokens(tokens));









      if (tokens['--dsw-font-markdown-code'] === undefined) {
        tokens['--dsw-font-markdown-code'] = 'calc(12px + var(--dsh-code-font-delta)) / calc(19px + var(--dsh-code-font-delta)) var(--ds-font-family-code)';
      }
      if (tokens['--dsw-font-markdown-code-block'] === undefined) {
        tokens['--dsw-font-markdown-code-block'] = 'var(--dsh-code-font-size,11px) / calc(19px + var(--dsh-code-font-delta)) var(--ds-font-family-code)';
      }
      if (tokens['--dsw-font-markdown-code-block-small'] === undefined) {
        tokens['--dsw-font-markdown-code-block-small'] = 'var(--dsh-code-font-size,11px) / calc(16px + var(--dsh-code-font-delta)) var(--ds-font-family-code)';
      }

      try { zrReportBootColors(pref); } catch (e) {              }

      try { zrDumpTokensOnce(scheme, pref, tokens); } catch (e) {              }

      try { zrHookSemiProbe(scheme); } catch (e) {              }



      const effTheme = effectiveThemeId(pref);

      const shape = SHAPES[effTheme];
      if (shape) Object.keys(shape).forEach((k) => { tokens[k] = shape[k]; });
      const fnt = FONTS[effTheme];
      if (fnt && (fnt.body || fnt.chat)) {
        Object.keys(tokens).forEach((k) => {
          if (!/^--dsw-font/.test(k)) return;
          const isMarkdown = /-markdown/.test(k);
          if (isMarkdown && fnt.chat) tokens[k] = swapFamily(tokens[k], fnt.chat);
          else if (!isMarkdown && fnt.body) tokens[k] = swapFamily(tokens[k], fnt.body);
        });
      }










      const fsK = (pref.fontScale && pref.fontScale !== 100) ? (pref.fontScale / 100) : 1;
      if (fsK !== 1) {
        Object.keys(tokens).forEach((key) => {
          if (!/^--dsw-font/.test(key)) return;

          if (/^--dsw-font-markdown/.test(key)) return;
          const v = String(tokens[key]);
          tokens[key] = v.replace(/(\d+(?:\.\d+)?)px/g, function (m, n) {

            return zrQ(parseFloat(n) * fsK, zrDpr()) + 'px';
          });
        });
      }




      const applyHostTextScale = function (k) {
        try {
          const id = STYLE_ID + '-hosttext';
          const dropAll = function () {
            try { const o = document.getElementById(id); if (o && o.parentNode) o.parentNode.removeChild(o); } catch (e) {              }
            try { document.querySelectorAll('style[data-zr-hosttext]').forEach((n) => { if (n.parentNode) n.parentNode.removeChild(n); }); } catch (e) {              }
          };
          if (!(k > 0) || k === 1) { dropAll(); HOST_TEXT_STATS = null; return; }
          if (!document.head) return;
          let el = document.getElementById(id);
          if (!el) { el = document.createElement('style'); el.id = id; document.head.appendChild(el); }
          if (el.__zrK === k) return;
          const stats = { sheets: 0, adopted: 0, rules: 0, shadowRoots: 0, shadowRules: 0, capped: false };
          const build = function (sheets) {
            const out = [];
            const walk = function (list) {
              for (let i = 0; i < list.length; i++) {
                const r = list[i];
                if (r.cssRules) { walk(r.cssRules); continue; }
                if (!r.selectorText || !r.style) continue;
                if (r.selectorText.indexOf('.zp-') >= 0) continue;
                const fs = r.style.fontSize;
                if (!/^\d+(\.\d+)?px$/.test(fs)) continue;
                if (out.length >= 8000) { stats.capped = true; return; }
                out.push(r.selectorText + '{font-size:' + zrQ(parseFloat(fs) * k, zrDpr()) + 'px !important;}');
              }
            };
            for (let s = 0; s < sheets.length; s++) {
              try {
                const sh = sheets[s];
                const own = sh.ownerNode;
                if (own && ((own.id === id) || (own.getAttribute && own.getAttribute('data-zr-hosttext')))) continue;
                if (sh.cssRules) walk(sh.cssRules);
              } catch (e) {                 }
            }
            return out;
          };
          const docSheets = Array.prototype.slice.call(document.styleSheets || []);
          const docAdopted = Array.prototype.slice.call(document.adoptedStyleSheets || []);
          stats.sheets = docSheets.length;
          stats.adopted = docAdopted.length;



          const fromTable = function () {
            if (typeof HOST_TEXT_RULES === 'undefined' || !HOST_TEXT_RULES.length) return null;
            const out = [];
            for (let i = 0; i < HOST_TEXT_RULES.length; i++) {
              const row = HOST_TEXT_RULES[i];
              out.push(row[0] + '{font-size:' + (Math.round(row[1] * k * 100) / 100) + 'px !important;}');
            }
            return out;
          };
          let main = build(docSheets.concat(docAdopted));

          const textTotal = (typeof HOST_TEXT_RULES === 'undefined' || !HOST_TEXT_RULES) ? 0 : HOST_TEXT_RULES.length;
          let cov = zrTextCoverage(main.length, textTotal);
          stats.mode = cov.mode;
          stats.coverage = cov.pct;
          if (cov.mode !== 'cssom') {
            const tbl = fromTable();
            if (tbl) { main = tbl; stats.mode = 'table-fallback'; stats.coverage = 100; }
          }
          el.textContent = main.join('');
          el.__zrK = k;
          stats.rules = main.length;

          try { report({ phase: 'host-text', mode: stats.mode, coverage: stats.coverage, rules: stats.rules, total: textTotal }); } catch (e) {              }

          try {
            const hosts = document.querySelectorAll('*');
            for (let i = 0; i < hosts.length; i++) {
              const root = hosts[i].shadowRoot;
              if (!root) continue;
              stats.shadowRoots++;
              try {
                const sheets = [];
                if (root.styleSheets) for (let s = 0; s < root.styleSheets.length; s++) sheets.push(root.styleSheets[s]);
                const ad = root.adoptedStyleSheets || [];
                for (let s = 0; s < ad.length; s++) sheets.push(ad[s]);
                let rules = build(sheets);

                if (zrTextCoverage(rules.length, textTotal).mode !== 'cssom') { const tbl = fromTable(); if (tbl) rules = tbl; }
                stats.shadowRules += rules.length;
                const prev = root.querySelector ? root.querySelector('style[data-zr-hosttext]') : null;
                if (!rules.length) { if (prev && prev.parentNode) prev.parentNode.removeChild(prev); continue; }
                let sh = prev;
                if (!sh) { sh = document.createElement('style'); sh.setAttribute('data-zr-hosttext', '1'); root.appendChild(sh); }
                sh.textContent = rules.join('');
              } catch (e) {              }
            }
          } catch (e) {              }
          HOST_TEXT_STATS = stats;
          try { report({ phase: 'textscale', k: k, stats: stats }); } catch (e) {              }
        } catch (e) {              }
      };

      applyHostTextScale((pref.fontScale && pref.fontScale !== 100) ? (pref.fontScale / 100) : 1);







      const csFont = customSpec(pref);
      if (csFont && csFont.font && csFont.font.body) {
        tokens['--zr-font-ui'] = withCJK(zrFontStack(csFont.font.body));
      }
      if (csFont && csFont.font && csFont.font.chat) {
        tokens['--zr-font-chat'] = withCJK(zrFontStack(csFont.font.chat));
      }


      if (pref.uiFont) tokens['--zr-font-ui'] = withCJK(zrFontStack(pref.uiFont));


      if (pref.sidebarFont) tokens['--zr-font-sidebar'] = withCJK(zrFontStack(pref.sidebarFont));











      const RADIUS_BASE = {
        '--dsw-radius-xs': 4, '--dsw-radius-sm': 8, '--dsw-radius-md': 12,
        '--dsw-radius-lg': 16, '--dsw-radius-xl': 20, '--dsw-radius-panel': 28,
      };
      const rScale = csFont && typeof csFont.radiusScale === 'number' ? csFont.radiusScale : 1;


      const panelBase = (function () {
        const m = String(tokens['--dsw-radius-panel'] || '').match(/(\d+(?:\.\d+)?)px/);
        return m ? parseFloat(m[1]) : 28;
      })();
      tokens['--zr-card-radius'] = Math.round(panelBase * rScale) + 'px';
      if (rScale !== 1) {
        Object.keys(RADIUS_BASE).forEach((k) => {
          const m = String(tokens[k] || '').match(/^(\d+(?:\.\d+)?)px$/);
          const base = m ? parseFloat(m[1]) : RADIUS_BASE[k];
          tokens[k] = Math.round(base * rScale * 10) / 10 + 'px';
        });
      }

      Object.keys(tokens).forEach((k) => {
        if (/^--dsw-font/.test(k)) tokens[k] = withCJK(tokens[k]);
      });









      const fontMeta = { uiTail: '', chatTail: '', prefix: {} };
      Object.keys(tokens).forEach((k) => {
        if (!/^--dsw-font/.test(k)) return;
        const before = String(tokens[k]);
        const tail = zrFontTail(before);
        if (!tail || k === '--dsw-font-family-brand') return;

        if (/-markdown/.test(k)) {
          if (!fontMeta.chatTail) fontMeta.chatTail = tail;
          return;
        }
        if (!fontMeta.uiTail) fontMeta.uiTail = tail;
        fontMeta.prefix[k] = before.slice(0, before.indexOf(tail));
      });
      const fontFinal = zrFontFinal(fontMeta.uiTail, fontMeta.chatTail);
      if (fontFinal.ui) tokens['--zr-font-ui-final'] = fontFinal.ui;
      if (fontFinal.chat) tokens['--zr-font-chat-final'] = fontFinal.chat;
      Object.keys(tokens).forEach((k) => {
        if (!/^--dsw-font/.test(k)) return;
        tokens[k] = zrDeferFontFamily(k, tokens[k]);
      });



      applySurfaceFills(tokens);
      applyElevations(tokens, effTheme, scheme);
      if (pref.accent) {
        ['--dsw-alias-button-primary-fill', '--dsw-alias-button-primary-hover',
         '--dsw-alias-button-info-fill', '--dsw-alias-button-info-hover',
         '--dsw-alias-brand-primary', '--dsw-alias-brand-text',
         '--dsw-alias-state-business-primary', '--dsw-alias-brand-primary-invert',
         '--dsw-alias-trajectory-accent', '--dsw-alias-onboarding-accent',
         '--dsw-alias-brand-primary-new-colorprimary-new-color'].forEach((v) => { tokens[v] = pref.accent; });
      }

      ensureReadableOn(tokens);

      let bgUrl = '';
      let bgInvert = false;
      let bgKind = '';
      let bgOpacity = pref.bgOpacity;
      let bgStyle = pref.bgStyle;


      const specBg = (customSpec(pref) && customSpec(pref).bg) || null;

      const themeBgFor = function () {
        return (scheme === 'light' ? (BG_SOFT[effTheme] || BG[effTheme]) : BG[effTheme]) || '';
      };








      if (pref.pureColor === true) {
        bgUrl = '';
      } else if (pref.bgSource === 'image' && pref.bgImage) {
        bgUrl = pref.bgImage;
        bgKind = 'photo';
      } else if (specBg && specBg.source) {
        if (typeof specBg.opacity === 'number') bgOpacity = specBg.opacity;
        if (specBg.style) bgStyle = specBg.style;




        if (specBg.source === 'theme') { bgUrl = themeBgFor(); bgKind = 'texture'; }
        else if (specBg.source === 'image' && (specBg.key || specBg.keyLight)) {









          const kind = specBg.kind === 'texture' ? 'texture' : 'photo';
          bgKind = kind;



          if (specBg.source === 'image' && !specBg.key && !specBg.keyLight) {
            const used = {};
            (pref.customThemes || []).forEach((tt) => {
              const b = tt && tt.bg;
              if (!b) return;
              if (b.key) used[b.key] = 1;
              if (b.keyLight) used[b.keyLight] = 1;
            });
            const orphans = [];
            imageCache.forEach((v, k) => { if (!used[k]) orphans.push(k); });
            if (orphans.length === 1) {
              bgUrl = imageCache.get(orphans[0]) || '';
              bgKind = 'photo';
            }
          } else {
          const darkUrl = imageCache.get(specBg.key) || '';
          const lightUrl = imageCache.get(specBg.keyLight) || '';

          const pick = zrPickBgUrl({
            scheme: scheme,
            kind: zrKindWithHeal(kind, darkUrl, zrBgMimeOf(darkUrl)),
            kindLight: zrKindWithHeal(specBg.kindLight, lightUrl, zrBgMimeOf(lightUrl)),
            darkUrl: darkUrl, lightUrl: lightUrl,
          });
          bgUrl = pick.url;
          bgKind = pick.kind;
          if (pick.invert) bgInvert = true;
          }
        }

      } else if (pref.bgSource === 'theme') {
        bgUrl = themeBgFor();




        bgKind = 'texture';
      }

      if (bgUrl) {







      }







      let dispose = function () {};



      const overrideMap = {};
      Object.keys(tokens).forEach((k) => {
        overrideMap[k] = { light: tokens[k], dark: tokens[k] };
      });
      let overrideApplied = false;

      zrIso = isolationReducer(zrIso, { kind: 'tick' });
      const isoSkip = zrIso.offline && (zrIso.tries % 5 !== 0);
      try {
        if (isoSkip) throw Object.assign(new Error('isolated'), { __zrSkip: true });
        if (zrSkinDispose) {
          try { zrSkinDispose(); } catch (e) {                  }
          zrSkinDispose = null;
        }
        dispose = theme.overrideTokens(SOURCE, overrideMap) || (function () {});

        try { zrBootProbeMark('after'); } catch (e) {              }
        zrSkinDispose = dispose;
        overrideApplied = true;

        zrIso = isolationReducer(zrIso, { kind: 'success' });
      } catch (e) {
        const msg = String((e && e.message) || e || '');
        if (!(e && e.__zrSkip)) {

          const kind = /bare string|invalid|参数/i.test(msg) ? 'argError'
            : /is not a function|undefined|null/i.test(msg) ? 'fatal'
            : 'transient';
          zrIso = isolationReducer(zrIso, { kind: kind });
          if (zrIso.offline) { try { report({ phase: 'theme-isolation', kind: kind, fails: zrIso.fails }); } catch (e3) {              } }
        }
        try { console.warn('[zhuoer-theme] overrideTokens 失败', msg); } catch (e2) {              }
      }



      try {


        const decls = importantDecls(tokens);














        const css = 'html,body{' + decls + '}'
          + 'html body{background-color:var(--dsw-alias-bg-base)}'
          + '[style*="--dsw-alias-"],[style*="--dsw-font-"]{' + decls + '}';








        const extra = extraCssFor();;





        const brandCss = brandCssFor(pref);
        try { zrMeasureBrandSize(pref); } catch (e) {              }

        const photoCap = zrPhotoCapFor(bgUrl, tokens['--dsw-alias-label-primary'], tokens['--dsw-alias-bg-base'], bgKind);
        currentPhotoCap = photoCap;
        const glassFloor = zrGlassFloorFor(bgUrl, tokens['--dsw-alias-label-primary'], tokens['--dsw-alias-bg-base'], bgKind);



        try {
          document.documentElement.setAttribute('data-zr-glass', JSON.stringify({
            photoCap: photoCap,
            imgOpacity: +(bgOpacity * Math.min(PHOTO_CAP_MAX, photoCap)).toFixed(3),


            vis: +(bgOpacity / 100).toFixed(3),
            glassAlpha: zrGlassBaseAlpha(pref.sidebarGlass, glassFloor, bgOpacity / 100),
            textHex: tokens['--dsw-alias-label-primary'],
            baseHex: tokens['--dsw-alias-bg-base'],
            kind: bgKind,
            bgSource: pref.bgSource,
            glass: pref.sidebarGlass,
            glassFloor: glassFloor,
            scheme: scheme,
            theme: pref.theme,
            bgLen: (bgUrl || '').length,
            capInfo: ZR_CAP_INFO,
          }));
        } catch (e) {              }

        try { zrProbeBgFit(bgUrl); } catch (e) {              }



        let seatPx = 0;
        let isEmptyState = false;
        try {
          const seatEl = document.querySelector('[data-composer-seat]');
          if (seatEl) seatPx = Math.max(0, Math.round(seatEl.getBoundingClientRect().height));
        } catch (e) { seatPx = 0; }
        try {
          isEmptyState = Boolean(document.querySelector('[class*="composerHero"]'));
        } catch (e) { isEmptyState = false; }
        const bgCss = bgCssFor({ empty: isEmptyState, seatPx: seatPx, photoCap: photoCap, bgUrl: bgUrl, bgOpacity: bgOpacity, bgStyle: bgStyle, bgIsImage: !!(specBg && specBg.source === 'image') || pref.bgSource === 'image', bgInvert: bgInvert, bgKind: bgKind, tokens: tokens, scheme: scheme, glass: pref.sidebarGlass, glassFloor: glassFloor });

        try {
          const cc0 = document.querySelector('[class*="_centerCol"]');
          const bs0 = cc0 ? getComputedStyle(cc0, '::before') : null;
          zrBgProbe({
            scheme: scheme, theme: effTheme,
            specBg: specBg ? { source: specBg.source, key: specBg.key, keyLight: specBg.keyLight, kind: specBg.kind, kindLight: specBg.kindLight, opacity: specBg.opacity, style: specBg.style } : null,
            cached: { key: !!(specBg && specBg.key && imageCache.has(specBg.key)), keyLight: !!(specBg && specBg.keyLight && imageCache.has(specBg.keyLight)) },
            bgUrlLen: String(bgUrl || '').length, bgUrlHead: String(bgUrl || '').slice(0, 48),
            resolvedKind: bgKind, invert: bgInvert, cssLen: (bgCss || '').length,
            pseudo: bs0 ? { display: bs0.display, opacity: bs0.opacity, bgImageLen: String(bs0.backgroundImage || '').length, mask: String(bs0.maskImage || bs0.webkitMaskImage || '').slice(0, 70), blend: bs0.mixBlendMode } : null,
            zrState: document.documentElement.getAttribute('data-zr-state'),
            bgEmpty: document.documentElement.getAttribute('data-zr-bg-empty'),
            bgSession: document.documentElement.getAttribute('data-zr-bg-session'),
          });
        } catch (e) {              }

        let fxCss = '';





        fxCss += 'html [class*="_centerCol"],html [class*="_mainPanel"]{border-radius:0 !important;}';




        fxCss += 'html body nav[class*="_frame"] > [class*="_preview"]{left:32px !important;transform:none !important;}';






        {
          const bandRgb = parseHexColor(tokens['--dsw-alias-bg-base']) || [0, 0, 0];







          fxCss += 'html [class*="_centerCol"]{position:relative;}'
            + 'html [class*="_centerCol"]::after{content:"";position:absolute;left:0;right:0;bottom:0;'
            + 'height:170px;pointer-events:none;z-index:1;'
            + 'background:linear-gradient(180deg,'
            + 'rgba(' + bandRgb.join(',') + ',0) 0,'
            + 'rgba(' + bandRgb.join(',') + ',0.06) 32%,'
            + 'rgba(' + bandRgb.join(',') + ',0.17) 52%,'
            + 'rgba(' + bandRgb.join(',') + ',0.38) 70%,'
            + 'rgba(' + bandRgb.join(',') + ',0.66) 84%,'
            + 'rgba(' + bandRgb.join(',') + ',0.95) 100%) !important;}'

            + 'html[data-zr-state] [data-composer-seat]{background-image:none !important;}';


          if (pref.sidebarGlass > 0 && bgUrl && bgKind !== 'texture' && bgOpacity > 0) {
            fxCss += 'html[data-zr-state="session"] [class*="_centerCol"]::after{background:linear-gradient(180deg,'
              + 'rgba(' + bandRgb.join(',') + ',0) 0,'
              + 'rgba(' + bandRgb.join(',') + ',0.03) 40%,'
              + 'rgba(' + bandRgb.join(',') + ',0.12) 72%,'
              + 'rgba(' + bandRgb.join(',') + ',0.24) 100%) !important;}';
          }
        }














































        fxCss += 'html[data-windows-titlebar] [class*="_frame"]::before{'
          + '--zr-btn-fill:var(--zr-titlebar-btn-fill,'
          + ' var(--dsw-specific-sidebar-fill, #15171c));'
          + '--zr-topbar-band:var(--zr-topbar-fill, #2a2322);'
          + '--zr-topbar-hold:var(--zr-topbar-hold-px, 320px);'
          + 'z-index:2 !important;'
          + 'background-color:var(--zr-btn-fill) !important;'
          + 'background-image:linear-gradient(to right,'
          + 'var(--zr-topbar-band) 0,'
          + 'var(--zr-topbar-band) calc(100% - 560px),'
          + 'var(--zr-btn-fill) calc(100% - var(--zr-topbar-hold)),'
          + 'var(--zr-btn-fill) 100%) !important;}';



        fxCss += 'html[data-windows-titlebar] [data-window-drag-controls],'
          + 'html[data-windows-titlebar] [data-window-drag-controls] > *{background-color:transparent !important;}';





        fxCss += 'html [role="dialog"]{border-radius:var(--dsw-radius-panel,12px) !important;}'
          + 'html [role="menu"]{border-radius:var(--dsw-radius-lg,10px) !important;}'
          + 'html [role="tooltip"]{border-radius:var(--dsw-radius-sm,6px) !important;}';



        fxCss += 'html [role="switch"]{border-radius:var(--dsw-radius-lg,10px) !important;}'
          + 'html [role="switch"]>span{border-radius:inherit !important;'
          + 'transition:transform .16s cubic-bezier(.2,.8,.2,1),background-color .16s ease;}'
          + '@media (prefers-reduced-motion:reduce){html [role="switch"]>span{transition:none !important;}}';




        fxCss += 'html:not([data-input-modality="pointer"]) body :focus-visible{'
          + 'outline-color:var(--dsw-alias-brand-primary) !important;}';










        fxCss += 'html[data-zr-sharp] .dsh-st-shell-segmented-tabs,'
          + 'html[data-zr-sharp] .dsh-st-settings-tabs,'
          + 'html[data-zr-sharp] [role="tablist"]{'
          + 'border-radius:0 !important;}'
          + 'html[data-zr-sharp] .dsh-st-shell-segmented-tabs>span[aria-hidden="true"],'
          + 'html[data-zr-sharp] .dsh-st-settings-tabs>span[aria-hidden="true"],'
          + 'html[data-zr-sharp] [role="tablist"]>span[aria-hidden="true"]{'



          + 'border-radius:0 !important;border:0 !important;'



          + 'box-shadow:inset 0 -2px 0 color-mix(in srgb, var(--dsw-alias-brand-primary) 60%, transparent) !important;}'
          + 'html[data-zr-sharp] .dsh-st-shell-segmented-tabs [role="tab"],'
          + 'html[data-zr-sharp] .dsh-st-settings-tabs [role="tab"],'
          + 'html[data-zr-sharp] [role="tablist"] [role="tab"]{'
          + 'border-radius:0 !important;border:0 !important;}';













        const ZR_DIV = '[class*="_divider"],[class*="_tabLayoutDivider"]';
        fxCss += 'html ' + ZR_DIV + '{position:relative;}'
          + 'html ' + ZR_DIV + '::after{content:"";position:absolute;top:0;bottom:0;left:-2px;width:4px;}'
          + 'html ' + ZR_DIV + ':hover::before,'
          + 'html ' + ZR_DIV + ':active::before{'
          + 'background:var(--dsw-alias-brand-primary) !important;'
          + 'width:2px !important;left:-1px !important;}';


        fxCss += 'html .zp-rz-bar{position:fixed;width:2px;z-index:2147483000;pointer-events:none;'
          + 'background:var(--dsw-alias-brand-primary);opacity:0;transition:opacity .12s ease;}'
          + 'html .zp-rz-bar[data-on="1"]{opacity:1;}';
























        fxCss += 'html :is([class*="sidebarCol"],div:has(> [data-slot="sidebar"])){'
          + 'border-right:1px solid var(--dsw-alias-border-l3,transparent) !important;}'
          + 'html[data-zr-base="beacon"] :is([class*="sidebarCol"],div:has(> [data-slot="sidebar"])){'
          + 'border-right:1px solid var(--dsw-alias-border-l4,#9a9a9a) !important;}'



          + (pref.sidebarFont ? zrSidebarFontCss(fontMeta.prefix, fontMeta.uiTail) : '')








          + '[class*="_card"]:not([data-dsh-boot] *),[role="dialog"],[class*="_modal"]{'
          + 'border-radius:var(--zr-card-radius) !important;}'
        fxCss += 'html svg:has(#dsh-wordmark-badge-clip) [fill^="var(--dsw-alias-label-primary-inverted"]{'
          + 'fill:var(--dsw-alias-bg-base) !important;}'
          + 'html nav[class*="_frame"]{right:auto !important;left:2px !important;}'
          + 'html nav[class*="_frame"]>[class*="_preview"]{'
          + 'transform:translateX(calc(100% + 48px)) !important;}'
          + 'html [class*="_mark"]::before{right:auto !important;left:0 !important;'
          + 'transform-origin:0% center !important;}'
          + 'html [class*="_mark"]:focus-visible::before{transform:translateY(-50%) scaleX(1) !important;}'
          + 'html [class*="_mark"]:focus-visible::after{inset:0 auto 0 0 !important;}';
        ZR_SCALE = 1;
























        const hostFontSizes = zrHostFontSizes(theme);
        const hostFontsKnown = zrHostFontsKnown(theme);
        let fontBranch = 'idle';
        if (pref.fontScale && pref.fontScale !== 100) {
          zrApplyFontSizes(zrScaleFontSizes(hostFontSizes, pref.fontScale));
          zrFontTakenOver = true;
          fontBranch = 'scaled';
        } else if (zrFontTakenOver) {


          if (hostFontsKnown) zrRestoreFontSizes(hostFontSizes);
          else zrClearFontSizes();
          zrFontTakenOver = false;
          fontBranch = hostFontsKnown ? 'restored' : 'cleared';
        }





        try {
          document.documentElement.setAttribute('data-zr-font-branch', fontBranch);
          document.documentElement.setAttribute('data-zr-font-known', hostFontsKnown ? '1' : '0');
          document.documentElement.setAttribute('data-zr-font-taken', zrFontTakenOver ? '1' : '0');
        } catch (e) {              }























        try {
          const fontEl = ensureStyleById(STYLE_ID + '-fonts');
          if (fontEl.__zrCss !== fontFaceCss) {
            fontEl.textContent = fontFaceCss;
            fontEl.__zrCss = fontFaceCss;
          }
        } catch (e) {              }



        const a11yCss = ''
          + ':focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}'
          + 'button:focus:not(:focus-visible),a:focus:not(:focus-visible),input:focus:not(:focus-visible),select:focus:not(:focus-visible),textarea:focus:not(:focus-visible){outline:none;}'
          + '@media (prefers-reduced-motion: reduce){*,*::before,*::after{animation-duration:.001ms !important;animation-iteration-count:1 !important;transition-duration:.001ms !important;scroll-behavior:auto !important;}}'
          + 'html[data-zr-a11y-hit="1"] button,html[data-zr-a11y-hit="1"] [role="button"],html[data-zr-a11y-hit="1"] a[href]{min-height:44px;min-width:44px;}'








          + 'html[data-zr-a11y-hit="1"] input[type="range"],html[data-zr-a11y-hit="1"] input[type="color"]{min-height:44px;min-width:44px;}';




























        const md = zrMdRhythm(pref);
        const mdCss = ''
          + 'html [class*="_markdown"]{line-height:' + md.lh + ' !important;}'
          + 'html [class*="_markdown"] p{margin-block:' + md.p + 'em;}'
          + 'html [class*="_markdown"] h1{line-height:1.25;margin:1.2em 0 .5em;}'
          + 'html [class*="_markdown"] h2{line-height:1.3;margin:1.1em 0 .45em;}'
          + 'html [class*="_markdown"] h3{line-height:1.35;margin:1em 0 .4em;}'
          + 'html [class*="_markdown"] ul,html [class*="_markdown"] ol{margin-block:' + md.gap + 'em;padding-inline-start:1.4em;}'
          + 'html [class*="_markdown"] li{margin-block:' + (md.gap / 2) + 'em;}'
          + 'html [class*="_markdown"] blockquote{margin-block:' + md.gap + 'em;padding:' + (md.pad - 2) + 'px ' + md.pad + 'px;}'
          + 'html [class*="_markdown"] pre{padding:' + md.pad + 'px;line-height:1.55;}'
          + 'html [class*="_markdown"] table{margin-block:' + md.gap + 'em;}'



          + 'html [class*="_markdown"] li::marker{line-height:inherit;}'




          + 'html body [class*="_markdown"] :where(ul,ol) ol{list-style-position:outside;}'


          + 'html [class*="_markdown"] :where(p,li,blockquote){text-wrap:pretty;}'
          + 'html [class*="_markdown"] :where(h1,h2,h3,h4,h5,h6){text-wrap:balance;}'



          + 'html [class*="_markdown"] :where(p,li,blockquote,th,td){text-spacing-trim:space-first;}'


          + 'html [class*="_markdown"] :where(th,td){font-variant-numeric:tabular-nums;}'



          + 'html [class*="_markdown"] input[type=checkbox]{accent-color:var(--dsw-alias-brand-primary);}';



        const headCss = pref.mdHeading === 'follow' ? ''
          : (pref.mdHeading === 'brand'
            ? 'html[data-zr-mdhead="brand"] [class*="_markdown"] h1,html[data-zr-mdhead="brand"] [class*="_markdown"] h2,html[data-zr-mdhead="brand"] [class*="_markdown"] h3,html[data-zr-mdhead="brand"] [class*="_markdown"] h4,html[data-zr-mdhead="brand"] [class*="_markdown"] h5,html[data-zr-mdhead="brand"] [class*="_markdown"] h6{color:color-mix(in srgb,var(--dsw-alias-brand-primary) 80%,var(--dsw-alias-label-primary));}'
            : 'html[data-zr-mdhead="soft"] [class*="_markdown"] h1,html[data-zr-mdhead="soft"] [class*="_markdown"] h2,html[data-zr-mdhead="soft"] [class*="_markdown"] h3,html[data-zr-mdhead="soft"] [class*="_markdown"] h4,html[data-zr-mdhead="soft"] [class*="_markdown"] h5,html[data-zr-mdhead="soft"] [class*="_markdown"] h6{color:color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,var(--dsw-alias-label-primary));}');





























        const TEXTMIX = 'var(--dsw-alias-label-primary)';
        const hueMix = function (token) {


          return 'color:var(' + token + ');color:color-mix(in srgb,var(' + token + ') 55%,' + TEXTMIX + ');';
        };









        const procRowLeaf = '[data-disclosure-header="true"]>[data-disclosure-row="true"]>[class*="_leading"]>[class*="_iconIdle"]';
        const procRow = function (scope) {
          return 'html[data-zr-proc="1"] [data-chat-flow-key] ' + scope + ' ' + procRowLeaf;
        };
        const procCss = pref.procIconColor ? (
          'html[data-zr-proc="1"] [data-step-process-icon]{' + hueMix('--dsw-static-violet-400') + '}'
          + 'html[data-zr-proc="1"] [data-process-activity="thinking"] [data-step-process-icon]{' + hueMix('--dsw-static-violet-400') + '}'
          + 'html[data-zr-proc="1"] [data-process-activity="tools"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="commands"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="code"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="subagents"] [data-step-process-icon]{' + hueMix('--dsw-static-blue-500') + '}'
          + 'html[data-zr-proc="1"] [data-process-activity="read"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="readImage"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="search"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="webSearch"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="webFetch"] [data-step-process-icon]{' + hueMix('--dsw-static-green-500') + '}'
          + 'html[data-zr-proc="1"] [data-process-activity="edit"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="write"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="plan"] [data-step-process-icon],'
          + 'html[data-zr-proc="1"] [data-process-activity="questions"] [data-step-process-icon]{' + hueMix('--dsw-static-amber-500') + '}'



          + procRow('[data-variant="think"]') + '{' + hueMix('--dsw-static-violet-400') + '}'
          + procRow('[data-variant="read"]') + ',' + procRow('[data-variant="search"]') + '{' + hueMix('--dsw-static-green-500') + '}'
          + procRow('[data-variant="bash"]') + ',' + procRow('[data-variant="code"]') + ',' + procRow('[data-variant="others"]') + '{' + hueMix('--dsw-static-blue-500') + '}'
          + procRow('[data-variant="edit"]') + ',' + procRow('[data-variant="write"]') + ','
          + procRow('[data-tool="ask_user_question"]') + ',' + procRow('[data-tool="todo_write"]') + '{' + hueMix('--dsw-static-amber-500') + '}'

          + procRow('') + ':has(>svg[data-icon="dsw-icon-context-injection-outline-regular"]){' + hueMix('--dsw-static-green-500') + '}'
        ) : '';







        const MDC = ZR_MDC;

        let mdFine = '';
        if (pref.mdHeadSize === 'compact' || pref.mdHeadSize === 'clear') {



          const hsz = pref.mdHeadSize === 'compact'
            ? [['h1', 1.24, 1.32], ['h2', 1.12, 1.34], ['h3', 1.04, 1.38], ['h4', 1, 1.4]]
            : [['h1', 1.62, 1.24], ['h2', 1.4, 1.28], ['h3', 1.2, 1.34], ['h4', 1.06, 1.38]];
          hsz.forEach((t) => {
            mdFine += MDC + ' ' + t[0] + '{font-size:' + t[1] + 'em;line-height:' + t[2] + ';}';
          });
        }
        if (pref.mdCode === 'line' || pref.mdCode === 'card') {
          mdFine += MDC + ' .md-code-block{border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);}';
          if (pref.mdCode === 'card') {
            mdFine += MDC + ' .md-code-block{background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1);}';
          }
        }

        mdFine += zrTableFineCss(MDC, pref.mdTable);
        if (pref.mdQuote === 'strong') {
          mdFine += MDC + ' blockquote{border-left:3px solid var(--dsw-alias-brand-primary);'
            + 'background:var(--dsw-alias-bg-layer-1);padding:8px 12px;'
            + 'border-radius:0 var(--dsw-radius-sm) var(--dsw-radius-sm) 0;}';
        }
        const nextCss = css + extra + bgCss + fxCss + brandCss + a11yCss + mdCss + headCss + procCss + mdFine;
        zrCommitCss(nextCss, extra, theme, pref);

        try {
          const rootEl = document.documentElement;

          rootEl.setAttribute('data-zr-bg', bgUrl ? 'on' : 'off');
          rootEl.setAttribute('data-zr-bg-empty', pref.bgOnEmpty === false ? '0' : '1');
          rootEl.setAttribute('data-zr-bg-session', pref.bgOnSession === false ? '0' : '1');











          try {
            const declares = !!(specBg && specBg.source === 'image' && (specBg.key || specBg.keyLight));
            const missing = declares && !bgUrl;
            rootEl.setAttribute('data-zr-bg-missing', missing ? '1' : '0');
          } catch (e) {              }

          try { scheduleConflictProbe(tokens); } catch (e) {              }
          const markState = function () {
            const empty = Boolean(document.querySelector('[class*="composerHero"]'));
            rootEl.setAttribute('data-zr-state', empty ? 'empty' : 'session');
          };



          if (!bgUrl && zrSkinObs) {
            try { zrSkinObs.disconnect(); } catch (e) {              }
            zrSkinObs = null;
          }
          if (bgUrl) markState();
          if (bgUrl && !zrSkinObs) {
            zrSkinObs = new MutationObserver(function () {
              clearTimeout(zrSkinT);
              zrSkinT = setTimeout(function () {
                markState();



                try {
                  const el = document.getElementById(STYLE_ID);
                  const head = document.head || document.documentElement;
                  if (el && head && el.parentNode) {
                    const styles = head.querySelectorAll('style');
                    if (styles.length && styles[styles.length - 1] !== el) head.appendChild(el);
                  }
                } catch (e) {              }
              }, 200);
            });
            zrSkinObs.observe(document.body, { childList: true, subtree: true });
          }
        } catch (e) {                   }
        document.documentElement.setAttribute('data-dsh-zhuoer', pref.theme + ':' + scheme);


        document.documentElement.setAttribute('data-zr-base', effTheme);
        document.documentElement.setAttribute('data-zr-a11y-hit', pref.a11yHit ? '1' : '0');
        document.documentElement.setAttribute('data-zr-mdhead', pref.mdHeading || 'soft');
        document.documentElement.setAttribute('data-zr-proc', pref.procIconColor ? '1' : '0');



        try {
          let radiusSm = '';
          try { radiusSm = getComputedStyle(document.documentElement).getPropertyValue('--dsw-radius-sm').trim(); } catch (e) { radiusSm = ''; }


          const sharp = pref.sharp === true || (radiusSm !== '' && parseFloat(radiusSm) <= 2);
          if (sharp) document.documentElement.setAttribute('data-zr-sharp', '1');
          else document.documentElement.removeAttribute('data-zr-sharp');
        } catch (e) {                        }


        if (zrDebug()) zrDiagProbe(decls, pref, scheme, tokens, bgUrl, css);
        try {

          window.__dshOpenclawSkin = {
            theme: pref.theme, scheme: scheme,
            tokens: Object.keys(tokens).length,
            overrideApplied: !!overrideApplied,
            version: PVERSION,
          };

          if (zrDebug()) console.info('[zhuoer-theme] applied', pref.theme, scheme, Object.keys(tokens).length, 'tokens · overrideTokens', overrideApplied ? 'ok' : 'skipped');
        } catch (e3) {              }
        try { document.documentElement.removeAttribute('data-zr-apply-error'); } catch (e3) {              }
      } catch (e2) {


        const msg = String((e2 && e2.message) || e2);
        try { console.warn('[zhuoer-theme] applyTokens failed:', msg); } catch (e3) {              }
        try { document.documentElement.setAttribute('data-zr-apply-error', msg.slice(0, 200)); } catch (e3) {              }
        try { report({ phase: 'apply-failed', message: msg }); } catch (e3) {              }
      }
      return dispose;
    }



    function zrCommitCss(nextCss, extra, theme, pref) {
      const styleEl = ensureStyle();
      if (styleEl.__zrCss !== nextCss) {
        styleEl.textContent = nextCss;

        zrReapply = function () { try { applyTokens(theme, pref); } catch (e) {              } };

        try { zrIconProbe(); } catch (e) {              }
        styleEl.__zrCss = nextCss;
      }


      try {
        if (document.adoptedStyleSheets && typeof CSSStyleSheet === 'function') {


          if (!zrExtraSheet || zrExtraSheet.__zrMark !== ZR_SHEET_MARK) zrExtraSheet = findZrExtraSheet();
          if (!zrExtraSheet) {
            zrExtraSheet = new CSSStyleSheet();
            try { zrExtraSheet.__zrMark = ZR_SHEET_MARK; } catch (e2) {              }
            document.adoptedStyleSheets = document.adoptedStyleSheets.concat([zrExtraSheet]);
          }


          const zrExtraKey = extra + '|' + HOST_ASAR_STAMP;
          if (zrExtraKey !== zrExtraCached) {
            zrExtraSheet.replaceSync(extra);
            zrExtraCached = zrExtraKey;
          }
        }
      } catch (e) {                                        }
    }


    function zrDiagProbe(decls, pref, scheme, tokens, bgUrl, css) {



      let shadowInjected = 0;
      try {
        for (const host of (zrDebug() ? document.querySelectorAll('*') : [])) {
          const sr = host.shadowRoot;
          if (!sr) continue;
          let s = sr.getElementById ? sr.getElementById(STYLE_ID) : null;
          if (!s) {
            s = document.createElement('style');
            s.id = STYLE_ID;
            sr.appendChild(s);
            shadowInjected++;
          }
          s.textContent = ':host, :host *{' + decls + '}';
        }
      } catch (e) {              }




      try {
        const bgHost = document.querySelector('[class*="_centerCol"]') || document.body;
        const bcs = getComputedStyle(bgHost, '::before');
        const styleEl = document.getElementById(STYLE_ID);
        report({
          phase: 'bg-verify',
          probeHost: bgHost === document.body ? 'body' : 'centerCol',
          beforeImg: String(bcs.backgroundImage || '').slice(0, 48),
          beforeOpacity: bcs.opacity,
          beforeContent: bcs.content,
          styleLen: styleEl ? String(styleEl.textContent || '').length : -1,
          bgImageLen: pref.bgImage ? pref.bgImage.length : 0,
          opaque: (function () {

            const out = [];
            const vw = window.innerWidth, vh = window.innerHeight;
            for (const el of (zrDebug() ? document.querySelectorAll('*') : [])) {
              let cs;
              try { cs = getComputedStyle(el); } catch (e) { continue; }
              const m = String(cs.backgroundColor).match(/[\d.]+/g);
              if (!m || m.length < 4) continue;
              if (Number(m[3]) < 0.85) continue;
              const r = el.getBoundingClientRect();
              if (r.width * r.height < vw * vh * 0.25) continue;
              out.push({ tag: el.tagName, cls: String(el.className || '').slice(0, 36), bg: String(cs.backgroundColor).slice(0, 24) });
              if (out.length >= 6) break;
            }
            return out;
          })(),
        });
      } catch (e) { report({ phase: 'bg-verify-failed', message: String((e && e.message) || e) }); }


      if (bgUrl && zrBgProbedUrl !== bgUrl) {
        zrBgProbedUrl = bgUrl;
        try {
          fetch(bgUrl).then(function (resp) {
            report({ phase: 'bg-probe', url: bgUrl, status: resp.status, contentType: String(resp.headers.get('content-type') || '') });
          }).catch(function (err) {
            report({ phase: 'bg-probe', url: bgUrl, error: String((err && err.message) || err) });
          });
        } catch (e) {              }
      }
      report({ phase: 'applied', theme: pref.theme, scheme: scheme, mode: pref.mode, bgSource: pref.bgSource, bgUrl: bgUrl, bgStyle: pref.bgStyle, bgOpacity: pref.bgOpacity, dshPref: (function () { try { const t = theme.getTheme(); return t && (t.preference || t.mode || t.scheme); } catch (e) { return null; } })(), tokens: Object.keys(tokens).length, cssBytes: css.length, styleInDom: Boolean(document.getElementById(STYLE_ID)) });

      try {
        const rootCs = getComputedStyle(document.documentElement);
        const bodyCs = getComputedStyle(document.body);
        const sampleSelectors = ['[class*="sidebarCol"]', '[class*="sidebar"]', 'main'];
        const samples = {};
        for (const sel of sampleSelectors) {
          try {
            const el = document.querySelector(sel);
            if (el) {
              const cs2 = getComputedStyle(el);
              samples[sel] = { bg: cs2.backgroundColor, color: cs2.color, font: String(cs2.fontFamily).slice(0, 40) };
            }
          } catch (e) {}
        }
        let varCount = 0;
        for (const p of rootCs) if (p.startsWith('--dsw-')) varCount++;
        const styleEls = [...document.querySelectorAll('style')].map((s) => ({ id: s.id, len: (s.textContent || '').length }));

        const chain = [];
        let el = document.body;
        for (let d = 0; el && d < 5; d++) {
          try {
            const cs3 = getComputedStyle(el);
            chain.push({
              tag: el.tagName,
              cls: String(el.className || '').slice(0, 40),
              bgBase: String(cs3.getPropertyValue('--dsw-alias-bg-base')).trim(),
              fontBase: String(cs3.getPropertyValue('--dsw-font-family')).slice(0, 30),
              selfBg: cs3.backgroundColor,
            });
          } catch (e) {}
          el = el.firstElementChild;
        }
        report({ phase: 'chain', chain: chain });

        try {

          const visit = (rootEl, depth) => {
            const list = [];
            if (depth > 6 || !zrDebug()) return list;
            for (const el of rootEl.querySelectorAll('*')) {
              const tag = String(el.tagName).toLowerCase();
              const cls = String(el.className || '');
              if (tag === 'code' || tag === 'kbd' || /inline|code|tag/i.test(cls)) {
                const cs4 = getComputedStyle(el);
                list.push({
                  tag: tag,
                  cls: cls.slice(0, 60),
                  bg: cs4.backgroundColor,
                  color: cs4.color,
                  text: String(el.textContent || '').slice(0, 20),
                  inShadow: Boolean(el.getRootNode() && el.getRootNode().host),
                });
              }
              if (el.shadowRoot) list.push.apply(list, visit(el.shadowRoot, depth + 1));
              if (list.length > 10) return list;
            }
            return list;
          };
          const codes = visit(document, 0);

          const shadowHosts = [...(zrDebug() ? document.querySelectorAll('*') : [])].filter((el) => el.shadowRoot).map((el) => String(el.tagName) + '.' + String(el.className || '').slice(0, 30)).slice(0, 5);
          report({ phase: 'shadow-scan', hosts: shadowHosts, codeCount: codes.length });

          try {
            const iframes = [...document.querySelectorAll('iframe')].map((f) => String(f.src || '').slice(0, 80));
            const shadowInfo = [];
            for (const host of (zrDebug() ? document.querySelectorAll('*') : [])) {
              if (!host.shadowRoot) continue;
              const sr = host.shadowRoot;
              const styles = [...sr.querySelectorAll('style')].map((s) => String(s.textContent || '').slice(0, 400));
              const hasCode = sr.querySelectorAll('code, kbd, [class*="code"]').length;
              shadowInfo.push({ host: String(host.tagName) + '.' + String(host.className || '').slice(0, 30), styleCount: styles.length, hasCode, styles: styles.slice(0, 2) });
              if (shadowInfo.length > 3) break;
            }
            const cssHits = [];

            for (const sheet of (zrDebug() ? document.styleSheets : [])) {
              let rules;
              try { rules = sheet.cssRules; } catch (e) { continue; }
              for (const r of rules) {
                const t = String(r.cssText || '');
                if (/markdown|inline|\bcode\b|kbd/i.test(t) && /background/i.test(t)) cssHits.push(t.slice(0, 220));
                if (cssHits.length > 12) break;
              }
              if (cssHits.length > 12) break;
            }
            report({ phase: 'deep-scan', iframes: iframes, shadowInfo: shadowInfo, cssHits: cssHits });
          } catch (e) { report({ phase: 'deep-scan-failed', message: String((e && e.message) || e) }); }
          report({
            phase: 'code-probe',
            varCodeBlock: String(rootCs.getPropertyValue('--dsw-alias-markdown-code-block')).trim(),
            varCodeBanner: String(rootCs.getPropertyValue('--dsw-alias-markdown-code-block-banner')).trim(),
            varTag: String(rootCs.getPropertyValue('--dsw-alias-markdown-tag')).trim(),
            els: codes,
          });
        } catch (e) { report({ phase: 'code-probe-failed', message: String((e && e.message) || e) }); }
        report({
          phase: 'verify',
          shadowInjected: shadowInjected,
          rootBgBase: String(rootCs.getPropertyValue('--dsw-alias-bg-base')).trim(),
          rootBrand: String(rootCs.getPropertyValue('--dsw-alias-brand-primary')).trim(),
          rootFontBase: String(rootCs.getPropertyValue('--dsw-font-base-16')).slice(0, 50),
          bodyBg: bodyCs.backgroundColor,
          bodyFont: String(bodyCs.fontFamily).slice(0, 50),
          varCount: varCount,
          samples: samples,
          styleCount: styleEls.length,
          ourStyleIndex: styleEls.findIndex((s) => s.id === STYLE_ID),
          styleEls: styleEls.slice(-4),
        });
      } catch (e) { report({ phase: 'verify-failed', message: String((e && e.message) || e) }); }
    }






    const PANEL_CSS = [
      '.zp-root{display:flex;flex-direction:column;gap:0;min-width:0;max-width:100%;',
      'color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5;}',
      '.zp-root,.zp-root *{box-sizing:border-box;min-width:0;}',
      '.zp-hd{display:flex;flex-direction:column;gap:6px;}',
      '.zp-hd-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;}',
      '.zp-hd-t{font-size:15px;font-weight:600;letter-spacing:.01em;}',
      '.zp-hd-cur{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;',
      'color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.zp-hd-cur::before{content:"";width:3px;height:12px;border-radius:2px;flex:0 0 auto;',
      'background:var(--zp-hd-accent,var(--dsw-alias-brand-primary));}',
      '.zp-hd-m{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;',
      'font-size:12px;color:var(--dsw-alias-label-tertiary);}',
      '.zp-live{display:inline-flex;align-items:center;gap:6px;}',
      '.zp-live::before{content:"";width:6px;height:6px;border-radius:999px;',
      'background:var(--dsw-alias-state-success-primary);}',
      '.zp-sec{display:flex;flex-direction:column;gap:12px;',
      'padding-top:18px;margin-top:18px;border-top:1px solid var(--dsw-alias-border-l1);}',
      '.zp-sec-hd{display:flex;flex-direction:column;gap:2px;}',
      '.zp-sec-t{font-size:13px;font-weight:600;letter-spacing:.01em;margin:0;}',
      '.zp-sec-n{font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);max-width:56em;}',

      '.zp-ths{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px;}',
      '.zp-th{position:relative;display:flex;flex-direction:column;gap:6px;padding:6px;border-radius:8px;',
      'cursor:pointer;font:inherit;text-align:left;color:inherit;background:transparent;',
      'border:1px solid var(--dsw-alias-border-l1);transition:border-color .13s ease;}',
      '.zp-th:hover{border-color:var(--dsw-alias-border-l3);}',
      '.zp-th[data-on="1"]{border-color:var(--dsw-alias-brand-primary);',
      'box-shadow:0 0 0 1px var(--dsw-alias-brand-primary);}',
      '.zp-th[data-on="1"]::after{content:"";position:absolute;top:10px;right:10px;width:14px;height:14px;',
      'border-radius:999px;background:var(--dsw-alias-brand-primary);',
      'box-shadow:0 0 0 2px var(--dsw-alias-bg-base);}',
      '.zp-th[data-on="1"]::before{content:"";position:absolute;top:13px;right:15px;z-index:1;width:4px;height:8px;',
      'border-right:1.5px solid var(--dsw-alias-label-primary-foreground);',
      'border-bottom:1.5px solid var(--dsw-alias-label-primary-foreground);transform:rotate(45deg);}',
      '.zp-th:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      '.zp-th-n{display:flex;flex-direction:column;gap:1px;padding:0 2px;min-width:0;}',




      '.zp-th-nr{display:flex;align-items:center;gap:6px;min-width:0;line-height:1.2;}',
      '.zp-th-nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}',
      '.zp-th-tag{flex:0 0 auto;font-size:12px;letter-spacing:.02em;opacity:.62;line-height:1.2;}',
      '.zp-th-nm{font-size:12px;font-weight:600;line-height:1.3;',
      'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.zp-th-add{border-style:dashed;align-items:center;justify-content:center;min-height:96px;}',
      '.zp-th-p-add{display:flex;align-items:center;justify-content:center;height:64px;width:100%;',
      'border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;background:transparent;',
      'font-size:20px;line-height:1;color:var(--dsw-alias-label-tertiary);}',

      '.zp-spec{position:relative;display:block;overflow:hidden;border-radius:8px;',
      'background:var(--zp-spec-bg,var(--dsw-alias-bg-layer-2));',
      'border:1px solid var(--zp-spec-line,var(--dsw-alias-border-l2));}',
      '.zp-spec::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;',
      'background:var(--zp-spec-accent,var(--dsw-alias-brand-primary));}',
      '.zp-spec-rail{position:absolute;left:3px;top:0;bottom:0;width:15px;',
      'background:var(--zp-spec-rail,var(--dsw-alias-bg-layer-2));',
      'border-right:1px solid var(--zp-spec-line,var(--dsw-alias-border-l2));}',
      '.zp-spec-bar{position:absolute;left:18px;right:0;top:0;height:10px;',
      'background:var(--zp-spec-rail,var(--dsw-alias-bg-layer-2));',
      'border-bottom:1px solid var(--zp-spec-line,var(--dsw-alias-border-l2));}',
      '.zp-spec-card{position:absolute;left:26px;right:8px;top:18px;bottom:16px;display:flex;',
      'flex-direction:column;justify-content:center;gap:4px;padding:6px;border-radius:4px;',
      'background:var(--zp-spec-card,var(--dsw-alias-bg-layer-3));',
      'border:1px solid var(--zp-spec-line,var(--dsw-alias-border-l2));}',
      '.zp-spec-ln{height:3px;width:100%;border-radius:2px;',
      'background:var(--zp-spec-ink,var(--dsw-alias-label-primary));opacity:.58;}',
      '.zp-spec-ln.is-2{width:64%;opacity:.3;}',
      '.zp-spec-btn{position:absolute;right:6px;bottom:6px;width:24px;height:8px;border-radius:2px;',
      'background:var(--zp-spec-accent,var(--dsw-alias-brand-primary));}',
      '.zp-spec-dots{position:absolute;left:26px;bottom:6px;display:flex;gap:4px;}',
      '.zp-spec-dot{width:5px;height:5px;border-radius:999px;',
      'background:var(--zp-spec-ok,var(--dsw-alias-state-success-primary));}',
      '.zp-spec-dot.is-warn{background:var(--zp-spec-warn,var(--dsw-alias-state-warn-primary));}',
      '.zp-spec-dot.is-err{background:var(--zp-spec-err,var(--dsw-alias-state-error-primary));}',
      '.zp-th-p{height:64px;width:100%;}',

      '.zp-recipes{display:flex;flex-wrap:wrap;gap:8px;}',
      '.zp-recipe{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:6px 10px 6px 6px;',
      'border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:transparent;',
      'color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:1.3;cursor:pointer;',
      'transition:border-color .15s ease,background-color .15s ease;}',
      '.zp-recipe:hover{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-interactive-bg-hover);}',
      '.zp-recipe:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      '.zp-recipe-spine{width:6px;height:32px;flex:0 0 auto;border-radius:3px;',
      'border:1px solid var(--dsw-alias-border-l2);',
      'background:linear-gradient(180deg,var(--zp-pre-bg) 0 34%,var(--zp-pre-brand) 34% 67%,var(--zp-pre-accent) 67% 100%);}',
      '.zp-recipe-nm{white-space:nowrap;}',

      '.zp-cus{display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:8px;',
      'background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);}',
      '.zp-cus-hd{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0;}',
      '.zp-cus-pv{width:112px;height:64px;flex:0 0 112px;}',
      '.zp-cus-info{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 120px;}',
      '.zp-cus-nm{font-size:13px;font-weight:600;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.zp-cus-note{font-size:12px;line-height:1.4;color:var(--dsw-alias-label-secondary);',
      'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.zp-cus-acts{display:flex;gap:8px;flex-wrap:wrap;padding-top:2px;}',

      '.zp-zt{display:flex;flex:1 1 220px;align-items:center;gap:6px;min-width:0;}',
      '.zp-zt-in{flex:1 1 140px;min-width:0;min-height:28px;padding:4px 8px;border-radius:8px;',
      'border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);',
      'color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;}',
      '.zp-zt-in:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '.zp-zt-in:disabled{opacity:.5;}',
      '.zp-zt-btn:disabled{opacity:.5;}',
      '.zp-zt-link{color:var(--dsw-alias-link);}',

      '.zp-grp{display:flex;flex-direction:column;gap:8px;}',

      '.zp-grp+.zp-grp{padding-top:14px;margin-top:14px;border-top:1px solid var(--dsw-alias-border-l1);}',
      '.zp-grp-hd{display:flex;flex-direction:column;gap:2px;}',
      '.zp-grp-t{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);}',
      '.zp-grp-n{font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);max-width:56em;}',
      '.zp-grp-b{display:flex;flex-direction:column;gap:8px;min-width:0;}',

      '.zp-seg{display:inline-flex;flex-wrap:wrap;gap:2px;padding:2px;border-radius:10px;',
      'background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);}',
      '.zp-pill{appearance:none;display:inline-flex;align-items:center;gap:4px;min-height:28px;padding:4px 12px;',
      'border-radius:8px;border:1px solid transparent;background:transparent;',
      'font:inherit;font-size:12px;line-height:1.4;cursor:pointer;',
      'color:var(--dsw-alias-label-secondary);',
      'transition:background-color .12s ease,border-color .12s ease,color .12s ease;}',
      '.zp-pill:hover{background:var(--dsw-alias-interactive-bg-hover);',
      'border-color:transparent;color:var(--dsw-alias-label-primary);}',
      '.zp-pill[data-on="1"]{background:var(--dsw-alias-brand-primary);',
      'border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-foreground);',
      'font-weight:600;}',
      '.zp-pill:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '.zp-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;}',
      '.zp-lbl{flex:0 0 auto;width:auto;min-width:4.8em;font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap;}',



      '.zp-row-off{opacity:.45;filter:grayscale(.75);pointer-events:none;}',
      '.zp-grp-off .zp-grp-b{opacity:.45;filter:grayscale(.75);pointer-events:none;}',
      '.zp-grp-off .zp-grp-t{color:var(--dsw-alias-label-tertiary);}',
      '.zp-grp-off-n{color:var(--dsw-alias-brand-primary);}',
      '.zp-body{flex:1 1 190px;display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0;}',
      '.zp-chk{display:inline-flex;align-items:center;gap:8px;padding:2px;border-radius:6px;',
      'font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer;}',
      '.zp-chk:hover{color:var(--dsw-alias-label-primary);}',
      '.zp-chk input{width:14px;height:14px;margin:0;accent-color:var(--dsw-alias-brand-primary);',
      'cursor:pointer;}',
      '.zp-chk:focus-within{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '.zp-range{flex:1 1 120px;min-width:80px;height:24px;margin:0;appearance:none;',
      'background:transparent;cursor:pointer;accent-color:var(--dsw-alias-brand-primary);}',
      '.zp-range::-webkit-slider-runnable-track{height:4px;border-radius:999px;',
      'background:linear-gradient(to right,var(--dsw-alias-brand-primary) var(--zp-pct,50%),',
      'var(--dsw-alias-border-l2) var(--zp-pct,50%));}',
      '.zp-range::-webkit-slider-thumb{appearance:none;width:12px;height:12px;margin-top:-4px;',
      'border-radius:999px;background:var(--dsw-alias-brand-primary);',
      'border:2px solid var(--dsw-alias-bg-base);box-shadow:0 0 0 1px var(--dsw-alias-border-l2);}',
      '.zp-range::-moz-range-track{height:4px;border-radius:999px;background:var(--dsw-alias-border-l2);}',
      '.zp-range::-moz-range-progress{height:4px;border-radius:999px;background:var(--dsw-alias-brand-primary);}',
      '.zp-range::-moz-range-thumb{width:12px;height:12px;border-radius:999px;',
      'background:var(--dsw-alias-brand-primary);border:2px solid var(--dsw-alias-bg-base);}',
      '.zp-range:focus{outline:none;}',
      '.zp-range:focus-visible::-webkit-slider-thumb{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      '.zp-range:focus-visible::-moz-range-thumb{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      '.zp-val{min-width:38px;text-align:right;font-size:12px;',
      'color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;}',
      '.zp-btn{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:4px 12px;border-radius:8px;',
      'font:inherit;font-size:12px;line-height:1.5;cursor:pointer;',
      'background:var(--dsw-alias-button-elevated-fill);border:1px solid var(--dsw-alias-border-l2);',
      'color:var(--dsw-alias-label-primary);',
      'transition:background-color .12s ease,border-color .12s ease,box-shadow .12s ease;}',
      '.zp-btn:hover{background:var(--dsw-alias-interactive-bg-hover);',
      'border-color:var(--dsw-alias-border-l3);}',
      '.zp-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      '.zp-btn[disabled]{opacity:.42;cursor:default;}',
      '.zp-btn[disabled]:hover{background:var(--dsw-alias-button-elevated-fill);',
      'border-color:var(--dsw-alias-border-l2);}',
      '.zp-btn[data-tone="danger"]{background:var(--dsw-alias-bg-base);',
      'color:var(--dsw-alias-label-error);border-color:var(--dsw-alias-state-error-primary);}',
      '.zp-btn[data-tone="danger"]:hover{background:var(--dsw-alias-bg-base);',
      'border-color:var(--dsw-alias-state-error-primary);',
      'box-shadow:0 0 0 1px var(--dsw-alias-state-error-primary);}',
      '.zp-btn[data-tone="danger"].is-armed{background:var(--dsw-alias-interactive-bg-hover-danger);',
      'border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-primary);',
      'box-shadow:0 0 0 1px var(--dsw-alias-state-error-primary);font-weight:600;}',
      '.zp-btn-pri{background:var(--dsw-alias-button-primary-fill);',
      'color:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-bg-base));border-color:transparent;}',
      '.zp-btn-pri:hover{background:var(--dsw-alias-button-primary-hover);}',


      '.zp-btn-a{text-decoration:none;}',
      '.zp-foot-links{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;flex:1 0 100%;}',
      '.zp-file{position:relative;}',
      '.zp-file input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;}',
      '.zp-file:focus-within{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',





      '.zp-txt{padding:4px 8px;min-height:28px;border-radius:8px;border:1px solid var(--dsw-alias-label-tertiary);',
      'background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:13px;min-width:110px;}',
      '.zp-txt:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '.zp-num{width:104px;text-align:right;}',
      '.zp-sel-wrap{display:inline-flex;min-width:0;}',
      '.zp-sel{appearance:none;padding-right:26px;background-repeat:no-repeat;background-position:right 8px center;',
      'background-size:9px;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),',
      'linear-gradient(135deg,currentColor 50%,transparent 50%);',
      'background-position-x:calc(100% - 14px),calc(100% - 9px);background-size:5px 5px,5px 5px;}',
      '.zp-sws{display:flex;align-items:center;flex-wrap:wrap;gap:12px;}',
      '.zp-sw{position:relative;width:24px;height:24px;min-width:24px;min-height:24px;padding:0;',
      'border-radius:999px;cursor:pointer;border:1px solid var(--dsw-alias-border-l3);background:transparent;',
      'transition:transform .12s ease,box-shadow .12s ease;}',
      '.zp-sw::after{content:"";position:absolute;inset:-6px;border-radius:999px;}',
      '.zp-sw:hover{transform:scale(1.08);}',
      '.zp-sw[data-on="1"]{border-color:var(--dsw-alias-label-primary);',
      'box-shadow:0 0 0 1px var(--dsw-alias-label-primary),0 0 0 4px var(--dsw-alias-bg-layer-1);}',
      '.zp-sw:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:3px;}',
      '.zp-color{width:26px;height:24px;padding:0;border-radius:6px;cursor:pointer;',
      'border:1px solid var(--dsw-alias-label-tertiary);background:transparent;}',
      '.zp-thumb{width:56px;height:34px;border-radius:6px;object-fit:cover;',
      'border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);}',
      '.zp-hint{font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);}',
      '.zp-hint.is-warn{font-weight:600;text-decoration:underline dotted var(--dsw-alias-state-error-primary);',
      'text-underline-offset:2px;}',
      '.zp-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;',
      'clip:rect(0,0,0,0);white-space:nowrap;border:0;}',
      '.zp-note{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:8px 10px;border-radius:8px;',
      'font-size:12px;line-height:1.5;color:var(--dsw-alias-label-primary);',
      'background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);}',

      '.zp-ed{position:fixed;inset:0;z-index:2147483000;pointer-events:none;}',
      'html[data-windows-titlebar] .zp-ed-panel{top:var(--dsh-windows-titlebar-height,34px);}',
      '.zp-ed-panel{pointer-events:auto;position:absolute;left:0;top:0;bottom:0;width:var(--zp-ed-w,392px);max-width:94vw;',
      'display:flex;flex-direction:column;gap:12px;padding:16px;overflow:auto;background:var(--dsw-alias-bg-base);',
      'border-right:1px solid var(--dsw-alias-border-l2);',
      'box-shadow:var(--dsw-elevation-panel);}',






      '.zp-ed-rz{position:fixed;left:6px;top:0;bottom:0;width:10px;cursor:col-resize;z-index:3;',
      'background:transparent;border:0;padding:0;touch-action:none;}',
      'html[data-windows-titlebar] .zp-ed-rz{top:var(--dsh-windows-titlebar-height,34px);}',
      '.zp-ed-rz::before{content:"";position:absolute;left:0;top:0;bottom:0;width:2px;border-radius:2px;',
      'background:var(--dsw-alias-border-l2);opacity:.35;transition:opacity .12s ease,background-color .12s ease;}',

      '.zp-ed-rz::after{content:"";position:absolute;left:0;top:0;bottom:0;width:24px;}',
      '.zp-ed-rz:hover::before,.zp-ed-rz:focus-visible::before{opacity:1;background:var(--dsw-alias-brand-primary);}',
      '.zp-ed-rz:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px;}',
      '.zp-ed-hd{position:sticky;top:-16px;z-index:2;display:flex;align-items:center;justify-content:space-between;',
      'gap:8px;margin:-16px -16px 0;padding:14px 16px 10px;background:var(--dsw-alias-bg-base);',
      'border-bottom:1px solid var(--dsw-alias-border-l1);}',
      '.zp-ed-ttl{font-size:15px;font-weight:600;}',
      '.zp-ed-x{width:26px;height:26px;border-radius:8px;border:1px solid transparent;background:transparent;',
      'color:var(--dsw-alias-label-secondary);font-size:18px;line-height:1;cursor:pointer;}',
      '.zp-ed-x:hover{background:var(--dsw-alias-interactive-bg-hover);}',
      '.zp-ed-sec{display:flex;flex-direction:column;gap:8px;padding-top:14px;',
      'border-top:1px solid var(--dsw-alias-border-l1);}',
      '.zp-ed-hd+.zp-ed-sec{padding-top:0;border-top:0;}',
      '.zp-ed-spec{height:96px;margin:0 0 2px;}',

      '.zp-bands{display:flex;flex-direction:column;gap:10px;}',
      '.zp-band{display:flex;flex-direction:column;gap:4px;}',
      '.zp-band-hd{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;',
      'color:var(--dsw-alias-label-secondary);}',
      '.zp-band-hd::after{content:"";flex:1;height:1px;background:var(--dsw-alias-border-l1);}',
      '.zp-ed-list{display:flex;flex-direction:column;gap:2px;}',
      '.zp-ed-item{display:grid;grid-template-columns:minmax(4.6em,auto) 26px 14px minmax(0,1fr) 56px 24px;',
      'gap:6px;align-items:center;padding:3px 0 3px 2px;border-radius:6px;}',
      '.zp-ed-lbl{font-size:12px;color:var(--dsw-alias-label-tertiary);overflow:hidden;word-break:break-word;',
      'white-space:normal;line-height:1.15;max-width:6.8em;}',
      '.zp-ed-item.is-dirty .zp-ed-lbl{color:var(--dsw-alias-label-primary);font-weight:600;}',

      '.zp-ed-note{grid-column:1/-1;font-size:11px;line-height:1.35;word-break:break-word;',
      'color:var(--dsw-alias-label-tertiary);padding:0 0 1px 2px;}',
      '.zp-ed-item.is-dirty{background:var(--dsw-alias-interactive-bg-hover);}',
      '.zp-ed-def{width:14px;height:22px;border-radius:4px;',
      'border:1px dashed var(--dsw-alias-border-l3);background:transparent;}',
      '.zp-ed-hex{min-width:0;width:100%;}',
      '.zp-ed-ratio{font-size:11px;text-align:right;color:var(--dsw-alias-label-tertiary);',
      'font-variant-numeric:tabular-nums;}',
      '.zp-ed-ratio.is-low{color:var(--dsw-alias-state-warn-primary);font-weight:600;}',
      '.zp-ed-reset{width:24px;height:24px;border-radius:6px;border:1px solid transparent;background:transparent;',
      'color:var(--dsw-alias-label-tertiary);cursor:pointer;}',
      '.zp-ed-reset:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}',
      '.zp-ed-reset[disabled]{opacity:.28;cursor:default;background:transparent;color:var(--dsw-alias-label-tertiary);}',
      '.zp-ed-reset:focus-visible,.zp-ed-x:focus-visible,.zp-color:focus-visible{',
      'outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '.zp-adv-toggle{justify-self:start;font:inherit;font-size:12px;padding:4px 10px;border-radius:8px;cursor:pointer;',
      'background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);',
      'border:1px solid var(--dsw-alias-border-l2);}',
      '.zp-adv-toggle:hover{background:var(--dsw-alias-interactive-bg-hover);}',
      '.zp-adv-grp{display:flex;flex-direction:column;gap:2px;margin-top:2px;}',
      '.zp-adv-hd{display:flex;align-items:center;gap:6px;width:100%;text-align:left;font:inherit;font-size:12px;',
      'padding:4px 8px;border-radius:6px;cursor:pointer;background:transparent;',
      'color:var(--dsw-alias-label-secondary);border:1px solid transparent;}',
      '.zp-adv-hd:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);}',
      '.zp-adv-chev{width:12px;flex:0 0 auto;text-align:center;font-size:11px;color:var(--dsw-alias-label-tertiary);}',
      '.zp-adv-nm{flex:1;min-width:0;}',
      '.zp-adv-n{font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;}',
      '.zp-ed-ai{display:flex;flex-direction:column;gap:6px;flex:1;min-width:0;}',
      '.zp-ed-err{font-size:12px;color:var(--dsw-alias-state-error-primary);line-height:1.45;}',
      '.zp-pal{display:flex;flex-wrap:wrap;gap:8px;padding-top:2px;}',
      '.zp-pal-item{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:56px;}',
      '.zp-pal-sw{width:100%;height:34px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);}',
      '.zp-pal-hex{font-size:11px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;',
      'color:var(--dsw-alias-label-secondary);}',
      '.zp-pal-share{font-size:11px;color:var(--dsw-alias-label-tertiary);}',
      '.zp-pal-name{font-size:11px;color:var(--dsw-alias-label-secondary);max-width:64px;',
      'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.zp-json{width:100%;box-sizing:border-box;padding:8px;border-radius:8px;',
      'border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);',
      'color:var(--dsw-alias-label-primary);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;',
      'font-size:12px;line-height:1.5;resize:vertical;}',
      '.zp-ed-ft{position:sticky;bottom:-16px;z-index:2;display:flex;flex-direction:column;gap:8px;',
      'margin:0 -16px -16px;padding:10px 16px 14px;background:var(--dsw-alias-bg-base);',
      'border-top:1px solid var(--dsw-alias-border-l1);}',
      '.zp-ed-ft-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;justify-content:flex-end;}',
      '.zp-ed-ft-row.is-aux{justify-content:flex-start;}',
      '.zp-ed-ft-note{flex:1 1 120px;font-size:12px;line-height:1.4;color:var(--dsw-alias-label-secondary);}',
      '.zp-ed-confirm{flex:1;font-size:12px;line-height:1.4;color:var(--dsw-alias-state-warn-primary);}',
      '.zp-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;',
      'padding-top:18px;margin-top:18px;border-top:1px solid var(--dsw-alias-border-l1);}',
      '@media (prefers-reduced-motion: reduce){.zp-root *{transition:none !important;',
      'animation:none !important;}}',

      '[data-zr-narrow="1"] .zp-lbl{width:auto;flex:1 0 100%;}',
      '@media (max-width:359px){.zp-lbl{width:auto;flex:1 0 100%;}',
      '.zp-sec{padding-top:14px;margin-top:14px;}.zp-hd{gap:4px;}',
      '.zp-ths{grid-template-columns:repeat(auto-fill,minmax(112px,1fr));}}',
    ].join('');


    function zrOffClass(base, off) {
      return off ? base + ' ' + base + '-off' : base;
    }


    function Section(props) {
      const { title, note, children } = props;
      return h('section', { className: 'zp-sec', 'aria-label': title },
        h('div', { className: 'zp-sec-hd' },
          h('h3', { className: 'zp-sec-t' }, title),
          note ? h('div', { className: 'zp-sec-n' }, note) : null
        ),
        children
      );
    }



    function Row(props) {
      const { label, off, children } = props;
      return h('div', { className: zrOffClass('zp-row', off) },
        h('div', { className: 'zp-lbl' }, label),
        h('div', { className: 'zp-body' }, children)
      );
    }



    function PrefGroup(props) {
      const { title, note, off, offNote, children } = props;
      return h('div', { className: zrOffClass('zp-grp', off) },
        h('div', { className: 'zp-grp-hd' },
          h('div', { className: 'zp-grp-t' }, title),
          note ? h('div', { className: 'zp-grp-n' }, note) : null,
          off && offNote ? h('div', { className: 'zp-grp-n zp-grp-off-n' }, offNote) : null
        ),
        h('div', { className: 'zp-grp-b' }, children)
      );
    }









    function zrPillsNextIndex(key, cur, len) {
      if (!len) return null;
      const last = len - 1;
      const at = cur < 0 ? 0 : cur;
      if (key === 'ArrowRight' || key === 'ArrowDown') return at >= last ? 0 : at + 1;
      if (key === 'ArrowLeft' || key === 'ArrowUp') return at <= 0 ? last : at - 1;
      if (key === 'Home') return 0;
      if (key === 'End') return last;
      return null;
    }

    function Pills(props) {
      const { label, opts, value, onChange } = props;
      const cur = opts.findIndex((o) => o[0] === value);
      const onKeyDown = (ev) => {
        const next = zrPillsNextIndex(ev.key, cur, opts.length);
        if (next === null) return;
        ev.preventDefault();
        const opt = opts[next];
        if (!opt) return;
        onChange(opt[0]);


        try {
          const nodes = ev.currentTarget.querySelectorAll('.zp-pill');
          if (nodes && nodes[next]) nodes[next].focus();
        } catch (e) {              }
      };
      return h('div', { className: 'zp-seg', role: 'radiogroup', 'aria-label': label, onKeyDown: onKeyDown },
        opts.map(([optValue, optText], i) => {
          const on = optValue === value;

          const stop = cur < 0 ? i === 0 : on;
          return h('button', {
            key: String(optValue), type: 'button', className: 'zp-pill', role: 'radio',
            'data-on': on ? '1' : '0', 'aria-checked': on,
            tabIndex: stop ? 0 : -1,
            onClick: () => onChange(optValue),
          }, optText);
        })
      );
    }












    let zrSysFontsCache = null;
    let zrSysFontsState = 'idle';
    let zrSysFontsPromise = null;





    function zrLoadSystemFonts() {
      if (zrSysFontsPromise) return zrSysFontsPromise;
      if (typeof window === 'undefined' || typeof window.queryLocalFonts !== 'function') {
        zrSysFontsState = 'unsupported';
        zrSysFontsCache = [];
        zrSysFontsPromise = Promise.resolve(zrSysFontsCache);
        return zrSysFontsPromise;
      }
      zrSysFontsState = 'busy';
      const adopt = function (fonts) {
        const set = new Set();
        (fonts || []).forEach(function (f) {
          if (f && typeof f.family === 'string' && f.family) set.add(f.family);
        });
        zrSysFontsCache = Array.from(set).sort(function (a, b) { return a.localeCompare(b); });
        zrSysFontsState = zrSysFontsCache.length ? 'ok' : 'failed';
        return zrSysFontsCache;
      };



      const TIMEOUT = 6000;
      let timer = 0;
      const guard = new Promise(function (resolve) {
        timer = setTimeout(function () {
          zrSysFontsState = 'failed';
          zrSysFontsCache = [];
          zrSysFontsPromise = null;
          resolve(zrSysFontsCache);
        }, TIMEOUT);
      });
      const real = window.queryLocalFonts().then(function (fonts) {
        clearTimeout(timer);
        return adopt(fonts);
      }).catch(function (e) {
        clearTimeout(timer);


        const msg = String((e && (e.name + ': ' + e.message)) || e);
        zrSysFontsState = /SecurityError|NotAllowed|denied/i.test(msg) ? 'denied' : 'failed';
        zrSysFontsCache = [];
        zrSysFontsPromise = null;
        return zrSysFontsCache;
      });
      zrSysFontsPromise = Promise.race([real, guard]);
      return zrSysFontsPromise;
    }

    // #region font-choices  (scripts/test-font-family.mjs 会抠出这一段做无头验证，别把标记删了)











    const ZR_CJK_NAME_RE = /[\u2e80-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;
    const ZR_ZH_LATIN_RE = new RegExp('^(?:'
      + 'microsoft\\s+yahei|microsoft\\s+jhenghei|msyh|simsun|nsimsun|simhei|simkai|kaiti|fangsong|dengxian'
      + '|songti|heiti|stheiti|stkaiti|stfangsong|stsong|hiragino\\s+sans\\s+gb|pingfang'
      + '|source\\s+han|noto\\s+(?:sans|serif)\\s+(?:sc|cjk)|sarasa|lxgw|wenquanyi|wqy'
      + ')\\b', 'i');






    function zrIsChineseFamily(fam) {
      const s = String(fam == null ? '' : fam);
      if (!s) return false;
      return ZR_CJK_NAME_RE.test(s) || ZR_ZH_LATIN_RE.test(s);
    }








    function zrGroupSystemFonts(list, seen) {
      const out = { cjk: [], latin: [] };
      const skip = seen || new Set();
      (list || []).forEach(function (fam) {
        if (!fam || skip.has(fam)) return;
        (zrIsChineseFamily(fam) ? out.cjk : out.latin).push(fam);
      });
      out.cjk.sort(function (a, b) { return a.localeCompare(b, 'zh-Hans'); });
      out.latin.sort(function (a, b) { return a.localeCompare(b); });
      return out;
    }





    function zrFontChoices() {
      const options = FONT_CHOICES.slice();
      const seen = new Set(options.map(function (r) { return r[0]; }));
      const split = zrGroupSystemFonts(zrSysFontsCache || [], seen);
      const groups = [];

      if (split.cjk.length) {
        groups.push({ label: t('panel.type.groupCjk'), options: split.cjk.map(function (f) { return [f, f]; }) });
      }
      if (split.latin.length) {
        groups.push({ label: t('panel.type.groupSys'), options: split.latin.map(function (f) { return [f, f]; }) });
      }
      return { options: options, groups: groups };
    }
    // #endregion font-choices







    function zrFontExists(fam) {
      const name = String(fam == null ? '' : fam).split(',')[0].replace(/["']/g, '').trim();
      if (!name) return true;
      try {
        const cvs = document.createElement('canvas');
        const c2d = cvs.getContext('2d');
        if (!c2d) return true;
        const probe = 'mmmmmmmmmmlli1O0';
        const generics = ['monospace', 'serif', 'sans-serif'];
        for (let i = 0; i < generics.length; i++) {
          c2d.font = '72px ' + generics[i];
          const w1 = c2d.measureText(probe).width;
          c2d.font = '72px "' + name + '", ' + generics[i];
          const w2 = c2d.measureText(probe).width;
          if (Math.abs(w1 - w2) > 0.5) return true;
        }
        return false;
      } catch (e) { return true; }
    }





    function zrHostTextFont() {
      try {
        return String(getComputedStyle(document.body).getPropertyValue('--dsh-font-family-text') || '')
          .split(',')[0].replace(/["']/g, '').trim();
      } catch (e) { return ''; }
    }



    function Select(props) {
      const { label, options, groups, value, noEmpty, emptyLabel, onChange } = props;
      const opts = options || [];
      const grps = (groups || []).filter(function (g) { return g && g.options && g.options.length; });
      const all = opts.concat.apply(opts, grps.map(function (g) { return g.options; }));
      const cur = value || '';
      const known = all.map(([optValue]) => optValue).includes(cur);
      return h('div', { className: 'zp-sel-wrap' },
        h('select', {
          className: 'zp-txt zp-sel',
          'aria-label': label,
          value: cur,
          onChange: (ev) => onChange(ev.target.value),
        },
          noEmpty ? null : h('option', { value: '__empty__' }, emptyLabel || t('panel.sel.follow')),
          opts.map(([optValue, optText]) => h('option', { key: optValue, value: optValue }, optText)),
          grps.map((g) => h('optgroup', { key: g.label, label: g.label },
            g.options.map(([optValue, optText]) => h('option', { key: optValue, value: optValue }, optText)))),
          cur && !known ? h('option', { key: '__cur__', value: cur }, t('panel.sel.current', { value: cur })) : null
        )
      );
    }

    function hueGap(a, b) {
      const d = Math.abs(a - b) % 360;
      return Math.min(d, 360 - d);
    }







    function accentOptions(themeId, scheme, current) {
      const tk = tokensFor(themeId, scheme);
      const keys = [
        '--dsw-alias-brand-primary', '--dsw-alias-brand-primary-invert',
        '--dsw-alias-state-business-primary', '--dsw-alias-state-success-primary',
        '--dsw-alias-state-warn-primary', '--dsw-alias-state-error-primary',
        '--dsw-alias-link',
      ];
      const out = [];
      const picked = [];
      const push = (v) => {
        const s = String(v || '');

        if (!/^#[0-9a-fA-F]{6}$/.test(s)) return;
        const hsl = hexHsl(s);
        if (!hsl) return;

        if (picked.some((p) => hueGap(p[0], hsl[0]) < 16 && Math.abs(p[2] - hsl[2]) < 0.1)) return;
        picked.push(hsl);
        out.push(s);
      };
      if (current) push(current);
      for (const k of keys) push(tk[k]);
      const brand = hexHsl(tk['--dsw-alias-brand-primary']);
      if (brand) {

        const s = brand[1] < 0.12 ? 0.55 : brand[1];
        const l = Math.min(0.62, Math.max(0.38, brand[2]));
        const offsets = [45, 90, 135, 180, 225, 270, 315];
        for (const offset of offsets) {
          if (out.length < 8) push(hslHex((brand[0] + offset) % 360, s, l));
        }
      }
      return out.slice(0, 8);
    }





    function themeLabelOf(raw) {
      return raw && raw.charAt(0) === '@' ? t(`theme.${raw.slice(7)}`) : raw;
    }




    function specimenVars(tk) {
      const tokenMap = {
        '--zp-spec-bg': '--dsw-alias-bg-base',
        '--zp-spec-rail': '--dsw-alias-bg-layer-2',
        '--zp-spec-card': '--dsw-alias-bg-layer-3',
        '--zp-spec-line': '--dsw-alias-border-l2',
        '--zp-spec-ink': '--dsw-alias-label-primary',
        '--zp-spec-accent': '--dsw-alias-brand-primary',
        '--zp-spec-ok': '--dsw-alias-state-success-primary',
        '--zp-spec-warn': '--dsw-alias-state-warn-primary',
        '--zp-spec-err': '--dsw-alias-state-error-primary',
      };

      const pv = Object.fromEntries(
        Object.entries(tokenMap)
          .filter(([, token]) => tk[token])
          .map(([specVar, token]) => [specVar, tk[token]])
      );

      const card = tk['--dsw-alias-bg-layer-2'];
      return card ? { ...pv, '--zp-spec-card': pv['--zp-spec-card'] || card } : pv;
    }

    function Specimen(props) {
      const { className, vars } = props;
      return h('span', {
        className: `zp-spec ${className || ''}`,
        style: vars || {}, 'aria-hidden': 'true',
      },
        h('span', { className: 'zp-spec-rail' }),
        h('span', { className: 'zp-spec-bar' }),
        h('span', { className: 'zp-spec-card' },
          h('span', { className: 'zp-spec-ln' }),
          h('span', { className: 'zp-spec-ln is-2' }),
          h('span', { className: 'zp-spec-btn' })
        ),
        h('span', { className: 'zp-spec-dots' },
          h('span', { className: 'zp-spec-dot' }),
          h('span', { className: 'zp-spec-dot is-warn' }),
          h('span', { className: 'zp-spec-dot is-err' })
        )
      );
    }




    function Swatch(props) {
      const { scheme, id, active, onPick } = props;
      const def = props.def || {};
      const tk = def[scheme] || def.dark || {};
      const label = themeLabelOf(def.label || id);






      const tagId = (typeof zrTempTag === 'function') ? zrTempTag(tk) : '';
      const tagText = tagId ? t(`panel.tag.${tagId}`) : '';
      const title = `${label} (${id})${tagText ? ' · ' + tagText : ''}`;
      return h('button', {
        type: 'button', className: 'zp-th', 'data-on': active ? '1' : '0', role: 'radio',
        'aria-checked': active, 'aria-pressed': active, title,
        'aria-label': title,
        onClick: () => onPick(id),
      },
        h(Specimen, { className: 'zp-th-p', vars: specimenVars(tk) }),

        h('span', { className: 'zp-th-n' },
          h('span', { className: 'zp-th-nr' },
            h('span', { className: 'zp-th-nm' }, label),
            tagText ? h('span', { className: 'zp-th-tag' }, tagText) : null
          )
        )
      );
    }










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


        props.note ? h('div', { className: 'zp-ed-note' }, props.note) : null
      );
    }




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
        } catch (e) {              }
        const onKey = function (ev) {

          if (ev.key === 'Escape') {
            if (ev.isComposing) return;
            ev.preventDefault(); ev.stopPropagation();
            try { if (requestCloseRef && requestCloseRef.current) requestCloseRef.current(); } catch (e) {              }
            return;
          }
          if (ev.key !== 'Tab' || !el) return;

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
          try { if (prev && prev.focus) prev.focus(); } catch (e) {              }
        };
      }, []);
    }



    const ANCHOR_BANDS = [
      { key: 'base', groups: ['bg'] },
      { key: 'text', groups: ['text'] },
      { key: 'line', groups: ['border'] },
      { key: 'brand', groups: ['brand', 'brand2'] },
      { key: 'semantic', groups: ['danger', 'warn', 'success'] },
    ];

    function ThemeEditor(props) {
      const [draft, setDraft] = useState(function () { return JSON.parse(JSON.stringify(props.spec)); });

      const fontSets = zrFontChoices();


      const panelRef = useRef(null);
      const nameRef = useRef(null);
      const requestCloseRef = useRef(null);


      const edWidthRef = useRef(0);
      if (!edWidthRef.current) edWidthRef.current = zrClampEdW(readPref().editorWidth);
      useModalA11y(panelRef, requestCloseRef, nameRef);




      const [editScheme, setEditScheme] = useState(function () {
        const spec = props.spec || {};
        const hasDark = spec.autoDark === false && spec.dark && Object.keys(spec.dark).length;
        return hasDark && props.scheme === 'dark' ? 'dark' : 'light';
      });


      const [dirty, setDirty] = useState(false);

      const [advOpen, setAdvOpen] = useState(false);
      const [advGroup, setAdvGroup] = useState({});
      const [confirmDiscard, setConfirmDiscard] = useState(false);

      const [history, setHistory] = useState([]);

      const [toolsOpen, setToolsOpen] = useState(false);


      const baseTokens = React.useMemo(function () { return buildCustomTokens(draft, editScheme); }, [draft, editScheme]);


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


        const n = JSON.parse(JSON.stringify(draftRef.current));
        n.bg = { source: '', key: '', opacity: null, style: '', ...(n.bg || {}), ...patch };
        commit(n);
      };



      const handleBgFile = function (ev, slot) {
        const file = ev.target.files && ev.target.files[0];
        try { ev.target.value = ''; } catch (e) {              }
        if (!file) return;
        if (file.size > IMG_MAX_BYTES) {


          try { window.alert(t('panel.alert.imgMax')); } catch (e) {              }
          return;
        }
        const reader = new FileReader();
        reader.onload = function () {
          const rawUrl = String(reader.result || '');
          if (rawUrl.indexOf('data:image/') !== 0) return;






          const kind = zrKindForDataUrl(rawUrl);
          const key = 'img_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);


          const slotKey = slot === 'keyLight' ? 'keyLight' : 'key';
          const req = ++bgReqRef.current[slotKey];




          zrDownscaleImage(rawUrl, 2560).then(function (smallUrl) {
            const url = smallUrl || rawUrl;
            return idbPut(key, url).then(function () {
              if (bgReqRef.current[slotKey] !== req) {

                try { idbDelete(key).then(function () { imageCache.delete(key); zrBgRevoke(key); }).catch(function () {              }); } catch (e) {              }
                return;
              }


              zrBgCacheSet(key, url);



              try {
                zrPushUserImage(key, url).then(function (ok) {


                  if (!ok) { try { console.warn('[zhuoer-theme] background upload to server failed (local copy still works)'); } catch (e) {              } }
                });
              } catch (e) {              }



              const cur = (draftRef.current && draftRef.current.bg) || {};
              const prevKey = slotKey === 'keyLight' ? cur.keyLight : cur.key;
              if (prevKey && prevKey !== key) {
                try { idbDelete(prevKey).then(function () { imageCache.delete(prevKey); zrBgRevoke(prevKey); }).catch(function () {              }); } catch (e) {              }
              }
              if (slotKey === 'keyLight') {

                setBg({ keyLight: key, kindLight: kind });
              } else {


                const keepLight = cur.kindLight === 'photo' && cur.keyLight;
                const staleLight = keepLight ? '' : (cur.keyLight || '');
                if (staleLight) {
                  try { idbDelete(staleLight).then(function () { imageCache.delete(staleLight); zrBgRevoke(staleLight); }).catch(function () {              }); } catch (e) {              }
                }
                setBg(keepLight
                  ? { source: 'image', key: key, kind: kind }
                  : { source: 'image', key: key, keyLight: '', kindLight: '', kind: kind });
              }
            });
          }).catch(function (e) {
            try { window.alert(t('panel.alert.imgStore')); } catch (e2) {              }
          });
        };
        reader.readAsDataURL(file);
      };
      const anchors = draft[editScheme] || {};




      const [aiPrompt, setAiPrompt] = useState('');
      const [aiBusy, setAiBusy] = useState(false);
      const [aiResult, setAiResult] = useState(null);
      const [aiErr, setAiErr] = useState('');
      const [palette, setPalette] = useState(null);
      const [paletteBusy, setPaletteBusy] = useState(false);
      const [paletteErr, setPaletteErr] = useState('');

      const draftRef = useRef(draft);
      draftRef.current = draft;

      const bgReqRef = useRef({ key: 0, keyLight: 0 });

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

      const resetAllAnchors = function () {
        if (!Object.keys(anchors).length) return;
        const next = JSON.parse(JSON.stringify(draft));
        next[editScheme] = {};
        commit(next);
      };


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



        const suggested = cleanAiLabel(aiResult.label, aiPrompt);
        if (suggested && (!n.label || /^自定义\s*\d*$/.test(String(n.label).trim()))) n.label = suggested;



        const hasDark = aiResult.dark && typeof aiResult.dark === 'object' && Object.keys(aiResult.dark).length >= 4;
        if (hasDark) {
          n.dark = { ...(n.dark || {}), ...aiResult.dark };
          n.autoDark = false;
        } else {
          n.autoDark = true;
        }

        commitWith(n, 'light');
        if (props.onSwitchToLight) props.onSwitchToLight();
        setAiResult(null); setAiPrompt('');
      };

      let aiNonce = '';
      const fetchAiNonce = function (force) {
        if (aiNonce && !force) return Promise.resolve(aiNonce);
        return fetch('/dsh-zhuoer-theme/api/nonce', { headers: { 'x-zhuoer-client': '1' } })
          .then(function (r) { return r.json(); })
          .then(function (d) { aiNonce = (d && d.nonce) || ''; return aiNonce; });
      };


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

        const aiStartedAt = Date.now();

        fetchAiNonce()
          .then(function (nonce) { return callGenTheme(prompt, nonce); })
          .then(function (r1) {
            if (!zrIsStaleNonce(r1.status)) return r1;

            aiNonce = '';
            return fetchAiNonce(true).then(function (nonce2) { return callGenTheme(prompt, nonce2); });
          })
          .then(function (r) {
            const data = r && r.data;
            if (!data || !data.ok) {
              throw new Error((data && (data.message || data.error)) || t('panel.ai.failed'));
            }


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
        try { ev.target.value = ''; } catch (e) {              }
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

        commitWith(n, 'light');
        if (props.onSwitchToLight) props.onSwitchToLight();
        setPalette(null);
      };



      const setEdW = function (w, persist) {
        const v = zrClampEdW(w);
        edWidthRef.current = v;
        try { if (panelRef.current) panelRef.current.style.setProperty('--zp-ed-w', v + 'px'); } catch (e) {              }
        if (persist) { try { writePref({ editorWidth: v }); } catch (e) {              } }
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
        } catch (e) {              }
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

                  props.onPreview(JSON.parse(JSON.stringify(draftRef.current)), v);
                },
              })
            )
          ),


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


          h('div', { className: 'zp-ed-sec' },
            h('div', { className: 'zp-sec-hd' },
              h('h3', { className: 'zp-sec-t' }, t('panel.ed.bgSection')),
              h('div', { className: 'zp-sec-n' }, t('panel.ed.bgNote'))
            ),
            h(Row, { label: t('panel.ed.bgSection') },
              h(Pills, {
                label: t('panel.ed.bgSourceAria'),


                opts: (function () {
                  const list = [['none', t('panel.ed.bgNone')], ['theme', t('panel.ed.bgThemeOwn')], ['image', t('panel.ed.bgCustom')]];
                  if (!bg.source) list.push(['', t('panel.ed.bgFollowGlobal')]);
                  return list;
                })(),
                value: (bg.source || ''),
                onChange: function (v) {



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
                            try { idbDelete(oldKey).then(function () { imageCache.delete(oldKey); zrBgRevoke(oldKey); }).catch(function () {              }); } catch (e) {              }
                            setBg({ keyLight: '', kindLight: '' });
                          },
                        }, t('panel.ed.removeImage'))
                      : null
                  )
                )
              : null,





            (bg.source === 'image')
              ? h(Row, { label: t('panel.ed.bgKindRow') },
                  h(Pills, {
                    label: t('panel.ed.bgKindAria'),
                    opts: [['texture', t('panel.ed.bgKindTexture')], ['photo', t('panel.ed.bgKindPhoto')]],
                    value: bg.kind === 'texture' ? 'texture' : 'photo',
                    onChange: function (v) {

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



    class PanelBoundary extends React.Component {
      constructor(props) { super(props); this.state = { err: null }; }
      static getDerivedStateFromError(err) { return { err: err }; }


      componentDidCatch(err) {
        try { console.error('[zhuoer-theme] 面板渲染出错', err); } catch (e) {              }
      }
      render() {
        if (this.state.err) {
          const msg = String((this.state.err && this.state.err.message) || this.state.err);
          const self = this;
          return h('div', { className: 'zp-root' },
            h('div', { className: 'zp-hint' }, t('panel.err.title', { msg: msg })),

            h('div', { className: 'zp-cus-acts' },
              h('button', { type: 'button', className: 'zp-btn', onClick: function () { self.setState({ err: null }); } }, t('panel.err.retry')),
              h('button', { type: 'button', className: 'zp-btn', onClick: function () { try { window.location.reload(); } catch (e) {              } } }, t('panel.err.reload'))
            ),
            h('div', { className: 'zp-hint' }, t('panel.err.hint'))
          );
        }
        return this.props.children;
      }
    }

    function SkinSettings() {
      const [pref, setPref] = useState(readPref());

      const [editing, setEditing] = useState(null);


      const [modeBeforeEdit, setModeBeforeEdit] = useState(null);

      const [createdId, setCreatedId] = useState(null);
      const [themeBeforeEdit, setThemeBeforeEdit] = useState(null);

      const [jsonIO, setJsonIO] = useState(null);


      const [ztUrl, setZtUrl] = useState('');
      const [ztBusy, setZtBusy] = useState(false);
      const [ztErr, setZtErr] = useState('');


      const [resetArmed, setResetArmed] = useState(false);


      const [deleteArmed, setDeleteArmed] = useState(false);

      const [droppedDismissed, setDroppedDismissed] = useState(false);

      const [bgMissingDismissed, setBgMissingDismissed] = useState(false);


      const bgMissing = (() => {
        try {
          return document.documentElement.getAttribute('data-zr-bg-missing') === '1';
        } catch (e) { return false; }
      })();

      const [liveMsg, setLiveMsg] = useState('');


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
        return function () { try { ro.disconnect(); } catch (e) {              } };
      }, []);
      useEffect(function () {
        const fn = function () { setPref(readPref()); };
        listeners.add(fn);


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

      useEffect(function () { setDeleteArmed(false); }, [pref.theme]);



      const set = function (patch) {
        const res = writePref(patch);
        setPref(readPref());
        emitChange();
        if (!res.ok) { try { alert(t('panel.alert.prefStore')); } catch (e) {              } }
        return res;
      };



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

      const scanHint = function () {
        if (zrSysFontsState === 'ok') return t('panel.type.scanOk', { n: (zrSysFontsCache || []).length });
        if (zrSysFontsState === 'unsupported' || zrSysFontsState === 'denied' || zrSysFontsState === 'failed') {
          return t('panel.type.scanFail');
        }

        return t('panel.type.fontHint');
      };

      const hostText = zrHostTextFont();


      const fontSets = zrFontChoices();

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


      const addLocalCustom = function (spec) {
        const merged = { ...pref, theme: spec.id, customThemes: customs.concat([spec]) };
        setPref(merged);
        schedulePreview(merged);
        return spec;
      };


      const previewMode = function (v) {
        writeHostMode(v);
        setPref({ ...pref, mode: v });
      };

      const openEditor = function (spec) {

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



          bg: { source: 'none' },
        };
        setCreatedId(spec.id);
        addLocalCustom(spec);
        openEditor(spec);
      };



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


        const safe = sanitizeCustomSpec(draft);
        if (!safe) return;
        const next = customs.map(function (c) { return c.id === safe.id ? safe : c; });


        const res = set({ customThemes: next, theme: safe.id, mode: modeBeforeEdit || pref.mode });
        if (!res.ok) return;
        setCreatedId(null);

        if (modeBeforeEdit) { try { writeHostMode(modeBeforeEdit); } catch (e) {              } }
        setEditing(null);
        setModeBeforeEdit(null);
      };
      const cancelCustom = function () {


        const back = modeBeforeEdit;

        if (createdId) {
          const rest = customs.filter(function (c) { return c.id !== createdId; });
          set({ customThemes: rest, theme: themeBeforeEdit || 'zhuoer' });
        }
        setCreatedId(null);
        setEditing(null);
        setModeBeforeEdit(null);
        if (back) { try { writeHostMode(back); } catch (e) {              } }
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

        setEditing(null);


        const spec = JSON.parse(JSON.stringify(currentCustom));
        if (spec.bg && spec.bg.key) spec.bg = { source: 'none' };
        setJsonIO({ mode: 'export', text: JSON.stringify(spec, null, 2) });
      };
      const doImport = function () {
        let parsed = null;
        try { parsed = JSON.parse(jsonIO.text); } catch (e) { parsed = null; }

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

        const finish = function (errKey, params) {
          setZtBusy(false);
          setZtErr(errKey ? t(errKey, params) : '');
        };
        fetch('/dsh-zhuoer-theme/api/ztheme-import?url=' + encodeURIComponent(raw), {
          headers: { 'x-zhuoer-client': '1' }, cache: 'no-store',
        }).then(function (res) {

          if (res.status === 400) { finish('panel.zt.errUrl'); return; }
          if (res.status === 404) { finish('panel.zt.errMissing'); return; }
          if (res.status === 429 || res.status >= 502) { finish('panel.zt.errNet'); return; }
          res.json().then(function (j) {
            if (!res.ok || !j || !j.spec) { finish('panel.zt.errConvert'); return; }

            const safe = sanitizeCustomSpec(j.spec);
            if (!safe) { finish('panel.zt.errConvert'); return; }
            const existing = customs.some(function (c) { return c.id === safe.id; });
            if (!existing && customs.length >= CUSTOM_MAX) {
              finish('panel.custom.limitErr', { n: CUSTOM_MAX });
              return;
            }
            const next = existing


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

            setJsonIO({ mode: 'export', backup: true, text: JSON.stringify(pack({}), null, 2) });
          });
        } catch (e) {              }
      };
      const doImportAll = function (pack) {
        const imgs = pack.images && typeof pack.images === 'object' ? pack.images : {};
        const keys = Object.keys(imgs).filter(function (k) {
          return /^img_[a-z0-9]{4,32}$/.test(k) && typeof imgs[k] === 'string' && imgs[k].indexOf('data:image/') === 0;
        });
        Promise.all(keys.map(function (k) {
          return idbPut(k, imgs[k]).then(function () { zrBgCacheSet(k, imgs[k]); }).catch(function () {                 });
        })).then(function () {


          const prefIn = pack.pref && typeof pack.pref === 'object' && !Array.isArray(pack.pref) ? pack.pref : {};
          const customsIn = Array.isArray(prefIn.customThemes) ? prefIn.customThemes : [];
          const cleanCustoms = customsIn.slice(0, CUSTOM_MAX).map(sanitizeCustomSpec).filter(Boolean);
          const next = { ...prefIn, customThemes: cleanCustoms, savedAt: Date.now() };
          let ok = false;
          try { window.localStorage.setItem(STORE, JSON.stringify(next)); ok = true; } catch (e) { ok = false; }
          if (!ok) {

            setJsonIO({ mode: 'import', text: jsonIO.text, err: t('panel.alert.prefStore') });
            return;
          }
          try { zrPushPrefMirror(next); } catch (e) {              }
          setPref(readPref());
          emitChange();
          setJsonIO(null);
        });
      };
      const deleteCustom = function () {        if (!currentCustom) return;
        if (!deleteArmed) { setDeleteArmed(true); return; }
        setDeleteArmed(false);



        const bg = (currentCustom && currentCustom.bg) || null;
        if (bg) {
          for (const slot of ['key', 'keyLight']) {
            const k = bg[slot];
            if (!k) continue;
            try {
              idbDelete(k).then(function () { imageCache.delete(k); zrBgRevoke(k); }).catch(function () {              });
            } catch (e) {              }
          }
        }
        set({
          customThemes: customs.filter(function (c) { return c.id !== currentCustom.id; }),
          theme: currentCustom.base,
        });
        setEditing(null);
      };



      const modes = function () { return [['light', t('panel.theme.optLight')], ['dark', t('panel.theme.optDark')], ['auto', t('panel.theme.optAuto')]]; };

        const sources = function () { return [['none', t('panel.bg.optNone')], ['theme', t('panel.bg.optTheme')], ['image', t('panel.bg.optImage')]]; };
      const styles = function () { return [['fade', t('panel.bg.optFade')], ['full', t('panel.bg.optFull')]]; };

    const scales = function () {
      return [[90, t('panel.scale.small')], [100, t('panel.scale.default')], [110, t('panel.scale.large')], [125, t('panel.scale.xl')], [140, t('panel.scale.xxl')]];
    };
      const labelOf = function (list, v) {
        for (let i = 0; i < list.length; i++) { if (list[i][0] === v) return list[i][1]; }
        return String(v);
      };



      const scheme = liveScheme;

      const modeNow = hostMode() || pref.mode;

      function syncMode(v) {
        writeHostMode(v);
        set({ mode: v });
      }
      const customs = pref.customThemes || [];
      const currentCustom = customSpec(pref);

      const currentCustomTokens = currentCustom ? buildCustomTokens(currentCustom, scheme) : null;
      const themeDef = THEMES[pref.theme] || {};
      const themeName = themeLabelOf((currentCustom && currentCustom.label) || themeDef.label || pref.theme);
      const accents = accentOptions(effectiveThemeId(pref), scheme, pref.accent);
      const accentNow = pref.accent || accents[0] || '#000000';
      const bgOn = pref.bgSource !== 'none';



      const specBgOpacity = (currentCustom && currentCustom.bg && typeof currentCustom.bg.opacity === 'number')
        ? currentCustom.bg.opacity : null;
      const shownBgOpacity = specBgOpacity === null ? pref.bgOpacity : specBgOpacity;
      const setBgOpacity = function (v) {
        if (specBgOpacity === null) { set({ bgOpacity: v }); return; }
        const next = (pref.customThemes || []).map(function (c) {
          if (c.id !== currentCustom.id) return c;
          return { ...c, bg: { ...c.bg, opacity: v } };
        });

        set({ customThemes: next, bgOpacity: v });
      };
      const scalePx = Math.round(16 * pref.fontScale / 100);


      const pickImage = function (file) {
        if (file.size > IMG_MAX_BYTES) {
          try { window.alert(t('panel.alert.imgMax')); } catch (e) {              }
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

              try {
                const probeKey = STORE + ':probe';
                window.localStorage.setItem(probeKey, dataUrl);
                window.localStorage.removeItem(probeKey);
              } catch (err) {
                try { window.alert(t('panel.alert.imgStore')); } catch (e2) {              }
                return;
              }
              set({ bgImage: dataUrl, bgSource: 'image' });
            };
            img.src = String(reader.result);
          } catch (e) { set({ bgImage: String(reader.result), bgSource: 'image' }); }
        };
        reader.readAsDataURL(file);
      };



      const pickBrand = function (file) {
        if (file.size > IMG_MAX_BYTES) {
          try { window.alert(t('panel.alert.imgMax')); } catch (e) {              }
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
          } catch (e) {              }
        };
        reader.readAsDataURL(file);
      };




      const resetAll = function () {
        try { window.localStorage.removeItem(STORE); } catch (e) {              }


        try { zrClearPrefMirror(); } catch (e) {              }

        try { idbClearAll().then(function () { imageCache.clear(); zrBgRevokeAll(); }).catch(function () {              }); } catch (e) {              }



        try { zrDeleteUserImages(); } catch (e) {              }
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

              sharp: pref.sharp === true,
              onSharp: function (v) { set({ sharp: v }); },




              onSwitchToLight: function () {
                if (modeNow !== 'light') previewMode('light');
              },
            })
          : null,
        h('div', { className: 'zp-hd' },
          h('div', { className: 'zp-hd-row' },
            h('div', { className: 'zp-hd-t' }, t('panel.header.title')),

            h('span', { className: 'zp-hd-cur', style: { '--zp-hd-accent': accentNow } }, themeName)
          ),
          h('div', { className: 'zp-hd-m' },
            h('span', null, labelOf(modes(), modeNow)),
            h('span', null, t('panel.header.count', { n: THEME_IDS.length })),
            h('span', { className: 'zp-live' }, t('panel.header.live'))
          )
        ),

        h('div', { className: 'zp-sr', 'aria-live': 'polite', 'aria-atomic': 'true' }, liveMsg),



        (!pref.introSeen)
          ? h('div', { className: 'zp-note', role: 'status' },
              t('panel.intro.note', { theme: themeName, reset: t('panel.reset.label') }),
              h('button', {
                type: 'button', className: 'zp-btn',
                onClick: function () {
                  try { writePref({ introSeen: true }); } catch (e) {              }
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


                names: pref.droppedCustomIds.map(function (id) {
                  const hit = (pref.customThemes || []).filter(function (c) { return c && c.id === id; })[0];
                  return hit ? themeLabelOf(hit.label || id) : id;
                }).join('、'),
              }),
              h('button', { type: 'button', className: 'zp-btn', onClick: function () { setDroppedDismissed(true); } }, t('panel.custom.droppedClose'))
            )
          : null,




        (!bgMissingDismissed && bgMissing)
          ? h('div', { className: 'zp-note', role: 'status' },
              t('panel.bg.missing'),
              h('button', {
                type: 'button', className: 'zp-btn',
                onClick: function () { setBgMissingDismissed(true); },
              }, t('panel.bg.missingClose'))
            )
          : null,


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

          h('div', { className: 'zp-hint' },
            t('panel.zt.hint') + ' ',
            h('a', {
              href: 'https://www.ztheme.com.cn/themes/pixel-hellfire',
              target: '_blank', rel: 'noreferrer', className: 'zp-zt-link',
            }, t('panel.zt.example'))
          ),
          ztErr ? h('div', { className: 'zp-ed-err', role: 'alert' }, ztErr) : null
        ),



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


        h(Section, { title: t('panel.prefs.title'), note: t('panel.prefs.note') },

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

                        try { ev.target.value = ''; } catch (e) {              }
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

                  style: { '--zp-pct': (Number(shownBgOpacity) || 0) + '%' },
                  onChange: function (ev) { setBgOpacity(Number(ev.target.value) || 0); },
                }),
                h('span', { className: 'zp-val' }, shownBgOpacity + '%'),


                h('span', { className: 'zp-hint' }, currentPhotoCap < 0.699
                  ? t('panel.bg.opacityCapCapped', { p: Math.round(currentPhotoCap * 100) })
                  : t('panel.bg.opacityCap'))
              ),

              h(Row, { label: t('panel.bg.glassRow'), off: pref.pureColor === true },
                h('input', {
                  type: 'range', className: 'zp-range', min: 0, max: 100,
                  value: Number(pref.sidebarGlass) || 0, 'aria-label': t('panel.bg.glassAria'),
                  style: { '--zp-pct': (Number(pref.sidebarGlass) || 0) + '%' },
                  onChange: function (ev) { set({ sidebarGlass: Number(ev.target.value) || 0 }); },
                }),
                h('span', { className: 'zp-val' }, (Number(pref.sidebarGlass) || 0) + '%'),


                h('span', { className: 'zp-hint' }, t('panel.bg.glassHint'))
              ),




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



          h(PrefGroup, { title: t('panel.auto.title'), note: t('panel.auto.note') },
            h(Row, { label: t('panel.auto.toggle') },
              h('label', { className: 'zp-chk' },
                h('input', {
                  type: 'checkbox', checked: pref.autoTheme === true,
                  onChange: function (ev) {
                    const on = Boolean(ev.target.checked);
                    if (on) {

                      set({ autoTheme: true, autoThemePrev: pref.theme });
                      return;
                    }


                    const back = pref.autoThemePrev;
                    const ok = zrAutoRestoreOk(back, THEME_IDS, customs.map(function (c) { return c.id; }));
                    set(ok ? { autoTheme: false, theme: back } : { autoTheme: false });
                  },
                }),
                t('panel.auto.toggleHint')
              )
            ),
            h('div', { className: 'zp-grp-b' },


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

                    try { ev.target.value = ''; } catch (e) {              }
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



              pref.fontScale !== 100 && HOST_TEXT_STATS
                && (HOST_TEXT_STATS.rules === 0 || HOST_TEXT_STATS.mode !== 'cssom')
                ? h('span', { className: 'zp-hint is-warn' }, t('panel.type.scaleMiss'))
                : null
            ),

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


              h('input', {
                type: 'number', className: 'zp-txt zp-num', min: 640, max: 1600, step: 10,


                defaultValue: (function () {
                  const cur = zrHostWidthPref() || pref.chatWidth || 0;
                  return cur > 0 ? String(cur) : '';
                })(),
                placeholder: t('panel.type.widthPh'),
                'aria-label': t('panel.type.widthAria'),
                onBlur: function (ev) { commitChatWidth(ev.target.value); },
                onKeyDown: function (ev) { if (ev.key === 'Enter') { try { ev.currentTarget.blur(); } catch (e) {              } } },
              }),
              h('span', { className: 'zp-hint' }, t('panel.type.widthHint'))
            ),
            h(Row, { label: t('panel.type.fontRow') },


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




              hostText
                ? h('span', { className: 'zp-hint is-warn' }, t('panel.type.fontHostOn', { font: hostText }))
                : (pref.uiFont && !zrFontExists(pref.uiFont)
                  ? h('span', { className: 'zp-hint is-warn' }, t('panel.type.fontMissing', { font: pref.uiFont }))
                  : h('span', { className: 'zp-hint' }, scanHint()))
            ),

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

          h('button', { type: 'button', className: 'zp-btn', onClick: exportAll }, t('panel.reset.exportAll')),
          h('button', {
            type: 'button', className: 'zp-btn',
            'data-tone': resetArmed ? 'danger' : 'normal',
            onClick: function () { if (resetArmed) { resetAll(); } else { setResetArmed(true); } },
          }, resetArmed ? t('panel.reset.armed') : t('panel.reset.label')),
          h('div', { className: 'zp-hint', 'aria-live': 'polite' },
            resetArmed


              ? ((pref.customThemes || []).length > 0
                ? t('panel.reset.hint', { n: (pref.customThemes || []).length })
                : t('panel.reset.hintEmpty'))
              : t('panel.foot.build', { ver: PVERSION })
          ),

          zrPrefSource() === 'mirror'
            ? h('div', { className: 'zp-hint' }, t('panel.foot.fromMirror'))
            : null,


          zrPrefMirrorInfo().state === 'too-big'
            ? h('div', { className: 'zp-hint is-warn', role: 'status' },
                t('panel.foot.mirrorTooBig', { n: Math.round(zrPrefMirrorInfo().bytes / 1024) }))
            : null,
          zrPrefMirrorInfo().state === 'failed'
            ? h('div', { className: 'zp-hint is-warn', role: 'status' },
                t('panel.foot.mirrorFailed'))
            : null,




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


        return zrApplyPlugin(ctx);
      },
    };




    function zrApplyPlugin(ctx) {
        report({ phase: 'apply-entered' });


        try { registerThemeCard(ctx); } catch (e) {                   }



        try { hostThemeApi = (ctx && ctx.theme) || hostThemeApi; } catch (e) {              }
        try { themeRef = hostThemeApi; } catch (e) {              }
        subscribeHostChange(ctx);

        try {
          if (typeof ctx.effect === 'function') {
            ctx.effect(function () {
              window.addEventListener('error', onWindowError);
              return function () { try { window.removeEventListener('error', onWindowError); } catch (e) {              } };
            }, 'zhuoer-theme: window error listener');
          }
        } catch (e) {              }


        if (zrDebug()) lateProbeTimer = setTimeout(function () {
          try {
            const luma = function (bg) {
              const m = String(bg).match(/[\d.]+/g);
              if (!m || m.length < 3) return null;
              return 0.2126 * Number(m[0]) + 0.7152 * Number(m[1]) + 0.0722 * Number(m[2]);
            };
            const hits = [];
            const all = document.querySelectorAll('*');
            for (let i = 0; i < all.length && hits.length < 15; i++) {
              const el = all[i];
              let cs5;
              try { cs5 = getComputedStyle(el); } catch (e) { continue; }
              const l = luma(cs5.backgroundColor);
              if (l === null || l < 210) continue;
              hits.push({
                tag: el.tagName,
                cls: String(el.className || '').slice(0, 60),
                bg: cs5.backgroundColor,
                color: cs5.color,
                text: String(el.textContent || '').slice(0, 18),
              });
            }
            report({ phase: 'late-probe', total: all.length, hits: hits });
          } catch (e) { report({ phase: 'late-probe-failed', message: String((e && e.message) || e) }); }
        }, 8000);
        let theme = null;
        try { theme = ctx.get('theme'); } catch (e) { report({ phase: 'apply-get-theme-threw', message: String((e && e.message) || e) }); }
        const themeOk = theme && typeof theme.overrideTokens === 'function';
        report({ phase: 'apply-theme-probe', hasTheme: Boolean(theme), overrideTokens: themeOk, ctxTheme: typeof ctx.theme });
        if (!themeOk) {
          try { console.warn('[zhuoer-theme] ctx.theme.overrideTokens 不可用，主题不生效'); } catch (e) {              }
          return;
        }




        const setupResizeHint = function () {
          let el = null;
          let bar = null;
          let on = false;
          let raf = 0;
          const isDragger = function (node) {
            if (!node || node.nodeType !== 1) return false;
            try {
              const cs = window.getComputedStyle(node);
              if (cs.cursor !== 'col-resize' && cs.cursor !== 'ew-resize') return false;
              const r = node.getBoundingClientRect();

              return r.width <= 12;
            } catch (e) { return false; }
          };
          const place = function () {
            if (!el || !bar) return;
            try {
              const r = el.getBoundingClientRect();
              if (!r.height) return;



              const z = (isFinite(ZR_SCALE) && ZR_SCALE > 0) ? ZR_SCALE : 1;
              bar.style.top = (r.top / z) + 'px';
              bar.style.height = (r.height / z) + 'px';
              bar.style.left = ((r.left + r.width / 2) / z - 1) + 'px';
            } catch (e) {              }
          };

          const tick = function () {
            if (!on) return;
            place();
            raf = window.requestAnimationFrame(tick);
          };
          const clear = function () {
            if (raf) { try { window.cancelAnimationFrame(raf); } catch (e) {              } raf = 0; }
            if (bar) { try { bar.remove(); } catch (e) {              } bar = null; }
            el = null;
            on = false;
          };
          const attach = function (node) {
            if (node === el) return;
            clear();
            if (!(node instanceof Element) || node === document.body || node === document.documentElement) return;
            el = node;
            bar = document.createElement('div');
            bar.className = 'zp-rz-bar';
            document.body.appendChild(bar);
            place();
          };
          const onOver = function (ev) {
            if (on) return;
            const t = ev.target;
            if (isDragger(t)) attach(t);
            else if (el && !el.contains(t)) clear();
          };
          const onDown = function (ev) {
            const t = ev.target;
            if (!isDragger(t)) return;
            attach(t);
            on = true;
            if (bar) bar.setAttribute('data-on', '1');
            tick();
          };
          const onUp = function () {
            if (!on) return;
            on = false;
            if (bar) bar.removeAttribute('data-on');
            try { window.cancelAnimationFrame(raf); } catch (e) {              } raf = 0;
          };


          const onMove = function () { if (on) place(); };
          document.addEventListener('pointerover', onOver, true);
          document.addEventListener('pointerdown', onDown, true);
          document.addEventListener('pointermove', onMove, true);
          window.addEventListener('pointerup', onUp, true);
          return function () {
            try { document.removeEventListener('pointerover', onOver, true); } catch (e) {              }
            try { document.removeEventListener('pointerdown', onDown, true); } catch (e) {              }
            try { window.removeEventListener('pointerup', onUp, true); } catch (e) {              }
            try { document.removeEventListener('pointermove', onMove, true); } catch (e) {              }
            clear();
          };
        };











    const THEME_META_KIND = 'dsh-zhuoer-theme';
    const THEME_CARD_KIND = 'dsh-zhuoer-theme-card';

    function zrRec(v) {
      return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
    }


    function zrPickHexes(src) {
      const out = {};
      ANCHOR_GROUPS.forEach((g) => {
        const v = src[g.anchor];
        if (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim())) out[g.anchor] = v.trim().toLowerCase();
      });
      return out;
    }


    function zrTextureMeta(v) {
      const tb = zrRec(v);
      if (!tb || typeof tb.name !== 'string') return null;
      return { name: tb.name, mime: typeof tb.mime === 'string' ? tb.mime : '', bytes: typeof tb.bytes === 'number' ? tb.bytes : 0 };
    }



    function zrSpecFromMeta(meta) {
      const m = zrRec(meta);
      if (!m || m.kind !== THEME_META_KIND) return null;
      return zrSpecFromObj(m);
    }


    function zrSpecFromObj(o) {
      const m = zrRec(o);
      if (!m) return null;
      const src = zrRec(m.light) || {};
      const light = zrPickHexes(src);
      if (Object.keys(light).length < 4) return null;

      function zrExtras(src2, anchors) {
        const out = {};
        for (const k of Object.keys(src2 || {})) {
          if (Object.keys(out).length >= 4) continue;
          if (anchors[k]) continue;
          if (!/^--dsw-(alias|specific)-[a-z0-9-]+$/.test(k)) continue;
          const v = src2[k];
          if (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim())) out[k] = v.trim().toLowerCase();
        }
        return out;
      }
      Object.assign(light, zrExtras(src, light));

      const dsrc = zrRec(m.dark) || {};
      const dark = zrPickHexes(dsrc);
      const darkOk = Object.keys(dark).length >= 4;
      if (darkOk) Object.assign(dark, zrExtras(dsrc, dark));
      const font = zrRec(m.font) || {};
      return {
        label: typeof m.label === 'string' && m.label.trim() ? m.label.trim().slice(0, 24) : 'AI',
        light,
        dark: darkOk ? dark : {},
        font: {
          body: typeof font.body === 'string' ? font.body : '',
          chat: typeof font.chat === 'string' ? font.chat : '',
        },
        radiusScale: typeof m.radiusScale === 'number' ? Math.max(0, Math.min(3, m.radiusScale)) : 1,

        textureWeight: (typeof m.textureWeight === 'number' && isFinite(m.textureWeight))
          ? Math.min(2, Math.max(0, Math.round(m.textureWeight))) : 0,

        preset: (() => {
          const p = typeof m.preset === 'string' ? m.preset : '';
          if (!p) return '';
          return STYLE_PRESETS.some((x) => x.id === p) ? p : '';
        })(),
        textureDecision: m.textureDecision === 'want' ? 'want' : 'no',
        refName: m.ref && typeof m.ref.name === 'string' ? m.ref.name : '',
        texture: zrTextureMeta(m.texture),
        textureLight: zrTextureMeta(m.textureLight),
      };
    }





    function zrSetAnchor(spec, scheme, anchor, hex) {
      const next = JSON.parse(JSON.stringify(spec || {}));
      const key = scheme === 'dark' ? 'dark' : 'light';
      if (!next[key] || typeof next[key] !== 'object') next[key] = {};
      next[key][anchor] = String(hex || '').toLowerCase();


      return next;
    }



    function zrSwapSource(spec) {

      if (!spec || !spec.altLight || !Object.keys(spec.altLight).length) return null;
      const next = JSON.parse(JSON.stringify(spec));
      const keepLight = next.light;
      const keepDark = next.dark;
      next.light = next.altLight;
      next.dark = next.altDark || {};
      next.altLight = keepLight;
      next.altDark = keepDark;
      next.src = next.src === 'sampled' ? 'model' : 'sampled';
      return next;
    }



    const SPEC_MARKER = 'DSH_THEME_SPEC:';

    function zrSpecFromPtcDispatch(event) {
      if (!event || event.type !== 'tool/ptc-dispatch') return null;
      const data = zrRec(event.data);
      if (!data || data.isError === true) return null;
      if (data.name !== 'zhuoer_theme_generate') return null;
      const content = Array.isArray(data.content) ? data.content : [];
      for (const raw of content) {
        const block = zrRec(raw);
        if (!block || block.type !== 'text' || typeof block.text !== 'string') continue;
        const at = block.text.indexOf(SPEC_MARKER);
        if (at === -1) continue;
        const rest = block.text.slice(at + SPEC_MARKER.length);
        const nl = rest.indexOf('\n');
        const jsonText = (nl === -1 ? rest : rest.slice(0, nl)).trim();
        let obj = null;
        try { obj = JSON.parse(jsonText); } catch (e) { obj = null; }
        const spec = obj ? zrSpecFromObj(obj) : null;
        if (spec) return spec;
      }
      return null;
    }


    function zrSpecFromEvent(event) {
      if (!event || (event.type !== 'tool/result' && event.type !== 'tool/ptc-dispatch')) return null;
      const data = zrRec(event.data);
      if (!data) return null;
      const fromMeta = zrSpecFromMeta(data.meta);
      if (fromMeta) return fromMeta;
      return zrSpecFromPtcDispatch(event);
    }


    function zrFetchTexture(rec) {
      const tb = zrRec(rec);
      const name = tb && typeof tb.name === 'string' ? tb.name : '';
      if (!/^[a-f0-9]{16}\.(jpg|png|webp|svg)$/.test(name)) return Promise.resolve('');
      return fetch(`/dsh-zhuoer-theme/api/texture?name=${encodeURIComponent(name)}`, { headers: { 'x-zhuoer-client': '1' } })
        .then((r) => (r && r.ok ? r.blob() : null))
        .then((blob) => {
          if (!blob) return '';
          return new Promise((resolve) => {
            try {
              const fr = new FileReader();
              fr.onload = () => resolve(typeof fr.result === 'string' ? fr.result : '');
              fr.onerror = () => resolve('');
              fr.readAsDataURL(blob);
            } catch (e) { resolve(''); }
          });
        })
        .catch(() => '');
    }






    function zrPressLightBase(anchors, weight) {

      const TIER_L = [1, 0.878, 0.824];
      const out = { ...(anchors || {}) };
      const w = Number(weight);
      if (!isFinite(w) || w <= 0) return out;
      const tier = Math.min(2, Math.round(w));
      const key = '--dsw-alias-bg-base';
      const hex = out[key];
      if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) return out;
      const hsl = hexHsl(hex);
      if (!hsl) return out;
      const target = TIER_L[tier];
      if (!(hsl[2] > target)) return out;
      out[key] = hslHex(hsl[0], hsl[1], target);
      return out;
    }

    function zrPresetDefaults(id) {
      if (!id) return null;
      const p = STYLE_PRESETS.find((x) => x.id === id);
      if (!p) return null;
      const fam = (v) => (v === '__mono__' ? 'JetBrains Mono' : (v || ''));
      return {
        radiusScale: typeof p.radius === 'number' ? p.radius : 1,
        font: { body: fam(p.body), chat: fam(p.chat) },
      };
    }



    function zrBaseThemeId() {
      const pref = readPref();
      const cur = customSpec(pref);
      return THEME_IDS.indexOf(pref.theme) !== -1 ? pref.theme : (cur ? cur.base : 'zhuoer');
    }







    function zrIsVector(url) {
      return typeof url === 'string' && url.startsWith('data:image/svg');
    }
    function zrResolveBg(spec) {
      const baseId = zrBaseThemeId();
      const colorOf = (scheme) => zrTexTargetBg(spec, scheme, baseId);
      return Promise.all([zrFetchTexture(spec && spec.texture), zrFetchTexture(spec && spec.textureLight)])
        .then(([darkRaw, lightRaw]) => Promise.all([
          zrIsVector(darkRaw) ? darkRaw : zrTexNormalizeUrl(darkRaw, colorOf('dark'), false),
          zrIsVector(lightRaw) ? lightRaw : zrTexNormalizeUrl(lightRaw, colorOf('light'), true),
        ]))
        .then((n) => ({ dark: n[0] || '', light: n[1] || '' }));
    }






    function zrReportEffective(saved, spec) {
      try {
        if (!saved || typeof saved !== 'object') return;
        const body = JSON.stringify({
          id: saved.id,
          label: saved.label,
          base: saved.base,
          light: saved.light || {},
          dark: saved.dark || {},
          font: saved.font || {},
          radiusScale: saved.radiusScale,
          preset: (spec && spec.preset) || '',
          textureWeight: (spec && typeof spec.textureWeight === 'number') ? spec.textureWeight : 0,
          autoDark: !!saved.autoDark,
          bg: saved.bg ? { source: saved.bg.source, key: saved.bg.key, keyLight: saved.bg.keyLight } : null,
          textureDecision: (spec && spec.textureDecision === 'want') ? 'want' : 'no',
          sampled: !!(spec && spec.sampled),
          scheme: (typeof liveScheme === 'string' ? liveScheme : ''),
          at: new Date().toISOString(),
        });
        fetch('/dsh-zhuoer-theme/api/last-theme', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-zhuoer-client': '1' },
          body,
        }).catch(() => {              });
      } catch (e) {              }
    }



    function zrApplyThemeSpec(spec) {
      const pref = readPref();
      const list = pref.customThemes || [];
      if (list.length >= CUSTOM_MAX) {
        const e = new Error('custom-theme-limit'); e.code = 'limit'; throw e;
      }


      const base = zrBaseThemeId();
      let id = '';
      do {
        id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
      } while (THEME_IDS.includes(id) || list.some((c) => c.id === id));

      const pd = zrPresetDefaults(spec.preset);
      const candidate = {
        id,
        label: spec.label,
        base,

        dark: spec.dark || {},

        light: zrPressLightBase(spec.light, spec.textureDecision === 'want' ? spec.textureWeight : 0),
        font: (() => {
          const f = spec.font || {};
          if (f.body || f.chat) return { body: f.body || '', chat: f.chat || '' };
          return pd ? { body: pd.font.body, chat: pd.font.chat } : { body: '', chat: '' };
        })(),
        radiusScale: typeof spec.radiusScale === 'number' ? spec.radiusScale : (pd ? pd.radiusScale : 1),
        autoDark: !(spec.dark && Object.keys(spec.dark).length >= 4),

        bg: (() => {
          const url = typeof (spec && spec.textureDataUrl) === 'string' ? spec.textureDataUrl : '';
          const urlL = typeof (spec && spec.textureLightDataUrl) === 'string' ? spec.textureLightDataUrl : '';


          if (!url && !urlL) return { source: 'none', key: '', keyLight: '', opacity: null, style: '', kind: '' };
          const stamp = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          let key = '';
          let keyLight = '';
          if (url) {
            key = `img_${stamp}`;
            zrBgCacheSet(key, url);
            try { idbPut(key, url).catch(() => {                   }); } catch (e) {              }

            try { zrPushUserImage(key, url); } catch (e) {              }
          }
          if (urlL) {
            keyLight = `img_${stamp}b`;
            zrBgCacheSet(keyLight, urlL);
            try { idbPut(keyLight, urlL).catch(() => {                   }); } catch (e) {              }
            try { zrPushUserImage(keyLight, urlL); } catch (e) {              }
          }
          return { source: 'image', key, keyLight, opacity: null, style: '', kind: 'texture', kindLight: keyLight ? 'texture' : '' };
        })(),
      };
      const safe = sanitizeCustomSpec(candidate);
      if (!safe) { const e = new Error('invalid-theme-spec'); e.code = 'invalid'; throw e; }
      writePref({ customThemes: list.concat([safe]), theme: safe.id });
      applyTokens(themeRef, readPref());
      emitChange();

      zrReportEffective(safe, spec);
      return safe;
    }



    const THEME_CARD_CSS = [
      '.zrc{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:10px 12px;',
      'background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);',
      'font-size:12px;line-height:1.5;max-width:520px;}',
      '.zrc-hd{display:flex;align-items:center;gap:8px;margin-bottom:8px;}',
      '.zrc-name{font-weight:600;font-size:13px;}',
      '.zrc-tag{font-size:11px;color:var(--dsw-alias-label-secondary);}',
      '.zrc-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;}',
      '.zrc-cell{display:flex;flex-direction:column;gap:4px;}',
      '.zrc-sw{height:26px;border-radius:6px;border:1px solid var(--dsw-alias-border-l2);}',


      '.zrc-lb{font-size:11px;color:var(--dsw-alias-label-secondary);',
      'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.zrc-hex{font-family:ui-monospace,monospace;font-size:11px;color:var(--dsw-alias-label-secondary);}',
      '.zrc-acts{display:flex;gap:8px;margin-top:10px;align-items:center;flex-wrap:wrap;}',
      '.zrc-btn{display:inline-flex;align-items:center;min-height:24px;padding:4px 12px;border-radius:8px;',
      'cursor:pointer;font:inherit;font-size:12px;background:var(--dsw-alias-bg-layer-2);',
      'color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l2);}',
      '.zrc-btn:hover{background:var(--dsw-alias-interactive-bg-hover);}',
      '.zrc-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      '.zrc-btn[data-pri="1"]{background:var(--dsw-alias-button-primary-fill);',
      'color:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-bg-base));border-color:transparent;}',
      '.zrc-ok{color:var(--dsw-alias-state-success-primary);}',
        '.zrc-texnote{margin-top:6px;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-tertiary);}',
      '.zrc-err{color:var(--dsw-alias-state-error-primary);}',

      '.zrc-warn{margin-top:6px;font-size:11px;line-height:1.5;color:var(--dsw-alias-state-warn-primary);}',
      '.zrc-stale{opacity:.6;}',
      '.zrc-inp{width:100%;padding:3px 6px;border-radius:6px;font:inherit;font-size:11px;',
      'background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2);',
      'color:var(--dsw-alias-label-primary);}',
    ].join('');

    let zrCardSheet = null;
    function zrEnsureCardCss() {
      try {
        if (document.adoptedStyleSheets && typeof CSSStyleSheet === 'function') {
          if (!zrCardSheet) { zrCardSheet = new CSSStyleSheet(); zrCardSheet.replaceSync(THEME_CARD_CSS); }
          if (!Array.prototype.includes.call(document.adoptedStyleSheets, zrCardSheet)) {
            document.adoptedStyleSheets = Array.from(document.adoptedStyleSheets).concat([zrCardSheet]);
          }
          return;
        }
      } catch (e) {                                        }
    }


    function zrThemeCardDefinition() {
      return {
        kind: THEME_CARD_KIND,
        target: 'chat',
        match: (event) => {
          const spec = zrSpecFromEvent(event);
          if (!spec) return null;
          return { id: `zhuoer-theme:${event.seq}`, role: 'start' };
        },
        start: (_context, match) => {
          const spec = zrSpecFromEvent(match && match.event);
          if (!spec) throw new Error('zhuoer theme card requires a theme spec');
          return { seq: match.event.seq, spec };
        },
        update: (context) => context.state,
        buildViewNode: (context) => {
          const s = context.state;
          if (!s) return null;
          return {
            key: context.key,
            kind: THEME_CARD_KIND,
            id: context.id,
            target: 'chat',
            anchorSeq: s.seq,
            location: { kind: 'session' },
            visibility: 'visible',
            data: { spec: s.spec },
          };
        },
      };
    }



    let zrCardSeq = 0;
    const zrCardLive = { id: 0, subs: new Set() };


    function zrTexMissing(wanted, darkUrl, lightUrl) {
      return !!wanted && !darkUrl && !lightUrl;
    }

    function zrClaimCard() {
      const id = ++zrCardSeq;
      zrCardLive.id = id;
      zrCardLive.subs.forEach((fn) => { try { fn(id); } catch (e) {              } });
      return id;
    }

    function ThemeCardNode(props) {
      const { node } = props || {};
      const data = node && node.data;
      const incoming = data && data.spec ? data.spec : null;
      const [spec, setSpec] = useState(incoming);
      const [draft, setDraft] = useState(incoming);


      React.useEffect(() => {
        if (!spec || !spec.refName) return undefined;
        let dead = false;
        const url = `/dsh-zhuoer-theme/api/texture?name=${encodeURIComponent(spec.refName)}`;
        fetch(url, { headers: { 'x-zhuoer-client': '1' } })
          .then((r) => (r && r.ok ? r.blob() : null))
          .then((blob) => {
            if (!blob || dead) return null;
            const file = new File([blob], 'ref', { type: blob.type || 'image/jpeg' });
            return imageToImageData(file, 640);
          })
          .then((img) => {
            if (!img || dead) return;

            const palette = extractPalette(img, 6, { tier: 'faithful' });
            const lightAnchors = paletteToAnchors(palette, 'light');
            const darkAnchors = paletteToAnchors(palette, 'dark');
            if (!lightAnchors || !darkAnchors) return;



            const next = {
              ...spec,
              light: lightAnchors, dark: darkAnchors, autoDark: false, sampled: true,
              sampledHex: palette.map((c) => c.hex).slice(0, 6),
              src: 'sampled',
              altLight: { ...(spec.light || {}) },
              altDark: { ...(spec.dark || {}) },
            };
            setSpec(next);
            setDraft(next);
          })
          .catch(() => {                     });
        return () => { dead = true; };
      }, [spec && spec.refName]);
      const [mode, setMode] = useState('view');
      const [done, setDone] = useState(false);
      const [err, setErr] = useState('');

      const [texNote, setTexNote] = useState('');
      const [superseded, setSuperseded] = useState(false);


      const [applying, setApplying] = useState(false);
      const applyingRef = useRef(false);
      useEffect(() => { zrEnsureCardCss(); }, []);

      useEffect(() => {
        const myId = zrClaimCard();
        const fn = (liveId) => setSuperseded(liveId !== myId);
        zrCardLive.subs.add(fn);
        return () => { zrCardLive.subs.delete(fn); };
      }, []);
      if (!spec) return null;

      const applied = (target) => {
        if (applyingRef.current || superseded) return;
        applyingRef.current = true;
        setApplying(true);
        setErr('');

        zrResolveBg(target).then((bgs) => {

        setTexNote(zrTexMissing(target.texture || target.textureLight, bgs.dark, bgs.light) ? t('panel.chat.texMissing') : '');
        const t2 = { ...target, textureDataUrl: bgs.dark, textureLightDataUrl: bgs.light };
        try {
          const safe = zrApplyThemeSpec(t2);

          const next = {
            label: safe.label,
            light: { ...target.light },
            dark: { ...(target.dark || {}) },
            font: target.font,
            radiusScale: target.radiusScale,
            textureWeight: target.textureWeight,
            texture: target.texture || null,
            textureLight: target.textureLight || null,
            textureDecision: target.textureDecision,
            sampled: !!target.sampled,
            sampledHex: target.sampledHex,
            src: target.src,
            altLight: target.altLight,
            altDark: target.altDark,
          };
          setSpec(next);
          setDraft(next);
          setDone(true);
          setMode('view');
        } catch (e) {
          setErr(e && e.code === 'limit' ? t('panel.chat.limitErr', { n: CUSTOM_MAX }) : t('panel.chat.fail'));
        }
        }).catch(() => {
          setErr(t('panel.chat.fail'));
        }).finally(() => {
          applyingRef.current = false;
          setApplying(false);
        });
      };
      const startEdit = () => {
        setErr(''); setDone(false);
        setDraft(JSON.parse(JSON.stringify(spec)));
        setMode('edit');
      };
      const setAnchor = (scheme, anchor, hex) => {
        setDraft(zrSetAnchor(draft, scheme, anchor, hex));
      };
      const swapSource = () => {
        const next = zrSwapSource(draft);
        if (next) setDraft(next);
      };

      const swapInView = () => {
        const next = zrSwapSource(spec);
        if (next) setSpec(next);
      };
      const view = mode === 'edit' ? draft : spec;

      const anchorCells = (scheme) => {
        const isDark = scheme === 'dark';
        const row = isDark ? view.dark : view.light;
        return ANCHOR_GROUPS.map((g) => {
          const hex = (row && row[g.anchor]) || '#000000';
          return h('div', { className: 'zrc-cell', key: isDark ? `d-${g.key}` : g.key },
            h('div', { className: 'zrc-sw', style: { background: hex }, 'aria-hidden': 'true' }),
            h('div', { className: 'zrc-lb' }, t('anchor.' + g.key)),
            mode === 'edit'
              ? h('input', {
                  type: 'color', className: 'zrc-inp',
                  'aria-label': isDark ? t('panel.ed.dark') + ' ' + t('anchor.' + g.key) : t('anchor.' + g.key),
                  value: /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#000000',
                  onChange: (ev) => setAnchor(scheme, g.anchor, ev.target.value),
                })
              : h('div', { className: 'zrc-hex' }, hex),
          );
        });
      };


      return h('div', { className: `zrc${superseded ? ' zrc-stale' : ''}`, 'data-zhuoer-card': 'theme' },
        h('style', null, THEME_CARD_CSS),
        h('div', { className: 'zrc-hd' },
          h('span', { className: 'zrc-name' }, view.label || spec.label),
          h('span', { className: 'zrc-tag' }, mode === 'edit' ? t('panel.chat.editing') : t('panel.chat.preview')),

          view.src
            ? h('span', { className: 'zrc-tag zrc-src' }, view.src === 'sampled' ? t('panel.chat.srcSampled') : t('panel.chat.srcModel'))
            : null,
        ),
        h('div', { className: 'zrc-grid' }, anchorCells('light')),
        (view.dark && Object.keys(view.dark).length >= 4)
          ? h('div', null,
              h('div', { className: 'zrc-lb', style: { marginTop: '8px' } }, t('panel.ed.dark')),
              h('div', { className: 'zrc-grid' }, anchorCells('dark'))
            )
          : null,
        mode === 'edit'
          ? h('div', { className: 'zrc-acts' },
              h('input', {
                type: 'text', className: 'zrc-inp', style: { maxWidth: '180px' },
                'aria-label': t('panel.chat.nameAria'), value: draft.label,
                onChange: (ev) => { const n = JSON.parse(JSON.stringify(draft)); n.label = String(ev.target.value).slice(0, 24); setDraft(n); },
              }),
              draft.altLight
                ? h('button', { type: 'button', className: 'zrc-btn', onClick: swapSource }, draft.src === 'sampled' ? t('panel.chat.useModel') : t('panel.chat.useSampled'))
                : null,
              h('button', { type: 'button', className: 'zrc-btn', 'data-pri': '1', disabled: superseded || applying, onClick: () => { applied(draft); } }, t('panel.chat.applyEdited')),
              h('button', { type: 'button', className: 'zrc-btn', onClick: () => { setMode('view'); } }, t('panel.chat.cancel')),
            )
          : h('div', { className: 'zrc-acts' },
              done
                ? (() => {
                    const rep = typeof overrideReport === 'function' ? overrideReport() : null;
                    if (!rep || !rep.applied || !rep.applied.length) return h('span', { className: 'zrc-ok' }, t('panel.chat.applied'));
                    const soft = rep.softened && rep.softened.length ? ` · ${t('panel.chat.ovSoft').replace('{s}', String(rep.softened.length))}` : '';
                    return h('span', { className: 'zrc-ok' }, `${t('panel.chat.ovApplied').replace('{n}', String(rep.applied.length))}${soft}`);
                  })()
                : h('button', { type: 'button', className: 'zrc-btn', 'data-pri': '1', disabled: superseded || applying, onClick: () => { applied(spec); } }, t('panel.chat.apply')),
              h('button', { type: 'button', className: 'zrc-btn', onClick: startEdit }, t('panel.chat.modify')),
              spec.altLight
                ? h('button', { type: 'button', className: 'zrc-btn', onClick: swapInView }, spec.src === 'sampled' ? t('panel.chat.useModel') : t('panel.chat.useSampled'))
                : null,
            ),
        spec.textureDecision === 'no' && !spec.texture
          ? h('div', { className: 'zrc-texnote' }, t('panel.chat.texOff'))
          : null,
        spec.sampledHex && spec.sampledHex.length
          ? h('div', { className: 'zrc-texnote' }, `${t('panel.chat.sampled')}：${spec.sampledHex.join(' · ')}`)
          : null,
        superseded ? h('div', { className: 'zrc-warn' }, t('panel.chat.superseded')) : null,
        texNote ? h('div', { className: 'zrc-warn', role: 'alert' }, texNote) : null,
        err ? h('div', { className: 'zrc-err', role: 'alert' }, err) : null,
      );
    }



    function registerThemeCard(ctx) {
      if (!ctx || typeof ctx.inject !== 'function') return;
      try {
        ctx.inject(['uiConversation'], (owner) => {
          let uiConversation = null;
          try { uiConversation = owner.get('uiConversation'); } catch (e) { uiConversation = null; }
          if (!uiConversation || !uiConversation.events || typeof uiConversation.events.register !== 'function') return;
          try {
            owner.effect(() => uiConversation.events.register(zrThemeCardDefinition()), 'zhuoer-theme: chat card definition');
          } catch (e) {              }
          try {
            const ownerRegister = owner.slots.register.bind(owner.slots);
            owner.slots.inject('conversation.chat.node', () => ownerRegister({ name: 'conversation.chat.node', key: THEME_CARD_KIND }, ThemeCardNode));
          } catch (e) {              }
        });
      } catch (e) {                   }
    }






















    function zrRegisterSettingsEntries(ctx) {



      function zrThemeNameOf(id) {
        try {
          if (!id) return '';
          const pref = readPref();
          const list = (pref && pref.customThemes) || [];

          const hit = (Array.isArray(list) ? list : []).find((c) => c && c.id === id);
          if (hit) return hit.label || id;
          const def = THEMES[id];
          const raw = String((def && def.label) || id);
          return raw.charAt(0) === '@' ? t('theme.' + raw.slice(7)) : raw;
        } catch (e) { return ''; }
      }



      function zrRegisterSlot(slotName, spec, render) {
        try {
          ctx.slots.inject(slotName, () => ctx.slots.register(spec, render));
        } catch (e) {
          try { console.warn('[zhuoer-theme] ' + slotName + ' registration failed', (e && e.message) || e); } catch (e2) {              }
        }
      }

      zrRegisterSlot('settings.section', {
        name: 'settings.section',
        id: 'zhuoer-theme',
        order: 4,
        label: () => t('panel.section.title'),
        inject: () => ({}),
      }, (props) => h(PanelBoundary, null, h(SkinSettings, props)));

      zrRegisterSlot('settings.section.icon', {
        name: 'settings.section.icon',
        id: 'zhuoer-theme',
      }, (props) => {
        const size = (props && props.size) || 16;
        return h('img', {
          src: BRAND_LOGO,
          width: size,
          height: size,
          alt: '',
          'aria-hidden': 'true',
          style: { display: 'block', borderRadius: Math.max(2, Math.round(size / 8)) + 'px' },
        });
      });

      zrRegisterSlot('plugins.bundle.config', {
        name: 'plugins.bundle.config',
        key: 'dsh-zhuoer-theme',
      }, (props) => {
        const view = (props && props.view) || 'page';
        if (view === 'summary') {
          const name = zrThemeNameOf((readPref() || {}).theme);
          return h('span', null, name ? t('panel.section.title') + ' · ' + name : t('panel.section.title'));
        }


        return h(PanelBoundary, null, h(SkinSettings, props));
      });
    }















    function makeQuicknavModule(ReactLib, ReactDOMLib) {


      const require = function (name) {
        return name === 'react' ? ReactLib : undefined;
      };
    'use strict'
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } = React

    const createPortal = ReactDOMLib && typeof ReactDOMLib.createPortal === 'function' ? ReactDOMLib.createPortal : null



    const TAG = '[zhuoer-theme:quicknav]'


    const QUICKNAV_VERSION = PVERSION


    const ITEM = 28
    const ICON = 16
    const GAP = 2

    const COLLAPSED_COUNT = 3
    const EXPANDED_COUNT = 8

    const TIP_ID_PREFIX = 'dsh-rqn-tip-'

    const NS = 'rightbarQuicknav'

    const CLOSE_DELAY = 200


    const SKIN_STORE = 'dsh-zhuoer-theme:v1'
    const SKIN_PREF_EVENT = 'dsh-zhuoer-theme:pref'

    function readQuicknavMode() {
      try {
        const raw = window.localStorage.getItem(SKIN_STORE)
        const o = raw ? JSON.parse(raw) : null
        const v = o && o.quicknav
        return v === 'off' || v === 'all' ? v : 'three'
      } catch (e) {
        return 'three'
      }
    }







    function zrQuicknavSlice(mode, expanded, total) {
      const n = Math.max(0, Number(total) || 0)
      if (mode === 'all') return { visible: n, overflowStart: n, overflow: 0 }
      const cap = expanded ? EXPANDED_COUNT : COLLAPSED_COUNT
      const visible = Math.min(n, cap)
      const overflowStart = Math.min(n, EXPANDED_COUNT)
      return { visible: visible, overflowStart: overflowStart, overflow: n - overflowStart }
    }





    const t = zrT


    let instanceSeq = 0




    function prefersReduced() {
      try {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      } catch (e) {
        return false
      }
    }




    function CubeIcon({ size }) {
      const s = size || ICON
      return h(
        'svg',
        {
          width: s,
          height: s,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.25,
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('path', { d: 'M8 1.8 14 5v6L8 14.2 2 11V5Z' }),
        h('path', { d: 'M2 5l6 3 6-3' }),
        h('path', { d: 'M8 8v6.2' }),
      )
    }








    const GLYPH = {
      image: { rects: [[1.6, 2.6, 12.8, 10.8, 2]], circles: [[5.2, 6.1, 1.05]], paths: ['M2.2 11.9l3.3-3 2.3 1.8 2.3-2.3 3.3 3.1'] },
      file: { paths: ['M4.2 2h4.6L12 5.2V14H4.2z', 'M8.6 2v3.3H12'] },
      folder: { paths: ['M2 4.6h4.1l1.5 1.9H14V13H2z'] },
      git: { circles: [[4.8, 3.6, 1.3], [4.8, 12.4, 1.3], [11.2, 6.2, 1.3]], paths: ['M4.8 4.9v6.2', 'M11.2 7.5v.9a2.4 2.4 0 0 1-2.4 2.4H6.1'] },
      terminal: { rects: [[1.6, 3, 12.8, 10, 2]], paths: ['M4.6 6.6l1.9 1.7-1.9 1.7', 'M8.6 10.4h3'] },
      tasks: { paths: ['M2.8 4.3l1.3 1.3 2-2.1', 'M2.8 11l1.3 1.3 2-2.1', 'M9 4.8h4.2', 'M9 11.5h4.2'] },
      globe: { circles: [[8, 8, 6.1]], paths: ['M1.9 8h12.2', 'M8 1.9c2.3 2.5 2.3 9.7 0 12.2', 'M8 1.9c-2.3 2.5-2.3 9.7 0 12.2'] },
      search: { circles: [[7, 7, 4.1]], paths: ['M10.1 10.1L14 14'] },
      chart: { paths: ['M2.4 13.2h11.2', 'M4.6 13V8.4', 'M8 13V4.6', 'M11.4 13V6.6'] },
      code: { paths: ['M5.6 5.2L2.6 8l3 2.8', 'M10.4 5.2l3 2.8-3 2.8', 'M9.2 3.2L6.8 12.8'] },
      chat: { paths: ['M2.6 3.6h10.8v7.1H7.3L3.9 13.6v-2.9H2.6z'] },
      doc: { paths: ['M3 3.2h10', 'M3 6.6h10', 'M3 10h6.6', 'M3 13.2h4'] },
      sparkle: { paths: ['M8 2l1.5 4.5L14 8l-4.5 1.5L8 14l-1.5-4.5L2 8l4.5-1.5z'] },
      plug: { paths: ['M6 2v3.6', 'M10 2v3.6', 'M4.2 5.6h7.6v2.9a3.8 3.8 0 0 1-7.6 0z', 'M8 12.3V14'] },
      sliders: { circles: [[6, 5.1, 1.5], [10.2, 10.9, 1.5]], paths: ['M2.2 5.1h2.3', 'M7.5 5.1h6.3', 'M2.2 10.9h6.5', 'M11.7 10.9h2.1'] },
      layers: { paths: ['M8 2.2l5.6 2.9L8 8 2.4 5.1z', 'M2.4 8.1L8 11l5.6-2.9'] },
      db: { paths: ['M2.6 4.3c0-.9 2.4-1.6 5.4-1.6s5.4.7 5.4 1.6', 'M2.6 4.3v7.4c0 .9 2.4 1.6 5.4 1.6s5.4-.7 5.4-1.6V4.3', 'M2.6 8c0 .9 2.4 1.6 5.4 1.6s5.4-.7 5.4-1.6'] },
      grid: { rects: [[2.6, 2.6, 4.6, 4.6, 1], [8.8, 2.6, 4.6, 4.6, 1], [2.6, 8.8, 4.6, 4.6, 1], [8.8, 8.8, 4.6, 4.6, 1]] },
      hexagon: { paths: ['M8 2l5.2 3v6L8 14l-5.2-3V5z'] },
      dot: { circles: [[8, 8, 5.4]] },
    }


    function GlyphIcon({ size, name }) {
      const spec = GLYPH[name] || GLYPH.dot
      const s = size || ICON
      const kids = []
      ;(spec.rects || []).forEach((r, i) =>
        kids.push(h('rect', { key: 'r' + i, x: r[0], y: r[1], width: r[2], height: r[3], rx: r[4] || 0 })),
      )
      ;(spec.circles || []).forEach((c, i) => kids.push(h('circle', { key: 'c' + i, cx: c[0], cy: c[1], r: c[2] })))
      ;(spec.paths || []).forEach((d, i) => kids.push(h('path', { key: 'p' + i, d })))
      return h(
        'svg',
        {
          width: s,
          height: s,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.25,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        kids,
      )
    }





    const ICON_RULES = [
      [/image|photo|picture|gallery|canvas|图像|图片|图库|画廊|画布|绘画|出图/, 'image'],
      [/git|diff|commit|branch|版本|变更|分支|提交/, 'git'],
      [/terminal|shell|console|终端|命令行|控制台/, 'terminal'],
      [/task|todo|automation|schedule|任务|待办|计划|定时|自动化/, 'tasks'],
      [/memory|context|mnemon|viking|记忆|上下文|知识库/, 'db'],
      [/browser|web(?!hook)|url|网页|浏览|浏览器/, 'globe'],
      [/search|find|query|搜索|检索|查找/, 'search'],
      [/chart|usage|metric|token|stat|统计|用量|图表|分析/, 'chart'],
      [/settings|config|preference|theme|palette|设置|配置|偏好|主题|配色/, 'sliders'],
      [/skill|prompt|persona|技能|提示词|角色/, 'sparkle'],
      [/mcp|server|protocol|插件|扩展|协议|服务/, 'plug'],
      [/code|dev|develop|开发|源码|代码/, 'code'],
      [/chat|message|session|conversation|对话|会话|消息/, 'chat'],
      [/doc|note|readme|markdown|文档|笔记|说明/, 'doc'],
      [/file|asset|resource|folder|文件|资源|目录/, 'file'],
      [/db|data|sql|数据库|数据/, 'db'],
    ]


    const NEUTRAL_ICONS = ['layers', 'grid', 'hexagon', 'dot']


    function pickIconName(kind, title) {
      const hay = String(kind || '') + ' ' + String(title || '')
      const s = hay.toLowerCase()
      for (let i = 0; i < ICON_RULES.length; i++) {
        if (ICON_RULES[i][0].test(s)) return ICON_RULES[i][1]
      }
      const key = String(kind || title || '')
      let sum = 0
      for (let i = 0; i < key.length; i++) sum = (sum * 31 + key.charCodeAt(i)) % 100003
      return NEUTRAL_ICONS[sum % NEUTRAL_ICONS.length]
    }


    function defaultIcon(kind, title, size) {
      return h(GlyphIcon, { size: size || ICON, name: pickIconName(kind, title) })
    }


    function safeIcon(IconComp, size, fallback) {
      try {
        const el = h(IconComp, { size })
        return el || fallback || h(CubeIcon, { size })
      } catch (e) {
        return fallback || h(CubeIcon, { size })
      }
    }







    class Boundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { failed: false }
      }
      static getDerivedStateFromError() {
        return { failed: true }
      }
      componentDidCatch(error) {
        try {
          console.error(TAG, '渲染失败，轨道已隐藏：', error)
        } catch (e) {

        }
      }
      render() {
        if (this.state.failed) return null
        return this.props.children
      }
    }



    function Rail(props) {
      const ctx = (props && props.ctx) || null
      const [entries, setEntries] = useState([])
      const [hover, setHover] = useState(null)
      const [expanded, setExpanded] = useState(false)
      const [tip, setTip] = useState(null)
      const [activeIndex, setActiveIndex] = useState(0)
      const [focusIndex, setFocusIndex] = useState(null)
      const [flash, setFlash] = useState(null)
      const [menu, setMenu] = useState(null)
      const [menuHover, setMenuHover] = useState(-1)
      const [, setLangTick] = useState(0)
      const [mode, setMode] = useState(readQuicknavMode)
      const [portalHost, setPortalHost] = useState(null)

      const rootRef = useRef(null)
      const tipRef = useRef(null)
      const flashRef = useRef(null)
      const menuRef = useRef(null)
      const moreRef = useRef(null)
      const btnRefs = useRef([])
      const closeTimer = useRef(0)
      const flashTimer = useRef(0)

      const kbdRef = useRef(null)

      const tipIdRef = useRef(null)
      if (tipIdRef.current === null) {
        instanceSeq += 1
        tipIdRef.current = TIP_ID_PREFIX + instanceSeq
      }
      const tipId = tipIdRef.current

      const tabsReg = serviceOf(ctx, 'sidebarRightTabs')







      useEffect(() => {
        const detectLang = () => {
          try {

            const next = zrLangFromHost(ctx) || zrLang()
            if (next !== zrLang()) {
              zrSetLang(next)
              setLangTick((n) => n + 1)
            }
          } catch (e) {

          }
        }
        const readEntries = () => {
          try {
            const list = (tabsReg && typeof tabsReg.guide === 'function' ? tabsReg.guide() : []) || []
            const next = list.filter((e) => e && e.kind)
            setEntries(next)
            setActiveIndex((cur) => Math.max(0, Math.min(cur, next.length - 1)))
          } catch (e) {
            try {
              console.error(TAG, 'guide() 读取失败：', e)
            } catch (e2) {

            }
            setEntries([])
          }

          setTip(null)
          setHover(null)
          setMenu(null)
          setMenuHover(-1)
        }
        detectLang()
        readEntries()
        const offs = []
        try {
          if (tabsReg && typeof tabsReg.subscribe === 'function') {
            offs.push(
              tabsReg.subscribe(() => {
                detectLang()
                readEntries()
              }),
            )
          }
        } catch (e) {

        }
        try {
          if (ctx && typeof ctx.on === 'function') {
            const off = ctx.on('locale/change', () => {
              detectLang()


              try { emitChange() } catch (e) {              }
              readEntries()
            })
            if (typeof off === 'function') offs.push(off)
          }
        } catch (e) {

        }
        return () => offs.forEach((d) => {
          try {
            d()
          } catch (e) {

          }
        })
      }, [ctx, tabsReg])



      const cancelCollapse = useCallback(() => {
        if (closeTimer.current) {
          clearTimeout(closeTimer.current)
          closeTimer.current = 0
        }
      }, [])

      const scheduleCollapse = useCallback(() => {
        cancelCollapse()
        closeTimer.current = setTimeout(() => {
          closeTimer.current = 0

          if (readQuicknavMode() === 'all') {
            setHover(null)
            setTip(null)
            return
          }

          if (kbdRef.current !== null) {
            setHover(null)
            setTip(null)
            return
          }
          setExpanded(false)
          setHover(null)
          setTip(null)
        }, CLOSE_DELAY)
      }, [cancelCollapse])


      useEffect(() => () => {
        try { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = 0 } } catch (e) {              }
        try { if (flashTimer.current) { clearTimeout(flashTimer.current); flashTimer.current = 0 } } catch (e) {              }
      }, [])

      useEffect(() => cancelCollapse, [cancelCollapse])


      useEffect(() => {
        const onPref = () => {
          const next = readQuicknavMode()
          setMode(next)
          setExpanded(false)
          setTip(null)
          setMenu(null)
          setMenuHover(-1)
        }
        window.addEventListener(SKIN_PREF_EVENT, onPref)
        window.addEventListener('storage', onPref)
        return () => {
          window.removeEventListener(SKIN_PREF_EVENT, onPref)
          window.removeEventListener('storage', onPref)
        }
      }, [])









      useLayoutEffect(() => {
        if (!createPortal) return undefined
        if (mode === 'off' || !entries.length) {
          setPortalHost((cur) => (cur ? null : cur))
          return undefined
        }
        let host = null
        let row = null
        let scheduled = 0
        const detach = () => {
          try {
            if (host && host.parentNode) host.parentNode.removeChild(host)
          } catch (e) {
            host = null
          }
          host = null
          row = null
        }
        const sync = () => {
          scheduled = 0
          let nextRow = null
          try {
            const tabs = document.querySelector('[data-conversation-tabs]')
            nextRow = tabs && tabs.parentElement ? tabs.parentElement : null
          } catch (e) {
            nextRow = null
          }
          if (!nextRow) {
            if (host) detach()
            setPortalHost((cur) => (cur ? null : cur))
            return
          }
          if (row === nextRow && host && host.isConnected) return
          detach()
          host = document.createElement('div')
          host.className = 'dsh-rqn-tabs-seat'



          host.style.cssText = 'display:flex;align-items:center;flex:none;margin-left:auto;margin-right:-16px;height:35px;margin-top:-10px;'
          nextRow.appendChild(host)
          row = nextRow
          setPortalHost(host)
        }
        const schedule = () => {
          if (scheduled) return
          try {
            scheduled = requestAnimationFrame(sync)
          } catch (e) {
            scheduled = 0
            sync()
          }
        }
        sync()
        let mo = null
        try {
          mo = new MutationObserver(schedule)
          mo.observe(document.body, { childList: true, subtree: true })
        } catch (e) {
          mo = null
        }
        return () => {
          try { if (mo) mo.disconnect() } catch (e) { mo = null }
          try { if (scheduled) cancelAnimationFrame(scheduled) } catch (e) { scheduled = 0 }
          detach()
          setPortalHost((cur) => (cur ? null : cur))
        }
      }, [mode, entries.length])

      const showFlash = useCallback((msg) => {
        setFlash(msg)
        if (flashTimer.current) clearTimeout(flashTimer.current)
        flashTimer.current = setTimeout(() => {
          flashTimer.current = 0
          setFlash(null)
        }, 2600)
      }, [])

      const goTab = useCallback(
        (kind) => {

          const svc = serviceOf(ctx, 'sidebarRight')
          if (!svc || typeof svc.openTab !== 'function') {
            try {
              console.warn(TAG, '当前宿主没有 sidebarRight.openTab，无法直达。')
            } catch (e) {

            }
            showFlash(t('rail.noService'))
            return
          }
          try {
            svc.openTab(kind)
          } catch (e) {
            try {
              console.error(TAG, 'openTab("' + kind + '") 失败：', e)
            } catch (e2) {

            }
            showFlash(t('rail.openFailed'))
          }
        },
        [ctx, showFlash],
      )



      useLayoutEffect(() => {
        const el = tipRef.current
        if (!tip || !el) return
        const btn = btnRefs.current[tip.index]
        if (!btn) return
        try {
          const r = btn.getBoundingClientRect()
          const vw = window.innerWidth || 1200
          el.style.top = Math.round(r.bottom + 6) + 'px'
          const w = el.offsetWidth || 0
          const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), Math.max(8, vw - 8 - w))
          el.style.left = Math.round(left) + 'px'
        } catch (e) {

        }
      }, [tip, expanded, entries, mode])

      useLayoutEffect(() => {
        const el = flashRef.current
        const root = rootRef.current
        if (!flash || !el || !root) return
        try {
          const r = root.getBoundingClientRect()
          const vw = window.innerWidth || 1200
          el.style.top = Math.round(r.bottom + 8) + 'px'
          el.style.right = Math.max(8, Math.round(vw - r.right)) + 'px'
        } catch (e) {

        }
      }, [flash, entries, mode])

      useEffect(() => {
        if (!menu) return undefined
        const onDown = (e) => {
          try {
            if (menuRef.current && menuRef.current.contains(e.target)) return
            if (moreRef.current && moreRef.current.contains(e.target)) return
          } catch (err) {

          }
          setMenu(null)
        }
        const onResize = () => setMenu(null)
        const onKey = (e) => {
          if (e.key === 'Escape') setMenu(null)
        }
        document.addEventListener('mousedown', onDown, true)
        window.addEventListener('resize', onResize)
        window.addEventListener('keydown', onKey, true)
        let raf = 0
        try {
          raf = requestAnimationFrame(() => {
            const el = menuRef.current
            if (!el) return
            const first = el.querySelector('button')
            if (first && typeof first.focus === 'function') first.focus()
          })
        } catch (e) {
          raf = 0
        }
        return () => {
          document.removeEventListener('mousedown', onDown, true)
          window.removeEventListener('resize', onResize)
          window.removeEventListener('keydown', onKey, true)
          try { if (raf) cancelAnimationFrame(raf) } catch (e) {              }
        }
      }, [menu])



      const reduced = prefersReduced()
      const rows = []
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i]
        let title = ''
        try {
          title = typeof entry.title === 'function' ? String(entry.title()) : String(entry.title || entry.kind)
        } catch (e) {
          title = entry.kind
        }
        rows.push({ entry: entry, title: title, provider: entry.providerId || '' })
      }

      const slice = zrQuicknavSlice(mode, expanded, entries.length)




      const order = []
      if (mode === 'all') {
        for (let i = 0; i < slice.visible; i++) order.push(i)
      } else {
        const pinned = Math.min(COLLAPSED_COUNT, slice.visible)
        for (let i = slice.visible - 1; i >= pinned; i--) order.push(i)
        for (let i = 0; i < pinned; i++) order.push(i)
      }
      const tabStop = order.indexOf(activeIndex) >= 0 ? activeIndex : (order.length ? order[0] : 0)

      const iconFor = (row, size) => (
        row.entry.icon && typeof row.entry.icon === 'function'
          ? safeIcon(row.entry.icon, size, defaultIcon(row.entry.kind, row.title, size))
          : defaultIcon(row.entry.kind, row.title, size)
      )

      const buttonStyle = (active, focused) => ({
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flex: 'none',
        width: ITEM,
        height: ITEM,
        padding: 0,
        margin: 0,
        border: 'none',
        borderRadius: 8,
        cursor: 'pointer',
        background: active
          ? 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.16))'
          : 'transparent',
        color: active
          ? 'var(--dsw-alias-label-primary, #f5f6f7)'
          : 'var(--dsw-alias-label-secondary, #8a8f98)',
        transition: reduced ? 'none' : 'background .12s ease, color .12s ease',

        outline: focused ? '2px solid var(--dsw-alias-brand-primary, #4c78ff)' : 'none',
        outlineOffset: focused ? '1px' : '0',
      })

      const onRootKeyDown = (e) => {
        if (e.key === 'Escape') {
          setMenu(null)
          setTip(null)
          if (mode !== 'all') setExpanded(false)
          return
        }
        try {
          if (e.target && e.target.closest && e.target.closest('[role="menu"]')) return
        } catch (err) {

        }
        if (!order.length) return
        let pos = order.indexOf(activeIndex)
        if (pos < 0) pos = 0
        let next = -1
        if (e.key === 'ArrowRight') next = order[(pos + 1) % order.length]
        else if (e.key === 'ArrowLeft') next = order[(pos - 1 + order.length) % order.length]
        else if (e.key === 'Home') next = order[0]
        else if (e.key === 'End') next = order[order.length - 1]
        else return
        e.preventDefault()
        setActiveIndex(next)
        try {
          const el = btnRefs.current[next]
          if (el && typeof el.focus === 'function') el.focus()
        } catch (err) {

        }
      }


      if (mode === 'off' || !rows.length) return null

      const kids = []
      let lastProvider = null
      for (let k = 0; k < order.length; k++) {
        const i = order[k]
        const row = rows[i]
        if (!row) continue
        const entry = row.entry
        const title = row.title
        if (lastProvider !== null && row.provider !== lastProvider) {
          kids.push(
            h('span', {
              key: 'sep-' + i,
              role: 'separator',
              'aria-hidden': 'true',
              style: {
                width: 1,
                height: 14,
                margin: '0 2px',
                flex: 'none',
                alignSelf: 'center',
                background: 'var(--dsw-alias-border-l2, rgba(127,127,127,.28))',
              },
            }),
          )
        }
        lastProvider = row.provider
        const active = hover === i
        const focused = focusIndex === i
        const described = tip && tip.index === i ? tipId : undefined

        kids.push(
          h(
            'button',
            {
              key: (row.provider || '') + '/' + (entry.id || i),
              ref: (el) => {
                btnRefs.current[i] = el
              },
              type: 'button',
              className: 'dsh-rqn-item' + (active ? ' is-hover' : ''),
              'aria-label': title,
              'aria-describedby': described,

              tabIndex: i === tabStop ? 0 : -1,
              onClick: (e) => {
                e.preventDefault()
                e.stopPropagation()
                setMenu(null)
                setTip(null)
                goTab(entry.kind)
              },
              onMouseEnter: () => {
                setHover(i)
                setTip({ index: i, title: title })
              },
              onMouseLeave: () => {
                setHover((cur) => (cur === i ? null : cur))
                setTip((cur) => (cur && cur.index === i ? null : cur))
              },
              onFocus: (e) => {

                let keyboard = true
                try {
                  keyboard = !e.currentTarget.matches || e.currentTarget.matches(':focus-visible')
                } catch (err) {
                  keyboard = true
                }
                kbdRef.current = keyboard ? i : null
                setFocusIndex(keyboard ? i : null)
                setActiveIndex(i)
                cancelCollapse()
                if (mode !== 'all') setExpanded(true)
              },
              onBlur: () => {
                setFocusIndex((cur) => (cur === i ? null : cur))
                setTip((cur) => (cur && cur.index === i ? null : cur))
              },
              style: buttonStyle(active, focused),
            },
            h(
              'span',
              { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: ICON, height: ICON } },


              iconFor(row, ICON),
            ),
          ),
        )
      }


      const moreBtn = slice.overflow > 0
        ? h(
            'button',
            {
              key: 'more',
              ref: moreRef,
              type: 'button',
              className: 'dsh-rqn-more' + (menu ? ' is-open' : ''),
              'aria-label': t('rail.more'),
              'aria-haspopup': 'menu',
              'aria-expanded': menu ? 'true' : 'false',
              tabIndex: 0,
              onClick: (e) => {
                e.preventDefault()
                e.stopPropagation()
                if (menu) {
                  setMenu(null)
                  return
                }
                let top = 64
                let right = 16
                try {
                  const r = moreRef.current.getBoundingClientRect()
                  top = Math.round(r.bottom + 6)
                  right = Math.max(8, Math.round((window.innerWidth || 1200) - r.right))
                } catch (err) {

                }
                setTip(null)
                setMenuHover(-1)
                setMenu({ top: top, right: right })
              },
              onMouseEnter: () => {
                setHover('more')
                cancelCollapse()
              },
              onMouseLeave: () => {
                setHover((cur) => (cur === 'more' ? null : cur))
              },
              onFocus: (e) => {
                let keyboard = true
                try {
                  keyboard = !e.currentTarget.matches || e.currentTarget.matches(':focus-visible')
                } catch (err) {
                  keyboard = true
                }
                kbdRef.current = keyboard ? 'more' : null
                setFocusIndex(keyboard ? 'more' : null)
                cancelCollapse()
                if (mode !== 'all') setExpanded(true)
              },
              onBlur: () => {
                setFocusIndex((cur) => (cur === 'more' ? null : cur))
              },
              style: buttonStyle(hover === 'more' || !!menu, focusIndex === 'more'),
            },
            h(
              'svg',
              {
                width: ICON,
                height: ICON,
                viewBox: '0 0 16 16',
                fill: 'currentColor',
                'aria-hidden': 'true',
              },
              h('circle', { cx: 3.2, cy: 8, r: 1.25 }),
              h('circle', { cx: 8, cy: 8, r: 1.25 }),
              h('circle', { cx: 12.8, cy: 8, r: 1.25 }),
            ),
          )
        : null

      const tipEl = tip
        ? h(
            'div',
            {
              id: tipId,
              ref: tipRef,
              role: 'tooltip',
              style: {
                position: 'fixed',
                zIndex: 1001,
                top: 0,
                left: 0,
                padding: '4px 8px',
                borderRadius: 8,
                whiteSpace: 'nowrap',
                fontSize: 12,
                lineHeight: 1.3,
                pointerEvents: 'none',
                background: 'var(--dsw-alias-tooltip-bg, var(--dsw-alias-bg-layer-2, #1c1c1f))',
                color: 'var(--dsw-alias-tooltip-label, var(--dsw-alias-label-primary, #f5f6f7))',
                border: 'none',
                boxShadow: '0 2px 8px rgba(0,0,0,.18)',
              },
            },
            tip.title,
          )
        : null

      const flashEl = flash
        ? h(
            'div',
            {
              ref: flashRef,
              role: 'status',
              style: {
                position: 'fixed',
                zIndex: 1002,
                top: 64,
                right: 16,
                padding: '5px 9px',
                borderRadius: 8,
                fontSize: 12,
                lineHeight: 1.35,
                maxWidth: 280,
                color: 'var(--dsw-alias-state-error-primary, #ef4444)',
                background: 'var(--dsw-alias-bg-layer-2, #1c1c1f)',
                border: '1px solid var(--dsw-alias-state-error-primary, rgba(239,68,68,.4))',
                boxShadow: '0 2px 8px rgba(0,0,0,.18)',
              },
            },
            flash,
          )
        : null

      const menuEl = menu && slice.overflow > 0
        ? h(
            'div',
            {
              ref: menuRef,
              role: 'menu',
              className: 'dsh-rqn-menu',
              'aria-label': t('rail.more'),
              onMouseEnter: cancelCollapse,
              onMouseLeave: () => setMenuHover(-1),
              style: {
                position: 'fixed',
                zIndex: 1003,
                top: menu.top,
                right: menu.right,
                boxSizing: 'border-box',
                minWidth: 180,
                maxWidth: 260,
                maxHeight: 'min(320px, calc(100vh - 80px))',
                overflowY: 'auto',
                overscrollBehavior: 'contain',
                padding: 4,
                borderRadius: 10,
                background: 'var(--dsw-alias-bg-layer-2, #1c1c1f)',
                border: '1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.22))',
                boxShadow: 'var(--dsw-shadow-lv3, 0 8px 24px rgba(0,0,0,.24))',
                fontFamily: 'inherit',
              },
            },
            entries.slice(slice.overflowStart).map((entry, j) => {
              const idx = slice.overflowStart + j
              const row = rows[idx]
              if (!row) return null
              const hovered = menuHover === idx
              return h(
                'button',
                {
                  key: 'menu-' + (row.provider || '') + '/' + (entry.id || idx),
                  type: 'button',
                  role: 'menuitem',
                  className: 'dsh-rqn-menu-item',
                  onClick: (e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setMenu(null)
                    setTip(null)
                    goTab(entry.kind)
                  },
                  onMouseEnter: () => setMenuHover(idx),
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    width: '100%',
                    height: 30,
                    padding: '0 8px',
                    margin: 0,
                    border: 'none',
                    borderRadius: 6,
                    cursor: 'pointer',
                    background: hovered
                      ? 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.16))'
                      : 'transparent',
                    color: 'var(--dsw-alias-label-primary, #f5f6f7)',
                    fontFamily: 'inherit',
                    fontSize: 13,
                    lineHeight: '30px',
                    textAlign: 'left',
                  },
                },
                h(
                  'span',
                  { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: ICON, height: ICON, flex: 'none' } },
                  iconFor(row, ICON),
                ),
                h(
                  'span',
                  { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                  row.title,
                ),
              )
            }),
          )
        : null

      const tree = h(
        'div',
        {
          ref: rootRef,
          className: 'dsh-rqn-rail',
          role: 'toolbar',
          'aria-orientation': 'horizontal',
          'aria-label': t('rail.ariaLabel'),
          'aria-expanded': mode === 'all' ? undefined : (expanded ? 'true' : 'false'),
          onMouseEnter: () => {
            cancelCollapse()
            if (mode !== 'all') setExpanded(true)
          },
          onMouseLeave: () => {
            scheduleCollapse()
          },
          onFocus: () => {
            cancelCollapse()
          },
          onBlur: (e) => {
            const next = e && e.relatedTarget
            try {
              if (next && rootRef.current && rootRef.current.contains(next)) return
            } catch (err) {

            }
            kbdRef.current = null
            setFocusIndex(null)
            setTip(null)
            scheduleCollapse()
          },
          onKeyDown: onRootKeyDown,
          style: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: GAP,
            flex: 'none',
            height: ITEM,
            fontFamily: 'inherit',
          },
        },
        kids,
        moreBtn,
        tipEl,
        flashEl,
        menuEl,
      )


      if (portalHost && createPortal) {
        return createPortal(tree, portalHost)
      }
      return tree
    }



    return {

      inject: ['slots', 'sidebarRightTabs', 'sidebarRight'],
      apply(ctx) {
        try {

          if (zrDebug()) console.info(TAG, 'v' + QUICKNAV_VERSION + ' loaded · inline toolbar mode')
        } catch (e) {

        }



        let localeReady = false
        try {




          const off = zrRegisterLocale(ctx, NS, ['rail.ariaLabel', 'rail.anchorLabel', 'rail.more'])
          localeReady = off !== null
          if (typeof off === 'function') {
            ctx.effect(() => () => {
              try {
                off()
              } catch (e) {

              }
            }, 'dsh-rqn: locale disposer')
          }
        } catch (e) {
          localeReady = false
        }

        const mountSlot = (slot, spec, Component, extraProps) => {
          try {
            ctx.slots.inject(slot, () =>
              ctx.slots.register(spec, (props) =>
                h(Boundary, null, h(Component, Object.assign({}, props, extraProps || {}))),
              ),
            )
          } catch (e) {
            try {
              console.warn(TAG, '这个宿主没有 "' + slot + '" 插槽，快捷导航无法挂载。')
            } catch (e2) {

            }
          }
        }




        const spec = { name: 'conversation.session.header.utilities', id: 'dsh-rqn-rail', order: -20, label: t('rail.ariaLabel') }
        if (localeReady) spec.locale = NS
        mountSlot('conversation.session.header.utilities', spec, Rail, { ctx })
      },
    }
    }

        let disposeLayer = function () {};
        const apply = function () {
          const pref = readPref();
          const prev = disposeLayer;





          disposeLayer = applyTokens(theme, pref);
          try { prev(); } catch (e) {              }
        };
        ctx.effect(function () {
          apply();


          try { zrPullPrefMirror(); } catch (e) {              }


          try { preloadBgImages(); } catch (e) {              }


          try {
            zrRegisterSettingsEntries(ctx);
          } catch (e) {
            try { console.warn('[zhuoer-theme] 设置入口注册失败', (e && e.message) || e); } catch (e2) {              }
          }

          try {
            const qn = makeQuicknavModule(React, ReactDOMLib);
            const need = ['slots', 'sidebarRightTabs', 'sidebarRight'];
            const boot = function () { try { qn.apply(ctx); } catch (e) { try { console.warn('[zhuoer-theme] 快捷导航未激活:', e && e.message); } catch (e2) {} } };
            if (typeof ctx.inject === 'function') ctx.inject(need, boot); else boot();
          } catch (e) {              }
          const disposeResizeHint = setupResizeHint();


          let disposeQuickPick = function () {};
          try {
            disposeQuickPick = zrMountQuickPick(ctx, React) || function () {};
          } catch (e) {                  }


          let disposeLiveState = function () {};
          try {
            disposeLiveState = zrMountLiveState(ctx, React) || function () {};


            listeners.add(zrLiveRefresh);
          } catch (e) {                    }
          const onMedia = function () { apply(); };
          let mq = null;
          try { mq = window.matchMedia('(prefers-color-scheme: dark)'); if (mq && mq.addEventListener) mq.addEventListener('change', onMedia); } catch (e) {              }
          listeners.add(apply);




          let autoSlotSeen = -1;
          const autoThemeTick = function () {
            try {
              const p = readPref();
              if (!p || p.autoTheme !== true) { autoSlotSeen = -1; return; }


              if (zrAutoIsPinned()) { autoSlotSeen = zrAutoSlotAt(new Date().getHours()); return; }
              const hour = new Date().getHours();
              const slot = zrAutoSlotAt(hour);
              if (slot === autoSlotSeen) return;
              autoSlotSeen = slot;
              const want = zrAutoThemeFor(p, hour);
              if (!want || want === p.theme) return;
              writePref({ theme: want });

              emitChange();
            } catch (e) {              }
          };



          listeners.add(autoThemeTick);
          autoThemeTick();
          const autoThemeTimer = setInterval(autoThemeTick, 60 * 1000);
          let autoThemeVisible = null;
          try {
            autoThemeVisible = function () { if (!document.hidden) autoThemeTick(); };
            document.addEventListener('visibilitychange', autoThemeVisible);
          } catch (e) { autoThemeVisible = null; }

          return function () {
            listeners.delete(apply);
            try { clearInterval(autoThemeTimer); } catch (e) {              }
            try { if (autoThemeVisible) document.removeEventListener('visibilitychange', autoThemeVisible); } catch (e) {              }
            try { if (mq && mq.removeEventListener) mq.removeEventListener('change', onMedia); } catch (e) {              }
            try { disposeLayer(); } catch (e) {              }
            try { disposeResizeHint(); } catch (e) {              }
            try { disposeQuickPick(); } catch (e) {              }
            try { disposeLiveState(); } catch (e) {              }
            try { listeners.delete(zrLiveRefresh); } catch (e) {              }


            try {
              if (zrFontTakenOver) {
                try {
                  if (zrHostFontsKnown(themeRef)) zrRestoreFontSizes(zrHostFontSizes(themeRef));
                  else zrClearFontSizes();
                } finally { zrFontTakenOver = false; }
                try { document.documentElement.setAttribute('data-zr-font-taken', '0'); } catch (e) {              }
              }
            } catch (e) {              }
            try { const lv = document.getElementById(STYLE_ID + '-live'); if (lv) lv.remove(); } catch (e) {              }
            try { const el = document.getElementById(STYLE_ID); if (el) el.remove(); } catch (e) {              }
            try { const pk = document.getElementById(STYLE_ID + '-pick'); if (pk) pk.remove(); } catch (e) {              }

            try { clearTimeout(zrSkinT); zrSkinT = 0; } catch (e) {              }
            try { clearTimeout(lateProbeTimer); lateProbeTimer = 0; } catch (e) {              }
            try { if (zrSkinObs) { zrSkinObs.disconnect(); zrSkinObs = null; } } catch (e) {              }
            try { clearTimeout(hostReapplyTimer); hostReapplyTimer = 0; } catch (e) {              }


            try { if (zrMirrorTimer) { clearTimeout(zrMirrorTimer); zrMirrorTimer = 0; } } catch (e) {              }

            try { if (zrPullSettleTimer) { clearTimeout(zrPullSettleTimer); zrPullSettleTimer = 0; } } catch (e) {              }

            try { zrProbeCleanup(); } catch (e) {              }
          };
        }, 'dsh-zhuoer-theme: token layer');





      }
  },
});
