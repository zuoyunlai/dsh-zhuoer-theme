#!/usr/bin/env node
/**
 * 发布包运行时闭包对账（scripts/lib/pack-closure.mjs）的夹具。
 *
 * 守的是 issue #9 的回归：0.7.36 / 0.7.37 的 npm 包缺 themes.mjs，宿主 import('./index.js')
 * 直接 ERR_MODULE_NOT_FOUND，而 verify:pack 因为「快照 == 实际清单」照样绿。
 * 这里用**真实的 contracts/pack-files.json 去掉 themes.mjs** 还原那份坏清单，断言新对账必红；
 * 再用当前仓库的真实清单断言必绿。
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { zrPackEntryProblems, zrPackImportProblems, zrRelativeSpecifiers } from './lib/pack-closure.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const results = []
const ok = (name, cond, detail) => {
  results.push({ name, pass: !!cond, detail })
  if (!cond) process.exitCode = 1
}

// ---------- 1. 说明符抽取 ----------
const sample = [
  "import a from './a.js'",
  "import './side-effect.js'",
  "export { b } from './b.mjs'",
  "export * from '../up.js'",
  "export const nope = 1 // import './comment.js'",
  "/* require('./block-comment.cjs') */",
  "// import('./line-comment.js')",
  "const lazy = () => import('./lazy.js')",
  "const c = require('./c.cjs')",
  "import fs from 'node:fs'",
  "import ext from 'some-package'",
].join('\n')
const specs = zrRelativeSpecifiers(sample)
ok('抽到静态 / 副作用 / 重导出 / 动态 / require 五类相对导入',
  ['./a.js', './side-effect.js', './b.mjs', '../up.js', './lazy.js', './c.cjs'].every((s) => specs.includes(s))
  && specs.length === 6, specs.join(', '))
ok('不把 node: / 裸包名当相对导入', !specs.includes('node:fs') && !specs.includes('some-package'), specs.join(', '))
ok('注释里的 import / require 不算', !specs.some((s) => /comment/.test(s)), specs.join(', '))

// ---------- 2. 闭包对账：合成夹具 ----------
const fixture = {
  'index.js': "import { x } from './a.js'\nimport './theme.mjs'\n",
  'a.js': "export { x } from './b.mjs'\n",
  'b.mjs': 'export const x = 1\n',
  'theme.mjs': 'export default {}\n',
  'package.json': '{}',
}
const readFixture = (p) => fixture[p]
ok('闭包完整时无问题',
  zrPackImportProblems(Object.keys(fixture), readFixture).length === 0,
  zrPackImportProblems(Object.keys(fixture), readFixture).join(' | '))

const missingDirect = zrPackImportProblems(Object.keys(fixture).filter((p) => p !== 'theme.mjs'), readFixture)
ok('直接导入缺文件被拦下，并指名 from → spec',
  missingDirect.length === 1 && missingDirect[0].includes('index.js → ./theme.mjs'), missingDirect.join(' | '))

const missingTransitive = zrPackImportProblems(Object.keys(fixture).filter((p) => p !== 'b.mjs'), readFixture)
ok('传递导入缺文件被拦下（a.js → ./b.mjs）',
  missingTransitive.length === 1 && missingTransitive[0].includes('a.js → ./b.mjs'), missingTransitive.join(' | '))

ok('包清单为空直接报错（扫描失效不能静默绿）',
  zrPackImportProblems([], readFixture).length === 1)

// 旧包就是少了 themes.mjs：用真实的 0.7.36 入口源码 + 缺文件清单跑一遍
const realIndex = readFileSync(join(root, 'index.js'), 'utf8')
const onlyIndex = { 'index.js': realIndex }
const viaRealIndex = zrPackImportProblems(['index.js'], (p) => onlyIndex[p] || '')
ok('真实 index.js 在只有 index.js 的包里必须报出 themes.mjs / theme-gen / theme-tool / ztheme-import',
  ['theme-gen.js', 'theme-tool.js', 'ztheme-import.js', 'themes.mjs'].every((f) => viaRealIndex.some((x) => x.includes('./' + f))),
  viaRealIndex.join(' | '))

// ---------- 3. 入口声明 ----------
const entryProblems = zrPackEntryProblems({
  main: './index.js',
  icon: './icon.svg',
  dsh: { bundle: { patch: './cordis.patch.yml' } },
  exports: { '.': './index.js', './missing': './missing.js', './assets/*': './lib/assets/*' },
}, ['index.js', 'icon.svg', 'cordis.patch.yml', 'package.json'])
ok('入口声明缺文件被拦下（exports[..missing]），存在的与通配不误报',
  entryProblems.length === 1 && entryProblems[0].includes('missing.js') && entryProblems[0].startsWith('exports['),
  entryProblems.join(' | '))

// ---------- 4. 真实仓库清单 ----------
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const snap = JSON.parse(readFileSync(join(root, 'contracts', 'pack-files.json'), 'utf8'))
const readReal = (p) => readFileSync(join(root, p), 'utf8')

ok('package.json files 白名单含 themes.mjs', Array.isArray(pkg.files) && pkg.files.includes('themes.mjs'), JSON.stringify(pkg.files))
ok('pack 快照含 themes.mjs', Array.isArray(snap.files) && snap.files.includes('themes.mjs'), 'entryCount=' + snap.entryCount)

const realProblems = [
  ...zrPackEntryProblems(pkg, snap.files),
  ...zrPackImportProblems(snap.files, readReal),
]
ok('当前快照全量闭包无问题', realProblems.length === 0, realProblems.join(' | '))

// 还原 0.7.36 / 0.7.37 那份 71 文件的坏清单：必须被新对账判红
const oldSnap = snap.files.filter((p) => p !== 'themes.mjs')
const oldJs = oldSnap.filter((p) => /\.(?:mjs|cjs|js)$/i.test(p))
const oldProblems = [
  ...zrPackEntryProblems(pkg, oldSnap),
  ...zrPackImportProblems(oldSnap, (p) => readReal(p)),
]
ok('还原缺 themes.mjs 的旧清单 → 新对账必红，且只报这一处',
  oldProblems.length === 1 && oldProblems[0].includes('index.js → ./themes.mjs') && oldJs.includes('index.js'),
  oldProblems.join(' | '))

// ---------- 5. 真正缺文件的包（离线复刻）：写进临时目录后用 Node 直接 import，复现/证实报错 ----------
{
  const tmp = join(root, '.tmp', 'test-pack-closure-repro')
  rmSync(tmp, { recursive: true, force: true })
  mkdirSync(tmp, { recursive: true })
  try {
    writeFileSync(join(tmp, 'package.json'), JSON.stringify({ type: 'module' }))
    // 旧包的真实形状：宿主侧 4 个文件都在，唯独缺 themes.mjs。
    for (const f of ['index.js', 'theme-gen.js', 'theme-tool.js', 'ztheme-import.js']) {
      writeFileSync(join(tmp, f), readFileSync(join(root, f)))
    }
    let code = null
    let message = ''
    try {
      // 动态 import 一个临时目录的入口；ESM 真实解析器给出 ERR_MODULE_NOT_FOUND
      await import(pathToFileURL(join(tmp, 'index.js')).href + '?t=' + Date.now())
    } catch (e) {
      code = e && e.code
      message = String(e && e.message || e)
    }
    ok('缺 themes.mjs 的干净目录里 import(index.js) 报 ERR_MODULE_NOT_FOUND',
      code === 'ERR_MODULE_NOT_FOUND' && message.includes('themes.mjs'), (code || 'no-error') + ' ' + message.slice(0, 160))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

const passed = results.filter((r) => r.pass).length
for (const r of results) {
  console.log((r.pass ? 'ok    ' : 'FAIL  ') + r.name + (r.detail ? '  — ' + String(r.detail).replace(/\s+/g, ' ').slice(0, 200) : ''))
}
console.log('OK    发布包运行时闭包：' + passed + ' / ' + results.length + ' 例通过')
if (passed !== results.length) process.exitCode = 1
