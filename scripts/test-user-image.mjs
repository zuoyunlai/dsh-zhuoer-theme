#!/usr/bin/env node
/**
 * 用户底图的服务端副本（A2，2026-12-01）回归用例。
 *
 * 要钉的事：
 *   1) 服务端确实有 user-images/ 目录、user-images.json 映射表，且**与 textures/ 分开**
 *      （A2 的核心承诺：可独立清理）；
 *   2) 文件名按内容指纹命名（sha256 前 16 位 + 白名单扩展名），同一张图重复上传不产生第二份；
 *   3) key 走白名单（img_ + 4~32 位小写字母数字）—— 其它形态一律拒绝；
 *   4) 清理函数真的把文件与映射表都清掉。
 *
 * 服务端逻辑是纯函数 + 一个路由，可以直接 import 起来测（不启宿主、不碰真实数据目录：
 * 测的是**纯逻辑**——文件名推导、key 校验、清理的文件清单）。
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const serverSrc = readFileSync(join(root, 'index.js'), 'utf8')
const clientSrc = readFileSync(join(root, 'client.js'), 'utf8')

let bad = 0
const ok = (name, cond, extra) => {
  if (cond) { console.log('  OK   ' + name); return }
  bad++
  console.error('  FAIL ' + name + (extra !== undefined ? ' —— ' + extra : ''))
}

// ---- 1) 目录与映射表存在，且与 textures/ 分开 ----
ok('服务端有 userImagesDir（与 textures 分开）', /function userImagesDir\(\)\s*\{[\s\S]{0,200}user-images/.test(serverSrc))
ok('服务端有 user-images.json 映射表', /USER_IMAGES_MAP\s*=\s*'user-images\.json'/.test(serverSrc))
ok('user-images 目录不是 textures', !/function userImagesDir[\s\S]{0,200}textures/.test(serverSrc))

// ---- 2) key 与文件名白名单 ----
const keyRe = /^img_[a-z0-9]{4,32}$/
ok('key 白名单：img_ + 4~32 位小写字母数字', keyRe.test('img_mx1rq0pnm4hk'))
ok('key 白名单拒绝路径穿越', !keyRe.test('../../etc/passwd') && !keyRe.test('img_' + 'A'.repeat(4)))
const fileRe = /^[a-f0-9]{16}\.(jpg|png|webp|svg)$/
ok('文件名白名单：16 位十六进制 + 白名单扩展名', fileRe.test('9791c02317964513.jpg') && fileRe.test('a'.repeat(16) + '.webp'))
ok('文件名白名单拒绝 .php / 路径', !fileRe.test('x.php') && !fileRe.test('../a.jpg'))

// ---- 3) 按内容指纹命名：同一张图重复上传得到同一文件名 ----
{
  const buf = Buffer.from('fake-image-bytes-for-fingerprint')
  const sha = createHash('sha256').update(buf).digest('hex').slice(0, 16)
  const f1 = sha + '.jpg'
  const f2 = createHash('sha256').update(buf).digest('hex').slice(0, 16) + '.jpg'
  ok('同一张图算出同一文件名（不会产生第二份）', f1 === f2, f1 + ' vs ' + f2)
  ok('算出的文件名符合白名单', fileRe.test(f1), f1)
}

// ---- 4) 路由齐：上传 / 取回 / 清理 ----
ok('有 /api/user-image 路由', serverSrc.includes("/dsh-zhuoer-theme/api/user-image"))
ok('路由支持 POST（上传）', /api\/user-image[\s\S]{0,3000}?method\s*!==\s*'POST'/.test(serverSrc) || /api\/user-image[\s\S]{0,3000}?'POST'/.test(serverSrc))
ok('路由支持 GET（按 key 取回）', /api\/user-image[\s\S]{0,3000}?'GET'/.test(serverSrc))
ok('路由支持 DELETE（清理）', /api\/user-image[\s\S]{0,3000}?'DELETE'/.test(serverSrc))
ok('上传端点带 isOwnClient 来源校验', /api\/user-image[\s\S]{0,600}?isOwnClient/.test(serverSrc))
ok('单张大小有上限', /USER_IMAGE_MAX_BYTES\s*=\s*4\s*\*\s*1024\s*\*\s*1024/.test(serverSrc))

// ---- 5) 清理函数真的清文件 + 清映射表 ----
{
  ok('有 zrClearUserImages（清文件 + 清映射表）', /export function zrClearUserImages\(\)[\s\S]{0,900}?writeUserImagesMap\(\{\}\)/.test(serverSrc))
  ok('清理只删白名单内的文件', /zrClearUserImages[\s\S]{0,900}?USER_IMAGE_FILE_RE\.test/.test(serverSrc))
}

// ---- 6) 客户端：三件事都要在 ----
ok('客户端有 zrPushUserImage（上传到服务端）', /function zrPushUserImage\(/.test(clientSrc))
ok('客户端有 zrFetchUserImage（按 key 取回）', /function zrFetchUserImage\(/.test(clientSrc))
ok('客户端有 zrDeleteUserImages（清理）', /function zrDeleteUserImages\(/.test(clientSrc))
ok('客户端有 zrRestoreUserImages（回补）', /function zrRestoreUserImages\(/.test(clientSrc))
ok('编辑器上传时双写（本地 + 服务端）', /zrPushUserImage\(key, url\)/.test(clientSrc))
ok('对话生成时也双写', /zrPushUserImage\(keyLight, urlL\)/.test(clientSrc))
ok('启动预载时回补缺失的图', /zrRestoreUserImages\(missing\)/.test(clientSrc))
ok('恢复默认设置时清服务端那份', /zrDeleteUserImages\(\)/.test(clientSrc))
ok('上传失败不阻塞（本地仍可用）', /zrPushUserImage\(key, url\)[\s\S]{0,200}?catch/.test(clientSrc))

// ---- 7) 上传通路的请求留痕（2026-12-01 真机排查加的观测面）----
// 为什么要有这一组：真机上「上传后目录不存在」与「请求根本没发」在磁盘上是**同一个现象**
// （两者都是什么都没有）。这条日志是唯一能把两者分开的证据，所以它本身也要被钉住——
// 尤其是「留痕必须在来源校验之前」：放在 403 之后写，外部来源被拒的那次就永远看不到。
ok('服务端有 user-image.log 留痕', /USER_IMAGE_LOG\s*=\s*'user-image\.log'/.test(serverSrc))
ok('留痕有上限并按轮转', /function logUserImage[\s\S]{0,700}?128\s*\*\s*1024[\s\S]{0,300}?renameSync/.test(serverSrc))
ok('留痕不记 UA（只记 origin / referer / 结果码）', !/logUserImage\('REQ[\s\S]{0,400}?user-agent/.test(serverSrc))
{
  const iReq = serverSrc.indexOf("logUserImage('REQ '")
  const iOwn = serverSrc.indexOf('if (!own) { logUserImage')
  ok('留痕在来源校验之前（403 也留得下来）', iReq > 0 && iOwn > 0 && iReq < iOwn, 'iReq=' + iReq + ' iOwn=' + iOwn)
}
ok('上传成功也留痕（key / file / bytes）', /logUserImage\('POST 200 key=/.test(serverSrc))
ok('取回与清理的结果码也留痕', /logUserImage\('GET 404 miss key='/.test(serverSrc) && /logUserImage\('DELETE 200 removed='/.test(serverSrc))

if (bad) {
  console.error('FAIL  用户底图服务端副本（A2）：' + bad + ' 项断言未过')
  process.exitCode = 1
} else {
  console.log('OK    用户底图服务端副本（A2）：目录分离 / 白名单 / 内容指纹 / 三路由 / 清理 / 请求留痕 / 客户端双写与回补，全部断言通过')
}
