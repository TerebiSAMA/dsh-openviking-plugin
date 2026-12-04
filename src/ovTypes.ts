/**
 * OpenViking 浏览器半的共享类型。
 *
 * 这些类型原先散落在 `client.tsx` 里；抽到本文件后由 `ovFormat.ts` 与各个 UI 面
 * 共用，避免同一份结构被复制多份、改一处漏一处。
 */

/** 一个后台任务。 */
export type OvTask = {
  taskId: string
  type: string
  status: string
  stage: string
  resourceId: string
  createdAt: string
  updatedAt: string
  durationSeconds: number | null
  error: string
  cause: string
  disposition?: string
}

/** 任务中心概况。 */
export type OvTasks = {
  error: string
  limit: number
  counts: {
    total: number
    pending: number
    running: number
    cancelling: number
    completed: number
    failed: number
    cancelled: number
    unresolved?: number
    unknown?: number
  }
  byType: Record<string, number>
  recent: OvTask[]
  failed: OvTask[]
  latestAt: string
}

/** 单个任务的修复结果。 */
export type OvRepairItem = {
  taskId: string
  type?: string
  action: string
  ok: boolean
  message: string
  newTaskId?: string
}

/** 一键修复的汇总结果。 */
export type OvRepair = {
  ok: boolean
  error?: string
  checkedAt?: string
  requested?: number
  retried?: number
  covered?: number
  empty?: number
  failed?: number
  results: OvRepairItem[]
}

/** 服务端状态快照。 */
export type OvStatus = {
  url: string
  apiKeyMasked: string
  apiKeyPresent: boolean
  authMode: string
  connected: boolean
  version: string
  healthStatus: string
  healthError: string
  ready: null | { status?: string; checks?: Record<string, { status?: string; checks?: Record<string, string> } | string> }
  readyError: string
  memories: null | {
    total: number
    byCategory: Record<string, number>
    hotness: Record<string, number>
    staleness: Record<string, number>
  }
  memoriesError: string
  sessions: { total: number; recentCount: number; lastModified: string; recent: { sessionId: string; uri: string; modified: string }[] }
  sessionsError: string
  queue: { healthy: boolean; hasErrors: boolean; pending: number | null; inProgress: number | null; processed: number | null; total: number | null }
  queueError: string
  pendingLocal: number
  autoCapture: { enabled: boolean; source: string }
  captureConfig: { commitTokenThreshold: number; captureMode: string }
  tasks: OvTasks | null
  checkedAt: string
}

/** 当前会话的同步状态。 */
export type OvSyncState = {
  ok: boolean
  error?: string
  sessionId?: string
  pendingTokens?: number
  threshold?: number
  commitCount?: number
  lastCommitAt?: string
  runningTask?: { taskId: string; status: string; stage?: string; type?: string; durationSeconds?: number | null } | null
  lastTask?: { taskId: string; status: string; cause: string; error: string; updatedAt: string } | null
  compaction?: { state: string; at: string; error: string; condensed: number; tokens: number } | null
  sync?: {
    phase: string
    at: string
    taskId: string
    error: string
    cause: string
    condensed: number
    tokens: number
    memories: number
    durationSeconds: number | null
    totalTokens: number
    /** 正在等会话空闲（会话还在跑这一轮，压缩需要空闲状态）。 */
    waiting?: boolean
  } | null
}

/** 同步状态的色调。 */
export type OvSyncTone = 'idle' | 'pending' | 'running' | 'error'

/** 手动提交后的任务阶段。 */
export type OvCommitPhase = 'compacting' | 'queued' | 'running' | 'done' | 'failed' | 'cancelled'

/** 手动提交后的任务进度。 */
export type OvCommitProgress = {
  taskId: string
  phase: OvCommitPhase
  status: string
  stage: string
  error: string
  cause: string
  durationSeconds: number | null
  totalTokens: number
  memoriesWritten: number
  memoriesEdited: number
  memoriesDeleted: number
}

/** 字典的翻译函数。 */
export type OvTranslate = (key: string, vars?: Record<string, unknown>) => string

/** 各 UI 面共享的 props 形状。 */
export type OvSurfaceProps = { ctx: any; t: OvTranslate; sessionId?: string }