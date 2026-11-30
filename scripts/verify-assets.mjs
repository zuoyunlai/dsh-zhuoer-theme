#!/usr/bin/env node
/**
 * 资源路由对账门：客户端引用的每个资源 URL，都要与「服务端注册的目录」
 * 和「磁盘上的文件」三方对得上。
 *
 * 为什么需要它：底图 404 能进仓库，就是因为没有任何一道门会问
 * 「客户端要的 URL，服务端给了吗」。客户端引用 /assets/bg/bg-*.webp（21 张），
 * 服务端却注册 /assets/<id>-dark.webp（0.4.0 已删的文件）——两边的命名
 * 从来没对过，而两边各自看起来都对。
 *
 * 服务端侧的真相在 index.js 的 ASSET_DIRS 里（本门直接解析它），
 * 客户端侧扫 client.js 的字面量引用，磁盘侧读真实目录。
 *
 * 两条通道（2026-11-30 修订 4 起）：
 *   ① 自建路由：客户端用**文档相对** 'dsh-zhuoer-theme/assets/…'，
 *      服务端注册绝对 '/dsh-zhuoer-theme/assets/…'。
 *      现在只剩字体走这条（官方媒体类型白名单不含 .woff2）。
 *   ② 官方 package-assets：客户端用 'plugins/dsh-zhuoer-theme/assets/<带指纹路径>'，
 *      服务端不注册路由——宿主按包的 "./assets/*" 导出解析并服务。
 *      走这条的是底图与 logo。
 *
 * 实现说明：刻意不使用正则字面量。前一版用正则写这道门时，反斜杠在写入阶段
 * 被吃掉，门脚本自己先语法错误；这里全部改成手写字符扫描。
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripComments } from './lib/strip-comments.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const client = readFileSync(join(root, 'client.js'), 'utf8');
const server = readFileSync(join(root, 'index.js'), 'utf8');

// 前缀常量与对账逻辑见下方「--- 2. 客户端引用 ---」一节（那里按新形态组织）。
const SQ = String.fromCharCode(39);
const SLASH = String.fromCharCode(47);

// 资源前缀（两种通道）：
//   自建路由：客户端相对 'dsh-zhuoer-theme/assets/'（文档相对，随 <base href="./"> 解析）
//              服务端绝对 '/dsh-zhuoer-theme/assets/'（index.js 的 ASSET_DIRS）
//   官方通道：客户端相对 'plugins/dsh-zhuoer-theme/assets/'（宿主按包导出解析并服务）
const ABS_PREFIX = '/dsh-zhuoer-theme/assets/';
const REL_PREFIX = 'dsh-zhuoer-theme/assets/';
const PKG_ASSET_PREFIX = 'plugins/dsh-zhuoer-theme/assets/';
// 门里对账用的规范前缀（服务端契约的 url 是绝对形态）
const PREFIX = ABS_PREFIX;

function scanQuoted(text, start) {
  if (text.charAt(start) !== SQ) return null;
  let i = start + 1;
  const out = [];
  while (i < text.length) {
    const c = text.charAt(i);
    if (c === String.fromCharCode(92)) { out.push(text.charAt(i + 1)); i += 2; continue; }
    if (c === SQ) return [out.join(''), i + 1];
    out.push(c); i++;
  }
  return null;
}

function fieldAfter(text, key) {
  const kAt = text.indexOf(key);
  if (kAt < 0) return null;
  const qAt = text.indexOf(SQ, kAt);
  if (qAt < 0) return null;
  const got = scanQuoted(text, qAt);
  return got ? got[0] : null;
}

function trimSlash(s) { return s.endsWith(SLASH) ? s.slice(0, -1) : s; }

// --- 1. 服务端契约：解析 ASSET_DIRS ---
const dirs = [];
const blockAt = server.indexOf('const ASSET_DIRS = [');
if (blockAt < 0) {
  console.error('[verify:assets] index.js 里找不到 ASSET_DIRS 契约');
  process.exit(1);
}
const blockEnd = server.indexOf(String.fromCharCode(93), blockAt);
const block = server.slice(blockAt, blockEnd > 0 ? blockEnd : server.length);
{
  let i = 0;
  while (i < block.length) {
    const ob = block.indexOf('{', i);
    if (ob < 0) break;
    const cb = block.indexOf('}', ob);
    if (cb < 0) break;
    const obj = block.slice(ob, cb + 1);
    const url = fieldAfter(obj, 'url');
    const disk = fieldAfter(obj, 'disk');
    const ext = fieldAfter(obj, 'ext');
    const type = fieldAfter(obj, 'type');
    if (url && disk && ext) dirs.push({ url: url, disk: disk, ext: ext, type: type || '' });
    i = cb + 1;
  }
}
if (!dirs.length) {
  console.error('[verify:assets] 解析不到 ASSET_DIRS 条目 —— 契约结构变了');
  process.exit(1);
}
for (const d of dirs) {
  if (d.url.indexOf(PREFIX) !== 0) {
    console.error('[verify:assets] ASSET_DIRS 的 url 不在资源前缀下：' + d.url);
    process.exit(1);
  }
}

// --- 2. 客户端引用 ---
// 2026-11-30 修订 4 之后，客户端里的资源 URL **不再是完整字面量**：
//   自建路由（字体）：'dsh-zhuoer-theme/assets/' + 'fonts/' + 文件名  —— 前缀常量 + 拼接
//   官方通道（底图/logo）：'plugins/dsh-zhuoer-theme/assets/' + 清单项 —— 前缀常量 + 清单
// 所以这里按「前缀常量 + 拼接目标」对账，而不是扫完整 URL 字面量。
//
// 前缀常量（客户端侧）：见文件顶部。
const clientCode = stripComments(client);

// 前缀常量必须与本门认定的形态一致（写错就是全站 404，且很难一眼看出）。
function checkConst(code, name, want) {
  const re = new RegExp('const\\s+' + name + '\\s*=\\s*["\']([^"\']+)["\']');
  const m = re.exec(code);
  if (!m) {
    console.error('[verify:assets] 客户端里找不到前缀常量 ' + name + '（客户端产物结构变了？）');
    process.exit(1);
  }
  if (m[1] !== want) {
    console.error('[verify:assets] 前缀常量 ' + name + ' 不对：期望 ' + want + '，实际 ' + m[1]);
    process.exit(1);
  }
  return m[1];
}
checkConst(clientCode, 'ZR_ASSET_BASE', REL_PREFIX);
checkConst(clientCode, 'ZR_PKG_ASSET_BASE', PKG_ASSET_PREFIX);

// 自建路由的客户端引用：'dsh-zhuoer-theme/assets/fonts/' + 文件名
const FONT_DIR_PREFIX = REL_PREFIX + 'fonts/';
const refs = new Set();
{
  // 扫 fonts/ 目录常量与它后面的拼接
  const dirRe = new RegExp('const\\s+FONT_BASE\\s*=\\s*[^;]*?\'([^\']+)\'', 'g');
  let m;
  while ((m = dirRe.exec(clientCode)) !== null) {
    const dir = m[1];
    // 该目录下的文件来自 FONT_FACES 表：扫表里的文件名
    const faceRe = /\[\s*'[^']*'\s*,\s*'([^']+\.woff2)'/g;
    let f;
    while ((f = faceRe.exec(clientCode)) !== null) {
      refs.add(ABS_PREFIX + dir.replace(REL_PREFIX, '') + f[1]);
    }
  }
}
if (!refs.size) {
  console.error('[verify:assets] 客户端里扫不到字体引用 —— 匹配规则可能失效了');
  process.exit(1);
}

// 客户端引用**必须**用相对形态（文档相对）。
// 绝对形态在「DSH 部署在路径前缀下」时会绕过 <base href="./"> 直接指向源站根 → 404。
// 官方原文（dsh-host-frontend-static/README.zh.md）：
//   「所服务的 HTML 携带唯一的文档 base <base href="./">……同一份 index 因而既服务源站根目录，
//    也服务剥离前缀的代理所拥有的任一挂载」。
// 判定在**剥掉注释后的代码**上做：注释里为了说明而写的绝对路径不该被判红。
//
// 注意匹配边界：ABS_PREFIX 是 PKG_ASSET_PREFIX 的后缀（'/plugins/dsh-zhuoer-theme/assets/'
// 里含 '/dsh-zhuoer-theme/assets/'），所以必须确认**引号紧贴前缀**才算「根绝对引用」。
{
  const re = new RegExp('["\']' + ABS_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
  const m = re.exec(clientCode);
  if (m) {
    console.error('[verify:assets] 客户端里还有根绝对路径的资源引用（应改为文档相对）：' + m[0]);
    process.exit(1);
  }
}

// --- 2b. 官方 package-assets 通道的引用 ---
// 这些引用在客户端是 `zrPkgAssetUrl('bg/xxx.webp')` 这样的 **key**，
// 真正的 URL 由 lib/assets-manifest.json 拼出来（文件名带内容指纹）。
// 所以对账对象是「清单 ↔ lib/assets/ ↔ 源文件」，而不是 client.js 的字面量。
const manifestPath = join(root, 'lib', 'assets-manifest.json');
let manifest = null;
try {
  manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
} catch (e) {
  console.error('[verify:assets] 没有 lib/assets-manifest.json —— 跑 node scripts/build-assets.mjs && node scripts/sync-assets.mjs');
  process.exit(1);
}
const manifestEntries = (manifest && manifest.entries) || {};
// 客户端必须用清单里的 key 来引用（key 写错 -> 运行时 URL 为空 -> 底图静默消失）。
const usedKeys = new Set();
for (const m of clientCode.matchAll(/zrPkgAssetUrl\('([^']+)'\)/g)) usedKeys.add(m[1]);
// 品牌 logo 走的是清单常量（ZR_ASSET_MANIFEST['logo/zhuoer.svg']），不是 zrPkgAssetUrl 调用，
// 所以要单独把它算进「已使用」。
for (const m of clientCode.matchAll(/ZR_ASSET_MANIFEST\['([^']+)'\]/g)) usedKeys.add(m[1]);
if (!usedKeys.size) {
  console.error('[verify:assets] 客户端里扫不到资源引用 —— 官方资源通道可能没接上');
  process.exit(1);
}

// --- 3. 磁盘文件 ---
const diskFiles = new Set();
// 目标集合作为参数传入：自建路由的磁盘（assets/）与官方通道的产物（lib/assets/）各要一份。
function walk(dir, rel, into) {
  let names = [];
  try { names = readdirSync(dir); } catch (e) { return; }
  for (const name of names) {
    const full = join(dir, name);
    let st;
    try { st = statSync(full); } catch (e) { continue; }
    if (st.isDirectory()) walk(full, rel ? rel + '/' + name : name, into);
    else into.add(rel ? rel + '/' + name : name);
  }
}
// 键必须是「相对仓库根」的路径，才能与契约里的 disk 字段（如 assets/bg/）对齐。
walk(join(root, 'assets'), 'assets', diskFiles);

const problems = [];

// --- 4. 客户端引用 → 契约目录 → 磁盘文件 ---
for (const ref of refs) {
  let hit = null;
  for (const d of dirs) {
    if (ref.indexOf(d.url) !== 0) continue;
    const rest = ref.slice(d.url.length);
    if (rest.indexOf('/') >= 0) continue;
    const diskRel = trimSlash(d.disk) + '/' + rest;
    if (!diskFiles.has(diskRel)) {
      problems.push('客户端引用但磁盘没有该文件：' + ref + '（期望 ' + diskRel + '）');
    }
    hit = d;
    break;
  }
  if (!hit) {
    const anyDir = dirs.some((d) => ref.indexOf(d.url) === 0);
    problems.push(anyDir
      ? '客户端引用但文件不在磁盘上：' + ref
      : '客户端引用但服务端没有对应目录契约：' + ref);
  }
}

// --- 5. 契约目录必须在磁盘上，且有可注册的文件 ---
for (const d of dirs) {
  const rel = trimSlash(d.disk);
  if (!existsSync(join(root, rel))) {
    problems.push('契约声明的目录在磁盘上不存在：' + rel);
    continue;
  }
  let count = 0;
  for (const r of diskFiles) {
    if (r.indexOf(rel + '/') === 0 && r.toLowerCase().endsWith(d.ext)) count++;
  }
  if (!count) problems.push('契约目录里没有匹配扩展名的文件（注册了 0 条路由）：' + rel);
}

// --- 6. 磁盘上有匹配扩展名的文件却不在任何契约目录里（会被漏注册） ---
for (const r of diskFiles) {
  // 只管「本该被服务」的文件：扩展名与某条契约匹配，才谈得上漏注册。
  // assets/fonts/README.md 这类说明文件不需要对外提供，不算问题。
  const relevant = dirs.some((d) => r.toLowerCase().endsWith(d.ext));
  if (!relevant) continue;
  const hit = dirs.some((d) => {
    const base = trimSlash(d.disk);
    return r.indexOf(base + '/') === 0 && r.toLowerCase().endsWith(d.ext);
  });
  if (!hit) problems.push('磁盘文件不在任何契约目录里（不会被注册）：' + r);
}

// --- 7. 官方 package-assets 通道的三方对账 ---
// 客户端 key ↔ 清单条目 ↔ lib/assets/ 里的文件（文件名带内容指纹）。
// 三者任一不对，官方路由就会 404（require.resolve 精确匹配路径）。
const libAssetFiles = new Set();
{
  const libDir = join(root, 'lib', 'assets');
  if (existsSync(libDir)) walk(libDir, '', libAssetFiles);}
for (const key of usedKeys) {
  const emitted = manifestEntries[key];
  if (!emitted) {
    problems.push('客户端引用了清单里没有的资源（运行时 URL 会是空串）：' + key);
    continue;
  }
  if (!libAssetFiles.has(emitted)) {
    problems.push('清单里有这个资源但 lib/assets/ 里没有对应文件（官方路由会 404）：' + emitted);
  }
}
// 清单里不该有客户端没用到的资源（多余文件会让 npm 包变大，且可能指向已删的源文件）。
for (const key of Object.keys(manifestEntries)) {
  if (!usedKeys.has(key)) {
    problems.push('清单里有客户端没用的资源（多余的包内容）：' + key);
  }
  const srcFile = join(root, 'assets', key);
  if (!existsSync(srcFile)) {
    problems.push('清单指向的源文件不存在：assets/' + key);
  }
}

if (problems.length) {
  console.error('[verify:assets] ' + problems.length + ' 项不一致：');
  for (const p of problems.slice(0, 20)) console.error('  - ' + p);
  if (problems.length > 20) console.error('  ...还有 ' + (problems.length - 20) + ' 项');
  process.exit(1);
}
console.log('OK    资源路由：自建 ' + refs.size + ' 个引用 ↔ ' + dirs.length + ' 条目录契约 ↔ '
  + diskFiles.size + ' 个磁盘文件；官方通道 ' + usedKeys.size + ' 个引用 ↔ 清单 ↔ lib/assets（'
  + libAssetFiles.size + ' 个文件），三方一致');
