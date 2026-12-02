#!/usr/bin/env node
// 版本一致性门：把「版本号只能有一个真源」变成机器可查，防止再次出现
// 面板写「构建 0.1.xxx」、控制台打别的号、package.json 又是第三个号的三方漂移。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const src = fs.readFileSync(path.join(root, 'client.js'), 'utf8');
const problems = [];

const m = /const PVERSION = '([^']+)'/.exec(src);
if (!m) problems.push('client.js 里找不到 const PVERSION');
else if (m[1] !== pkg.version) problems.push('PVERSION=' + m[1] + ' 与 package.json=' + pkg.version + ' 不一致');

// 宿主版本走廊的两级策略（2026-12-02 评审 D7 / 核实 V4）：
//   · engines.dsh 与 compatibility.dsh = 「声明支持线」，两处必须逐字相同；
//   · peerDependencies[*]          = 「安装走廊」，必须 ⊇ 声明线（宿主对不相交的插件静默禁用，
//     所以走廊可以比声明线宽——0.1.x 分支留在走廊里、不进声明线，见 CHANGELOG 0.7.x「peer 走廊扩线」）。
// 背景：0.7.x 把 peer 从 >=0.2.2-0 扩到 >=0.1.2-rc.1 || >=0.2.0-0 <0.3.0 时没同步 engines/compatibility，
// 三处口径从此分叉；plugin_doctor X2 与宿主 plugin_manager 对「谁读 engines.dsh」说法相反，对齐了对两种读法都安全。
const eng = (pkg.engines && pkg.engines.dsh) || '';
const compat = (pkg.dsh && pkg.dsh.compatibility && pkg.dsh.compatibility.dsh) || '';
if (!eng) problems.push('package.json 缺 engines.dsh');
if (!compat) problems.push('package.json 缺 dsh.compatibility.dsh');
if (eng && compat && eng !== compat) problems.push('engines.dsh=' + eng + ' 与 dsh.compatibility.dsh=' + compat + ' 不一致（声明支持线只能有一个）');
for (const [name, range] of Object.entries(pkg.peerDependencies || {})) {
  if (eng && range && !range.split(/\|\|/).map((s) => s.trim()).includes(eng)) {
    problems.push('peerDependencies[' + name + ']=' + range + ' 不包含声明线 ' + eng + '（安装走廊必须 ⊇ 声明线）');
  }
}

// 只看代码，不看注释：注释里允许引用历史版本号（解释漂移时不可避免）。
const code = src.replace(/\/\/[^\n]*/g, '');
// 只认「被引号包住的三段式」= 版本字符串常量。
// 不能直接抓任意 x.y.z：SVG path 数据里就有 s5.4.7 这种片段（实测误报）。
// 先把块注释也去掉，注释里允许引用历史版本号。
const bare = code.replace(/\/\*[\s\S]*?\*\//g, '');
const foreign = [...new Set((bare.match(/(['"])(\d+\.\d+\.\d+)\1/g) || []).map((s) => s.slice(1, -1)))]
  .filter((v) => v !== pkg.version);
if (foreign.length) problems.push('代码里出现与当前版本线不符的版本字样：' + foreign.join(', '));

if (problems.length) {
  console.error('[verify:version] 失败');
  for (const p of problems) console.error('  - ' + p);
  process.exit(1);
}
console.log('OK    版本号一致：' + pkg.version);
