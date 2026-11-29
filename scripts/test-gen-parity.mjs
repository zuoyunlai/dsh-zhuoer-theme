#!/usr/bin/env node
/**
 * 两条 AI 生成路径的等价性测试（2026-11-29，评审 M4 / 架构 R1）。
 *
 * 背景：主题生成有两处入口——
 *   ① `/api/gen-theme`（对话与面板共用）走 `theme-gen.js` 的 generateThemeSpec；
 *   ② 面板还留着一条客户端解析 `extractAiTheme` 的兜底路径。
 * 这两个解析器原来是**分叉**的：提示词互相矛盾（一处「不要输出深色」，一处「必须同时
 * 覆盖浅色与深色」），客户端那份还只读 `obj.light`，深色被整块丢掉。
 * 于是「面板生成的主题」和「对话生成的主题」出来不是一套东西。
 *
 * 这道门钉三件事：
 *   1) 同一份模型输出，两个解析器抽出**同一套锚点**（light 与 dark 都要）；
 *   2) 深色不足 4 个锚点时必须双方一致地「当作没给」；
 *   3) 客户端解析器不再丢掉 dark（回归点）。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseThemeSpec } from '../theme-gen.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'client.js'), 'utf8');

// 客户端解析器在 client.js 里（与线上同一份实现）
const grabFn = (name) => {
  let i = src.indexOf('function ' + name + '(');
  const open = src.indexOf('{', i);
  let depth = 0, j = open, inS = false, esc = false;
  for (; j < src.length; j++) {
    const c = src[j];
    if (inS) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inS = false; continue }
    if (c === '"') { inS = true; continue }
    if (c === '{') depth++
    else if (c === '}') { depth--; if (depth === 0) { j++; break } }
  }
  return src.slice(i, j);
};
// ANCHOR_GROUPS 是 extractAiTheme 的白名单来源，一起抠出来。
// 不能简单地找第一个 `]` —— 数组元素本身是数组，必须做括号配对（并且跳过字符串里的括号）。
const grabArrayLiteral = (name) => {
  const at = src.indexOf('const ' + name + ' = [');
  if (at < 0) throw new Error('找不到 const ' + name);
  const open = src.indexOf('[', at);
  let depth = 0, j = open, q = '';
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue } if (c === q) q = ''; continue }
    if (c === '"' || c === "'" || c === '`') { q = c; continue }
    if (c === '[') depth++;
    else if (c === ']') { depth--; if (depth === 0) { j++; break } }
  }
  return src.slice(open, j);
};
const ANCHOR_GROUPS = new Function('return ' + grabArrayLiteral('ANCHOR_GROUPS') + ';')();
const extractAiTheme = new Function('ANCHOR_GROUPS', grabFn('extractAiTheme') + '\nreturn extractAiTheme;')(ANCHOR_GROUPS);

const A = {
  bg: '--dsw-alias-bg-base',
  ink: '--dsw-alias-label-primary',
  line: '--dsw-alias-border-l1',
  brand: '--dsw-alias-brand-primary',
  accent: '--dsw-alias-trajectory-accent',
  err: '--dsw-alias-state-error-primary',
  warn: '--dsw-alias-state-warn-primary',
  ok: '--dsw-alias-state-success-primary',
};

const withDark = JSON.stringify({
  label: '落日晚砂',
  light: { [A.bg]: '#f6f1ea', [A.ink]: '#2b2118', [A.line]: '#e2d9cd', [A.brand]: '#b4552f', [A.accent]: '#c9662f', [A.err]: '#c0392b', [A.warn]: '#a8651a', [A.ok]: '#3f7d3a' },
  dark: { [A.bg]: '#141010', [A.ink]: '#efe6dc', [A.line]: '#302823', [A.brand]: '#d97757', [A.accent]: '#e08a5f', [A.err]: '#e05a4a', [A.warn]: '#d99a3a', [A.ok]: '#5aa34f' },
  font: { body: '', chat: '__mono__' },
  radiusScale: 0,
});

// 1) 完整输出：两边抽出的 light 与 dark 必须逐键一致
{
  const server = parseThemeSpec(withDark);
  const client = extractAiTheme(withDark);
  assert.ok(server, '服务端解析器应接受这份输出');
  assert.ok(client, '客户端解析器应接受这份输出');
  assert.deepEqual(client.light, server.light, 'light 锚点必须一致');
  assert.deepEqual(client.dark, server.dark, 'dark 锚点必须一致（原来客户端整块丢掉）');
  assert.equal(Object.keys(client.dark).length, 8, '深色 8 个锚点都要在');
  assert.equal(client.label, server.label, 'label 一致');
  assert.equal(client.radiusScale, server.radiusScale, 'radiusScale 一致');
  assert.equal(client.font.chat, server.font.chat, '字体一致');
}

// 2) 带围栏/前后噪音：两边都要能抠出 JSON
{
  const noisy = '好的，这是主题：\n```json\n' + withDark + '\n```\n希望你喜欢。';
  const server = parseThemeSpec(noisy);
  const client = extractAiTheme(noisy);
  assert.ok(server && client, '带围栏时两边都要能解析');
  assert.deepEqual(client.dark, server.dark, '带围栏时 dark 也要一致');
}

// 3) 深色不足 4 个锚点：两边一致地「当作没给」
{
  const partial = JSON.stringify({
    label: '半套深色',
    light: Object.fromEntries(Object.entries(JSON.parse(withDark).light)),
    dark: { [A.bg]: '#101010', [A.ink]: '#eeeeee' },
  });
  const server = parseThemeSpec(partial);
  const client = extractAiTheme(partial);
  assert.ok(server && client, '这套输出两边都该接受');
  assert.deepEqual(server.dark, {}, '服务端：不足 4 个 → 空');
  assert.deepEqual(client.dark, {}, '客户端：不足 4 个 → 空（两边一致）');
}

// 4) 浅色不足 4 个：两边都拒绝
{
  const bad = JSON.stringify({ label: 'x', light: { [A.bg]: '#ffffff' } });
  assert.equal(parseThemeSpec(bad), null, '服务端应拒绝');
  assert.equal(extractAiTheme(bad), null, '客户端应拒绝');
}

// 5) 非法色值被丢弃（两边一致）
{
  const badColor = JSON.stringify({
    label: '带坏色',
    light: Object.fromEntries(Object.entries({ ...JSON.parse(withDark).light, [A.brand]: 'red' })),
  });
  const server = parseThemeSpec(badColor);
  const client = extractAiTheme(badColor);
  assert.equal(server.light[A.brand], undefined, '服务端丢掉非法色值');
  assert.equal(client.light[A.brand], undefined, '客户端丢掉非法色值');
}

console.log('OK    两条生成路径等价：light/dark/font/radiusScale/拒绝条件 共 5 组一致');
