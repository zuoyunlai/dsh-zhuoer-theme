#!/usr/bin/env node
/**
 * 故障语料门：证明「门还是活的」。
 *
 * 为什么需要它：绿色的门只能说明「这次没发现问题」，不能说明「这个门还看得见问题」。
 * 断言可能被改松、选择器可能不再命中、报错可能被吞掉 —— 这些都让门永远绿，而没有东西会告诉你。
 * 做法（借 dsh-claude-style 的 D92 / .github/workflows/faults.yml）：把历史修复中仍可逆转的
 * 缺陷写成文本补丁，在**临时副本**里应用、按需重建、跑指定门，断言它确实变红、
 * 且报错指向这条缺陷（只断言「退出码 1」会被「门因为别的原因红了」骗过去）。
 *
 * 用法：
 *   node scripts/verify-faults.mjs            # 跑全部语料
 *   node scripts/verify-faults.mjs --only id  # 只跑一条
 *
 * 2026-11-30 起**进了 verify:all**：审计 P2-2 指出「证明门还活着」的那道门自己没人跑、
 * 而且跑起来就会红（4 条语料里 2 条已腐化）。一道不自动跑的自检门等于没有。
 * 实测整条 5.7 秒（每条复制一次仓库 + 按需重建），相对 18 秒的常规链可接受。
 *
 * 语料放在 faults/corpus.json（可读可审），脚本只负责执行与判定：
 *   file/find/replace  —— 在副本里把 find 换成 replace（find 必须唯一，否则是语料失效）
 *   build              —— 变异后是否要重跑 build.mjs（改 src 的需要，改产物的不需要）
 *   gate               —— 跑哪个门
 *   expect             —— 报错里必须出现的、这条缺陷特有的片段
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const onlyAt = argv.indexOf('--only');
const only = onlyAt >= 0 ? argv[onlyAt + 1] : '';

// 副本不需要这些东西：临时副本只跑被点名的那一道门，不跑资源/截图/文档门。
// assets 有 3.7 MB 字体与底图，.git 更大 —— 排除它们让每条语料的复制成本降到 1.5 MB 量级。
const SKIP_TOP = new Set(['.git', 'node_modules', 'assets', 'visual', 'docs', '.remember', 'dsh-image-gen']);

const corpus = JSON.parse(readFileSync(join(root, 'faults', 'corpus.json'), 'utf8'));
const faults = (corpus.faults || []).filter((f) => !only || f.id === only);
const minimum = typeof corpus.minimum === 'number' ? corpus.minimum : 1;

let bad = 0;
const fail = (msg) => { console.error('FAIL  ' + msg); bad++; };
const ok = (msg) => console.log('OK    ' + msg);

if (!faults.length) {
  fail(only ? '没有 id 为 ' + only + ' 的语料' : '语料库是空的');
}

// 语料只减不增的护栏：删条目是「让门变绿」最快的捷径，必须挡住。
const total = (corpus.faults || []).length;
if (total < minimum) {
  fail('语料只剩 ' + total + ' 条（下限 ' + minimum + '）——删语料等于把这道门关掉，补回去或改 corpus.json 的 minimum 并说明理由');
}

const seen = new Set();
for (const f of faults) {
  if (!f || !f.id) { fail('有语料缺 id'); continue; }
  if (seen.has(f.id)) fail('语料 id 重复：' + f.id);
  seen.add(f.id);
  for (const key of ['why', 'file', 'find', 'replace', 'gate', 'expect']) {
    if (!f[key]) fail('语料 ' + f.id + ' 缺字段 ' + key);
  }
}
if (bad) { console.error('[verify:faults] 语料本身不合格，未执行'); process.exit(1); }

// 复制副本：排除顶层大目录与图片，保留源码/脚本/契约/配置。
function copyTree(dest) {
  cpSync(root, dest, {
    recursive: true,
    filter: (src) => {
      const rel = relative(root, src);
      if (!rel) return true;
      const top = rel.split(/[\\/]/)[0];
      if (SKIP_TOP.has(top)) return false;
      if (top.startsWith('.tmp-')) return false;
      if (/\.(png|jpe?g|webp|gif)$/i.test(rel)) return false;
      return true;
    },
  });
}

function run(file, args, cwd) {
  return spawnSync(process.execPath, [file].concat(args || []), {
    cwd, encoding: 'utf8', timeout: 180000,
  });
}

for (const f of faults) {
  const work = mkdtempSync(join(tmpdir(), 'zr-fault-' + f.id + '-'));
  try {
    copyTree(work);

    const target = join(work, f.file);
    let text;
    try {
      text = readFileSync(target, 'utf8');
    } catch (e) {
      fail(f.id + '：目标文件读不到 ' + f.file);
      continue;
    }
    const hits = text.split(f.find).length - 1;
    if (hits !== 1) {
      // 这就是「语料腐化」：代码改过了，补丁不再指得准。宁可红，也不许静默跳过。
      fail(f.id + '：find 在 ' + f.file + ' 里出现 ' + hits + ' 次（应为 1）——语料已腐化，按当前代码更新 faults/corpus.json');
      continue;
    }
    writeFileSync(target, text.replace(f.find, f.replace), 'utf8');

    if (f.build) {
      const b = run(join(work, 'build.mjs'), [], work);
      if (b.status !== 0) {
        fail(f.id + '：变异后构建失败（' + ((b.stderr || '').trim().split('\n')[0] || '无输出') + '）——语料本身坏了');
        continue;
      }
    }

    const r = run(join(work, f.gate), [], work);
    const out = (r.stdout || '') + (r.stderr || '');
    if (r.error) { fail(f.id + '：门没跑起来（' + r.error.message + '）'); continue; }
    if (r.status === 0) {
      fail(f.id + '：变异后门仍然是**绿的**——这条语料已经不能让门红，门的断言可能被改松了');
      continue;
    }
    if (!out.includes(f.expect)) {
      // 红了但红错地方：可能门因为缺文件/语法错误退出，这种红不算数。
      fail(f.id + '：门红了，但报错里没有 "' + f.expect + '"（可能是别的原因红的）\n      实际输出：' + out.trim().split('\n').slice(0, 4).join('\n      '));
      continue;
    }
    ok(f.id + '：门按预期变红（' + f.gate.replace('scripts/', '') + ' → ' + f.expect + '）');
  } finally {
    try { rmSync(work, { recursive: true, force: true }); } catch (e) { /* 临时目录删不掉不影响结论 */ }
  }
}

if (bad) {
  console.error('[verify:faults] ' + bad + ' 项不合格');
  process.exit(1);
}
console.log('OK    故障语料 ' + faults.length + ' 条全部让对应门变红（语料库下限 ' + minimum + '）');
