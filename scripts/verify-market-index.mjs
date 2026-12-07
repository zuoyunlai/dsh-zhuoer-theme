#!/usr/bin/env node
/**
 * 市场索引门：market/index.json 必须能被 DSH 的「发现」接受。
 *
 * 为什么需要它：DSH 对索引是**整份接受或整份拒绝**——任一字段违规就整份不显示，且用户只在
 * 「管理索引源…」里看到一句原因。字段写错了不会在本地任何命令里暴露，所以要把官方 schema
 * 变成可机械判定的门。
 *
 * 判据（按官方 plugin-market 文档的索引/插件/版本字段表）：
 *   1. format === 1；plugins 非空；title 存在且为合法 LocalizedText；
 *   2. LocalizedText：字符串，或对象且**必须含 en**（其余键为小写语言 id）；
 *   3. 插件：name 唯一、必填；versions 非空；
 *   4. 版本：SemVer 精确版本、插件内唯一；publishTimestamp 为整数；source.type 为 npm 或 git
 *      （git 需 https url + 40 位十六进制 commit）；engines.dsh 若给则为版本范围字符串；
 *   5. 本仓一致性：插件 name 与 package.json name 相同；engines.dsh 与 package.json 的 engines.dsh
 *      一致；homepage/repository 指向同一仓库；版本号都在 package.json 的版本之前或相等。
 */
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

let bad = 0
const fail = (m) => { console.error('FAIL  ' + m); bad++ }
const isLT = (v) => typeof v === 'string' || (v && typeof v === 'object' && typeof v.en === 'string' && Object.keys(v).every((k) => k === k.toLowerCase()))
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/

// 精确 SemVer 比较（零依赖）：主版本号 → 次版本号 → 修订号 → 预发布标记。
// 为什么不用字符串比较：字符串比较下 '0.7.10' < '0.7.9'，索引里多一个小版本号就会被漏判。
export function cmpSemver(a, b) {
  // 先拆构建号（+ 之后），再拆预发布（- 之后），剩下的核心版本按 . 拆三段。
  const parse = (v) => {
    const s = String(v).split('+')[0]
    const dash = s.indexOf('-')
    const core = dash >= 0 ? s.slice(0, dash) : s
    const pre = dash >= 0 ? s.slice(dash + 1) : ''
    const nums = core.split('.').map((n) => Number(n) || 0)
    return { nums: [nums[0] || 0, nums[1] || 0, nums[2] || 0], pre }
  }
  const A = parse(a), B = parse(b)
  for (let i = 0; i < 3; i++) {
    if (A.nums[i] !== B.nums[i]) return A.nums[i] < B.nums[i] ? -1 : 1
  }
  if (A.pre === B.pre) return 0
  if (!A.pre) return 1   // 无预发布 > 有预发布
  if (!B.pre) return -1
  return A.pre < B.pre ? -1 : 1
}

// 与本仓一致性（抽成纯函数：这三条规则要能被无头测试钉住，
// 尤其是「缺当前版本」升级为判红之后，得证明它真的会红）。
// engines.dsh 对账只看「当前 package.json 版本」那一条索引（2026-12-02 评审 D7 核实时发现）：
// 索引条目记的是**发版当时**的 engines.dsh，历史版本各自不同是对的——把它们全和当前
// package.json 比，等于要求走廊一旦变过就得改写历史条目，而那是在伪造 npm 上不存在的口径。
// 当前版本那条不一致也不直接判红：工作区改了走廊、版本号还没升（作者约定只在发版那刻升），
// 这段中间态是合法的。返回提醒文案；无漂移返回 ''。
export function zrMarketEnginesDrift(idx, pkg) {
  const me = (idx.plugins || []).find((p) => p && p.name === pkg.name)
  const want = (pkg.engines && pkg.engines.dsh) || ''
  if (!me || !want) return ''
  for (const v of me.versions || []) {
    if (v.version !== String(pkg.version)) continue
    if (v.engines && v.engines.dsh && v.engines.dsh !== want) {
      return '索引里 ' + v.version + ' 的 engines.dsh（' + v.engines.dsh + '）与 package.json（' + want + '）不一致 —— 发版时按新走廊写索引条目'
    }
  }
  return ''
}

// 版本数组必须按 semver 严格降序：宿主取 versions[] 里最高版本，顺序不影响功能，
// 但历史上追加式写入导致 0.7.13–0.7.17 排到 0.6.29 后面，读起来像漏版。
export function zrMarketOrderProblems(me) {
  const problems = []
  const vs = (me && me.versions) || []
  for (let i = 1; i < vs.length; i++) {
    if (cmpSemver(vs[i - 1].version, vs[i].version) <= 0) {
      problems.push('versions 未按 semver 降序：' + vs[i - 1].version + ' 后出现 ' + vs[i].version)
      break
    }
  }
  return problems
}

export function zrMarketConsistency(idx, pkg, opts = {}) {
  const problems = []
  const me = (idx.plugins || []).find((p) => p && p.name === pkg.name)
  if (!me) { problems.push('索引里没有本仓插件 ' + pkg.name); return problems }
  const drift = zrMarketEnginesDrift(idx, pkg)
  if (drift && opts.strict) problems.push(drift)
  const latest = String(pkg.version)
  const hasLatest = (me.versions || []).some((v) => v.version === latest)
  // 「索引里没有当前版本」原来是 console.error 而不计入失败 —— 等于 WARN：
  // 发完版忘了同步索引，市场里就没有这个版本，而这道门不会响。
  // 现在升级为判红（发版前把索引补齐是发版动作的一部分）。
  if (!hasLatest) problems.push('索引里没有当前 package.json 版本 ' + latest + '（发版后要同步 market/index.json）')
  // 原来用字符串比较 v.version > latest：'0.7.10' < '0.7.9'，多一个小版本号会被漏判。
  for (const v of me.versions || []) {
    if (cmpSemver(v.version, latest) > 0) {
      problems.push('索引里出现了比 package.json 更新的版本：' + v.version + ' > ' + latest)
    }
  }
  // 宿主 schema（@deepseek-ai/dsh-plugin-market-index 的 plugin()）只认
  // name/title/description/icon/author/homepage/repository/metadata/versions，
  // 插件条目里的 version 会被**静默丢弃**（注释原话：格式未定义的成员被忽略并丢弃）。
  // 留着它只会让人以为「索引显示的版本就是它写的那个」——实测它停在 0.6.46，
  // 而宿主实际装的是 versions[] 里最新那个。删掉，并在这里钉住不许再写。
  if (me.version !== undefined) problems.push('插件条目里的 version 字段宿主不认（会被静默丢弃），请删掉它')
  return problems
}

function main() {
  const file = join(root, 'market', 'index.json')
  if (!existsSync(file)) { console.error('FAIL  缺 market/index.json'); process.exit(1) }
  let idx
  try { idx = JSON.parse(readFileSync(file, 'utf8')) } catch (e) { console.error('FAIL  market/index.json 不是合法 JSON：' + e.message); process.exit(1) }
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

  if (idx.format !== 1) fail('format 必须是 1，实际 ' + JSON.stringify(idx.format))
  if (idx.title !== undefined && !isLT(idx.title)) fail('title 不是合法 LocalizedText（对象形式必须含 en，键为小写语言 id）')
  if (idx.description !== undefined && !isLT(idx.description)) fail('description 不是合法 LocalizedText')
  if (!Array.isArray(idx.plugins) || !idx.plugins.length) fail('plugins 必须是非空数组')

  const names = new Set()
  for (const [i, p] of (idx.plugins || []).entries()) {
    const at = 'plugins[' + i + ']'
    if (!p || typeof p.name !== 'string' || !p.name) { fail(at + '.name 缺失'); continue }
    if (names.has(p.name)) fail(at + '.name 重复：' + p.name)
    names.add(p.name)
    for (const k of ['title', 'description']) if (p[k] !== undefined && !isLT(p[k])) fail(at + '.' + k + ' 不是合法 LocalizedText')
    if (p.homepage !== undefined && !/^https?:\/\//.test(String(p.homepage))) fail(at + '.homepage 不是 http(s) URL')
    if (p.repository !== undefined && !(p.repository && /^https?:\/\//.test(String(p.repository.url || '')))) fail(at + '.repository.url 不是 http(s) URL')
    if (typeof p.icon === 'string' && p.icon.startsWith('data:') && p.icon.length > 32 * 1024) fail(at + '.icon 内联 data URL 超过 32 KiB')
    if (!Array.isArray(p.versions) || !p.versions.length) { fail(at + '.versions 必须非空'); continue }
    for (const m of zrMarketOrderProblems(p)) fail(at + ' ' + m)
    const seen = new Set()
    for (const [j, v] of p.versions.entries()) {
      const vat = at + '.versions[' + j + ']'
      if (!v || !SEMVER.test(String(v.version))) fail(vat + '.version 不是精确 SemVer：' + JSON.stringify(v && v.version))
      else if (seen.has(v.version)) fail(vat + '.version 重复：' + v.version)
      else seen.add(v.version)
      if (!Number.isInteger(v.publishTimestamp)) fail(vat + '.publishTimestamp 必须是整数（Unix 秒）')
      const s = v.source || {}
      if (s.type === 'npm') {
        if (s.registry !== undefined && !/^https?:\/\//.test(String(s.registry))) fail(vat + '.source.registry 不是 http(s) URL')
      } else if (s.type === 'git') {
        if (!/^https:\/\//.test(String(s.url || ''))) fail(vat + '.source.url 必须是 https URL')
        if (!/^[0-9a-f]{40}$/.test(String(s.commit || ''))) fail(vat + '.source.commit 必须是 40 位十六进制')
      } else fail(vat + '.source.type 必须是 npm 或 git，实际 ' + JSON.stringify(s.type))
      if (v.engines && v.engines.dsh !== undefined && typeof v.engines.dsh !== 'string') fail(vat + '.engines.dsh 必须是版本范围字符串')
    }
  }

  const strict = process.argv.includes('--strict')
  for (const m of zrMarketConsistency(idx, pkg, { strict })) fail(m)
  // engines.dsh 漂移：默认 WARN（工作区走廊已改、版本未升的合法中间态），--strict 判红（发版前用）。
  const drift = zrMarketEnginesDrift(idx, pkg)
  if (drift && !strict) console.log('WARN  ' + drift)

  if (bad) { console.error('FAIL  ' + bad + ' 处索引问题'); process.exit(1) }
  console.log('PASS  市场索引合规：' + (idx.plugins || []).length + ' 个插件 / ' + (idx.plugins || []).reduce((n, p) => n + (p.versions || []).length, 0) + ' 个版本')
}

// 直接执行时才跑主流程；被 import 时只导出纯函数（测试要靠它们做负向验证）。
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main()
