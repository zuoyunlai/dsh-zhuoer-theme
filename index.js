// dsh-zhuoer-theme —— 宿主半边
// 纯客户端皮肤；这里只做两件事：落加载状态、提供一个自检端点把客户端侧的执行情况写回磁盘。

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { generateThemeSpec } from './theme-gen.js';
import { registerThemeTool, zrValidateSvg } from './theme-tool.js';
// Ztheme 链接导入：转换纯函数 + 内置主题表（挑 base 用；themes.mjs 是主题色唯一真源）。
import { parseZthemeShareUrl, zthemeToSpec, ZTHEME_ORIGIN } from './ztheme-import.js';
import { THEMES as ZR_BUILTIN_THEMES, THEME_IDS as ZR_BUILTIN_THEME_IDS } from './themes.mjs';

export const name = 'dsh-zhuoer-theme';

const VERSION = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;
const STATUS_DIR = 'dsh-zhuoer-theme';
// 资源目录契约：url 是对外 URL 前缀，disk 是包内目录，ext 是要服务的扩展名。
// 唯一声明处 —— index.js 按它注册路由，scripts/verify-assets.mjs 按它对账。
// 改这里之前先看客户端请求的路径：客户端 URL 必须等于 url + 文件名。
//
// 2026-11-30 修订 4：底图与 logo 改走宿主官方 package-assets 通道
// （/plugins/dsh-zhuoer-theme/assets/<path>，内容指纹进文件名、可 immutable 缓存），
// 这里只剩**字体**——官方媒体类型白名单只有 .svg/.png/.webp/.jpg/.jpeg，woff2 不在其中。
const ASSET_DIRS = [
  // 字体与 logo 原来是 max-age=31536000（一年）。一年强缓存期间浏览器连 If-None-Match
  // 都不发，换一次同名字体就等于对老用户静默失效、且没有补救手段。改成一天 + must-revalidate。
  { url: '/dsh-zhuoer-theme/assets/fonts/', disk: 'assets/fonts/', ext: '.woff2', type: 'font/woff2', maxAge: 86400 },
];

// ---- 资源响应：ETag 与条件请求 ----
// 抽成纯函数是为了能被 scripts/test-asset-etag.mjs 直接调用（不启服务、不碰磁盘）。
// 弱 ETag 用「尺寸 + mtime」：与本族 skin 插件同构，mtime 变即失效，不用算内容哈希。
export function assetEtag(size, mtimeMs) {
  return 'W/"' + Number(size).toString(16) + '-' + Math.trunc(Number(mtimeMs)).toString(16) + '"';
}

// 命中 If-None-Match 就 304。getHeader 兼容大小写两种键名（Node 的 req.headers 是小写，
// 但直接调这个函数的地方可能传原样头对象）。
export function assetResponse(asset, reqHeaders) {
  const headers = {
    'content-type': asset.type,
    'cache-control': 'public, max-age=' + asset.maxAge + ', must-revalidate',
    'x-content-type-options': 'nosniff',
    etag: asset.etag,
  };
  const h = reqHeaders || {};
  const raw = String(h['if-none-match'] || h['If-None-Match'] || '');
  // If-None-Match 可以是逗号列表；`*` 表示「任何表示都算命中」。
  const hit = raw.split(',').some(function (one) {
    const t = one.trim();
    return t === asset.etag || t === '*';
  });
  return hit ? { status: 304, headers: headers } : { status: 200, headers: headers };
}

// 来源校验：这两个端点只该由插件自己的客户端调用。
// 浏览器发起的跨站请求带不上自定义头（会先触发预检，宿主不应答），所以自定义头是硬门槛；
// 同源请求若被宿主中间层剥掉了头，再用 Referer/Origin 的 host 比对兜底。
function isOwnClient(req) {
  try {
    const h = (req && req.headers) || {};
    if (String(h['x-zhuoer-client'] || '') === '1') return true;
    const ref = String(h.referer || h.origin || '');
    const host = String(h.host || '');
    if (!ref || !host) return false;
    try { return new URL(ref).host === host; } catch (e) { return false; }
  } catch (e) {
    return false;
  }
}

// 本次插件实例的会话随机数：只有拿到它的调用方才被允许触发 AI 生成（会消耗模型额度）。
// 诚实边界（见 SECURITY.md）：同源页面里的**其它脚本**理论上仍能取到它——
// 浏览器里同源脚本互相无法隔离，nonce 挡的是「外部来源的直连探测」与「误撞」，不是同源恶意脚本。
let sessionNonce = '';
// ---- ztheme-import 速率限制 ----
// 抓的是公开站点不是模型额度，但也不该让同源脚本把它当高频代理用：3 秒一次足够面板用。
const ZTHEME_MIN_INTERVAL_MS = 3000;
let lastZthemeAt = 0;

// 抓取 helper：超时 10s + 响应体积上限（只留前 limit 字节），不把任意大的响应整份读进内存。
// 任何失败都以带 code 的 Error 抛给调用方统一回 JSON，不让 handler 半路挂掉留下空响应。
async function ztFetchText(url, limit) {
  const ac = new AbortController();
  const timer = setTimeout(function () { try { ac.abort(); } catch (e) { /* ignore */ } }, 10000);
  let res = null;
  try {
    res = await fetch(url, { signal: ac.signal, headers: { 'user-agent': 'dsh-zhuoer-theme-theme-import' } });
  } catch (e) {
    clearTimeout(timer);
    const err = new Error('ztheme fetch failed: ' + String((e && e.message) || e));
    err.code = 'zt-timeout';
    throw err;
  }
  clearTimeout(timer);
  const status = res.status;
  let body = '';
  try {
    const t = await res.text();
    body = t.length > limit ? t.slice(0, limit) : t;
  } catch (e) { body = ''; }
  // 注意：这里**不要**再调 res.body.cancel()。text() 已经把流读干净；
  // 对已被消费/锁定的流再 cancel 会产生一个被拒绝的 Promise，没人接就是
  // unhandled rejection——宿主进程按严格模式直接崩（2026-12-25 真机踩到，
  // 表现为「导入失败 + DSH 整体崩溃弹窗」）。响应读完即完，无需任何收尾。
  return { status: status, body: body };
}
// 会话随机数：24 字节密码学随机。
// 这里曾经写的是 `require('node:crypto')`——本文件是 ESM（package.json 里 type=module），
// require 在模块作用域**不存在**，那行必抛 ReferenceError，于是每次都掉进下面的兜底：
// 兜底是 Date.now() + Math.random()，前 13 位就是毫秒时间戳，任何同源脚本都能在
// 毫秒级窗口里猜到并直接调 /api/gen-theme 烧宿主模型额度（实测：nonce 前缀 = 时间戳）。
// 修法：文件顶部 ESM import crypto；兜底也必须是密码学随机的；
// 再兜不住就**不发** nonce（空串会让服务端拒绝所有生成请求）——宁可不可用，不可被猜。
// ---- gen-theme 速率限制 ----
// 同源脚本理论上可以高频调用 /api/gen-theme 烧宿主模型额度。
// nonce 挡的是外部来源，速率限制挡的是同源高频。
// 滑动窗口：5 秒内最多 1 次生成请求，超了回 429。
const GEN_THEME_MIN_INTERVAL_MS = 5000;
let lastGenThemeAt = 0;
export function zrGenThemeRateLimit(now) {
  const t = Number(now) || Date.now();
  if (t - lastGenThemeAt < GEN_THEME_MIN_INTERVAL_MS) {
    return { ok: false, retryAfterMs: GEN_THEME_MIN_INTERVAL_MS - (t - lastGenThemeAt) };
  }
  lastGenThemeAt = t;
  return { ok: true };
}

function makeNonce() {
  try {
    return crypto.randomBytes(24).toString('hex');
  } catch (e) {
    try {
      const b = new Uint8Array(24);
      globalThis.crypto.getRandomValues(b);
      return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    } catch (e2) {
      return '';
    }
  }
}

// ---- 响应助手：JSON 体与空体两种形态各收成一处 ----
// 为什么抽：同一组端点里「写状态码 + 带 content-type + JSON.stringify」手写了十几遍，
// 漏一个 content-type 就是客户端按 JSON 解析却收到 text/plain。
// 字节内容与原来逐字一致（JSON.stringify 的键序 = 对象字面量键序）。
const JSON_CONTENT_TYPE = 'application/json; charset=utf-8';
/** 回一个 JSON 体。extra 用于追加响应头（如 cache-control）。 */
function sendJson(res, status, obj, extra) {
  res.writeHead(status, Object.assign({ 'content-type': JSON_CONTENT_TYPE, 'x-content-type-options': 'nosniff' }, extra || {}));
  res.end(JSON.stringify(obj));
}
/** 回一个空体（400 / 404 / 405 / 413 之类）。 */
function sendEmpty(res, status, extra) {
  res.writeHead(status, Object.assign({ 'x-content-type-options': 'nosniff' }, extra || {}));
  res.end();
}

/** SVG 响应的 CSP：只允许作为图片被消费，禁脚本、禁外链。 */
const SVG_CSP = "default-src 'none'; style-src 'unsafe-inline'; sandbox";

function rejectForeign(res) {
  try { sendJson(res, 403, { error: 'forbidden' }); } catch (e) { /* ignore */ }
}

function dshHome() {
  const env = process.env.DSH_HOME;
  if (env && env.trim()) return env.trim();
  const home = process.env.USERPROFILE || process.env.HOME || '.';
  return path.join(home, '.dsh');
}

// 当前 profile 名（拿不到就空串）。
//
// 真源顺序（2026-11-29 真机复现后重排）：
//   ① 宿主给的 profileContext.name —— 权威，宿主自己知道自己在跑哪个 profile；
//   ② 环境变量 DSH_PROFILE —— 宿主启动时设的，与 profileContext 同源但更早可得；
//   ③ 从插件自己的安装路径反推 —— **只在前两条都没有时**才用，且只认
//      <DSH_HOME>/profiles/<name>/node_modules/<pkg>/ 这一种形状。
//
// 为什么把路径反推降到第三位（2026-11-29 真机 P0）：
//   开发态（`pnpm link` / 符号链接安装）下，插件的真实路径是**工作区**，
//   形如 E:\Documents\...\dsh-zhuoer-theme\index.js —— 里面没有 node_modules 这一段，
//   形状不匹配 → 反推返回空串 → 回落全局目录 → desktop 与 web 两个实例共用一份镜像，
//   0.7.4 的 M2b（按 profile 分目录）在开发态等于没做。
//   真机实测：桌面实例点一次字号档，pref.json 写进的是全局目录，
//   profiles/desktop 与 profiles/web 两份都停在原地没动。
//
// 为什么不让宿主加新接口：profileContext 本来就有（name = options.profile），
// 宿主侧不需要改一行；插件侧多读一次即可。
export function zrProfileName(moduleUrl, ctx, env) {
  // ① 宿主给的 profileContext.name（权威）
  const fromCtx = zrProfileFromContext(ctx);
  if (fromCtx) return fromCtx;
  // ② 环境变量 DSH_PROFILE
  const fromEnv = zrProfileFromEnv(env);
  if (fromEnv) return fromEnv;
  // ③ 路径反推（兜底）
  try {
    const raw = String(moduleUrl || import.meta.url);
    // 两种输入都收：import.meta.url 是 file:// URL，测试与调用方可能直接给原生路径。
    const p = path.resolve(raw.startsWith('file:') ? fileURLToPath(raw) : raw);
    const parts = p.split(path.sep);
    const i = parts.lastIndexOf('node_modules');
    if (i < 1) return '';
    // <DSH_HOME>/profiles/<name>/node_modules/<pkg>/... → <name>
    const profile = parts[i - 1];
    if (parts[i - 2] !== 'profiles') return '';
    return zrValidProfileName(profile) ? profile : '';
  } catch (e) { return ''; }
}

// profile 名的合法性：只允许字母数字点下划线连字符，长度 1–64。
// 为什么要卡：profile 名会拼进文件路径，放任特殊字符就是路径穿越。
function zrValidProfileName(name) {
  // 排除纯点名字：'.' 与 '..' 能通过字符白名单，但会让 path.join 把 profiles/<name>
  // 折叠成同级/上一级目录（profiles/.. → 全局目录）。不含斜杠所以跑不出 DSH_HOME，
  // 但没有理由放行（审计 2026-12-03 · P3）。
  return typeof name === 'string' && /^[A-Za-z0-9._-]{1,64}$/.test(name)
    && name !== '.' && name !== '..';
}

// 从宿主的 profileContext 取 profile 名。
// ctx.profileContext 是宿主在 profile 启动时提供的服务（name = options.profile），
// 只有一个字段对本插件有用：`name`。
// 注意 ctx.<service> 是 Proxy，未 inject 时直接访问会抛 —— 必须包在 try 里，
// 且优先用 ctx.get()（它对缺失的服务返回 undefined 而不抛）。
export function zrProfileFromContext(ctx) {
  try {
    if (!ctx) return '';
    let pc = null;
    try { pc = typeof ctx.get === 'function' ? ctx.get('profileContext') : null; } catch (e) { pc = null; }
    if (!pc) {
      try { pc = ctx.profileContext; } catch (e) { pc = null; }
    }
    if (!pc) return '';
    const name = typeof pc.name === 'string' ? pc.name.trim() : '';
    return zrValidProfileName(name) ? name : '';
  } catch (e) { return ''; }
}

// 从环境变量取 profile 名（宿主启动时设的 DSH_PROFILE）。
// 抽成纯函数是为了能无头测试（env 可以塞假值，不用改 process.env）。
export function zrProfileFromEnv(env) {
  try {
    const e = env || (typeof process !== 'undefined' ? process.env : null);
    if (!e) return '';
    const name = String(e.DSH_PROFILE || '').trim();
    return zrValidProfileName(name) ? name : '';
  } catch (e) { return ''; }
}
// 插件的数据目录：**按 profile 分目录**。
// 为什么改：原来落在全局 $DSH_HOME/dsh-zhuoer-theme/，于是所有 profile 共用一份——
// 一次性测试 profile 的偏好会流回日常实例（实测：日常实例 9 套自定义主题被换成 1 套）。
// 现在：装在 profile 里的插件写 <DSH_HOME>/profiles/<name>/dsh-zhuoer-theme/，
// 装在全局的仍然写 $DSH_HOME/dsh-zhuoer-theme/（保持旧行为）。
export function zrDataDir(home, profile) {
  const base = home && String(home).trim() ? String(home).trim() : path.join(process.env.USERPROFILE || process.env.HOME || '.', '.dsh');
  if (profile && String(profile).trim()) return path.join(base, 'profiles', String(profile).trim(), STATUS_DIR);
  return path.join(base, STATUS_DIR);
}

// 宿主给的 profile 目录（权威，且**按实例区分**）。
// 为什么优先用它而不是自己拼 <home>/profiles/<name>/：
//   ① 同一个 web server 里可能同时装了两个 profile 的插件（desktop / web 各注一次），
//      这时模块级变量会串——各自的目录必须按**这次 apply 的上下文**算；
//   ② profileContext.dir 是宿主自己解析出来的路径，插件不用猜。
// ctx.profileContext 是宿主在 profile 启动时提供的服务，只有一个字段对本插件有用：`dir`。
export function zrProfileDirFromContext(ctx) {
  try {
    if (!ctx) return '';
    let pc = null;
    try { pc = typeof ctx.get === 'function' ? ctx.get('profileContext') : null; } catch (e) { pc = null; }
    if (!pc) {
      try { pc = ctx.profileContext; } catch (e) { pc = null; }
    }
    if (!pc || typeof pc.dir !== 'string') return '';
    const d = pc.dir.trim();
    return d ? path.resolve(d) : '';
  } catch (e) { return ''; }
}

// 本次 apply 实例的数据目录。
// 取值顺序：宿主给的 profileContext.dir → profile 名（context / env / 路径反推）→ 全局目录。
// 抽成纯函数是为了能无头测试（不依赖真实宿主）。
export function zrResolveDataDir(ctx, home, moduleUrl, env) {
  const base = home && String(home).trim() ? String(home).trim() : path.join(process.env.USERPROFILE || process.env.HOME || '.', '.dsh');
  // ① 宿主给的 profile 目录：最权威，且按实例区分（同一 server 装两个 profile 时不会串）。
  const pdir = zrProfileDirFromContext(ctx);
  if (pdir) return path.join(pdir, STATUS_DIR);
  // ② profile 名 → <home>/profiles/<name>/
  const profile = zrProfileName(moduleUrl, ctx, env);
  if (profile) return path.join(base, 'profiles', profile, STATUS_DIR);
  // ③ 认不出 profile：退回全局目录（保持旧行为，不让插件写不出东西）。
  return path.join(base, STATUS_DIR);
}

// 当前 apply 实例解析出来的数据目录。
// 为什么用模块级变量而不是每次重算：apply() 只跑一次，解析结果对整个实例是恒定的；
// 而写盘点分散在十来个地方，逐个传参容易漏。
// 关键：这是**每个模块实例一份**——同一进程装两个 profile 时，它们各自是独立的模块实例
// （宿主按 bundle 装配，各自 import 各自的 index.js），不会互相覆盖。
let DATA_DIR = '';

// 由 apply() 设置一次。放在 apply 里而不是模块加载时，因为模块加载时还没有 ctx。
function setDataDir(ctx) {
  try { DATA_DIR = zrResolveDataDir(ctx, dshHome(), import.meta.url); } catch (e) { DATA_DIR = ''; }
  return DATA_DIR;
}

function dir() {
  if (DATA_DIR) return DATA_DIR;
  return zrDataDir(dshHome(), zrProfileName());
}

// 底纹图片目录：与工具落盘、端点回传共用同一个位置。
function texturesDir() {
  return path.join(dir(), 'textures');
}

// 用户上传的底图目录（A2，2026-12-01）：与 textures/ **分开**。
// 为什么分开：textures/ 装的是 AI 生成的产物（工具写的，用户不一定想留）；
// 这里装的是用户亲手选的照片 —— 它们会被「恢复默认设置」连同 user-images.json 一起清掉，
// 所以用户始终有一条明确的「清干净」的路径。
function userImagesDir() {
  return path.join(dir(), 'user-images');
}
// key → 文件名的映射表。为什么要单独一张表：
// 上传的图在客户端按 `img_xxxx` 这个 key 引用（IDB 里也是这个 key），
// 而服务端按内容指纹命名文件（sha256 前 16 位 + 扩展名）——
// 两边要对上，就得有这张映射表；否则 pref 里的 key 在服务端找不到字节。
const USER_IMAGES_MAP = 'user-images.json';
// 用户图的 key 形态：与客户端生成的 key 同口径（img_ + 时间戳36进制 + 随机后缀）。
const USER_IMAGE_KEY_RE = /^img_[a-z0-9]{4,32}$/;
// 文件名形态：内容指纹 16 位十六进制 + 白名单扩展名（与 textures/ 同一套规则，防路径穿越）。
const USER_IMAGE_FILE_RE = /^[a-f0-9]{16}\.(jpg|png|webp|svg)$/;
const USER_IMAGE_MAX_BYTES = 4 * 1024 * 1024; // 单张上限（客户端上传前已降到 3 MiB，这里留余量）

function userImagesMapPath() {
  return path.join(dir(), USER_IMAGES_MAP);
}

function readUserImagesMap() {
  try {
    const raw = fs.readFileSync(userImagesMapPath(), 'utf8');
    const j = JSON.parse(raw);
    return (j && typeof j === 'object' && j.images && typeof j.images === 'object') ? j.images : {};
  } catch (e) { return {}; }
}

function writeUserImagesMap(images) {
  return writeJsonAtomic(USER_IMAGES_MAP, { images: images, at: new Date().toISOString() });
}

// 上传通路的落地日志（2026-12-01 真机排查）：只记「谁打了这条路由、结果如何」。
// 为什么必须要有：真机上「上传没落盘」有两种完全不同的原因 ——
//   ① 客户端根本没发（页面跑的是缓存里的旧 bundle）；
//   ② 发了但被拒（403 / 413 / 坏 body）。
// 这两种在磁盘上留下的痕迹**一模一样**（什么都没有），只能靠服务端留痕区分。
// 不记录字节、不记录除 key 之外的内容；超过 128 KiB 轮转为 .1，最多两份。
const USER_IMAGE_LOG = 'user-image.log';
function logUserImage(line) {
  try {
    const f = path.join(dir(), USER_IMAGE_LOG);
    try {
      if (fs.statSync(f).size > 128 * 1024) {
        try { fs.unlinkSync(f + '.1'); } catch (e) { /* 还没有旧档 */ }
        fs.renameSync(f, f + '.1');
      }
    } catch (e) { /* 日志还不存在 */ }
    fs.appendFileSync(f, new Date().toISOString() + ' ' + line + '\n', 'utf8');
  } catch (e) { /* 诊断失败不影响上传 */ }
}

/** 清掉用户上传的所有底图（A2 的「可独立清理」）。返回删掉了几张。 */
export function zrClearUserImages() {
  const images = readUserImagesMap();
  const files = new Set(Object.values(images).map((v) => v && v.file).filter(Boolean));
  let removed = 0;
  for (const f of files) {
    if (!USER_IMAGE_FILE_RE.test(String(f))) continue;
    try { fs.unlinkSync(path.join(userImagesDir(), f)); removed++; } catch (e) { /* 已不存在 */ }
  }
  try { fs.rmSync(userImagesDir(), { recursive: true, force: true }); } catch (e) { /* ignore */ }
  try { writeUserImagesMap({}); } catch (e) { /* ignore */ }
  return removed;
}

function writeJson(name, data) {
  try {
    fs.mkdirSync(dir(), { recursive: true });
    fs.writeFileSync(path.join(dir(), name), JSON.stringify(data, null, 2) + '\n', 'utf8');
  } catch (e) { /* 诊断失败不影响插件 */ }
}

// ---- 诊断上报的 body 收集（导出以便无头测试）----
// 为什么抽出来：这段逻辑只有「真发一个 >200 KB 的请求」才能观察到，而宿主侧改动
// 要重启 DSH 才生效——把它做成纯函数后，单元测试可以直接验，不必每次重启宿主。
// 规则：超过上限即停（不再累加、不再 O(n) 拷贝），只留头部 head 字供排障，并标记 truncated。
export function zrBodyCollector(limit, head) {
  const max = Number(limit) > 0 ? Number(limit) : 200000;
  const keep = Number(head) > 0 ? Number(head) : 2000;
  let body = '';
  let truncated = false;
  return {
    push(chunk) {
      if (truncated) return;
      body += chunk;
      if (body.length > max) {
        truncated = true;
        body = body.slice(0, keep);
      }
    },
    result() { return { body: body, truncated: truncated }; },
  };
}

// ---- 生效配色（last-theme.json）（R-03 / F-09）----
// 为什么要落盘：对话里生成的主题，**最终生效**的色板只活在卡片的 DOM 里
// （按图取色跑在 useEffect 的 canvas 回调里，而工具结果里的 SPEC_MARKER 是服务端先写的）。
// 于是对话之外的导出 / 审计 / 另一个 agent 读到的都是「模型原色」，不是用户眼前这套。
// 形状校验做成纯函数，导出给 scripts/test-last-theme.mjs 无头验证。
const LAST_THEME_MAX_BYTES = 65536;
export function zrLastThemeShape(input, opts) {
  const limit = (opts && Number(opts.maxBytes) > 0) ? Number(opts.maxBytes) : LAST_THEME_MAX_BYTES;
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, reason: 'not-object' };
  const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const hexOk = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
  const tokenOk = (k) => /^--dsw-(alias|specific)-[a-z0-9-]+$/.test(k);
  // 锚点 + 少量覆盖都收，但只认 6 位 hex：写出去的是一份「能读的结论」，不是任意 JSON 垃圾场。
  const pickTokens = (src, cap) => {
    const out = {};
    if (!src || typeof src !== 'object') return out;
    Object.keys(src).forEach((k) => {
      if (Object.keys(out).length >= cap) return;
      if (!tokenOk(k) || !hexOk(src[k])) return;
      out[k] = String(src[k]).toLowerCase();
    });
    return out;
  };
  const light = pickTokens(input.light, 96);
  const dark = pickTokens(input.dark, 96);
  // 浅色表是底线：没有它就等于没有主题，宁可 400 也不要写一份空结论。
  if (!Object.keys(light).length) return { ok: false, reason: 'no-light' };
  const font = (input.font && typeof input.font === 'object') ? input.font : {};
  const bg = (input.bg && typeof input.bg === 'object') ? input.bg : {};
  const idOk = (v) => /^[a-z][a-z0-9-]{0,31}$/.test(String(v || ''));
  const spec = {
    id: idOk(input.id) ? String(input.id) : '',
    label: str(input.label, 24) || 'AI',
    base: idOk(input.base) ? String(input.base) : '',
    light: light,
    dark: dark,
    font: { body: str(font.body, 64), chat: str(font.chat, 64) },
    radiusScale: (typeof input.radiusScale === 'number' && isFinite(input.radiusScale))
      ? Math.max(0, Math.min(3, input.radiusScale)) : 1,
    autoDark: input.autoDark === true,
    bg: { source: str(bg.source, 16), key: str(bg.key, 40), keyLight: str(bg.keyLight, 40) },
    textureDecision: input.textureDecision === 'want' ? 'want' : 'no',
    sampled: input.sampled === true,
    scheme: (input.scheme === 'dark' || input.scheme === 'light') ? input.scheme : '',
    at: str(input.at, 40) || new Date().toISOString(),
  };
  const bytes = Buffer.byteLength(JSON.stringify(spec), 'utf8');
  if (bytes > limit) return { ok: false, reason: 'too-big', bytes: bytes };
  return { ok: true, spec: spec, bytes: bytes, anchors: Object.keys(light).length, darkAnchors: Object.keys(dark).length };
}

// 原子写：先写 .tmp 再 rename。客户端会 GET 回来核对，读到半截 JSON 等于没写。
function writeJsonAtomic(name, data) {
  try {
    fs.mkdirSync(dir(), { recursive: true });
    const full = path.join(dir(), name);
    const tmp = full + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
    fs.renameSync(tmp, full);
    return true;
  } catch (e) { return false; }
}

// ---- 旧全局目录的一次性迁移（2026-11-29 真机 P0 的收尾）----
// 背景：0.7.4 之前偏好镜像落在全局 $DSH_HOME/dsh-zhuoer-theme/。
// 修好目录推导之后，全局那份就成了「没人读但还在」的历史文件。
// 但里面是**用户真实的偏好**（主题、底图引用键），直接删掉等于丢数据。
// 所以：认得出 profile、且全局目录里确有旧文件、且目标目录里还没有时，
// 把旧文件搬过去（只搬一次，目标已存在就不动）。
// 底图本体不在镜像里（在浏览器 IndexedDB），所以搬镜像不会丢底图。
function zrMigrateLegacyGlobal(dataDir) {
  try {
    if (!dataDir) return '';
    const legacy = path.join(dshHome(), STATUS_DIR);
    if (path.resolve(legacy) === path.resolve(dataDir)) return '';   // 已经是全局目录，没什么可搬
    const names = ['pref.json', 'last-theme.json', 'boot-colors.json'];
    let moved = 0;
    for (const name of names) {
      const from = path.join(legacy, name);
      const to = path.join(dataDir, name);
      try {
        if (!fs.existsSync(from)) continue;
        if (fs.existsSync(to)) continue;      // 目标已有 → 不覆盖（新的那份才是活的）
        fs.mkdirSync(dataDir, { recursive: true });
        fs.copyFileSync(from, to);
        moved++;
      } catch (e) { /* 单个文件搬不动就跳过，不影响别的 */ }
    }
    return moved ? legacy : '';
  } catch (e) { return ''; }
}
// ---- 首屏底色（首绘之前就把画布刷成主题色）----
// 为什么要做这件事（2026-11-28 真机实测）：宿主自己的 boot 主题会在首屏注入
// `body{background-color:#fff}`（深色 #151517），注释原文是「CSS that colors the
// document canvas **before any script executes**」「head CSS colors the document canvas
// **before first paint**」。而我们的 token 只能等客户端 bundle 求值后才注入——
// 实测首绘 224ms、bundle 求值 370ms、主题色真正落地约 674ms，于是中间那 450ms
// 画布是宿主的白底，用户看到的就是「白色界面 → 主题底色界面」。
//
// 修法走宿主正规通道：宿主自己的主题插件就是这么做的（app.asar 里 dsh-client-ui-theme）：
//   ctx.on("webserver/index-inject", (table) => { table.push(...bootThemeInjections(...)) })
// 行的 kind 是 'style'，会被渲染成 <style> 放在 <head> 里——首绘之前就在。
//
// 为什么不用 tapIndex：桌面端是 file:// + IPC，index.html 是打包好的静态壳，
// tapIndex 的字符串变换不会被执行（见 dsh-boot-suite 的同款踩坑记录）。
//
// 底色从哪来：客户端每次 apply 都会把「当前生效的明暗两态底色」回传到这里
// （POST /dsh-zhuoer-theme/api/boot-colors，见 src/20-tokens.js 的 zrReportBootColors），
// 落 boot-colors.json；没有回传记录时（首次安装）退回内置 zhuoer 的两态底色。
function zrBootBgColors() {
  const fallback = { light: '#f4f1ec', dark: '#0e1015' };
  // 先读客户端回传的生效底色（面板里选的主题、AI 生成的主题都走这条）。
  try {
    const raw = fs.readFileSync(path.join(dir(), 'boot-colors.json'), 'utf8');
    const o = JSON.parse(raw);
    const hexOk = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
    if (hexOk(o.light) && hexOk(o.dark)) {
      return {
        light: String(o.light).toLowerCase(),
        dark: String(o.dark).toLowerCase(),
        mode: o.mode === 'light' || o.mode === 'dark' ? o.mode : 'auto',
        known: true,
      };
    }
  } catch (e) { /* 没有回传记录：退回下面的兜底 */ }
  // 再退回对话里生成过的主题（AI 卡片应用后落盘的那份）。
  try {
    const raw = fs.readFileSync(path.join(dir(), 'last-theme.json'), 'utf8');
    const spec = JSON.parse(raw);
    const pick = (side) => {
      const v = spec && spec[side] && spec[side]['--dsw-alias-bg-base'];
      return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : null;
    };
    const light = pick('light');
    const dark = pick('dark');
    if (light && dark) return { light: light, dark: dark, known: true };
  } catch (e) { /* ignore */ }
  return { light: fallback.light, dark: fallback.dark, known: false };
}

// 首屏 CSS：只刷画布底色，不碰任何别的变量。明暗口径见下面的 mode 分支。
export function zrBootStyleCss(colors) {
  const c = colors && typeof colors === 'object' ? colors : {};
  const light = /^#[0-9a-fA-F]{6}$/.test(String(c.light || '')) ? String(c.light) : '#f4f1ec';
  const dark = /^#[0-9a-fA-F]{6}$/.test(String(c.dark || '')) ? String(c.dark) : '#0e1015';
  // 明暗口径必须跟客户端一致（pref.mode）：
  //   'light' / 'dark' = 用户显式指定 → 首屏就刷那一个颜色；
  //   'auto'（默认）   = 跟随系统 → 用媒体查询，跟宿主 boot 主题同款。
  // 若这里无条件用媒体查询，用户显式选「浅色」而系统是深色时，首屏会先刷深色再被客户端改回浅色——
  // 闪的方向反了，比不刷还糟。
  const mode = c.mode === 'light' || c.mode === 'dark' ? c.mode : 'auto';
  // 用「html body」而不是 !important 压过宿主的 body{background-color:#fff}：
  // 宿主那条特异性是 (0,0,1)，我们是 (0,0,2)，同声明里特异性高者赢——不需要抬优先级。
  // （!important 计数是棘轮，只许降不许升；这条是首屏兜底，不属于 a11y/排版那类。）
  const sel = 'html body';
  // 标记：让页面侧能认出「这条是卓尔的首屏行」——桌面端走 file:// + IPC 的页面侧解释器，
  // 与 web 端（服务端拼 HTML）路径不同，只能由页面自己回答「首屏里有没有那行」。
  const mark = '/*dsh-zhuoer-boot-canvas*/';
  if (mode === 'light') {
    return mark + ':root{color-scheme:light}' + sel + '{background-color:' + light + '}';
  }
  if (mode === 'dark') {
    return mark + ':root{color-scheme:dark}' + sel + '{background-color:' + dark + '}';
  }
  return mark + ':root{color-scheme:light}' + sel + '{background-color:' + light + '}'
    + '@media(prefers-color-scheme:dark){:root{color-scheme:dark}' + sel + '{background-color:' + dark + '}}';
}

export function apply(ctx, config) {
  // 数据目录先定下来：后面十来个落盘点都用它。
  // 必须在任何写盘之前算好（plugin-status.json 是第一个写盘点）。
  const dataDir = setDataDir(ctx);
  // 旧全局目录里可能留着用户真实的偏好，搬一次（目标已有就不动）。
  const migratedFrom = zrMigrateLegacyGlobal(dataDir);

  // 对话里的主题生成工具：用户在 DSH 对话框说「给我一套赛博朋克配色」时，
  // 模型调用它生成主题 spec，对话流里出现色卡卡片，用户确认后才应用。
  // 与面板里的 AI 生成并存，互不影响。
  try {
    registerThemeTool(ctx, function (obj) { writeJson('tool-status.json', obj); }, { texturesDir: texturesDir });
  } catch (e) { /* 工具注册失败不影响皮肤 */ }

  writeJson('plugin-status.json', {
    version: VERSION,
    phase: 'apply-ok',
    node: process.version,
    at: new Date().toISOString(),
    configKeys: config && typeof config === 'object' ? Object.keys(config) : [],
    // 本次实例落在哪个目录、认出的 profile 是谁（排障第一手信息）。
    dataDir: dataDir,
    profile: zrProfileName(import.meta.url, ctx),
    // 从旧全局目录搬过来的来源（没搬就是空串）。
    migratedFrom: migratedFrom,
    // 生效色板的落盘位置（客户端「应用」成功后回传）：对话之外的读取方按这个路径找。
    lastTheme: path.join(dir(), 'last-theme.json'),
  });

  // 客户端自检回传：client.js 在同源页面里 POST 过来，落盘供事后核对。
  const mount = (injected) => {
    sessionNonce = makeNonce();
    let ws = null;
    try { ws = typeof injected.get === 'function' ? injected.get('webServer') : null; } catch (e) { return; }
    if (!ws || typeof ws.register !== 'function') return;
    // 同一个 server 里插件可能被装配两次（desktop / web 两份 profile 各注一次）。
    // 宿主的 webServer.register 对同一路径是硬错误（实测 "duplicate exact route"），
    // 后装配的那次会在第一条路由上就抛，于是它的 nonce / 底纹路由也全没注册上，
    // 状态文件还被写成 endpoint-failed，看起来像故障。
    // 用进程级路径表把注册收敛成一次：谁先注册谁生效，后来者直接跳过。
    const ROUTE_REGISTRY = Symbol.for('dsh-zhuoer-theme.registered-routes');
    const register = (route) => {
      const set = globalThis[ROUTE_REGISTRY] || (globalThis[ROUTE_REGISTRY] = new Set());
      if (set.has(route.path)) return;
      // 先注册再记账：注册失败不占位，另一个实例还有机会补上。
      ws.register(route);
      set.add(route.path);
    };
    try {
      register({
        kind: 'exact',
        path: '/dsh-zhuoer-theme/api/report',
        handler: (req, res) => {
          if (!isOwnClient(req)) return rejectForeign(res);
          const collector = zrBodyCollector(200000, 2000);
          try {
            req.on('data', (c) => {
              // 旧写法是「先拼再截」：超过上限后每个 chunk 都要 slice 一次 200 KB（O(n) 拷贝)，
              // 而且截断落在 JSON 中间，解析必失败，落盘的是半截 JSON，排障时看不到内容。
              // 新写法：超限即停，只留头部 2 KB 供排障，并标记 truncated。
              // 收集逻辑在 zrBodyCollector 里（可被 scripts/test-report-body.mjs 无头验证）。
              collector.push(c);
            });
            req.on('end', () => {
              const got = collector.result();
              const body = got.body;
              const truncated = got.truncated;
              let parsed = null;
              try { parsed = JSON.parse(body); } catch (e) { parsed = { raw: String(body).slice(0, 2000), truncated: truncated }; }
              // 追加 JSONL：保留整条执行链，不被后一条覆盖
              try {
                fs.mkdirSync(dir(), { recursive: true });
                // 日志上限 2 MiB：超过就轮转一次。之前无上限追加，实测涨到 74 MB。
                const logPath = path.join(dir(), 'client-report.log');
                try {
                  const st = fs.statSync(logPath);
                  if (st.size > 2 * 1024 * 1024) fs.renameSync(logPath, logPath + '.1');
                } catch (e) { /* 文件不存在就跳过 */ }
                fs.appendFileSync(logPath, JSON.stringify(Object.assign({ receivedAt: new Date().toISOString() }, parsed)) + '\n', 'utf8');
              } catch (e) { /* ignore */ }
              sendJson(res, 200, { ok: true });
            });
          } catch (e) {
            try { res.writeHead(500); res.end('{}'); } catch (e2) { /* ignore */ }
          }
        },
      });
      // 会话随机数领取端点：必须带自定义头（跨站请求会先触发预检，宿主不应答）。
      try {
        register({
          kind: 'exact',
          path: '/dsh-zhuoer-theme/api/nonce',
          handler: (req, res) => {
            if (!isOwnClient(req)) return rejectForeign(res);
            try {
              sendJson(res, 200, { nonce: sessionNonce });
            } catch (e) { /* ignore */ }
          },
        });
      } catch (e) { /* ignore */ }
      // ---- 底纹图片回传 ----
      // 工具把模型产出的图片落到 textures 目录，这里按文件名回传字节。
      // 只认 16 位十六进制 basename + 白名单扩展名，路径穿越无从下手。
      try {
        register({
          kind: 'exact',
          path: '/dsh-zhuoer-theme/api/texture',
          handler: (req, res) => {
            if (!isOwnClient(req)) return rejectForeign(res);
            try {
              const u = new URL(req.url || '/', 'http://localhost');
              const name = String(u.searchParams.get('name') || '');
              if (!/^[a-f0-9]{16}\.(jpg|png|webp|svg)$/.test(name)) { sendEmpty(res, 400); return; }
              const buf = fs.readFileSync(path.join(texturesDir(), name));
              // 矢量底纹按 image/svg+xml 下发：它只会被 CSS url() / <img> 消费（secure static mode），
              // 脚本不执行、外部资源不加载。nosniff 防浏览器把响应当别的类型解析。
              const mime = name.endsWith('.png') ? 'image/png'
                : name.endsWith('.webp') ? 'image/webp'
                  : name.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg';
              const headers = {
                'content-type': mime,
                'content-length': String(buf.length),
                'x-content-type-options': 'nosniff',
                'cache-control': 'no-store',
              };
              if (mime === 'image/svg+xml') headers['content-security-policy'] = SVG_CSP;
              res.writeHead(200, headers);
              res.end(buf);
            } catch (e) {
              try { res.writeHead(404); res.end(); } catch (e2) { /* ignore */ }
            }
          },
        });
      } catch (e) { /* ignore */ }

      // ---- 用户上传的底图（A2，2026-12-01）----
      // 为什么要这三条路由：底图字节原先**只**存在浏览器的 IndexedDB 里，
      // 而 pref（含 key 引用）存在 localStorage + 服务端镜像 ⇒
      //   换 origin（web profile 换端口 / 换浏览器 / 清站点数据）就只剩 key、没了字节，
      //   主题就变成「有引用没图」。服务端也存一份，这个分裂就没了。
      // 隐私边界（A2 的「可独立清理」）：单独目录 user-images/ + 单独映射表 user-images.json，
      // 「恢复默认设置」时连它一起清 —— 用户始终有一条明确的清干净路径。
      try {
        register({
          kind: 'exact',
          path: '/dsh-zhuoer-theme/api/user-image',
          handler: (req, res) => {
            const method = String(req.method || 'GET').toUpperCase();
            const h0 = (req && req.headers) || {};
            const own = isOwnClient(req);
            // 先留痕再判定：404/403 与「根本没请求」在磁盘上是同一个现象。
            logUserImage('REQ ' + method
              + ' own=' + (own ? 1 : 0)
              + ' hdr=' + (String(h0['x-zhuoer-client'] || '') === '1' ? 1 : 0)
              + ' origin=' + String(h0.origin || '-').slice(0, 80)
              + ' referer=' + String(h0.referer || '-').slice(0, 80));
            if (!own) { logUserImage('REJECT 403 forbidden'); return rejectForeign(res); }
            const u = new URL(req.url || '/', 'http://localhost');

            // DELETE：清掉全部用户底图（映射表 + 文件）
            if (method === 'DELETE') {
              try {
                const removed = zrClearUserImages();
                logUserImage('DELETE 200 removed=' + removed);
                sendJson(res, 200, { ok: true, removed: removed });
              } catch (e) {
                res.writeHead(500); res.end();
              }
              return;
            }

            // GET ?key=img_xxx：按 key 取字节
            if (method === 'GET') {
              try {
                const key = String(u.searchParams.get('key') || '');
                if (!USER_IMAGE_KEY_RE.test(key)) { logUserImage('GET 400 bad-key'); sendEmpty(res, 400); return; }
                const entry = readUserImagesMap()[key];
                if (!entry || !USER_IMAGE_FILE_RE.test(String(entry.file || ''))) { logUserImage('GET 404 miss key=' + key); sendEmpty(res, 404); return; }
                const buf = fs.readFileSync(path.join(userImagesDir(), entry.file));
                const mime = entry.file.endsWith('.png') ? 'image/png'
                  : entry.file.endsWith('.webp') ? 'image/webp'
                    : entry.file.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg';
                const headers = {
                  'content-type': mime,
                  'content-length': String(buf.length),
                  'x-content-type-options': 'nosniff',
                  'cache-control': 'no-store',
                };
                if (mime === 'image/svg+xml') headers['content-security-policy'] = SVG_CSP;
                res.writeHead(200, headers);
                logUserImage('GET 200 hit key=' + key + ' file=' + entry.file + ' bytes=' + buf.length);
                res.end(buf);
              } catch (e) {
                try { res.writeHead(404); res.end(); } catch (e2) { /* ignore */ }
              }
              return;
            }

            // POST：上传字节（base64 JSON）
            if (method !== 'POST') { sendEmpty(res, 405, { allow: 'GET, POST, DELETE' }); return; }
            const collector = zrBodyCollector(USER_IMAGE_MAX_BYTES * 2, 2000);
            req.on('data', (c) => { collector.push(c); });
            req.on('end', () => {
              try {
                const got = collector.result();
                if (got.truncated) { logUserImage('POST 413 truncated'); sendJson(res, 413, { error: 'too-big' }); return; }
                const parsed = JSON.parse(got.body);
                const key = String(parsed.key || '');
                const b64 = String(parsed.data || '');
                if (!USER_IMAGE_KEY_RE.test(key)) { logUserImage('POST 400 bad-key key=' + key.slice(0, 40)); sendJson(res, 400, { error: 'bad-key' }); return; }
                if (!b64) { logUserImage('POST 400 no-data key=' + key); sendJson(res, 400, { error: 'no-data' }); return; }
                const buf = Buffer.from(b64, 'base64');
                if (!buf.length || buf.length > USER_IMAGE_MAX_BYTES) {
                  logUserImage('POST 413 bytes=' + buf.length + ' key=' + key);
                  sendJson(res, 413, { error: 'too-big' }); return;
                }
                // 文件名按**内容指纹**命名：同一张图重复上传不会产生第二份，
                // 不同 key 指向同一张图时也共用一份字节。
                const sha = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
                const ext = (parsed.mime === 'image/png') ? 'png'
                  : (parsed.mime === 'image/webp') ? 'webp'
                    : (parsed.mime === 'image/svg+xml') ? 'svg' : 'jpg';
                // SVG 和位图走同一条校验：只收纯线稿（禁 script / 事件 / 外部引用 / filter），
                // 拒绝而不是清洗 —— 半坏的素材比没有更难查（与底纹工具同一把尺子）。
                if (ext === 'svg') {
                  const verdict = zrValidateSvg(buf.toString('utf8'));
                  if (!verdict.ok) {
                    logUserImage('POST 400 bad-svg key=' + key + ' reason=' + verdict.reason);
                    sendJson(res, 400, { error: 'bad-svg', reason: verdict.reason });
                    return;
                  }
                }
                const file = sha + '.' + ext;
                fs.mkdirSync(userImagesDir(), { recursive: true });
                fs.writeFileSync(path.join(userImagesDir(), file), buf);
                const images = readUserImagesMap();
                images[key] = { file: file, bytes: buf.length, mime: parsed.mime || ('image/' + ext), at: new Date().toISOString() };
                writeUserImagesMap(images);
                logUserImage('POST 200 key=' + key + ' file=' + file + ' bytes=' + buf.length + ' mime=' + String(parsed.mime || ('image/' + ext)));
                sendJson(res, 200, { ok: true, key: key, file: file, bytes: buf.length });
              } catch (e) {
                logUserImage('POST 400 bad-body ' + String((e && e.message) || e).slice(0, 80));
                try { sendJson(res, 400, { error: 'bad-body' }); } catch (e2) { /* ignore */ }
              }
            });
          },
        });
      } catch (e) { /* ignore */ }

      // ---- 生效配色回传 / 读回（R-03）----
      // POST：客户端在「应用」成功后回传**最终生效**的色板（已含按图取色与底纹键）。
      // GET ：对话之外（脚本 / 审计 / 另一个 agent）读回同一份，两边的数字对得上。
      try {
        register({
          kind: 'exact',
          path: '/dsh-zhuoer-theme/api/last-theme',
          handler: (req, res) => {
            if (!isOwnClient(req)) return rejectForeign(res);
            try {
              if (String(req.method || 'GET').toUpperCase() === 'GET') {
                const buf = fs.readFileSync(path.join(dir(), 'last-theme.json'));
                res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
                res.end(buf);
                return;
              }
              const collector = zrBodyCollector(LAST_THEME_MAX_BYTES, 2000);
              req.on('data', (c) => { collector.push(c); });
              req.on('end', () => {
                const got = collector.result();
                let parsed = null;
                try { parsed = JSON.parse(got.body); } catch (e) { parsed = null; }
                if (got.truncated || !parsed) {
                  sendJson(res, 400, { error: 'bad-body' });
                  return;
                }
                const shaped = zrLastThemeShape(parsed);
                if (!shaped.ok) {
                  sendJson(res, 400, { error: shaped.reason });
                  return;
                }
                const wrote = writeJsonAtomic('last-theme.json', shaped.spec);
                sendJson(res, wrote ? 200 : 500, { ok: wrote, bytes: shaped.bytes, anchors: shaped.anchors });
              });
            } catch (e) {
              try { sendJson(res, 404, { error: 'none' }); } catch (e2) { /* ignore */ }
            }
          },
        });
      } catch (e) { /* ignore */ }

      // ---- 偏好镜像：把浏览器端的配色偏好存到宿主目录 ----
      // 为什么要它（2026-11-29，借 dsh-wallpaper-engine「设置存宿主端」）：
      // pref 原来只活在一个 origin 的 localStorage 里 —— 桌面端与 web 实例各一份，
      // 清浏览器数据就全丢。宿主端存一份之后，换实例能接上、清缓存能恢复。
      // 边界：这里只做**镜像**，不替客户端裁决用哪份；冲突策略是客户端按 savedAt 取的
      // 「谁新用谁」，服务端不合并（合并会让已经删掉的主题复活）。
      try {
        const PREF_MAX_BYTES = 512 * 1024;
        register({
          kind: 'exact',
          path: '/dsh-zhuoer-theme/api/pref',
          handler: (req, res) => {
            if (!isOwnClient(req)) return rejectForeign(res);
            const file = path.join(dir(), 'pref.json');
            try {
              if (String(req.method || 'GET').toUpperCase() === 'GET') {
                let buf = null;
                try { buf = fs.readFileSync(file); } catch (e) { buf = null; }
                // 没有镜像时回 204：这是「还没有」，不是错误，客户端继续用本地。
                if (!buf) { sendEmpty(res, 204); return; }
                res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
                res.end(buf);
                return;
              }
              if (String(req.method || 'GET').toUpperCase() === 'DELETE') {
                // 「恢复默认设置」要连镜像一起清掉：只清本地那份的话，下次启动
                // 拉取会把旧偏好拉回来 —— 主题回来了、底图却永远回不来（真机 N2/F2）。
                // 没有镜像时回 204（本来就没有，不是错误）。
                let existed = true;
                try { fs.unlinkSync(file); } catch (e) { existed = false; }
                sendJson(res, existed ? 200 : 204, { ok: existed });
                return;
              }
              if (String(req.method || 'GET').toUpperCase() !== 'POST') {
                sendEmpty(res, 405, { allow: 'GET, POST, DELETE' });
                return;
              }
              const collector = zrBodyCollector(PREF_MAX_BYTES, 4000);
              req.on('data', (c) => { collector.push(c); });
              req.on('end', () => {
                const got = collector.result();
                // 超限与「坏体」分开报（2026-12-02）：原来两种都回 400，客户端分不清
                // 「偏大没同步」和「写坏了」，只能一起静默。413 让客户端能给出正确的说明。
                if (got.truncated) {
                  sendJson(res, 413, { error: 'too-big', limit: PREF_MAX_BYTES });
                  return;
                }
                let parsed = null;
                try { parsed = JSON.parse(got.body); } catch (e) { parsed = null; }
                // 只收普通对象：数组/null 是客户端写坏了，不该覆盖磁盘上那份好的。
                if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                  sendJson(res, 400, { error: 'bad-body' });
                  return;
                }
                try {
                  const wrote = writeJsonAtomic('pref.json', parsed);
                  sendJson(res, wrote ? 200 : 500, { ok: wrote });
                } catch (e) {
                  sendJson(res, 500, { error: 'write-failed' });
                }
              });
            } catch (e) {
              try { sendJson(res, 500, { error: 'internal' }); } catch (e2) { /* ignore */ }
            }
          },
        });
      } catch (e) { /* 端点注册失败不影响皮肤 */ }
      // 服务端在首绘前要刷画布，但偏好存在浏览器的 localStorage，服务端读不到，
      // 只能等客户端回传。第一次安装还没有回传记录时用内置 zhuoer 的底色兜底。
      try {
        register({
          kind: 'exact',
          path: '/dsh-zhuoer-theme/api/boot-colors',
          handler: (req, res) => {
            if (!isOwnClient(req)) return rejectForeign(res);
            try {
              if (String(req.method || 'GET').toUpperCase() === 'GET') {
                const buf = fs.readFileSync(path.join(dir(), 'boot-colors.json'));
                res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
                res.end(buf);
                return;
              }
              const collector = zrBodyCollector(8192, 1000);
              req.on('data', (c) => { collector.push(c); });
              req.on('end', () => {
                const got = collector.result();
                let parsed = null;
                try { parsed = JSON.parse(got.body); } catch (e) { parsed = null; }
                const hexOk = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
                if (!parsed || got.truncated || !hexOk(parsed.light) || !hexOk(parsed.dark)) {
                  sendJson(res, 400, { error: 'bad-body' });
                  return;
                }
                const wrote = writeJsonAtomic('boot-colors.json', {
                  light: String(parsed.light).toLowerCase(),
                  dark: String(parsed.dark).toLowerCase(),
                  mode: parsed.mode === 'light' || parsed.mode === 'dark' ? parsed.mode : 'auto',
                  theme: typeof parsed.theme === 'string' ? String(parsed.theme).slice(0, 40) : '',
                  at: typeof parsed.at === 'string' ? String(parsed.at).slice(0, 40) : new Date().toISOString(),
                });
                sendJson(res, wrote ? 200 : 500, { ok: wrote });
              });
            } catch (e) {
              // 刻意不带 content-type：这一条 404 原样就是「无头 404」，与上面 last-theme 的
              // 「带 JSON 头 404」不是同一形态，别顺手统一（客户端按有无头区分两条路径）。
              try { res.writeHead(404); res.end('{"error":"none"}'); } catch (e2) { /* ignore */ }
            }
          },
        });
      } catch (e) { /* ignore */ }

      // ---- AI 生成主题 ----
      // 客户端 POST { prompt } → 用宿主当前配置的模型生成主题 JSON。
      // 调用方式照抄 dsh-pet（已生产验证）：走高层入口 llm.stream()，chunk 取 text-delta。
      // 注意不要用 prepareCall：那是 adapter 层的接缝，dispatch 校验会拒绝插件直接调用。
      try {
        register({
          kind: 'exact',
          path: '/dsh-zhuoer-theme/api/gen-theme',
          // handler 必须同步返回：宿主在 handler 返回后才把 res 置为可写，
          // 所以在 async handler 里 await 之后再 res.end() 会写不出去（客户端收到空响应）。
          // 做法：同步返回，所有逻辑丢进立即执行的 IIFE。
          handler: (req, res) => {
            if (!isOwnClient(req)) return rejectForeign(res);
            // 二次门：AI 生成会消耗宿主模型额度，必须带本次实例的会话随机数。
            try {
              const nh = String((req.headers && req.headers['x-zhuoer-nonce']) || '');
              if (!sessionNonce || nh !== sessionNonce) {
                sendJson(res, 403, { error: 'forbidden' });
                return;
              }
            } catch (e) { /* ignore */ }
            // 速率限制：5 秒内最多 1 次，防同源脚本高频烧模型额度。
            const rl = zrGenThemeRateLimit();
            if (!rl.ok) {
              sendJson(res, 429, { error: 'too-many-requests', retryAfterMs: rl.retryAfterMs });
              return;
            }
            void (async () => {
            // 入口诊断：用来区分「handler 没被调用」和「handler 调用了但响应写不出去」。
            // 只写元数据，绝不写 prompt：url 的 query string 里带着用户输入的原文，
            // 落盘就等于在用户机器上留了一份用户数据副本，与 README 的隐私说明不符。
            // 需要排查时开 DSH_ZHUOER_DEBUG=1（服务端）或 localStorage debug 键（客户端）。
            if (process.env.DSH_ZHUOER_DEBUG === '1') {
              const u0 = new URL(req.url || '/', 'http://localhost');
              writeJson('gen-request.json', {
                at: new Date().toISOString(),
                method: req.method, path: u0.pathname,
                hasPrompt: u0.searchParams.has('prompt'),
                promptLength: (u0.searchParams.get('prompt') || '').length,
                readableEnded: req.readableEnded, complete: req.complete,
                destroyed: req.destroyed, headers: req.headers && {
                  'content-type': req.headers['content-type'],
                  'content-length': req.headers['content-length'],
                  'transfer-encoding': req.headers['transfer-encoding'],
                },
              });
            }
            // 实测：POST body 在 handler 里读不到（宿主提前截走/消费），
            // 一度表现为客户端拿到空响应。改为从 query string 取参数，绕开请求体。
            let rawBody = '';
            try {
              const u = new URL(req.url || '/', 'http://localhost');
              const qp = u.searchParams.get('prompt');
              if (qp) rawBody = JSON.stringify({ prompt: qp, provider: u.searchParams.get('provider') || undefined, model: u.searchParams.get('model') || undefined });
            } catch (e) { rawBody = ''; }
            let replied = false;
            const send = (code, obj) => {
              if (replied) return;
              replied = true;
              try {
                sendJson(res, code, obj);
              } catch (e) { /* ignore */ }
            };
            // 这些状态在 try 之外也要可见：成功分支的 send(200) 位于 catch 之后
            let text = '';
            let finish = null;
            const chunksSeen = [];
            const route = {};
            try {
            if (rawBody.length > 200000) { send(413, { error: 'body-too-large' }); return; }
            const body = rawBody;
            let payload = {};
            try { payload = JSON.parse(body || '{}'); } catch (e) { send(400, { error: 'bad-json' }); return; }
            const prompt = typeof payload.prompt === 'string' ? payload.prompt.trim().slice(0, 4000) : '';
            if (!prompt) { send(400, { error: 'empty-prompt' }); return; }
            let llm = null;
            try { llm = typeof ctx.get === 'function' ? ctx.get('llm') : null; } catch (e) { llm = null; }
            if (!llm || typeof llm.stream !== 'function') { send(503, { error: 'llm-unavailable' }); return; }

            // 生成路径**只有一条**：走 theme-gen.js 的 generateThemeSpec。
            // 原来这里是内联复制的另一份 prompt（「不要输出深色，深色由系统自动反推」），
            // 与 theme-gen.js 那份（「必须同时覆盖浅色与深色」）互相矛盾，而且不走
            // 锚点白名单、不走 zrAnchorGate 体检、没有自动重试 —— 面板能生成的主题，
            // 对话里生成不出来（评审 M4 / 架构 R1）。
            let built = null;
            try {
              built = await generateThemeSpec(ctx, prompt, { provider: payload.provider, model: payload.model });
              text = built.text || '';
              finish = built.finish || null;
            } catch (e) {
              const code = String((e && e.code) || 'gen-failed');
              // 硬超时回 504（网关语义），其余失败仍是 502。
              send(code === 'timeout' ? 504 : 502, { error: code, message: String((e && e.message) || e).slice(0, 300) });
              return;
            }
            send(200, {
              ok: true,
              // 直接给解析+体检后的 spec：客户端不用再自己解析一遍（两条路径同一个解析器）。
              spec: built.spec,
              retried: built.retried === true,
              // 原文也带上：老客户端/排查时仍可读，且失败时能看出模型说了什么。
              text: text,
              chars: text.length,
              finish: (function () {
                try {
                  return finish ? {
                    kind: finish.kind,
                    code: finish.failure && finish.failure.code,
                    message: finish.message || (finish.failure && finish.failure.message),
                  } : null;
                } catch (e) { return 'unserializable'; }
              })(),
              chunksSeen,
              route,
            });
            } catch (outer) {
              // 任何未捕获异常都必须回一个 JSON，否则客户端只会看到空响应。
              send(500, { error: 'internal', message: String((outer && outer.message) || outer).slice(0, 300) });
            }
            })().catch(function (fatal) {
              try {
                sendJson(res, 500, { error: 'internal', message: String((fatal && fatal.message) || fatal).slice(0, 240) });
              } catch (e2) { /* ignore */ }
            });
          },
        });
      } catch (e) { /* 端点注册失败不影响皮肤 */ }
      // ---- Ztheme 主题链接导入（GET /api/ztheme-import?url=<分享链接>）----
      // 客户端面板贴一条 ztheme 主题分享链接，这里抓公开 registry（/r/themes/<slug>），
      // 用 ztheme-import.js 转成自定义主题 spec 原样返回；落库仍走客户端的 sanitize 链路。
      // 安全面：只访问 ZTHEME_ORIGIN 的两个枚举路径（parseZthemeShareUrl 收紧），
      // 不做任意 URL 代理；只回「已发布」的公开主题（404 统一按「未发布或不存在」回）。
      try {
        register({
          kind: 'exact',
          path: '/dsh-zhuoer-theme/api/ztheme-import',
          // handler 必须同步返回（同 gen-theme）：async 逻辑放进 IIFE。
          handler: (req, res) => {
            if (!isOwnClient(req)) return rejectForeign(res);
            const now = Date.now();
            // 注意：限流戳打在 URL 校验**之后**——无效请求（外站/格式不对）不占窗口，
            // 否则用户连贴两次错链接，第二次会看到误导性的「网络不通」而不是链接错误。
            // 真实抓取（registry + 分享页各一次）仍受 3 秒一次约束。
            if (now - lastZthemeAt < ZTHEME_MIN_INTERVAL_MS) {
              sendJson(res, 429, { error: 'too-many-requests', retryAfterMs: ZTHEME_MIN_INTERVAL_MS - (now - lastZthemeAt) });
              return;
            }
            void (async () => {
              let replied = false;
              const send = (code, obj) => {
                if (replied) return;
                replied = true;
                try { sendJson(res, code, obj); } catch (e) { /* ignore */ }
              };
              try {
                let u = null;
                try { u = new URL(req.url || '/', 'http://localhost'); } catch (e) { /* ignore */ }
                const raw = u ? (u.searchParams.get('url') || '') : '';
                const slug = parseZthemeShareUrl(raw);
                if (!slug) { send(400, { error: 'invalid-url' }); return; }
                lastZthemeAt = Date.now();
                const reg = await ztFetchText(ZTHEME_ORIGIN + '/r/themes/' + slug, 2000000);
                if (reg.status === 404) { send(404, { error: 'not-found' }); return; }
                if (reg.status !== 200) { send(502, { error: 'fetch-failed', status: reg.status }); return; }
                let item = null;
                try { item = JSON.parse(reg.body); } catch (e) { item = null; }
                if (!item || typeof item !== 'object' || (!item.cssVars && !item.styles)) { send(502, { error: 'bad-registry' }); return; }
                // 标题：分享页 <title> 第一段就是展示名（如「焰芯像素 | Ztheme」）。
                // 取不到不阻断——label 会回落 registry name / slug。
                let title = '';
                try {
                  const page = await ztFetchText(ZTHEME_ORIGIN + '/themes/' + slug, 400000);
                  const m = typeof page.body === 'string' ? page.body.match(/<title>([^<]{1,200})<\/title>/i) : null;
                  if (m) title = m[1];
                } catch (e) { /* 标题失败不影响导入 */ }
                const built = zthemeToSpec(item, { title: title, slug: slug, themes: ZR_BUILTIN_THEMES, themeIds: ZR_BUILTIN_THEME_IDS });
                if (!built || !built.spec) { send(500, { error: 'convert-failed' }); return; }
                send(200, { ok: true, slug: slug, label: built.spec.label, spec: built.spec });
              } catch (e) {
                if (e && e.code === 'zt-timeout') send(504, { error: 'timeout' });
                else send(500, { error: 'internal', message: String((e && e.message) || e).slice(0, 240) });
              }
            })().catch(function () { /* 已在 send 里兜住 */ });
          },
        });
      } catch (e) { /* 端点注册失败不影响皮肤 */ }
      // 资源目录契约：每个目录逐文件注册 exact 路由（prefix 形态宿主不一定支持）。
      // ASSET_DIRS 是「客户端 URL ↔ 服务端路由 ↔ 磁盘文件」三方的唯一声明处，
      // scripts/verify-assets.mjs 直接解析它做对账。
      // 路由必须与客户端实际请求的路径一致：客户端要 /assets/bg/bg-*.webp，
      // 而旧的 <id>-dark.webp 命名在 0.4.0 清理死资产时已被删除 —— 保留那条路由只会
      // 让每个请求都 404，而客户端要的 /assets/bg/ 下 21 张图一张都取不到。
      for (const dir of ASSET_DIRS) {
        try {
          const diskUrl = new URL(dir.disk, import.meta.url);
          const serve = (name) => (req, res) => {
            try {
              const file = new URL(name, diskUrl);
              // 先 stat 再读：ETag 要的是 size + mtime，304 路径不该把文件读进内存。
              const st = fs.statSync(file);
              if (!st.isFile()) { sendEmpty(res, 404); return; }
              const out = assetResponse(
                { type: dir.type, maxAge: dir.maxAge, etag: assetEtag(st.size, st.mtimeMs) },
                req.headers,
              );
              if (out.status === 304) { res.writeHead(304, out.headers); res.end(); return; }
              // HEAD 只回头。底图与字体都在 MiB 量级，预检/代理探测不该把整份文件读出来。
              if (String((req && req.method) || 'GET').toUpperCase() === 'HEAD') {
                res.writeHead(200, { ...out.headers, 'content-length': String(st.size) });
                res.end();
                return;
              }
              const buf = fs.readFileSync(file);
              res.writeHead(200, { ...out.headers, 'content-length': String(buf.length) });
              res.end(buf);
            } catch (e) { try { sendEmpty(res, 404); } catch (e2) { /* ignore */ } }
          };
          for (const fname of fs.readdirSync(diskUrl)) {
            if (!fname.toLowerCase().endsWith(dir.ext)) continue;
            register({ kind: 'exact', path: dir.url + fname, handler: serve(fname) });
          }
        } catch (e) { /* 资源路由失败不影响主题 */ }
      }

      // 这一份会**覆盖** apply() 里那份：容易忘记同步字段。lastTheme 是读取方的唯一入口，必须两边都有。
      // 2026-11-29 真机踩到：dataDir / profile / migratedFrom 三个诊断字段只在 apply() 那份写了，
      // 到这里被覆盖成空 —— 而这三个字段恰恰是「镜像写到哪个目录」的唯一自报通道，
      // 排查 P0 时最先要看的就是它们。所以两边都必须带。
      writeJson('plugin-status.json', {
        version: VERSION, phase: 'endpoint-mounted', at: new Date().toISOString(),
        dataDir: dataDir,
        profile: zrProfileName(import.meta.url, ctx),
        migratedFrom: migratedFrom,
        lastTheme: path.join(dir(), 'last-theme.json'),
      });
    } catch (e) {
      writeJson('plugin-status.json', {
        version: VERSION, phase: 'endpoint-failed', error: String((e && e.message) || e), at: new Date().toISOString(),
        dataDir: dataDir,
        profile: zrProfileName(import.meta.url, ctx),
        migratedFrom: migratedFrom,
      });
    }
  };

  // 首屏底色：在宿主渲染 index.html 之前 push 一条 style 行，画布就是主题底色。
  // prepend:true 让我们的行排在宿主 boot 主题的行之前——两行都给 body 写了 background-color，
  // 后写的赢，我们要在前面就得先写。
  try {
    if (typeof ctx.on === 'function') {
      ctx.on('webserver/index-inject', function (table) {
        try {
          if (!table || typeof table.push !== 'function') return;
          const colors = zrBootBgColors();
          table.push({ kind: 'style', text: zrBootStyleCss(colors) });
        } catch (e) { /* 首屏底色失败不影响皮肤 */ }
      }, { prepend: true });
    }
  } catch (e) { /* 没有这个事件也不影响皮肤 */ }

  if (typeof ctx.inject === 'function') {
    try {
      const bind = () => ctx.inject(['webServer'], (injected) => { try { mount(injected); } catch (e) { /* ignore */ } });
      if (typeof ctx.effect === 'function') ctx.effect(bind); else bind();
    } catch (e) { /* webServer 缺失不影响皮肤 */ }
  }
}
