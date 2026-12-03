#!/usr/bin/env node
/**
 * 玻璃面取景口径锁（2026-12-01）。
 *
 * 背景：玻璃模式下每个面都自铺一张底图，`background-attachment` 决定它与视口对齐
 * （fixed，纹路跨面连续、无接缝）还是随元素滚（scroll，面之间错位）。
 * 这个取值**曾经**做成用户可见的开关（pref.bgFixed），2026-12-01 撤掉了，理由：
 *
 *   · 省下的量：真客户端 RasterTask 少 21%~48%（CDP Tracing，见 docs/audit-2026-11-30.md · A.6），
 *     但真机滚动**感知不到差别**；
 *   · 换来的代价：scroll 让每个面按自己的盒子取景 —— 对话卡片、表格斑马纹里的图
 *     与主栏底图明显错位（真机实见）。
 *
 * 收益不可感知、代价一眼可见 ⇒ 固定用 fixed。这条门把这个口径钉住：
 * ① 所有带图的面必须是 fixed；② 代码里不允许再出现用户可切换的 bgFixed 分支。
 *
 * 要重新评估这个决定时，先跑量具（scripts/measure-glass-raster.mjs 与
 * measure-glass-raster-real.mjs），再让**眼睛**看接缝——数据只能说明代价多大，
 * 说明不了接缝好不好看。
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { zrCaptureInjectedCss, ZR_CSS_FIXTURES } from './verify-css-text.mjs'

let bad = 0
const ok = (name, cond, extra) => {
  if (cond) { console.log('  OK   ' + name); return }
  bad++
  console.error('  FAIL ' + name + (extra !== undefined ? ' —— ' + extra : ''))
}

const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'client.js'), 'utf8')

// ---- ① 注入 CSS：带图的面必须全是 fixed ----
{
  const css = zrCaptureInjectedCss('./client.js', ZR_CSS_FIXTURES['glass-photo'])
  const fixed = (css.match(/attachment:fixed/g) || []).length
  const scroll = (css.match(/attachment:scroll/g) || []).length
  ok('玻璃面全部用 attachment:fixed（' + fixed + ' 处）', fixed > 0 && scroll === 0,
    'fixed=' + fixed + ' scroll=' + scroll)
}

// ---- ② 代码里不许再有用户可切换的分支 ----
{
  // 只看代码：注释里提到 bgFixed 是「这个取值曾做成开关」的说明，不算分支。
  const code = src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .join('\n')
  ok('代码里不存在 bgFixed 开关', !/bgFixed/.test(code))
  // 只判「attach 的值写死为 fixed」，不判声明关键字（var/const/let 都行）：
  // 这条门要守的是「没有可切换的分支」，不是「用哪个关键字声明」——
  // 关键字一变就红，等于把门禁绑死在实现细节上。判据与下面那条保持同一种写法。
  ok('attach 写死为 fixed', /\battach\s*=\s*'fixed'/.test(code))
  ok('没有 attachment:scroll 分支', !/attach\s*[:=]\s*'scroll'/.test(code))
  // 「决定理由写在代码注释里」这条断言查的是**决策记录**，那属于源码资产，不属于出货产物。
  // 2026-12-02 起 client.js 的产物是剥过注释的（build.mjs 默认剥，见评审 D2），
  // 所以这里读 src/ 而不是 client.js —— 判据不变，只是读对了地方。
  const srcShards = ['src/20-tokens.js', 'src/22-editor.js']
    .map((f) => readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', f), 'utf8')).join('\n')
  ok('决定理由写在代码注释里', /收益不可感知、代价一眼可见/.test(srcShards))
}

// ---- ③ 玻璃关时不产生这些面（滑块 0 直接早返回）----
{
  const css = zrCaptureInjectedCss('./client.js', Object.assign({}, ZR_CSS_FIXTURES['glass-photo'], { sidebarGlass: 0 }))
  ok('玻璃关时不产生 attachment 规则', (css.match(/attachment:/g) || []).length === 0,
    String((css.match(/attachment:/g) || []).length))
}

if (bad) {
  console.error('FAIL  玻璃面取景口径：' + bad + ' 项断言未过')
  process.exitCode = 1
} else {
  console.log('OK    玻璃面取景口径：全部 fixed / 无可切换分支 / 理由在注释里，全部断言通过')
}
