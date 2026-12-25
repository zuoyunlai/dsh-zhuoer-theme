#!/usr/bin/env node
/**
 * 玻璃层结构门的负向验证（2026-11-30）。
 *
 * 本仓规矩：不做负向验证的门等于没有门。这道门守的是「backdrop-filter 挂在哪，
 * 以及『底图关闭 → 磨砂同关』有没有真的连上」——这两件事坏掉时界面不会报错，
 * 所以必须证明门自己会红：
 *   1) 审计函数能逐条指出坏法（A1 挂本体 / A2 缺伴随声明 / A3 非照片 / A5 没连上 / A6 死选择器）；
 *   2) 整条门在喂进被改坏的 CSS 时真的 exit 1；
 *   3) 正常跑一遍必须是绿的。
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zrAuditGlassRules, zrGlassExitCode, zrSplitRules, zrSplitSelectorList } from './verify-glass-layer.mjs';
import { ZR_CSS_FIXTURES, zrCaptureInjectedCss } from './verify-css-text.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const clientPath = join(root, 'client.js');
const photoCss = zrCaptureInjectedCss(clientPath, ZR_CSS_FIXTURES['glass-photo']);
const textureCss = zrCaptureInjectedCss(
  clientPath,
  Object.assign({}, ZR_CSS_FIXTURES.base, { sidebarGlass: 62 }),
);

// ---- 切规则的两件小事 ----
const rules = zrSplitRules('a{color:red}b::before{x:y}@media (min-width:0){c{m:n}}');
assert.equal(rules.length, 3, '顶层规则要 3 条（@media 本身不算规则）');
assert.equal(rules.find((r) => r.sel === 'a').body, 'color:red', '规则体要按大括号取准');
assert.deepEqual(zrSplitSelectorList('a,b:not(.x,.y),c'), ['a', 'b:not(.x,.y)', 'c'], '顶层逗号才切分');

// ---- 真实现 + 两套 fixture ----
const photo = zrAuditGlassRules(photoCss, { imageBg: true });
assert.equal(photo.ok, true, '照片底图的注入 CSS 必须合规：' + JSON.stringify(photo.findings));
// 2026-12-14：右栏也加了磨砂（与侧栏同款），所以照片底图下是**两条**玻璃规则。
// 之前只允许一条，是因为当时认为唯一合法的位置是侧栏；右栏缺磨砂正是用户实拍的那个 bug。
// 2026-12-14：右栏里「开始」面板的引导区（[data-sidebar-right-guide]）也单独挂了一层磨砂
// （挂在 pane 上的那层在那块区域看不出效果）。
// 实验分支 exp/glass-composer（2026-12-26）：再加输入框 [data-composer-card] 一条 +
// 插件页顶栏 `[class*="_pageBar"][data-natural]::before` 一条 + dsh-market 吸顶行
// `[data-dsh-market-root] [data-dshm-stuck="true"]` 一条 + 论衡开工台卡片 `::before` 一条，
// 所以现在是**七**条：侧栏 + 右栏 pane + 右栏 guide + 输入框 + 插件页顶栏 + 插件市场吸顶行 + 论衡开工台。
assert.equal(photo.blurRuleCount, 7, '照片底图下应有七条玻璃规则（侧栏 + 右栏 pane + 右栏 guide + 输入框 + 插件页顶栏 + 插件市场吸顶行 + 论衡开工台），实际 ' + photo.blurRuleCount);
const texture = zrAuditGlassRules(textureCss, { imageBg: false });
assert.equal(texture.ok, true, '纹理底图必须合规：' + JSON.stringify(texture.findings));
assert.equal(texture.blurRuleCount, 0, '纹理底图下不该有玻璃规则，实际 ' + texture.blurRuleCount);

// ---- 2026-12-26 磨砂门控：可见度 0 时玻璃面已全不透明（paneAlpha=1），滤镜是空操作 ----
// 规则来自 20-tokens.js 的 frostOn：vis>0 且 paneAlpha<0.999 才输出 sideGlass/rightGlass。
// 证据：dsh-any-background 上游 wallpaper.ts:3008-3015（不透明面跳过 underlay）。
const photoNoVisCss = zrCaptureInjectedCss(
  clientPath,
  Object.assign({}, ZR_CSS_FIXTURES['glass-photo'], { bgOpacity: 0 }),
);
const noVisBlurRules = zrSplitRules(photoNoVisCss).filter((r) => /backdrop-filter\s*:/i.test(r.body));
assert.equal(noVisBlurRules.length, 0, 'bgOpacity=0 时不该再有任何磨砂规则，实际 ' + noVisBlurRules.length);
assert.notEqual(photoNoVisCss, photoCss, '门控用例必须真的改变了 CSS 形状（否则断言是假的）');
assert.ok(/backdrop-filter\s*:/.test(photoCss), '控制组：可见度>0 的照片玻璃 CSS 必须仍有 backdrop-filter');

// ---- A1：把 blur 挪到容器本体 ----
const onContainer = photoCss + 'html :is([class*="sidebarCol" i]){backdrop-filter:blur(8px)}';
const a1 = zrAuditGlassRules(onContainer, { imageBg: true });
assert.equal(a1.ok, false, 'A1 必须红：blur 挂到了容器本体');
assert.ok(a1.findings.some((f) => f.code === 'A1'), 'A1 要点名「出现在元素本体上」');

// ---- A2：抽掉伴随声明 ----
const glassRule = zrSplitRules(photoCss).find((r) => r.sel.includes('::before') && /backdrop-filter\s*:/.test(r.body));
assert.ok(glassRule, '照片 CSS 里必须能找到玻璃规则');
const missingPeer = photoCss.replace(
  glassRule.sel + '{' + glassRule.body + '}',
  glassRule.sel + '{' + glassRule.body.replace(/pointer-events\s*:\s*none;?/, '') + '}',
);
assert.notEqual(missingPeer, photoCss, 'A2 用例必须真的改到 CSS（否则断言是假的）');
const a2 = zrAuditGlassRules(missingPeer, { imageBg: true });
assert.equal(a2.ok, false, 'A2 必须红：玻璃规则缺 pointer-events:none');
assert.ok(a2.findings.some((f) => f.code === 'A2' && /pointer-events/.test(f.msg)), 'A2 要指出缺的是哪条声明');

// ---- A3：纹理底图上也硬塞玻璃层 ----
const textureWithGlass = textureCss + 'html :is([class*="sidebarCol" i])::before{content:"";position:absolute;inset:0;pointer-events:none;backdrop-filter:blur(8px)}';
const a3 = zrAuditGlassRules(textureWithGlass, { imageBg: false });
assert.equal(a3.ok, false, 'A3 必须红：纹理底图不该有玻璃层');
assert.ok(a3.findings.some((f) => f.code === 'A3'), 'A3 要报「非照片底图」');

// ---- A5：把「底图关闭 → 关磨砂」那条规则删掉 ----
// 2026-12-14：右栏磨砂也接了同一条开关，所以这类规则现在有两条（侧栏 + 右栏）。
// 负向用例必须**全部**删掉，否则剩下那条仍然命中，A5 不会红、用例变成假绿。
const noHide = photoCss.replace(
  /html\[data-zr-state="empty"\]\[data-zr-bg-empty="0"\] [^{}]*::before\{display:none !important;\}/g,
  '',
);
assert.notEqual(noHide, photoCss, '删除正则必须真的命中（否则这条用例是假的）');
const a5 = zrAuditGlassRules(noHide, { imageBg: true });
assert.equal(a5.ok, false, 'A5 必须红：磨砂没有跟「底图关闭」连上');
assert.ok(a5.findings.some((f) => f.code === 'A5'), 'A5 要报「找不到关掉的规则」');

// ---- A6：把 0.7.6 那条死选择器写回去 ----
const revivedDead = photoCss + 'html[data-zr-state="empty"][data-zr-bg-empty="0"] html :is([class*="sidebarCol" i])::before{display:none !important}';
const a6 = zrAuditGlassRules(revivedDead, { imageBg: true });
assert.equal(a6.ok, false, 'A6 必须红：html[attr] html 永不命中');
assert.ok(a6.findings.some((f) => f.code === 'A6'), 'A6 要点名死选择器');

// ---- 整条门：喂坏 CSS 必须红，正常跑必须绿 ----
// 退出码判定与 CLI 共用 zrGlassExitCode，所以在进程内就能证明「门会红」；
// CLI 那一步只是薄包装，沙箱禁止子进程管道时登记为环境限制（不静默当通过）。
assert.equal(zrGlassExitCode(photoCss, { imageBg: true }), 0, '照片底图应判绿');
assert.equal(zrGlassExitCode(onContainer, { imageBg: true }), 1, 'blur 挂本体必须判红');
assert.equal(zrGlassExitCode(noHide, { imageBg: true }), 1, '磨砂没跟底图开关连上必须判红');
assert.equal(zrGlassExitCode(textureWithGlass, { imageBg: false }), 1, '纹理上塞玻璃层必须判红');

const badPath = join(root, '.tmp-glass-neg.css');
writeFileSync(badPath, onContainer, 'utf8');
const badRun = spawnSync(process.execPath, [join(root, 'scripts', 'verify-glass-layer.mjs'), '--css', badPath], {
  encoding: 'utf8',
});
rmSync(badPath, { force: true });
const badOut = String(badRun.stdout || '') + String(badRun.stderr || '');
if (badRun.status === null) {
  // 本机沙箱禁止子进程管道（named pipe 被拒），子进程会直接被杀；这是环境限制，不是门的问题。
  console.log('SKIP  玻璃层门 CLI 取红：子进程输出被沙箱拒绝（status=null），已用 zrGlassExitCode 在进程内证明');
} else {
  assert.notEqual(badRun.status, 0, '喂坏 CSS 时整条门必须 exit 1，实际 ' + badRun.status + '\n' + badOut.slice(0, 400));
  assert.ok(/A1/.test(badOut), '红的时候要报出 A1：\n' + badOut.slice(0, 400));
}

console.log('OK    玻璃层结构门：切规则 3 项 + A1/A2/A3/A5/A6 各 1 项 + 喂坏必红 + 正常必绿');
