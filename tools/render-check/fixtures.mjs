/**
 * render-check 的演示夹具（宿主 `/api/openviking/*` 返回值）。
 *
 * 全部是假地址、假会话、假密钥片段；自检脚本会进公开仓库，不能出现真实环境信息。
 * 每个 check 都会拿到一份深拷贝，测试内可随意改，不会污染其它 check。
 */

/** 演示状态快照：队列有积压、任务有失败，覆盖「需要处理」的典型场景。 */
export const status = {
  url: 'http://127.0.0.1:1933',
  apiKeyMasked: 'demo…cret',
  apiKeyPresent: true,
  authMode: 'api_key',
  connected: true,
  version: 'v0.0.0-demo',
  healthStatus: 'ok',
  healthError: '',
  ready: {
    status: 'ready',
    checks: { agfs: { status: 'ok' }, vectordb: 'ok', embedding: 'ok', ollama: 'ok' },
  },
  readyError: '',
  memories: {
    total: 128,
    byCategory: { entities: 52, events: 61, preferences: 15 },
    hotness: { warm: 128 },
    staleness: {},
  },
  memoriesError: '',
  sessions: {
    total: 4,
    recentCount: 2,
    lastModified: '2026-01-01T00:00:00Z',
    recent: [
      { sessionId: 'demo-session-0001', uri: 'viking://user/demo/sessions/0001', modified: '2026-01-01T00:00:00Z' },
      { sessionId: 'demo-session-0002', uri: 'viking://user/demo/sessions/0002', modified: '2026-01-01T00:00:00Z' },
    ],
  },
  sessionsError: '',
  queue: { healthy: true, hasErrors: false, pending: 2, inProgress: 1, processed: 214, total: 217 },
  queueError: '',
  pendingLocal: 0,
  autoCapture: { enabled: true, source: 'default' },
  captureConfig: { commitTokenThreshold: 40000, captureMode: 'semantic' },
  tasks: {
    error: '',
    limit: 100,
    counts: { total: 7, pending: 0, running: 1, cancelling: 0, completed: 2, failed: 3, cancelled: 1, unknown: 0, unresolved: 2 },
    byType: { session_commit: 4, content_write: 2 },
    latestAt: '2026-01-01T00:00:00Z',
    recent: [
      {
        taskId: 'demo-task-0001',
        type: 'session_commit',
        status: 'completed',
        stage: 'completed',
        resourceId: 'demo-session-0001',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        durationSeconds: 96,
        error: '',
        cause: '',
      },
      {
        taskId: 'demo-task-0002',
        type: 'session_commit',
        status: 'running',
        stage: 'extracting',
        resourceId: 'demo-session-0002',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        durationSeconds: 12,
        error: '',
        cause: '',
      },
    ],
    failed: [
      {
        taskId: 'demo-task-0003',
        type: 'session_commit',
        status: 'failed',
        stage: 'failed',
        resourceId: 'demo-session-0003',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        durationSeconds: 312,
        error: 'Response was cut off by the output-token budget',
        cause: 'budget',
        disposition: 'open',
      },
      {
        taskId: 'demo-task-0004',
        type: 'content_write',
        status: 'failed',
        stage: 'failed',
        resourceId: 'demo-session-0004',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        durationSeconds: 18,
        error: 'embedding service unavailable',
        cause: 'timeout',
        disposition: 'open',
      },
      {
        taskId: 'demo-task-0005',
        type: 'session_commit',
        status: 'failed',
        stage: 'failed',
        resourceId: 'demo-session-0005',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        durationSeconds: 205,
        error: 'historical quota failure',
        cause: 'auth',
        disposition: 'covered',
      },
    ],
  },
  checkedAt: '2026-01-01T00:00:00.000Z',
}

/** 演示会话同步状态：未压缩、待提交 12480 tokens。 */
export const session = {
  ok: true,
  sessionId: 'demo-0001',
  pendingTokens: 12480,
  threshold: 40000,
  commitCount: 3,
  lastCommitAt: '2026-01-01T00:00:00Z',
  runningTask: {
    taskId: 'demo-task-7001',
    status: 'running',
    stage: 'embedding',
    type: 'content_write',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  lastTask: null,
  compaction: { state: 'idle', at: '', error: '', condensed: 0, tokens: 0 },
  sync: { phase: 'idle', at: '', taskId: '', error: '', cause: '', condensed: 0, tokens: 0, memories: 0, durationSeconds: null, totalTokens: 0 },
  checkedAt: '2026-01-01T00:00:00Z',
}

/** 演示任务进度。 */
export const task = {
  ok: true,
  taskId: 'demo-task-9999',
  status: 'running',
  stage: 'embedding',
  error: '',
  cause: '',
  durationSeconds: null,
  totalTokens: 0,
  memoriesWritten: 0,
  memoriesEdited: 0,
  memoriesDeleted: 0,
  checkedAt: '2026-01-01T00:00:00Z',
}

/** 演示一键修复结果。 */
export const repair = {
  ok: true,
  checkedAt: '2026-01-01T00:00:00.000Z',
  requested: 2,
  retried: 1,
  covered: 1,
  failed: 0,
  results: [
    { taskId: 'demo-task-0003', type: 'session_commit', action: 'retried', ok: true, newTaskId: 'demo-retry-0001', message: '已重新提交' },
    { taskId: 'demo-task-0004', type: 'content_write', action: 'covered', ok: true, newTaskId: '', message: '已被后续任务覆盖' },
  ],
}

/** 任务列表夹具。 */
export const tasks = status.tasks

/** 深合并：只用于 `makeStatus` 的浅层覆盖不方便的嵌套场景。 */
function merge(base, patch) {
  if (patch === null || typeof patch !== 'object') return patch
  if (Array.isArray(patch)) return structuredClone(patch)
  const out = { ...base }
  for (const [key, value] of Object.entries(patch)) {
    const current = out[key]
    out[key] = current && typeof current === 'object' && !Array.isArray(current) ? merge(current, value) : structuredClone(value)
  }
  return out
}

/**
 * 基于演示状态派生一份状态快照。
 * @param {object} overrides - 嵌套覆盖项。
 * @returns {object} 新快照。
 */
export function makeStatus(overrides = {}) {
  return merge(structuredClone(status), overrides)
}
