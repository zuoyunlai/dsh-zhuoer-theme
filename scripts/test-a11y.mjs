#!/usr/bin/env node
/**
 * 可访问性回归门（2026-12-08 反哺报告批 B / D 的落地用例）。
 *
 * 为什么单独一道：这一批改的是**键盘行为与命中区**，它们既不在对比度门（那是纯色值）、
 * 也不在刻度门（那是字号/圆角/间距）的射程里。上一轮的缺口正是这种「语义给了、行为没给」：
 * 胶囊组声明了 role=radio 却不接方向键，速选声明了 aria-modal 却没有 Tab 环与焦点归还 ——
 * 两道门全绿，靠人读代码才发现。
 *
 * 守两层：
 *   ① 行为层：方向键映射是真的纯函数，逐条断言（含环回、Home/End、无选中、空组）；
 *   ② 接线层：函数在 ≠ 用上了。每条都钉「调用点/选择器文本」，删了就红 ——
 *      这是本仓对比度门里「负向自证」那条经验的复用。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const code = readFileSync(join(root, 'client.js'), 'utf8');

function grabFn(name) {
  const i = code.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('client.js 里找不到 function ' + name);
  const open = code.indexOf('{', i);
  let depth = 0, j = open, inS = false, esc = false;
  for (; j < code.length; j++) {
    const c = code[j];
    if (inS) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inS = false; continue; }
    if (c === '"') { inS = true; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { j++; break; } }
  }
  return code.slice(i, j);
}

const zrPillsNextIndex = new Function(grabFn('zrPillsNextIndex') + '\nreturn zrPillsNextIndex;')();

// ① 方向键映射（ARIA APG radio 组约定：右/下 +1、左/上 −1、两端环回、Home/End 到端点）
assert.equal(zrPillsNextIndex('ArrowRight', 0, 3), 1, '右 = 下一个');
assert.equal(zrPillsNextIndex('ArrowDown', 0, 3), 1, '下 = 下一个');
assert.equal(zrPillsNextIndex('ArrowRight', 2, 3), 0, '最后一个再往右应环回第一个');
assert.equal(zrPillsNextIndex('ArrowLeft', 0, 3), 2, '第一个再往左应环回最后一个');
assert.equal(zrPillsNextIndex('ArrowUp', 1, 3), 0, '上 = 上一个');
assert.equal(zrPillsNextIndex('Home', 2, 3), 0, 'Home = 第一个');
assert.equal(zrPillsNextIndex('End', 0, 3), 2, 'End = 最后一个');
assert.equal(zrPillsNextIndex('Enter', 1, 3), null, 'Enter 不是方向键（选中已经生效，不该二次触发）');
assert.equal(zrPillsNextIndex(' ', 1, 3), null, 'Space 归浏览器/按钮本身处理');
assert.equal(zrPillsNextIndex('Tab', 1, 3), null, 'Tab 必须留给 Tab 环，不能被组拦住');
assert.equal(zrPillsNextIndex('ArrowRight', -1, 3), 1, '没有选中项时从第一项起算');
assert.equal(zrPillsNextIndex('ArrowLeft', -1, 3), 2, '没有选中项时往左落在末项');
assert.equal(zrPillsNextIndex('ArrowRight', 0, 0), null, '空组不该算出下标');
assert.equal(zrPillsNextIndex('ArrowRight', 0, 1), 0, '只有一项时环回自己');

// ② 胶囊组真的接了键盘与 roving tabindex（不是只写了个纯函数）
const pills = grabFn('Pills');
assert.ok(/onKeyDown: onKeyDown/.test(pills), 'Pills 没把 onKeyDown 挂到 radiogroup 上：方向键还是不会动');
assert.ok(/zrPillsNextIndex\(ev\.key/.test(pills), 'Pills 没调用 zrPillsNextIndex');
assert.ok(/tabIndex: stop \? 0 : -1/.test(pills), 'Pills 缺 roving tabindex：整组会变成 5 个 Tab 站');
assert.ok(/'aria-checked': on/.test(pills), 'Pills 丢了 aria-checked，屏读不再播报选中项');
assert.ok(!/用 aria-pressed 而不是 role=radio/.test(code),
  '注释还在说「用 aria-pressed 而不是 role=radio」，与实现相反 —— 这类过期注释会骗下一个人');

// ③ 44px 兜底覆盖原生 input（滑杆 / 色板）：只认 button 时这两个控件根本不在射程内
assert.ok(/data-zr-a11y-hit="1"\] input\[type="range"\]/.test(code),
  '44px 兜底没覆盖 input[type=range]：勾上「44px 点击区」后滑杆仍是 16px');
assert.ok(/data-zr-a11y-hit="1"\] input\[type="color"\]/.test(code),
  '44px 兜底没覆盖 input[type=color]：色板仍是 26×22');

// ④ 速选弹层与编辑器共用同一套模态行为（Tab 环 / Esc / 焦点归还），且搜索框有可见焦点
const quickPick = grabFn('QuickPick');
assert.ok(/useModalA11y\(panelRef, closeRef, inputRef\)/.test(quickPick),
  '速选没接 useModalA11y：aria-modal 声明了却没有 Tab 环、关闭后不归还焦点');
assert.ok(/ref: panelRef/.test(quickPick), '速选没把 panelRef 挂到 dialog 上，Tab 环圈不到面板');
assert.ok(/\.zp-pk-in:focus-visible\{outline:2px solid/.test(code),
  '速选搜索框 outline:none 且没有 :focus-visible 替代（WCAG 2.4.7）');

console.log('OK    可访问性回归：方向键映射 14 条 + 接线断言 9 条（Pills / 44px / 速选模态）');
