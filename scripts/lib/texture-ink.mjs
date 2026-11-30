/**
 * 底纹「笔触 / 雾」量尺（共享模块）。
 *
 * 为什么需要它：现有契约 contracts/texture-luminance.json 量在 **320×200** 上，
 * 那是为「文字对比度」服务的口径（看的是最不利分位的亮度）。但 320 宽是 3200 画布的
 * 1/10 下采样——3200 画布上的 2.0px 细线到 320 宽只剩 0.2px，被平均成一抹薄雾。
 * 于是「这张底纹看着像笔触还是像脏了」这件事，在旧口径里**根本不可见**。
 *
 * 本模块补的是另一件事：按**真实渲染尺度**（窗口宽 1390 CSS px，cover 铺放）量 alpha 分布，
 * 给出三个能分开「笔触」与「雾」的数：
 *
 *   haze        = alpha ≥ 1%  的像素占比（有墨面积；雾就是它很大而峰值不高）
 *   solid       = alpha ≥ 15% 的像素占比（实线面积；没有它就是「一条线都没有」）
 *   strokeRatio = solid / haze（墨有多少集中在实线上；越低越像雾）
 *
 * 实测（2026-11-30，1390×869，cover）：
 *   内置线稿   haze 1.16–3.60%，solid 0.11–0.45%，strokeRatio 5.2–23.3%
 *   内置 dash  haze 2.05%，     solid 0.26%，     strokeRatio 12.7%（用户认可的「好看」）
 *   青铜饕餮   haze 11.19%，    solid 0.02%，     strokeRatio 0.18%（用户报的「看不见」）
 *
 * ⚠️ 这是**量尺，不是法官**。它不下「合格/不合格」的结论，因为「纸纹/颗粒」类底纹
 * （如 vintage-paper，满幅 1-13% 的均匀颗粒）在这些数上与「雾」无法区分，那是设计意图。
 * 真要判，得人看着数判断；工具负责把数摆出来并标注它落在内置参考带的哪一侧。
 */

// 真实渲染尺度：用户窗口 2781 设备像素 / DPR 2 = 1390.5 CSS px；
// 高按 1390×(869/1390) 取整，与截图 2781×1508 的宽高比一致。
export const INK_W = 1390
export const INK_H = 869
export const INK_CANVAS = INK_W + 'x' + INK_H

// 判读阈值（2026-11-30 由内置 26 张实测标定，见上方注释）。
// 雾侧：面积大 + 实线占比低。两条同时满足才判雾，避免误伤「面积大但有实线」的纹理。
export const HAZE_MAX = 6.0          // %
export const SOLID_MIN = 0.08        // %
export const STROKE_MIN = 10.0       // %

/** 判读：笔触 / 偏淡 / 雾。返回 { verdict, note }。 */
export function zrJudgeInk(m) {
  if (!m || typeof m.haze !== 'number') return { verdict: '无法判定', note: '缺少测量值' }
  if (m.haze >= HAZE_MAX && m.strokeRatio < STROKE_MIN) {
    return {
      verdict: '雾',
      note: '靠面积堆总量而几乎没实线；若这是纸纹/颗粒属预期，线稿则要减密度、加粗加浓',
    }
  }
  if (m.solid < SOLID_MIN) {
    return { verdict: '偏淡', note: '实线面积不足，真机上会「看得见但读不出纹样」' }
  }
  return { verdict: '笔触', note: '' }
}

/**
 * 页面侧脚本：定义 zrInk(img)，按 cover 铺放渲染到 INK_W×INK_H 并算指标。
 * 调用方（measure-texture / texture-report）把它内联进 <script>。
 * 与 bgCssFor 的 `background-size:cover; background-position:50% 0` 同构。
 */
export const INK_SCRIPT = `
const INK_W = ${INK_W}, INK_H = ${INK_H};
const INK_THRESHOLDS = [0.01, 0.03, 0.05, 0.08, 0.10, 0.15];
function inkPct(arr, p) {
  return arr[Math.min(arr.length - 1, Math.max(0, Math.round((arr.length - 1) * p)))];
}
function zrInk(img) {
  const cv = document.createElement('canvas');
  cv.width = INK_W; cv.height = INK_H;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.clearRect(0, 0, INK_W, INK_H);
  // cover：与 bgCssFor 一致（background-size:cover; background-position:50% 0）
  const s = Math.max(INK_W / img.width, INK_H / img.height);
  cx.drawImage(img, (INK_W - img.width * s) / 2, (INK_H - img.height * s) / 2,
    img.width * s, img.height * s);
  const d = cx.getImageData(0, 0, INK_W, INK_H).data;
  const n = INK_W * INK_H;
  const alphas = new Float64Array(n);
  for (let i = 0; i < n; i++) alphas[i] = d[i * 4 + 3] / 255;
  const sorted = Array.from(alphas).sort((a, b) => a - b);
  const share = (t) => { let c = 0; for (let i = 0; i < n; i++) if (alphas[i] >= t) c++; return 100 * c / n; };
  const haze = share(INK_THRESHOLDS[0]);
  const solid = share(INK_THRESHOLDS[5]);
  return {
    aP99: +inkPct(sorted, 0.99).toFixed(4),
    aMax: +sorted[n - 1].toFixed(4),
    haze: +haze.toFixed(2),
    solid: +solid.toFixed(2),
    strokeRatio: +(100 * solid / Math.max(0.0001, haze)).toFixed(1),
  };
}
`

/**
 * 纸纹/颗粒类底纹：它们**故意**做成满幅 1–13% 的均匀颗粒，在这些数上天然落在「雾」那一侧。
 * 参考带必须把它们排除，否则会被拉成「1.16–42.66%」这种没有判别力的区间。
 * （vintage-paper 就是这一类：haze 33.97%、solid 0%、stroke 0%。）
 */
export const INK_GRAIN = new Set(['bg-vintage-paper.webp', 'bg-soft-vintage-paper.webp'])

/** 从契约里的 ink 行算出内置参考带（min/max），给报告工具做对照。默认排除纸纹。 */
export function zrInkBand(rows, opts) {
  const exclude = (opts && opts.exclude) || INK_GRAIN
  const keep = (rows || []).filter((r) => !exclude.has(r.texture))
  const span = (k) => {
    const v = keep.map((r) => r[k]).filter((x) => typeof x === 'number')
    if (!v.length) return null
    return { min: Math.min(...v), max: Math.max(...v) }
  }
  return { haze: span('haze'), solid: span('solid'), strokeRatio: span('strokeRatio'), count: keep.length }
}
