#!/usr/bin/env node
/**
 * 剥掉 JS 源码里的行注释、块注释与正则字面量，保留字符串字面量。
 *
 * 为什么要有这个共享件：仓库里已经有几道门需要在「**代码**」而非「注释」上做判定，
 * 各自实现一遍必然漂：
 *   · verify-i18n.mjs —— 统计含 CJK 的**字符串字面量**（注释里的中文不算）
 *   · verify-assets.mjs —— 判定「客户端还在用根绝对路径的资源引用」
 *     （注释里为了说明而写的 '/dsh-zhuoer-theme/assets/…' 不该被判红）
 *
 * 为什么要认正则：源码里有 `replace(/\"/g, '')` 这类带引号的正则，
 * 字符级的剥法会把正则里的引号当成字符串开头，一路吞到下一个引号，
 * 中间的注释与代码会被算成「一个含中文的字符串」——门槛数字会随无关改动漂。
 *
 * 字符串里的 // 不能被当注释：状态机在字符串内时优先处理转义与收尾引号。
 */

/**
 * 判断某个字符之前是否允许出现正则字面量。
 * 规则：前面是运算符/分隔符（或是开头）时，'/' 开的是正则；否则是除号。
 * @param {string} prev - 前一个非空白字符。
 * @returns {boolean} 是否允许按正则字面量处理。
 */
function regexAllowedAfter(prev) {
  if (!prev) return true
  return '([{,;:=!&|?+-*%~^<>'.includes(prev)
}

/**
 * 剥注释与正则字面量。
 * @param {string} s - 源码文本。
 * @returns {string} 只保留代码与字符串字面量的文本（长度与输入不同，位置会变）。
 */
export function stripComments(s) {
  let out = ''
  let i = 0
  let quote = null
  while (i < s.length) {
    const c = s[i]
    const n = s[i + 1]
    if (quote) {
      out += c
      if (c === '\\') { out += n ?? ''; i += 2; continue }
      if (c === quote) quote = null
      i++
      continue
    }
    if (c === '"' || c === "'" || c === '`') { quote = c; out += c; i++; continue }
    if (c === '/' && n === '/') { const e = s.indexOf('\n', i); i = e < 0 ? s.length : e; continue }
    if (c === '/' && n === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 2; continue }
    if (c === '/') {
      // 前面是运算符/分隔符时，'/' 开的是正则字面量：整段跳过（含字符类与转义）。
      let k = out.length - 1
      while (k >= 0 && /\s/.test(out[k])) k--
      if (regexAllowedAfter(k >= 0 ? out[k] : '')) {
        let j = i + 1
        let inClass = false
        while (j < s.length) {
          const d = s[j]
          if (d === '\\') { j += 2; continue }
          if (d === '[') inClass = true
          else if (d === ']') inClass = false
          else if (d === '/' && !inClass) break
          else if (d === '\n') break
          j++
        }
        i = j + 1
        while (i < s.length && /[a-z]/.test(s[i])) i++
        continue
      }
    }
    out += c
    i++
  }
  return out
}

export default stripComments
