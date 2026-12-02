#!/usr/bin/env node
/**
 * client.js 的构建：把 src/ 下的分片按文件名顺序拼成单文件，再剥掉注释。
 *
 * 为什么是「拼接」而不是打包：客户端插件被宿主合并进 /plugins/??a,b,c，
 * import.meta.url 指向合并后的 URL，相对 import 不可靠，所以运行时必须是单文件；
 * 但维护时没必要也单文件——分片只服务人，产物仍然是一个文件、零依赖、零转译。
 *
 * ## 为什么产物要剥注释（2026-12-02 评审 D2）
 * 实测：1.34 MB 的产物里约 1.05 MB 是注释。注释只服务读 src/ 的人，**不服务运行**，
 * 而 client.js 会被宿主合并进每个页面的 /plugins/??a,b,c 响应里——每一页都要多下这一份。
 * 剥掉后实测省 9.9%（1,348,857 → 1,215,911 字节）。
 *
 * ## 为什么「行号不变」是硬约束
 * 产物里注释被换成等量空格、换行全部保留，于是**client.js 的第 N 行仍是 src/ 第 N 行**
 * （分片按文件名顺序拼接，行号在分片边界处连续）。浏览器报错堆栈指向 client.js:12345
 * 时，能直接定位到 src/ 里同一行——这是「产物可读性」换来的唯一有价值的东西，不能丢。
 *
 * ## 为什么保留正则与字符串
 * 仓里另有 scripts/lib/strip-comments.mjs，那是**扫描用**的（它连正则字面量一起剥，
 * 因为 verify-i18n / verify-assets 要在「代码」而非「注释」上判定）。出包必须用
 * scripts/lib/strip-for-build.mjs：保留正则、保留模板串、保留行号。
 *
 * ## 调试
 * `node build.mjs --keep-comments` 产出带注释的版本（体积大，但堆栈直接带注释）。
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripForBuild } from './scripts/lib/strip-for-build.mjs';

export const root = join(dirname(fileURLToPath(import.meta.url)));

/**
 * 拼出产物。
 * @param {{ keepComments?: boolean }} [opts] - keepComments=true 时不剥注释（调试用）。
 * @returns {{ code: string, files: string[], raw: string }} code=最终产物，raw=未剥注释的拼接结果。
 */
export function buildClient(opts = {}) {
  const dir = join(root, 'src');
  const files = readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
  if (!files.length) throw new Error('src/ 下没有分片');
  const raw = files.map((f) => readFileSync(join(dir, f), 'utf8')).join('');
  const head = files[0];
  if (head !== '00-core.js') throw new Error('第一个分片必须是 00-core.js，实际是 ' + head);
  if (!raw.includes('const THEMES = ')) throw new Error('产物里缺少 THEMES（10-themes.js 是否还在？）');
  if (!raw.trimEnd().endsWith('});')) throw new Error('产物结尾异常，最后一个分片可能被截断');
  const code = opts.keepComments ? raw : stripForBuild(raw);
  if (!opts.keepComments) {
    // 剥注释不能改变行数：行号不变是硬约束（见文件头）。
    const a = raw.split('\n').length, b = code.split('\n').length;
    if (a !== b) throw new Error('剥注释后行数变了（' + a + ' → ' + b + '），行号不变是硬约束');
    // 也不能把代码剥没：产物仍必须包含 THEMES 与结尾。
    if (!code.includes('const THEMES = ')) throw new Error('剥注释把 THEMES 剥没了');
    if (!code.trimEnd().endsWith('});')) throw new Error('剥注释后产物结尾异常');
  }
  return { code, files, raw };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const keepComments = process.argv.includes('--keep-comments');
  const { code, files, raw } = buildClient({ keepComments });
  writeFileSync(join(root, 'client.js'), code, 'utf8');
  const kb = (n) => (n / 1024).toFixed(1) + ' KB';
  console.log('OK    已构建 client.js：' + files.length + ' 个分片，'
    + kb(Buffer.byteLength(code)) + '（未剥注释 ' + kb(Buffer.byteLength(raw)) + '，省 '
    + (100 * (1 - Buffer.byteLength(code) / Buffer.byteLength(raw))).toFixed(1) + '%）'
    + (keepComments ? '  [--keep-comments]' : ''));
}
