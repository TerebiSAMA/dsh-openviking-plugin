/**
 * 假的 OpenViking 服务：只为生成**脱敏**的界面截图与离线自检（不连真实实例、不含真实数据）。
 *
 * 用法：node tools/fake-openviking.mjs --port 19330
 * 然后让 DSH 用环境变量指过来：
 *   OPENVIKING_URL=http://127.0.0.1:19330  OPENVIKING_API_KEY=demo  dsh --profile web
 */

import { createServer } from 'node:http'

const port = Number(process.argv.includes('--port') ? process.argv[process.argv.indexOf('--port') + 1] : '19330')

const now = Date.now()
const iso = (offsetMinutes) => new Date(now - offsetMinutes * 60_000).toISOString()

const sessions = [
  { session_id: 'demo-session-a1b2c3', uri: 'viking://user/demo/sessions/a1b2c3', mod_time: iso(2) },
  { session_id: 'demo-session-d4e5f6', uri: 'viking://user/demo/sessions/d4e5f6', mod_time: iso(19) },
  { session_id: 'demo-session-g7h8i9', uri: 'viking://user/demo/sessions/g7h8i9', mod_time: iso(47) },
  { session_id: 'demo-session-j1k2l3', uri: 'viking://user/demo/sessions/j1k2l3', mod_time: iso(160) },
]

const queueTable = [
  '|   Queue   | Pending | In Progress | Processed | Requeued | Errors | Total |',
  '| --------- | ------- | ----------- | --------- | -------- | ------ | ----- |',
  '| TOTAL     | 0       | 1           | 214       | 0        | 0      | 215   |',
].join('\n')

/** 演示用的后台任务。错误文本全部是构造出来的，不含任何真实环境信息。 */
const tasks = [
  {
    task_id: 'demo-task-0001',
    task_type: 'session_commit',
    status: 'completed',
    stage: 'completed',
    resource_id: 'demo-session-a1b2c3',
    created_at: now - 42 * 60_000,
    updated_at: now - 40 * 60_000,
    processing_seconds: 96.4,
    created_at_iso: iso(42),
    updated_at_iso: iso(40),
    error: null,
  },
  {
    task_id: 'demo-task-0002',
    task_type: 'session_commit',
    status: 'failed',
    stage: 'failed',
    resource_id: 'demo-session-d4e5f6',
    created_at: now - 180 * 60_000,
    updated_at: now - 175 * 60_000,
    processing_seconds: 312.8,
    created_at_iso: iso(180),
    updated_at_iso: iso(175),
    error:
      "Memory extraction aborted: Response was cut off by the output-token budget (finish_reason='length', output cap=32768 tokens, completion_tokens=32768). Raise vlm.max_tokens in ov.conf or reduce the memory context before retrying.",
  },
  {
    task_id: 'demo-task-0003',
    task_type: 'session_commit',
    status: 'failed',
    stage: 'failed',
    resource_id: 'demo-session-g7h8i9',
    created_at: now - 60 * 24 * 60_000,
    updated_at: now - 60 * 24 * 60_000 + 60_000,
    processing_seconds: 1.2,
    created_at_iso: iso(60 * 24),
    updated_at_iso: iso(60 * 24 - 1),
    error: "Error code: 401 - {'type': 'error', 'error': {'type': 'authorized_error', 'message': 'invalid api key (2049)'}}",
  },
  {
    task_id: 'demo-task-0004',
    task_type: 'session_commit',
    status: 'running',
    stage: 'extracting',
    resource_id: 'demo-session-j1k2l3',
    created_at: now - 5 * 60_000,
    updated_at: now - 1 * 60_000,
    processing_seconds: 240,
    created_at_iso: iso(5),
    updated_at_iso: iso(1),
    error: null,
  },
  {
    task_id: 'demo-task-0005',
    task_type: 'content_write',
    status: 'completed',
    stage: 'completed',
    resource_id: 'viking://user/demo/resources/demo/notes/demo.md',
    created_at: now - 8 * 60 * 60_000,
    updated_at: now - 8 * 60 * 60_000 + 90_000,
    processing_seconds: 90,
    created_at_iso: iso(8 * 60),
    updated_at_iso: iso(8 * 60 - 1.5),
    error: null,
  },
  {
    task_id: 'demo-task-0006',
    task_type: 'session_commit',
    status: 'failed',
    stage: 'failed',
    resource_id: 'demo-session-j1k2l3',
    created_at: now - 12 * 60 * 60_000,
    updated_at: now - 12 * 60 * 60_000 + 60_000,
    processing_seconds: 60,
    created_at_iso: iso(12 * 60),
    updated_at_iso: iso(12 * 60 - 1),
    error: 'Error code: 500 - internal error',
  },
]

/** 会话详情：用于「已被后续提交覆盖」与「没有待提交内容」的判断。 */
const sessionDetails = {
  'demo-session-a1b2c3': { last_commit_at: iso(40), pending_tokens: 0, commit_count: 3 },
  'demo-session-d4e5f6': { last_commit_at: iso(60 * 30), pending_tokens: 4200, commit_count: 2 },
  'demo-session-g7h8i9': { last_commit_at: iso(60 * 24 - 5), pending_tokens: 0, commit_count: 1 },
  'demo-session-j1k2l3': { last_commit_at: iso(800), pending_tokens: 0, commit_count: 4 },
}

const routes = {
  '/health': {
    healthy: true,
    status: 'healthy',
    version: 'v0.5.3',
    auth_mode: 'api_key',
  },
  '/ready': {
    status: 'ready',
    checks: {
      agfs: { status: 'ok', checks: {} },
      vectordb: 'ok',
      api_key_manager: 'ok',
      embedding: 'ok',
      ollama: 'ok',
    },
  },
  '/api/v1/stats/memories': {
    total_memories: 128,
    by_category: { entities: 52, events: 61, preferences: 15 },
    hotness_distribution: { hot: 8, warm: 96, cold: 24 },
    staleness: { fresh: 100, aging: 21, stale: 7 },
  },
  '/api/v1/sessions': sessions,
  '/api/v1/observer/queue': {
    is_healthy: true,
    has_errors: false,
    status: queueTable,
  },
}

/** 任务列表：支持 `status` 过滤。 */
function taskList(url) {
  const status = new URL(url, 'http://127.0.0.1').searchParams.get('status')
  if (!status) return tasks
  return tasks.filter((task) => task.status === status)
}

/**
 * 读请求体。
 * @param req - Node 请求。
 * @returns 请求体文本。
 */
async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  return Buffer.concat(chunks).toString('utf8')
}

const server = createServer(async (req, res) => {
  const url = req.url ?? '/'
  const path = url.split('?')[0]
  const reply = (status, body) => {
    res.writeHead(status, { 'content-type': 'application/json', 'access-control-allow-origin': '*' })
    res.end(JSON.stringify(body))
  }

  if (path === '/api/v1/tasks' && req.method === 'GET') {
    reply(200, { status: 'ok', result: taskList(url) })
    return
  }

  const commitMatch = /^\/api\/v1\/sessions\/([^/]+)\/commit$/.exec(path)
  if (commitMatch !== null && req.method === 'POST') {
    await readBody(req)
    reply(200, {
      status: 'ok',
      result: { task_id: `demo-retry-${Date.now()}`, session_id: decodeURIComponent(commitMatch[1]) },
    })
    return
  }

  const sessionMatch = /^\/api\/v1\/sessions\/([^/]+)$/.exec(path)
  if (sessionMatch !== null && req.method === 'GET') {
    const id = decodeURIComponent(sessionMatch[1])
    const detail = sessionDetails[id]
    if (!detail) {
      reply(404, { detail: 'session not found' })
      return
    }
    reply(200, { status: 'ok', result: { session_id: id, ...detail } })
    return
  }

  const body = routes[path]
  if (!body) {
    reply(404, { error: 'not found' })
    return
  }
  reply(200, body)
})

server.listen(port, '127.0.0.1', () => {
  console.log(`假的 OpenViking 已启动：http://127.0.0.1:${port}（演示数据，无真实内容）`)
})