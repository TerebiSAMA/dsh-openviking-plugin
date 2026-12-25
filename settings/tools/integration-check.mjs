/**
 * 统一单包验收契约：单客户端入口、单补丁成员、两条宿主能力、离线任务与修复行为。
 * 只连接环回模拟服务，不读真实凭据、不访问真实 OpenViking、不触发本地会话删除。
 */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pathToFileURL } from 'node:url'

const testDir = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(testDir, '..', '..')
const packageName = '@openviking/dsh-plugin'
const readJson = (rel) => JSON.parse(readFileSync(join(repoRoot, rel), 'utf8'))

let passed = 0
const test = async (name, fn) => {
  await fn()
  passed += 1
  console.log(`PASS ${name}`)
}

const pkg = readJson('package.json')
const exportsMap = pkg.exports ?? {}
const patchText = readFileSync(join(repoRoot, 'cordis.patch.yml'), 'utf8')
const manifest = [...patchText.matchAll(/^[ ]*- id:\s*([\w-]+)\s*\r?\n[ ]*name:\s*['"]?([\w@\/.-]+)/gm)].map(([, id, name]) => ({ id, name }))

await test('单包清单与补丁：只有一个客户端入口和一条自动装载成员', () => {
  assert.equal(pkg.name, packageName)
  assert.equal(pkg.main, './index.js')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.equal(pkg.dsh.client.immediately, true)
  assert.deepEqual(Object.keys(exportsMap).sort(), ['.', './client', './icon', './locale/*.json', './package.json'])
  assert.equal(exportsMap['./client'], './client.js')
  for (const name of pkg.files) assert.ok(name && !name.includes('..') && !name.startsWith('/'), name)
  assert.deepEqual(manifest, [{ id: 'openviking-settings', name: packageName }])
})

const host = await import(pathToFileURL(join(repoRoot, 'index.js')).href)

function fakeHost() {
  const routes = new Map()
  const commands = new Map()
  const injected = []
  const cleanups = []
  const ctx = {
    webServer: { register({ path, handler }) { routes.set(path, handler); return () => routes.delete(path) } },
    commands: { register(command) { commands.set(command.name, command); return () => commands.delete(command.name) } },
    inject(deps, callback) { injected.push(deps) },
    effect(fn) { const cleanup = fn(); if (typeof cleanup === 'function') cleanups.push(cleanup) },
    logger: {},
    emit: () => { throw new Error('offline test cannot emit') },
  }
  const dispose = host.apply(ctx)
  return { routes, commands, injected, cleanups, dispose, ctx }
}

const first = fakeHost()
const second = fakeHost()

await test('同一包 apply 挂载设置与命令，清理独立', () => {
  assert.deepEqual([...first.routes.keys()].sort(), ['/api/openviking/session', '/api/openviking/status', '/api/openviking/tasks/repair'])
  assert.deepEqual([...first.commands.keys()], ['ov'])
  assert.equal(first.commands.get('ov').name, 'ov')
  assert.equal(first.cleanups.length, 2, 'routes 与 ov 命令各有一个 effect 清理')
  first.cleanups.forEach(cleanup => cleanup())
  assert.equal(first.commands.size, 0)
  assert.equal(first.routes.size, 0)
  assert.equal(second.commands.size, 1, '释放第一套插件不影响另一个实例')
  assert.equal(second.routes.size, 3)
  assert.equal(first.injected.length, 1)
})

await test('统一命令处理：缺会话早退与全局导入不触发破坏性操作', async () => {
  const res = await second.commands.get('ov').handler({ rawInput: 'keep', agent: {} })
  assert.equal(res.kind, 'error')
  assert.match(res.text, /会话/)
})

await test('单个浏览器 bundle 同时提供设置界面与 /ov 按钮', () => {
  const clientSource = readFileSync(join(repoRoot, 'client.js'), 'utf8')
  const loads = [...clientSource.matchAll(/__ModuleLoader__\.load\(\{\s*id:\s*"([^"]+)"/g)].map(m => m[1])
  assert.deepEqual(loads, [packageName])
  for (const token of ['settings.section', 'sidebar.panellist', 'sidebar.right.pane.tab', 'conversation.input.left', 'ov-command']) {
    assert.ok(clientSource.includes(token), `client bundle missing ${token}`)
  }
})

await test('状态与修复只读判定：已被覆盖的失败任务不触发重放', async () => {
  let writes = 0
  const fail = { task_id: 'failed-demo', task_type: 'session_commit', status: 'failed', resource_id: 's-demo', updated_at_iso: '2026-12-20T01:00:00Z', error: 'failed' }
  const ok = { ...fail, task_id: 'ok-demo', status: 'completed', error: '' }
  const server = createServer((req, res) => {
    res.setHeader('content-type', 'application/json')
    const u = new URL(req.url, 'http://127.0.0.1')
    if (req.method !== 'GET') writes += 1
    if (u.pathname === '/api/v1/tasks') res.end(JSON.stringify({ status: 'ok', result: [fail, ok] }))
    else if (u.pathname.startsWith('/api/v1/sessions/')) res.end(JSON.stringify({ status: 'ok', result: { last_commit_at: '2026-12-20T02:00:00Z', pending_tokens: 0 } }))
    else if (/^\/api\/v1\/tasks\/[^/]+\/retry$/.test(u.pathname)) res.end(JSON.stringify({ status: 'ok', result: {} }))
    else { res.statusCode = 404; res.end(JSON.stringify({ status: 'error' })) }
  })
  await new Promise(r => server.listen(0, '127.0.0.1', r))
  const tmp = mkdtempSync(join(tmpdir(), 'ov-unified-homes-test-'))
  const oldEnv = { DOM: process.env.USERPROFILE, HOME: process.env.HOME, URL: process.env.OPENVIKING_URL, APP_URL: process.env.OPENVIKING_BASE_URL, KEY: process.env.OPENVIKING_API_KEY, TOKEN: process.env.OPENVIKING_BEARER_TOKEN }
  try {
    const falseHome = join(tmp, 'isolated')
    process.env.HOME = falseHome
    process.env.USERPROFILE = falseHome
    process.env.OPENVIKING_URL = `http://127.0.0.1:${server.address().port}`
    process.env.OPENVIKING_API_KEY = 'offline-test-key'
    delete process.env.OPENVIKING_BASE_URL
    delete process.env.OPENVIKING_BEARER_TOKEN
    const callRoute = (path, payload) => new Promise((resolveRet, reject) => {
      const handler = second.routes.get(path)
      const res = { setHeader() {}, writeHead() {}, end(data) { resolveRet(JSON.parse(data)) } }
      const req = {
        method: payload === null ? 'GET' : 'POST',
        socket: { remoteAddress: '127.0.0.1' },
        async *[Symbol.asyncIterator]() { if (payload !== null) yield Buffer.from(JSON.stringify({ type: 'client-request', rpcId: 'local-test', method: 'POST', payload })) }
      }
      try { handler(req, res) } catch (e) { reject(e) }
    })
    const status = await callRoute('/api/openviking/status', null)
    assert.equal(status.result.ok, true, JSON.stringify(status.result.error ?? status.result))
    assert.equal(status.result.value.tasks.failed.length, 1)
    const repair = await callRoute('/api/openviking/tasks/repair', { taskIds: [] })
    assert.equal(repair.result.ok, true)
    assert.equal(repair.result.value.requested, 2)
    assert.equal(repair.result.value.retried, 0)
    assert.equal(repair.result.value.covered, 1)
    assert.equal(writes, 0, '已被成功提交覆盖的失败任务不应被重放')
  } finally {
    process.env.HOME = oldEnv.HOME
    process.env.USERPROFILE = oldEnv.DOM
    for (const key of ['OPENVIKING_URL', 'OPENVIKING_BASE_URL', 'OPENVIKING_API_KEY', 'OPENVIKING_BEARER_TOKEN']) delete process.env[key]
    for (const [key, value] of [['OPENVIKING_URL', oldEnv.URL], ['OPENVIKING_BASE_URL', oldEnv.APP_URL], ['OPENVIKING_API_KEY', oldEnv.KEY], ['OPENVIKING_BEARER_TOKEN', oldEnv.TOKEN]]) if (value !== undefined) process.env[key] = value
    await new Promise((r, j) => server.close(e => e ? j(e) : r()))
    rmSync(tmp, { recursive: true, force: true })
  }
})

console.log(`\n${passed} integration checks passed`)
