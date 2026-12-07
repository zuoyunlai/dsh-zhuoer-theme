#!/usr/bin/env node
/**
 * 出包用的注释剥离器：剥掉行注释与块注释，**保留字符串 / 模板串 / 正则字面量**，并**保持行号不变**。
 *
 * 为什么不能用 scripts/lib/strip-comments.mjs：
 *   那一份是**扫描用**的——它「剥掉行注释、块注释与正则字面量」（见其文件头注释），
 *   因为 verify-i18n / verify-assets 要在「代码」而非「注释」上做判定，正则不算代码。
 *   但出包时正则必须原样保留：剥掉它会改变运行行为。
 *
 * 与那一份的差别（本文件）：
 *   ① 正则字面量**保留**（只跳过其中的注释，不删除表达式）；
 *   ② **行号不变**：行注释整行清空（保留换行），块注释里的换行保留 ——
 *      出错堆栈的行号必须仍指向 client.js 的真实行。
 *   ③ 模板串（`...`）整体按字符串处理。
 *
 * 代价：产物里保留了大量空行与缩进。这是刻意的——**行号不变**比体积更重要，
 * 出错堆栈能直接定位到 client.js 的哪一行。
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * 判断某个字符之前是否允许出现正则字面量。
 * 规则：前面是运算符/分隔符（或是开头）时，'/' 开的是正则；否则是除号。
 * 与 scripts/lib/strip-comments.mjs 同规则（两处口径必须一致，否则同一次改动
 * 在两把尺子下得到不同结论）。
 * @param {string} prev - 前一个非空白字符。
 * @returns {boolean} 是否允许按正则字面量处理。
 */
export function regexAllowedAfter(prev) {
  if (!prev) return true
  return '([{,;:=!&|?+-*%~^<>'.includes(prev)
}

// 结尾关键字之后也允许正则：`return /re/`、`typeof /re/`、`case /re/:` 都很常见。
// 只看「前一个非空白字符」做不到这件事（前一个字符是字母），会把 `return /a\/b/` 的
// 斜杠当除号、把 `//` 当行注释 —— 静默吞掉本行剩余代码。
// 只认**整词**，`xreturn` / `myReturn` 不算；`)`、`]`、`}` 之后仍按除号处理：
// 放宽它们会把 `(a) / b` 这类真除法误判成正则，风险更大。
const ZR_REGEX_PREFIX_WORDS = /^(?:return|typeof|instanceof|in|of|new|delete|void|do|else|yield|await|case|throw)$/
export function zrRegexAllowedAtEnd(out) {
  let k = out.length - 1
  while (k >= 0 && /\s/.test(out[k])) k--
  if (k < 0) return true
  const ch = out[k]
  if ('([{,;:=!&|?+-*%~^<>'.includes(ch)) return true
  let j = k
  while (j >= 0 && /[A-Za-z0-9_$]/.test(out[j])) j--
  // `a.in / 2`、`x.return / 2`：点号后面是属性名，不是关键字。
  if (j >= 0 && (out[j] === '.' || out[j] === '?')) return false
  return ZR_REGEX_PREFIX_WORDS.test(out.slice(j + 1, k + 1))
}

/**
 * 去掉「不在字符串里」的行尾空白。
 *
 * 为什么需要：剥注释后那些整行注释会变成一串空格，git diff --check 会把新增行里的
 * 行尾空白判红（exit 2）。
 * 为什么不能直接 trim 每一行：多行模板串里的行尾空格是**产物的一部分**
 * （注入的 CSS 就长这样），trim 掉会改掉运行时输出，verify-css-text 的基线会立刻红。
 * 所以这里再走一遍字符串状态机：只有当行尾不在字符串/模板串里时才裁。
 *
 * @param {string} s - 剥完注释的代码。
 * @returns {string} 行尾空白被裁掉的代码；行数不变。
 */
export function trimTrailingOutsideStrings(s) {
  let out = ''
  let i = 0
  let quote = null
  const n = s.length
  while (i < n) {
    const c = s[i]
    if (quote) {
      out += c
      if (c === '\\') { out += s[i + 1] ?? ''; i += 2; continue }
      if (c === quote) quote = null
      i++
      continue
    }
    if (c === '"' || c === "'" || c === '`') { quote = c; out += c; i++; continue }
    if (c === '/' && s[i + 1] === '/') {
      // 行注释**原样保留**：这一遍只负责裁行尾空白，不负责删内容。
      // （第一遍已经把普通注释剥掉了，留在这里的只有 // #region 这类承重标记。）
      const e = s.indexOf('\n', i)
      const end = e < 0 ? n : e
      out += s.slice(i, end)
      i = end
      continue
    }
    if (c === '/' && s[i + 1] === '*') {
      const e = s.indexOf('*/', i + 2)
      const end = e < 0 ? n : e + 2
      out += s.slice(i, end)
      i = end
      continue
    }
    if (c === '/') {
      if (zrRegexAllowedAtEnd(out)) {
        let j = i + 1
        let inClass = false
        while (j < n) {
          const d = s[j]
          if (d === '\\') { j += 2; continue }
          if (d === '[') inClass = true
          else if (d === ']') inClass = false
          else if (d === '/' && !inClass) { j++; break }
          else if (d === '\n') break
          j++
        }
        out += s.slice(i, j)
        i = j
        continue
      }
    }
    if (c === '\n') {
      // 行尾空白：只在不在字符串里时才裁。
      out = out.replace(/[ \t]+$/, '')
      out += c
      i++
      continue
    }
    out += c
    i++
  }
  return out
}

/**
 * 剥注释（保正则、保行号）。
 * @param {string} s - 源码文本。
 * @returns {string} 去掉注释后的文本；**行数与输入相同**。
 */
export function stripForBuild(s) {
  return trimTrailingOutsideStrings(stripCommentsKeepCode(s));
}

/**
 * 剥注释的内部实现（保正则、保行号、不动行尾空白）。
 * @param {string} s - 源码文本。
 * @returns {string} 去掉注释后的文本；**行数与输入相同**。
 */
export function stripCommentsKeepCode(s) {
  let out = ''
  let i = 0
  let quote = null // ' | " | `
  const n = s.length
  while (i < n) {
    const c = s[i]
    const nx = s[i + 1]
    if (quote) {
      out += c
      if (c === '\\') { out += nx ?? ''; i += 2; continue }
      if (c === quote) quote = null
      i++
      continue
    }
    // 行注释：整行清空，但保留换行（行号不变）。
    if (c === '/' && nx === '/') {
      const e = s.indexOf('\n', i);
      const end = e < 0 ? n : e;
      const line = s.slice(i, end);
      // **例外：`// #region` / `// #endregion` 标记原样保留。**
      // 它们不是普通注释，是**承重契约**：仓里 10+ 个脚本靠它们从 client.js 里抠实现
      // （verify-contrast / coverage-report / test-derive / test-autoslot / test-palette-anchors /
      // test-relations / test-gen-params / test-font-inject / test-palette-tier …）。
      // 剥掉它们 = 门禁当场报「找不到标记」。这几行总共不到 20 行，留着不费体积。
      if (/^\/\/\s*#(end)?region\b/.test(line)) {
        out += line;
      } else {
        out += ' '.repeat(end - i);
      }
      i = end;
      continue;
    }
    // 块注释：内容清空，**换行保留**（行号不变）。
    if (c === '/' && nx === '*') {
      const e = s.indexOf('*/', i + 2)
      const end = e < 0 ? n : e + 2
      const chunk = s.slice(i, end)
      // 保留每一个换行，其余换成空格（避免把两段代码粘到同一行）。
      out += chunk.replace(/[^\n]/g, ' ')
      i = end
      continue
    }
    // 字符串 / 模板串
    if (c === '"' || c === "'" || c === '`') { quote = c; out += c; i++; continue }
    // 正则字面量：整段保留（内部若含 // 或 /* 不当注释处理）。
    if (c === '/') {
      if (zrRegexAllowedAtEnd(out)) {
        out += c              // 正则的**开头斜杠**必须写进输出（漏写会把 /re/ 变成 re）
        let j = i + 1
        let inClass = false
        while (j < n) {
          const d = s[j]
          if (d === '\\') { out += s.slice(j, j + 2); j += 2; continue }
          if (d === '[') inClass = true
          else if (d === ']') inClass = false
          else if (d === '/' && !inClass) { out += d; j++; break }
          else if (d === '\n') break // 不合法正则：到此为止，别吞后面的代码
          out += d
          j++
        }
        i = j
        continue
      }
    }
    out += c
    i++
  }
  return out
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) {
  const src = readFileSync(0, 'utf8')
  writeFileSync(1, stripForBuild(src), 'utf8')
}
