/**
 * 从当前 settings/index.js（宿主设置与修复）与现有统一 index.js 中的 /ov 命令段
 * 组装单包宿主入口。命令段源自 command/index.js，标识符已加 _OV 后缀避免冲突。
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const settings = readFileSync(join(repoRoot, 'settings/index.js'), 'utf8')
const current = readFileSync(join(repoRoot, 'index.js'), 'utf8')
const marker = 'var REQUEST_TIMEOUT_MS_OV = 8e3;'
const cmdStart = current.indexOf(marker)
const expStart = current.lastIndexOf('export {')
if (cmdStart < 0 || expStart < cmdStart) throw new Error('command segment not found')

const cmd = current.slice(cmdStart, expStart).replace(/^var inject = .*$/gm, '').trim()
const settingsPart = settings
  .replace(/export const name = 'openviking-settings'\r?\n\r?\n/, '')
  .replace(/export const inject = \['webServer'\]/, "const inject = ['webServer', 'commands']")
  .replace(/export function apply\(ctx\) \{/, 'function applySettings(ctx) {')
  .replace(/export async function collectTasks\(/, 'async function collectTasks(')
const leftover = settingsPart.split(/\r?\n/).filter(line => /^export /.test(line))
if (leftover.length) throw new Error('unexpected export left in settings segment: ' + leftover.join(' | '))

const unified = `// Unified host: settings/index.js + command/index.js (/ov), single DSH bundle.\n${settingsPart.trimStart()}\n${cmd}\nexport { apply, inject };\n`
writeFileSync(join(repoRoot, 'index.js'), unified)
console.log(`rebuilt index.js: ${unified.split('\n').length} lines, ${Buffer.byteLength(unified)} bytes`)
