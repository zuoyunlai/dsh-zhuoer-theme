#!/usr/bin/env node
/**
 * 扫描器 helper 的自检（`scripts/lib/scan.mjs`）。
 *
 * 为什么单独一条：这个 helper 的职责是「让扫描型门的失效变成红」，
 * 它自己失效就会把整套扫描门一起变成摆设。所以它的失败形态必须被单独钉住：
 * 空输入、非字符串、低于下限都要 throw；正对照数量不符也要 throw。
 */
import { selftest } from './lib/scan.mjs';

try {
  const n = selftest();
  console.log('OK    扫描器 helper：' + n + ' 项断言（空输入 / 非字符串 / 下限 / 正对照）');
} catch (e) {
  console.error('FAIL  ' + (e && e.message ? e.message : e));
  process.exit(1);
}
