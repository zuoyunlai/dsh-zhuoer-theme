#!/usr/bin/env node
/**
 * 对外口径门：README / market 索引 / locale / package.json 里那些「用户会读到的数字」
 * 必须和仓库真值一致。存在的理由：Vintage Paper 加进来之后，主题数在 8 个地方还写着 11，
 * 而没有任何门能发现——数字漂移不会让任何测试变红，只会让市场页说谎。
 *
 * 检查项：版本号、主题数、底图数、文案条数、裸中文基线。真值全部现算，不读死数。
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(root, p), 'utf8')
const jread = (p) => JSON.parse(read(p))

const { THEME_IDS } = await import(pathToFileURL(join(root, 'themes.mjs')).href)
const truth = {
  version: jread('package.json').version,
  themes: THEME_IDS.length,
  backgrounds: readdirSync(join(root, 'assets', 'bg')).filter((n) => n.endsWith('.webp')).length,
}

const textSnap = jread('contracts/text-snapshot/zh.json')
truth.strings = Array.isArray(textSnap) ? textSnap.length
  : (Array.isArray(textSnap.texts) ? textSnap.texts.length : 0) + (Array.isArray(textSnap.attrs) ? textSnap.attrs.length : 0)

const i18n = jread('contracts/i18n-baseline.json')
truth.bareChinese = typeof i18n.total === 'number' ? i18n.total
  : Object.values(i18n.files || i18n).reduce((s, v) => s + (typeof v === 'number' ? v : 0), 0)

const docs = {
  'README.md': read('README.md'),
  'README.en.md': read('README.en.md'),
  'docs/engineering.md': read('docs/engineering.md'),
  'docs/engineering.en.md': read('docs/engineering.en.md'),
  'package.json': read('package.json'),
  'locale/zh.json': read('locale/zh.json'),
  'locale/en.json': read('locale/en.json'),
  'market/index.json': read('market/index.json'),
}

const problems = []
const expect = (file, pattern, want, label) => {
  const m = docs[file].match(pattern)
  if (!m) { problems.push(file + ' 里找不到「' + label + '」这句话（口径句被删或被改写）'); return }
  const got = m[1]
  if (String(got) !== String(want)) problems.push(file + ' ' + label + ' = ' + got + '，真值 ' + want)
}

expect('README.md', /当前版本 \*\*([0-9.]+)\*\*/, truth.version, '当前版本')
expect('README.en.md', /Current version \*\*([0-9.]+)\*\*/, truth.version, 'Current version')
expect('README.md', /\*\*(\d+) 套内置主题/, truth.themes, '套内置主题')
expect('README.md', /(\d+) 套内置卡/, truth.themes, '套内置卡')
expect('README.en.md', /\*\*(\d+) built-in themes/, truth.themes, 'built-in themes')
expect('README.en.md', /(\d+) built-in cards/, truth.themes, 'built-in cards')
expect('package.json', /：(\d+) 套内置配色/, truth.themes, 'package description 套内置配色')
expect('locale/zh.json', /"(\d+) 套内置配色/, truth.themes, 'locale zh 套内置配色')
expect('locale/en.json', /"(\d+) built-in colour themes/, truth.themes, 'locale en built-in colour themes')
expect('market/index.json', /"zh": "(\d+) 套内置配色/, truth.themes, 'market zh 套内置配色')
expect('market/index.json', /"en": "(\d+) built-in/, truth.themes, 'market en built-in')
expect('docs/engineering.md', /(\d+) 张主题底图/, truth.backgrounds, '张主题底图')
expect('docs/engineering.en.md', /(\d+) theme backgrounds/, truth.backgrounds, 'theme backgrounds')
expect('docs/engineering.md', /把 (\d+) 条文案/, truth.strings, '条文案')
expect('docs/engineering.en.md', /compares (\d+) strings/, truth.strings, 'strings')
expect('docs/engineering.md', /当前合计 (\d+) 条/, truth.bareChinese, '当前合计 条')
expect('docs/engineering.en.md', /Currently (\d+) \|/, truth.bareChinese, 'Currently')

// —— 2026-11-30 增补（审计 P2-3）：六处「用户会照着做决定」的数字 ——
// 审计实测这六条全都失真过（分片数 18→21、快照字节 60,049→68,486/68,491、
// 抽屉宽 352→392、市场版本 14→17、对比度组数 679→681、important 基线 78→162），
// 而 verify-claims 一条都没查。加进去，让它们以后再失真就红。
const shards = readdirSync(join(root, 'src')).filter((n) => n.endsWith('.js')).length
expect('README.md', /`npm run build` 拼接 (\d+) 片/, shards, '拼接分片数')
expect('README.en.md', /concatenates (\d+) shards/, shards, 'concatenated shards')

const cssSnap = jread('contracts/css-snapshot/manifest.json')
const snapBytes = (name) => {
  const hit = (cssSnap.files || []).find((x) => String(x.file || '').indexOf(name) !== -1)
  return Number((hit && hit.bytes) || 0)
}
const snapDark = snapBytes('dark')
const snapLight = snapBytes('light')
const snapStr = snapDark.toLocaleString('en-US') + ' / ' + snapLight.toLocaleString('en-US')
expect('docs/engineering.md', /当前两态各 ([\d,]+ \/ [\d,]+) B/, snapStr, 'CSS 快照字节')
expect('docs/engineering.en.md', /currently ([\d,]+ \/ [\d,]+) B per scheme/, snapStr, 'CSS snapshot bytes')

const coreSrc = read('src/00-core.js')
const edW = (coreSrc.match(/ZR_ED_W_DEFAULT\s*=\s*(\d+)/) || [])[1]
expect('README.md', /左侧 (\d+)px 抽屉/, edW, '编辑器抽屉宽')
expect('README.en.md', /(\d+)px drawer/, edW, 'editor drawer width')

const marketVersions = (jread('market/index.json').plugins || []).reduce((n, p) => n + ((p.versions || []).length), 0)
expect('README.md', /当前 (\d+) 条：/, marketVersions, '市场索引版本数')
expect('README.en.md', /\((\d+) entries today:/, marketVersions, 'market index entries')

const contrastCount = jread('contracts/contrast-baseline.json').count
expect('README.md', /(\d+) 组正文\/提示\/语义色/, contrastCount, '对比度台账组数')
expect('README.en.md', /(\d+) body\/hint\/semantic pairs/, contrastCount, 'contrast ledger count')

const impMax = jread('contracts/important-baseline.json').max
expect('docs/engineering.md', /`!important`[^）]*当前 (\d+)/, impMax, 'important 基线')
expect('docs/engineering.en.md', /`!important`[^)]*currently (\d+)/, impMax, 'important baseline')

// 底图映射必须覆盖全部内置主题：加主题忘了挂底图不会让任何门变红，只会「新主题没图」。
const panelSrc = read('src/20-tokens.js')
const mapKeys = (name) => {
  const m = panelSrc.match(new RegExp('const ' + name + ' = \\{([\\s\\S]*?)\\};'))
  return m ? [...m[1].matchAll(/"([a-z][a-z-]*)":/g)].map((x) => x[1]) : []
}
for (const name of ['BG', 'BG_SOFT']) {
  const have = mapKeys(name)
  const miss = THEME_IDS.filter((id) => !have.includes(id))
  if (miss.length) problems.push(name + ' 缺少这些主题的底图条目：' + miss.join(', '))
}

if (problems.length) {
  console.error('[verify:claims] ' + problems.length + ' 处对外数字与真值不一致')
  for (const p of problems) console.error('  - ' + p)
  console.error('  真值：version=' + truth.version + ' themes=' + truth.themes + ' backgrounds=' + truth.backgrounds +
    ' strings=' + truth.strings + ' bareChinese=' + truth.bareChinese)
  process.exit(1)
}
console.log('OK    对外口径：version=' + truth.version + ' themes=' + truth.themes +
  ' backgrounds=' + truth.backgrounds + ' strings=' + truth.strings + ' bareChinese=' + truth.bareChinese)
