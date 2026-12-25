/**
 * `/ov` —— 把当前会话提交（上传）到 OpenViking，然后删除这个 DSH 本地会话。
 *
 * 宿主半（Host half）。命令注册在 `ctx.commands` 上，不进模型上下文：
 * 用户在 Web GUI 里输入 `/ov`，命令处理器直接跑完，结果由 UI 渲染在对话之外。
 *
 * 链路：
 * 1. 解析 OpenViking 连接（环境变量 → ~/.openviking/ovcli.conf → ov.conf）；
 * 2. DSH 会话 ID → OpenViking 会话 ID（`dsh-session-<裸 UUID>`）；
 * 3. `POST /api/v1/sessions/{ovSessionId}/commit` 提交一次归档；
 * 4. 可选轮询 `GET /api/v1/tasks/{taskId}` 到终态（只等一小会儿，抽取本身可能跑几分钟）；
 * 5. 删除本地会话：`ctx.get('workspaceRegistry').deleteSession(dshSessionId)`
 *    （由 `@michengai/dsh-archive-manager` 打上；它会 flush、删转录目录、发 `api-session/removed`）。
 *
 * 删除延迟到命令结算之后执行：`command/done` 是在 handler 返回之后才追加的，
 * 立即删除会让随后追加的事件把转录目录重新建出来，留下孤儿目录。
 */

import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

/** 宿主插件名（cordis entry name）。 */
export const name = 'ov-command'

/** 需要的宿主服务。 */
export const inject = ['commands']

/** 单个 OpenViking 端点的超时（毫秒）。 */
const REQUEST_TIMEOUT_MS = 8000

/** 提交任务轮询间隔（毫秒）。 */
const TASK_POLL_INTERVAL_MS = 700

/** 提交任务轮询上限（毫秒）：抽取可能跑几分钟，这里只等一个「有没有立刻失败」的窗口。 */
const TASK_POLL_LIMIT_MS = 8000

/** 命令结算后延迟多久再删本地会话（毫秒）。 */
const DELETE_DELAY_MS = 1500

/**
 * 注册 `/ov` 命令。
 * @param ctx - 宿主上下文。
 */
export function apply(ctx) {
  const dispose = ctx.commands.register({
    name: 'ov',
    description: 'Upload the current session to OpenViking, then delete it locally',
    input: { hint: '[keep]' },
    handler: (invocation) => runOv(ctx, invocation),
  })
  ctx.effect(
    () => () => {
      if (typeof dispose === 'function') dispose()
    },
    'ov-command: /ov',
  )
  ctx.logger?.info?.('ov-command: /ov registered')
}

/**
 * 执行一次 `/ov`。
 * @param ctx - 宿主上下文。
 * @param invocation - 命令调用（`{agent, rawInput, signal, attachments}`）。
 * @returns 命令结果；失败时是 `kind: 'error'`。
 */
async function runOv(ctx, invocation) {
  const dshSessionId = String(invocation?.agent?.session?.id ?? invocation?.agent?.id ?? '').trim()
  if (dshSessionId === '') {
    return { kind: 'error', text: '没有拿到当前会话 ID，无法上传。' }
  }
  const keep = String(invocation?.rawInput ?? '').trim().toLowerCase() === 'keep'
  const bare = dshSessionId.replace(/^session-/, '')

  const connection = resolveConnection()
  const url = connection.url
  if (url === '') {
    return {
      kind: 'error',
      text: 'OpenViking 地址未配置：请设置 OPENVIKING_URL，或写入 ~/.openviking/ovcli.conf。',
    }
  }

  const ovSessionId = await resolveOvSession(url, connection.apiKey, dshSessionId)
  if (ovSessionId === '') {
    return { kind: 'error', text: `OpenViking 上没有会话 dsh-session-${bare}，无法上传。` }
  }

  const committed = await callApi(
    url,
    `/api/v1/sessions/${encodeURIComponent(ovSessionId)}/commit`,
    connection.apiKey,
    { method: 'POST', body: JSON.stringify({}) },
  )
  if (!committed.ok) {
    return { kind: 'error', text: `上传失败：${committed.message}` }
  }

  const taskId = String(committed.result?.task_id ?? committed.result?.taskId ?? '')
  const task = taskId === '' ? null : await waitForTask(url, connection.apiKey, taskId)

  const lines = []
  if (task === null) {
    lines.push(`已提交到 OpenViking（${ovSessionId}）`)
  } else if (task.status === 'failed') {
    lines.push(`已提交到 OpenViking（${ovSessionId}），但抽取任务失败：${truncate(task.error, 200) || '未知原因'}`)
  } else {
    lines.push(`已提交到 OpenViking（${ovSessionId}，任务 ${task.status}）`)
  }

  if (keep) {
    lines.push('本地会话保留（/ov keep）。')
    return { kind: 'success', text: lines.join('，') }
  }

  // 删除放到命令结算之后：command/done 先落盘，再连目录一起删掉。
  setTimeout(() => {
    void deleteLocalSession(ctx, dshSessionId)
  }, DELETE_DELAY_MS)
  lines.push('本地会话已删除。')
  return { kind: 'success', text: lines.join('，') }
}

/**
 * 删除本地会话（延迟执行，失败只记日志）。
 * @param ctx - 宿主上下文。
 * @param sessionId - DSH 会话 ID。
 */
async function deleteLocalSession(ctx, sessionId) {
  let registry = null
  try {
    registry = ctx.get('workspaceRegistry')
  } catch {
    registry = null
  }
  if (registry === null || registry === undefined || typeof registry.deleteSession !== 'function') {
    ctx.logger?.warn?.('ov-command: workspaceRegistry.deleteSession 不可用（archive-manager 未启用？）')
    return
  }
  try {
    await registry.deleteSession(sessionId)
    ctx.logger?.info?.(`ov-command: session "${sessionId}" deleted`)
  } catch (error) {
    ctx.logger?.warn?.(`ov-command: delete session "${sessionId}" failed: ${String(error?.message ?? error)}`)
  }
}

/**
 * 轮询一个提交任务到终态或超时。
 * @param baseUrl - 服务地址。
 * @param apiKey - API Key。
 * @param taskId - 任务 ID。
 * @returns `{status, error}`；超时返回 `{status: 'running', error: ''}`。
 */
async function waitForTask(baseUrl, apiKey, taskId) {
  const deadline = Date.now() + TASK_POLL_LIMIT_MS
  for (;;) {
    const detail = await callApi(baseUrl, `/api/v1/tasks/${encodeURIComponent(taskId)}`, apiKey)
    const status = String(detail.result?.status ?? '')
    if (detail.ok && status !== '' && status !== 'running' && status !== 'pending' && status !== 'queued') {
      return { status, error: String(detail.result?.error ?? '') }
    }
    if (Date.now() >= deadline) return { status: status === '' ? 'running' : status, error: '' }
    await sleep(TASK_POLL_INTERVAL_MS)
  }
}

/**
 * 把 DSH 会话 ID 映射到 OpenViking 会话 ID。
 * @param baseUrl - 服务地址。
 * @param apiKey - API Key。
 * @param dshSessionId - DSH 会话 ID。
 * @returns OpenViking 会话 ID；找不到时返回空串。
 */
async function resolveOvSession(baseUrl, apiKey, dshSessionId) {
  const bare = dshSessionId.replace(/^session-/, '')
  for (const candidate of [`dsh-session-${bare}`, `dsh-session-${dshSessionId}`]) {
    const direct = await callApi(baseUrl, `/api/v1/sessions/${encodeURIComponent(candidate)}`, apiKey)
    if (direct.ok) return candidate
  }
  // 兜底：取最近有更新的会话（多会话时会指错，所以只在直查失败时用）。
  const listed = await callApi(baseUrl, '/api/v1/sessions', apiKey)
  const items = Array.isArray(listed.result) ? listed.result : []
  let newest = ''
  let newestStamp = Number.NEGATIVE_INFINITY
  for (const item of items) {
    const stamp = Date.parse(String(item?.mod_time ?? ''))
    if (!Number.isFinite(stamp) || stamp <= newestStamp) continue
    newestStamp = stamp
    newest = String(item?.session_id ?? '')
  }
  return newest
}

/**
 * 调用一个 OpenViking 端点。
 * @param baseUrl - 服务地址。
 * @param path - 端点路径。
 * @param apiKey - API Key。
 * @param init - fetch 的附加参数（method / body）。
 * @returns `{ok, result, message, status}`。
 */
async function callApi(baseUrl, path, apiKey, init = {}) {
  if (!baseUrl) return { ok: false, result: null, message: 'OpenViking 地址未配置', status: 0 }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const headers = { accept: 'application/json' }
    if (apiKey) headers.authorization = `Bearer ${apiKey}`
    if (init.body !== undefined) headers['content-type'] = 'application/json'
    const response = await fetch(`${baseUrl}${path}`, { ...init, headers, signal: controller.signal })
    const text = await response.text()
    let body = null
    try {
      body = text ? JSON.parse(text) : null
    } catch {
      body = null
    }
    if (!response.ok) {
      return { ok: false, result: null, message: extractMessage(body) || `HTTP ${response.status}`, status: response.status }
    }
    return { ok: true, result: body?.result ?? body ?? null, message: '', status: response.status }
  } catch (error) {
    const message = error?.name === 'AbortError' ? `请求超时（${REQUEST_TIMEOUT_MS}ms）` : String(error?.message ?? error)
    return { ok: false, result: null, message, status: 0 }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * 从错误响应体里取一段可读的错误信息。
 * @param body - 解析后的响应体。
 * @returns 错误文本；无法解析时返回空串。
 */
function extractMessage(body) {
  const detail = body?.detail
  if (typeof detail === 'string' && detail !== '') return detail
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((item) => String(item?.msg ?? JSON.stringify(item))).join('; ')
  }
  if (typeof detail === 'object' && detail !== null) {
    try {
      return JSON.stringify(detail)
    } catch {
      return ''
    }
  }
  if (typeof body?.error === 'string' && body.error !== '') return body.error
  if (typeof body?.message === 'string' && body.message !== '') return body.message
  return ''
}

/**
 * 解析 OpenViking 的连接配置：环境变量 → ovcli.conf → ov.conf。
 * @returns `{url, apiKey}`。
 */
function resolveConnection() {
  const env = process.env
  const cliFile = readConfFile('ovcli.conf')
  const ovFile = readConfFile('ov.conf')
  const plugin = sectionOf(cliFile, 'plugin')
  const server = sectionOf(ovFile, 'server')
  const url = String(
    env.OPENVIKING_URL
      ?? env.OPENVIKING_BASE_URL
      ?? cliFile.url
      ?? plugin.url
      ?? server.url
      ?? '',
  ).replace(/\/+$/, '')
  const apiKey = String(
    env.OPENVIKING_API_KEY
      ?? env.OPENVIKING_BEARER_TOKEN
      ?? cliFile.api_key
      ?? plugin.apiKey
      ?? server.root_api_key
      ?? '',
  )
  return { url, apiKey }
}

/**
 * 读取 ~/.openviking 下的一个 JSON 配置文件。
 * @param name - 文件名。
 * @returns 解析后的对象；读不到时返回空对象。
 */
function readConfFile(name) {
  try {
    const text = readFileSync(join(homedir(), '.openviking', name), 'utf8')
    const parsed = JSON.parse(text)
    return typeof parsed === 'object' && parsed !== null ? parsed : {}
  } catch {
    return {}
  }
}

/**
 * 读取一个配置对象的子段。
 * @param value - 配置对象。
 * @param key - 段名。
 * @returns 子段对象；缺失时返回空对象。
 */
function sectionOf(value, key) {
  const section = value?.[key]
  return typeof section === 'object' && section !== null ? section : {}
}

/**
 * 截断一段文本，避免把服务端的长报错整段塞进命令结果。
 * @param text - 原文。
 * @param max - 上限字符数。
 * @returns 截断后的文本。
 */
function truncate(text, max) {
  const value = String(text ?? '')
  return value.length <= max ? value : `${value.slice(0, max)}…`
}

/**
 * 等待指定毫秒。
 * @param ms - 毫秒数。
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}