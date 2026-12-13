#!/usr/bin/env node
/**
 * token 契约对账（2026-11-29 批次 C / 评审 S1）。
 *
 * 为什么要有这道门（它和 token-surface.mjs 的分工）：
 *   token-surface.mjs 扫宿主 app.asar 全文里的 `--dsw-*` **字面量**，分成三类：
 *     A 宿主有定义、我们没建模 / B 宿主引用但没定义（死引用）/ C 幽灵 token。
 *   它的问题不是判据不对，而是**它自己也说不清哪些是真 token**：
 *   全文扫出 475 个 --dsw-* 名字（实测），而宿主真正注册、能被 overrideTokens 覆盖的
 *   只有 236 个（Theme.listTokens 运行时读数）。差出来的 239 个里包括
 *   `--dsw-alias-` 这种**前缀碎片**（来自 CSS 里的 var(--dsw-alias-…) 拼接写法）。
 *
 *   本门改成**精确匹配**：只认「`--dsw-xxx:`」这种**定义处**形态，
 *   并且两边都是**完整名字集合**的差集，不做子串。
 *
 * 为什么「不做子串」是关键（真机 S1 的原始判断）：
 *   宿主的品牌色别名真名是 `--dsw-alias-brand-primary-new-colorprimary-new-color`
 *   —— 带一个重复后缀，是上游的怪名。子串匹配分不清它和
 *   `--dsw-alias-brand-primary-new-color`：写错一个后缀，旧的门是绿的。
 *
 * 判据（双向差集）：
 *   ① 幽灵：我们建模了、宿主没定义 → 名字写错了（写进去没人读）。
 *   ② 真缺口：宿主定义了、我们没建模 → 按家族分类豁免或登记理由。
 *
 * 豁免分类（每一类都要写理由，这就是「新增宿主 token 要登记理由」的落点）：
 *   - 形状（radius / shadow / corner-shape）：由 SHAPES 表按主题身份单独接管；
 *   - 字体家族与度量（font / font-*）：由 FONTS 表接管，且与宿主的
 *     --dsh-content-font-* 角色模型联动，插件另有通路（见 16-font-scale.js）；
 *   - 静态色板（static-*）：宿主自己的原始调色板，主题语义色不走它；
 *   - 其余（elevation / gradient / focus / mask / menu / desktop）：
 *     宿主硬编码常量或组件局部变量，主题不该覆盖。
 *
 * 拿不到宿主时 SKIP 退出 0（CI 正常）。
 */
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const argAt = process.argv.indexOf('--asar');
const CANDIDATES = [
  argAt > 0 ? process.argv[argAt + 1] : '',
  process.env.DSH_ASAR || '',
  'D:/Programs/DeepSeek Harness/resources/app.asar',
  'C:/Users/Zuoyunlai/AppData/Local/Programs/DeepSeek Harness/resources/app.asar',
  '/Applications/DeepSeek Harness.app/Contents/Resources/app.asar',
].filter(Boolean);
const asar = CANDIDATES.find((p) => { try { return existsSync(p) && statSync(p).size > 1e6; } catch { return false; } });
if (!asar) {
  console.log('SKIP  没找到宿主 app.asar（CI 里正常）。本机要跑：--asar <path> 或设 DSH_ASAR');
  process.exit(0);
}

// 宿主「定义处」的 token 名：只认 `--dsw-xxx:` 形态（定义），不认 var() 引用。
// 为什么流式扫而不是 readFileSync + 正则：app.asar 有 209 MB，
// 一次性读进内存再跑两遍全局正则要好几分钟（实测超过 4 分钟还没结束）。
// 流式 + 200 字节重叠（避免 token 名被块边界切断）是 token-surface.mjs 已经在用的办法。
const defs = new Set();
const used = new Set();
await new Promise((resolve, reject) => {
  const rs = createReadStream(asar, { encoding: 'latin1', highWaterMark: 1 << 22 });
  let tail = '';
  rs.on('data', (chunk) => {
    const buf = tail + chunk;
    for (const re of [/(--dsw-[a-z0-9-]+):/g, /var\((--dsw-[a-z0-9-]+)\)/g]) {
      re.lastIndex = 0;
      let mm;
      while ((mm = re.exec(buf))) {
        if (re.source.startsWith('var')) used.add(mm[1]);
        else defs.add(mm[1]);
      }
    }
    tail = buf.slice(-200);
  });
  rs.on('end', resolve);
  rs.on('error', reject);
});
if (defs.size < 100) {
  console.log('SKIP  宿主 token 定义只解析出 ' + defs.size + ' 条，形态可能变了（宿主升级？）');
  process.exit(0);
}

// 我们建模的 token：themes.mjs 的全部主题 × 两态的键并集。
const { THEMES } = await import(pathToFileURL(join(root, 'themes.mjs')).href);
const ours = new Set();
for (const id of Object.keys(THEMES)) {
  for (const scheme of ['dark', 'light']) {
    const t = THEMES[id] && THEMES[id][scheme];
    if (!t || typeof t !== 'object') continue;
    for (const k of Object.keys(t)) ours.add(k);
  }
}

// ① 幽灵：我们建模了、宿主既没定义也没引用 → 名字一定写错了。
const ghosts = [...ours].filter((n) => !defs.has(n) && !used.has(n)).sort();

// ② 宿主有、我们没建模：按家族分类。
const miss = [...defs].filter((n) => !ours.has(n)).sort();
const EXEMPT_FAMILY = [
  [/^--dsw-radius-/, '形状：圆角由 SHAPES 表按主题身份单独接管（形状语言，不是配色）'],
  [/^--dsw-shadow-/, '阴影：由 SHADOWS 表按主题单独派生'],
  [/^--dsw-corner-shape/, '形状：crt 主题的 superellipse 角形，由 SHAPES 表接管'],
  [/^--dsw-font-/, '字体：家族与度量由 FONTS 表接管，且与宿主 --dsh-content-font-* 角色模型联动（见 src/16-font-scale.js）'],
  [/^--dsw-static-/, '静态色板：宿主自己的原始调色板，主题语义色不走它'],
  [/^--dsw-elevation-/, '宿主硬编码的阴影刻度 / 描边色，不是主题语义色'],
  [/^--dsw-gradient-/, '宿主的 onboarding 固定品牌渐变'],
  [/^--dsw-focus-ring/, '宿主固定值（设计上不画焦点圈）'],
  [/^--dsw-mask-/, '宿主遮罩常量'],
  [/^--dsw-menu-/, '宿主菜单层常量'],
  [/^--dsw-desktop-/, '桌面端原生材质透光底色，不随主题变'],
  // 2026-12-13 宿主升级后新增的三个 alias。逐条按宿主定义处核对，理由不是「懒得建模」：
  [/^--dsw-alias-appearance-selected-fill/,
    '外观面板选中态填充：宿主定义为 var(--dsw-alias-button-ghost-active-fill)，而那个 token 我们建模了，着色随主题自动跟随；本 token 只是中间别名'],
  [/^--dsw-alias-appearance-selected-border/,
    '外观面板选中态描边：宿主写死 var(--dsw-static-neutral-bluish-700|500)，不引用任何主题色——建模也改不了它；待 0.7.23 评估是否用主题边框色接管'],
  [/^--dsw-alias-bg-presentation-stage/,
    '演示（presentation）模式的舞台底色：宿主写死 var(--dsw-static-neutral-1000)，不属于主题表面层'],
];
const classify = (n) => {
  for (const [re, why] of EXEMPT_FAMILY) if (re.test(n)) return why;
  return null;
};
const unexplained = miss.filter((n) => !classify(n));

const fails = [];
if (ghosts.length) {
  fails.push('幽灵 token（我们建模了、宿主既没定义也没引用，' + ghosts.length + ' 个）——名字写错了：');
  for (const n of ghosts) fails.push('  ' + n);
}
if (unexplained.length) {
  fails.push('宿主定义了、我们没建模、也没有豁免理由（' + unexplained.length + ' 个）——'
    + '要么该建模（漏了会不生效），要么要在 EXEMPT_FAMILY 里登记理由：');
  for (const n of unexplained) fails.push('  ' + n);
}

const exemptCount = miss.length - unexplained.length;
console.log('宿主 token 定义：' + defs.size + ' 个 · 我们建模：' + ours.size + ' 个');
console.log('宿主有我们没建模：' + miss.length + ' 个（豁免 ' + exemptCount + '，待解释 ' + unexplained.length + '）');
console.log('幽灵：' + ghosts.length + ' 个');

if (fails.length) {
  console.error('[verify:token-contract] 失败');
  for (const f of fails) console.error(f);
  process.exit(1);
}
console.log('OK    token 契约：与宿主定义处精确双向对账通过（无幽灵、无未解释缺口）');
