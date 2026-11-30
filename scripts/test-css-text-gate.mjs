#!/usr/bin/env node
/**
 * 注入 CSS 文本门的负向验证（2026-11-29，评审 M5）。
 *
 * 为什么要有这道门：本仓的规矩是「不做负向验证的门等于没有门」。
 * 这道门比较的是「注入宿主的 CSS 文本」，如果比较逻辑本身是坏的（比如永远返回一致），
 * 那它绿着也没有意义。所以要证明两件事：
 *   1) 比较函数能指出**第一个**不同的字节（不是只说「不一样」）；
 *   2) 整条门在 CSS 被改坏时真的会红（跑 --mutate，退出码必须非 0）。
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zrFirstDiff, zrCssCompare, ZR_CSS_FIXTURES, zrCaptureInjectedCss } from './verify-css-text.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// ---- 比较函数本身 ----
assert.equal(zrFirstDiff('abc', 'abc'), -1, '相同文本没有差异');
assert.equal(zrFirstDiff('abc', 'abd'), 2, '指出第一个不同的位置');
assert.equal(zrFirstDiff('abc', 'abcd'), 3, '一边是前缀时指向末尾');
assert.equal(zrFirstDiff('abcd', 'abc'), 3, '反向也指向末尾');
assert.equal(zrFirstDiff('', 'a'), 0, '空文本指向 0');

const ok = zrCssCompare('abc', 'abc');
assert.equal(ok.ok, true, '相同文本判定为一致');
const bad = zrCssCompare('abc', 'axc');
assert.equal(bad.ok, false, '不同文本判定为不一致');
assert.equal(bad.at, 1, '不一致时给出首个差异位置');
assert.ok(bad.context.includes('基线') && bad.context.includes('当前'), '上下文里要能看出基线与当前');

// ---- fixture 必须是确定性的（否则基线没意义）----
assert.ok(ZR_CSS_FIXTURES.base && ZR_CSS_FIXTURES['purecolor-ownbg'], '两个 fixture 都要在');
assert.equal(typeof ZR_CSS_FIXTURES.base.theme, 'string', 'fixture 要钉住主题');
assert.ok(ZR_CSS_FIXTURES.base.bgSource === 'theme', 'base fixture 要走「主题底图」这条分支（底图 CSS 最多）');

// ---- 语义断言：纯配色必须真的压掉主题自带底图（0.7.4 修的那个洞）----
// 这条比「字节一致」更直接：它断言的是**行为**，不是文本。
// 真机坐实过的现象：勾上纯配色后，注入 CSS 一字未变、底纹照样铺在界面上。
//
// 断言用**资源清单**而不是硬编码文件名：2026-11-30 修订 4 之后底图走官方
// package-assets 通道，文件名里带内容指纹（SHA-1 前 12 位），写死 'bg-soft-zhuoer.webp'
// 会随换图失效。这里从 lib/assets-manifest.json 取实际 emitted 路径。
import { readFileSync } from 'node:fs';
const manifest = JSON.parse(readFileSync(join(root, 'lib', 'assets-manifest.json'), 'utf8'));
const zhuoerSoft = manifest.entries['bg/bg-soft-zhuoer.webp'];
assert.ok(zhuoerSoft, '资源清单里应有 bg/bg-soft-zhuoer.webp（底图通道没接上？）');

const baseCss = zrCaptureInjectedCss(join(root, 'client.js'), ZR_CSS_FIXTURES.base);
const pureCss = zrCaptureInjectedCss(join(root, 'client.js'), ZR_CSS_FIXTURES['purecolor-ownbg']);
assert.ok(baseCss.includes(zhuoerSoft), 'base fixture 的 CSS 里应有主题底图的 URL（实际路径 ' + zhuoerSoft + '）');
assert.ok(!pureCss.includes(zhuoerSoft), '纯配色 + 自带底图时，CSS 里**不该**再有主题底图的 URL');
assert.ok(pureCss.length < baseCss.length, '纯配色的 CSS 应比常规短（底图层被压掉了）');

// ---- 语义断言：全幅 + 自定义图片（2026-11-29 底部过渡返工的现场，锁三条行为）----
// ① `全幅` 不再自带底部遮罩 —— 遮罩 × 座位渐变两层相乘会在某处产生曲率突变，人眼读成一条线；
// ② 座位渐变被换成二次缓入（宿主原版是 `0 → 满值 @36px` 的陡梯，压在照片上就是硬边）；
// ③ 照片只挂最内层那栏 —— 挂外层会被内层不透明底色整块盖死（当时真机表现：「设了底图但不可见」）。
const fullCss = zrCaptureInjectedCss(join(root, 'client.js'), ZR_CSS_FIXTURES['full-photo']);
assert.equal((fullCss.match(/mask-image/g) || []).length, 0, '全幅模式不该带 mask-image（底部过渡交给座位渐变）');
assert.ok(/\[data-composer-seat\]\{background-image:linear-gradient/.test(fullCss),
  '座位渐变必须被覆盖（否则宿主那条 36px 陡梯会留在照片上）');
assert.ok(/rgba\([^)]*,0\.000\) 0%,/.test(fullCss),
  '座位渐变的首挡必须是 0 透明度（顶部斜率 0，起点才没有硬边）');
assert.ok(/::before\{content:""[^}]*url\("data:image\/png/.test(fullCss),
  '自定义图片必须出现在 ::before 的 background-image 里（照片层）');
assert.ok(/:not\(:has\(:is\(\[class\*="_centerCol"\]/.test(fullCss) || /:not\(:has\(/.test(fullCss),
  '照片层必须挂在「最内层」选择器上（:not(:has(…)) 取法）');

// ---- 整条门在 CSS 被改坏时必须红 ----
let exitCode = 0;
let out = '';
try {
  out = execFileSync(process.execPath, [join(root, 'scripts', 'verify-css-text.mjs'), '--mutate'], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
} catch (e) {
  exitCode = e.status === undefined ? -1 : e.status;
  out = String(e.stdout || '') + String(e.stderr || '');
}
assert.notEqual(exitCode, 0, '自毁模式下这道门必须红（退出码非 0），实际 ' + exitCode + '\n' + out.slice(0, 400));
assert.ok(/首个差异在偏移/.test(out), '自毁时要报出首个差异的偏移：\n' + out.slice(0, 400));

// ---- 正常跑一遍必须是绿的 ----
const green = execFileSync(process.execPath, [join(root, 'scripts', 'verify-css-text.mjs')], {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
});
assert.ok(/逐字节一致/.test(green), '正常跑必须绿：\n' + green.slice(0, 300));

console.log('OK    CSS 文本门：比较函数 6 项 + 自毁必红 + 正常必绿');
