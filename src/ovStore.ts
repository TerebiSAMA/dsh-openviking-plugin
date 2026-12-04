/**
 * OpenViking 浏览器半的共享状态仓库。
 *
 * 以前每个 UI 面（顶部芯片、右侧面板、左侧概览、设置页）各自起一套 `useEffect`
 * 轮询同一份 `/api/openviking/status`，切页之后定时器还会互相叠加。这里把「状态 +
 * 定时器 + 在飞请求」收敛成模块级单例：无论挂几个面，一个 ctx 只有一个状态定时器、
 * 一次在飞请求，订阅者共享同一份冻结快照。
 *
 * 为了让测试能精确驱动定时器与可见性，构造器接受可注入的 `scheduler` / `visibility`；
 * 生产环境默认用全局 `setInterval` 与 `document`。
 */

import { useCallback, useSyncExternalStore } from 'react'
import { commitFinished, commitPhase } from './ovFormat.ts'
import type { OvCommitProgress, OvStatus, OvSyncState } from './ovTypes.ts'

/** 可注入的定时器接口（测试用假时钟替换）。 */
export type OvScheduler = {
  setInterval(fn: () => void, ms: number): unknown
  clearInterval(handle: unknown): void
}

/** 可注入的页面可见性接口（测试用假 visibility 替换）。 */
export type OvVisibility = {
  hidden: boolean
  addEventListener(type: 'visibilitychange', cb: () => void): void
  removeEventListener(type: 'visibilitychange', cb: () => void): void
}

/** 全局状态快照。每个字段变化都会让 `revision` 加一，订阅者据此判断是否重渲染。 */
export type OvStoreSnapshot = {
  status: OvStatus | null
  error: string
  loading: boolean
  updatedAt: number
  revision: number
}

/** 单个会话通道的快照。每个会话一份，互不影响。 */
export type SessionSnapshot = {
  sessionId: string
  phase: 'idle' | 'loading' | 'ready' | 'error'
  state: OvSyncState | null
  progress: OvCommitProgress | null
  taskId: string
  action: Action | null
  lastAction: Action | null
  busy: boolean
  compacting: boolean
  actionError: string
  pollError: string
  error: string
  updatedAt: number
  revision: number
}

/** 会话动作。 */
export type Action = 'commit' | 'sync'

/** 动作结果；`busy`/`no-session`/`disposed` 只回给调用方，不写进快照。 */
export type ActionOutcome =
  | { ok: true; taskId?: string }
  | { ok: false; reason: 'no-session' | 'busy' | 'disposed' | 'error'; error?: string; ignored?: boolean }

/** 会话通道的内部条目；`Task 4` 的动作用同一个 entry 记录在飞请求与任务轮询。 */
type SessionEntry = {
  id: string
  snapshot: SessionSnapshot
  listeners: Set<() => void>
  refs: number
  timer: unknown
  inFlight: Promise<void> | null
  epoch: number
  seq: number
  /** 任务轮询与状态轮询独立：共用 `entry.seq` 会让每次状态刷新作废在飞的任务响应。 */
  taskTimer: unknown
  taskInFlight: Promise<void> | null
  taskSeq: number
  /** `force` 在飞时置位，响应 settle 后补发一次。 */
  trailing: boolean
}

/** store 的公开接口。`OvStore` 这个名字会被会话通道等后续任务引用。 */
export type OvStore = {
  attach(ctx: any): void
  dispose(): void
  getSnapshot(): OvStoreSnapshot
  subscribe(listener: () => void): () => void
  refreshStatus(opts?: { force?: boolean }): Promise<void>
  subscribeSession(sessionId: string, listener: () => void): () => void
  getSessionSnapshot(sessionId: string | undefined): SessionSnapshot
  refreshSession(sessionId: string | undefined, opts?: { force?: boolean }): Promise<void>
  commit(sessionId: string | undefined): Promise<ActionOutcome>
  sync(sessionId: string | undefined): Promise<ActionOutcome>
  retry(sessionId: string | undefined): Promise<ActionOutcome>
  clearActionError(sessionId: string | undefined): void
}

/** 没有数据时的冻结空快照。 */
const EMPTY: OvStoreSnapshot = Object.freeze({ status: null, error: '', loading: false, updatedAt: 0, revision: 0 })

/** 没有会话时的冻结空会话快照；引用稳定，`useSyncExternalStore` 依赖这一点。 */
const EMPTY_SESSION: SessionSnapshot = Object.freeze({
  sessionId: '',
  phase: 'idle',
  state: null,
  progress: null,
  taskId: '',
  action: null,
  lastAction: null,
  busy: false,
  compacting: false,
  actionError: '',
  pollError: '',
  error: '',
  updatedAt: 0,
  revision: 0,
})

/**
 * 生产环境的定时器。
 *
 * 必须通过 `globalThis` 调用：浏览器的 `setInterval`/`clearInterval` 是宿主函数，
 * 作为对象方法调用（`this` 变成 scheduler 对象）会抛 `TypeError: Illegal invocation`。
 * 这个错误会被 slot 的错误边界捕获并退位，表现为顶部芯片/左栏计数不渲染。
 */
const REAL_SCHEDULER: OvScheduler = {
  setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
  clearInterval: (handle) => globalThis.clearInterval(handle as ReturnType<typeof setInterval>),
}

/** 生产环境的可见性来源；非浏览器环境（单元测试/SSR）下为 null。 */
const REAL_VISIBILITY: OvVisibility | null =
  typeof document !== 'undefined' ? (document as unknown as OvVisibility) : null

/**
 * 创建一个状态仓库。生产环境用导出的 `ovStore` 单例，测试用本工厂隔离状态。
 * @param options - 可注入的定时器与可见性来源。
 * @returns store 实例。
 */
export function createOvStore(
  options: { scheduler?: OvScheduler; visibility?: OvVisibility } = {},
): OvStore {
  const scheduler = options.scheduler ?? REAL_SCHEDULER
  const visibility = options.visibility ?? REAL_VISIBILITY
  let ctx: any = null
  let snapshot: OvStoreSnapshot = EMPTY
  const listeners = new Set<() => void>()
  const sessions = new Map<string, SessionEntry>()
  /** 未知会话的 idle 快照缓存：保证同一 id 每次返回同一引用。 */
  const idleSessionSnapshots = new Map<string, SessionSnapshot>()
  let refs = 0
  let timer: unknown = null
  let inFlight: Promise<void> | null = null
  let trailing = false
  let disposed = false
  let seq = 0
  let visibilityBound = false

  const emit = (next: OvStoreSnapshot) => {
    snapshot = Object.freeze({ ...next, revision: next.revision + 1 })
    for (const listener of [...listeners]) listener()
  }
  const clearTimer = () => {
    if (timer !== null) {
      scheduler.clearInterval(timer)
      timer = null
    }
  }
  const retime = () => {
    clearTimer()
    if (disposed || refs === 0 || visibility?.hidden === true) return
    timer = scheduler.setInterval(() => void refreshStatus(), 15_000)
  }
  const refreshStatus = (opts: { force?: boolean } = {}): Promise<void> => {
    if (!ctx || disposed) return Promise.resolve()
    if (inFlight) {
      if (opts.force) trailing = true
      return inFlight
    }
    const current = ++seq
    emit({ ...snapshot, loading: true })
    const request = (async () => {
      try {
        const result = await ctx.connection.rpc.call('/api', 'openviking/status', {})
        if (current !== seq || disposed) return
        if (result?.ok === false) {
          emit({ ...snapshot, loading: false, error: String(result?.error?.message ?? 'error'), updatedAt: Date.now() })
        } else {
          emit({
            ...snapshot,
            status: (result?.value ?? result) as OvStatus,
            loading: false,
            error: '',
            updatedAt: Date.now(),
          })
        }
      } catch (cause: any) {
        if (current === seq && !disposed) {
          emit({ ...snapshot, loading: false, error: String(cause?.message ?? cause), updatedAt: Date.now() })
        }
      }
    })()
    inFlight = request
    void request.finally(() => {
      // epoch 守卫：attach / dispose 会让 seq 前进，旧请求不得清理新请求的 inFlight，也不得重启新 epoch 的 timer。
      if (current !== seq) return
      inFlight = null
      retime()
      if (trailing) {
        trailing = false
        void refreshStatus()
      }
    })
    return request
  }
  const idleSession = (id: string): SessionSnapshot => {
    const cached = idleSessionSnapshots.get(id)
    if (cached) return cached
    const frozen = Object.freeze({ ...EMPTY_SESSION, sessionId: id })
    idleSessionSnapshots.set(id, frozen)
    return frozen
  }
  /** 错误优先级：动作失败 > 轮询失败 > 上次任务失败 > 状态自报错误。 */
  const deriveSessionError = (state: SessionSnapshot): string => {
    if (state.actionError !== '') return state.actionError
    if (state.pollError !== '') return state.pollError
    const lastTask = state.state?.lastTask
    const lastError = String(lastTask?.error ?? lastTask?.cause ?? '').replace(/^Error:\s*/, '').trim()
    if (lastError !== '') return lastError
    return String(state.state?.error ?? '').trim()
  }
  const ensureSession = (id: string): SessionEntry => {
    const existing = sessions.get(id)
    if (existing) return existing
    const entry: SessionEntry = {
      id,
      snapshot: idleSession(id),
      listeners: new Set(),
      refs: 0,
      timer: null,
      inFlight: null,
      epoch: 0,
      seq: 0,
      taskTimer: null,
      taskInFlight: null,
      taskSeq: 0,
      trailing: false,
    }
    sessions.set(id, entry)
    return entry
  }
  /** 写入一份冻结快照并通知该会话的订阅者；`revision` 只增不减。 */
  const patchSession = (entry: SessionEntry, patch: Partial<SessionSnapshot>) => {
    if (sessions.get(entry.id) !== entry) return
    const merged: SessionSnapshot = { ...entry.snapshot, ...patch }
    const next = Object.freeze({
      ...merged,
      error: deriveSessionError(merged),
      revision: entry.snapshot.revision + 1,
    })
    entry.snapshot = next
    for (const listener of [...entry.listeners]) listener()
  }
  const clearSessionTimer = (entry: SessionEntry) => {
    if (entry.timer !== null) {
      scheduler.clearInterval(entry.timer)
      entry.timer = null
    }
  }
  /** 任务终态：done / failed / cancelled。 */
  const isTerminalPhase = (progress: OvCommitProgress | null): boolean =>
    progress !== null && commitFinished(progress.phase)
  const clearTaskTimer = (entry: SessionEntry) => {
    if (entry.taskTimer !== null) {
      scheduler.clearInterval(entry.taskTimer)
      entry.taskTimer = null
    }
  }
  /** 停掉任务轮询并作废在飞的任务响应（新 commit / 退订 / attach / dispose 都会用到）。 */
  const stopTaskPoll = (entry: SessionEntry) => {
    clearTaskTimer(entry)
    entry.taskSeq += 1
    entry.taskInFlight = null
  }
  /** 有任务在跑或动作在飞时收紧到 1.5s，空闲 10s。任务进度由独立的 task timer 驱动。 */
  const desiredSessionDelay = (entry: SessionEntry): number => {
    const { busy, state } = entry.snapshot
    const phase = state?.sync?.phase
    return busy || state?.runningTask != null || phase === 'compacting' || phase === 'committing' ? 1_500 : 10_000
  }
  const retimeSession = (entry: SessionEntry) => {
    clearSessionTimer(entry)
    if (disposed || entry.refs === 0 || visibility?.hidden === true) return
    entry.timer = scheduler.setInterval(() => void refreshSession(entry.id), desiredSessionDelay(entry))
  }
  const progressFrom = (taskId: string): OvCommitProgress => ({
    taskId,
    phase: 'queued',
    status: 'queued',
    stage: '',
    error: '',
    cause: '',
    durationSeconds: null,
    totalTokens: 0,
    memoriesWritten: 0,
    memoriesEdited: 0,
    memoriesDeleted: 0,
  })
  /**
   * 启动任务轮询。任务定时器与状态定时器完全独立：状态轮询会推进 `entry.seq`，
   * 任务响应若也挂在上面就会被每次心跳作废；`taskSeq` 只服务于任务。
   */
  const startTaskPoll = (entry: SessionEntry) => {
    stopTaskPoll(entry)
    if (disposed || entry.refs === 0 || visibility?.hidden === true) return
    if (!entry.snapshot.progress || isTerminalPhase(entry.snapshot.progress)) return
    const tick = () => void tickTask(entry)
    tick()
    entry.taskTimer = scheduler.setInterval(tick, 1_500)
  }
  const tickTask = (entry: SessionEntry) => {
    if (entry.taskInFlight) return
    const taskId = entry.snapshot.taskId
    if (taskId === '' || disposed || entry.refs === 0 || visibility?.hidden === true) {
      clearTaskTimer(entry)
      return
    }
    const epoch = entry.epoch
    const series = entry.taskSeq
    const stillCurrent = () =>
      epoch === entry.epoch &&
      series === entry.taskSeq &&
      entry.refs > 0 &&
      !disposed &&
      sessions.get(entry.id) === entry
    const request = (async () => {
      try {
        const result = await ctx.connection.rpc.call('/api', 'openviking/session', { action: 'task', taskId })
        if (!stillCurrent()) return
        if (result?.ok === false || result?.value?.ok === false) {
          const message = result?.ok === false ? String(result?.error?.message ?? 'error') : String(result?.value?.error ?? 'error')
          const prev = entry.snapshot.progress ?? progressFrom(taskId)
          patchSession(entry, { progress: { ...prev, phase: 'failed', error: message } })
          stopTaskPoll(entry)
          return
        }
        const value = (result?.value ?? result) as Record<string, any>
        const phase = commitPhase(String(value?.status ?? ''))
        const seconds = Number(value?.durationSeconds ?? 0)
        const prev = entry.snapshot.progress ?? progressFrom(taskId)
        patchSession(entry, {
          progress: {
            ...prev,
            phase,
            status: String(value?.status ?? ''),
            stage: String(value?.stage ?? ''),
            error: String(value?.error ?? ''),
            cause: String(value?.cause ?? ''),
            durationSeconds: Number.isFinite(seconds) && seconds > 0 ? seconds : prev.durationSeconds,
            totalTokens: Number(value?.totalTokens ?? 0),
            memoriesWritten: Number(value?.memoriesWritten ?? 0),
            memoriesEdited: Number(value?.memoriesEdited ?? 0),
            memoriesDeleted: Number(value?.memoriesDeleted ?? 0),
          },
        })
        if (commitFinished(phase)) {
          stopTaskPoll(entry)
          await refreshSession(entry.id, { force: true })
        }
      } catch (cause: any) {
        if (!stillCurrent()) return
        const prev = entry.snapshot.progress ?? progressFrom(taskId)
        patchSession(entry, { progress: { ...prev, phase: 'failed', error: String(cause?.message ?? cause) } })
        stopTaskPoll(entry)
      }
    })()
    entry.taskInFlight = request
    void request.finally(() => {
      if (entry.taskInFlight === request) entry.taskInFlight = null
    })
  }
  const refreshSession = (id: string | undefined, opts: { force?: boolean } = {}): Promise<void> => {
    if (!ctx || disposed || typeof id !== 'string' || id === '') return Promise.resolve()
    const entry = ensureSession(id)
    if (entry.inFlight) {
      if (opts.force === true) entry.trailing = true
      return entry.inFlight
    }
    const epoch = entry.epoch
    const current = ++entry.seq
    // 响应只对「发起时的 epoch/seq、仍有订阅者、store 未销毁」生效；退订、attach、dispose 都会让旧响应作废。
    const stillCurrent = () =>
      entry.epoch === epoch &&
      entry.seq === current &&
      entry.refs > 0 &&
      !disposed &&
      sessions.get(id) === entry
    if (entry.snapshot.state === null) patchSession(entry, { phase: 'loading' })
    // 清理必须挂在「请求返回之后」的外部 `.finally`，不能放在 async 函数体的 finally 里：
    // rpc.call 同步 throw 时，函数体里的 catch/finally 会在 `entry.inFlight = request`
    // 赋值之前同步跑完，随后赋值进去的是一个已 resolve 的 Promise，定时器每次都复用它，
    // 通道永久卡死（Task 3 review Important）。外部 finally 最早在赋值后的 microtask 执行，
    // 因此任何同步 throw 都会正常 settle 并清掉 inFlight。
    const request = (async () => {
      try {
        const result = await ctx.connection.rpc.call('/api', 'openviking/session', { action: 'status', sessionId: id })
        if (!stillCurrent()) return
        if (result?.ok === false) {
          // 一次心跳失败只是「暂时拿不到状态」：保留上次 state，不把芯片变红。
          patchSession(entry, {
            phase: entry.snapshot.state === null ? 'error' : 'ready',
            pollError: String(result?.error?.message ?? 'error'),
            updatedAt: Date.now(),
          })
          return
        }
        patchSession(entry, {
          phase: 'ready',
          state: (result?.value ?? result) as OvSyncState,
          pollError: '',
          updatedAt: Date.now(),
        })
      } catch (cause: any) {
        if (!stillCurrent()) return
        patchSession(entry, {
          phase: entry.snapshot.state === null ? 'error' : 'ready',
          pollError: String(cause?.message ?? cause),
          updatedAt: Date.now(),
        })
      }
    })()
    entry.inFlight = request
    void request.finally(() => {
      if (entry.epoch !== epoch || entry.seq !== current) return
      entry.inFlight = null
      retimeSession(entry)
      if (entry.trailing) {
        entry.trailing = false
        void refreshSession(id)
      }
    })
    return request
  }
  /** 动作前置检查：无会话 / 已销毁 / 在飞 / 未终态任务都直接拒绝。 */
  const gateAction = (
    id: string | undefined,
  ): { entry: SessionEntry; blocked: null } | { entry: null; blocked: ActionOutcome } => {
    if (typeof id !== 'string' || id === '') return { entry: null, blocked: { ok: false, reason: 'no-session' } }
    if (disposed || !ctx) return { entry: null, blocked: { ok: false, reason: 'disposed' } }
    const entry = ensureSession(id)
    if (entry.snapshot.action !== null) return { entry: null, blocked: { ok: false, reason: 'busy', ignored: true } }
    if (entry.snapshot.progress !== null && !isTerminalPhase(entry.snapshot.progress)) {
      return { entry: null, blocked: { ok: false, reason: 'busy', ignored: true } }
    }
    return { entry, blocked: null }
  }
  /** 从错误信封或 `value.ok===false` 里取错误文案。 */
  const actionErrorMessage = (result: any): string => {
    if (result?.ok === false) return String(result?.error?.message ?? 'error')
    return String((result?.value ?? result)?.error ?? 'error')
  }
  const commit = async (id: string | undefined): Promise<ActionOutcome> => {
    const gate = gateAction(id)
    if (gate.blocked) return gate.blocked
    const entry = gate.entry
    patchSession(entry, {
      action: 'commit',
      busy: true,
      compacting: false,
      lastAction: 'commit',
      actionError: '',
      progress: null,
      taskId: '',
    })
    retimeSession(entry)
    try {
      const result = await ctx.connection.rpc.call('/api', 'openviking/session', { action: 'commit', sessionId: id })
      const value = (result?.value ?? result) as { ok?: boolean; taskId?: string; error?: string }
      if (result?.ok === false || value?.ok === false) {
        const message = actionErrorMessage(result)
        patchSession(entry, { actionError: message, action: null, busy: false })
        retimeSession(entry)
        return { ok: false, reason: 'error', error: message }
      }
      const taskId = String(value?.taskId ?? '')
      patchSession(entry, { taskId, action: null, busy: false, actionError: '' })
      // 没有 taskId 就没有可轮询的任务；不能留下一个永远 queued 的进度把后续动作锁死。
      if (taskId !== '') patchSession(entry, { progress: progressFrom(taskId) })
      retimeSession(entry)
      await refreshSession(id, { force: true })
      if (taskId !== '') startTaskPoll(entry)
      return { ok: true, taskId }
    } catch (cause: any) {
      const message = String(cause?.message ?? cause)
      patchSession(entry, { actionError: message, action: null, busy: false })
      retimeSession(entry)
      return { ok: false, reason: 'error', error: message }
    }
  }
  const sync = async (id: string | undefined): Promise<ActionOutcome> => {
    const gate = gateAction(id)
    if (gate.blocked) return gate.blocked
    const entry = gate.entry
    patchSession(entry, { action: 'sync', busy: true, compacting: true, lastAction: 'sync', actionError: '' })
    retimeSession(entry)
    try {
      const result = await ctx.connection.rpc.call('/api', 'openviking/session', { action: 'sync', sessionId: id })
      const value = (result?.value ?? result) as { ok?: boolean; error?: string }
      if (result?.ok === false || value?.ok === false) {
        const message = actionErrorMessage(result)
        patchSession(entry, { actionError: message })
        return { ok: false, reason: 'error', error: message }
      }
      await refreshSession(id, { force: true })
      return { ok: true }
    } catch (cause: any) {
      const message = String(cause?.message ?? cause)
      patchSession(entry, { actionError: message })
      return { ok: false, reason: 'error', error: message }
    } finally {
      patchSession(entry, { action: null, busy: false, compacting: false })
      retimeSession(entry)
    }
  }
  const retry = async (id: string | undefined): Promise<ActionOutcome> => {
    if (typeof id !== 'string' || id === '') return { ok: false, reason: 'no-session' }
    if (disposed || !ctx) return { ok: false, reason: 'disposed' }
    const entry = ensureSession(id)
    const progress = entry.snapshot.progress
    if (
      entry.snapshot.lastAction === 'commit' ||
      (entry.snapshot.actionError === '' && progress !== null && progress.phase === 'failed')
    ) {
      return commit(id)
    }
    return sync(id)
  }
  const clearActionError = (id: string | undefined) => {
    if (typeof id !== 'string' || id === '') return
    const entry = sessions.get(id)
    if (!entry || entry.snapshot.actionError === '') return
    patchSession(entry, { actionError: '' })
  }
  const subscribeSession = (id: string, listener: () => void): (() => void) => {
    if (typeof id !== 'string' || id === '') return () => {}
    const entry = ensureSession(id)
    entry.listeners.add(listener)
    const first = entry.refs === 0
    entry.refs += 1
    if (first) {
      void refreshSession(id)
      retimeSession(entry)
      // 退订时任务轮询会停；重新打开同一会话时，未终态的任务要接着轮询。
      if (entry.snapshot.progress !== null && !isTerminalPhase(entry.snapshot.progress)) startTaskPoll(entry)
    }
    return () => {
      if (!entry.listeners.delete(listener)) return
      entry.refs = Math.max(0, entry.refs - 1)
      if (entry.refs > 0) return
      // 最后一位订阅者离开：作废在飞响应、停表，但保留快照供再次打开时先显示旧值。
      entry.epoch += 1
      entry.inFlight = null
      entry.trailing = false
      clearSessionTimer(entry)
      stopTaskPoll(entry)
    }
  }
  const getSessionSnapshot = (id: string | undefined): SessionSnapshot => {
    if (typeof id !== 'string' || id === '') return EMPTY_SESSION
    return sessions.get(id)?.snapshot ?? idleSession(id)
  }
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    if (refs === 0) {
      refs = 1
      void refreshStatus()
      retime()
    } else refs += 1
    return () => {
      listeners.delete(listener)
      refs = Math.max(0, refs - 1)
      if (refs === 0) clearTimer()
    }
  }
  const onVisibility = () => {
    if (disposed) return
    if (visibility?.hidden === true) {
      clearTimer()
      for (const entry of sessions.values()) {
        clearSessionTimer(entry)
        stopTaskPoll(entry)
      }
      return
    }
    if (refs > 0) {
      void refreshStatus()
      retime()
    }
    // 会话通道可以单独存在（例如只开了右侧栏）：可见时立即补一次再恢复计时器。
    for (const entry of sessions.values()) {
      if (entry.refs === 0) continue
      void refreshSession(entry.id)
      retimeSession(entry)
      if (entry.snapshot.progress !== null && !isTerminalPhase(entry.snapshot.progress)) startTaskPoll(entry)
    }
  }
  const store = {
    attach(next: any) {
      ctx = next
      disposed = false
      seq += 1
      clearTimer()
      // 新 epoch：旧连接的在飞句柄与尾随标记作废，其 finally 会因 seq 变化而跳过清理。
      inFlight = null
      trailing = false
      // 会话通道跟着 ctx 一起重置，避免热重载后还留着旧连接的定时器和监听器。
      for (const entry of sessions.values()) {
        clearSessionTimer(entry)
        stopTaskPoll(entry)
        entry.epoch += 1
        entry.inFlight = null
        entry.trailing = false
        entry.listeners.clear()
        entry.refs = 0
      }
      sessions.clear()
      idleSessionSnapshots.clear()
      snapshot = EMPTY
      if (!visibilityBound && visibility) {
        visibility.addEventListener('visibilitychange', onVisibility)
        visibilityBound = true
      }
      emit(snapshot)
      // 过渡期已有订阅者：不能等旧请求 settle，立即刷新新连接并恢复计时器。
      if (refs > 0) {
        void refreshStatus()
        retime()
      }
    },
    dispose() {
      disposed = true
      seq += 1
      clearTimer()
      inFlight = null
      trailing = false
      for (const entry of sessions.values()) {
        clearSessionTimer(entry)
        stopTaskPoll(entry)
        entry.epoch += 1
        entry.inFlight = null
        entry.trailing = false
        entry.listeners.clear()
        entry.refs = 0
      }
      sessions.clear()
      idleSessionSnapshots.clear()
      snapshot = EMPTY
      if (visibilityBound && visibility) {
        visibility.removeEventListener('visibilitychange', onVisibility)
        visibilityBound = false
      }
      listeners.clear()
      refs = 0
      ctx = null
    },
    getSnapshot: () => snapshot,
    subscribe,
    refreshStatus,
    subscribeSession,
    getSessionSnapshot,
    refreshSession,
    commit,
    sync,
    retry,
    clearActionError,
  }
  return store
}

/** 插件全局共用的单例。 */
export const ovStore = createOvStore()

/**
 * 订阅全局状态。`enabled=false`（例如首页没有会话）时不订阅、不起定时器。
 * @param enabled - 是否订阅。
 * @returns 当前冻结快照。
 */
export function useOvStore(enabled = true): OvStoreSnapshot {
  const subscribeToStore = enabled ? ovStore.subscribe : () => () => {}
  const getSnapshot = enabled ? ovStore.getSnapshot : () => EMPTY
  return useSyncExternalStore(subscribeToStore, getSnapshot, getSnapshot)
}

/**
 * 订阅单个会话的状态。`sessionId` 为空时不订阅、返回冻结空快照；
 * 切换会话时重新订阅，旧会话的定时器随最后一个订阅者退订而停止。
 * @param sessionId - 当前 DSH 会话 ID，可能为空。
 * @returns 该会话的冻结快照。
 */
export function useSessionSync(sessionId: string | undefined): SessionSnapshot {
  const hasSession = typeof sessionId === 'string' && sessionId !== ''
  const subscribeToSession = useCallback(
    (listener: () => void) => (hasSession ? ovStore.subscribeSession(sessionId as string, listener) : () => {}),
    [hasSession, sessionId],
  )
  const getSnapshot = useCallback(
    () => (hasSession ? ovStore.getSessionSnapshot(sessionId) : EMPTY_SESSION),
    [hasSession, sessionId],
  )
  return useSyncExternalStore(subscribeToSession, getSnapshot, getSnapshot)
}