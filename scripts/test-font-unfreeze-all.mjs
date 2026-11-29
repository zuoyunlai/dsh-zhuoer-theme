#!/usr/bin/env node
/**
 * markdown 字体 token 的**全量**解冻核对（2026-11-29 真机 P1 / E5）。
 *
 * 为什么要有这道门（它和 test-font-scale.mjs 的分工）：
 *   test-font-scale.mjs 验的是**规则本身**（给定一个样例字符串，解冻成什么样）；
 *   这道门验的是**全部真实数据**（themes.mjs 里 12 套主题 × 两态的每个 markdown 字体 token）。
 * 只有后者能挡住「规则对样例成立、对真实数据不成立」——比如某种形态没被覆盖，
 * 或者替换把括号配对搞坏了（实测过一次：先换 min(...) 会让外层 calc 少一个左括号）。
 *
 * 判据（每条都对应一个真机现象）：
 *   ① 不能残留冻结形式 calc(14px - 14px) —— 它恒等于 0，正是「宿主改字号插件不动」的根因；
 *   ② 括号必须配对 —— 不配对的声明会被浏览器整条丢弃（静默失效）；
 *   ③ 不能残留孤立的字面 14px —— 那是本该换成 var(--dsh-content-font-size,14px) 的主字号；
 *   ④ 除小字号族外必须引用宿主变量 —— 证明它真的挂上了宿主的字号链。
 *
 * 小字号族（markdown-small / -small-strong / -small-italic / -small-strong-italic）除外：
 * 宿主自己的定义（app.asar 取证）就是字面量 12px/20px，不引用任何宿主变量 ——
 * 插件与宿主一致才是对的。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const code = readFileSync(join(root, 'src', '16-font-scale.js'), 'utf8');
const { THEMES } = await import(new URL('../themes.mjs', import.meta.url).href);

// 从源里抽出纯函数（不导出一个额外入口，免得改产物结构）。
function grab(name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{[\\s\\S]*?\\n    \\}', 'm');
  const m = re.exec(code);
  if (!m) throw new Error('抽不到函数 ' + name);
  return m[0];
}
const consts = code.slice(0, code.indexOf('function zrHostFontSizes'))
  .replace(/^\s*\/\/.*$/gm, '')
  .replace(/^\s*\/\*[\s\S]*?\*\//gm, '');
const fn = new Function(consts + grab('zrUnfreezeFontDelta') + grab('zrUnfreezeFontTokens') +
  '\nreturn { zrUnfreezeFontDelta, zrUnfreezeFontTokens };')();

// 收集所有主题里的 markdown 字体 token（同名 token 取第一次出现的值）。
const vals = new Map();
for (const id of Object.keys(THEMES)) {
  for (const scheme of ['dark', 'light']) {
    const t = THEMES[id][scheme] || {};
    for (const k of Object.keys(t)) {
      if (!/^--dsw-font-markdown/.test(k)) continue;
      if (!vals.has(k)) vals.set(k, t[k]);
    }
  }
}
assert.ok(vals.size >= 10, 'themes.mjs 里应该有十来个 markdown 字体 token，实得 ' + vals.size);

const fails = [];
let checked = 0;
for (const [k, v] of vals) {
  if (/-font-family$/.test(k)) continue;      // 只有字体族，没有字号
  const out = fn.zrUnfreezeFontDelta(v);
  checked++;
  if (/calc\(14px - 14px\)/.test(out)) {
    fails.push(k + '：仍有冻结形式 calc(14px - 14px) —— 该 token 不跟随宿主字号');
    continue;
  }
  const open = (out.match(/\(/g) || []).length;
  const close = (out.match(/\)/g) || []).length;
  if (open !== close) {
    fails.push(k + '：括号不配对（' + open + ' vs ' + close + '）—— 这条声明会被浏览器整条丢弃');
    continue;
  }
  if (/(^|[\s\/])14px(?=[\s\/]|$)/.test(out)) {
    fails.push(k + '：残留孤立的字面 14px —— 主字号没换成 var(--dsh-content-font-size,14px)');
    continue;
  }
  // 小字号族在宿主那边本来就是字面量，不要求引用宿主变量。
  const isSmallFamily = /markdown-small/.test(k);
  if (!isSmallFamily && !/var\(--dsh-/.test(out)) {
    fails.push(k + '：没引用任何宿主字号变量 —— 挂不上宿主的字号链');
    continue;
  }
  // 次级 delta 必须真的引用宿主的 secondary delta 变量。
  // 为什么单独判：破坏掉「表格族整段匹配」之后，输出是
  //   calc(22px + calc(var(--dsh-content-font-size-secondary,13px) - 13px))
  // **括号仍然配对**（4 vs 4），所以括号判据抓不到它 —— 但它是错的：
  // 语义上应该是 var(--dsh-content-font-delta-secondary,0px)，
  // 宿主改字号时前者不跟随、后者跟随。
  // 也就是说：数学上等价 ≠ 挂在宿主的字号链上。
  if (/markdown-table/.test(k) && !/var\(--dsh-content-font-delta-secondary/.test(out)) {
    fails.push(k + '：次级 delta 没引用 var(--dsh-content-font-delta-secondary) —— '
      + '虽然括号配对、数学等价，但没挂在宿主字号链上，宿主改字号时不跟随');
  }
}

if (fails.length) {
  console.error('[test:font-unfreeze-all] 失败');
  for (const f of fails) console.error('  - ' + f);
  process.exit(1);
}
console.log('OK    markdown 解冻全量核对：' + checked + ' 个真实 token，冻结形式 / 括号配对 / 孤立字面量 / 宿主引用 四项判据全过');
