#!/usr/bin/env node
/**
 * 出包剥离器的无头测试（2026-12-02 评审 D2 / 修订 R-10）。
 * 直接 import scripts/lib/strip-for-build.mjs —— 测的就是 build.mjs 用的那一份。
 *
 * 为什么值得测：client.js 是**出货产物**。剥离器一旦出错（把正则当注释、
 * 把字符串里的 // 当注释、吃掉 #region 标记），门禁全绿也拦不住——产物已经坏了。
 * 已知踩过的两个坑都钉在这里：
 *   ① 正则字面量的**开头斜杠**漏写（`bg.match(/rgba?…/)` 变成 `bg.match(rgba?…/)`）；
 *   ② `// #region` 标记被当普通注释剥掉 → 10+ 个脚本当场报「找不到标记」。
 *
 * 用法：node scripts/test-strip-for-build.mjs
 */
import { stripForBuild, regexAllowedAfter } from '../scripts/lib/strip-for-build.mjs'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

let n = 0
const ok = (name, fn) => { fn(); n++; console.log('ok    ' + name) }

const lines = (s) => s.split('\n').length

// ---- 注释被剥、代码不动 ----
ok('行注释被剥，代码保留', () => {
  const out = stripForBuild('const a = 1; // 说明\nconst b = 2;\n')
  assert.ok(!out.includes('说明'))
  assert.ok(out.includes('const a = 1;'))
  assert.ok(out.includes('const b = 2;'))
})
ok('块注释被剥，代码保留', () => {
  const out = stripForBuild('/* 多行\n注释 */\nconst a = 1;\n')
  assert.ok(!out.includes('多行'))
  assert.ok(out.includes('const a = 1;'))
})

// ---- 行号不变（硬约束）----
ok('行数不变（行号可对）', () => {
  for (const src of [
    'const a = 1; // x\nconst b = 2;\n',
    '/*\n\n\n*/\nconst a = 1;\n',
    'const a = `tpl\nline2`; // y\nconst b = 2;\n',
  ]) {
    assert.equal(lines(stripForBuild(src)), lines(src), JSON.stringify(src))
  }
})
ok('剥完的行仍是空行，不是被粘起来', () => {
  const out = stripForBuild('// c1\nconst a = 1;\n// c2\n')
  assert.equal(out.split('\n')[0].trim(), '')
  assert.equal(out.split('\n')[2].trim(), '')
})

// ---- 正则字面量必须原样保留（这是最危险的一类）----
ok('正则字面量完整保留（开头斜杠不能丢）', () => {
  const out = stripForBuild("const m = bg.match(/rgba?\\(([^)]+)\\)/);\n")
  assert.ok(out.includes('/rgba?\\(([^)]+)\\)/'), '正则被改了：' + JSON.stringify(out))
})
ok('正则里的 // 不当注释处理', () => {
  const out = stripForBuild("const re = /https?:\\/\\/x/;\n")
  assert.ok(out.includes('/https?:\\/\\/x/'), '正则被截断：' + JSON.stringify(out))
})
ok('正则里的 /* 不当注释处理', () => {
  const out = stripForBuild("const re = /a\\/\\*b/;\n")
  assert.ok(out.includes('/a\\/\\*b/'), '正则被截断：' + JSON.stringify(out))
})
ok('除号不被当成正则起点', () => {
  const out = stripForBuild('const x = a / b; // c\n')
  assert.ok(out.includes('a / b'), '除号被误判成正则：' + JSON.stringify(out))
})
ok('关键字后的正则不被当注释（return /.../）', () => {
  const out = stripForBuild("const ok = returnRe.test(u);\nfunction f(u) { return /https?:\\/\\/x/.test(u); }\n")
  assert.ok(out.includes('return /https?:\\/\\/x/.test(u);'), 'return 后的正则被吞：' + JSON.stringify(out))
})
ok('关键字判定只认整词（xreturn / y 仍是除号）', () => {
  const out = stripForBuild('const x = xreturn / y; // c\n')
  assert.ok(out.includes('xreturn / y'), '非关键字被当成关键字：' + JSON.stringify(out))
})
ok('点号后的属性名不是关键字（a.in / 2 仍是除号）', () => {
  const out = stripForBuild('const x = a.in / 2; // c\n')
  assert.ok(out.includes('a.in / 2'), '属性名被当成关键字：' + JSON.stringify(out))
})

// ---- 字符串与模板串 ----
ok('字符串里的 // 保留', () => {
  const out = stripForBuild("const u = 'http://x/y'; // z\n")
  assert.ok(out.includes("'http://x/y'"))
})
ok('字符串里的 /* 保留', () => {
  const out = stripForBuild('const u = "/* not a comment */";\n')
  assert.ok(out.includes('/* not a comment */'))
})
ok('模板串整体保留（含 ${}）', () => {
  const out = stripForBuild('const t = `a ${b} // c`;\n')
  assert.ok(out.includes('`a ${b} // c`'), '模板串被改：' + JSON.stringify(out))
})

// ---- #region 标记：承重契约，必须原样保留 ----
ok('// #region / // #endregion 原样保留', () => {
  const out = stripForBuild('// #region derive\nconst a = 1;\n// #endregion derive\n')
  assert.ok(out.includes('// #region derive'), 'region 标记被剥了')
  assert.ok(out.includes('// #endregion derive'), 'endregion 标记被剥了')
})
ok('普通注释仍然被剥（别把例外扩大成全留）', () => {
  const out = stripForBuild('// 普通注释\n// #region keep\n')
  assert.ok(!out.includes('普通注释'))
  assert.ok(out.includes('// #region keep'))
})

// ---- 幂等：剥两次与剥一次相同 ----
ok('幂等（剥两次 = 剥一次）', () => {
  const src = '// a\nconst x = /re\\/g/; /* b */\n// #region r\nconst y = 1;\n'
  const once = stripForBuild(src)
  assert.equal(stripForBuild(once), once)
})

// ---- regexAllowedAfter 与扫描版口径一致（两把尺子不能分叉）----
ok('regexAllowedAfter：运算符后可为正则，标识符后为除号', () => {
  assert.equal(regexAllowedAfter('('), true)
  assert.equal(regexAllowedAfter('='), true)
  assert.equal(regexAllowedAfter('a'), false)
  assert.equal(regexAllowedAfter(''), true)
})

// ---- 真实产物：剥完仍能解析，且关键内容还在 ----
ok('真实分片拼接：剥后行数不变、字节数变小、关键内容还在', () => {
  // 输入是**未剥注释的分片拼接**（build.mjs 的 raw），不是已经剥过的 client.js ——
  // 产物本身就是剥过的，再剥一次当然不变短。
  const raw = readdirSync(join(root, 'src')).filter((f) => f.endsWith('.js')).sort()
    .map((f) => readFileSync(join(root, 'src', f), 'utf8')).join('')
  const out = stripForBuild(raw)
  assert.equal(lines(out), lines(raw), '行数变了')
  assert.ok(out.includes('const THEMES = '), 'THEMES 没了')
  assert.ok(out.trimEnd().endsWith('});'), '结尾异常')
  // **比字节数，不是比字符数**：被剥掉的注释大多是 CJK（UTF-8 每字 3 字节），
  // 换成 ASCII 空格（1 字节）后字符数不变、字节数降 9.9%。下载体积看的是字节。
  assert.ok(Buffer.byteLength(out) < Buffer.byteLength(raw), '字节数没有变小')
  assert.ok(!out.includes('收益不可感知'), '注释没被剥掉')
  // 产物再剥一次必须不变（幂等），否则每跑一次 build 体积都会漂。
  assert.equal(stripForBuild(out), out, '不幂等')
})

console.log('OK    出包剥离器：' + n + ' 条断言全过（注释剥离 / 行号不变 / 正则与字符串保留 / #region 保留 / 幂等）')
