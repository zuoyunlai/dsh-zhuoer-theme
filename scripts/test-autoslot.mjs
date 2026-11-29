#!/usr/bin/env node
/**
 * 按时段自动换主题的纯函数测试（2026-11-29）。
 *
 * 为什么不放进 smoke-panel：这条逻辑的错法都在「边界」和「退化输入」上——
 * 5 点该算晚上还是早上、三个下拉里有脏值怎么办、开关关着时会不会照样返回主题。
 * 这些渲染冒烟看不见（组件照样渲染，只是行为错），所以单独钉住。
 *
 * 函数从 src/10-themes.js 的 `#region autoslot` 里抠出来跑（与 test-derive 同一手法）：
 * 不 import 整个分片，否则要连 window/document 一起造。
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'src', '10-themes.js'), 'utf8');

const begin = src.indexOf('// #region autoslot');
const end = src.indexOf('// #endregion autoslot');
if (begin < 0 || end < 0 || end < begin) {
  console.error('FAIL  src/10-themes.js 里找不到 #region autoslot 标记（标记被删了？）');
  process.exit(1);
}
const body = src.slice(begin, end);

const THEME_IDS = ['zhuoer', 'absolutely', 'beacon', 'crt', 'dash', 'knot', 'manuscript', 'miami', 'phosphor', 'rose', 'tide', 'vintage-paper'];
const sandbox = { THEME_IDS, isFinite, Math, Array };
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);
vm.runInContext(body, ctx, { filename: '10-themes.js#autoslot' });

const { zrAutoSlotAt, zrAutoSlots, zrAutoThemeFor, zrAutoNextBoundary, zrAutoSetPinned, zrAutoIsPinned, zrAutoRestoreOk } = sandbox;
for (const name of ['zrAutoSlotAt', 'zrAutoSlots', 'zrAutoThemeFor', 'zrAutoNextBoundary', 'zrAutoSetPinned', 'zrAutoIsPinned', 'zrAutoRestoreOk']) {
  if (typeof sandbox[name] !== 'function') {
    console.error('FAIL  抠出来的片段里没有 ' + name + '（region 标记的范围变了？）');
    process.exit(1);
  }
}

const cases = [];
const eq = (name, got, want) => cases.push({ name, got, want });

// 1. 时段边界：左闭右开 [6,12) 晨 / [12,18) 昼 / 其余 夜
eq('5 点 → 夜', zrAutoSlotAt(5), 2);
eq('6 点 → 晨（左闭）', zrAutoSlotAt(6), 0);
eq('11 点 → 晨', zrAutoSlotAt(11), 0);
eq('12 点 → 昼（左闭）', zrAutoSlotAt(12), 1);
eq('17 点 → 昼', zrAutoSlotAt(17), 1);
eq('18 点 → 夜（左闭）', zrAutoSlotAt(18), 2);
eq('23 点 → 夜', zrAutoSlotAt(23), 2);
eq('0 点 → 夜', zrAutoSlotAt(0), 2);

// 2. 退化输入：不是数字 / NaN / 越界，一律落到「夜」，不能抛
eq('undefined → 夜', zrAutoSlotAt(undefined), 2);
eq('NaN → 夜', zrAutoSlotAt(NaN), 2);
eq('24 → 夜（不回绕成 0 点）', zrAutoSlotAt(24), 2);

// 3. 归一：脏值逐项回退，不整组丢弃
eq('未给 → 默认三件', JSON.stringify(zrAutoSlots(undefined)), JSON.stringify(['zhuoer', 'tide', 'manuscript']));
eq('非数组 → 默认三件', JSON.stringify(zrAutoSlots('nope')), JSON.stringify(['zhuoer', 'tide', 'manuscript']));
eq('混入自定义 id → 该项回退', JSON.stringify(zrAutoSlots(['rose', 'mycustom', 'beacon'])), JSON.stringify(['rose', 'tide', 'beacon']));
eq('短数组 → 缺的位补默认', JSON.stringify(zrAutoSlots(['knot'])), JSON.stringify(['knot', 'tide', 'manuscript']));

// 4. 开关关着时绝不返回主题（这是「默认关」的硬保证）
eq('关闭 → 空串', zrAutoThemeFor({ autoTheme: false, autoSlots: ['rose', 'rose', 'rose'] }, 10), '');
eq('缺字段 → 空串', zrAutoThemeFor({}, 10), '');
eq('null → 空串', zrAutoThemeFor(null, 10), '');

// 5. 开着时按小时取对应槽位
eq('10 点 → 槽 0', zrAutoThemeFor({ autoTheme: true, autoSlots: ['rose', 'knot', 'crt'] }, 10), 'rose');
eq('13 点 → 槽 1', zrAutoThemeFor({ autoTheme: true, autoSlots: ['rose', 'knot', 'crt'] }, 13), 'knot');
eq('21 点 → 槽 2', zrAutoThemeFor({ autoTheme: true, autoSlots: ['rose', 'knot', 'crt'] }, 21), 'crt');

// 6. 下一个时段边界（2026-11-29，评审 M7：面板要回答「下次几点切」）
eq('5 点 → 下次 6 点', zrAutoNextBoundary(5), 6);
eq('6 点 → 下次 12 点', zrAutoNextBoundary(6), 12);
eq('11 点 → 下次 12 点', zrAutoNextBoundary(11), 12);
eq('12 点 → 下次 18 点', zrAutoNextBoundary(12), 18);
eq('17 点 → 下次 18 点', zrAutoNextBoundary(17), 18);
eq('18 点 → 跨天到 6 点', zrAutoNextBoundary(18), 6);
eq('23 点 → 跨天到 6 点', zrAutoNextBoundary(23), 6);
eq('退化输入 → 6 点（不抛）', zrAutoNextBoundary(undefined), 6);

// 7. 「本次会话固定」：默认不固定；置位后可读；可取消
eq('默认不固定', zrAutoIsPinned(), false);
zrAutoSetPinned(true);
eq('置位后可读', zrAutoIsPinned(), true);
zrAutoSetPinned(false);
eq('可取消', zrAutoIsPinned(), false);
zrAutoSetPinned('truthy 但非 true');
eq('只认严格的 true', zrAutoIsPinned(), false);

// 8. 关掉自动时「能不能回到手选那套」（评审 S9）
const BUILTIN = ['zhuoer', 'rose'];
const CUSTOM = ['cabc123'];
eq('认得内置主题', zrAutoRestoreOk('rose', BUILTIN, CUSTOM), true);
eq('认得自定义主题', zrAutoRestoreOk('cabc123', BUILTIN, CUSTOM), true);
eq('主题已被删 → 不回去', zrAutoRestoreOk('gone', BUILTIN, CUSTOM), false);
eq('没记过（空串）→ 不回去', zrAutoRestoreOk('', BUILTIN, CUSTOM), false);
eq('脏输入不炸', zrAutoRestoreOk(null, null, null), false);

let bad = 0;
for (const c of cases) {
  if (c.got !== c.want) {
    console.error('FAIL  ' + c.name + '：期望 ' + JSON.stringify(c.want) + '，实际 ' + JSON.stringify(c.got));
    bad++;
  }
}
if (bad) {
  console.error('[test-autoslot] ' + bad + ' 项失败');
  process.exit(1);
}
console.log('OK    按时段换主题：' + cases.length + ' 项断言（边界 / 退化输入 / 归一 / 开关 / 槽位）');
