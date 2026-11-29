#!/usr/bin/env node
/**
 * profile 数据目录的推导（2026-11-29，评审 M2b / 真机 N1）。
 *
 * 为什么要有这道门：偏好镜像原来落在**全局** `$DSH_HOME/dsh-zhuoer-theme/`，
 * 于是所有 profile 共用一份——一次性测试 profile 的偏好会流回日常实例
 * （真机实测：日常实例的 9 套自定义主题被换成 1 套）。
 * 修法是「按 profile 分目录」，而 profile 名只能从插件自己的安装路径反推
 * （宿主没有 per-profile 的 DSH_HOME，也没把 profile 名暴露成服务）。
 *
 * 推导错了的两种后果都不小：
 *   - 认不出 profile → 所有实例又共用全局目录（N1 复现）；
 *   - 认错 profile → 镜像写到别人的目录里（跨实例串味）。
 * 所以这两条都要钉住。
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { zrProfileName, zrDataDir } from '../index.js';

const HOME = 'C:/Users/tester/.dsh';
const STATUS_DIR = 'dsh-zhuoer-theme';

// 1) 装在 profile 里 → 认出 profile 名
assert.equal(
  zrProfileName('file:///C:/Users/tester/.dsh/profiles/web/node_modules/dsh-zhuoer-theme/index.js'),
  'web',
  'profile 目录下的插件应认出 profile=web'
);
assert.equal(
  zrProfileName('C:/Users/tester/.dsh/profiles/desktop/node_modules/dsh-zhuoer-theme/client.js'),
  'desktop',
  'Windows 原生路径也应认得出'
);

// 2) 不在 profiles/ 下 → 空串（退回全局目录，不能瞎猜）
assert.equal(
  zrProfileName('file:///C:/Users/tester/global/node_modules/dsh-zhuoer-theme/index.js'),
  '',
  '全局安装不应被认成某个 profile'
);
assert.equal(
  zrProfileName('file:///C:/Users/tester/.dsh/profiles/web/other/thing.js'),
  '',
  'node_modules 之外不认 profile'
);
assert.equal(
  zrProfileName('file:///C:/Users/tester/.dsh/profiles/web/node_modules/dsh-zhuoer-theme/index.js'.replace('/profiles/web/', '/profiles/we!rd/')),
  '',
  'profile 名含非法字符时拒绝（防路径穿越）'
);

// 3) 数据目录：认得出 profile → 写进 profile 目录；认不出 → 退回全局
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

// 4) 两个 profile 的目录必须不同（否则 N1 复现）
assert.notEqual(
  zrDataDir(HOME, 'web'),
  zrDataDir(HOME, 'desktop'),
  '不同 profile 不得共用同一个数据目录'
);

console.log('OK    profile 数据目录：推导、非法名拒绝、两 profile 目录隔离，断言全过');
