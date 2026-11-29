#!/usr/bin/env node
/**
 * 字号并轨的纯函数测试（2026-11-29 真机 P1）。
 *
 * 为什么要有这道门：真机量到插件与宿主**各有一套字号真源**，同屏出现多套正文尺寸：
 *   - 宿主：ThemeSnapshot.fontSizes{text,code,terminal}，由 presenter 写 body 行内样式；
 *   - 插件：`:root{--dsh-content-font-size:14×k}`（被 body 行内样式压住 → **完全无效**）
 *           + markdown token 里冻着 `calc(14px - 14px)`（宿主改 delta 时不跟随）。
 * 这些都是纯函数能判的事，所以抽出来单独钉住。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const code = readFileSync(join(root, 'src', '16-font-scale.js'), 'utf8');

// 从源里抽出纯函数（它们不碰 DOM，可以直接 eval）。
// 为什么用这种取法：src/16-font-scale.js 是 build 前的分片，里面还有注释与常量，
// 抽函数体比导出一个额外的入口文件更省事，且不改变产物结构。
function grab(name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{[\\s\\S]*?\\n    \\}', 'm');
  const m = re.exec(code);
  if (!m) throw new Error('抽不到函数 ' + name);
  return m[0];
}

// 需要的依赖：ZR_FONT_ROLES / ZR_FONT_SPECS / ZR_FONT_DEFAULTS / ZR_FONT_BASE / ZR_FONT_SCALES
const consts = code.slice(0, code.indexOf('function zrHostFontSizes'))
  .replace(/^\s*\/\/.*$/gm, '')
  .replace(/^\s*\/\*[\s\S]*?\*\//gm, '');
const scope = consts + '\n' + grab('zrHostFontSizes') + '\n' + grab('zrHostFontsKnown') +
  '\n' + grab('zrScaleFontSizes') + '\n' + grab('zrUnfreezeFontDelta') + '\n' + grab('zrUnfreezeFontTokens');
const zr = new Function(scope + '\nreturn { zrHostFontSizes, zrHostFontsKnown, zrScaleFontSizes, zrUnfreezeFontDelta, zrUnfreezeFontTokens, ZR_FONT_ROLES, ZR_FONT_SPECS, ZR_FONT_DEFAULTS, ZR_FONT_SCALES };')();

// ① 宿主字号读不到时的兜底：必须是宿主自己的默认值，不是插件拍的值
const noneTheme = zr.zrHostFontSizes(null);
assert.deepEqual(noneTheme, { text: 14, code: 11, terminal: 13 }, '读不到宿主字号时退回宿主默认值');
const emptyTheme = zr.zrHostFontSizes({ getTheme: () => ({}) });
assert.deepEqual(emptyTheme, { text: 14, code: 11, terminal: 13 }, '宿主快照没有 fontSizes 时退回默认值');

// ①b **必须能区分「读到了默认值」与「读不到」**（2026-11-29 追问核查后补的真缺陷）。
// 为什么：兜底默认值拿去做「还原」等于覆盖用户设置 —— 用户设 16px、插件读不到快照、
// 插件写 14px，用户的设置就没了。所以调用方要能问「这个值可信吗」。
assert.equal(zr.zrHostFontsKnown(null), false, 'theme 为 null 时必须报告「读不到」');
assert.equal(zr.zrHostFontsKnown({ getTheme: () => ({}) }), false, '快照没有 fontSizes 时报告「读不到」');
assert.equal(zr.zrHostFontsKnown({ getTheme: () => ({ fontSizes: { text: 99, code: 11, terminal: 13 } }) }), false,
  '三角色里有一个越界 → 整体判为「读不到」（不能拿半份可疑数据去写）');
assert.equal(zr.zrHostFontsKnown({ getTheme: () => ({ fontSizes: { text: 16, code: 13, terminal: 15 } }) }), true,
  '三角色全在范围内 → 报告「读到了」');
assert.equal(zr.zrHostFontsKnown({ getTheme: () => ({ fontSizes: { text: 14, code: 11, terminal: 13 } }) }), true,
  '读到的正好等于默认值也要报告「读到了」（这是真值，不是兜底）');
// 兜底值与真值可能相同，所以「值」不能代替「可信度」判断 —— 这条断言就是钉这个。
{
  const t = { getTheme: () => ({}) };
  assert.deepEqual(zr.zrHostFontSizes(t), { text: 14, code: 11, terminal: 13 },
    '读不到时值等于默认');
  assert.equal(zr.zrHostFontsKnown(t), false,
    '但可信度必须是 false —— 否则调用方会用默认值覆盖用户设置');
}
// 越界值也要退回（宿主自己会拦，不能让它进我们的计算）
const badTheme = zr.zrHostFontSizes({ getTheme: () => ({ fontSizes: { text: 99, code: 5, terminal: 13 } }) });
assert.deepEqual(badTheme, { text: 14, code: 11, terminal: 13 }, '宿主给的越界字号要退回默认值');

// ② 读宿主真实值
const realTheme = zr.zrHostFontSizes({ getTheme: () => ({ fontSizes: { text: 16, code: 12, terminal: 15 } }) });
assert.deepEqual(realTheme, { text: 16, code: 12, terminal: 15 }, '应原样读出宿主的三角色字号');

// ③ 缩放：100% 必须**完全等于宿主原值**（这是「不接管」的判据）
const s100 = zr.zrScaleFontSizes(realTheme, 100);
assert.deepEqual(s100, { text: 16, code: 12, terminal: 15 }, '100% 必须等于宿主原值');
assert.deepEqual(s100, realTheme, '100% 档不应改动宿主的任何字号');

// ④ 各档倍率
assert.deepEqual(zr.zrScaleFontSizes({ text: 14, code: 11, terminal: 13 }, 90), { text: 13, code: 10, terminal: 12 }, '90% 档');
assert.deepEqual(zr.zrScaleFontSizes({ text: 14, code: 11, terminal: 13 }, 110), { text: 15, code: 12, terminal: 14 }, '110% 档');
assert.deepEqual(zr.zrScaleFontSizes({ text: 14, code: 11, terminal: 13 }, 125), { text: 18, code: 14, terminal: 16 }, '125% 档');
assert.deepEqual(zr.zrScaleFontSizes({ text: 14, code: 11, terminal: 13 }, 140), { text: 20, code: 15, terminal: 18 }, '140% 档');

// ⑤ 必须夹在宿主允许的范围内（宿主 text 是 10–22，code 是 10–16）
assert.deepEqual(zr.zrScaleFontSizes({ text: 22, code: 16, terminal: 20 }, 140), { text: 22, code: 16, terminal: 20 }, '宿主已在上限时不得越界');
assert.deepEqual(zr.zrScaleFontSizes({ text: 10, code: 10, terminal: 10 }, 90), { text: 10, code: 10, terminal: 10 }, '宿主已在下限时不得越界');
// 真机场景：宿主 16px + 插件 125% = 20px（宿主上限 22 内）
assert.deepEqual(zr.zrScaleFontSizes({ text: 16, code: 12, terminal: 15 }, 125), { text: 20, code: 15, terminal: 19 }, '宿主 16px + 125%');

// ⑥ 倍率非法时的兜底：当成 100%
assert.deepEqual(zr.zrScaleFontSizes(realTheme, 0), realTheme, '倍率 0 视为 100%');
assert.deepEqual(zr.zrScaleFontSizes(realTheme, 'x'), realTheme, '非数字倍率视为 100%');

// ⑦ 档位表必须与面板里的五档一致（面板在 22-editor.js 里写死了同样的表）
assert.deepEqual(zr.ZR_FONT_SCALES, [90, 100, 110, 125, 140], '五档倍率表');

// ⑧ 宿主规格必须与 app.asar 取证一致（改了要同步宿主）
assert.equal(zr.ZR_FONT_SPECS.text.variable, '--dsh-content-font-size');
assert.equal(zr.ZR_FONT_SPECS.code.variable, '--dsh-code-font-size');
assert.equal(zr.ZR_FONT_SPECS.terminal.variable, '--dsh-terminal-font-size');
assert.deepEqual([zr.ZR_FONT_SPECS.text.min, zr.ZR_FONT_SPECS.text.max], [10, 22]);
assert.deepEqual([zr.ZR_FONT_SPECS.code.min, zr.ZR_FONT_SPECS.code.max], [10, 16]);
assert.deepEqual([zr.ZR_FONT_SPECS.terminal.min, zr.ZR_FONT_SPECS.terminal.max], [10, 20]);

// ---- 解冻：themes.mjs 的冻结副本必须还原成宿主的 var() 形式 ----
// 真机 E5：宿主改字号时插件的 markdown 不动，根因就是 token 里冻着 `calc(14px - 14px)`。
// 下面逐条比对 themes.mjs 里的**真实**形态与宿主的**真实**定义（app.asar 取证）。

// ⑧a 正文 base：themes.mjs 冻结形态 → 宿主形态
const mdBase = zr.zrUnfreezeFontDelta('14px / calc(24px + calc(14px - 14px)) "DM Sans", sans-serif');
assert.equal(mdBase, 'var(--dsh-content-font-size,14px) / calc(24px + var(--dsh-content-font-delta)) "DM Sans", sans-serif',
  'markdown base 应还原成宿主的 var() 形式');

// ⑧b 一级标题：themes.mjs 冻结形态 → 宿主形态
const mdH1 = zr.zrUnfreezeFontDelta('700 calc(21px + calc(14px - 14px)) / calc(30px + calc(14px - 14px)) "DM Sans", sans-serif');
assert.equal(mdH1, '700 calc(21px + var(--dsh-content-font-delta)) / calc(30px + var(--dsh-content-font-delta)) "DM Sans", sans-serif',
  'markdown h1 应还原成宿主的 var() 形式');

// ⑧c 次级字号（表格用）：themes.mjs 冻结形态 → 宿主形态
const mdTable = zr.zrUnfreezeFontDelta('min(calc(14px - 1px), max(13px, calc(14px - 2px)))/calc(22px + calc(min(calc(14px - 1px), max(13px, calc(14px - 2px))) - 13px)) "DM Sans", sans-serif');
assert.equal(mdTable, 'var(--dsh-content-font-size-secondary,13px)/calc(22px + var(--dsh-content-font-delta-secondary,0px)) "DM Sans", sans-serif',
  'markdown table 应还原成宿主的 var() 形式');

// ⑧d 不能误伤：不含 delta 的字面量（12px/20px 这种）必须原样不动
assert.equal(zr.zrUnfreezeFontDelta('12px/20px "DM Sans", sans-serif'), '12px/20px "DM Sans", sans-serif',
  '不含 delta 的 markdown 字号不应被改动');
assert.equal(zr.zrUnfreezeFontDelta(''), '', '空串应原样返回');

// ⑧e 只动 markdown 家族：别的 token 一个字都不许改
const tokSet = {
  '--dsw-font-markdown-base': '14px / calc(24px + calc(14px - 14px)) "DM Sans"',
  '--dsw-font-markdown-base-font-family': '"DM Sans", sans-serif',
  '--dsw-font-xxxs-11': '11px/14px "DM Sans"',
  '--dsw-font-s-14': '14px/20px "DM Sans"',
  '--dsw-alias-bg-base': '#f4f1ec',
};
const out = zr.zrUnfreezeFontTokens(tokSet);
assert.ok(/var\(--dsh-content-font-size/.test(out['--dsw-font-markdown-base']), 'markdown base 应被解冻');
assert.equal(out['--dsw-font-markdown-base-font-family'], '"DM Sans", sans-serif', 'font-family 不该动');
assert.equal(out['--dsw-font-xxxs-11'], '11px/14px "DM Sans"', '非 markdown 的字号不该动');
assert.equal(out['--dsw-font-s-14'], '14px/20px "DM Sans"', '非 markdown 的字号不该动');
assert.equal(out['--dsw-alias-bg-base'], '#f4f1ec', '非字体 token 不该动');

// ⑧f 幂等：解冻过一次的值再解冻不能变形（apply 会被反复调用）
const once = zr.zrUnfreezeFontDelta('14px / calc(24px + calc(14px - 14px)) "DM Sans"');
assert.equal(zr.zrUnfreezeFontDelta(once), once, '解冻必须幂等（apply 会反复跑）');

console.log('OK    字号并轨：宿主三角色真源、100% 不接管、各档倍率、越界夹取、档位表一致、markdown 解冻与幂等，断言全过');
