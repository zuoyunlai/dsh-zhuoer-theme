/**
 * 发布包运行时闭包对账（`scripts/verify-pack.mjs` 与 `scripts/test-pack-closure.mjs` 共用的纯函数）。
 *
 * 背景（issue #9，2026-12-26）：`index.js` 静态导入 `./themes.mjs`，但 `package.json` 的
 * `files` 白名单漏了它；npm 上的 0.7.36 / 0.7.37 都缺这个文件，宿主 `import` 失败、插件不激活。
 * 当时的 `verify-pack` 只比「实际 pack 清单 == 快照」，而快照正是从缺文件的清单 `--update` 出来的，
 * 于是门是绿的——快照只能钉住「装哪些文件没变」，钉不住「装的文件够不够跑」。
 *
 * 这里从包内每个 JS 文件出发，对账相对导入（静态 / 重导出 / 动态 import / require）能否在
 * 包清单里找到目标；入口声明（main / exports / dsh.bundle.patch / icon）同样必须在包内。
 * 不依赖快照自证，旧清单少了 `themes.mjs` 会被直接判红。
 */
import { posix } from 'node:path'
import { stripComments } from './strip-comments.mjs'

const JS_FILE = /\.(?:mjs|cjs|js)$/i

// 只认「模块说明符位置」上的字符串字面量；注释里的 import 由 stripComments 先剥掉。
const SPEC_PATTERNS = [
  // import x from './a.js' / export { x } from './a.js' / export * from './a.js'
  /\b(?:import|export)\s+(?:type\s+)?[^;'"]*?\bfrom\s*['"]([^'"\n]+)['"]/g,
  // import './a.js'（副作用导入）
  /\bimport\s*['"]([^'"\n]+)['"]/g,
  // import('./a.js')（动态导入，字符串字面量）
  /\bimport\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g,
  // require('./a.js')
  /\brequire\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g,
]

const isRelative = (spec) => spec.startsWith('./') || spec.startsWith('../')

/** 把相对说明符解析成包内候选路径（含 ESM 显式扩展名与 CJS 省略扩展名 / 目录 index 的常见写法）。 */
function candidates(fromFile, spec) {
  const clean = spec.replace(/[?#].*$/, '')
  const base = posix.normalize(posix.join(posix.dirname(fromFile), clean))
  if (base === '..' || base.startsWith('../')) return { base, list: [] }
  const list = [base]
  if (!JS_FILE.test(base)) {
    for (const ext of ['.js', '.mjs', '.cjs', '.json']) list.push(base + ext)
  }
  for (const ext of ['.js', '.mjs', '.cjs']) list.push(posix.join(base, 'index' + ext))
  return { base, list }
}

/** 抽出一个 JS 文件里的相对导入说明符（去重，保持出现顺序）。 */
export function zrRelativeSpecifiers(source) {
  const code = stripComments(String(source || ''))
  const seen = new Set()
  for (const re of SPEC_PATTERNS) {
    re.lastIndex = 0
    for (const m of code.matchAll(re)) {
      const spec = m[1]
      if (isRelative(spec)) seen.add(spec)
    }
  }
  return [...seen]
}

/**
 * 对账「包内 JS 的相对导入都能在包清单里找到目标」。
 * @param {string[]} packFiles 包内文件（posix 相对路径）
 * @param {(path: string) => string} readFile 按包内路径读源码（包内路径与仓库根相对路径一致）
 * @returns {string[]} 问题列表；空数组 = 闭包完整
 */
export function zrPackImportProblems(packFiles, readFile) {
  const problems = []
  if (!Array.isArray(packFiles) || packFiles.length === 0) return ['包清单为空，无法对账运行时导入']
  const present = new Set(packFiles)
  const jsFiles = packFiles.filter((p) => JS_FILE.test(p))
  if (jsFiles.length === 0) return ['包里没有任何 JS 文件，无法对账运行时导入（白名单或扫描失效）']
  for (const file of jsFiles) {
    let source
    try { source = readFile(file) } catch (e) { problems.push(file + ' 读取失败：' + (e && e.message ? e.message : e)); continue }
    for (const spec of zrRelativeSpecifiers(source)) {
      const { base, list } = candidates(file, spec)
      if (!list.some((c) => present.has(c))) {
        problems.push(file + ' → ' + spec + '（解析为 ' + base + '，不在包内）')
      }
    }
  }
  return problems
}

/** 入口文件声明（main / exports / dsh.bundle.patch / icon）必须都在包清单里。 */
export function zrPackEntryProblems(pkg, packFiles) {
  const problems = []
  if (!Array.isArray(packFiles) || packFiles.length === 0) return ['包清单为空，无法对账入口声明']
  const present = new Set(packFiles)
  const declared = []
  if (pkg && typeof pkg.main === 'string') declared.push(['main', pkg.main])
  if (pkg && typeof pkg.icon === 'string') declared.push(['icon', pkg.icon])
  const patch = pkg && pkg.dsh && pkg.dsh.bundle && pkg.dsh.bundle.patch
  if (typeof patch === 'string') declared.push(['dsh.bundle.patch', patch])
  const walkExports = (value, key) => {
    if (typeof value === 'string') declared.push(['exports[' + key + ']', value])
    else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) walkExports(v, key ? key + '.' + k : k)
    }
  }
  if (pkg && pkg.exports) walkExports(pkg.exports, '')
  for (const [field, target] of declared) {
    if (target.includes('*')) continue // 通配导出不是单个文件，由文件清单快照兜底
    const rel = posix.normalize(String(target).replace(/^\.\//, ''))
    if (!present.has(rel)) problems.push(field + ' 指向 ' + target + '，但包清单里没有 ' + rel)
  }
  return problems
}
