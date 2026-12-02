#!/usr/bin/env node
/**
 * 状态联动的纯函数测试（2026-12-03 / 报告 S1）。
 *
 * 为什么是门：S1 的全部逻辑就是「一份快照 → 一份写入物」+「写入物 → 幂等落 DOM + 精确还原」。
 * 这两件事都不依赖真实宿主，可以在 Node 里测；而插槽挂载、标准 props（useSession）
 * 与观感必须真机验（见 docs/report-state-coupling-2026-12-03.md §8 的真机清单）。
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

function grab(name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{[\\s\\S]*?\\n    \\}', 'm');
  const m = re.exec(code);
  if (!m) throw new Error('抽不到函数 ' + name);
  return m[0];
}
const scope = grab('zrLiveOutput') + '\n' + grab('zrCreateLivePresenter');
const factory = new Function('document', scope + '\nreturn { zrLiveOutput, zrCreateLivePresenter };');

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

// ① 映射：running === true → 运行态属性；其余一律「无联动」
assert.deepEqual(zr.zrLiveOutput({ running: true }).attrs, { 'data-zr-live': 'run' }, '运行中应写 run');
assert.equal(zr.zrLiveOutput({ running: true }).vars && Object.keys(zr.zrLiveOutput({ running: true }).vars).length, 0, 'S1 不写变量');
for (const v of [false, null, undefined, {}, { running: false }, { running: 'yes' }, { running: 1 }]) {
  assert.deepEqual(zr.zrLiveOutput(v).attrs, { 'data-zr-live': null }, '非 true 一律不得进运行态：' + JSON.stringify(v));
}

// ② 幂等：同一份输入不重复写 DOM
{
  const f = fakeDoc();
  const p = factory(f.document).zrCreateLivePresenter();
  p.set({ running: true });
  assert.equal(f.attrs.get('data-zr-live'), 'run', '首次 set 应落属性');
  assert.equal(f.writes.attr, 1, '首次 set 只应写一次');
  p.set({ running: true });
  assert.equal(f.writes.attr, 1, '同值重复 set 不得再写（幂等）');
  p.set({ running: false });
  assert.equal(f.attrs.has('data-zr-live'), false, '停下后应移除属性');
  p.set({ running: false });
  assert.equal(f.writes.attr, 2, '同值重复 set 不得再写（幂等·清除）');
}

// ③ 还原：原本有值 → 卸载回到原值；原本没有 → 卸载保持没有
{
  const f = fakeDoc();
  f.attrs.set('data-zr-live', 'preexisting');
  const p = factory(f.document).zrCreateLivePresenter();
  p.set({ running: true });
  assert.equal(f.attrs.get('data-zr-live'), 'run');
  p.dispose();
  assert.equal(f.attrs.get('data-zr-live'), 'preexisting', '卸载必须回到旧值，不是直接删');

  const g = fakeDoc();
  const q = factory(g.document).zrCreateLivePresenter();
  q.set({ running: true });
  q.dispose();
  assert.equal(g.attrs.has('data-zr-live'), false, '旧值本来没有 → 卸载后也不该有');
}

// ④ 卸载后失效：dispose 之后再 set 不得动 DOM（HMR / 主题关闭的路径）
{
  const f = fakeDoc();
  const p = factory(f.document).zrCreateLivePresenter();
  p.set({ running: true });
  p.dispose();
  const before = f.writes.attr;
  p.set({ running: true });
  assert.equal(f.writes.attr, before, 'dispose 之后 set 必须是无操作');
}

// ⑤ 纯净性：映射不得因为多余字段改变结果（现状快照会有几十个字段）
{
  const a = zr.zrLiveOutput({ running: true });
  const b = zr.zrLiveOutput({ running: true, promptError: { op: 'send' }, pendingSubmissions: [1, 2], blank: false });
  assert.deepEqual(a, b, '多余字段不得影响写入物');
}

console.log('OK    live-state：映射 8 例 / 幂等 3 例 / 还原 2 例 / 失效 1 例 / 纯净 1 例，全绿');
