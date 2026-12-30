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
assert.ok(code.includes('html[data-zr-queue="1"][data-zr-attn="queue"] [data-composer-seat] [class*="_card"]{'), '队列呼吸未按注意力仲裁收窄到主焦点');
assert.ok(code.includes('[data-composer-seat]:focus-within [class*="_card"]{animation:none'), 'focus-within 收束规则缺失');
assert.ok(code.includes('html[data-zr-attn="ask"] [data-composer-seat] [class*="_card"]{'), '待答提示线规则缺失');
assert.ok(code.includes('],html[data-zr-attn="ask"] [data-composer-seat] [class*="_card"]{animation:none'), '待答提示线的静态兜底缺失');
const tokCode = readFileSync(join(root, 'src', '20-tokens.js'), 'utf8');
assert.ok(tokCode.includes('[data-zr-live="run"][data-zr-attn]:not([data-zr-attn="run"])'), '底纹呼吸未按注意力让位');
assert.ok(code.includes('html[data-zr-bg="off"][data-zr-attn="run"] [data-composer-seat] [class*="_card"]::before{'), '无底图 L1 光环规则缺失');
assert.ok(code.includes('@media (prefers-reduced-motion: reduce){html[data-zr-bg="off"][data-zr-attn="run"]'), '无底图光环的静态兜底缺失');
assert.ok(tokCode.includes("setAttribute('data-zr-bg', bgUrl ? 'on' : 'off')"), 'data-zr-bg 钩子未写（无底图光环不会出现）');
assert.ok(code.includes('html[data-zr-offline="1"] [data-composer-seat] [class*="_card"]{'), '断线虚线规则缺失');
assert.ok(code.includes('@property --zr-live-amp'), '@property 注册缺失（呼吸会退化成跳变）');

function grab(name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{[\\s\\S]*?\\n    \\}', 'm');
  const m = re.exec(code);
  if (!m) throw new Error('抽不到函数 ' + name);
  return m[0];
}
const scope = grab('zrLiveOutput') + '\n' + grab('zrCreateLivePresenter') + '\n' + grab('zrPressureRatio') + '\n' + grab('zrInboxCount') + '\n' + grab('zrPendingQuestionCount') + '\n' + grab('zrProjectHash') + '\n' + grab('zrProjectInitials') + '\n' + grab('zrProjectHueIndex') + '\n' + grab('zrProjectLabel') + '\n' + grab('zrCtxLevel') + '\n' + grab('zrAttention');
const hues = (code.match(/var ZR_PROJ_HUES = \[[^\]]*\];/) || [''])[0];
const factory = new Function('document', hues + '\n' + scope + '\nreturn { zrLiveOutput, zrCreateLivePresenter, zrPressureRatio, zrInboxCount, zrPendingQuestionCount, zrProjectHash, zrProjectInitials, zrProjectHueIndex, zrProjectLabel, zrCtxLevel, zrAttention };');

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

// ⑪ 注意力仲裁：同一时刻一个主等级（断线 > 危险权限 > 压力高 > 压力轻 > 队列 > 运行）
{
  assert.equal(zr.zrLiveOutput({}).attrs['data-zr-attn'], null, '静默不写 attn');
  assert.equal(zr.zrLiveOutput({ running: true }).attrs['data-zr-attn'], 'run');
  assert.equal(zr.zrLiveOutput({ running: true, inbox: { queued: [1] } }).attrs['data-zr-attn'], 'queue', '队列压过运行');
  assert.equal(zr.zrLiveOutput({ running: true, inbox: { queued: [1] }, pressure: 0.72 }).attrs['data-zr-attn'], 'ctx-warn', '压力轻压过队列');
  assert.equal(zr.zrLiveOutput({ pressure: 0.9, permission: 'read-only' }).attrs['data-zr-attn'], 'ctx-hi', '安全权限档不参与仲裁');
  assert.equal(zr.zrLiveOutput({ pressure: 0.9, permission: 'auto' }).attrs['data-zr-attn'], 'perm-danger', '危险权限压过压力高');
  assert.equal(zr.zrLiveOutput({ pressure: 0.9, permission: 'danger-full-access' }).attrs['data-zr-attn'], 'perm-danger');
  assert.equal(zr.zrLiveOutput({ pressure: 0.9, permission: 'auto', offline: true }).attrs['data-zr-attn'], 'offline', '断线最高');
  assert.equal(zr.zrLiveOutput({ running: true, inbox: { queued: [1] } }, { queue: false }).attrs['data-zr-attn'], 'run', '关队列后由次一级接管');
  assert.equal(zr.zrLiveOutput({ running: true, pressure: 0.9 }, { press: false }).attrs['data-zr-attn'], 'run', '关压力后由次一级接管');
  assert.equal(zr.zrLiveOutput({ running: true, permission: 'auto' }, { perm: false }).attrs['data-zr-attn'], 'run', '关权限后由次一级接管');
  assert.equal(zr.zrLiveOutput({ running: true }, { breath: false }).attrs['data-zr-attn'], null, '关呼吸后无主焦点');
  assert.equal(zr.zrLiveOutput({ plan: true, goal: true, team: true }).attrs['data-zr-attn'], null, '事实标签不进注意力中心');
}

// ⑫ 上下文压力迟滞：70% 进 warn、65% 退；85% 进 hi、80% 退；经 presenter 生效
{
  const prevWarn = { attrs: { 'data-zr-ctx': 'warn' } };
  assert.equal(zr.zrLiveOutput({ pressure: 0.68 }, undefined, prevWarn).attrs['data-zr-ctx'], 'warn', 'warn 在 65% 以上保持');
  assert.equal(zr.zrLiveOutput({ pressure: 0.68 }, undefined, prevWarn).vars['--zr-live-press'], '0.060', '保持期仍压暗');
  assert.equal(zr.zrLiveOutput({ pressure: 0.64 }, undefined, prevWarn).attrs['data-zr-ctx'], 'ok', '跌破 65% 才退');
  assert.equal(zr.zrLiveOutput({ pressure: 0.64 }, undefined, prevWarn).vars['--zr-live-press'], null, '退档后不再压暗');
  const prevHi = { attrs: { 'data-zr-ctx': 'hi' } };
  assert.equal(zr.zrLiveOutput({ pressure: 0.82 }, undefined, prevHi).attrs['data-zr-ctx'], 'hi', 'hi 在 80% 以上保持');
  assert.equal(zr.zrLiveOutput({ pressure: 0.78 }, undefined, prevHi).attrs['data-zr-ctx'], 'warn', '跌破 80% 降到 warn');
  assert.equal(zr.zrLiveOutput({ pressure: 0.84 }, undefined, { attrs: { 'data-zr-ctx': 'warn' } }).attrs['data-zr-ctx'], 'warn', '升档不迟滞');
  assert.equal(zr.zrLiveOutput({ pressure: 0.68 }, { press: false }, prevWarn).attrs['data-zr-ctx'], null, '关压力开关不写档位');
  const f = fakeDoc();
  const p = factory(f.document).zrCreateLivePresenter();
  p.set({ pressure: 0.72 });
  assert.equal(f.attrs.get('data-zr-ctx'), 'warn');
  p.set({ pressure: 0.67 });
  assert.equal(f.attrs.get('data-zr-ctx'), 'warn', 'presenter 应把上一档传给迟滞');
  p.set({ pressure: 0.63 });
  assert.equal(f.attrs.get('data-zr-ctx'), 'ok');
  assert.equal(f.props.has('--zr-live-press'), false, '退档后压暗变量应移除');
}

// ⑬ 等你回应：userQuestions 投影 active 计数 + 注意力次高（仅低于断线）
{
  assert.equal(zr.zrPendingQuestionCount(null), 0);
  assert.equal(zr.zrPendingQuestionCount({}), 0);
  assert.equal(zr.zrPendingQuestionCount({ active: [], settled: [] }), 0);
  assert.equal(zr.zrPendingQuestionCount({ active: [{ callId: 'a' }], settled: [] }), 1);
  assert.equal(zr.zrPendingQuestionCount({ active: [{ callId: 'a' }, { callId: 'b' }] }), 2);
  assert.equal(zr.zrPendingQuestionCount({ active: 'x' }), 0, '读不懂不猜');
  assert.equal(zr.zrPendingQuestionCount([{ callId: 'a' }]), 0, '数组不是投影形态');
  assert.equal(zr.zrLiveOutput({ awaiting: true }).attrs['data-zr-attn'], 'ask');
  assert.equal(zr.zrLiveOutput({ awaiting: 'yes' }).attrs['data-zr-attn'], null, '非 true 不算待答');
  const stack = zr.zrLiveOutput({ awaiting: true, running: true, inbox: { queued: [1] }, pressure: 0.9, permission: 'auto' });
  assert.equal(stack.attrs['data-zr-attn'], 'ask', '待答压过危险权限 / 压力 / 队列 / 运行');
  assert.equal(stack.attrs['data-zr-perm'], 'auto', '待答不改写其它事实属性');
  assert.equal(zr.zrLiveOutput({ awaiting: true, offline: true }).attrs['data-zr-attn'], 'offline', '断线仍最高');
  assert.equal(zr.zrLiveOutput({ awaiting: false, running: true }).attrs['data-zr-attn'], 'run', 'false 不进入待答');
}

console.log('OK    live-state：映射 12 / 压力 6 / 断线 2 / 幂等还原 4 / 逐项开关 6 / 队列 9 / 项目 9 / 状态簇 6 / 品牌铺法 5 / 注意力仲裁 13 / 迟滞 12 / 待答 13 / 无底图光环 3 例，全绿');
