#!/usr/bin/env node
// ztheme-import 转换模块的测试：
//   1. 颜色原语：oklch 两端与 hex 往返（含 #fff、纯黑、已知中间值）
//   2. 链接解析：三种合法形态 + 四种拒绝形态
//   3. 端到端：一份合成 registry item → spec，字段齐全、值全为 #rrggbb、
//      标题剥站点后缀、radius 0px → radiusScale 0
//   4. 实证最强的一条：spec 通过 client.js 真实的 sanitizeCustomSpec，
//      且 buildCustomTokens 能派生出完整 token 表（手法与 tweakcn CLI 的 runVerify 相同）
// 用法：node scripts/test-ztheme-import.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mod = await import(pathToFileURL(join(root, 'ztheme-import.js')).href);
const { THEMES, THEME_IDS } = await import(pathToFileURL(join(root, 'themes.mjs')).href);

let fails = 0;
const ok = (name, pass, detail) => {
  if (pass) console.log('OK    ' + name + (detail ? '（' + detail + '）' : ''));
  else { fails++; console.error('FAIL  ' + name + (detail ? '（' + detail + '）' : '')); }
};
const eq = (a, b) => a === b;

// ---- 1. 颜色原语 ----
ok('oklch 白 = #ffffff', eq(mod.oklchToHex('oklch(1 0 0)'), '#ffffff'));
ok('oklch 黑 = #000000', eq(mod.oklchToHex('oklch(0 0 0)'), '#000000'));
ok('hex 六位原样（小写）', eq(mod.oklchToHex('#AABBCC'), '#aabbcc'));
ok('hex 三位展开', eq(mod.oklchToHex('#abc'), '#aabbcc'));
{
  // 中间值往返：oklch → hex → hsl → hex 应稳定；纯色相 30 的红应有正色相
  const hex = mod.oklchToHex('oklch(0.5 0.15 30)');
  const p = mod.hslOf(hex);
  const back = mod.hslHex(p[0], p[1], p[2]);
  ok('oklch→hex→hsl→hex 往返稳定', eq(hex, back), hex + ' h=' + p[0].toFixed(1));
  const wcag = mod.contrastHex('#000000', '#ffffff');
  ok('WCAG 黑白对比 = 21', Math.abs(wcag - 21) < 0.01, String(wcag.toFixed(2)));
  ok('非法 oklch 抛错（不静默）', (() => { try { mod.oklchToHex('oklch(0.5 0.1)'); return false; } catch (e) { return true; } })());
}

// ---- 2. 链接解析 ----
ok('解析 www 分享页', eq(mod.parseZthemeShareUrl('https://www.ztheme.com.cn/themes/pixel-hellfire'), 'pixel-hellfire'));
ok('解析裸域分享页', eq(mod.parseZthemeShareUrl('https://ztheme.com.cn/themes/pixel-hellfire'), 'pixel-hellfire'));
ok('解析 registry 直链（.json）', eq(mod.parseZthemeShareUrl('https://www.ztheme.com.cn/r/themes/pixel-hellfire.json'), 'pixel-hellfire'));
ok('拒绝外站', eq(mod.parseZthemeShareUrl('https://evil.com/themes/pixel-hellfire'), null));
ok('拒绝其它路径', eq(mod.parseZthemeShareUrl('https://www.ztheme.com.cn/editor/theme'), null));
ok('拒绝 http 子域伪造', eq(mod.parseZthemeShareUrl('https://ztheme.com.cn.evil.com/themes/a'), null));
ok('拒绝非字符串', eq(mod.parseZthemeShareUrl(123), null));
ok('拒绝带查询串', eq(mod.parseZthemeShareUrl('https://www.ztheme.com.cn/themes/a?x=1'), null));

// ---- 3+4. 端到端 ----
// 合成一份 registry item（色值取自 ztheme 内置预设的真实形态：oklch 字符串）
const fixture = {
  name: 'fixture-flame',
  type: 'registry:style',
  cssVars: {
    theme: {
      'font-sans': 'Oxanium, "Ztheme Han", "PingFang SC", sans-serif',
      'font-mono': '"Source Code Pro", monospace',
      radius: '0px',
    },
    light: {
      background: 'oklch(0.9535 0.0131 82.4018)',
      foreground: 'oklch(0.2369 0.0184 47.9240)',
      card: 'oklch(0.9803 0.0062 75.4072)',
      popover: 'oklch(0.9803 0.0062 75.4072)',
      primary: 'oklch(0.5017 0.1626 31.6389)',
      'primary-foreground': 'oklch(1.0000 0 0)',
      secondary: 'oklch(0.9014 0.0189 75.3120)',
      accent: 'oklch(0.8503 0.0596 66.8806)',
      muted: 'oklch(0.9181 0.0178 81.3298)',
      destructive: 'oklch(0.4754 0.1783 24.2135)',
      border: 'oklch(0.8451 0.0313 76.9337)',
      'chart-1': 'oklch(0.5479 0.1833 31.6553)',
      'chart-2': 'oklch(0.5196 0.0918 152.9843)',
      'chart-3': 'oklch(0.7194 0.1403 87.9140)',
      'chart-4': 'oklch(0.5550 0.0775 222.8095)',
      'chart-5': 'oklch(0.5169 0.1367 317.1368)',
      radius: '0px',
    },
    dark: {
      background: 'oklch(0.1796 0.0118 48.0420)',
      foreground: 'oklch(0.9186 0.0195 80.1152)',
      card: 'oklch(0.2260 0.0149 48.0419)',
      popover: 'oklch(0.2260 0.0149 48.0419)',
      primary: 'oklch(0.6531 0.1830 33.2835)',
      'primary-foreground': 'oklch(0.1925 0.0170 45.0912)',
      secondary: 'oklch(0.2998 0.0186 45.8048)',
      accent: 'oklch(0.3446 0.0648 29.1315)',
      muted: 'oklch(0.2775 0.0154 45.3357)',
      destructive: 'oklch(0.6315 0.1767 19.2721)',
      border: 'oklch(0.3385 0.0228 44.4267)',
      'chart-1': 'oklch(0.6660 0.1744 33.3312)',
      'chart-2': 'oklch(0.7469 0.1137 153.4413)',
      'chart-3': 'oklch(0.8259 0.1331 90.3855)',
      'chart-4': 'oklch(0.7382 0.0806 222.3168)',
      'chart-5': 'oklch(0.6953 0.1135 317.6087)',
    },
  },
};

const built = mod.zthemeToSpec(fixture, {
  title: '焰芯像素 | Ztheme',
  slug: 'pixel-hellfire',
  themes: THEMES,
  themeIds: THEME_IDS,
});
ok('转换产出 spec', !!built && !!built.spec);
const spec = built && built.spec;
if (!spec) { console.error('FAIL  转换失败，后续用例跳过'); process.exit(1); }

ok('id 由 slug 派生且合法', eq(spec.id, 'ztheme-pixel-hellfire'), spec.id);
ok('label 取分享页标题并剥站点后缀', eq(spec.label, '焰芯像素'), spec.label);
ok('radius 0px → radiusScale 0', eq(spec.radiusScale, 0), String(spec.radiusScale));
ok('非随包字体保留首选族名并接 Inter 兜底', eq(spec.font.body, 'Oxanium, Inter'), spec.font.body);
ok('随包字体原样透传', eq(mod.zthemeToSpec({ ...fixture, cssVars: { ...fixture.cssVars, theme: { ...fixture.cssVars.theme, 'font-sans': 'DM Sans, sans-serif' } } }, { slug: 'x' }).spec.font.body, 'DM Sans'));
ok('serif 栈兜底选随包衬线 Lora', eq(mod.zthemeToSpec({ ...fixture, cssVars: { ...fixture.cssVars, theme: { ...fixture.cssVars.theme, 'font-sans': 'Merriweather, serif' } } }, { slug: 'x' }).spec.font.body, 'Merriweather, Lora'));
ok('monospace 栈兜底选随包等宽 Geist Mono', eq(mod.zthemeToSpec({ ...fixture, cssVars: { ...fixture.cssVars, theme: { ...fixture.cssVars.theme, 'font-sans': 'Courier New, monospace' } } }, { slug: 'x' }).spec.font.body, 'Courier New, Geist Mono'));
ok('CSS 通用族关键字不占作者位：ui-sans-serif → Inter', eq(mod.zthemeToSpec({ ...fixture, cssVars: { ...fixture.cssVars, theme: { ...fixture.cssVars.theme, 'font-sans': 'ui-sans-serif, sans-serif' } } }, { slug: 'x' }).spec.font.body, 'Inter'));
ok('系统衬线族保留在 Lora 前（装了就用）', eq(mod.zthemeToSpec({ ...fixture, cssVars: { ...fixture.cssVars, theme: { ...fixture.cssVars.theme, 'font-sans': 'Georgia, serif' } } }, { slug: 'x' }).spec.font.body, 'Georgia, Lora'));
ok('字体栈为空回落 Inter', eq(mod.zthemeToSpec({ ...fixture, cssVars: { ...fixture.cssVars, theme: { ...fixture.cssVars.theme, 'font-sans': '' } } }, { slug: 'x' }).spec.font.body, 'Inter'));
ok('base 在内置清单里', THEME_IDS.indexOf(spec.base) !== -1, spec.base);
const hexOk = (t) => Object.keys(t).every((k) => /^#[0-9a-f]{6}$/.test(t[k]));
ok('浅色表全为 #rrggbb', hexOk(spec.light));
ok('深色表全为 #rrggbb', hexOk(spec.dark));
ok('底色来自 registry background', eq(spec.light['--dsw-alias-bg-base'], mod.oklchToHex(fixture.cssVars.light.background)), spec.light['--dsw-alias-bg-base']);
ok('卡片族跟随作者 card', eq(spec.light['--dsw-alias-card-fill'], mod.oklchToHex(fixture.cssVars.light.card)));
ok('styles 形态兼容', (() => {
  const alt = { name: fixture.name, styles: fixture.cssVars };
  const b2 = mod.zthemeToSpec(alt, { slug: 'pixel-hellfire' });
  return !!b2 && !!b2.spec && !!b2.spec.light['--dsw-alias-bg-base'];
})());
ok('缺 light/dark 返回 null', eq(mod.zthemeToSpec({ cssVars: { light: {} } }), null));
ok('标题为空回落 registry name', eq(mod.zthemeToSpec(fixture, { slug: 'pixel-hellfire' }).spec.label, 'fixture-flame'));

// ---- 4. 通过插件真实 sanitize + 派生（从 client.js 抠函数，与 tweakcn CLI 同一手法） ----
{
  const src = readFileSync(join(root, 'client.js'), 'utf8');
  const start = src.indexOf('// #region derive');
  const end = src.indexOf('// #endregion derive');
  if (start < 0 || end < 0) { console.error('FAIL  client.js 里找不到 #region derive（先 npm run build）'); process.exit(1); }
  const region = src.slice(start, end);
  const grabFn = (name) => {
    const i = src.indexOf('function ' + name + '(');
    if (i < 0) throw new Error('找不到 function ' + name);
    const open = src.indexOf('{', i);
    let depth = 0, j = open, inS = false, esc = false;
    for (; ; j++) {
      const c = src[j];
      if (inS) {
        if (esc) esc = false;
        else if (c === '\\') esc = true;
        else if (c === '"') inS = false;
        continue;
      }
      if (c === '"') { inS = true; continue; }
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) { j++; break; } }
    }
    return src.slice(i, j);
  };
  const helpers = ['hexHsl', 'hslHex', 'zrLin', 'parseHexColor', 'toHexColor', 'zrHexLum', 'zrRatio', 'zrContrast']
    .map(grabFn).join('\n');
  const make = new Function('THEMES', 'THEME_IDS',
    helpers + '\n' + grabFn('sanitizeCustomSpec') + '\n' + region +
    '\nreturn { ANCHOR_GROUPS, buildCustomTokens, sanitizeCustomSpec };');
  const api = make(THEMES, THEME_IDS);

  const safe = api.sanitizeCustomSpec(spec);
  ok('spec 通过插件 sanitizeCustomSpec', !!safe, safe ? 'id=' + safe.id + ' base=' + safe.base : '被拒');
  if (safe) {
    for (const scheme of ['light', 'dark']) {
      const tokens = api.buildCustomTokens(safe, scheme);
      ok(scheme + ' 派生出完整 token 表', Object.keys(tokens).length >= 150, Object.keys(tokens).length + ' 个');
      ok(scheme + ' 底色与转换值一致', eq(tokens['--dsw-alias-bg-base'], spec[scheme]['--dsw-alias-bg-base']));
    }
  }

  // 阶梯漂移对账：插件的 DEPTH_LADDER 若改了而本模块没跟，转换层序会静默偏离。
  const ladder = {};
  for (const m of region.matchAll(/'(--dsw-alias-bg-layer-\d)',\s*([\d.]+)\]/g)) ladder[m[1]] = parseFloat(m[2]);
  const want = { '--dsw-alias-bg-layer-1': 0.04, '--dsw-alias-bg-layer-2': 0.08, '--dsw-alias-bg-layer-3': 0.12, '--dsw-alias-bg-layer-4': 0.16 };
  const drift = Object.keys(want).filter((k) => ladder[k] !== want[k]);
  ok('深色阶梯档位与插件派生引擎一致（4/8/12/16%）', drift.length === 0,
    drift.length ? drift.map((k) => k.replace('--dsw-alias-', '') + ' 插件 ' + ladder[k]).join('；') : '一致');
}

if (fails) { console.error('\nFAIL  ' + fails + ' 项'); process.exit(1); }
console.log('\nPASS  ztheme-import 全部通过');
