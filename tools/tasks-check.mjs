/**
 * 宿主任务汇总回归检查：用本地假 OpenViking 服务喂真实 `/tasks` 与 `/sessions`
 * 响应，验证界面所依赖的原始失败记录数与待处理数口径。
 */

import assert from 'node:assert/strict'
import { createServer } from 'node:http'

const plugin = await import('../index.js')
const { collectTasks } = plugin
assert.equal(typeof collectTasks, 'function', 'host must expose collectTasks for task summary verification')

function task(id, status, updatedAt, extra = {}) {
  return {
    task_id: id,
    task_type: 'session_commit',
    status,
    stage: status === 'completed' ? 'completed' : 'failed',
    resource_id: `demo-session-${id}`,
    created_at_iso: updatedAt,
    updated_at_iso: updatedAt,
    processing_seconds: 1,
    error: status === 'failed' ? 'historical quota failure' : '',
    ...extra,
  }
}

async function withServer({ tasks, sessions }, run) {
  const seen = []
  const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1')
    seen.push(url.pathname + url.search)
    response.setHeader('content-type', 'application/json')
    if (url.pathname === '/api/v1/tasks') {
      const limit = Number(url.searchParams.get('limit') ?? 100)
      response.end(JSON.stringify({ status: 'ok', result: tasks.slice(0, limit) }))
      return
    }
    if (url.pathname.startsWith('/api/v1/sessions/')) {
      const sessionId = decodeURIComponent(url.pathname.slice('/api/v1/sessions/'.length))
      response.end(JSON.stringify({ status: 'ok', result: sessions[sessionId] ?? {} }))
      return
    }
    response.statusCode = 404
    response.end(JSON.stringify({ status: 'error', error: 'not found' }))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const baseUrl = `http://127.0.0.1:${server.address().port}`
  try {
    return await run(baseUrl, seen)
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  }
}

// 35 条历史失败都已恢复：原始失败记录仍为 35，但待处理必须是 0，不能只判定前 30 条。
{
  const failedAt = '2026-12-19T15:00:00.000Z'
  const tasks = Array.from({ length: 35 }, (_, index) => task(String(index).padStart(3, '0'), 'failed', failedAt))
  const sessions = Object.fromEntries(
    tasks.map((item) => [item.resource_id, { last_commit_at: '2026-12-20T17:00:00.000Z', pending_tokens: 0 }]),
  )
  await withServer({ tasks, sessions }, async (baseUrl, seen) => {
    const summary = await collectTasks(baseUrl, 'demo-key')
    assert.ok(seen.some((path) => path.includes('/api/v1/tasks?limit=200')), `task query must use the server maximum, saw: ${seen[0]}`)
    assert.equal(summary.counts.failed, 35, 'recorded failures stay visible as history')
    assert.equal(summary.counts.unresolved, 0, 'all 35 covered failures must be classified, not only the first 30')
  })
}

// 5 条待处理在前、30 条已覆盖在后：待处理只能是 5；后 30 条不能被漏判成待处理。
{
  const failedAt = '2026-12-19T15:00:00.000Z'
  const tasks = Array.from({ length: 35 }, (_, index) => task(String(index).padStart(3, '0'), 'failed', failedAt))
  const sessions = Object.fromEntries(
    tasks.map((item, index) => [
      item.resource_id,
      index < 5
        ? { last_commit_at: '2026-12-18T00:00:00.000Z', pending_tokens: 420 }
        : { last_commit_at: '2026-12-20T17:00:00.000Z', pending_tokens: 0 },
    ]),
  )
  await withServer({ tasks, sessions }, async (baseUrl) => {
    const summary = await collectTasks(baseUrl, 'demo-key')
    assert.equal(summary.counts.failed, 35)
    assert.equal(summary.counts.unresolved, 5, 'only still-open failures are actionable')
  })
}

// 旧失败记录排在 80 条近期完成记录之后：只取 100 条会漏掉 15 条历史失败，取 200 条才是完整窗口。
{
  const completed = Array.from({ length: 80 }, (_, index) => task(`c${index}`, 'completed', '2026-12-21T00:00:00.000Z'))
  const failed = Array.from({ length: 35 }, (_, index) => task(`f${index}`, 'failed', '2026-12-19T15:00:00.000Z'))
  const tasks = [...completed, ...failed]
  const sessions = Object.fromEntries(
    failed.map((item) => [item.resource_id, { last_commit_at: '2026-12-20T17:00:00.000Z', pending_tokens: 0 }]),
  )
  await withServer({ tasks, sessions }, async (baseUrl) => {
    const summary = await collectTasks(baseUrl, 'demo-key')
    assert.equal(summary.counts.total, 115, 'summary window must reach beyond the newest 100 tasks')
    assert.equal(summary.counts.failed, 35, 'older recorded failures must not silently disappear from task details')
    assert.equal(summary.counts.unresolved, 0)
  })
}

console.log('tasks-check: ok')
