#!/usr/bin/env node
/**
 * 状态联动的纯函数测试（2026-12-03 / 报告 S1+S3+S4）。
 *
 * 为什么是门：联动的全部逻辑就是「一份快照 → 一份写入物」+「写入物 → 幂等落 DOM + 精确还原」。
 * 这两件事都不依赖真实宿主，可以在 Node 里测；而插槽挂载、标准 props 与观感必须真机验。
 *
 * 负向验证（必须做过一次才可信）：
 *   把 zrLiveOutput 里 `running ? 'run' : null` 的 'run' 改成 'runing'（拼错）——
 *   本脚本的 ① 与 ④ 会红；门必须真能拦住这类错。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const code = readFileSync(join(root, 'src', '14-live-state.js'), 'utf8');

// ⓪ 关键 CSS 自守：这些规则在独立的 <style>（X-live）里，verify:css-text 的快照
// 只覆盖 token 层，覆盖不到这里。删掉一条线上就静默失效，所以在这里钉住。
assert.ok(code.includes('html[data-zr-perm="read"] [data-composer-seat] [class*="_card"]{outline:1px solid'), '权限边框色（read）缺失');
assert.ok(code.includes('html[data-zr-perm="auto"] [data-composer-seat] [class*="_card"]{outline:1px solid'), '权限边框色（auto）缺失');
assert.ok(code.includes('html[data-zr-perm="full"] [data-composer-seat] [class*="_card"]{outline:1px solid'), '权限边框色（full）缺失');
assert.ok(!code.includes('--dsw-specific-input-major:color-mix'), '不应再给输入框加底色');
assert.ok(code.includes('background-position:16px 10px'), '队列提示线（卡内短横）缺失');
assert.ok(code.includes('@keyframes zr-queue-pulse'), '队列呼吸 keyframes 缺失');
assert.ok(code.includes('animation:zr-queue-pulse'), '队列呼吸未挂到规则上');
assert.ok(code.includes('@media (prefers-reduced-motion: reduce){html[data-zr-queue="1"]'), '队列呼吸的静态兜底缺失');
assert.ok(code.includes('html[data-zr-offline="1"] [data-composer-seat] [class*="_card"]{'), '断线虚线规则缺失');
assert.ok(code.includes('@property --zr-live-amp'), '@property 注册缺失（呼吸会退化成跳变）');

function grab(name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{[\\s\\S]*?\\n    \\}', 'm');
  const m = re.exec(code);
  if (!m) throw new Error('抽不到函数 ' + name);
  return m[0];
}
const scope = grab('zrLiveOutput') + '\n' + grab('zrCreateLivePresenter') + '\n' + grab('zrPressureRatio') + '\n' + grab('zrInboxCount') + '\n' + grab('zrProjectHash') + '\n' + grab('zrProjectInitials') + '\n' + grab('zrProjectHueIndex') + '\n' + grab('zrProjectLabel');
const hues = (code.match(/var ZR_PROJ_HUES = \[[^\]]*\];/) || [''])[0];
const factory = new Function('document', hues + '\n' + scope + '\nreturn { zrLiveOutput, zrCreateLivePresenter, zrPressureRatio, zrInboxCount, zrProjectHash, zrProjectInitials, zrProjectHueIndex, zrProjectLabel };');

/** 假 <html>：只实现 presenter 用到的那几个接口，并把写入次数记下来。 */
function fakeDoc() {
  const attrs = new Map();
  const props = new Map();
  const writes = { attr: 0, prop: 0 };
  const root = {
    getAttribute: (n) => (attrs.has(n) ? attrs.get(n) : null),
    setAttribute: (n, v) => { writes.attr += 1; attrs.set(n, String(v)); },
    removeAttribute: (n) => { writes.attr += 1; attrs.delete(n); },
    hasAttribute: (n) => attrs.has(n),
    style: {
      getPropertyValue: (n) => (props.has(n) ? props.get(n).value : ''),
      getPropertyPriority: (n) => (props.has(n) ? props.get(n).priority : ''),
      setProperty: (n, v, pr) => { writes.prop += 1; props.set(n, { value: String(v), priority: pr || '' }); },
      removeProperty: (n) => { writes.prop += 1; props.delete(n); },
    },
  };
  return { document: { documentElement: root }, attrs, props, writes, root };
}

const zr = factory({ documentElement: fakeDoc().root });

// ① 运行态映射 + 其余字段不得影响结果（快照会有几十个字段）
assert.equal(zr.zrLiveOutput({ running: true }).attrs['data-zr-live'], 'run', '运行中应写 run');
for (const v of [false, null, undefined, {}, { running: false }, { running: 'yes' }, { running: 1 }]) {
  assert.equal(zr.zrLiveOutput(v).attrs['data-zr-live'], null, '非 true 一律不得进运行态：' + JSON.stringify(v));
}
assert.deepEqual(
  zr.zrLiveOutput({ running: true, promptError: { op: 'send' }, blank: false }),
  zr.zrLiveOutput({ running: true }),
  '多余字段不得影响写入物',
);

// ② 权限：只有 auto / danger-* 算危险档
assert.equal(zr.zrLiveOutput({ permission: 'auto' }).attrs['data-zr-perm'], 'auto', 'auto 应单独成档');
assert.equal(zr.zrLiveOutput({ permission: 'danger-full-access' }).attrs['data-zr-perm'], 'full', 'danger-* 应算 full 档');
assert.equal(zr.zrLiveOutput({ permission: 'read-only' }).attrs['data-zr-perm'], 'read', 'read-only → read');
assert.equal(zr.zrLiveOutput({ permission: 'workspace-write' }).attrs['data-zr-perm'], 'write', 'workspace-write → write（不描边）');
assert.equal(zr.zrLiveOutput({ permission: 'ask' }).attrs['data-zr-perm'], 'ok', '未知档只标 ok');
assert.equal(zr.zrLiveOutput({ permission: null }).attrs['data-zr-perm'], null, '读不到权限则不写属性');
assert.equal(zr.zrLiveOutput(null).attrs['data-zr-perm'], null, '空状态不写权限属性');

// ③ 上下文压力：0.7 起压暗，0.85 起升档；量纲读不懂就返回 null
assert.equal(zr.zrPressureRatio(0.42), 0.42, '0..1 直接采用');
assert.equal(zr.zrPressureRatio(42), 0.42, '0..100 按百分比归一');
assert.equal(zr.zrPressureRatio({ pressureTokens: 60, contextWindow: 200 }), 0.3, 'token 对窗口');
assert.equal(zr.zrPressureRatio({ ratio: 0.81 }), 0.81, '显式 ratio 优先');
assert.equal(zr.zrPressureRatio('x'), null, '读不懂返回 null');
assert.equal(zr.zrPressureRatio({ pressureTokens: 1 }), null, '缺窗口返回 null');

assert.equal(zr.zrLiveOutput({ pressure: 0.5 }).attrs['data-zr-ctx'], 'ok');
assert.equal(zr.zrLiveOutput({ pressure: 0.5 }).vars['--zr-live-press'], null, '低于 70% 不压暗');
assert.equal(zr.zrLiveOutput({ pressure: 0.72 }).attrs['data-zr-ctx'], 'warn');
assert.equal(zr.zrLiveOutput({ pressure: 0.72 }).vars['--zr-live-press'], '0.060');
assert.equal(zr.zrLiveOutput({ pressure: 0.9 }).attrs['data-zr-ctx'], 'hi');
assert.equal(zr.zrLiveOutput({ pressure: 0.9 }).vars['--zr-live-press'], '0.074', '0.06 + (0.9-0.85)*0.27 = 0.0735 → 0.074');
assert.equal(zr.zrLiveOutput({ pressure: 1 }).vars['--zr-live-press'], '0.100', '上限 10%');
assert.equal(zr.zrLiveOutput({}).attrs['data-zr-ctx'], null, '没有压力值就不写档位');

// ④ 断线：至少压 10%，并写 offline 属性
const off = zr.zrLiveOutput({ offline: true });
assert.equal(off.attrs['data-zr-offline'], '1');
assert.equal(off.vars['--zr-live-press'], '0.100');
assert.equal(zr.zrLiveOutput({ offline: false }).attrs['data-zr-offline'], null);

// ⑤ presenter：幂等 + 还原 + 卸载后失效
{
  const f = fakeDoc();
  const p = factory(f.document).zrCreateLivePresenter();
  p.set({ running: true });
  assert.equal(f.attrs.get('data-zr-live'), 'run', '首次 set 应落属性');
  const after = f.writes.attr;
  p.set({ running: true });
  assert.equal(f.writes.attr, after, '同值重复 set 不得再写（幂等）');
  p.set({ running: false });
  assert.equal(f.attrs.has('data-zr-live'), false, '停下后应移除属性');
}
{
  const f = fakeDoc();
  f.attrs.set('data-zr-live', 'preexisting');
  const p = factory(f.document).zrCreateLivePresenter();
  p.set({ running: true });
  p.dispose();
  assert.equal(f.attrs.get('data-zr-live'), 'preexisting', '卸载必须回到旧值，不是直接删');
  const before = f.writes.attr;
  p.set({ running: true });
  assert.equal(f.writes.attr, before, 'dispose 之后 set 必须是无操作');
}

// ⑥ 逐项开关：关哪一路就只清哪一路（其余照旧）
{
  const all = zr.zrLiveOutput({ running: true, permission: 'auto', pressure: 0.9 });
  assert.equal(all.attrs['data-zr-live'], 'run');
  assert.equal(all.attrs['data-zr-perm'], 'auto');
  assert.equal(all.attrs['data-zr-ctx'], 'hi');

  const breathOff = zr.zrLiveOutput({ running: true, permission: 'auto' }, { breath: false });
  assert.equal(breathOff.attrs['data-zr-live'], null, '关呼吸 → 不写 run');
  assert.equal(breathOff.attrs['data-zr-perm'], 'auto', '关呼吸不影响权限底色');

  const permOff = zr.zrLiveOutput({ permission: 'auto' }, { perm: false });
  assert.equal(permOff.attrs['data-zr-perm'], null, '关权限点 → 不写 perm');

  const pressOff = zr.zrLiveOutput({ pressure: 0.9 }, { press: false });
  assert.equal(pressOff.attrs['data-zr-ctx'], null, '关压力 → 不写档位');
  assert.equal(pressOff.vars['--zr-live-press'], null, '关压力 → 不压暗');
}

// ⑦ 队列：inbox 的几种形态 + 发丝线开关
{
  assert.equal(zr.zrInboxCount(null), 0);
  assert.equal(zr.zrInboxCount([]), 0);
  assert.equal(zr.zrInboxCount([1, 2]), 2);
  assert.equal(zr.zrInboxCount({ 'next-step': [1, 2], queued: [] }), 2);
  assert.equal(zr.zrInboxCount({ steering: { id: 'm1' } }), 1);
  assert.equal(zr.zrInboxCount('x'), 0, '读不懂不猜');
  assert.equal(zr.zrLiveOutput({ inbox: [] }).attrs['data-zr-queue'], null, '空队列不写属性');
  assert.equal(zr.zrLiveOutput({ inbox: { queued: [1] } }).attrs['data-zr-queue'], '1', '有队列写 1');
  assert.equal(zr.zrLiveOutput({ inbox: { queued: [1] } }, { queue: false }).attrs['data-zr-queue'], null, '关队列开关 → 不写队列');
  assert.equal(zr.zrLiveOutput({ inbox: { queued: [1] } }, { breath: false }).attrs['data-zr-queue'], '1', '关呼吸不影响队列线');
}

// ⑧ 项目徽标：哈希稳定 + 缩略字
{
  assert.equal(zr.zrProjectHash('E:\\Work\\Proj\\'), zr.zrProjectHash('e:/work/proj'), 'Windows 大小写与尾斜杠不应改变哈希');
  assert.notEqual(zr.zrProjectHash('E:/a'), zr.zrProjectHash('E:/b'), '不同目录应哈希不同');
  assert.equal(zr.zrProjectHash(''), zr.zrProjectHash(''));
  assert.equal(zr.zrProjectInitials('E:\\x\\柜门自动下单软件'), '柜', '中文取第一个字');
  assert.equal(zr.zrProjectInitials('E:/x/dsh-zhuoer-theme'), 'DZ', '多词取首字母');
  assert.equal(zr.zrProjectInitials('E:/x/tweakcn'), 'TW', '单词取前两位');
  const h = zr.zrProjectHash('E:/x/dsh-zhuoer-theme');
  assert.equal(zr.zrProjectLabel('卓尔主题', 'E:/x/dsh-zhuoer-theme'), '卓尔主题', '标题优先');
  assert.equal(zr.zrProjectLabel('', 'E:/x/dsh-zhuoer-theme/'), 'dsh-zhuoer-theme', '无标题退回目录名（去尾斜杠）');
  assert.equal(zr.zrProjectLabel('  ', 'E:/x/a'), 'a', '空白标题视为没有');
  assert.equal(zr.zrProjectLabel('', ''), '', '两者都空返回空串');
  const idx = zr.zrProjectHueIndex(h);
  assert.ok(idx >= 0 && idx <= 8, '色相槽 0..8');
  assert.equal(zr.zrProjectHueIndex(0), 0, '0 落在第一槽');
  assert.equal(zr.zrProjectHueIndex(9), 0, '9 回绕到第一槽');
}

// ⑨ 状态簇：计划 / 目标 / 团队 三路属性 + 开关屏蔽
{
  const all = zr.zrLiveOutput({ plan: true, goal: true, team: true });
  assert.equal(all.attrs['data-zr-plan'], '1', '计划');
  assert.equal(all.attrs['data-zr-goal'], '1', '目标');
  assert.equal(all.attrs['data-zr-team'], '1', '团队');
  assert.equal(zr.zrLiveOutput({ plan: false }).attrs['data-zr-plan'], null, '未激活不写');
  const off = zr.zrLiveOutput({ plan: true, goal: true, team: true }, { badges: false });
  assert.equal(off.attrs['data-zr-plan'], null, '关状态簇 → 三路都不写');
  assert.equal(off.attrs['data-zr-goal'], null);
  assert.equal(off.attrs['data-zr-team'], null);
}

// ⑩ 品牌位铺法：宽图撑满、方图 contain
{
  const tok = readFileSync(join(root, 'src', '20-tokens.js'), 'utf8');
  const m = /function zrBrandSizeFor\([^)]*\) \{[\s\S]*?\n\}/m.exec(tok);
  assert.ok(m, '抽不到 zrBrandSizeFor');
  const sizeFor = new Function(m[0] + '\nreturn zrBrandSizeFor;')();
  assert.equal(sizeFor(1), 'contain', '方图不放大');
  assert.equal(sizeFor(3.9), 'contain', '低于 4:1 仍 contain');
  assert.equal(sizeFor(4), '100% auto', '≥4:1 撑满宽度');
  assert.equal(sizeFor(8), '100% auto');
  assert.equal(sizeFor(NaN), 'contain', '读不到比例时保守');
}

console.log('OK    live-state：映射 12 / 压力 6 / 断线 2 / 幂等还原 4 / 逐项开关 6 / 队列 9 / 项目 9 / 状态簇 6 / 品牌铺法 5 例，全绿');
