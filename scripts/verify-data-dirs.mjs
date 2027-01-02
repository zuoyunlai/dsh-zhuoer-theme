#!/usr/bin/env node
/**
 * 数据目录声明门（2027-01-02，issue #11）：package.json 的 `dsh.dataDirs` 声明
 * ↔ index.js 的真实落盘布局 ↔ dsh-data-dirs 协议约束。
 *
 * 为什么要有这道门：本仓按第三方协议 `dsh.dataDirs` 在 package.json 里声明了插件的
 * 数据目录，好让备份 / 迁移工具自动发现这些数据。那份声明是**静态元数据**，而真正的
 * 落盘布局写在 index.js 里——两处独立信息，天然会漂，而且漂了是**静默**的：
 *   · 目录名改了 → 备份工具照旧路径去收，收回来的是空目录（还不报错）；
 *   · 新增一个用户数据文件 → 白名单少一条，那个文件悄悄不进备份；
 *   · 声明了协议明令保留的路径 → 工具直接判 reserved-dsh-path，整条声明作废。
 * 这道门把这三种漂移变成红灯。
 *
 * 为什么真相在 index.js 而不是这里再抄一份：index.js 导出的 DATA_DIRS_CONTRACT 是
 * 落盘布局的唯一真源（目录名、子目录、用户数据文件、临时文件后缀、日志文件），
 * 这里只负责**对账**，不再复述一份——否则「门本身」就成了第二处会漂的地方。
 *
 * 协议依据：https://github.com/xiajiajun516/dsh-data-dirs
 *   §2.3 label（对象必须含 en）/ §2.4 id（格式与全树唯一）/ §2.8 exclude / §5.13 保留路径
 * 宿主侧：DSH 本体目前**不实现**该协议（app.asar 全文检索 dataDirs 命中 0），
 * 所以这份声明只对第三方备份 / 迁移工具生效——不改变宿主行为，也不授予任何额外权限。
 */
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripComments } from './lib/strip-comments.mjs';
import { DATA_DIRS_CONTRACT, zrDataDir } from '../index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const server = stripComments(readFileSync(join(root, 'index.js'), 'utf8'));

const problems = [];
const fail = (msg) => problems.push(msg);

/**
 * 协议 §5.13 保留的 $DSH_HOME 控制面 / 噪声路径首段。
 * 抄自 dsh-data-dirs v1.2.0 的 FORBIDDEN_DSH_HOME_PATHS（校验器 src/validator.mjs）。
 * 命中即整条 area 被判 reserved-dsh-path 丢弃——声明等于没写，所以要在本地先拦住。
 */
const RESERVED_DSH_HOME_SEGMENTS = new Set([
  'settings.yaml', 'cordis.patch.yml', 'AGENTS.md', '.credentials.yaml',
  'profiles', 'sessions', 'credentials', 'storages', 'attachments', 'skills',
  '.agent-presets', 'dsh-config-manager', 'sync', 'market', 'exports',
  'plugin-data', 'node_modules', '.git', 'cache', 'logs', 'tmp', '.tmp',
]);

/** 协议 §2.4：id 格式（小写字母数字与 . _ -，首位字母或数字，最长 40）。 */
const ID_RE = /^[a-z0-9][a-z0-9._-]{0,39}$/;

/**
 * 协议 §2.8 的排除匹配（只覆盖本仓用到的形态）：
 * 不含 `/` 且带通配符 → 按文件名匹配（任意深度）；否则按相对路径精确匹配。
 */
function matchPattern(pat, name) {
  if (!pat.includes('/')) {
    const re = new RegExp('^' + pat.split('*').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$');
    return re.test(name);
  }
  return pat === name;
}

// ---- 1. 声明本身在不在、版本对不对 ----
const dsh = pkg.dsh && typeof pkg.dsh === 'object' ? pkg.dsh : {};
const version = dsh.dataDirsVersion;
const areas = dsh.dataDirs;

if (!Array.isArray(areas) || areas.length === 0) {
  fail('package.json 的 dsh.dataDirs 缺失或为空——本仓已按 dsh.dataDirs 协议声明数据目录，删掉等于把数据藏起来');
} else if (!Number.isInteger(version) || version < 2) {
  fail(`dsh.dataDirsVersion 必须是 ≥2 的整数（root: "dshHome" 要 v2 起才被识别），当前 ${JSON.stringify(version)}`);
}

let top = null;
if (Array.isArray(areas) && areas.length === 1) {
  top = areas[0];
} else if (Array.isArray(areas)) {
  fail(`dsh.dataDirs 目前只声明 ${areas.length} 个顶层 area；本插件的数据只有一个根目录（全局安装那一份），多声明会让备份工具多收无关目录`);
}

// ---- 2. 顶层 area ↔ index.js 的真实目录名 ----
if (top) {
  if (top.root !== 'dshHome') {
    fail(`顶层 area 的 root 应为 "dshHome"（本插件数据在 $DSH_HOME 下），当前 ${JSON.stringify(top.root)}`);
  }
  if (top.path !== DATA_DIRS_CONTRACT.dirName) {
    fail(`顶层 area 的 path 应为 "${DATA_DIRS_CONTRACT.dirName}"（= index.js 的 DATA_DIRS_CONTRACT.dirName），当前 ${JSON.stringify(top.path)}`);
  }
  const firstSeg = String(top.path || '').split('/')[0];
  if (RESERVED_DSH_HOME_SEGMENTS.has(String(firstSeg).toLowerCase())) {
    fail(`path "${top.path}" 的首段 "${firstSeg}" 命中协议的保留清单（§5.13）——工具会判 reserved-dsh-path，整条声明作废`);
  }
  if (top.role !== 'config') {
    fail(`顶层 area 的 role 应为 "config"（偏好等用户数据），当前 ${JSON.stringify(top.role)}`);
  }
}

// ---- 3. include 白名单 ↔ 真实用户数据文件 ----
const include = top && Array.isArray(top.include) ? top.include : [];
const configFiles = DATA_DIRS_CONTRACT.configFiles;
if (top) {
  if (!include.length) {
    fail('顶层 area 缺 include 白名单——配置区会把运行时状态与日志一并扫进来（也拿不到 strict 校验的通过）');
  }
  for (const f of include) {
    if (!configFiles.includes(f)) {
      fail(`include 里的 "${f}" 不在 index.js 的用户数据清单里（真源 DATA_DIRS_CONTRACT.configFiles）`);
    }
  }
  for (const f of configFiles) {
    if (!include.includes(f)) {
      fail(`用户数据文件 "${f}" 不在 include 白名单里——换机 / 换实例后它不会被带走`);
    }
  }
  for (const f of DATA_DIRS_CONTRACT.runtimeFiles) {
    if (include.includes(f)) {
      fail(`"${f}" 是运行时状态文件（每次启动重写），不该进备份白名单`);
    }
  }
}

// ---- 4. exclude 覆盖临时文件与日志 ----
const exclude = top && Array.isArray(top.exclude) ? top.exclude : [];
const excluded = (name) => exclude.some((pat) => matchPattern(pat, name));
if (top) {
  for (const f of configFiles) {
    const tmp = f + DATA_DIRS_CONTRACT.tempSuffix;
    if (!excluded(tmp)) fail(`exclude 没盖住原子写临时文件 "${tmp}"（中途崩溃会留下它）`);
  }
  for (const f of DATA_DIRS_CONTRACT.logFiles) {
    if (!excluded(f)) fail(`exclude 没盖住日志 "${f}"`);
    if (!excluded(f + '.1')) fail(`exclude 没盖住轮转档 "${f}.1"`);
  }
}

// ---- 5. 子目录 ↔ 真实落盘子目录 ----
const children = top && Array.isArray(top.children) ? top.children : [];
if (top) {
  const childPaths = children.map((c) => c.path);
  for (const d of DATA_DIRS_CONTRACT.subdirs) {
    if (!childPaths.includes(d)) {
      fail(`子目录 "${d}" 没有在声明里单列——图片字节会混进 config 区，且没法单独勾选`);
    }
  }
  for (const c of children) {
    if (!DATA_DIRS_CONTRACT.subdirs.includes(c.path)) {
      fail(`声明了未知子目录 "${c.path}"（index.js 里没有这个目录）`);
    }
    if (c.role !== 'assets') {
      fail(`子目录 "${c.path}" 的 role 应为 "assets"，当前 ${JSON.stringify(c.role)}`);
    }
  }
}

// ---- 6. id 唯一 + label 必须含 en ----
const seenIds = new Set();
function walk(list, where) {
  for (const area of list) {
    if (typeof area.id !== 'string' || !ID_RE.test(area.id)) {
      fail(`${where} 的 id ${JSON.stringify(area.id)} 不合法（协议 §2.4：^[a-z0-9][a-z0-9._-]{0,39}$）`);
    } else if (seenIds.has(area.id)) {
      fail(`id "${area.id}" 在声明树里重复（协议要求全树唯一）`);
    } else {
      seenIds.add(area.id);
    }
    const label = area.label;
    if (typeof label === 'string') {
      if (!label.trim()) fail(`${where} 的 label 是空串`);
    } else if (!label || typeof label !== 'object') {
      fail(`${where} 缺 label`);
    } else if (typeof label.en !== 'string' || !label.en.trim()) {
      fail(`${where} 的 label 缺 en（宿主 LocalizedText 硬要求：对象必须含 en）`);
    }
    if (Array.isArray(area.children)) walk(area.children, `${where} 的子目录`);
  }
}
if (Array.isArray(areas)) walk(areas, '顶层 area');

// ---- 7. 代码侧真源 ↔ 声明：落盘文件名与真实目录推导 ----
const codeFiles = new Set();
for (const m of server.matchAll(/['"]([A-Za-z0-9_.-]+\.(?:json|log))['"]/g)) codeFiles.add(m[1]);
for (const f of codeFiles) {
  if (f.endsWith('.log')) {
    if (!DATA_DIRS_CONTRACT.logFiles.includes(f)) fail(`index.js 里写了日志 "${f}"，但契约的 logFiles 没登记——它会跟着进备份`);
  } else if (!configFiles.includes(f) && !DATA_DIRS_CONTRACT.runtimeFiles.includes(f)) {
    fail(`index.js 里写了 "${f}"，但契约既没把它算用户数据（configFiles）也没算运行时状态（runtimeFiles）——它到底该不该进备份？`);
  }
}
for (const f of [...configFiles, ...DATA_DIRS_CONTRACT.runtimeFiles, ...DATA_DIRS_CONTRACT.logFiles]) {
  if (!codeFiles.has(f)) fail(`契约登记了 "${f}"，但 index.js 里没有这个文件名——契约与代码对不上`);
}
if (!server.includes("'" + DATA_DIRS_CONTRACT.tempSuffix + "'")) {
  fail(`index.js 里找不到临时文件后缀 '${DATA_DIRS_CONTRACT.tempSuffix}' 的字面量——契约与代码对不上`);
}

// 目录推导必须落在声明的那个目录名下（全局安装与 profile 安装共用同一个目录名）。
const home = '/tmp/dsh-verify-data-dirs';
for (const [what, dir] of [['全局安装', zrDataDir(home, '')], ['profile 安装', zrDataDir(home, 'desktop')]]) {
  if (basename(dir) !== (top ? top.path : '')) {
    fail(`${what}时数据目录名是 "${basename(dir)}"，与声明的 path 不一致`);
  }
}

// ---- 输出 ----
if (problems.length) {
  console.error(`FAIL  数据目录声明 ${problems.length} 项：`);
  for (const p of problems) console.error('  - ' + p);
  process.exit(1);
}

const areaCount = (areas || []).reduce((n, a) => n + 1 + (Array.isArray(a.children) ? a.children.length : 0), 0);
console.log(
  `OK  数据目录声明：${areaCount} 个 area（全局安装路径 $DSH_HOME/${top.path}）` +
  ` · 配置白名单 ${include.length} 项 · 子目录 ${children.length} 个 · 与 index.js 落盘布局一致`,
);
