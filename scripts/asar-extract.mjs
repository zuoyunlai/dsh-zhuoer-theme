#!/usr/bin/env node
/**
 * 从宿主 app.asar 里按结构化文件表精确抽取/检索文件。
 *
 * 为什么需要它：宿主把官方文档、校验器、包源码都打进 app.asar（一条 209MB 的二进制），
 * 现有的取证方式（gen-host-text.mjs）是按 latin1 把整包当文本流做正则扫描——查个别字符串
 * 够用，但「官方这篇文档怎么写的」需要按 offset 取单文件。asar 头部有完整文件表，
 * 这里解析它，不用把整包读进内存。
 *
 * 用法：
 *   node scripts/asar-extract.mjs list <路径子串> [--asar <path>]
 *   node scripts/asar-extract.mjs cat <包内完整路径> [--bytes N] [--asar <path>]
 *   node scripts/asar-extract.mjs grep <正则> [--all] [--ext md,ts,js] [--ctx N] [--max N] [--asar <path>]
 *
 * 默认检索范围是本包 docs/ 下的文档；`--all` 才搜全包（慢，且会把压缩过的 bundle 一起扫）。
 * 只读宿主文件，从不写入。
 */
import { openSync, readSync, closeSync, statSync } from 'node:fs'

const DEFAULT_ASAR = 'D:/Programs/DeepSeek Harness/resources/app.asar'

const argv = process.argv.slice(2)
const asarIdx = argv.indexOf('--asar')
const asarPath = asarIdx >= 0 ? argv[asarIdx + 1] : DEFAULT_ASAR
if (asarIdx >= 0) argv.splice(asarIdx, 2)
const bytesIdx = argv.indexOf('--bytes')
const bytesLimit = bytesIdx >= 0 ? Number(argv[bytesIdx + 1]) : 0
if (bytesIdx >= 0) argv.splice(bytesIdx, 2)
const ctxIdx = argv.indexOf('--ctx')
const ctxLines = ctxIdx >= 0 ? Number(argv[ctxIdx + 1]) : 0
if (ctxIdx >= 0) argv.splice(ctxIdx, 2)
const maxIdx = argv.indexOf('--max')
const maxHits = maxIdx >= 0 ? Number(argv[maxIdx + 1]) : 40
if (maxIdx >= 0) argv.splice(maxIdx, 2)
const extIdx = argv.indexOf('--ext')
const exts = extIdx >= 0 ? argv[extIdx + 1].split(',').map((s) => '.' + s.replace(/^\./, '')) : ['.md']
if (extIdx >= 0) argv.splice(extIdx, 2)
const all = argv.includes('--all')
const cmd = argv[0]
const arg = argv[1] || ''

const ASAR_HEADER_MAX = 64 * 1024 * 1024

function readHeader() {
  const fd = openSync(asarPath, 'r')
  try {
    const head = Buffer.alloc(16)
    readSync(fd, head, 0, 16, 0)
    const headerSize = head.readUInt32LE(4)
    const stringSize = head.readUInt32LE(12)
    if (stringSize <= 0 || stringSize > ASAR_HEADER_MAX) throw new Error('unexpected asar header size: ' + stringSize)
    const jsonBuf = Buffer.alloc(stringSize)
    readSync(fd, jsonBuf, 0, stringSize, 16)
    return JSON.parse(jsonBuf.toString('utf8'))
  } finally {
    closeSync(fd)
  }
}

const header = readHeader()
let baseOffset = 0
{
  const fd = openSync(asarPath, 'r')
  const head = Buffer.alloc(8)
  readSync(fd, head, 0, 8, 0)
  baseOffset = 8 + head.readUInt32LE(4)
  closeSync(fd)
}
if (baseOffset % 4 !== 0) baseOffset += 4 - (baseOffset % 4)

const flat = []
const walk = (node, prefix) => {
  if (node.files) {
    for (const [name, child] of Object.entries(node.files)) walk(child, prefix ? prefix + '/' + name : name)
  } else {
    flat.push({
      path: prefix,
      size: node.size == null ? null : Number(node.size),
      offset: node.offset == null ? null : Number(node.offset),
      unpacked: !!node.unpacked,
    })
  }
}
walk(header, '')

function readEntry(entry) {
  if (entry.unpacked) throw new Error('unpacked entry, read it from app.asar.unpacked: ' + entry.path)
  const fd = openSync(asarPath, 'r')
  try {
    const n = bytesLimit > 0 ? Math.min(entry.size, bytesLimit) : entry.size
    const buf = Buffer.alloc(n)
    readSync(fd, buf, 0, n, baseOffset + entry.offset)
    return buf
  } finally {
    closeSync(fd)
  }
}

const human = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MiB' : n >= 1024 ? (n / 1024).toFixed(1) + ' KiB' : n + ' B')

if (cmd === 'list') {
  const hit = arg ? flat.filter((f) => f.path.toLowerCase().includes(arg.toLowerCase())) : flat
  console.log('asar: ' + asarPath + ' (' + human(statSync(asarPath).size) + ')')
  console.log('entries: ' + flat.length + ', matched: ' + hit.length)
  for (const f of hit.slice(0, 400)) {
    console.log((f.unpacked ? '[unpacked] ' : '') + f.path + (f.size != null ? '  (' + human(f.size) + ')' : ''))
  }
  if (hit.length > 400) console.log('... and ' + (hit.length - 400) + ' more')
} else if (cmd === 'cat') {
  const entry = flat.find((f) => f.path === arg)
  if (!entry) {
    console.error('not found in asar: ' + arg)
    process.exit(1)
  }
  const buf = readEntry(entry)
  process.stdout.write('=== ' + entry.path + ' (' + human(entry.size) + ', shown ' + human(buf.length) + ') ===\n')
  process.stdout.write(buf.toString('utf8'))
  if (!buf.toString('utf8').endsWith('\n')) process.stdout.write('\n')
} else if (cmd === 'grep') {
  let re
  try {
    re = new RegExp(arg, 'i')
  } catch (e) {
    console.error('bad regex: ' + e.message)
    process.exit(2)
  }
  const scope = all
    ? flat.filter((f) => !f.unpacked && /\.(md|ts|tsx|js|mjs|cjs|json)$/.test(f.path))
    : flat.filter((f) => !f.unpacked && /\/docs\//.test(f.path) && exts.some((x) => f.path.endsWith(x)))
  let filesWithHits = 0
  let total = 0
  for (const entry of scope) {
    if (entry.size == null || entry.size > 8 * 1024 * 1024) continue
    let text
    try {
      text = readEntry(entry).toString('utf8')
    } catch {
      continue
    }
    const lines = text.split('\n')
    const hits = []
    for (let i = 0; i < lines.length; i++) {
      if (re.test(lines[i])) hits.push(i)
    }
    if (!hits.length) continue
    filesWithHits++
    for (const i of hits) {
      if (total >= maxHits) break
      const lo = Math.max(0, i - ctxLines)
      const hi = Math.min(lines.length - 1, i + ctxLines)
      for (let j = lo; j <= hi; j++) {
        const mark = j === i ? ':' : '-'
        console.log(entry.path + ':' + (j + 1) + mark + (lines[j].length > 300 ? lines[j].slice(0, 300) + '…' : lines[j]))
      }
      total++
    }
    if (total >= maxHits) break
  }
  console.log('\n-- ' + total + ' hit(s) in ' + filesWithHits + ' file(s); scope=' + (all ? 'all source-ish files' : 'docs/ ' + exts.join(',') + '; use --all for wider') + ' --')
} else {
  console.error('usage: node scripts/asar-extract.mjs <list|cat|grep> <arg> [--all] [--ext md,ts] [--ctx N] [--max N] [--bytes N] [--asar path]')
  process.exit(2)
}
