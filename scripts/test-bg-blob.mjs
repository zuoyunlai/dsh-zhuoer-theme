#!/usr/bin/env node
/**
 * 底图「运行期短地址」回归用例（2026-11-30，来源 docs/audit-2026-11-30.md · P1-2 / 附录 A.4）。
 *
 * 为什么要有这条：玻璃模式下同一张底图会被写进注入 CSS 约 19 次。库里的 data URL 原样进 CSS
 * 时，一张 3 MiB 照片就是 76 MiB 样式表（实测首次解析 366 ms）。改造后缓存里只放 blob: 短地址，
 * CSS 降到 62.5 KiB。这条用例钉住三件容易砸掉的事：
 *   1) data URL → Blob → 对象地址 的形状（类型 / 字节数不能变）；
 *   2) 撤销时地址与 mime 表要一起清，别把 blob 常驻；
 *   3) **换地址后老存档的 SVG 判定不能失效** —— 这是改造最容易顺手打碎的东西。
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'client.js'), 'utf8');

let bad = 0;
const ok = (name, cond, extra) => {
  if (cond) { console.log('  OK   ' + name); return; }
  bad++; console.error('  FAIL ' + name + (extra ? ' —— ' + extra : ''));
};

// ---- 抠出「底图短地址」那段实现（从 zrBgBlobUrls 到 zrBgMimeOf 结束）----
const start = src.indexOf('const zrBgBlobUrls = new Map();');
const mi = src.indexOf('function zrBgMimeOf(');
if (start < 0 || mi < 0) {
  console.error('FAIL  找不到底图短地址实现（zrBgBlobUrls / zrBgMimeOf）');
  process.exit(1);
}
let depth = 0, mend = -1, opened = false;
for (let j = src.indexOf('{', mi); j < src.length; j++) {
  if (src[j] === '{') { depth++; opened = true; }
  else if (src[j] === '}') { depth--; if (opened && depth === 0) { mend = j + 1; break } }
}
const region = src.slice(start, mend);
const api = new Function(
  'var imageCache = new Map();' +
  'function zrCachePut(map, key, value) { map.set(key, value); return value; }' +
  region +
  '\nreturn { zrDataUrlToBlob, zrBgCacheSet, zrBgRevoke, zrBgRevokeAll, zrBgMimeOf, imageCache, urls: zrBgBlobUrls };'
)();

// ---- 1) data URL → Blob：类型与字节数都不能变 ----
const B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const pngUrl = 'data:image/png;base64,' + B64;
const blob = api.zrDataUrlToBlob(pngUrl);
ok('PNG data URL 转出 Blob', blob instanceof Blob);
ok('MIME 保留', blob && blob.type === 'image/png', blob && blob.type);
ok('字节数与 base64 解码一致', blob && blob.size === Buffer.from(B64, 'base64').length,
  blob && (blob.size + ' vs ' + Buffer.from(B64, 'base64').length));

const svgUrl = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>').toString('base64');
const svgBlob = api.zrDataUrlToBlob(svgUrl);
ok('SVG 的 MIME 保留', svgBlob && svgBlob.type === 'image/svg+xml', svgBlob && svgBlob.type);
ok('非法串返回 null', api.zrDataUrlToBlob('blob:xxx') === null && api.zrDataUrlToBlob('nope') === null);

// ---- 2) 进缓存后是短地址；撤销时两表一起清 ----
const revoked = [];
const realRevoke = URL.revokeObjectURL;
URL.revokeObjectURL = function (u) { revoked.push(u); };

const url = api.zrBgCacheSet('img_aaaa', pngUrl);
ok('缓存里放的是 blob: 地址', typeof url === 'string' && url.indexOf('blob:') === 0, String(url));
ok('缓存值与返回值一致', api.imageCache.get('img_aaaa') === url);
ok('地址短（几百字节级，不是几 MB）', url.length < 200, String(url.length));
ok('mime 可按地址取回', api.zrBgMimeOf(url) === 'image/png', api.zrBgMimeOf(url));

api.zrBgRevoke('img_aaaa');
ok('撤销后 mime 清空', api.zrBgMimeOf(url) === '');
ok('撤销后不再登记地址', !api.urls.has('img_aaaa'));
ok('撤销真的调用了 revokeObjectURL', revoked.indexOf(url) !== -1);
URL.revokeObjectURL = realRevoke;

// ---- 3) 非 data/Blob 的值原样进缓存，不抛 ----
const passthrough = api.zrBgCacheSet('img_bbbb', 'blob:already-short');
ok('已是短地址的值原样保留', passthrough === 'blob:already-short' && api.imageCache.get('img_bbbb') === passthrough);

// ---- 4) 换地址不能打碎老存档的 SVG 判定（本用例的重点）----
const k0 = src.indexOf('function zrKindForDataUrl(');
const k1 = src.indexOf('function zrKindWithHeal(');
let kd = 0, kend = -1, kopen = false;
for (let j = src.indexOf('{', k1); j < src.length; j++) {
  if (src[j] === '{') { kd++; kopen = true; }
  else if (src[j] === '}') { kd--; if (kopen && kd === 0) { kend = j + 1; break } }
}
if (k0 < 0 || k1 < 0 || kend < 0) {
  console.error('FAIL  找不到 kind 判定函数');
  bad++;
} else {
  const heal = new Function(src.slice(k0, kend) + '\nreturn zrKindWithHeal;')();
  ok('SVG 的 blob 地址 + mime → texture', heal('photo', 'blob:https://x/abc', 'image/svg+xml') === 'texture');
  ok('位图的 blob 地址 + mime → photo', heal('photo', 'blob:https://x/def', 'image/png') === 'photo');
  ok('没给 mime 时退回按地址判（不崩）', heal('photo', 'blob:https://x/ghi') === 'photo');
  ok('存档声明 texture 时一律 texture', heal('texture', 'blob:https://x/jkl') === 'texture');
}

if (bad) {
  console.error('FAIL  底图短地址：' + bad + ' 项断言未过');
  process.exitCode = 1;
} else {
  console.log('OK    底图短地址：Blob 保真 / 撤销清表 / 老存档 SVG 判定，全部断言通过');
}
