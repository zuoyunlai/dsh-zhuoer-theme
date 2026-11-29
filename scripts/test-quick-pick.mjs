#!/usr/bin/env node
/**
 * 主题速选的纯函数测试（2026-11-29 批次 D / 评审 S2）。
 *
 * 为什么要有这道门：速选的核心是「一行 → 一份偏好补丁」的映射，
 * 以及「用户输入 → 候选行」的过滤。这两件事都是纯函数，可以在 Node 里测；
 * 而 UI（遮罩、键盘导航、浮层挂载）依赖真实宿主，只能真机验。
 * 这道门守住纯的那一半，UI 那一半交给 docs/feedback-2026-11-29.md §5 的真机清单。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const code = readFileSync(join(root, 'src', '17-quick-pick.js'), 'utf8');

function grab(name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{[\\s\\S]*?\\n    \\}', 'm');
  const m = re.exec(code);
  if (!m) throw new Error('抽不到函数 ' + name);
  return m[0];
}
const scope = grab('zrPickRows') + '\n' + grab('zrPickFilter') + '\n' + grab('zrPickAction');
const zr = new Function(scope + '\nreturn { zrPickRows, zrPickFilter, zrPickAction };')();

// 假的主题表与词典（速选只用到 THEME_IDS / THEMES / t / ZR_FONT_SCALES）。
const THEMES = {
  zhuoer: { label: '@theme.zhuoer' },
  tide: { label: '@theme.tide' },
};
const THEME_IDS = ['zhuoer', 'tide'];
const ZR_FONT_SCALES = [90, 100, 110, 125, 140];
const t = (k) => (k.startsWith('@') ? k.slice(1) : k);   // 假词典：原样返回键名
const zr2 = new Function('THEMES', 'THEME_IDS', 'ZR_FONT_SCALES', 't', scope +
  '\nreturn { zrPickRows, zrPickFilter, zrPickAction };')(THEMES, THEME_IDS, ZR_FONT_SCALES, t);

// ① 行集合：内置主题 + 自定义主题 + 明暗三态 + 纯配色 + 五档字号
const pref = {
  theme: 'tide',
  mode: 'dark',
  pureColor: false,
  fontScale: 110,
  customThemes: [{ id: 'c1', label: '墨韵宣纸' }],
};
const rows = zr2.zrPickRows(pref);
assert.ok(rows.length >= 2 + 1 + 3 + 1 + 5, '行数应覆盖全部类别，实得 ' + rows.length);
assert.equal(rows.filter((r) => r.kind === 'theme').length, 3, '主题行 = 2 内置 + 1 自定义');
assert.equal(rows.filter((r) => r.kind === 'mode').length, 3, '明暗三态 3 行');
assert.equal(rows.filter((r) => r.kind === 'pureColor').length, 1, '纯配色 1 行');
assert.equal(rows.filter((r) => r.kind === 'fontScale').length, 5, '字号 5 档');

// ② 当前生效项被标记
const tideRow = rows.filter((r) => r.kind === 'theme').find((r) => r.id === 'tide');
assert.equal(tideRow.on, true, '当前主题应标记 on');
const darkRow = rows.filter((r) => r.kind === 'mode').find((r) => r.value === 'dark');
assert.equal(darkRow.on, true, '当前明暗应标记 on');
const fsRow = rows.filter((r) => r.kind === 'fontScale').find((r) => r.value === 110);
assert.equal(fsRow.on, true, '当前字号档应标记 on');
const pureRow = rows.filter((r) => r.kind === 'pureColor')[0];
assert.equal(pureRow.on, false, '纯配色关闭时不应标记 on');
assert.equal(pureRow.value, true, '纯配色行的动作应是「打开」');

// ③ 动作映射：每种行 → 正确的偏好补丁
assert.deepEqual(zr2.zrPickAction({ kind: 'theme', id: 'c1' }), { theme: 'c1' });
assert.deepEqual(zr2.zrPickAction({ kind: 'mode', value: 'light' }), { mode: 'light' });
assert.deepEqual(zr2.zrPickAction({ kind: 'pureColor', value: true }), { pureColor: true });
assert.deepEqual(zr2.zrPickAction({ kind: 'fontScale', value: 125 }), { fontScale: 125 });
assert.equal(zr2.zrPickAction(null), null, '空行不产生动作');
assert.equal(zr2.zrPickAction({ kind: 'unknown' }), null, '未知类型不产生动作');

// ④ 动作不得带回「显示用」字段（label/on/group 是给 UI 用的，不该写进偏好）
const patch = zr2.zrPickAction(rows[0]);
assert.deepEqual(Object.keys(patch), ['theme'], '补丁只该有偏好字段，实得 ' + Object.keys(patch));

// ⑤ 过滤：子序列匹配
const filtered = zr2.zrPickFilter(rows, 'ti');
assert.ok(filtered.length >= 1, '子序列 "ti" 应匹配到 tide');
assert.ok(filtered.every((r) => String(r.label).toLowerCase().includes('t')), '过滤结果都应含该字');
// 顺序敏感：'id' 匹配不到「di」顺序
assert.equal(zr2.zrPickFilter(rows, 'zzz').length, 0, '无匹配应返回空');
assert.equal(zr2.zrPickFilter(rows, '').length, rows.length, '空查询应返回全部');
assert.equal(zr2.zrPickFilter(rows, '  ').length, rows.length, '空白查询应返回全部');
// 大小写不敏感
assert.ok(zr2.zrPickFilter(rows, 'TI').length >= 1, '应大小写不敏感');

// ⑥ 过滤不得改原数组
const before = rows.length;
zr2.zrPickFilter(rows, 'ti');
assert.equal(rows.length, before, '过滤不得改原数组');

// ⑦ 无自定义主题时行集合照常（只有 2 个内置主题行）
const noCustom = zr2.zrPickRows({ theme: 'zhuoer', mode: 'auto', customThemes: [] });
assert.equal(noCustom.filter((r) => r.kind === 'theme').length, 2, '无自定义主题时只有 2 个内置主题行');

// ⑧ pref 缺失 / 脏数据不能炸
const dirty = zr2.zrPickRows({ customThemes: 'not-an-array' });
assert.ok(dirty.length > 0, '脏 customThemes 不该抛');
const empty = zr2.zrPickRows(null);
assert.ok(empty.length > 0, 'null pref 不该抛');

// ⑧e **明暗必须同步给宿主**（2026-11-29 深色态真机验出来的缺陷）。
// 为什么放在这里而不是纯函数测试里：这是「调用点有没有接对通道」的问题，
// 纯函数本身没错（它只产出 { mode: 'dark' }），错在提交时没调 writeHostMode。
// 所以按源码结构断言：提交函数里必须出现 writeHostMode 的调用。
const uiCode = readFileSync(join(root, 'src', '18-quick-pick-ui.js'), 'utf8');
assert.ok(/writeHostMode\s*\(/.test(uiCode),
  '速选提交时必须调用 writeHostMode：明暗是宿主共享的偏好，只写插件本地会出现「插件用 dark token、宿主仍是 light」');
// 并且这个调用要在 `patch.mode` 的判断里（不能无条件调用 —— 切主题时不该碰明暗）
assert.ok(/patch\.mode\s*!==\s*undefined[\s\S]{0,200}writeHostMode/.test(uiCode),
  'writeHostMode 应只在 patch.mode 存在时调用（切主题/字号时不该改动人家的明暗）');

console.log('OK    主题速选：行集合、当前项标记、动作映射、补丁纯净、子序列过滤、大小写、脏数据、明暗同步宿主，断言全过');
