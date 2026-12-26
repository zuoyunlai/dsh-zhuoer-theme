// ztheme-import.js —— Ztheme 主题 → dsh-zhuoer-theme 自定义主题的纯转换模块
//
// 与 scripts/ztheme-to-dsh.mjs（tweakcn 仓的 CLI）同一套规则的无副作用形态：
// 不读盘、不联网、不依赖插件运行时，宿主半边（index.js）与测试脚本都能直接 import。
// 规则真源仍是 tweakcn 的 CLI 与 docs/specs/ztheme-surface-ladder.md；两边改动要同步，
// scripts/test-ztheme-import.mjs 里有一条「深色阶梯档位与插件派生引擎一致」的对账门。
//
// 输入是 ztheme registry item（GET /r/themes/<slug> 的 JSON）：
//   { name, cssVars: { theme, light, dark } }   也兼容 { styles: { light, dark } } 形态
// 输出是插件的 custom spec：{ id, label, base, light, dark, font, radiusScale, autoDark }
//   —— 值全部是 #rrggbb，能直接通过 client.js 的 sanitizeCustomSpec（测试里有实证）。
//
// 保真边界（与 CLI 相同）：ztheme 出锚点，其余 220+ token 交给插件派生
//（文字地板、深度阶梯、暗部饱和封顶都在那边）；阴影、间距、字距不搬；
// 字体只认插件内置的 14 个族名，不认识就回落 Inter。

// ---------- 颜色原语（自包含；插件坚持零依赖，这里不复用 culori） ----------

const HEX6 = /^#[0-9a-f]{6}$/i;
const HEX3 = /^#[0-9a-f]{3}$/i;

function clamp01(v) { return Math.max(0, Math.min(1, v)); }

function chan(v) {
  return Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
}

/** oklch(l c h) / #rgb / #rrggbb → 小写 #rrggbb；解析不了抛错（不静默跳过）。 */
export function oklchToHex(input) {
  const s = String(input).trim();
  if (HEX3.test(s)) {
    return ('#' + s.slice(1).split('').map(function (c) { return c + c; }).join('')).toLowerCase();
  }
  if (HEX6.test(s)) return s.toLowerCase();
  const m = /^oklch\(\s*([0-9.]+%?)\s+([0-9.]+%?)\s+(-?[0-9.]+(?:deg)?)\s*(?:\/\s*([0-9.]+%?)\s*)?\)$/i.exec(s);
  if (!m) throw new Error('无法解析颜色：' + s);
  let l = parseFloat(m[1]);
  if (/%/.test(m[1])) l = l / 100;
  let c = parseFloat(m[2]);
  if (/%/.test(m[2])) c = (c / 100) * 0.4;
  let h = parseFloat(m[3]);
  if (m[3].toLowerCase().indexOf('deg') !== -1) h = parseFloat(m[3]);
  h = ((h % 360) + 360) % 360;
  // oklch → oklab
  const hr = (h * Math.PI) / 180;
  const bigA = c * Math.cos(hr);
  const bigB = c * Math.sin(hr);
  // oklab → LMS' → LMS（Björn Ottosson 的公开矩阵，与 culori 同源同值）
  const l_ = l + 0.3963377774 * bigA + 0.2158037573 * bigB;
  const m_ = l + 0.1055633458 * bigA - 0.0638541728 * bigB;
  const s_ = l - 0.0894841775 * bigA - 1.2914855480 * bigB;
  const L = l_ * l_ * l_;
  const M = m_ * m_ * m_;
  const S = s_ * s_ * s_;
  const lr = 4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S;
  const lg = -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S;
  const lb = -0.0041960863 * L - 0.7034186147 * M + 1.7076147010 * S;
  const gam = (v) => {
    const x = clamp01(v);
    return x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
  };
  return '#' + chan(gam(lr) * 255) + chan(gam(lg) * 255) + chan(gam(lb) * 255);
}

/** #rrggbb → [h(0-360), s(0-1), l(0-1)]。面层阶梯的判据单位就是 HSL 明度加法，必须同单位。 */
export function hslOf(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return [h, s, l];
}

/** hsl → #rrggbb。层序修补用：阶梯按 HSL 明度加法，往返必须同单位。 */
export function hslHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return '#' + chan((r + m) * 255) + chan((g + m) * 255) + chan((b + m) * 255);
}

/** #rrggbb → CIELAB（D65 白点）。只用于挑 base 主题的欧氏距离。 */
export function srgbToLab(hex) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const r = ch[0], g = ch[1], b = ch[2];
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

export const labDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** WCAG 相对亮度：只认 #rrggbb，非法输入返回 null。 */
export function luminanceHex(hex) {
  if (typeof hex !== 'string' || !HEX6.test(hex)) return null;
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** WCAG 对比度；任一颜色非法返回 null（不当 0，也不当达标）。 */
export function contrastHex(a, b) {
  const la = luminanceHex(a);
  const lb = luminanceHex(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** 有彩色的强调色：饱和度够、不是纯明暗面。 */
export function isChromatic(hex, minSat) {
  const parts = hslOf(hex);
  const s = parts[1], l = parts[2];
  return s >= (minSat || 0.35) && l >= 0.2 && l <= 0.9;
}

// ---------- 链接解析 ----------

export const ZTHEME_ORIGIN = 'https://www.ztheme.com.cn';

/**
 * 分享链接 → slug。只认两种形态，其余一律 null（防 SSRF 的第一道闸在调用方，
 * 这里先把「像不像 ztheme 主题链接」收紧成可枚举的形态）：
 *   https://ztheme.com.cn/themes/<slug>
 *   https://www.ztheme.com.cn/r/themes/<slug>   （registry 直链，带不带 .json 都行）
 */
export function parseZthemeShareUrl(url) {
  if (typeof url !== 'string') return null;
  const m = /^https?:\/\/(?:www\.)?ztheme\.com\.cn\/(?:r\/)?themes\/([a-z0-9-]{1,64})(?:\.json)?\/?$/i.exec(url.trim());
  if (!m) return null;
  return m[1].toLowerCase();
}

// ---------- 映射表（与 tweakcn scripts/ztheme-to-dsh.mjs 保持同一套） ----------

// 有直接对应位的锚点；次色/警告/成功在 ztheme 语义里没有位置，从色板按色相挑。
const DIRECT_MAP = [
  ['--dsw-alias-bg-base', 'background', '底色'],
  ['--dsw-alias-label-primary', 'foreground', '文字'],
  ['--dsw-alias-border-l1', 'border', '边框'],
  ['--dsw-alias-brand-primary', 'primary', '品牌主色'],
  ['--dsw-alias-state-error-primary', 'destructive', '危险'],
  // 彩底文字跟作者：插件会按对比度在黑白里二选一，不写这档作者要的白字会被换掉。
  ['--dsw-alias-label-primary-foreground', 'primary-foreground', '彩底文字'],
  ['--dsw-alias-label-on-color', 'primary-foreground', '彩底文字（通用）'],
];
const SURFACE_MAP = [
  ['--dsw-alias-bg-layer-1', 'card'],
  ['--dsw-alias-bg-layer-2', 'popover'],
  ['--dsw-alias-bg-overlay', 'popover'],
];
// DSH 的卡片画的是 card-fill 一族：只映射 layer 的话，转过来的主题卡片会退回 base 的卡片色。
const CARD_FILL_ANCHORS = [
  '--dsw-alias-card-fill',
  '--dsw-alias-card-tile-fill',
  '--dsw-alias-settings-card-fill',
  '--dsw-alias-onboarding-card-fill',
];
const ACCENT_CANDIDATES = ['secondary', 'accent', 'chart-2', 'chart-3', 'chart-1', 'chart-4', 'chart-5'];
const WARN_CANDIDATES = ['chart-4', 'chart-5', 'chart-3', 'chart-2', 'chart-1'];
const SUCCESS_CANDIDATES = ['chart-5', 'chart-2', 'chart-3', 'chart-4'];
// 插件字体白名单（src/09-assets.js / README 同一份清单）。ztheme 出别的族名时回落 Inter。
const FONTS = new Set([
  'Geist', 'Space Grotesk', 'DM Sans', 'IBM Plex Sans', 'Atkinson Hyperlegible Next',
  'Instrument Sans', 'Inter', 'Manrope', 'JetBrains Mono', 'Geist Mono', 'Fira Code',
  'Lora', 'Fraunces', 'Source Serif 4',
]);

/** 插件 DEPTH_LADDER 的镜像（深色：4/8/12/16%）。改插件不改这里，层序会静默漂移。 */
const DARK_LADDER = {
  '--dsw-alias-bg-layer-1': 0.04,
  '--dsw-alias-bg-layer-2': 0.08,
  '--dsw-alias-bg-layer-3': 0.12,
  '--dsw-alias-bg-layer-4': 0.16,
};
const LADDER_TOL = 0.02;
// 逐级档位：深色用插件 DEPTH_LADDER，浅色镜像一套且收得更紧（浅色底离白近，档位一大就压灰）。
const LADDER_STEPS = {
  dark: [
    ['--dsw-alias-bg-layer-2', 0.04],
    ['--dsw-alias-bg-layer-3', 0.08],
    ['--dsw-alias-bg-layer-4', 0.12],
    ['--dsw-alias-bg-overlay', 0.1],
  ],
  light: [
    ['--dsw-alias-bg-layer-2', 0.03],
    ['--dsw-alias-bg-layer-3', 0.06],
    ['--dsw-alias-bg-layer-4', 0.09],
    ['--dsw-alias-bg-overlay', 0.075],
  ],
};

/**
 * 同向修补：一条面层链只允许一个方向。方向取自主题自己写过的面
 *（深色卡片必然更亮，浅色亮暗都合法）；逐级按「前一个面」推进而不是从卡片一次加档。
 */
function repairStack(out, scheme, bgHex, authored, rows, decisions) {
  const L1 = '--dsw-alias-bg-layer-1';
  const L2 = '--dsw-alias-bg-layer-2';
  const l1Hex = out[L1];
  const l2Hex = out[L2];
  const bgH = bgHex ? hslOf(bgHex)[2] : null;
  if (bgH === null) return;
  const honored = scheme === 'light' ? authored : new Set();
  const order = LADDER_STEPS[scheme];
  const step1 = scheme === 'dark' ? DARK_LADDER[L1] : 0.03;
  const HI = scheme === 'dark' ? 0.62 : 0.985;
  const LO = scheme === 'dark' ? 0 : 0.5;

  if (!l1Hex && !l2Hex) return;

  const level = (hex) => (hex ? hslOf(hex)[2] : null);

  let dir = 0;
  const faces = [l1Hex, l2Hex];
  for (let i = 0; i < faces.length; i++) {
    const d = level(faces[i]);
    if (d === null || Math.abs(d - bgH) <= 0.005) continue;
    dir = d > bgH ? 1 : -1;
    break;
  }
  if (!dir) {
    if (scheme === 'dark' && l2Hex) dir = 1;
    else {
      decisions.push(scheme + '：面层与底色同值，按平铺保留，不做修补');
      return;
    }
  }

  const nextLevel = (prev, step) =>
    dir > 0
      ? (prev >= HI ? prev : Math.min(prev + step, HI))
      : (prev <= LO ? prev : Math.max(prev - step, LO));

  // 参考色取「作者写过的面里饱和度最高的」：拿白卡调色会把修补层做成中性灰，丢掉主题色相。
  const satOf = (hex) => (hex ? hslOf(hex)[1] : -1);
  const refs = [l1Hex, l2Hex, bgHex].filter(Boolean).sort((a, b) => satOf(b) - satOf(a));
  const rh = hslOf(refs[0])[0];
  const rs = hslOf(refs[0])[1];

  const write = (anchor, target, curHex, why) => {
    const hex = hslHex(rh, rs, target);
    if (hex === curHex) return false;
    out[anchor] = hex;
    rows.push({ scheme: scheme, kind: 'surface-fix', anchor: anchor, hex: hex, why: why });
    decisions.push(scheme + '：沿' + (dir > 0 ? '提亮' : '压暗') + '方向修补 ' + anchor + ' 到 ' + hex + '（' + why + '）');
    return true;
  };

  let prev;
  if (!l1Hex) {
    prev = bgH;
    if (scheme === 'light' && honored.has(L2)) {
      const target = nextLevel(prev, step1);
      if (write(L1, target, undefined, '卡片与底色同值，先把一级面补在底色与浮层之间')) prev = target;
    }
  } else {
    prev = level(l1Hex);
  }

  for (let i = 0; i < order.length; i++) {
    const anchor = order[i][0];
    const step = order[i][1];
    const curHex = out[anchor];
    const cur = level(curHex);

    if (cur !== null && honored.has(anchor)) {
      const d = cur - prev;
      if (Math.abs(d) > 0.005) dir = d > 0 ? 1 : -1;
      prev = cur;
      continue;
    }

    const target = nextLevel(prev, step);
    if (cur !== null && (cur - target) * dir >= 0) {
      prev = cur;
      continue;
    }
    if (write(anchor, target, curHex, '上一级在 ' + prev.toFixed(3) + '，不同向就会对台')) prev = target;
  }
}

function pickFrom(table, candidates, accept) {
  for (let i = 0; i < candidates.length; i++) {
    const key = candidates[i];
    const raw = table[key];
    if (!raw) continue;
    let hex;
    try { hex = oklchToHex(raw); } catch (e) { continue; }
    if (accept(hex)) return { key: key, hex: hex };
  }
  return null;
}

// ---------- 主转换 ----------

function buildScheme(scheme, vars, out0) {
  const table = vars[scheme] || {};
  const out = out0 || {};
  const rows = [];
  const decisions = [];
  const used = new Set();

  for (let i = 0; i < DIRECT_MAP.length; i++) {
    const anchor = DIRECT_MAP[i][0];
    const key = DIRECT_MAP[i][1];
    const raw = table[key];
    if (!raw) continue;
    let hex;
    try { hex = oklchToHex(raw); } catch (e) { continue; }
    out[anchor] = hex;
    used.add(key);
    rows.push({ scheme: scheme, kind: 'anchor', anchor: anchor, from: key, hex: hex });
  }

  // 次色：要「真的有色、且与主色可区分」。secondary 常是灰面、chart 常是单色阶，都要拦。
  const primaryHex = out['--dsw-alias-brand-primary'];
  const primaryHue = primaryHex ? hslOf(primaryHex)[0] : null;
  const accent = pickFrom(table, ACCENT_CANDIDATES, function (h) {
    if (!isChromatic(h, 0.35)) return false;
    if (primaryHue === null || primaryHue === undefined) return true;
    const d = Math.abs(hslOf(h)[0] - primaryHue);
    return Math.min(d, 360 - d) >= 25;
  });
  if (accent) {
    out['--dsw-alias-trajectory-accent'] = accent.hex;
    used.add(accent.key);
    rows.push({ scheme: scheme, kind: 'infer', anchor: '--dsw-alias-trajectory-accent', from: accent.key, hex: accent.hex });
  } else {
    decisions.push(scheme + '：次色无够彩候选（secondary/accent 都是灰面），回落 base');
  }

  // 警告：色相落在琥珀/橙区间才认，蓝色 chart 不能当警告。
  const warn = pickFrom(table, WARN_CANDIDATES, function (h) {
    const p = hslOf(h);
    return p[1] >= 0.35 && p[2] >= 0.35 && p[2] <= 0.88 && p[0] >= 18 && p[0] <= 75;
  });
  if (warn) {
    out['--dsw-alias-state-warn-primary'] = warn.hex;
    used.add(warn.key);
    rows.push({ scheme: scheme, kind: 'infer', anchor: '--dsw-alias-state-warn-primary', from: warn.key, hex: warn.hex });
  } else {
    decisions.push(scheme + '：没有琥珀/橙色候选，警告回落 base');
  }

  // 成功：色相落在绿→青区间才认。
  const success = pickFrom(table, SUCCESS_CANDIDATES, function (h) {
    const p = hslOf(h);
    return p[1] >= 0.28 && p[2] >= 0.3 && p[2] <= 0.88 && p[0] >= 110 && p[0] <= 205;
  });
  if (success) {
    out['--dsw-alias-state-success-primary'] = success.hex;
    used.add(success.key);
    rows.push({ scheme: scheme, kind: 'infer', anchor: '--dsw-alias-state-success-primary', from: success.key, hex: success.hex });
  } else {
    decisions.push(scheme + '：没有绿/青候选，成功回落 base');
  }

  // 面层（关系口径）：同底色不覆盖；二级与一级同色不覆盖二级；深色贴阶梯档位不抢；
  // 覆盖值高过其后阶梯时由 repairStack 抬回去；浮层照抄二级面（popover 就是浮层）。
  const bgHex = out['--dsw-alias-bg-base'];
  const bgH = bgHex ? hslOf(bgHex)[2] : null;
  const layer1Hex = table.card ? oklchToHexSafe(table.card) : null;
  const authored = new Set();
  for (let i = 0; i < SURFACE_MAP.length; i++) {
    const anchor = SURFACE_MAP[i][0];
    const key = SURFACE_MAP[i][1];
    const raw = table[key];
    if (!raw) continue;
    let hex;
    try { hex = oklchToHex(raw); } catch (e) { continue; }
    if (bgHex && hex === bgHex) {
      decisions.push(scheme + '：跳过 ' + anchor + '（' + key + ' 与底色同为 ' + hex + '）');
      continue;
    }
    if (anchor === '--dsw-alias-bg-layer-2' && layer1Hex && hex === layer1Hex) {
      decisions.push(scheme + '：跳过 ' + anchor + '（与一级面同为 ' + hex + '，两级会塌成一级）');
      continue;
    }
    if (scheme === 'dark' && bgH !== null) {
      const target = Math.min(0.62, bgH + DARK_LADDER[anchor]);
      const got = hslOf(hex)[2];
      if (Math.abs(got - target) <= LADDER_TOL) {
        decisions.push(scheme + '：跳过 ' + anchor + '（与阶梯目标只差 ' + (got - target).toFixed(3) + '，这一档交给派生）');
        continue;
      }
    }
    const prevVal = out[anchor];
    if (prevVal && prevVal === hex) {
      used.add(key);
      continue;
    }
    out[anchor] = hex;
    authored.add(anchor);
    used.add(key);
    rows.push({ scheme: scheme, kind: 'surface', anchor: anchor, from: key, hex: hex });
  }

  repairStack(out, scheme, bgHex, authored, rows, decisions);

  // 卡片族跟作者的 card 走（不是 layer-1：平铺主题会补出一级面，卡片却应保持平铺）。
  const cardHex = table.card ? oklchToHexSafe(table.card) : null;
  if (cardHex) {
    for (let i = 0; i < CARD_FILL_ANCHORS.length; i++) {
      const anchor = CARD_FILL_ANCHORS[i];
      if (out[anchor] === cardHex) continue;
      out[anchor] = cardHex;
      rows.push({ scheme: scheme, kind: 'card', anchor: anchor, from: 'card', hex: cardHex });
    }
    const cp = hslOf(cardHex);
    const hover = hslHex(cp[0], cp[1], Math.min(0.9, cp[2] + 0.05));
    if (out['--dsw-alias-card-fill-hover'] !== hover) {
      out['--dsw-alias-card-fill-hover'] = hover;
      rows.push({ scheme: scheme, kind: 'card', anchor: '--dsw-alias-card-fill-hover', from: 'card', hex: hover });
    }
    decisions.push(scheme + '：卡片族对齐作者 card ' + cardHex + '（含 hover ' + hover + '）');
  }

  return { table: out, rows: rows, decisions: decisions, used: used };
}

function oklchToHexSafe(raw) {
  try { return oklchToHex(raw); } catch (e) { return null; }
}

/** 分享页标题 → 主题名：去掉站点后缀、裁到插件 label 上限内。 */
export function cleanTitle(title) {
  if (typeof title !== 'string') return '';
  let s = title.replace(/\s*\|\s*Ztheme\s*$/i, '').trim();
  if (!s) return '';
  return s.slice(0, 60);
}

/**
 * ztheme 的 font-sans → 插件 spec.font 的族名。
 * 保真口径（2026-12-26 复核）：作者首选族名**始终保留**——随包内置的 14 个直接写；
 * 不认识的（如 Oxanium / Montserrat / Poppins）也照写（本机装了就用上它），
 * 后面再接一个随包兜底族（按作者栈尾的 generic 选：serif → Lora，monospace → Geist Mono，
 * 其余 → Inter），所以本机没装时不会掉到系统默认的无衬线。插件侧 zrFontStack 会在
 * 栈尾补 generic 并接 CJK 回退，Select 对未知当前值也有「（当前）」兜底项。
 */
function resolveFont(themeBlock, vars) {
  const stack = String(themeBlock['font-sans'] || (vars.light && vars.light['font-sans']) || '');
  const parts = stack.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  const first = (parts[0] || '').replace(/^['"]|['"]$/g, '').trim();
  if (!first) return 'Inter';
  // CSS 通用族关键字不是「作者字体」：如 neo-brutalism 的栈是 ui-sans-serif, sans-serif，
  // 把它排在 Inter 前面会让随包兜底永远不生效。通用族直接映射到对应随包族。
  const generic = first.toLowerCase();
  const GENERIC_SERIF = ['serif', 'ui-serif'];
  const GENERIC_MONO = ['monospace', 'ui-monospace'];
  const GENERIC_SANS = ['sans-serif', 'ui-sans-serif', 'system-ui', '-apple-system', 'blinkmacsystemfont', 'cursive', 'fantasy'];
  if (GENERIC_SERIF.indexOf(generic) !== -1) return 'Lora';
  if (GENERIC_MONO.indexOf(generic) !== -1) return 'Geist Mono';
  if (GENERIC_SANS.indexOf(generic) !== -1) return 'Inter';
  if (FONTS.has(first)) return first;
  const last = (parts[parts.length - 1] || '').toLowerCase();
  let fallback = 'Inter';
  if (last === 'serif') fallback = 'Lora';
  else if (last === 'monospace' || last === 'mono') fallback = 'Geist Mono';
  return first === fallback ? first : first + ', ' + fallback;
}

function slugToId(slug, sourceKey, themeIds) {
  const base = ('ztheme-' + String(slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '')).slice(0, 32);
  if (!/^[a-z][a-z0-9-]{0,31}$/.test(base)) return base; // 交给 sanitize 拒收，调用方按转换失败处理
  if (themeIds && themeIds.indexOf(base) !== -1) {
    // 与内置主题撞名：附 8 位来源摘要保证可入库（撞内置 id 的 spec 会被 sanitize 静默拒掉）。
    let hash = 0;
    const key = String(sourceKey || base);
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    return (base + '-' + hash.toString(36)).slice(0, 32);
  }
  return base;
}

/**
 * registry item → 插件 custom spec。
 * opts: { title: 分享页标题, slug: 链接里的 slug, themes, themeIds: 内置主题表（选 base 用，可省） }
 * 返回 { spec, decisions, dropped }；输入缺 light/dark 时返回 null。
 */
export function zthemeToSpec(item, opts) {
  const o = opts || {};
  if (!item || typeof item !== 'object') return null;
  const vars = item.cssVars || item.styles || item;
  if (!vars || typeof vars !== 'object' || !vars.light || !vars.dark) return null;
  const themeBlock = vars.theme || {};
  const slug = String(o.slug || item.name || '').toLowerCase();

  const light = buildScheme('light', vars, {});
  const dark = buildScheme('dark', vars, {});
  const decisions = light.decisions.concat(dark.decisions);

  const font = resolveFont(themeBlock, vars);

  // 圆角：认 rem 与 px 两种单位；都不认回落 0.625rem（=插件默认 1 档附近）。
  const radiusRaw = String(themeBlock.radius || (vars.light && vars.light.radius) || '0.625rem');
  const rm = /^([\d.]+)rem$/i.exec(radiusRaw);
  const pm = /^([\d.]+)px$/i.exec(radiusRaw);
  const radiusPx = rm ? parseFloat(rm[1]) * 16 : (pm ? parseFloat(pm[1]) : 10);
  const radiusScale = Math.round((radiusPx / 16) * 100) / 100;

  // base：给了内置表就按亮/暗底色的 Lab 距离挑最近的，否则 miami。
  let base = 'miami';
  if (o.themes && o.themeIds && o.themeIds.length) {
    let wantLight = null, wantDark = null;
    try {
      wantLight = srgbToLab(oklchToHex(vars.light.background));
      wantDark = srgbToLab(oklchToHex(vars.dark.background));
    } catch (e) { /* 解析不了就 miami */ }
    if (wantLight && wantDark) {
      let best = null;
      for (let i = 0; i < o.themeIds.length; i++) {
        const id = o.themeIds[i];
        const t = o.themes[id];
        if (!t || !t.light || !t.dark) continue;
        let a, b;
        try {
          a = srgbToLab(String(t.light['--dsw-alias-bg-base']).toLowerCase());
          b = srgbToLab(String(t.dark['--dsw-alias-bg-base']).toLowerCase());
        } catch (e) { continue; }
        const d = labDist(wantLight, a) + labDist(wantDark, b);
        if (!best || d < best.d) best = { id: id, d: d };
      }
      if (best) base = best.id;
    }
  }

  const id = slugToId(slug, 'ztheme:' + slug + ':' + String(item.name || ''), o.themeIds);
  const label = cleanTitle(o.title) || String(item.name || '').slice(0, 24) || id;

  const usedKeys = new Set(Array.from(light.used).concat(Array.from(dark.used)));
  const dropped = Object.keys(vars.light || {}).filter(function (k) { return !usedKeys.has(k); });

  const spec = {
    id: id,
    label: label,
    base: base,
    light: light.table,
    dark: dark.table,
    font: { body: font, chat: font },
    radiusScale: radiusScale,
    autoDark: false,
  };
  return { spec: spec, decisions: decisions, dropped: dropped };
}
