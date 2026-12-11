#!/usr/bin/env node
/**
 * zrGenThemeRateLimit 的纯函数测试。
 * 测的是「5 秒内最多 1 次」的滑动窗口：
 *   - 首次调用通过
 *   - 紧接着再调被拒（429）
 *   - 等够间隔后再调通过
 */
import { zrGenThemeRateLimit } from '../index.js';

let pass = 0;
let fail = 0;
function assert(cond, msg) {
  if (cond) { pass++; }
  else { fail++; console.error('FAIL: ' + msg); }
}

// 重置模块状态：每次 import 都是新实例，lastGenThemeAt 初始为 0
// 第一次调用：应该通过
const r1 = zrGenThemeRateLimit(10000);
assert(r1.ok === true, '首次调用应通过');

// 紧接着（同一毫秒）：应该被拒
const r2 = zrGenThemeRateLimit(10000);
assert(r2.ok === false, '同毫秒第二次调用应被拒');
assert(r2.retryAfterMs === 5000, 'retryAfterMs 应为 5000');

// 过了 2 秒：仍应被拒
const r3 = zrGenThemeRateLimit(12000);
assert(r3.ok === false, '2 秒后仍应被拒');
assert(r3.retryAfterMs === 3000, 'retryAfterMs 应为 3000');

// 过了 4.999 秒：仍应被拒（差 1ms）
const r4 = zrGenThemeRateLimit(14999);
assert(r4.ok === false, '4.999 秒后仍应被拒');

// 过了 5 秒：应该通过
const r5 = zrGenThemeRateLimit(15000);
assert(r5.ok === true, '5 秒后应通过');

// 通过后立即再调：应被拒
const r6 = zrGenThemeRateLimit(15000);
assert(r6.ok === false, '通过后立即再调应被拒');

// 过了 5 秒以上：应通过
const r7 = zrGenThemeRateLimit(20001);
assert(r7.ok === true, '足够长时间后应通过');

console.log('OK    gen-theme 速率限制：' + pass + ' 项断言' + (fail ? '，' + fail + ' 项失败' : ''));
if (fail) process.exit(1);
