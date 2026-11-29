#!/usr/bin/env node
/**
 * 资源条件请求（ETag / 304 / If-None-Match）的纯函数测试。
 *
 * 为什么要这一条：资源路由是「按文件名逐个注册」的，而文件名**不带内容指纹**；
 * 字体与 logo 原本给的是 max-age=31536000（一年）。一年强缓存期间浏览器连
 * If-None-Match 都不发，换一次同名字体等于对老用户静默失效。
 *
 * 修法（ETag + must-revalidate）只在「命中就 304、内容变了就 200」时才对：
 * 逻辑写反会退化成「永远 200」（等于无缓存）或「永远 304」（用户永远看不到更新），
 * 两种都比不改更糟。所以这一对被单独钉住。
 *
 * 直接 import index.js：它的顶层只读 package.json 与本地模块，不启服务。
 */
import { assetEtag, assetResponse } from '../index.js';

const cases = [];
function eq(name, got, want) { cases.push({ name, got, want }); }

const asset = (over) => Object.assign({ type: 'font/woff2', maxAge: 86400, etag: 'W/"1a-2b"' }, over);

// 1. 首访：没有 If-None-Match → 200，并带齐可协商的头
{
  const r = assetResponse(asset(), {});
  eq('首访状态 200', r.status, 200);
  eq('首访带 etag', r.headers.etag, 'W/"1a-2b"');
  eq('cache-control 带 must-revalidate', r.headers['cache-control'], 'public, max-age=86400, must-revalidate');
  eq('带 nosniff', r.headers['x-content-type-options'], 'nosniff');
  eq('带 content-type', r.headers['content-type'], 'font/woff2');
}

// 2. 命中 → 304
eq('命中 304', assetResponse(asset(), { 'if-none-match': 'W/"1a-2b"' }).status, 304);

// 3. 大写键名同样命中（req.headers 是小写，但直接调用的地方可能传原样头对象）
eq('大写键名 304', assetResponse(asset(), { 'If-None-Match': 'W/"1a-2b"' }).status, 304);

// 4. 逗号列表里任一项命中即 304
eq('列表命中 304', assetResponse(asset(), { 'if-none-match': 'W/"old", W/"1a-2b"' }).status, 304);

// 5. `*` 表示任何表示都算命中
eq('星号 304', assetResponse(asset(), { 'if-none-match': '*' }).status, 304);

// 6. ETag 变了必须 200 —— 这是「发版后更新能真的送达」的唯一保证
eq('内容变了 200', assetResponse(asset({ etag: 'W/"1b-2c"' }), { 'if-none-match': 'W/"1a-2b"' }).status, 200);

// 7. 空串 / 纯空白不当作命中（否则缓存过期的请求会被误判）
eq('空串 200', assetResponse(asset(), { 'if-none-match': '' }).status, 200);
eq('空白 200', assetResponse(asset(), { 'if-none-match': '   ' }).status, 200);

// 8. ETag 的构成：尺寸或 mtime 任一变化都必须换值；mtime 的小数不该进 ETag
{
  eq('同输入同 ETag', assetEtag(10, 5), assetEtag(10, 5));
  if (assetEtag(10, 5) === assetEtag(11, 5)) throw new Error('尺寸变了但 ETag 没变');
  if (assetEtag(10, 5) === assetEtag(10, 6)) throw new Error('mtime 变了但 ETag 没变');
  if (assetEtag(10, 5.9) !== assetEtag(10, 5)) throw new Error('mtime 小数应被截断，不该改变 ETag');
  if (!/^W\/"[0-9a-f]+-[0-9a-f]+"$/.test(assetEtag(255, 4096))) {
    throw new Error('ETag 格式不是弱校验器：' + assetEtag(255, 4096));
  }
}

let bad = 0;
for (const c of cases) {
  if (c.got !== c.want) {
    console.error('FAIL  ' + c.name + '：期望 ' + JSON.stringify(c.want) + '，实际 ' + JSON.stringify(c.got));
    bad++;
  }
}
if (bad) {
  console.error('[test-asset-etag] ' + bad + ' 项失败');
  process.exit(1);
}
console.log('OK    资源条件请求：' + cases.length + ' 项断言'
  + '（200 / 304 / 列表 / 星号 / 键名大小写 / 内容变更 / ETag 构成）');
