#!/usr/bin/env node
/**
 * 排查「会撑破布局」的 CSS 组合（2026-11-29 补做「8 语译文质量」的长度维度）。
 *
 * 为什么只查这一种组合：
 *   - `white-space:nowrap` + `overflow:hidden`（多半还带 ellipsis）= 会截断但**不会撑破**，可接受；
 *   - `white-space:nowrap` + 没有 overflow 处理 = 内容比容器长时**溢出/撑破**，这才是布局问题；
 *   - 有 `flex-wrap` 的父容器会把子元素挪到下一行，也不算撑破。
 *
 * 产出：列出所有 nowrap 但没 overflow 的规则，供人工核对它们是否真会在长译文下出问题。
 */
import { readFileSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src');
const files = readdirSync(srcDir).filter((f) => f.endsWith('.js')).sort();

// CSS 在源码里是字符串数组，一条规则常被拆成多行、多个字符串字面量。
// 所以先把每个分片里所有单引号/双引号/反引号字符串抽出来拼成一条长文本，
// 再按 '}' 切成规则块 —— 这样跨行的规则不会漏。
function extractCss(src) {
  const out = [];
  const re = /'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
  let m;
  while ((m = re.exec(src))) {
    const s = m[1] ?? m[2] ?? m[3] ?? '';
    // 只留看着像 CSS 的片段，避免把 JS 代码混进来
    if (/[{};]|:\s*[a-z-]|^\./.test(s)) out.push(s);
  }
  return out.join('');
}

const risky = [];
const safe = [];

// 已登记为安全的「nowrap 无 overflow」规则（每条写明为什么安全）。
// 登记不是免死金牌：将来若父容器改了（去掉 flex-wrap），这里也要跟着失效重判。
const KNOWN_SAFE = [
  {
    sel: '.zp-lbl',
    why: '父级 .zp-row 有 flex-wrap；标签靠 min-width 撑开、控件被挤到下一行，不撑破',
  },
  {
    sel: '.zp-recipe-nm',
    why: '祖父级 .zp-recipes 有 flex-wrap；单张配方卡片变宽后会整张换行，不撑破容器',
  },
];
for (const f of files) {
  const raw = readFileSync(join(srcDir, f), 'utf8');
  const css = extractCss(raw);
  const rules = css.split('}');
  for (const r of rules) {
    const i = r.indexOf('{');
    if (i < 0) continue;
    const sel = r.slice(0, i).trim();
    const body = r.slice(i + 1);
    if (!/^[.\#[a-z*]/i.test(sel) || sel.length > 120) continue;
    if (!/white-space:\s*nowrap/.test(body)) continue;
    const hasOverflow = /overflow(-x)?:\s*(hidden|clip|auto|scroll)/.test(body);
    const hasEllipsis = /text-overflow:\s*ellipsis/.test(body);
    const rec = { file: f, sel: sel.replace(/\s+/g, ' ').slice(0, 70), body: body.replace(/\s+/g, ' ').slice(0, 100) };
    if (hasOverflow || hasEllipsis) safe.push(rec);
    else risky.push(rec);
  }
}

console.log('=== nowrap 但**无** overflow 处理（长译文可能撑破）===');
if (!risky.length) console.log('  （无）');
for (const r of risky) {
  const wl = KNOWN_SAFE.find((x) => x.sel === r.sel);
  console.log(`  ${r.file}  ${r.sel}${wl ? '   [已登记：' + wl.why + ']' : '   ← 未登记'}`);
  console.log(`      ${r.body}`);
}
console.log('');
console.log('=== nowrap + overflow/ellipsis（会截断但不撑破，可接受）===');
console.log(`  共 ${safe.length} 条`);
for (const r of safe.slice(0, 6)) console.log(`  ${r.file}  ${r.sel}`);
if (safe.length > 6) console.log(`  …另有 ${safe.length - 6} 条`);
console.log('');

// 门禁：未登记的「nowrap 无 overflow」必须为 0。
// 为什么这样判：这类规则本身不是 bug —— 父容器有 flex-wrap 时内容会换行而不是撑破。
// 但「父容器会不会换行」是跨规则判断，静态扫不出来，所以用**登记制**：
// 每条已知安全的都写清为什么安全；将来新增一条没登记的，说明作者可能没考虑过长译文，
// 这时判红让人去看一眼，比默默放过好。
const unregistered = risky.filter((r) => !KNOWN_SAFE.some((x) => x.sel === r.sel));
console.log(`合计：nowrap 无 overflow ${risky.length} 条（已登记 ${risky.length - unregistered.length}，未登记 ${unregistered.length}）/ 安全 ${safe.length} 条`);
if (unregistered.length) {
  console.error('');
  console.error('FAIL  有 ' + unregistered.length + ' 条未登记的 nowrap-无-overflow 规则。');
  console.error('      确认它们在最长译文（德语/西语/法语 可达中文的 4–5 倍）下不会撑破布局；');
  console.error('      确认安全就加进本脚本的 KNOWN_SAFE 并写清理由。');
  process.exit(1);
}
console.log('PASS  所有 nowrap-无-overflow 规则都已登记理由');
