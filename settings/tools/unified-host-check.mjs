import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'

// tools/ is a separate test tool package; never resolve the deprecated settings/index.js here.
const root = new URL('../../', import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'))
const { apply, inject } = await import(new URL(manifest.main, root).href)

assert.deepEqual(Array.from(inject), ['webServer', 'commands'])
const upstream = createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json')
  const data = req.method === 'GET' && req.url === '/api/v1/stats/memories' ? { status: 'ok', result: {} } : { status: 'ok', result: [] }
  res.end(JSON.stringify(data))
})
await new Promise(resolve => upstream.listen(0, '127.0.0.1', resolve))
const previousUrl = process.env.OPENVIKING_URL
process.env.OPENVIKING_URL = `http://127.0.0.1:${upstream.address().port}`
try {
  for (let i = 0; i < 2; i++) {
    const routes = new Map()
    let command
    const cleanup = []
    const ctx = {
      logger: {},
      webServer: { register({ path, handler }) { assert(!routes.has(path)); routes.set(path, handler); return () => routes.delete(path) } },
      commands: { register(value) { assert.equal(value.name, 'ov'); command = value; return () => { command = undefined } } },
      effect(fn) { cleanup.push(fn()) },
      inject() {}, get() {},
    }
    apply(ctx)
    assert.deepEqual([...routes.keys()].sort(), ['/api/openviking/session', '/api/openviking/status', '/api/openviking/tasks/repair'])
    assert.equal(typeof command.handler, 'function')
    for (const [route, handler] of routes) {
      const response = await new Promise((resolve, reject) => {
        const body = { payload: route.endsWith('/repair') ? { dryRun: true } : { action: 'status' } }
        const req = {
          method: route.endsWith('/session') || route.endsWith('/repair') ? 'POST' : 'GET',
          url: route, headers: {},
          async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)) },
        }
        const res = {
          writeHead(status, headers) { this.status = status; assert.match(headers['content-type'], /json/) },
          end(text) { resolve({ status: this.status, json: JSON.parse(text) }) },
        }
        handler(req, res)
      })
      assert.equal(response.status, 200, route)
      assert(response.json, route)
    }
    const error = await command.handler({ rawInput: 'keep', agent: {} })
    assert.equal(error.kind, 'error')
    cleanup.forEach(fn => fn())
    assert.equal(routes.size, 0)
    assert.equal(command, undefined)
  }
  console.log('Host: two independent applies, three routes queried, /ov missing-session guard and complete cleanup')
} finally {
  if (previousUrl === undefined) delete process.env.OPENVIKING_URL
  else process.env.OPENVIKING_URL = previousUrl
  await new Promise(resolve => upstream.close(resolve))
}
