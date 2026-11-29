#!/usr/bin/env node
/**
 * i18n 译文长度风险排查（2026-11-29 补做「8 语译文质量」）。
 *
 * 为什么要有这个：翻译本身对错很难机器判，但**长度**可以量化，而长度正是
 * 非中文语言在中文 UI 里最常见的问题 —— 德语/俄语往往是中文的 2–3 倍，
 * 放进固定宽度的按钮、标签、开关行就会截断或撑破布局。
 *
 * 判据（不做绝对判断，只给风险分级）：
 *   ratio >= 3.0  → HIGH   极可能溢出
 *   2.4 <= ratio  → MED    要人工看一眼
 * 且只报「短中文」的键（zh 长度 <= 8）：长句本来就会换行，短标签没有换行余地。
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['en', 'de', 'es', 'fr', 'ja', 'pt', 'ru', 'zh'];

const dicts = {};
for (const l of LANGS) dicts[l] = JSON.parse(readFileSync(join(root, 'i18n', l + '.json'), 'utf8'));

const zh = dicts.zh;
const keys = Object.keys(zh);

// 只看短标签（长文本会自然换行，不是长度问题）
const SHORT_MAX = 8;
const HIGH = 3.0;
const MED = 2.4;

const report = [];
for (const l of LANGS) {
  if (l === 'zh') continue;
  const d = dicts[l];
  const rows = [];
  for (const k of keys) {
    const z = String(zh[k] ?? '');
    const t = String(d[k] ?? '');
    if (!z || !t) continue;
    // 只对中文短标签判长度（中文 1 字 ≈ 英文 2–3 字符宽）
    if (z.length > SHORT_MAX) continue;
    const ratio = t.length / z.length;
    if (ratio >= MED) rows.push({ key: k, zh: z, tr: t, ratio: +ratio.toFixed(2), level: ratio >= HIGH ? 'HIGH' : 'MED' });
  }
  rows.sort((a, b) => b.ratio - a.ratio);
  report.push({ lang: l, count: rows.length, high: rows.filter((r) => r.level === 'HIGH').length, rows: rows.slice(0, 8) });
}

console.log('=== 短标签译文长度比（相对中文，阈值 ' + MED + ' / ' + HIGH + '）===\n');
let totalHigh = 0;
let totalMed = 0;
for (const r of report) {
  console.log(`[${r.lang}] 超阈值 ${r.count} 条（HIGH ${r.high}）`);
  totalHigh += r.high;
  totalMed += r.count;
  for (const row of r.rows) {
    console.log(`  ${row.level.padEnd(4)} ${row.ratio}x  ${row.key}`);
    console.log(`        zh=${JSON.stringify(row.zh)}`);
    console.log(`        ${r.lang}=${JSON.stringify(row.tr)}`);
  }
  console.log('');
}
console.log(`合计：HIGH ${totalHigh} 条 / 超阈值 ${totalMed} 条`);
