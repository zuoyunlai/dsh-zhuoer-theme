#!/usr/bin/env node
/**
 * profile 数据目录的推导（2026-11-29，评审 M2b / 真机 N1 / 真机 P0）。
 *
 * 为什么要有这道门：偏好镜像原来落在**全局** `$DSH_HOME/dsh-zhuoer-theme/`，
 * 于是所有 profile 共用一份——一次性测试 profile 的偏好会流回日常实例
 * （真机实测：日常实例的 9 套自定义主题被换成 1 套）。
 * 修法是「按 profile 分目录」，而 profile 名有三条真源（按优先级）：
 *   ① 宿主给的 `ctx.profileContext`（name + dir）—— 权威，且**按实例区分**；
 *   ② 环境变量 `DSH_PROFILE`；
 *   ③ 从插件自己的安装路径反推（只认 <home>/profiles/<name>/node_modules/<pkg>/ 这一种形状）。
 *
 * 推导错了的两种后果都不小：
 *   - 认不出 profile → 所有实例又共用全局目录（N1 复现）；
 *   - 认错 profile → 镜像写到别人的目录里（跨实例串味）。
 * 所以这两条都要钉住。
 *
 * **2026-11-29 真机 P0 追加**：第 ③ 条在开发态（符号链接安装）下**必然失效**——
 * 插件的真实路径是工作区（形如 E:\...\dsh-zhuoer-theme\index.js），里面没有
 * node_modules 段 → 形状不匹配 → 返回空串 → 落回全局目录。
 * 实测：桌面实例点一次字号档，pref.json 写进的是全局目录，profiles/desktop 与
 * profiles/web 两份都停在原地没动 —— 0.7.4 的 M2b 在开发态等于没做。
 * 所以本门现在必须钉住「符号链接安装也能推出 profile」。
 *
 * **2026-11-29 发版时补的平台无关修复**：本文件原来写死 `'C:/Users/tester/.dsh'`
 * 作为假 HOME。Windows 上它是绝对路径，Linux 上 `'C:/...'` 却是**相对路径** ——
 * `zrProfileDirFromContext` 里会 `path.resolve(dir)`，于是 CI（ubuntu）上
 * `/home/runner/work/.../C:/Users/tester/...` 被拼到 cwd 上，断言红。
 * 本门验的是「推导规则」，与盘符无关，所以改用 `os.tmpdir()` 构造平台无关路径。
 * 教训：门禁在开发机全绿不等于在 CI 全绿，路径类的假数据必须用 path/os 构造。
 */
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { zrProfileName, zrDataDir, zrProfileFromContext, zrProfileFromEnv, zrResolveDataDir } from '../index.js';

// 平台无关的假 HOME（见文件头「平台无关修复」）。
const HOME = path.join(os.tmpdir(), 'zr-profile-dir-test', '.dsh');
const STATUS_DIR = 'dsh-zhuoer-theme';
const PKG = 'dsh-zhuoer-theme';

// 拼一个 HOME 下的路径；转成 file:// URL 时用 pathToFileURL（平台自适应）。
const at = (...segs) => path.join(HOME, ...segs);
const url = (p) => pathToFileURL(p).href;

/** 一个「装在某 profile 里的插件入口」的 file URL */
const entryIn = (profile) => url(at('profiles', profile, 'node_modules', PKG, 'index.js'));

// 假的宿主 context：只有 profileContext 一个服务。
// ctx.get('profileContext') 是宿主 context 上取服务的正规写法。
const fakeCtx = (name, dir) => ({
  get: (key) => (key === 'profileContext' && name ? { name: name, dir: dir } : undefined),
});

// ① 宿主给的 profileContext.name —— 权威，且优先于一切
assert.equal(
  zrProfileName(entryIn('web'), fakeCtx('web')),
  'web',
  'profileContext.name 应优先于路径反推'
);

// ② 环境变量 DSH_PROFILE
assert.equal(
  zrProfileName(entryIn('web'), null, { DSH_PROFILE: 'web' }),
  'web',
  'DSH_PROFILE 应被认作 profile 名'
);
assert.equal(
  zrProfileFromEnv({ DSH_PROFILE: 'desktop' }),
  'desktop',
  'zrProfileFromEnv 应读出 DSH_PROFILE'
);
assert.equal(
  zrProfileFromEnv({ DSH_PROFILE: 'we!rd' }),
  '',
  'DSH_PROFILE 含非法字符时拒绝（防路径穿越）'
);
// 纯点名字能过字符白名单，但会让 profiles/<name> 折叠成上一级/同级目录（审计 2026-12-03 · P3）。
assert.equal(
  zrProfileFromEnv({ DSH_PROFILE: '..' }),
  '',
  'DSH_PROFILE 为 .. 时拒绝（防目录折叠）'
);
assert.equal(
  zrProfileFromEnv({ DSH_PROFILE: '.' }),
  '',
  'DSH_PROFILE 为 . 时拒绝（防目录折叠）'
);
assert.equal(
  zrProfileFromEnv({}),
  '',
  '没有 DSH_PROFILE 时返回空串'
);

// ③ 路径反推（兜底）
// 注意：这里必须显式传一个**空 env**，否则本机环境里的 DSH_PROFILE 会插到前面
// （这台开发机就设着 DSH_PROFILE=desktop，会把 'web' 顶掉 —— 门禁自己被环境污染）。
// 这条断言验的正是「只有路径这一条线索」时的行为。
assert.equal(
  zrProfileName(entryIn('web'), null, {}),
  'web',
  'profile 目录下的插件应认出 profile=web'
);
// 裸路径（非 file:// URL）也要认 —— 调用方可能直接给原生路径。
// 用 path.join 构造，这样在 Windows 上是反斜杠、Linux 上是斜杠，
// 两边都走 zrProfileName 的 path.sep 分支（那才是真实输入形态）。
assert.equal(
  zrProfileName(at('profiles', 'desktop', 'node_modules', PKG, 'client.js'), null, {}),
  'desktop',
  '原生路径（平台分隔符）也应认得出'
);

// ④ 不在 profiles/ 下 → 空串（退回全局目录，不能瞎猜）
assert.equal(
  zrProfileName(url(at('global', 'node_modules', PKG, 'index.js')), null, {}),
  '',
  '全局安装不应被认成某个 profile'
);
assert.equal(
  zrProfileName(url(at('profiles', 'web', 'other', 'thing.js')), null, {}),
  '',
  'node_modules 之外不认 profile'
);
assert.equal(
  zrProfileName(url(at('profiles', 'we!rd', 'node_modules', PKG, 'index.js')), null, {}),
  '',
  'profile 名含非法字符时拒绝（防路径穿越）'
);

// ⑤ **真机 P0 的核心断言**：符号链接安装（开发态）也必须推出 profile。
// 真实路径形如工作区目录，里面没有 node_modules 段 —— 路径反推必然失败，
// 所以 profile 名只能来自宿主上下文或环境变量。
const SYMLINK_REAL = url(path.join(os.tmpdir(), 'zr-workspace', 'dsh-zhuoer-theme', 'index.js'));
assert.equal(
  zrProfileName(SYMLINK_REAL, null, {}),
  '',
  '符号链接的真实路径本身反推不出 profile（这正是 P0 的成因）'
);
assert.equal(
  zrProfileName(SYMLINK_REAL, fakeCtx('desktop')),
  'desktop',
  '符号链接安装 + 宿主 profileContext → 必须认出 profile'
);
assert.equal(
  zrProfileName(SYMLINK_REAL, null, { DSH_PROFILE: 'desktop' }),
  'desktop',
  '符号链接安装 + DSH_PROFILE → 必须认出 profile'
);

// ⑥ 宿主给的 profileContext.dir 最权威：直接用它拼数据目录
assert.equal(
  zrResolveDataDir(fakeCtx('desktop', at('profiles', 'desktop')), HOME, SYMLINK_REAL),
  path.join(at('profiles', 'desktop'), STATUS_DIR),
  'profileContext.dir 应直接决定数据目录'
);

// ⑦ 认不出 profileContext.dir 时，退回 profile 名推导
assert.equal(
  zrResolveDataDir(fakeCtx('web', ''), HOME, SYMLINK_REAL),
  path.join(HOME, 'profiles', 'web', STATUS_DIR),
  '只有 profile 名时也要分目录'
);

// ⑧ 数据目录：认得出 profile → 写进 profile 目录；认不出 → 退回全局
assert.equal(
  zrDataDir(HOME, 'web'),
  path.join(HOME, 'profiles', 'web', STATUS_DIR),
  'profile 的数据目录必须在自己的 profiles/<name>/ 下'
);
assert.equal(
  zrDataDir(HOME, ''),
  path.join(HOME, STATUS_DIR),
  '认不出 profile 时退回全局目录'
);
assert.equal(
  zrDataDir('', 'web'),
  path.join(process.env.USERPROFILE || process.env.HOME || '.', '.dsh', 'profiles', 'web', STATUS_DIR),
  'home 为空时用默认家目录'
);

// ⑨ 两个 profile 的目录必须不同（否则 N1 复现）
assert.notEqual(
  zrDataDir(HOME, 'web'),
  zrDataDir(HOME, 'desktop'),
  '不同 profile 不得共用同一个数据目录'
);

// ⑩ **P0 的落点断言**：同一台机器上 desktop 与 web 两个实例的目录必须不同。
// 真机实测过这个坑：两个 profile 的 node_modules 都指向同一个工作区（符号链接），
// 路径反推双双失败 → 两边都落全局目录 → 共用一份镜像（串味）。
assert.notEqual(
  zrResolveDataDir(fakeCtx('desktop', ''), HOME, SYMLINK_REAL),
  zrResolveDataDir(fakeCtx('web', ''), HOME, SYMLINK_REAL),
  '符号链接安装下两个 profile 的数据目录必须不同（否则 P0 复现）'
);

console.log('OK    profile 数据目录：宿主真源 / 环境变量 / 路径反推三级优先、符号链接安装、非法名拒绝、两 profile 目录隔离，断言全过');
