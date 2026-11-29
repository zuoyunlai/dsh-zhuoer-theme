/**
 * 扫描器 helpers：给「断言某物不存在 / 不超过 N」的门补一个**正对照**。
 *
 * 为什么需要（借 dsh-wallpaper-engine 的 `readability-floors.mjs`）：
 * 这类门的空结果是**合法的绿**——「0 处小数描边」「0 处全局键」「!important 不超过基线」，
 * 全是「扫不到就该绿」的判据。于是它分不清两种情形：
 *   ① 代码里真的没有 → 应该绿；
 *   ② 扫描器坏了 / 正则被改坏 / 输入端换了文件 → **也绿**。
 * 第二种就是静默失真：门从此永远绿，而没有任何东西会告诉你。
 *
 * 本仓的真实教训（readability-floors 的缘起）：四个守卫从主产物 match 常量，产物搬家后取到
 * `undefined` → `NaN` → 判据对着一份不是真注入的样式报绿。所以这里的规矩是：
 *   · 输入为空 ⇒ **throw**（这不是「0 命中」，是「没东西可扫」）；
 *   · 给了下限就按下限断言，低于下限 ⇒ throw（扫描器失活时命中的是 0，会立刻炸）；
 *   · 每个「期望 0 命中」的扫描，配一条 `assertScannerHits` 正对照：
 *     用同一个正则扫一段**已知含有该特征**的合成文本，命中数必须等于预期。
 */

/** 把正则统一成带 g 的新实例（避免调用方传进来的 lastIndex 状态污染）。 */
function globalRe(re) {
  if (!(re instanceof RegExp)) throw new TypeError('scan: 需要 RegExp');
  return new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
}

/**
 * 扫一遍并返回命中数组；输入为空或低于下限即 throw。
 * @param {string} text 被扫的文本
 * @param {RegExp} re 要扫的模式
 * @param {string} label 报错时指认「哪一道扫描」
 * @param {number} [min] 命中的下限（省略则不判条数）
 */
export function scanHits(text, re, label, min) {
  if (typeof text !== 'string' || text.length === 0) {
    throw new Error(label + '：输入是空的 —— 这不是「0 命中」，是「根本没东西可扫」');
  }
  const hits = [...text.matchAll(globalRe(re))];
  if (typeof min === 'number' && hits.length < min) {
    throw new Error(label + '：只扫到 ' + hits.length + ' 处，至少应有 ' + min
      + ' —— 扫描器或输入可能已失效（这正是本 helper 要堵的静默失真）');
  }
  return hits;
}

/**
 * 正对照：断言同一个正则在一段**已知含该特征**的文本上确实命中。
 * 给「期望 0 命中」的扫描用——它保证的是「扫描器看得见」，不是「源码干净」。
 * @param {RegExp} re 被检验的正则
 * @param {string} sample 合成样本
 * @param {number} expected 期望命中数
 * @param {string} label 报错时指认
 */
export function assertScannerHits(re, sample, expected, label) {
  const n = [...String(sample).matchAll(globalRe(re))].length;
  if (n !== expected) {
    throw new Error(label + '：正对照失败 —— 合成样本里应命中 ' + expected + ' 次，实际 ' + n
      + '（正则被改坏了？那这道门从现在起永远是绿的）');
  }
}

/** 自检：本 helper 的失败形态必须 throw，成功形态必须返回命中。 */
export function selftest() {
  const cases = [];
  const ok = (name, cond, detail) => cases.push({ name, ok: !!cond, detail: detail == null ? '' : String(detail) });
  const threw = (fn) => { try { fn(); return null; } catch (e) { return e.message || 'threw'; } };

  ok('空输入 ⇒ throw', !!threw(() => scanHits('', /x/g, 't')),
    threw(() => scanHits('', /x/g, 't')));
  ok('非字符串 ⇒ throw', !!threw(() => scanHits(null, /x/g, 't')));
  ok('低于下限 ⇒ throw', !!threw(() => scanHits('aaa', /b/g, 't', 1)));
  ok('达到下限 ⇒ 返回命中', scanHits('abab', /a/g, 't', 2).length === 2);
  ok('不给下限时 0 命中是合法的', scanHits('aaa', /b/g, 't').length === 0);

  ok('正对照：数量对 ⇒ 通过', (() => { try { assertScannerHits(/\.5px/g, 'a{.5px}b{.5px}', 2, 't'); return true; } catch { return false; } })());
  ok('正对照：数量不对 ⇒ throw', !!threw(() => assertScannerHits(/\.5px/g, 'a{.5px}', 2, 't')));
  ok('正对照：正则失效 ⇒ throw', !!threw(() => assertScannerHits(/\.5px/g, 'a{1px}', 1, 't')));

  const failed = cases.filter((c) => !c.ok);
  for (const c of cases) console.log((c.ok ? '  ok  ' : '  FAIL') + ' ' + c.name + (c.detail ? ' — ' + c.detail : ''));
  if (failed.length) throw new Error('scan selftest: ' + failed.length + ' 项失败');
  return cases.length;
}
