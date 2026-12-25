// Unified host: settings/index.js + command/index.js (/ov), single DSH bundle.
/**
 * OpenViking 状态设置页，宿主半（Host half）。
 *
 * 浏览器半（`exports["./client"]`）在 DSH 的【设置】里注册一个 `settings.section`
 * 页面；它需要的运行数据全部由本半在宿主进程里采集后经本地 HTTP 路由交给
 * 页面——OpenViking 的 API Key 只留在宿主侧，不下发到渲染进程。
 *
 * 路由：
 * - `POST /api/openviking/status`：状态快照（连接、健康、记忆、会话、队列、任务）。
 * - `POST /api/openviking/tasks/repair`：对失败任务做一键修复（重跑可重放的任务）。
 *
 * 两个路由的请求体都是 Connection 的 client-request 信封
 * （`{type:"client-request", rpcId, method, payload}`），应答是 server-response
 * 信封（`{type:"server-response", rpcId, result:{ok, value}`}）。页面通过
 * `ctx.connection.rpc.call("/api", "<method>", payload)` 调用（endpoint 不带前导斜杠）。
 */

import { readFileSync } from 'node:fs'
import { appendFile, readdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

/** 宿主插件名（cordis entry name）。 */
/** 需要的宿主服务。 */
const inject = ['webServer', 'commands']

/** 状态数据路由。 */
const ROUTE_PATH = '/api/openviking/status'

/** 任务修复路由。 */
const ACTION_ROUTE_PATH = '/api/openviking/tasks/repair'

/** 当前会话状态与手动提交通道。 */
const SESSION_ROUTE_PATH = '/api/openviking/session'

/** 单个 OpenViking 端点的超时。 */
const REQUEST_TIMEOUT_MS = 5000

/**
 * 可选的宿主服务（会话代理注册表）。
 *
 * 注意：压缩引擎 `ctx.compaction` **不在根作用域**——`dsh-web-app` 在应用层把
 * `compaction-basic` 禁掉了，由 `dsh-base` 的 agent 预设行重新挂上，所以它只存在于
 * agent 自己的作用域里（`agent.ctx.compaction`）。根作用域用 `ctx.inject` 取不到，
 * 这里只注入 `agents`，压缩引擎按会话现取。
 */
let hostServices = null

/** 最近一次压缩的状态，供客户端展示进度。 */
let compactionState = { state: 'idle', at: '', error: '', condensed: 0, tokens: 0 }

/** 正在进行的压缩的控制句柄。 */
let compactionAbort = null

/** 一次「同步」的全过程状态。 */
let syncState = {
  phase: 'idle',
  at: '',
  taskId: '',
  error: '',
  cause: '',
  condensed: 0,
  tokens: 0,
  memories: 0,
  durationSeconds: null,
  totalTokens: 0,
  waiting: false,
}

/** 等待提交任务出现时的轮询间隔。 */
const TASK_WAIT_INTERVAL_MS = 600

/**
 * 会话忙碌时等待多久再放弃压缩。
 *
 * `compactNow` 要求 agent 空闲。用户常常是发完消息顺手点一下芯片，这时候
 * 会话还在跑这一轮，压缩会抛 `busy`。与其回一句「失败」，不如等这轮跑完
 * 再自动继续——按钮按下去就该有结果。
 */
const BUSY_RETRY_LIMIT_MS = 90_000

/** 忙碌时每隔多久重试一次压缩。 */
const BUSY_RETRY_INTERVAL_MS = 3_000

/** 等待提交任务出现的最长时间。 */
const TASK_WAIT_LIMIT_MS = 25_000

/** 状态页拉取的任务条数上限（OpenViking 单次上限为 200）。 */
const TASK_LIMIT = 200

/** 状态页里列出的最近任务条数。 */
const RECENT_LIMIT = 12

/** 状态页里列出的失败任务条数。 */
const FAILED_LIMIT = 20

/** 一键修复单次最多处理的任务数。 */
const REPAIR_LIMIT = 20

/** 判定处置方式时的并发上限。 */
const DISPOSITION_CONCURRENCY = 6

/** 当前宿主半的构建标记，用来确认跑的是不是最新代码。 */
const HOST_BUILD = 'instrumented-2026-11-22'

/** 诊断日志文件：~/.dsh/openviking-settings-diag.jsonl */
const DIAG_FILE = join(homedir(), '.dsh', 'openviking-settings-diag.jsonl')

/**
 * 往诊断日志里追加一行。
 *
 * 用途只有一个：把「浏览器按了按钮 → 宿主收到什么 → 宿主返回什么」这条链路的
 * 每一步都记下来。同步失败时，宿主侧的 `syncState` 可能压根没被写过（早退分支），
 * 只看最终状态是查不出原因的，所以必须逐条落盘。
 *
 * @param event - 要记录的字段。
 */
function logEvent(event) {
  try {
    void appendFile(DIAG_FILE, `${JSON.stringify({ at: new Date().toISOString(), ...event })}\n`, 'utf8').catch(
      () => {},
    )
  } catch {
    // 诊断日志写不进去也不能影响插件
  }
}

/** 失败任务的根因分类。 */
const CAUSE_AUTH = 'auth'
const CAUSE_BUDGET = 'budget'
const CAUSE_TIMEOUT = 'timeout'
const CAUSE_CANCELLED = 'cancelled'
const CAUSE_UNKNOWN = 'unknown'

/**
 * 挂载状态与修复路由。
 * @param ctx - 宿主 cordis 上下文。
 */
function applySettings(ctx) {
  const disposeStatus = ctx.webServer.register({
    kind: 'exact',
    path: ROUTE_PATH,
    handler: (req, res) => {
      void answer(req, res, () => collectStatus())
    },
  })
  const disposeRepair = ctx.webServer.register({
    kind: 'exact',
    path: ACTION_ROUTE_PATH,
    handler: (req, res) => {
      void answer(req, res, async (raw) => {
        const envelope = parseEnvelope(raw)
        return repairTasks(envelope.payload)
      })
    },
  })
  const disposeSession = ctx.webServer.register({
    kind: 'exact',
    path: SESSION_ROUTE_PATH,
    handler: (req, res) => {
      void answer(req, res, async (raw) => {
        const envelope = parseEnvelope(raw)
        const value = await handleSession(ctx, envelope.payload)
        // 逐条落盘：会话通道的每次调用都要能对照上「浏览器发了什么、宿主答了什么」。
        logEvent({
          event: 'session-request',
          action: String(envelope.payload?.action ?? 'status'),
          sessionId: String(envelope.payload?.sessionId ?? ''),
          ok: value?.ok !== false,
          error: String(value?.error ?? ''),
          syncPhase: String(value?.sync?.phase ?? ''),
        })
        return value
      })
    },
  })
  // 压缩能力是可选的：压缩后端挂在 agent 预设的作用域里，根作用域拿不到，
  // 所以这里只注入 agents 注册表，压缩引擎按会话从 agent.ctx 上取。
  ctx.inject(['agents'], (scoped) => {
    hostServices = { agents: scoped.agents }
    ctx.logger?.info?.('openviking-settings: agents service ready')
  })
  ctx.effect(
    () => () => {
      disposeStatus()
      disposeRepair()
      disposeSession()
    },
    'openviking-settings: routes',
  )
  ctx.logger?.info?.(
    `openviking-settings: ${ROUTE_PATH}, ${ACTION_ROUTE_PATH} and ${SESSION_ROUTE_PATH} registered`,
  )
}

/**
 * 处理当前会话的状态查询与手动提交。
 * @param payload - `{action: 'status' | 'commit', sessionId?: string}`。
 * @returns 状态快照或提交结果。
 */
async function handleSession(ctx, payload) {
  const action = String(payload?.action ?? 'status')
  if (action === 'diag') {
    // 浏览器半加载时上报一次，用于确认客户端模块是否真的跑起来、
    // 以及各插槽注册是成功还是抛错。追加成 JSONL，避免并发写互相覆盖。
    try {
      const file = join(homedir(), '.dsh', 'openviking-settings-diag.jsonl')
      await appendFile(file, `${JSON.stringify({ at: new Date().toISOString(), ...payload })}\n`, 'utf8')
      return { ok: true, file, build: HOST_BUILD }
    } catch (error) {
      return { ok: false, error: String(error?.message ?? error) }
    }
  }

  const connection = await resolveConnection()
  const url = connection.url
  if (!url) return { ok: false, error: 'OpenViking 地址未配置' }

  if (action === 'task') {
    // 只查一个任务，不需要解析会话；进度条按任务 ID 轮询。
    return await readTask(url, connection.apiKey, String(payload?.taskId ?? '').trim())
  }

  if (action === 'compact') {
    // 只触发压缩：压缩会写 compaction/start，记忆插件监听到就会自动提交一次，
    // 所以这里不再单独提交，避免重复抽取。
    return startCompaction(ctx, String(payload?.sessionId ?? '').trim())
  }

  if (action === 'sync') {
    // 「同步」= 压缩对话 + 提交记忆。压缩本身就会触发一次提交，所以整条链路
    // 只会产生一次抽取。
    return startSync(ctx, url, connection.apiKey, String(payload?.sessionId ?? '').trim())
  }

  const dshSessionId = String(payload?.sessionId ?? '').trim()
  const ovSessionId = await resolveOvSession(url, connection.apiKey, dshSessionId)
  if (ovSessionId === '') return { ok: false, error: '找不到对应的 OpenViking 会话' }

  if (action === 'commit') {
    const startedAt = Date.now()
    const committed = await callApi(
      url,
      `/api/v1/sessions/${encodeURIComponent(ovSessionId)}/commit`,
      connection.apiKey,
      { method: 'POST', body: JSON.stringify({}) },
    )
    if (!committed.ok) {
      return { ok: false, error: committed.message, sessionId: ovSessionId }
    }
    let taskId = String(committed.result?.task_id ?? committed.result?.taskId ?? '')
    // 有些版本的响应里不带任务 ID，那就从任务列表里找刚建的那个提交任务，
    // 这样进度条照样能按任务 ID 轮询。
    if (taskId === '') taskId = await findNewCommitTask(url, connection.apiKey, ovSessionId, startedAt, 8000)
    return { ok: true, sessionId: ovSessionId, taskId, accepted: true }
  }

  const [detail, tasks] = await Promise.all([
    probe(url, `/api/v1/sessions/${encodeURIComponent(ovSessionId)}`, connection.apiKey),
    probe(url, `/api/v1/tasks?limit=20&resource_id=${encodeURIComponent(ovSessionId)}`, connection.apiKey),
  ])
  const session = detail.result ?? {}
  const taskList = Array.isArray(tasks.result) ? tasks.result : []
  const lastTask = taskList.length > 0 ? mapTask(taskList[0]) : null
  const runningTask = taskList.find((task) => String(task?.status ?? '') === 'running') ?? null
  return {
    ok: true,
    sessionId: ovSessionId,
    pendingTokens: Number(session.pending_tokens ?? 0),
    commitCount: Number(session.commit_count ?? 0),
    lastCommitAt: String(session.last_commit_at ?? ''),
    lastMessageAt: String(session.last_message_at ?? ''),
    threshold: readCaptureConfig().commitTokenThreshold,
    lastTask,
    runningTask: runningTask === null ? null : mapTask(runningTask),
    compaction: { ...compactionState },
    sync: { ...syncState },
    compactionProbe: probeCompaction(ctx, dshSessionId),
    checkedAt: new Date().toISOString(),
  }
}

/**
 * 从一个作用域里读一个服务。
 *
 * 直接读 `scope[name]` 在服务没挂到这个作用域时会抛（"cannot get property
 * ... without inject"），所以再退一步用 `scope.reflect.get(name, false)`——
 * reflect 是根作用域的单例，它按 isolate 键找实现，能跨作用域拿到同一个键的服务。
 *
 * @param scope - 作用域（上下文）。
 * @param name - 服务名。
 * @returns 服务实例；取不到时返回 null。
 */
function readService(scope, name) {
  if (scope === null || scope === undefined) return null
  try {
    const value = scope[name]
    if (value !== undefined && value !== null) return value
  } catch {
    // 这个作用域没有挂该服务，继续走 reflect
  }
  try {
    const reflect = scope.reflect
    if (reflect !== null && reflect !== undefined && typeof reflect.get === 'function') {
      const value = reflect.get(name, false)
      if (value !== undefined && value !== null) return value
    }
  } catch {
    // 取不到
  }
  return null
}

/**
 * 拿到 reflect 服务（服务注册表的宿主）。
 *
 * reflect 是根上下文上的自有属性；插件自己的作用域能不能直接读到它不保证，
 * 所以根上下文那条路也要试。
 *
 * @param ctx - 宿主上下文。
 * @returns reflect 实例；取不到时返回 null。
 */
function getReflect(ctx) {
  const candidates = []
  try {
    candidates.push(ctx.reflect)
  } catch {
    // 读不到就走根上下文
  }
  try {
    if (ctx.root !== undefined && ctx.root !== null) candidates.push(ctx.root.reflect)
  } catch {
    // 读不到
  }
  for (const reflect of candidates) {
    if (reflect !== null && reflect !== undefined && reflect.store !== undefined) return reflect
  }
  return null
}

/**
 * 列出服务注册表里的全部实现。
 *
 * 注册表的键是 **isolate 符号**（`ctx[symbols.isolate][name]`），
 * 所以 `Object.values(store)` 永远是空的——必须用 `getOwnPropertySymbols` 枚举。
 *
 * @param reflect - reflect 实例。
 * @returns 实现数组。
 */
function listServiceImpls(reflect) {
  const store = reflect?.store
  if (store === null || store === undefined) return []
  const impls = []
  for (const key of Object.getOwnPropertySymbols(store)) {
    const impl = store[key]
    if (impl !== null && impl !== undefined) impls.push(impl)
  }
  return impls
}

/**
 * 在服务注册表里按名字找实现（跨作用域兜底）。
 *
 * Cordis 的 reflect 服务是根作用域的单例，它持有一张 `store`：键是 isolate 符号，
 * 值是 `{name, value, ctx, …}`。**不管服务挂在哪个作用域，只要它被 provide 过，
 * 就一定在这张表里**。作用域隔离（`ctx.isolate('compaction', …)`）只会换 isolate 键，
 * 换不掉这张表。
 *
 * @param ctx - 宿主上下文。
 * @param name - 服务名。
 * @returns 命中的实现（优先取 fiber 处于活跃状态的），没有则返回 null。
 */
function findServiceImpl(ctx, name) {
  const reflect = getReflect(ctx)
  if (reflect === null) return null
  let fallback = null
  for (const impl of listServiceImpls(reflect)) {
    if (impl?.name !== name) continue
    const state = Number(impl?.ctx?.fiber?.state)
    if (state === 2) return impl
    if (fallback === null) fallback = impl
  }
  return fallback
}

/**
 * 找到当前会话可用的压缩引擎。
 *
 * 压缩后端由 agent 预设挂载，**每个预设作用域各有一份**，用的是各自的 isolate 键：
 * 根作用域读 `ctx.compaction` 读不到，`agent.ctx.compaction` 也读不到
 * （agent 的作用域链和预设作用域不是同一条 isolate 线）。
 * 但服务注册表（reflect 的 store）是**全进程一张表**，
 * 按名字就能把所有 `BasicCompactionEngine` 找出来。
 *
 * 三条路依次试：
 * 1. agent 自己的作用域；
 * 2. 根作用域；
 * 3. 服务注册表按名字找（优先挑作用域链与 agent 对得上的那份，其次挑活跃的）。
 *
 * @param ctx - 宿主上下文。
 * @param agent - 当前会话的 agent，可为空。
 * @returns 压缩引擎；找不到时返回 null。
 */
function resolveCompactionEngine(ctx, agent) {
  const scopes = []
  if (agent !== null && agent !== undefined) {
    try {
      scopes.push(agent.ctx)
    } catch {
      // agent 上没有作用域就跳过
    }
  }
  scopes.push(ctx)
  for (const scope of scopes) {
    const engine = readService(scope, 'compaction')
    if (engine !== null && typeof engine?.compactNow === 'function') return engine
  }
  // 注册表兜底：把候选按"作用域链是否与 agent 对得上"排序。
  const reflect = getReflect(ctx)
  if (reflect === null) return null
  const candidates = listServiceImpls(reflect).filter(
    (impl) => impl?.name === 'compaction' && typeof impl?.value?.compactNow === 'function',
  )
  if (candidates.length === 0) return null
  const chain = agentScopeChain(agent)
  const related = candidates.find((impl) => chain.includes(impl?.ctx))
  if (related !== undefined) return related.value
  const active = candidates.find((impl) => Number(impl?.ctx?.fiber?.state) === 2)
  return (active ?? candidates[0]).value
}

/**
 * 取一个 agent 的作用域链（自身 + 各级祖先 fiber 的作用域）。
 * @param agent - agent，可为空。
 * @returns 作用域数组。
 */
function agentScopeChain(agent) {
  const chain = []
  if (agent === null || agent === undefined) return chain
  try {
    let fiber = agent.ctx?.fiber
    while (fiber !== undefined && fiber !== null) {
      chain.push(fiber.ctx)
      fiber = fiber.parent?.fiber
    }
  } catch {
    // 取不到就返回已有的
  }
  return chain
}

/**
 * 探一探压缩能力装在哪，好让排障有据可查。
 *
 * 报四组信息：agent 作用域能读到什么、根作用域能读到什么、
 * 服务注册表里有没有 `compaction` 实现（以及它的 fiber 状态）、
 * 以及注册表里一共登记了哪些服务名（截前 40 个）。
 *
 * @param ctx - 宿主上下文。
 * @param dshSessionId - DSH 会话 ID。
 * @returns 探测结果。
 */
function probeCompaction(ctx, dshSessionId) {
  const agent = resolveAgent(hostServices?.agents ?? null, dshSessionId)
  const result = {
    hasAgent: agent !== null,
    agentId: '',
    source: '',
    engine: '',
    scopeServices: [],
    agentScopeServices: [],
    rootScopeServices: [],
    registryCompaction: [],
    registryServices: [],
    registrySize: 0,
    reflectFound: false,
    engineFound: false,
  }
  if (agent === null) {
    probeRegistry(ctx, result)
    result.engineFound = resolveCompactionEngine(ctx, null) !== null
    return result
  }
  result.agentId = String(agent?.id ?? '')
  const known = ['compaction', 'agents', 'sessions', 'commands', 'llm', 'tokenMeter']

  const agentScope = (() => {
    try {
      return agent.ctx
    } catch {
      return null
    }
  })()
  if (agentScope !== null) {
    for (const name of known) {
      if (readService(agentScope, name) !== null) result.agentScopeServices.push(name)
    }
    const engine = readService(agentScope, 'compaction')
    if (engine !== null && typeof engine?.compactNow === 'function') {
      result.source = 'agent'
      result.engine = String(engine?.constructor?.name ?? '')
      result.scopeServices = result.agentScopeServices.slice()
    }
  }
  for (const name of known) {
    if (readService(ctx, name) !== null) result.rootScopeServices.push(name)
  }
  if (result.source === '') {
    const engine = readService(ctx, 'compaction')
    if (engine !== null && typeof engine?.compactNow === 'function') {
      result.source = 'root'
      result.engine = String(engine?.constructor?.name ?? '')
      result.scopeServices = result.rootScopeServices.slice()
    }
  }

  // 服务注册表：按名字找实现，并列出登记过的服务名。
  probeRegistry(ctx, result)
  if (result.source === '' && result.registryCompaction.length > 0) {
    const hit = result.registryCompaction.find((item) => item.hasCompactNow)
    if (hit !== undefined) {
      result.source = 'registry'
      result.engine = hit.engine
    }
  }
  result.engineFound = resolveCompactionEngine(ctx, agent) !== null
  return result
}

/**
 * 读服务注册表：找出 `compaction` 实现，并列出登记过的服务名。
 * @param ctx - 宿主上下文。
 * @param result - 就地写入的探测结果。
 */
function probeRegistry(ctx, result) {
  const reflect = getReflect(ctx)
  const store = reflect?.store
  if (store === null || store === undefined) {
    result.reflectFound = false
    return
  }
  result.reflectFound = true
  const impls = listServiceImpls(reflect)
  result.registrySize = impls.length
  for (const impl of impls) {
    const name = String(impl?.name ?? '')
    if (name === 'compaction') {
      result.registryCompaction.push({
        engine: String(impl?.value?.constructor?.name ?? ''),
        hasCompactNow: typeof impl?.value?.compactNow === 'function',
        fiberState: Number(impl?.ctx?.fiber?.state ?? -1),
        fiberName: String(impl?.ctx?.fiber?.name ?? ''),
      })
    }
  }
  result.registryServices = impls
    .map((impl) => String(impl?.name ?? ''))
    .filter((name) => name !== '')
    .slice(0, 40)
}

/**
 * 把 DSH 的压缩失败码翻译成人能看懂的中文。
 *
 * 压缩引擎抛的是 `ManualCompactionError`，`code` 取值见 `dsh-compaction`：
 * `busy` / `cancelled` / `changed` / `summary` / `commit` / `persistence`。
 *
 * @param error - 捕获到的错误。
 * @returns 中文提示。
 */
function compactionErrorMessage(error) {
  const code = String(error?.code ?? '')
  if (code === 'busy') return '会话正在运行（或已有压缩在跑），压缩需要空闲状态'
  if (code === 'cancelled') return '压缩已取消'
  if (code === 'changed') return '压缩期间历史被改动，请重试'
  if (code === 'summary') return '压缩没能生成更短的摘要，请重试'
  if (code === 'commit') return '压缩没有干净地提交，请检查会话状态后再试'
  if (code === 'persistence') return '压缩完成，但会话没有保存成功'
  return String(error?.message ?? error)
}

/**
 * 等到会话空闲再压缩。
 *
 * `compactNow` 要求 agent 空闲：会话还在跑这一轮时抛 `busy`。用户常常是发完消息
 * 顺手点一下芯片，这时候正确的做法是等这轮跑完再自动继续，而不是回一句「失败」。
 *
 * @param engine - 压缩引擎。
 * @param agent - 会话代理。
 * @param signal - 取消信号。
 * @param sessionId - 会话 ID，只用于日志。
 * @param onWait - 进入等待状态时的回调。
 * @returns 压缩结果；没有可压缩内容时是 null。
 */
async function compactWhenIdle(engine, agent, signal, sessionId, onWait) {
  const deadline = Date.now() + BUSY_RETRY_LIMIT_MS
  for (;;) {
    try {
      return await engine.compactNow(agent, signal)
    } catch (error) {
      if (String(error?.code ?? '') !== 'busy') throw error
      if (Date.now() >= deadline) throw error
      logEvent({ event: 'sync-waiting-busy', sessionId, remainingMs: deadline - Date.now() })
      onWait()
      await sleep(BUSY_RETRY_INTERVAL_MS)
    }
  }
}

/**
 * 触发一次当前会话的上下文压缩。
 *
 * 压缩走 DSH 的 `ctx.compaction.compactNow(agent, signal)`：它要求 agent 空闲
 * （忙碌时抛 `busy`），并且会写 `compaction/start` 事件——记忆插件监听到该事件
 * 会自动提交一次会话，所以这里不再额外提交，避免重复抽取。
 *
 * @param ctx - 宿主上下文。
 * @param dshSessionId - DSH 会话 ID。
 * @returns `{ok, started}` 或失败原因。
 */
function startCompaction(ctx, dshSessionId) {
  const agent = resolveAgent(hostServices?.agents ?? null, dshSessionId)
  if (agent === null) return { ok: false, error: '找不到当前会话，无法触发压缩' }
  const engine = resolveCompactionEngine(ctx, agent)
  if (engine === null) return { ok: false, error: '当前会话没有挂载压缩服务，无法触发压缩' }
  if (compactionState.state === 'compacting') return { ok: false, error: '压缩已在进行中' }
  const controller = new AbortController()
  compactionAbort = controller
  compactionState = { state: 'compacting', at: new Date().toISOString(), error: '', condensed: 0, tokens: 0 }
  void (async () => {
    try {
      const result = await compactWhenIdle(engine, agent, controller.signal, dshSessionId, () => {
        compactionState = { ...compactionState, error: '会话正在运行，等它空闲后继续…' }
      })
      const condensed = Array.isArray(result?.shadowedSeqs) ? result.shadowedSeqs.length : 0
      const tokens = Number(result?.shadowedTokenCount ?? 0)
      compactionState = {
        state: result === null ? 'empty' : 'done',
        at: new Date().toISOString(),
        error: result === null ? '没有可压缩的历史' : '',
        condensed,
        tokens,
      }
    } catch (error) {
      compactionState = {
        state: 'failed',
        at: new Date().toISOString(),
        error: compactionErrorMessage(error),
        condensed: 0,
        tokens: 0,
      }
    } finally {
      compactionAbort = null
    }
  })()
  return { ok: true, started: true, compaction: { ...compactionState } }
}

/**
 * 走一遍「同步」：先压缩，再确认记忆提交。
 *
 * 压缩会写 `compaction/start`，记忆插件监听到就自动提交一次；但压缩在没有可压缩
 * 历史时不会写这个事件，所以这里在压缩之后检查有没有新提交任务，没有就自己补一次。
 * 全过程在后台跑，客户端通过 `status` 里的 `sync` 字段看进度。
 *
 * @param ctx - 宿主上下文。
 * @param baseUrl - 服务地址。
 * @param apiKey - API Key。
 * @param dshSessionId - DSH 会话 ID。
 * @returns `{ok, started}` 或失败原因。
 */
function startSync(ctx, baseUrl, apiKey, dshSessionId) {
  const agent = resolveAgent(hostServices?.agents ?? null, dshSessionId)
  if (agent === null) {
    // 早退分支：这条路径不会写 syncState，光看状态快照查不到原因，所以单独落盘。
    logEvent({
      event: 'sync-rejected',
      reason: 'agent-missing',
      sessionId: dshSessionId,
      knownAgents: listAgentIds(),
    })
    return {
      ok: false,
      error:
        dshSessionId === ''
          ? '没有拿到当前会话 ID，无法触发同步'
          : `找不到当前会话（${dshSessionId}），无法触发同步`,
    }
  }
  const engine = resolveCompactionEngine(ctx, agent)
  if (engine === null) {
    logEvent({ event: 'sync-rejected', reason: 'engine-missing', sessionId: dshSessionId })
    return { ok: false, error: '当前会话没有挂载压缩服务，无法触发同步' }
  }
  if (syncState.phase === 'compacting' || syncState.phase === 'committing') {
    logEvent({ event: 'sync-rejected', reason: 'already-running', sessionId: dshSessionId })
    return { ok: false, error: '同步已在进行中' }
  }
  const controller = new AbortController()
  const startedAt = Date.now()
  syncState = {
    phase: 'compacting',
    at: new Date().toISOString(),
    taskId: '',
    error: '',
    cause: '',
    condensed: 0,
    tokens: 0,
    memories: 0,
    durationSeconds: null,
    totalTokens: 0,
    waiting: false,
  }
  void (async () => {
    // 1) 压缩。压缩会写 compaction/start，记忆插件监听到就自动提交一次；
    //    没有可压缩历史时压缩不会写这个事件，后面就要自己补一次提交。
    let compacted = false
    try {
      const result = await compactWhenIdle(engine, agent, controller.signal, dshSessionId, () => {
        syncState = { ...syncState, waiting: true }
      })
      compacted = result !== null
      syncState = {
        ...syncState,
        waiting: false,
        condensed: Array.isArray(result?.shadowedSeqs) ? result.shadowedSeqs.length : 0,
        tokens: Number(result?.shadowedTokenCount ?? 0),
      }
      logEvent({
        event: 'sync-compacted',
        sessionId: dshSessionId,
        compacted,
        condensed: syncState.condensed,
        tokens: syncState.tokens,
      })
    } catch (error) {
      syncState = { ...syncState, phase: 'failed', waiting: false, error: compactionErrorMessage(error), cause: 'unknown' }
      logEvent({
        event: 'sync-failed',
        stage: 'compact',
        sessionId: dshSessionId,
        error: syncState.error,
        raw: String(error?.message ?? error),
      })
      return
    }

    const ovSessionId = await resolveOvSession(baseUrl, apiKey, dshSessionId)
    // 2) 找插件自动提交的那个任务；没有（压缩没有可压历史）就自己提交一次。
    let taskId = compacted ? await findNewCommitTask(baseUrl, apiKey, ovSessionId, startedAt) : ''
    if (taskId === '') {
      const committed = await callApi(
        baseUrl,
        `/api/v1/sessions/${encodeURIComponent(ovSessionId)}/commit`,
        apiKey,
        { method: 'POST', body: JSON.stringify({}) },
      )
      if (!committed.ok) {
        syncState = { ...syncState, phase: 'failed', error: committed.message }
        logEvent({ event: 'sync-failed', stage: 'commit', sessionId: dshSessionId, error: committed.message })
        return
      }
      taskId = String(committed.result?.task_id ?? committed.result?.taskId ?? '')
      // 响应里没有任务 ID 就从列表里捞刚建的那个。
      if (taskId === '') taskId = await findNewCommitTask(baseUrl, apiKey, ovSessionId, startedAt)
    }
    logEvent({ event: 'sync-commit-accepted', sessionId: dshSessionId, ovSessionId, taskId })

    // 3) 盯住提交任务直到终态。
    if (taskId === '') {
      syncState = { ...syncState, phase: 'failed', error: '提交已受理，但没有找到对应的任务' }
      logEvent({ event: 'sync-failed', stage: 'no-task', sessionId: dshSessionId, ovSessionId })
      return
    }
    syncState = { ...syncState, phase: 'committing', taskId }
    const deadline = Date.now() + 10 * 60_000
    while (Date.now() < deadline) {
      const detail = await readTask(baseUrl, apiKey, taskId)
      if (detail.ok !== true) {
        syncState = { ...syncState, phase: 'failed', error: detail.error }
        logEvent({ event: 'sync-failed', stage: 'task-read', sessionId: dshSessionId, taskId, error: detail.error })
        return
      }
      syncState = {
        ...syncState,
        phase: detail.status === 'completed' ? 'done' : detail.status === 'failed' ? 'failed' : 'committing',
        cause: detail.cause,
        error: detail.error,
        memories: detail.memoriesWritten + detail.memoriesEdited + detail.memoriesDeleted,
        durationSeconds: detail.durationSeconds,
        totalTokens: detail.totalTokens,
      }
      if (detail.status === 'completed' || detail.status === 'failed') {
        logEvent({
          event: 'sync-finished',
          sessionId: dshSessionId,
          taskId,
          status: detail.status,
          cause: detail.cause,
          error: detail.error,
          memories: detail.memoriesWritten + detail.memoriesEdited + detail.memoriesDeleted,
        })
        return
      }
      await sleep(TASK_WAIT_INTERVAL_MS)
    }
    syncState = { ...syncState, phase: 'failed', error: '提交任务等待超时' }
    logEvent({ event: 'sync-failed', stage: 'timeout', sessionId: dshSessionId, taskId })
  })()
  return { ok: true, started: true, sync: { ...syncState } }
}

/**
 * 等待一个新建的提交任务出现。
 * @param baseUrl - 服务地址。
 * @param apiKey - API Key。
 * @param ovSessionId - OpenViking 会话 ID。
 * @param sinceMs - 只认这个时刻之后创建的任务。
 * @param limitMs - 最长等待时间。
 * @returns 任务 ID；没等到就返回空串。
 */
async function findNewCommitTask(baseUrl, apiKey, ovSessionId, sinceMs, limitMs = TASK_WAIT_LIMIT_MS) {
  if (ovSessionId === '') return ''
  const deadline = Date.now() + limitMs
  while (Date.now() < deadline) {
    const listed = await probe(baseUrl, `/api/v1/tasks?limit=20&resource_id=${encodeURIComponent(ovSessionId)}`, apiKey)
    const items = Array.isArray(listed.result) ? listed.result : []
    for (const item of items) {
      const type = String(item?.task_type ?? '')
      if (type !== 'session_commit') continue
      const created = Number(item?.created_at ?? 0)
      if (created * 1000 < sinceMs - 3000) continue
      return String(item?.task_id ?? '')
    }
    await sleep(TASK_WAIT_INTERVAL_MS)
  }
  return ''
}

/**
 * 等一会儿。
 * @param ms - 毫秒数。
 * @returns 空 Promise。
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * 用 DSH 会话 ID 找出活着的 agent。ID 有好几种形态（裸 UUID、`session-` 前缀），
 * 逐个试，取第一个命中的；都试不到就在注册表里按 UUID 匹配。
 * @param registry - `ctx.agents` 注册表。
 * @param dshSessionId - DSH 会话 ID。
 * @returns agent 或 null。
 */
function resolveAgent(registry, dshSessionId) {
  if (registry === null || typeof registry?.get !== 'function' || dshSessionId === '') return null
  const bare = dshSessionId.replace(/^session-/, '')
  const candidates = [dshSessionId, `session-${bare}`, bare]
  for (const id of candidates) {
    if (id === '') continue
    try {
      const agent = registry.get(id)
      if (agent) return agent
    } catch {
      // 形态不匹配就试下一个
    }
  }
  // 注册表里只有当前会话的 agent 时，按 UUID 兜底匹配。
  const list = typeof registry.list === 'function' ? registry.list() : []
  for (const agent of list) {
    const id = String(agent?.id ?? '')
    const sessionId = String(agent?.session?.id ?? '')
    if (id.includes(bare) || sessionId.includes(bare)) return agent
  }
  return null
}

/**
 * 列出注册表里所有 agent 的 ID，供诊断用。
 * @returns ID 数组；取不到时返回空数组。
 */
function listAgentIds() {
  const registry = hostServices?.agents ?? null
  if (registry === null || typeof registry?.list !== 'function') return []
  try {
    return registry.list().map((agent) => String(agent?.id ?? '')).filter((id) => id !== '')
  } catch {
    return []
  }
}

/**
 * 读取单个后台任务的进度，供手动提交后的进度条轮询。
 * @param baseUrl - 服务地址。
 * @param apiKey - API Key。
 * @param taskId - 任务 ID。
 * @returns 任务进度快照；查不到时返回 `{ok: false}`。
 */
async function readTask(baseUrl, apiKey, taskId) {
  if (taskId === '') return { ok: false, error: '缺少任务 ID' }
  const detail = await probe(baseUrl, `/api/v1/tasks/${encodeURIComponent(taskId)}`, apiKey)
  if (!detail.ok) return { ok: false, error: detail.message, taskId }
  const task = detail.result ?? {}
  const error = String(task?.error ?? '')
  const usage = task?.result?.token_usage?.llm ?? {}
  const memories = task?.result?.memories_extracted ?? {}
  const duration = Number(task?.processing_seconds)
  return {
    ok: true,
    taskId,
    status: String(task?.status ?? ''),
    stage: String(task?.stage ?? ''),
    error,
    cause: classifyError(error),
    createdAt: String(task?.created_at_iso ?? ''),
    updatedAt: String(task?.updated_at_iso ?? ''),
    durationSeconds: Number.isFinite(duration) ? Math.round(duration) : null,
    totalTokens: Number(usage?.total_tokens ?? 0),
    promptTokens: Number(usage?.prompt_tokens ?? 0),
    completionTokens: Number(usage?.completion_tokens ?? 0),
    reasoningTokens: Number(usage?.reasoning_tokens ?? 0),
    memoriesWritten: Number(memories?.memory_write ?? 0),
    memoriesEdited: Number(memories?.memory_edit ?? 0),
    memoriesDeleted: Number(memories?.memory_delete ?? 0),
    archiveUri: String(task?.result?.archive_uri ?? ''),
    checkedAt: new Date().toISOString(),
  }
}

/**
 * 把 DSH 会话 ID 映射到 OpenViking 会话 ID。
 * @param baseUrl - 服务地址。
 * @param apiKey - API Key。
 * @param dshSessionId - DSH 会话 ID，可为空。
 * @returns OpenViking 会话 ID；找不到时返回空串。
 */
async function resolveOvSession(baseUrl, apiKey, dshSessionId) {
  if (dshSessionId !== '') {
    // DSH 会话 ID 有裸 UUID 和 `session-` 前缀两种形态，OpenViking 侧的会话 ID
    // 一律是 `dsh-session-<裸 UUID>`。两种形态都要试，否则只能落到「取最近会话」
    // 的兜底上——多会话时会悄悄指错会话。
    const bare = dshSessionId.replace(/^session-/, '')
    for (const candidate of [`dsh-session-${bare}`, `dsh-session-${dshSessionId}`]) {
      const direct = await probe(baseUrl, `/api/v1/sessions/${encodeURIComponent(candidate)}`, apiKey)
      if (direct.ok) return candidate
    }
  }
  // 兜底：取最近有更新的会话（对话头按钮可能拿不到 DSH 会话 ID）。
  const listed = await probe(baseUrl, '/api/v1/sessions', apiKey)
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
 * 回答一次请求。
 * @param req - Node HTTP 请求。
 * @param res - Node HTTP 响应。
 * @param collect - 生成应答值的函数；收到请求体文本。
 */
async function answer(req, res, collect) {
  const raw = await readBody(req)
  let rpcId = ''
  try {
    rpcId = String(JSON.parse(raw || '{}').rpcId ?? '')
  } catch {
    rpcId = ''
  }
  try {
    const value = await collect(raw)
    sendJson(res, 200, { type: 'server-response', rpcId, result: { ok: true, value } })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    sendJson(res, 200, {
      type: 'server-response',
      rpcId,
      result: { ok: false, error: { code: 'openviking-request-failed', message, details: {} } },
    })
  }
}

/**
 * 解析 client-request 信封。
 * @param raw - 请求体文本。
 * @returns `{rpcId, payload}`；解析失败时给出空值。
 */
function parseEnvelope(raw) {
  try {
    const parsed = JSON.parse(raw || '{}')
    const payload = parsed?.payload
    return {
      rpcId: String(parsed?.rpcId ?? ''),
      payload: typeof payload === 'object' && payload !== null ? payload : {},
    }
  } catch {
    return { rpcId: '', payload: {} }
  }
}

/**
 * 读取请求体。
 * @param req - Node HTTP 请求。
 * @returns 请求体文本。
 */
async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  return Buffer.concat(chunks).toString('utf8')
}

/**
 * 写出一个 JSON 响应。
 * @param res - Node HTTP 响应。
 * @param status - HTTP 状态码。
 * @param payload - JSON 负载。
 */
function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(body)
}

/**
 * 采集一次 OpenViking 状态。所有子项互相独立：任何一项失败只影响它自己。
 * @returns 状态快照。
 */
async function collectStatus() {
  const connection = await resolveConnection()
  const url = connection.url
  const [health, ready, memories, sessions, queue, tasks] = await Promise.all([
    probe(url, '/health', connection.apiKey),
    probe(url, '/ready', connection.apiKey),
    probe(url, '/api/v1/stats/memories', connection.apiKey),
    probe(url, '/api/v1/sessions', connection.apiKey),
    probe(url, '/api/v1/observer/queue', connection.apiKey),
    collectTasks(url, connection.apiKey),
  ])
  const pendingLocal = await countLocalPending()
  const memoryResult = memories.result ?? {}
  const sessionList = Array.isArray(sessions.result) ? sessions.result : []
  const now = Date.now()
  const recent = sessionList.filter((item) => {
    const stamp = Date.parse(String(item?.mod_time ?? ''))
    return Number.isFinite(stamp) && now - stamp < 60 * 60 * 1000
  })
  const lastModified = sessionList
    .map((item) => String(item?.mod_time ?? ''))
    .filter((value) => value !== '')
    .sort()
    .at(-1) ?? ''

  return {
    url,
    apiKeyMasked: maskKey(connection.apiKey),
    apiKeyPresent: Boolean(connection.apiKey),
    authMode: health.result?.auth_mode ?? '',
    connected: health.ok && health.result?.healthy === true,
    version: String(health.result?.version ?? ''),
    healthStatus: String(health.result?.status ?? ''),
    healthError: health.ok ? '' : health.message,
    ready: ready.result ?? null,
    readyError: ready.ok ? '' : ready.message,
    memories: memoryResult.total_memories === undefined ? null : {
      total: Number(memoryResult.total_memories ?? 0),
      byCategory: memoryResult.by_category ?? {},
      hotness: memoryResult.hotness_distribution ?? {},
      staleness: memoryResult.staleness ?? {},
    },
    memoriesError: memories.ok ? '' : memories.message,
    sessions: {
      total: sessionList.length,
      recentCount: recent.length,
      lastModified,
      recent: sessionList
        .slice()
        .sort((a, b) => String(b?.mod_time ?? '').localeCompare(String(a?.mod_time ?? '')))
        .slice(0, 6)
        .map((item) => ({
          sessionId: String(item?.session_id ?? ''),
          uri: String(item?.uri ?? ''),
          modified: String(item?.mod_time ?? ''),
        })),
    },
    sessionsError: sessions.ok ? '' : sessions.message,
    queue: parseQueue(queue.result),
    queueError: queue.ok ? '' : queue.message,
    pendingLocal,
    autoCapture: readAutoCapture(),
    captureConfig: readCaptureConfig(),
    tasks,
    checkedAt: new Date().toISOString(),
  }
}

/**
 * 采集后台任务概况。
 * @param baseUrl - 服务地址。
 * @param apiKey - API Key。
 * @returns 任务摘要。
 */
async function collectTasks(baseUrl, apiKey) {
  const result = await probe(baseUrl, `/api/v1/tasks?limit=${TASK_LIMIT}`, apiKey)
  if (!result.ok) {
    return {
      error: result.message,
      limit: TASK_LIMIT,
      counts: emptyCounts(),
      byType: {},
      recent: [],
      failed: [],
      latestAt: '',
    }
  }
  const list = Array.isArray(result.result) ? result.result : []
  const items = list.map(mapTask)
  const counts = emptyCounts()
  const byType = {}
  for (const item of items) {
    counts.total += 1
    if (item.status === '') counts.unknown = (counts.unknown ?? 0) + 1
    else if (counts[item.status] === undefined) counts[item.status] = 1
    else counts[item.status] += 1
    byType[item.type || 'unknown'] = (byType[item.type || 'unknown'] ?? 0) + 1
  }

  // 失败任务逐个判定处置方式：已覆盖 / 无待提交 / 可重跑 / 不支持。
  // 状态页只读，不会触发任何重跑。
  const failedItems = items.filter((item) => item.status === 'failed')
  await mapLimit(failedItems, DISPOSITION_CONCURRENCY, async (item) => {
    const info = await inspectTask(baseUrl, apiKey, item)
    item.disposition = info.disposition
  })
  counts.unresolved = failedItems.filter((item) => item.disposition !== 'covered' && item.disposition !== 'empty').length
  const latestAt = items
    .map((item) => item.updatedAt || item.createdAt)
    .filter((value) => value !== '')
    .sort()
    .at(-1) ?? ''
  return {
    error: '',
    limit: TASK_LIMIT,
    counts,
    byType,
    recent: items.slice(0, RECENT_LIMIT),
    failed: items.filter((item) => item.status === 'failed').slice(0, FAILED_LIMIT),
    latestAt,
  }
}

/**
 * 空的任务计数。
 * @returns 各状态计数。
 */
function emptyCounts() {
  return { total: 0, pending: 0, running: 0, cancelling: 0, completed: 0, failed: 0, cancelled: 0, unknown: 0, unresolved: 0 }
}

/**
 * 把一个服务端任务对象映射成页面需要的形状。
 * @param task - `/api/v1/tasks` 返回的一项。
 * @returns 任务条目。
 */
function mapTask(task) {
  const error = String(task?.error ?? '')
  const duration = Number(task?.processing_seconds)
  return {
    taskId: String(task?.task_id ?? ''),
    type: String(task?.task_type ?? ''),
    status: String(task?.status ?? ''),
    stage: String(task?.stage ?? ''),
    resourceId: String(task?.resource_id ?? ''),
    createdAt: String(task?.created_at_iso ?? ''),
    updatedAt: String(task?.updated_at_iso ?? ''),
    durationSeconds: Number.isFinite(duration) ? Math.round(duration) : null,
    error,
    cause: classifyError(error),
    disposition: '',
  }
}

/**
 * 限制并发地映射一个数组。
 * @param items - 输入数组。
 * @param limit - 并发上限。
 * @param worker - 单元素处理函数。
 * @returns 与输入等长的结果数组。
 */
async function mapLimit(items, limit, worker) {
  const results = new Array(items.length)
  let cursor = 0
  const size = Math.max(1, Math.min(limit, items.length))
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (cursor < items.length) {
        const index = cursor
        cursor += 1
        results[index] = await worker(items[index], index)
      }
    }),
  )
  return results
}

/**
 * 判定一个失败任务的处置方式（只读，不触发重跑）。
 * @param baseUrl - 服务地址。
 * @param apiKey - API Key。
 * @param task - 服务端任务对象。
 * @returns `{disposition, message}`；`disposition` 取 `covered` / `empty` / `open` / `unsupported` / `skipped`。
 */
async function inspectTask(baseUrl, apiKey, task) {
  // 兼容两种入参：服务端原始对象（repair 路径）与 mapTask 之后的条目（状态页路径）。
  const type = String(task?.task_type ?? task?.type ?? '')
  const status = String(task?.status ?? '')
  const resourceId = String(task?.resource_id ?? task?.resourceId ?? '')
  const updatedAt = String(task?.updated_at_iso ?? task?.updatedAt ?? '')
  if (status !== 'failed') return { disposition: 'skipped', message: '' }
  if (resourceId === '') {
    return { disposition: 'unsupported', message: '任务没有会话标识' }
  }
  if (type !== 'session_commit') {
    return { disposition: 'unsupported', message: '该任务类型暂不支持自动重跑' }
  }
  const session = await probe(baseUrl, `/api/v1/sessions/${encodeURIComponent(resourceId)}`, apiKey)
  if (!session.ok) {
    // 会话可能已被删除；此时既没有可重放的对象，也无法判断是否已被后续提交覆盖。
    const missing = session.status === 404
    return {
      disposition: 'unsupported',
      message: missing ? '会话已不存在，无法重放' : '会话读取失败，无法判定',
    }
  }
  const lastCommit = Date.parse(String(session.result?.last_commit_at ?? ''))
  const failedAt = Date.parse(updatedAt)
  if (Number.isFinite(lastCommit) && Number.isFinite(failedAt) && lastCommit > failedAt) {
    return { disposition: 'covered', message: '该会话已在此任务之后成功提交，无需重跑' }
  }
  const pendingTokens = Number(session.result?.pending_tokens)
  if (Number.isFinite(pendingTokens) && pendingTokens <= 0) {
    return { disposition: 'empty', message: '该会话没有待提交内容，无需重跑' }
  }
  return { disposition: 'open', message: '' }
}

/**
 * 判断一条错误文本的根因类别。
 * @param message - 错误文本。
 * @returns 根因类别；没有错误时返回空串。
 */
function classifyError(message) {
  const text = String(message ?? '')
  if (!text) return ''
  if (/finish_reason\s*=\s*['"]length['"]|output-token budget|cut off by the output/i.test(text)) return CAUSE_BUDGET
  if (/invalid api key|unauthorized|authentication|\b401\b|\b403\b/i.test(text)) return CAUSE_AUTH
  if (/timeout|timed out|deadline exceeded/i.test(text)) return CAUSE_TIMEOUT
  if (/cancel/i.test(text)) return CAUSE_CANCELLED
  return CAUSE_UNKNOWN
}

/**
 * 探测一个 OpenViking 端点。
 * @param baseUrl - 服务地址。
 * @param path - 端点路径。
 * @param apiKey - API Key，可为空（/health 与 /ready 免鉴权）。
 * @returns `{ok, result, message}`。
 */
async function probe(baseUrl, path, apiKey) {
  return callApi(baseUrl, path, apiKey)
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
 * 解析服务端队列状态表。
 * @param result - `/api/v1/observer/queue` 的 result。
 * @returns 队列摘要。
 */
function parseQueue(result) {
  const text = String(result?.status ?? '')
  const healthy = result?.is_healthy === true
  const hasErrors = result?.has_errors === true
  const empty = { healthy, hasErrors, pending: null, inProgress: null, processed: null, total: null }
  if (!text) return empty
  // 表格形如：`|   Queue   | Pending | In Progress | Processed | Requeued | Errors | Total |`
  // 表头给出列序，TOTAL 行给出合计；按表头取列，避免写死列号。
  const rows = text
    .split('\n')
    .map((line) => line.split('|').map((cell) => cell.trim()))
    .filter((cells) => cells.length > 2)
  const header = rows.find((cells) => cells.includes('Pending'))
  const total = rows.find((cells) => cells.includes('TOTAL'))
  if (!header || !total) return empty
  const column = (name) => {
    const index = header.indexOf(name)
    return index === -1 ? null : index
  }
  const number = (name) => {
    const index = column(name)
    if (index === null) return null
    const parsed = Number.parseInt(String(total[index] ?? ''), 10)
    return Number.isFinite(parsed) ? parsed : null
  }
  return {
    healthy,
    hasErrors,
    pending: number('Pending'),
    inProgress: number('In Progress'),
    processed: number('Processed'),
    total: number('Total'),
  }
}

/**
 * 统计本机待写回队列（写入失败时才会创建的目录）。
 * @returns 待处理文件数；目录不存在时为 0。
 */
async function countLocalPending() {
  try {
    const entries = await readdir(join(homedir(), '.openviking', 'pending'))
    return entries.filter((name) => name.endsWith('.json')).length
  } catch {
    return 0
  }
}

/**
 * 读取自动记忆开关的当前取值。
 * @returns `{enabled, source}`。
 */
function readAutoCapture() {
  const envValue = readBool(process.env.OPENVIKING_AUTO_CAPTURE)
  if (envValue !== undefined) return { enabled: envValue, source: 'env' }
  const file = readConfFile('ovcli.conf')
  const plugin = sectionOf(file, 'plugin')
  const dsh = sectionOf(plugin, 'dsh')
  for (const scope of [dsh, plugin]) {
    const value = readBool(scope?.autoCapture ?? scope?.syncTurns)
    if (value !== undefined) return { enabled: value, source: 'ovcli.conf' }
  }
  return { enabled: true, source: 'default' }
}

/**
 * 读取与捕获相关的阈值配置。
 * @returns 阈值摘要。
 */
function readCaptureConfig() {
  const file = readConfFile('ovcli.conf')
  const plugin = sectionOf(file, 'plugin')
  const dsh = sectionOf(plugin, 'dsh')
  const scope = { ...plugin, ...dsh }
  const number = (value) => {
    const parsed = Number.parseInt(String(value ?? ''), 10)
    return Number.isFinite(parsed) ? parsed : null
  }
  const envThreshold = number(process.env.OPENVIKING_COMMIT_TOKEN_THRESHOLD)
  return {
    commitTokenThreshold: envThreshold
      ?? number(scope.commitTokenThreshold)
      ?? readProfileThreshold()
      ?? 20000,
    captureMode: String(scope.captureMode ?? 'semantic'),
  }
}

/**
 * 从 DSH profile 补丁里读取记忆插件的提交阈值。
 * 记忆插件的运行时配置（`openviking-memory-runtime`）不在 ovcli.conf 里，
 * 而是写在 profile 的 cordis 补丁中；这里做一次最小文本解析。
 * @returns 阈值；找不到时返回 null。
 */
function readProfileThreshold() {
  const candidates = []
  if (process.env.DSH_PROFILE_DIR) candidates.push(join(process.env.DSH_PROFILE_DIR, 'cordis.patch.yml'))
  candidates.push(join(homedir(), '.dsh', 'profiles', process.env.DSH_PROFILE || 'desktop', 'cordis.patch.yml'))
  for (const file of candidates) {
    let text = ''
    try {
      text = readFileSync(file, 'utf8')
    } catch {
      continue
    }
    // 只关心 openviking-memory-runtime 这一节：从它开始到下一个顶层 `- id:` 之前。
    const start = text.indexOf('openviking-memory-runtime')
    if (start === -1) continue
    const rest = text.slice(start)
    const end = rest.indexOf('\n- id:')
    const block = end === -1 ? rest : rest.slice(0, end)
    const match = /commitTokenThreshold\s*:\s*["']?(\d+)/.exec(block)
    if (match === null) continue
    const parsed = Number.parseInt(match[1], 10)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

/**
 * 读取 ~/.openviking 下的一个 JSON 配置文件。
 * @param name - 文件名。
 * @returns 解析后的对象；读不到时返回空对象。
 */
function readConfFile(name) {
  try {
    // 同步读取：宿主侧每几百毫秒才刷新一次面板，异步读取会让 collectStatus 变复杂。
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
 * 解析布尔值。
 * @param value - 原始值。
 * @returns 布尔值；无法解析时返回 undefined。
 */
function readBool(value) {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value === 'boolean') return value
  const text = String(value).trim().toLowerCase()
  if (['1', 'true', 'yes', 'on'].includes(text)) return true
  if (['0', 'false', 'no', 'off'].includes(text)) return false
  return undefined
}

/**
 * 解析 OpenViking 的连接配置：环境变量 → ovcli.conf → ov.conf。
 * @returns `{url, apiKey}`。
 */
async function resolveConnection() {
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
 * 掩码 API Key：只保留首尾少量字符。
 * @param key - 原始 Key。
 * @returns 掩码文本；空 Key 返回空串。
 */
function maskKey(key) {
  const text = String(key ?? '')
  if (!text) return ''
  if (text.length <= 8) return `${text.slice(0, 2)}****`
  return `${text.slice(0, 4)}…${text.slice(-4)}`
}

/**
 * 对失败任务做一键修复。
 *
 * 修复策略（只做安全、可重放的动作）：
 * 1. 会话任务在该任务之后已有成功提交 → 标记「已覆盖」，不再重跑；
 * 2. 其余会话任务 → 重新提交一次会话（`POST /api/v1/sessions/{id}/commit`）；
 * 3. 配置类根因（密钥失效、输出预算不足）→ 随结果给出服务端修复建议；
 * 4. 不支持的任务类型 → 标记「不支持」。
 *
 * @param payload - 请求负载；`{taskIds?: string[]}`，为空表示最近的全部失败任务。
 * @returns 修复结果。
 */
async function repairTasks(payload) {
  const connection = await resolveConnection()
  const url = connection.url
  if (!url) return { ok: false, error: 'OpenViking 地址未配置', results: [] }
  const listed = await probe(url, '/api/v1/tasks?limit=200&status=failed', connection.apiKey)
  if (!listed.ok) return { ok: false, error: listed.message, results: [] }
  const all = Array.isArray(listed.result) ? listed.result : []
  const wanted = Array.isArray(payload?.taskIds) ? payload.taskIds.map((id) => String(id ?? '')).filter((id) => id !== '') : []
  const targets = wanted.length > 0
    ? all.filter((task) => wanted.includes(String(task?.task_id ?? '')))
    : all.slice(0, REPAIR_LIMIT)
  const results = []
  for (const task of targets) {
    results.push(await repairOne(url, connection.apiKey, task))
  }
  const missing = wanted.filter((id) => !all.some((task) => String(task?.task_id ?? '') === id))
  for (const id of missing) {
    results.push({ taskId: id, action: 'missing', ok: false, message: '任务不存在或已不在失败列表中' })
  }
  return {
    ok: true,
    checkedAt: new Date().toISOString(),
    requested: targets.length + missing.length,
    retried: results.filter((item) => item.action === 'retried' && item.ok === true).length,
    covered: results.filter((item) => item.action === 'covered').length,
    empty: results.filter((item) => item.action === 'empty').length,
    failed: results.filter((item) => item.ok !== true).length,
    results,
  }
}

/**
 * 修复一个任务。
 * @param baseUrl - 服务地址。
 * @param apiKey - API Key。
 * @param task - 服务端任务对象。
 * @returns 单个任务的修复结果。
 */
async function repairOne(baseUrl, apiKey, task) {
  const taskId = String(task?.task_id ?? '')
  const type = String(task?.task_type ?? '')
  const status = String(task?.status ?? '')
  const resourceId = String(task?.resource_id ?? '')
  const cause = classifyError(task?.error)
  const base = { taskId, type, status, cause }
  const info = await inspectTask(baseUrl, apiKey, task)
  if (info.disposition === 'covered') return { ...base, action: 'covered', ok: true, message: info.message }
  if (info.disposition === 'empty') return { ...base, action: 'empty', ok: true, message: info.message }
  if (info.disposition === 'unsupported') return { ...base, action: 'unsupported', ok: false, message: info.message }
  if (info.disposition === 'skipped') {
    return { ...base, action: 'skipped', ok: false, message: `任务状态为 ${status || '未知'}，无需修复` }
  }

  const retried = await callApi(baseUrl, `/api/v1/sessions/${encodeURIComponent(resourceId)}/commit`, apiKey, {
    method: 'POST',
    body: JSON.stringify({}),
  })
  if (!retried.ok) {
    return { ...base, action: 'retried', ok: false, message: retried.message }
  }
  const newTaskId = String(retried.result?.task_id ?? retried.result?.taskId ?? '')
  return {
    ...base,
    action: 'retried',
    ok: true,
    newTaskId,
    message: newTaskId === '' ? '已重新提交' : `已重新提交（新任务 ${newTaskId}）`,
  }
}

var REQUEST_TIMEOUT_MS_OV = 8e3;
var TASK_POLL_INTERVAL_MS = 700;
var TASK_POLL_LIMIT_MS = 8e3;
var DELETE_DELAY_MS = 1500;
function applyOv(ctx) {
  const dispose = ctx.commands.register({
    name: "ov",
    description: "Upload the current session to OpenViking, then delete it locally",
    input: { hint: "[keep]" },
    handler: (invocation) => runOv(ctx, invocation)
  });
  ctx.effect(
    () => () => {
      if (typeof dispose === "function") dispose();
    },
    "ov-command: /ov"
  );
  ctx.logger?.info?.("ov-command: /ov registered");
}
async function runOv(ctx, invocation) {
  const dshSessionId = String(invocation?.agent?.session?.id ?? invocation?.agent?.id ?? "").trim();
  if (dshSessionId === "") {
    return { kind: "error", text: "\u6CA1\u6709\u62FF\u5230\u5F53\u524D\u4F1A\u8BDD ID\uFF0C\u65E0\u6CD5\u4E0A\u4F20\u3002" };
  }
  const keep = String(invocation?.rawInput ?? "").trim().toLowerCase() === "keep";
  const bare = dshSessionId.replace(/^session-/, "");
  const connection = resolveConnection_OV();
  const url = connection.url;
  if (url === "") {
    return {
      kind: "error",
      text: "OpenViking \u5730\u5740\u672A\u914D\u7F6E\uFF1A\u8BF7\u8BBE\u7F6E OPENVIKING_URL\uFF0C\u6216\u5199\u5165 ~/.openviking/ovcli.conf\u3002"
    };
  }
  const ovSessionId = await resolveOvSession_OV(url, connection.apiKey, dshSessionId);
  if (ovSessionId === "") {
    return { kind: "error", text: `OpenViking \u4E0A\u6CA1\u6709\u4F1A\u8BDD dsh-session-${bare}\uFF0C\u65E0\u6CD5\u4E0A\u4F20\u3002` };
  }
  const committed = await callApi_OV(
    url,
    `/api/v1/sessions/${encodeURIComponent(ovSessionId)}/commit`,
    connection.apiKey,
    { method: "POST", body: JSON.stringify({}) }
  );
  if (!committed.ok) {
    return { kind: "error", text: `\u4E0A\u4F20\u5931\u8D25\uFF1A${committed.message}` };
  }
  const taskId = String(committed.result?.task_id ?? committed.result?.taskId ?? "");
  const task = taskId === "" ? null : await waitForTask(url, connection.apiKey, taskId);
  const lines = [];
  if (task === null) {
    lines.push(`\u5DF2\u63D0\u4EA4\u5230 OpenViking\uFF08${ovSessionId}\uFF09`);
  } else if (task.status === "failed") {
    lines.push(`\u5DF2\u63D0\u4EA4\u5230 OpenViking\uFF08${ovSessionId}\uFF09\uFF0C\u4F46\u62BD\u53D6\u4EFB\u52A1\u5931\u8D25\uFF1A${truncate(task.error, 200) || "\u672A\u77E5\u539F\u56E0"}`);
  } else {
    lines.push(`\u5DF2\u63D0\u4EA4\u5230 OpenViking\uFF08${ovSessionId}\uFF0C\u4EFB\u52A1 ${task.status}\uFF09`);
  }
  if (keep) {
    lines.push("\u672C\u5730\u4F1A\u8BDD\u4FDD\u7559\uFF08/ov keep\uFF09\u3002");
    return { kind: "success", text: lines.join("\uFF0C") };
  }
  setTimeout(() => {
    void deleteLocalSession(ctx, dshSessionId);
  }, DELETE_DELAY_MS);
  lines.push("\u672C\u5730\u4F1A\u8BDD\u5DF2\u5220\u9664\u3002");
  return { kind: "success", text: lines.join("\uFF0C") };
}
async function deleteLocalSession(ctx, sessionId) {
  let registry = null;
  try {
    registry = ctx.get("workspaceRegistry");
  } catch {
    registry = null;
  }
  if (registry === null || registry === void 0 || typeof registry.deleteSession !== "function") {
    ctx.logger?.warn?.("ov-command: workspaceRegistry.deleteSession \u4E0D\u53EF\u7528\uFF08archive-manager \u672A\u542F\u7528\uFF1F\uFF09");
    return;
  }
  try {
    await registry.deleteSession(sessionId);
    ctx.logger?.info?.(`ov-command: session "${sessionId}" deleted`);
  } catch (error) {
    ctx.logger?.warn?.(`ov-command: delete session "${sessionId}" failed: ${String(error?.message ?? error)}`);
  }
}
async function waitForTask(baseUrl, apiKey, taskId) {
  const deadline = Date.now() + TASK_POLL_LIMIT_MS;
  for (; ; ) {
    const detail = await callApi_OV(baseUrl, `/api/v1/tasks/${encodeURIComponent(taskId)}`, apiKey);
    const status = String(detail.result?.status ?? "");
    if (detail.ok && status !== "" && status !== "running" && status !== "pending" && status !== "queued") {
      return { status, error: String(detail.result?.error ?? "") };
    }
    if (Date.now() >= deadline) return { status: status === "" ? "running" : status, error: "" };
    await sleep_OV(TASK_POLL_INTERVAL_MS);
  }
}
async function resolveOvSession_OV(baseUrl, apiKey, dshSessionId) {
  const bare = dshSessionId.replace(/^session-/, "");
  for (const candidate of [`dsh-session-${bare}`, `dsh-session-${dshSessionId}`]) {
    const direct = await callApi_OV(baseUrl, `/api/v1/sessions/${encodeURIComponent(candidate)}`, apiKey);
    if (direct.ok) return candidate;
  }
  const listed = await callApi_OV(baseUrl, "/api/v1/sessions", apiKey);
  const items = Array.isArray(listed.result) ? listed.result : [];
  let newest = "";
  let newestStamp = Number.NEGATIVE_INFINITY;
  for (const item of items) {
    const stamp = Date.parse(String(item?.mod_time ?? ""));
    if (!Number.isFinite(stamp) || stamp <= newestStamp) continue;
    newestStamp = stamp;
    newest = String(item?.session_id ?? "");
  }
  return newest;
}
async function callApi_OV(baseUrl, path, apiKey, init = {}) {
  if (!baseUrl) return { ok: false, result: null, message: "OpenViking \u5730\u5740\u672A\u914D\u7F6E", status: 0 };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS_OV);
  try {
    const headers = { accept: "application/json" };
    if (apiKey) headers.authorization = `Bearer ${apiKey}`;
    if (init.body !== void 0) headers["content-type"] = "application/json";
    const response = await fetch(`${baseUrl}${path}`, { ...init, headers, signal: controller.signal });
    const text = await response.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }
    if (!response.ok) {
      return { ok: false, result: null, message: extractMessage_OV(body) || `HTTP ${response.status}`, status: response.status };
    }
    return { ok: true, result: body?.result ?? body ?? null, message: "", status: response.status };
  } catch (error) {
    const message = error?.name === "AbortError" ? `\u8BF7\u6C42\u8D85\u65F6\uFF08${REQUEST_TIMEOUT_MS_OV}ms\uFF09` : String(error?.message ?? error);
    return { ok: false, result: null, message, status: 0 };
  } finally {
    clearTimeout(timer);
  }
}
function extractMessage_OV(body) {
  const detail = body?.detail;
  if (typeof detail === "string" && detail !== "") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((item) => String(item?.msg ?? JSON.stringify(item))).join("; ");
  }
  if (typeof detail === "object" && detail !== null) {
    try {
      return JSON.stringify(detail);
    } catch {
      return "";
    }
  }
  if (typeof body?.error === "string" && body.error !== "") return body.error;
  if (typeof body?.message === "string" && body.message !== "") return body.message;
  return "";
}
function resolveConnection_OV() {
  const env = process.env;
  const cliFile = readConfFile_OV("ovcli.conf");
  const ovFile = readConfFile_OV("ov.conf");
  const plugin = sectionOf_OV(cliFile, "plugin");
  const server = sectionOf_OV(ovFile, "server");
  const url = String(
    env.OPENVIKING_URL ?? env.OPENVIKING_BASE_URL ?? cliFile.url ?? plugin.url ?? server.url ?? ""
  ).replace(/\/+$/, "");
  const apiKey = String(
    env.OPENVIKING_API_KEY ?? env.OPENVIKING_BEARER_TOKEN ?? cliFile.api_key ?? plugin.apiKey ?? server.root_api_key ?? ""
  );
  return { url, apiKey };
}
function readConfFile_OV(name) {
  try {
    const text = readFileSync(join(homedir(), ".openviking", name), "utf8");
    const parsed = JSON.parse(text);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}
function sectionOf_OV(value, key) {
  const section = value?.[key];
  return typeof section === "object" && section !== null ? section : {};
}
function truncate(text, max) {
  const value = String(text ?? "");
  return value.length <= max ? value : `${value.slice(0, max)}\u2026`;
}
function sleep_OV(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function apply(ctx) {
  const dispose = applySettings(ctx);
  try {
    applyOv(ctx);
  } catch (error) {
    if (typeof dispose === "function") dispose();
    throw error;
  }
}
export { apply, inject };
