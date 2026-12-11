#!/usr/bin/env node
/**
 * i18n 体积分析与预算门禁。
 *
 * 当前 05-i18n.js 使用紧凑格式（并行数组），包含 8 种语言 × 552 条翻译。
 * 0.7.21 已从嵌套对象格式（302 KB）优化为紧凑格式（176 KB），省 42%。
 *
 * 本脚本：
 *   1. 统计 i18n 文件体积与条数
 *   2. 对比预算（当前 200 KB）
 *
 * 未来优化路径（如仍需进一步压缩）：
 *   - 拆成 locale/zh.js、locale/en.js 等 8 个文件
 *   - 构建时按宿主语言只拼入当前语言 + 英文兜底
 */
import { readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const i18nPath = join(root, 'src', '05-i18n.js');
// 棘轮基线：紧凑格式后 176 KB。留 14% 余量。
const BUDGET_KB = 200;

try {
  const stat = statSync(i18nPath);
  const sizeKB = Math.round(stat.size / 1024);
  const code = readFileSync(i18nPath, 'utf8');
  const lines = code.split('\n').length;

  // 统计语言数（已知 8 种：zh/en/ja/es/fr/de/ru/pt）
  const langCount = 8;

  // 统计翻译条数：紧凑格式用 I18N_KEYS 数组存键，数数组元素
  const keysMatch = code.match(/const I18N_KEYS\s*=\s*\[([^\]]+)\]/);
  let entryCount = 0;
  if (keysMatch) {
    // 数逗号分隔的元素（粗略：逗号数 + 1）
    entryCount = (keysMatch[1].match(/,/g) || []).length + 1;
  } else {
    // 兜底：旧格式用键值对
    const entryMatches = code.match(/^\s*['"][\w.]+['"]\s*:/gm) || [];
    entryCount = Math.round(entryMatches.length / langCount);
  }

  console.log('i18n 体积分析：');
  console.log('  文件：src/05-i18n.js');
  console.log('  体积：' + sizeKB + ' KB（预算 ' + BUDGET_KB + ' KB）');
  console.log('  行数：' + lines);
  console.log('  语言：' + langCount + ' 种');
  console.log('  条目：~' + entryCount + ' 条/语言');

  if (sizeKB > BUDGET_KB) {
    console.error('FAIL  i18n 体积 ' + sizeKB + ' KB 超过预算 ' + BUDGET_KB + ' KB');
    console.error('      优化路径：按语言拆包，构建时只拼入当前语言 + 英文兜底');
    process.exit(1);
  }

  console.log('  已完成优化：紧凑格式（并行数组）省 42%（0.7.21）');
  console.log('OK    i18n 体积在预算内');
} catch (e) {
  console.error('FAIL  i18n 分析失败：' + (e.message || e));
  process.exit(1);
}
