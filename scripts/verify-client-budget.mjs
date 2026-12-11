#!/usr/bin/env node
/**
 * 客户端产物总体积预算门禁。
 *
 * client.js 被宿主合并进每个页面的 /plugins/??a,b,c，每页都全量下载。
 * 当前 970 KB（剥注释后），gzip 约 160 KB。
 *
 * 本门钉住原文体积上限，防止无意识膨胀。
 * 已完成优化：
 *   - i18n 紧凑格式（省 ~126 KB，0.7.21）
 * 待优化路径：
 *   - 编辑器懒加载（可省 ~80 KB）
 *   - 对话卡片懒加载（可省 ~25 KB）
 * 合计可进一步降到 ~865 KB。
 */
import { statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const clientPath = join(root, 'client.js');
// 棘轮基线：当前 970 KB（剥注释后）。留 8% 余量。
const BUDGET_KB = 1050;

try {
  const stat = statSync(clientPath);
  const sizeKB = Math.round(stat.size / 1024);

  console.log('客户端产物体积：' + sizeKB + ' KB（预算 ' + BUDGET_KB + ' KB）');

  if (sizeKB > BUDGET_KB) {
    console.error('FAIL  client.js 体积 ' + sizeKB + ' KB 超过预算 ' + BUDGET_KB + ' KB');
    console.error('      优化路径：编辑器懒加载 / 对话卡片懒加载');
    process.exit(1);
  }

  console.log('OK    客户端体积在预算内');
} catch (e) {
  console.error('FAIL  体积检查失败：' + (e.message || e));
  process.exit(1);
}
