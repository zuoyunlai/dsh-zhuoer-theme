#!/usr/bin/env node
/**
 * 空 catch 审计：扫描 src/ 下所有分片，统计每个文件的空 catch 块数量。
 *
 * 为什么必须有：274 处 catch (e) { /* ignore * / } 里混有关键路径的静默吞错，
 * 排障时「主题不生效但无任何提示」的根因往往在此。
 * 这条门不禁止空 catch（探针/诊断确实该静默），但把数量钉成棘轮——只许降不许升。
 *
 * 判据：
 *   - 匹配 catch (e) {} 或 catch (e) { /* ... * / }（花括号内只有注释或空白）
 *   - 对比 contracts/catch-baseline.json 的基线数
 *   - 任何文件的空 catch 数超过基线 → 红
 *   - 总数下降 → 自动更新基线（棘轮：只升不降的反面 = 只降不升）
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src');
const baselinePath = join(root, 'contracts', 'catch-baseline.json');

// 匹配空 catch：catch (任意标识符) { 仅含空白和/或单行注释 }
// 用逐行扫描而不是正则：注释可能跨行，但本仓的空 catch 都是单行。
function countEmptyCatches(code) {
  let count = 0;
  // 匹配 catch 开头 + 花括号内容
  const re = /catch\s*\(\s*\w*\s*\)\s*\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(code)) !== null) {
    const body = m[1].trim();
    // 空体 或 只有注释（// ... 或 /* ... */）
    if (body === '' || /^\/[/*]/.test(body) && body.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').trim() === '') {
      count++;
    }
  }
  return count;
}

const files = readdirSync(srcDir).filter((f) => f.endsWith('.js')).sort();
const result = {};
let total = 0;
for (const f of files) {
  const code = readFileSync(join(srcDir, f), 'utf8');
  const n = countEmptyCatches(code);
  if (n > 0) {
    result[f] = n;
    total += n;
  }
}

// 读基线
let baseline = {};
try {
  baseline = JSON.parse(readFileSync(baselinePath, 'utf8'));
} catch (e) {
  // 基线不存在：首次运行，写入当前值作为基线
  writeFileSync(baselinePath, JSON.stringify({ total, files: result, note: '棘轮：只许降不许升' }, null, 2) + '\n', 'utf8');
  console.log('OK    catch 审计：首次建基线，共 ' + total + ' 处空 catch');
  process.exit(0);
}

const baseTotal = baseline.total || 0;
// 检查每个文件是否超过基线
let fail = 0;
for (const [f, n] of Object.entries(result)) {
  const base = (baseline.files && baseline.files[f]) || 0;
  if (n > base) {
    fail++;
    console.error('FAIL  ' + f + '：空 catch ' + n + ' 处（基线 ' + base + '），新增 ' + (n - base) + ' 处');
  }
}

if (fail) {
  console.error('FAIL  catch 审计：' + fail + ' 个文件超过基线（总 ' + total + ' vs 基线 ' + baseTotal + '）');
  console.error('      关键路径的空 catch 必须加 report() 或 console.warn；探针/诊断可静默但需注释说明');
  process.exit(1);
}

// 总数下降 → 更新基线（棘轮：只降不升）
if (total < baseTotal) {
  writeFileSync(baselinePath, JSON.stringify({ total, files: result, note: '棘轮：只许降不许升' }, null, 2) + '\n', 'utf8');
  console.log('OK    catch 审计：空 catch 从 ' + baseTotal + ' 降到 ' + total + '，基线已更新');
} else {
  console.log('OK    catch 审计：' + total + ' 处空 catch（基线 ' + baseTotal + '，未增加）');
}
