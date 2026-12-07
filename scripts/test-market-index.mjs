#!/usr/bin/env node
/**
 * 市场索引一致性判定的负向验证（2026-11-29，评审 §5-4）。
 *
 * 为什么要有这道门：本仓的规矩是「不做负向验证的门等于没有门」。
 * 这次把两条规则从 WARN 升级成判红（缺当前版本；索引里有更新的版本），
 * 必须在无头状态下证明它们**真的会红**——否则就是把一条不响的规则写得更响。
 *
 * 另外把「版本比较」从字符串改成 semver 之后，必须钉住那个具体反例：
 * 字符串比较下 '0.7.10' < '0.7.9'，正是原来漏判的那个。
 */
import assert from 'node:assert/strict';
import { cmpSemver, zrMarketConsistency, zrMarketEnginesDrift, zrMarketOrderProblems } from './verify-market-index.mjs';

const pkg = { name: 'dsh-zhuoer-theme', version: '0.7.3', engines: { dsh: '>=0.2.2-0 <0.3.0' } };
const v = (version) => ({ version, publishTimestamp: 1795947713, source: { type: 'npm' }, engines: { dsh: pkg.engines.dsh } });

// ---- semver 比较 ----
assert.equal(cmpSemver('0.7.3', '0.7.3'), 0, '同版本相等');
assert.ok(cmpSemver('0.7.10', '0.7.9') > 0, '0.7.10 必须大于 0.7.9（字符串比较会判反）');
assert.ok(cmpSemver('0.7.9', '0.7.10') < 0, '反向也要对');
assert.ok(cmpSemver('1.0.0', '0.9.9') > 0, '主版本号优先');
assert.ok(cmpSemver('0.10.0', '0.9.0') > 0, '次版本号按数比');
assert.ok(cmpSemver('1.0.0-rc.1', '1.0.0') < 0, '预发布版小于正式版');
assert.ok(cmpSemver('1.0.0', '1.0.0-rc.1') > 0, '正式版大于预发布版');
assert.equal(cmpSemver('0.7.3+build', '0.7.3'), 0, '构建号不参与比较');

// ---- 一致性判定：正常输入不报 ----
const good = { plugins: [{ name: 'dsh-zhuoer-theme', versions: [v('0.7.2'), v('0.7.3')] }] };
assert.deepEqual(zrMarketConsistency(good, pkg), [], '正常索引不该报问题');

// ---- 负向 1：索引里没有当前版本（原来是 WARN，现在必须判红）----
const missing = { plugins: [{ name: 'dsh-zhuoer-theme', versions: [v('0.7.2')] }] };
const p1 = zrMarketConsistency(missing, pkg);
assert.equal(p1.length, 1, '缺当前版本必须报 1 条');
assert.ok(/没有当前 package.json 版本/.test(p1[0]), '报的问题要说清是缺当前版本：' + p1[0]);

// ---- 负向 2：索引里有更新的版本（原来用字符串比较会漏判 0.7.10）----
const newer = { plugins: [{ name: 'dsh-zhuoer-theme', versions: [v('0.7.3'), v('0.7.10')] }] };
const p2 = zrMarketConsistency(newer, pkg);
assert.equal(p2.length, 1, '有更新的版本必须报 1 条（字符串比较会漏）');
assert.ok(/比 package.json 更新/.test(p2[0]), '报的问题要说清是有更新版本：' + p2[0]);

// ---- 负向 3：插件条目里的 version 字段（宿主 schema 不认，会被静默丢弃）----
const withVersion = { plugins: [{ name: 'dsh-zhuoer-theme', version: '0.6.46', versions: [v('0.7.3')] }] };
const p3 = zrMarketConsistency(withVersion, pkg);
assert.equal(p3.length, 1, '宿主不认的 version 字段必须被拦下');
assert.ok(/宿主不认/.test(p3[0]), '报的问题要说清是宿主不认这个字段：' + p3[0]);

// ---- 负向 4：索引里没有本仓插件 ----
const p4 = zrMarketConsistency({ plugins: [{ name: 'other-plugin', versions: [v('1.0.0')] }] }, pkg);
assert.equal(p4.length, 1, '缺本仓插件必须报 1 条');

// ---- 负向 5：engines.dsh 与 package.json 不一致 ----
// 2026-12-02 语义修正（评审 D7）：漂移只在 --strict 下判红；默认走 zrMarketEnginesDrift 给 WARN。
// 理由：索引条目记的是发版当时的走廊，工作区改了走廊而版本号未升是合法中间态，不该把门堵死。
const driftIdx = { plugins: [{ name: 'dsh-zhuoer-theme', versions: [
  { ...v('0.7.1'), engines: { dsh: '>=0.1.0' } },            // 历史条目：走廊不同是对的，必须被忽略
  { ...v('0.7.3'), engines: { dsh: '>=0.9.0' } },            // 当前版本：漂移
] }] };
const p5 = zrMarketConsistency(driftIdx, pkg, { strict: true });
assert.equal(p5.length, 1, 'strict 下 engines.dsh 不一致必须报 1 条');
assert.ok(/0\.7\.3/.test(p5[0]) && !/0\.7\.1/.test(p5[0]), '只报当前版本那条，历史条目不报：' + p5[0]);
assert.deepEqual(zrMarketConsistency(driftIdx, pkg), [], '默认（非 strict）漂移不判红');
assert.ok(/>=0\.9\.0/.test(zrMarketEnginesDrift(driftIdx, pkg)), 'drift 文案要带索引里的旧走廊');
assert.equal(zrMarketEnginesDrift(good, pkg), '', '无漂移返回空串');

// ---- 负向 6：versions 必须按 semver 降序（0.7.17 曾是追加到 0.6.29 之后）----
const outOfOrder = { versions: [v('0.7.18'), v('0.6.29'), v('0.7.17')] };
assert.equal(zrMarketOrderProblems(outOfOrder).length, 1, '乱序必须报 1 条');
assert.ok(/降序/.test(zrMarketOrderProblems(outOfOrder)[0]), '文案要点明降序：' + zrMarketOrderProblems(outOfOrder)[0]);
assert.deepEqual(zrMarketOrderProblems({ versions: [v('0.7.18'), v('0.7.17'), v('0.6.29')] }), [], '降序不该报');

console.log('OK    市场索引一致性：semver 比较 7 项 + 一致性判定 13 项（含 6 条负向）');
