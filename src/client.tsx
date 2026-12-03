/**
 * OpenViking 状态页，浏览器半。
 *
 * 本包在 DSH 的【设置】里注册一个导航项「OpenViking 状态」，页面内容全部来自
 * 宿主半的 `/api/openviking/status` 路由（OpenViking 的 API Key 不下发到渲染
 * 进程）。浏览器半只做三件事：注册 `settings.section`、拉数据、渲染。
 *
 * 「任务中心」标签额外调用宿主半的 `/api/openviking/tasks/repair`，用于对失败
 * 的后台任务做一键修复（重跑可重放的任务）。
 */

import * as React from 'react'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
  Button,
  DisclosureRow,
  IconChevronDownOutlineRegular,
  Pill,
  SegmentedTabs,
  StateDot,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { de, en, es, fr, ja, pt, ru, zh } from './locales.ts'
import { PAGE_CSS } from './styles.ts'

/** 字典命名空间。 */
const NS = 'settings.openviking'

/** 需要的浏览器服务。uiSession 用于右侧栏自己取当前会话（该插槽不保证传 sessionId）。 */
export const inject = ['slots', 'locale', 'connection', 'uiSession', 'sidebarRightTabs']

/** 宿主状态路由（Connection 的 endpoint 不带前导斜杠）。 */
const STATUS_ENDPOINT = 'openviking/status'

/** 宿主任务修复路由。 */
const REPAIR_ENDPOINT = 'openviking/tasks/repair'

/** 当前会话状态与手动提交通道。 */
const SYNC_ENDPOINT = 'openviking/session'

type TabKey = 'overview' | 'capture' | 'memory' | 'tasks' | 'components' | 'studio'

/** 一个后台任务。 */
type OvTask = {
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
type OvTasks = {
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
type OvRepairItem = {
  taskId: string
  type?: string
  action: string
  ok: boolean
  message: string
  newTaskId?: string
}

/** 一键修复的汇总结果。 */
type OvRepair = {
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

type OvStatus = {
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

/**
 * 把浏览器侧的会话 ID 上报给宿主，落进诊断日志。
 *
 * 同步失败时最关键的一条信息是「浏览器发出来的会话 ID 是哪个」：宿主拿它找不到
 * 活着的 agent 时会直接早退，而状态快照里看不出这个区别（会话解析会兜底到
 * 「最近更新的那个会话」），所以必须单独记下来。
 *
 * @param ctx - 浏览器插件上下文。
 * @param sessionId - 浏览器当前绑定的会话 ID。
 * @param where - 上报来源（芯片 / 面板）。
 */
function reportBinding(ctx: any, sessionId: string | undefined, where: string): void {
  try {
    void Promise.resolve(
      ctx.connection.rpc.call('/api', SYNC_ENDPOINT, {
        action: 'diag',
        module: 'session-binding',
        where,
        sessionId: String(sessionId ?? ''),
      }),
    ).catch(() => {})
  } catch {
    // 上报本身不能影响插件
  }
}

/**
 * 挂载 OpenViking 状态页。
 * @param ctx - 浏览器插件上下文。
 */
export function apply(ctx: any): void {
  const t = ctx.locale.bind(NS)

  // 加载自检：把注册结果回报给宿主（写 ~/.dsh/openviking-settings-diag.json）。
  // 只用于定位「客户端半到底跑没跑 / 插槽注册有没有抛错」。
  const report: Record<string, unknown> = {
    module: 'loaded',
    hasSlots: typeof ctx?.slots?.inject === 'function',
    hasConnection: typeof ctx?.connection?.rpc?.call === 'function',
  }
  const diag = (): void => {
    try {
      void Promise.resolve(ctx.connection.rpc.call('/api', SYNC_ENDPOINT, { action: 'diag', ...report })).catch(() => {})
    } catch {
      /* 自检本身不能影响插件 */
    }
  }

  ctx.effect(
    () => ctx.locale.register(NS, { zh, en, ja, es, fr, de, ru, pt }),
    'openviking-settings: dictionaries',
  )

  // 顶部标签行里的「同步」页：显示当前对话状态，可直接提交。
  ctx.effect(
    () => {
      const disposer = ctx.slots.inject('conversation.view', () => {
        report.viewInjected = true
        const dispose = ctx.slots.register(
          {
            name: 'conversation.view',
            id: 'ovsync',
            order: 15,
            locale: NS,
            label: () => t('viewOvsync'),
          },
          (props: any) => <OpenVikingView ctx={ctx} t={t} sessionId={props?.sessionId} />,
        )
        report.viewRegistered = true
        diag()
        return dispose
      })
      report.viewInjectCalled = true
      diag()
      return disposer
    },
    'openviking-settings: sync view',
  )

  // 会话标题行右侧的状态按钮：彩色圆点 + 状态，按下即提交。
  ctx.effect(
    () => {
      const disposer = ctx.slots.inject('conversation.session.header.utilities', () => {
        report.chipInjected = true
        const dispose = ctx.slots.register(
          {
            name: 'conversation.session.header.utilities',
            id: 'ovsync',
            order: 10,
          },
          (props: any) => <SyncButton ctx={ctx} t={t} sessionId={props?.sessionId} />,
        )
        report.chipRegistered = true
        diag()
        return dispose
      })
      report.chipInjectCalled = true
      diag()
      return disposer
    },
    'openviking-settings: sync chip',
  )

  // 右侧栏「OpenViking」标签：右侧栏的起始页（guide）里出现入口卡片，
  // 点开后正文复用完整的 OpenVikingView（同步条 + 状态页签 + 当前会话状态卡）。
  // 左侧栏不注册任何入口。
  const RIGHT_TAB_ID = 'openviking'
  ctx.effect(
    () => {
      report.rightTabRegistered = true
      diag()
      return ctx.sidebarRightTabs.register({
        id: RIGHT_TAB_ID,
        kind: 'openviking',
        multiple: true,
        priority: 'builtin',
        title: () => t('sidePanel'),
        guide: [
          {
            id: 'open',
            order: 20,
            title: () => t('sidePanel'),
            description: () => t('sidePanelDesc'),
            icon: OpenVikingIcon,
          },
        ],
      })
    },
    'openviking-settings: right tab type',
  )

  ctx.effect(
    () =>
      ctx.slots.inject('sidebar.right.pane.tab', () => {
        report.rightTabBodyRegistered = true
        diag()
        return ctx.slots.register(
          { name: 'sidebar.right.pane.tab', key: RIGHT_TAB_ID, locale: NS },
          (props: any) => <OpenVikingPanel ctx={ctx} t={t} sessionId={props?.sessionId} />,
        )
      }),
    'openviking-settings: right tab body',
  )

  ctx.effect(
    () =>
      ctx.slots.inject('sidebar.right.pane.tab.title', () =>
        ctx.slots.register(
          { name: 'sidebar.right.pane.tab.title', key: RIGHT_TAB_ID, locale: NS },
          () => <span className="ovside-tabTitle">{t('sidePanel')}</span>,
        ),
      ),
    'openviking-settings: right tab title',
  )

  // 左侧栏「OpenViking 会话概览」：图标 + 行尾待处理数，点开后 main 区域显示概览。
  // 注册方式照抄官方 dsh-client-ui-schedule：`main` + `key` 提供正文，`sidebar.panellist` + `id` 提供图标。
  const LEFT_PANEL_ID = 'openviking'
  ctx.effect(
    () =>
      ctx.slots.inject('main', () => {
        report.mainRegistered = true
        diag()
        return ctx.slots.register(
          { name: 'main', key: LEFT_PANEL_ID, locale: NS },
          (props: any) => <OpenVikingOverview ctx={ctx} t={t} sessionId={props?.sessionId} />,
        )
      }),
    'openviking-settings: main panel',
  )

  ctx.effect(
    () =>
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          { name: 'sidebar.panellist', id: LEFT_PANEL_ID, order: 30, locale: NS, label: () => t('navOverview') },
          (props: any) => <OpenVikingNavIcon size={props?.size} active={props?.active} />,
        ),
      ),
    'openviking-settings: sidebar entry',
  )

  // 行尾待处理数：官方 `sidebar.panellist.trailing` 插槽，天然右对齐，不会压住图标。
  ctx.effect(
    () =>
      ctx.slots.inject('sidebar.panellist.trailing', () =>
        ctx.slots.register(
          { name: 'sidebar.panellist.trailing', id: LEFT_PANEL_ID, locale: NS },
          (props: any) => <OpenVikingNavCount ctx={ctx} t={t} wide={props?.wide} />,
        ),
      ),
    'openviking-settings: sidebar entry trailing',
  )

  ctx.effect(
    () =>
      ctx.slots.inject('settings.section', () =>
        ctx.slots.register(
          {
            name: 'settings.section',
            id: 'openviking',
            order: 60,
            label: () => t('nav'),
            locale: NS,
          },
          createSection(ctx, t),
        ),
      ),
    'openviking-settings: section',
  )

  ctx.effect(
    () =>
      ctx.slots.inject('settings.section.icon', () =>
        ctx.slots.register(
          {
            name: 'settings.section.icon',
            id: 'openviking',
            locale: NS,
          },
          OpenVikingIcon,
        ),
      ),
    'openviking-settings: section icon',
  )
}

/**
 * 设置面板里的 OpenViking 导航图标。
 * @param props - 图标尺寸与选中态。
 * @returns 图标元素。
 */
function OpenVikingIcon({ size = 16, active = false, className }: { size?: number; active?: boolean; className?: string }): React.ReactNode {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3c3.6 0 6.5 2.5 6.5 5.6 0 1.7-.8 3.2-2 4.3v4.3a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-4.3a5.4 5.4 0 0 1-2-4.3C5.5 5.5 8.4 3 12 3Z"
        className="ov-iconHelmet"
        stroke={active ? 'currentColor' : 'var(--dsw-alias-label-secondary)'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M12 8.2v6.4M9.6 10.4h4.8M9.6 13.2h4.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

/**
 * OpenViking 品牌标识（与插件 `icon.svg` 同一图形）。
 * 图形在 64×64 视框内上下左右对称，因此和右侧文字天然居中对齐。
 * @param props - 尺寸与类名。
 * @returns 标识节点。
 */
function OpenVikingLogo({ size = 18, className }: { size?: number; className?: string }): React.ReactNode {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#2f6f4f" />
      <path
        d="M32 13c7.2 0 13 4.6 13 10.3 0 3.1-1.4 5.9-3.7 7.8v8.1a4 4 0 0 1-4 4H26.7a4 4 0 0 1-4-4v-8.1a10 10 0 0 1-3.7-7.8C19 17.6 24.8 13 32 13Z"
        stroke="#e8f5ee"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M26.5 22.5h11M26.5 27.5h11M26.5 32.5h7" stroke="#e8f5ee" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/** 当前会话的同步状态。 */
type OvSyncState = {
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
type OvSyncTone = 'idle' | 'pending' | 'running' | 'error'

/** 手动提交后的任务阶段。 */
type OvCommitPhase = 'compacting' | 'queued' | 'running' | 'done' | 'failed' | 'cancelled'

/** 手动提交后的任务进度。 */
type OvCommitProgress = {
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
/** 把服务端任务状态映射成进度阶段。 */
function commitPhase(status: string): OvCommitPhase {
  const value = String(status ?? '').toLowerCase()
  if (value === 'completed' || value === 'succeeded' || value === 'success') return 'done'
  if (value === 'failed' || value === 'error') return 'failed'
  if (value === 'cancelled' || value === 'canceled') return 'cancelled'
  if (value === 'running' || value === 'processing') return 'running'
  return 'queued'
}

/** 阶段是否已到终态。 */
function commitFinished(phase: OvCommitPhase): boolean {
  return phase === 'done' || phase === 'failed' || phase === 'cancelled'
}
/** 失败根因对应的文案键。 */
function causeLabel(cause: string, t: (key: string) => string): string {
  switch (cause) {
    case 'auth':
      return t('taskCauseAuth')
    case 'budget':
      return t('taskCauseBudget')
    case 'timeout':
      return t('taskCauseTimeout')
    case 'cancelled':
      return t('taskCauseCancelled')
    case 'unknown':
      return t('taskCauseUnknown')
    default:
      return t('taskCauseNone')
  }
}

/** 把会话状态归成一个色调。 */
function syncTone(state: OvSyncState | null): OvSyncTone {
  // 还没拿到任何状态时按「空闲」处理：拿不到状态不等于同步失败了。
  if (state === null || state === undefined) return 'idle'
  if (state.ok === false) return 'error'
  if (state.runningTask) return 'running'
  if (state.lastTask?.status === 'failed') return 'error'
  const pending = Number(state.pendingTokens ?? 0)
  const threshold = Number(state.threshold ?? 0)
  if (threshold > 0 && pending >= threshold) return 'pending'
  return 'idle'
}

/** 把 token 数压成 K 显示。 */
function formatTokensShort(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0'
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return String(Math.round(value))
}

/** 同步状态的短文案。 */
function syncLabel(tone: OvSyncTone, state: OvSyncState | null, t: (key: string) => string): string {
  if (tone === 'running') return t('syncSyncing')
  if (tone === 'error') return t('syncFailed')
  if (tone === 'pending') return `${t('syncPending')} ${formatTokensShort(Number(state?.pendingTokens ?? 0))}`
  return t('syncIdle')
}

/**
 * 订阅当前会话的同步状态，并提供手动提交。
 * @param ctx - 浏览器插件上下文。
 * @param sessionId - 当前 DSH 会话 ID，可能为空。
 * @returns 状态、忙碌标记、提交函数与重新加载函数。
 */
function useOvSync(ctx: any, sessionId: string | undefined) {
  const [state, setState] = useState<OvSyncState | null>(null)
  const [busy, setBusy] = useState(false)
  const [taskId, setTaskId] = useState('')
  const [progress, setProgress] = useState<OvCommitProgress | null>(null)
  const [compacting, setCompacting] = useState(false)
  // 轮询失败和动作失败分开记：一次心跳请求失败只是「暂时拿不到状态」，
  // 不该把芯片变成「同步失败」——那会让人以为同步坏了，其实同步没被触发过。
  const [pollError, setPollError] = useState('')
  const [actionError, setActionError] = useState('')

  const hasSession = typeof sessionId === 'string' && sessionId !== ''
  const load = useCallback(async () => {
    if (!hasSession) return
    try {
      const result = await ctx.connection.rpc.call('/api', SYNC_ENDPOINT, { action: 'status', sessionId })
      if (result?.ok === false) {
        setPollError(String(result?.error?.message ?? 'error'))
        return
      }
      setPollError('')
      setState((result?.value ?? result) as OvSyncState)
    } catch (cause: any) {
      setPollError(String(cause?.message ?? cause))
    }
  }, [ctx.connection, sessionId, hasSession])

  // 没有会话（顶栏芯片在首页时）不轮询：宿主对空 sessionId 只会答「找不到对应的 OpenViking 会话」，
  // 每 10 秒打一次没有意义，还会把芯片误标成失败。
  const phase = String(state?.sync?.phase ?? 'idle')
  // 有任务在跑（或刚点了提交/压缩）时把轮询收紧到 1.5s，让进度条「即时」跟着动；
  // 空闲时仍是 10s，避免无谓的请求。live 翻转会重建定时器并立刻拉一次，所以状态一变就刷新。
  const live = busy || state?.runningTask != null || phase === 'compacting' || phase === 'committing'
  useEffect(() => {
    if (!hasSession) {
      setState(null)
      setPollError('')
      setActionError('')
      return
    }
    void load()
    const timer = setInterval(() => {
      void load()
    }, live ? 1_500 : 10_000)
    return () => clearInterval(timer)
  }, [load, hasSession, live])

  const commit = useCallback(async () => {
    setBusy(true)
    setTaskId('')
    setProgress(null)
    setActionError('')
    try {
      const result = await ctx.connection.rpc.call('/api', SYNC_ENDPOINT, { action: 'commit', sessionId })
      if (result?.ok === false) {
        setActionError(String(result?.error?.message ?? 'error'))
        return
      }
      const value = (result?.value ?? result) as { ok: boolean; taskId?: string; error?: string }
      if (value?.ok === false) {
        setActionError(String(value?.error ?? 'error'))
        return
      }
      const id = String(value?.taskId ?? '')
      setTaskId(id)
      if (id !== '') {
        setProgress({
          taskId: id,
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
      }
      await load()
    } catch (cause: any) {
      setActionError(String(cause?.message ?? cause))
    } finally {
      setBusy(false)
    }
  }, [ctx.connection, sessionId, load])

  // 「压缩并同步」：压缩对话，并把记忆提交给 OpenViking。
  // 压缩本身会触发记忆插件的自动提交，所以正常情况下只产生一次抽取；
  // 没有可压缩历史时宿主会补一次提交。
  const sync = useCallback(async () => {
    setCompacting(true)
    setActionError('')
    try {
      const result = await ctx.connection.rpc.call('/api', SYNC_ENDPOINT, { action: 'sync', sessionId })
      if (result?.ok === false) {
        setActionError(String(result?.error?.message ?? 'error'))
        return
      }
      const value = (result?.value ?? result) as { ok: boolean; error?: string }
      if (value?.ok === false) {
        setActionError(String(value?.error ?? 'error'))
        return
      }
      await load()
    } catch (cause: any) {
      setActionError(String(cause?.message ?? cause))
    } finally {
      setCompacting(false)
    }
  }, [ctx.connection, sessionId, load])

  // 同步进行中时把状态刷新频率提到 1.5 秒，好让进度条动起来。
  const syncPhase = String(state?.sync?.phase ?? 'idle')
  const syncRunning = syncPhase === 'compacting' || syncPhase === 'committing'
  useEffect(() => {
    if (!syncRunning) return
    const timer = setInterval(() => {
      void load()
    }, 1500)
    return () => clearInterval(timer)
  }, [syncRunning, load])

  // 提交之后按任务 ID 轮询，直到任务落到终态就停。
  const activeTaskId = progress !== null && !commitFinished(progress.phase) ? progress.taskId : ''
  useEffect(() => {
    if (activeTaskId === '') return
    let stopped = false
    const tick = async (): Promise<void> => {
      try {
        const result = await ctx.connection.rpc.call('/api', SYNC_ENDPOINT, { action: 'task', taskId: activeTaskId })
        if (stopped) return
        if (result?.ok === false) {
          setProgress((prev) => (prev === null ? prev : { ...prev, phase: 'failed', error: String(result?.error?.message ?? 'error') }))
          return
        }
        const value = (result?.value ?? result) as Record<string, any>
        if (value?.ok === false) {
          setProgress((prev) => (prev === null ? prev : { ...prev, phase: 'failed', error: String(value?.error ?? 'error') }))
          return
        }
        const phase = commitPhase(String(value?.status ?? ''))
        const seconds = Number(value?.durationSeconds ?? 0)
        setProgress((prev) =>
          prev === null
            ? prev
            : {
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
        )
        if (commitFinished(phase)) await load()
      } catch (cause: any) {
        if (stopped) return
        setProgress((prev) => (prev === null ? prev : { ...prev, phase: 'failed', error: String(cause?.message ?? cause) }))
      }
    }
    const timer = setInterval(() => {
      void tick()
    }, 1500)
    void tick()
    return () => {
      stopped = true
      clearInterval(timer)
    }
  }, [activeTaskId, ctx.connection, load])

  return { state, busy, taskId, progress, compacting, reload: load, commit, sync, pollError, actionError }
}

/**
 * 会话标题行右侧的同步状态按钮。
 *
 * 按下即「压缩并同步」：压缩当前对话，同时把记忆提交给 OpenViking。
 * 压缩会触发记忆插件的自动提交，所以整条链路只产生一次抽取。
 */
function SyncButton({ ctx, t, sessionId: sessionIdProp, nav = false }: { ctx: any; t: (key: string) => string; sessionId?: string; nav?: boolean }): React.ReactNode {
  // 顶栏变体：插槽不传 sessionId，自己订阅 uiSession.current。
  const navSessionId = useCurrentSessionId(nav ? ctx : null)
  const sessionId = nav ? navSessionId : sessionIdProp
  const { state, busy, compacting, sync, progress, actionError, pollError } = useOvSync(ctx, sessionId)
  // 顶栏在首页（没有会话）时不轮询会话状态，改看服务连通性：显示「服务未连接」而不是误标成失败。
  const ovStatus = useOvStatus(nav && !sessionId ? ctx : null)
  useEffect(() => {
    reportBinding(ctx, sessionId, nav ? 'nav' : 'chip')
  }, [ctx, sessionId, nav])
  const phase = String(state?.sync?.phase ?? 'idle')
  const waiting = phase === 'compacting' && state?.sync?.waiting === true
  const syncing = compacting || phase === 'compacting' || phase === 'committing'
  const active = syncing || (progress !== null && !commitFinished(progress.phase))
  const hasSession = typeof sessionId === 'string' && sessionId !== ''
  const navOffline = nav && !hasSession && (ovStatus.error !== '' || ovStatus.status?.connected === false)
  // 首次状态查询回来之前（loading）不急着显示「连接中…」，避免首帧闪烁；查询结束仍未连上才算连接中。
  const navConnecting = nav && !hasSession && !navOffline && ovStatus.loading !== true && ovStatus.status?.connected !== true
  const tone: OvSyncTone = active
    ? 'running'
    : navOffline
      ? 'error'
      : navConnecting
        ? 'idle'
        : actionError !== ''
          ? 'error'
          : syncTone(state)
  const text = syncing
    ? waiting
      ? t('syncWaiting')
      : phase === 'compacting'
        ? t('syncCompacting')
        : t('syncExtracting')
    : active
      ? progress?.phase === 'running'
        ? t('syncExtracting')
        : t('syncQueued')
      : busy
        ? t('syncCommitting')
        : !hasSession
          ? navOffline
            ? t('navOffline')
            : navConnecting
              ? t('navConnecting')
              : t('navNoSession')
          : actionError !== ''
            ? t('syncFailed')
            : syncLabel(tone, state, t)
  // 宿主回报的失败原因：动作失败 > 轮询失败 > 上次任务失败 > 状态自报错误。芯片只有一个词位放不下，但鼠标悬停必须能看到原因。
  const lastTaskError = String(state?.lastTask?.error ?? state?.lastTask?.cause ?? '').replace(/^Error:\s*/, '').trim()
  const stateError = actionError !== '' ? actionError : pollError !== '' ? pollError : lastTaskError !== '' ? lastTaskError : String(state?.error ?? '').trim()
  const hint = stateError !== '' ? stateError : navOffline ? ovStatus.error || t('navOffline') : nav ? t('navChipHint') : t('syncCompactHint')
  return (
    <button
      type="button"
      className={`ovsync-chip ovsync-tone-${tone}${nav ? ' ovsync-chipNav' : ''}`}
      data-ov-nav={nav ? '' : undefined}
      onClick={() => void sync()}
      disabled={busy || syncing || (nav && !hasSession)}
      title={hint}
      aria-label={stateError !== '' ? `${text} — ${stateError}` : hint}
    >
      {nav ? <OpenVikingIcon size={14} active={active} className="ovsync-chipIcon" /> : null}
      <span className={`ovsync-dot${active ? ' ovsync-dotBusy' : ''}`} aria-hidden="true" />
      <span className="ovsync-chipText">{text}</span>
    </button>
  )
}

/**
 * 顶栏芯片用：从 uiSession.current（binding source）读取当前会话 id。
 * 该插槽不传 props，只能自己取；没有会话时返回 undefined。
 * @param ctx - 浏览器插件上下文。
 * @returns 当前会话 id 或 undefined。
 */
function useCurrentSessionId(ctx: any): string | undefined {
  const current = ctx?.uiSession?.current
  const source = current ?? null
  const subscribe = useCallback(
    (cb: () => void) => (source ? source.subscribe(cb) : () => {}),
    [source],
  )
  const getSnapshot = useCallback(() => {
    const key = source?.value?.key
    return typeof key === 'string' && key !== '' ? key : undefined
  }, [source])
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

/**
 * 右侧栏「OpenViking」正文：包一层壳，复用完整的 OpenVikingView。
 * 插槽通常带 sessionId；拿不到时回退到 uiSession.current。
 * @param props - 插件上下文、翻译函数与插槽传入的会话 ID。
 * @returns 面板页。
 */
function OpenVikingPanel({ ctx, t, sessionId: sessionIdProp }: { ctx: any; t: (key: string) => string; sessionId?: string }): React.ReactNode {
  const current = useCurrentSessionId(ctx)
  const sessionId = sessionIdProp ?? current
  return (
    <div className="ovside-panel" data-ov-panel="openviking">
      {/* embedded：右侧栏里是「旁边」看状态，不能把对话框（输入区）藏掉。 */}
      <OpenVikingView ctx={ctx} t={t} sessionId={sessionId} embedded />
    </div>
  )
}

/**
 * 左侧栏「OpenViking 会话概览」图标：只放品牌标识，数字交给行尾插槽，避免压住 LOGO。
 * @param props - 图标尺寸与选中态。
 * @returns 图标节点。
 */
function OpenVikingNavIcon({
  size = 18,
  active = false,
}: {
  size?: number
  active?: boolean
}): React.ReactNode {
  return (
    <span className="ovnav-icon" data-ov-nav-icon="openviking" data-active={active ? 'true' : undefined}>
      <OpenVikingLogo size={size} />
    </span>
  )
}

/**
 * 左侧栏「OpenViking 会话概览」行尾待处理数：官方 `sidebar.panellist.trailing` 插槽。
 * 数字取服务端队列的「待处理 + 执行中」，为 0 时不显示；收起态（窄栏）不显示，避免压图标。
 * @param props - 插件上下文、翻译函数与是否展开。
 * @returns 计数节点或空。
 */
function OpenVikingNavCount({
  ctx,
  t,
  wide = false,
}: {
  ctx: any
  t: (key: string) => string
  wide?: boolean
}): React.ReactNode {
  const { status } = useOvStatus(ctx)
  const pending = Number(status?.queue?.pending ?? 0) + Number(status?.queue?.inProgress ?? 0)
  if (wide !== true || pending <= 0) return null
  return (
    <span className="ovnav-count" title={t('navOverviewDesc')}>
      {pending > 99 ? '99+' : String(pending)}
    </span>
  )
}

/**
 * 左侧栏「OpenViking 会话概览」正文：当前会话状态卡（含进度条）+ 队列/记忆/会话计数。
 * @param props - 插件上下文、翻译函数与插槽传入的会话 ID。
 * @returns 概览页。
 */
function OpenVikingOverview({
  ctx,
  t,
  sessionId: sessionIdProp,
}: {
  ctx: any
  t: (key: string) => string
  sessionId?: string
}): React.ReactNode {
  const current = useCurrentSessionId(ctx)
  const sessionId = sessionIdProp ?? current
  const sync = useOvSync(ctx, sessionId)
  const { status, error, loading, refresh } = useOvStatus(ctx)
  const healthLabel = status === null ? t('disconnected') : status.connected ? t('queueHealthy') : t('disconnected')
  // 页头四格指标与流水线节点同源：会话 → 待处理 → 处理中 → 记忆，口径永远一致。
  const metrics = [
    { key: 'sessions', label: t('sessionTotal'), value: status?.sessions?.total ?? null },
    { key: 'pending', label: t('queuePending'), value: status?.queue?.pending ?? null },
    { key: 'running', label: t('queueInProgress'), value: status?.queue?.inProgress ?? null },
    { key: 'memories', label: t('memoryTotal'), value: status?.memories?.total ?? null },
  ]
  return (
    <div className="ovside-panel ov-overview" data-ov-panel="openviking-overview">
      {/* 页头带：对齐 dsh-context「多 Agent 编队」页——眉标、标题、副标题，右侧四格指标，
       * 白底上叠极淡的紫/品牌双色渐变；连接状态压成标题旁的小胶囊。 */}
      <header className="ov-pulseHeader">
        <div className="ov-pulseHeading">
          <div className="ov-pulseEyebrow">{t('flowEyebrow')}</div>
          <div className="ov-pulseTitleRow">
            <span className="ov-pulseBeacon" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <h2 className="ov-title ov-pulseTitle">{t('navOverview')}</h2>
            <span className="ov-pulseBadge" data-state={status === null ? 'offline' : status.connected ? 'ok' : 'warn'} title={healthLabel}>
              <span className="ov-pulseBadgeDot" aria-hidden="true" />
              {healthLabel}
            </span>
          </div>
          <p className="ov-subtitle ov-pulseSubtitle">{t('navOverviewDesc')}</p>
        </div>
        <div className="ov-pulseStats" role="group" aria-label={t('flowTitle')}>
          {metrics.map((metric) => (
            <div className="ov-pulseStat" key={metric.key} data-key={metric.key}>
              <span className="ov-pulseStatLabel">{metric.label}</span>
              <span className="ov-pulseStatValue">{metric.value === null ? '—' : metric.value}</span>
            </div>
          ))}
        </div>
        <div className="ov-pulseActions">
          <Button size="sm" onClick={() => void refresh()} disabled={loading}>
            {loading ? t('refreshing') : t('refresh')}
          </Button>
        </div>
      </header>

      <SessionStatusCard t={t} sessionId={sessionId} sync={sync} />

      <MemoryFlow t={t} status={status} sync={sync} />

      {error !== '' ? (
        <div className="ov-error" role="alert">
          <StateDot state="error" />
          <span>
            {t('failed')}: {error}
          </span>
          <Button size="sm" onClick={() => void refresh()}>
            {t('reload')}
          </Button>
        </div>
      ) : null}

      {status !== null ? <ServerConfig status={status} t={t} /> : null}
    </div>
  )
}

/**
 * 流水线上的一步。
 * - `extract`：LLM 从对话里抽特征；
 * - `embed`：把特征写成向量；
 * - `write`：把向量与条目写进索引。
 */
type OvFlowStep = 'extract' | 'embed' | 'write'

/** 处理后端返回的 `stage`：只认已知档位，其余一律当「未知」，不硬塞进某一步。 */
function flowStepOf(stage: string | undefined | null): OvFlowStep | null {
  const key = String(stage ?? '').trim().toLowerCase()
  if (key === 'extracting' || key === 'extract' || key === 'llm') return 'extract'
  if (key === 'embedding' || key === 'embed' || key === 'vector') return 'embed'
  if (key === 'semantic') return 'write'
  return null
}

/** 三步在流水线上的先后顺序，用于把「当前步」之前的两步画成已完成。 */
const FLOW_STEP_ORDER: OvFlowStep[] = ['extract', 'embed', 'write']

/**
 * 「记忆流水线」：照 dsh-context「多 Agent 编队」页的卡片语言做——
 * 卡头（图标 + 标题/副标题 + 运行胶囊）、图例（等待/进行中/完成/运行中）、
 * 画布。画布就是**一条完整的流程**：会话总数 → 待处理 → 处理中 → LLM 提取 →
 * 向量嵌入 → 写入索引 → 记忆条目，七个同样大小的方块由箭头依次连接，
 * 处理中的三个工位是流程自己的方块，不再挂在某个节点下面。
 *
 * 计数方块显示数字，工位方块显示状态文案；进行中用品牌色呼吸、完成转成功绿、
 * 等待是灰虚线。动效可静态降级，`prefers-reduced-motion` 下全部静止。
 *
 * @param t - 取文案的函数。
 * @param status - 服务端状态快照。
 * @param sync - 宿主回报的同步状态（运行中任务在这里）。
 * @returns 流水线卡片。
 */
function MemoryFlow({ t, status, sync }: { t: (key: string) => string; status: OvStatus | null; sync: OvSyncReturn }): React.ReactNode {
  const inProgress = status?.queue?.inProgress ?? null
  const task = sync.state?.runningTask ?? null
  const busy = task !== null || Number(inProgress ?? 0) > 0
  const activeStep = flowStepOf(task?.stage)
  const activeIndex = activeStep === null ? -1 : FLOW_STEP_ORDER.indexOf(activeStep)
  // 有任务但 stage 不认识时，原样把 stage 露出来（排查靠它），不假装在正常跑；
  // 只有「队列在跑却没有任务信息」才说「未知步骤」。
  const stageRaw = String(task?.stage ?? '').trim()
  const tone = busy ? `${t('flowBusy')} · ${stageRaw !== '' ? stageText(stageRaw, t) : t('stageUnknown')}` : t('stepIdle')
  // 没在跑时工位一律「等待」；在跑时当前步「进行中」、之前「完成」、之后「等待」。
  const stepStateOf = (index: number): 'waiting' | 'active' | 'done' => {
    if (!busy || activeIndex < 0) return 'waiting'
    if (index < activeIndex) return 'done'
    if (index === activeIndex) return 'active'
    return 'waiting'
  }
  const stateTextOf = (state: 'waiting' | 'active' | 'done'): string =>
    state === 'active' ? t('flowStepRunning') : state === 'done' ? t('flowStepDone') : t('flowStepWaiting')
  // 七个方块串成一条流程：四个计数 + 三个工位。
  type OvFlowBox = {
    key: string
    role: 'count' | 'step'
    label: string
    value: number | string | null
    state?: 'waiting' | 'active' | 'done'
    active?: boolean
  }
  const boxes: OvFlowBox[] = [
    { key: 'sessions', role: 'count', label: t('sessionTotal'), value: status?.sessions?.total ?? null },
    { key: 'pending', role: 'count', label: t('queuePending'), value: status?.queue?.pending ?? null },
    { key: 'running', role: 'count', label: t('queueInProgress'), value: inProgress, active: busy },
    { key: 'extract', role: 'step', label: t('flowStepExtract'), value: stateTextOf(stepStateOf(0)), state: stepStateOf(0) },
    { key: 'embed', role: 'step', label: t('flowStepEmbed'), value: stateTextOf(stepStateOf(1)), state: stepStateOf(1) },
    { key: 'write', role: 'step', label: t('flowStepWrite'), value: stateTextOf(stepStateOf(2)), state: stepStateOf(2) },
    { key: 'memories', role: 'count', label: t('memoryTotal'), value: status?.memories?.total ?? null },
  ]
  const chain = boxes.map((box) => `${box.label} ${box.value === null ? '—' : box.value}`).join(' → ')
  return (
    <section className="ov-flow" data-ov-flow={busy ? 'busy' : 'idle'}>
      {/* 卡头：图标 + 标题/副标题 + 右侧运行胶囊，对齐「编队」页的卡片头。 */}
      <div className="ov-flowHead">
        <span className="ov-flowIcon" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <div className="ov-flowText">
          <div className="ov-flowTitle">{t('flowTitle')}</div>
          <div className="ov-flowSubtitle">{t('flowSubtitle')}</div>
        </div>
        <span className="ov-flowChip">
          <span className="ov-flowToneDot" aria-hidden="true" />
          <span className="ov-flowTone" title={tone}>
            {tone}
          </span>
        </span>
      </div>

      {/* 图例：等待 / 进行中 / 完成 三种状态色，加一条「运行中」的连线示意。 */}
      <div className="ov-flowLegend" aria-hidden="true">
        <span className="ov-flowLegendItem" data-tone="idle">
          <i />
          {t('flowStepWaiting')}
        </span>
        <span className="ov-flowLegendItem" data-tone="active">
          <i />
          {t('flowStepRunning')}
        </span>
        <span className="ov-flowLegendItem" data-tone="done">
          <i />
          {t('flowStepDone')}
        </span>
        <span className="ov-flowLegendItem ov-flowLegendEdge">
          <b />
          {t('flowBusy')}
        </span>
      </div>

      {/* 画布：整条流程就是七个方块 + 六支箭头，一笔从左画到右。 */}
      <div className="ov-flowCanvas">
        <div className="ov-flowTrack" role="group" aria-label={`${t('flowTitle')}：${chain}`}>
          {boxes.map((box, index) => (
            <React.Fragment key={box.key}>
              {index > 0 ? <span className="ov-flowArrow" aria-hidden="true" /> : null}
              <div
                className="ov-flowBox"
                data-key={box.key}
                data-role={box.role}
                data-state={box.state}
                data-active={box.active === true ? 'true' : undefined}
                title={`${box.label} ${box.value === null ? '—' : box.value}`}
              >
                <span className="ov-flowBoxDot" aria-hidden="true" />
                <span className="ov-flowBoxLabel">{box.label}</span>
                <span className="ov-flowBoxValue">{box.value === null ? '—' : box.value}</span>
              </div>
            </React.Fragment>
          ))}
        </div>

        {task !== null ? <div className="ov-flowMeta">{`${String(task.type ?? '')} · ${String(task.taskId).slice(0, 8)}`}</div> : null}
      </div>
    </section>
  )
}

/**
 * 「压缩并同步」的进度：压缩阶段与提交阶段各自有文案，终态给出摘要。
 * @param sync - 宿主回报的同步状态。
 * @param t - 取文案的函数。
 * @returns 进度指示节点。
 */
function SyncProgress({ sync, t }: { sync: NonNullable<OvSyncState['sync']>; t: (key: string) => string }): React.ReactNode {
  const running = sync.phase === 'compacting' || sync.phase === 'committing'
  let text = ''
  if (sync.phase === 'compacting') {
    text = sync.waiting === true ? t('syncWaiting') : t('syncCompacting')
  } else if (sync.phase === 'committing') {
    text = t('syncExtracting')
  } else if (sync.phase === 'done') {
    const parts: string[] = [t('syncDoneTitle')]
    if (sync.condensed > 0) {
      parts.push(t('syncCondensed').replace('{n}', String(sync.condensed)).replace('{tokens}', formatTokensShort(sync.tokens)))
    }
    if (sync.memories > 0) parts.push(`${sync.memories} ${t('syncMemories')}`)
    if (sync.durationSeconds !== null) parts.push(`${sync.durationSeconds}s`)
    text = parts.join(' · ')
  } else if (sync.phase === 'failed') {
    const cause = sync.cause === '' ? '' : ` · ${causeLabel(sync.cause, t)}`
    text = `${t('syncFailedTitle')}${cause}${sync.error === '' ? '' : ` · ${sync.error}`}`
  } else {
    return null
  }
  const className = [
    'ovsync-progress',
    running ? 'ovsync-progress-active' : '',
    sync.phase === 'done' ? 'ovsync-progress-done' : '',
    sync.phase === 'failed' ? 'ovsync-progress-failed' : '',
  ]
    .filter((item) => item !== '')
    .join(' ')
  return (
    <div className={className} role={running ? 'progressbar' : undefined} aria-busy={running ? 'true' : undefined}>
      {running ? (
        <span className="ovsync-progressTrack" aria-hidden="true">
          <span className="ovsync-progressFill" />
        </span>
      ) : null}
      <span className="ovsync-progressText">{text}</span>
    </div>
  )
}

/**
 * 手动提交后的进度指示：执行中是一条会动的进度条，终态给出结果摘要。
 * @param progress - 任务进度。
 * @param t - 取文案的函数。
 * @returns 进度指示节点。
 */
function CommitProgress({ progress, t }: { progress: OvCommitProgress; t: (key: string) => string }): React.ReactNode {
  const active = !commitFinished(progress.phase)
  const memories = progress.memoriesWritten + progress.memoriesEdited + progress.memoriesDeleted
  let text = ''
  if (active) {
    text = progress.phase === 'running' ? t('syncExtracting') : t('syncQueued')
  } else if (progress.phase === 'done') {
    const parts: string[] = [t('syncDoneTitle')]
    if (memories > 0) parts.push(`${memories} ${t('syncMemories')}`)
    if (progress.totalTokens > 0) parts.push(`${formatTokensShort(progress.totalTokens)} ${t('syncTokens')}`)
    if (progress.durationSeconds !== null) parts.push(`${progress.durationSeconds}s`)
    text = parts.join(' · ')
  } else if (progress.phase === 'cancelled') {
    text = t('syncCancelledTitle')
  } else {
    const cause = progress.cause === '' ? '' : ` · ${causeLabel(progress.cause, t)}`
    text = `${t('syncFailedTitle')}${cause}`
  }
  const className = [
    'ovsync-progress',
    active ? 'ovsync-progress-active' : '',
    progress.phase === 'done' ? 'ovsync-progress-done' : '',
    progress.phase === 'failed' || progress.phase === 'cancelled' ? 'ovsync-progress-failed' : '',
  ]
    .filter((item) => item !== '')
    .join(' ')
  return (
    <div className={className} role={active ? 'progressbar' : undefined} aria-busy={active ? 'true' : undefined}>
      {active ? (
        <span className="ovsync-progressTrack" aria-hidden="true">
          <span className="ovsync-progressFill" />
        </span>
      ) : null}
      <span className="ovsync-progressText">{text}</span>
    </div>
  )
}

/**
 * 「OpenViking」标签页：顶部是当前对话的同步状态与手动提交，
 * 下面接设置页的整套状态子页（总览 / 自动记忆 / 记忆 / 任务中心 / 组件）。
 */
function OpenVikingView({
  ctx,
  t,
  sessionId,
  embedded,
}: {
  ctx: any
  t: (key: string) => string
  sessionId?: string
  /** 嵌在右侧栏时为 true：不隐藏对话框输入区（那是「独占整块显示区」才需要的行为）。 */
  embedded?: boolean
}): React.ReactNode {
  useStyle()
  const { status, error, loading, refresh } = useOvStatus(ctx)
  const sync = useOvSync(ctx, sessionId)
  useEffect(() => {
    reportBinding(ctx, sessionId, 'view')
  }, [ctx, sessionId])
  const [tab, setTab] = useState<TabKey>('overview')
  const [localeRevision, setLocaleRevision] = useState(0)
  const [repairing, setRepairing] = useState(false)
  const [repair, setRepair] = useState<OvRepair | null>(null)

  useEffect(() => {
    return ctx.locale.subscribe(() => setLocaleRevision((value) => value + 1))
  }, [ctx.locale])

  const repairTasks = useCallback(
    async (taskIds: string[]) => {
      setRepairing(true)
      try {
        const result = await ctx.connection.rpc.call('/api', REPAIR_ENDPOINT, { taskIds })
        if (!result?.ok) {
          setRepair({ ok: false, results: [], error: String(result?.error?.message ?? 'unknown error') })
        } else {
          setRepair(result.value as OvRepair)
        }
      } catch (cause: any) {
        setRepair({ ok: false, results: [], error: String(cause?.message ?? cause) })
      } finally {
        setRepairing(false)
        await refresh()
      }
    },
    [ctx.connection, refresh],
  )

  // 只有「独占整块显示区」的对话页签才隐藏输入区；右侧栏是并排看状态，隐藏就等于把对话框弄没了。
  useEffect(() => {
    if (embedded === true) return
    document.body.classList.add('ovview-open')
    return () => document.body.classList.remove('ovview-open')
  }, [embedded])

  const commitActive = sync.progress !== null && !commitFinished(sync.progress.phase)
  const syncPhase = String(sync.state?.sync?.phase ?? 'idle')
  const syncing = sync.compacting || syncPhase === 'compacting' || syncPhase === 'committing'
  const tone: OvSyncTone = commitActive || syncing ? 'running' : sync.actionError !== '' ? 'error' : syncTone(sync.state)
  const pending = Number(sync.state?.pendingTokens ?? 0)
  const threshold = Number(sync.state?.threshold ?? 0)
  const tabs = useMemo(() => statusTabs(t), [localeRevision, t])
  const syncMeta = [
    `${t('syncPending')} ${formatTokensShort(pending)}${threshold > 0 ? ` / ${formatTokensShort(threshold)}` : ''}`,
    `${t('syncCommits')} ${sync.state?.commitCount ?? 0}`,
    `${t('syncLastCommit')} ${sync.state?.lastCommitAt ? formatTime(sync.state.lastCommitAt) : t('syncNever')}`,
  ].join(' · ')

  return (
    <div className={`ovview-root${tab === 'studio' ? ' ovview-studio' : ''}`} data-locale-revision={localeRevision}>
      <section className={`ovsync-bar ovsync-tone-${tone}`}>
        <div className="ovsync-barMain">
          <span className="ovsync-dot ovsync-dotLg" aria-hidden="true" />
          <div className="ovsync-barText">
            <div className="ovsync-barTitle">
              {t('syncTitle')} · {syncLabel(tone, sync.state, t)}
            </div>
            <div className="ovsync-barMeta">{syncMeta}</div>
            {sync.progress !== null ? <CommitProgress progress={sync.progress} t={t} /> : null}
            {sync.state?.sync ? <SyncProgress sync={sync.state.sync} t={t} /> : null}
          </div>
        </div>
        <div className="ovsync-barActions">
          {sync.taskId !== '' ? (
            <span className="ovsync-barMeta">{t('syncCommitted').replace('{id}', sync.taskId.slice(0, 8))}</span>
          ) : null}
          <Button size="sm" onClick={() => void sync.reload()} disabled={loading}>
            {loading ? t('refreshing') : t('refresh')}
          </Button>
          <button
            type="button"
            className="ovsync-commitBtn"
            onClick={() => void sync.sync()}
            disabled={sync.busy || syncing}
            title={t('syncCompactHint')}
          >
            {syncing
              ? sync.state?.sync?.waiting === true
                ? t('syncWaiting')
                : syncPhase === 'compacting'
                  ? t('syncCompacting')
                  : t('syncExtracting')
              : t('syncCompact')}
          </button>
          <button
            type="button"
            className="ovsync-commitBtn ovsync-commitBtnSecondary"
            onClick={() => void sync.commit()}
            disabled={sync.busy || syncing}
            title={t('syncHint')}
          >
            {sync.busy ? t('syncCommitting') : t('syncCommit')}
          </button>
        </div>
      </section>

      {error !== '' ? (
        <div className="ov-error" role="alert">
          <StateDot state="error" />
          <span>
            {t('failed')}: {error}
          </span>
        </div>
      ) : null}
      {sync.actionError !== '' ? (
        <div className="ov-error" role="alert">
          <StateDot state="error" />
          <span>{sync.actionError}</span>
        </div>
      ) : null}
      {sync.pollError !== '' ? (
        <div className="ov-error" role="status">
          <StateDot state="warning" size={10} />
          <span>{sync.pollError}</span>
        </div>
      ) : null}

      <SegmentedTabs items={tabs as any} value={tab} onChange={(value: TabKey) => setTab(value)} label={t('title')} />

      {/* 第一页（总览）最上方：当前会话的同步状态卡。 */}
      {tab === 'overview' ? <SessionStatusCard t={t} sessionId={sessionId} sync={sync} /> : null}

      {status === null ? (
        error === '' ? <div className="ov-loading">{t('refreshing')}</div> : null
      ) : (
        <StatusPanels
          status={status}
          tab={tab}
          t={t}
          repair={repair}
          repairing={repairing}
          onRepair={(taskIds) => void repairTasks(taskIds)}
          onDismissRepair={() => setRepair(null)}
        />
      )}
    </div>
  )
}

/** useOvSync 的返回值类型（状态卡直接复用这一次轮询，不再发请求）。 */
type OvSyncReturn = ReturnType<typeof useOvSync>

/**
 * 把服务端任务阶段翻译成可读文案。
 *
 * 服务端 `stage` 的取值随版本变化，所以只映射已知值，未知值原样透出，
 * 免得「不知道」把真正的阶段名吃掉。
 * @param stage - 服务端返回的 `stage`。
 * @param t - 翻译函数。
 * @returns 阶段文案。
 */
function stageText(stage: string | undefined, t: (key: string) => string): string {
  const key = String(stage ?? '')
    .trim()
    .toLowerCase()
  if (key === '') return t('stageUnknown')
  if (key === 'pending' || key === 'queued') return t('stagePending')
  if (key === 'extracting' || key === 'extract' || key === 'llm') return t('stageExtracting')
  if (key === 'embedding' || key === 'embed' || key === 'vector') return t('stageEmbedding')
  if (key === 'semantic') return t('stageSemantic')
  if (key === 'completed' || key === 'done') return t('stageCompleted')
  if (key === 'failed') return t('stageFailed')
  return key
}

/**
 * 第一页（总览）顶部的「当前会话」状态卡。
 *
 * 数据全部来自 OpenVikingView 已经发起的那一次 useOvSync 轮询，所以卡片和顶部
 * 同步条永远一致，也不会产生额外的状态请求。
 * @param props - 翻译函数、当前会话 ID 与会话同步状态。
 * @returns 状态卡节点。
 */
function SessionStatusCard({ t, sessionId, sync }: { t: (key: string) => string; sessionId?: string; sync: OvSyncReturn }): React.ReactNode {
  const state = sync.state
  const hasSession = typeof sessionId === 'string' && sessionId !== ''
  const phase = String(state?.sync?.phase ?? 'idle')
  const running = sync.compacting || phase === 'compacting' || phase === 'committing'
  const tone: OvSyncTone = sync.actionError !== '' ? 'error' : running ? 'running' : syncTone(state)
  const pending = Number(state?.pendingTokens ?? 0)
  const threshold = Number(state?.threshold ?? 0)
  const task = state?.runningTask ?? null
  // 失败原因优先级：动作失败 > 轮询失败 > 上次任务失败 > 状态自报错误。
  const lastTaskError = String(state?.lastTask?.error ?? state?.lastTask?.cause ?? '').replace(/^Error:\s*/, '').trim()
  const stateError =
    sync.actionError !== ''
      ? sync.actionError
      : sync.pollError !== ''
        ? sync.pollError
        : lastTaskError !== ''
          ? lastTaskError
          : String(state?.error ?? '').trim()
  // 进度条：有阈值就按「待提交 / 阈值」算百分比；执行中改走不确定动画（没有可信的百分比）。
  const percent = threshold > 0 ? Math.max(0, Math.min(100, Math.round((pending / threshold) * 100))) : 0
  const progMode: 'idle' | 'ratio' | 'run' | 'error' = !hasSession
    ? 'idle'
    : tone === 'error'
      ? 'error'
      : running
        ? 'run'
        : 'ratio'
  const progValue = progMode === 'run' ? t('syncSyncing') : progMode === 'idle' ? '—' : `${percent}%`
  const rows: Array<{ key: string; label: string; value: string }> = [
    { key: 'session', label: t('sessionStatusId'), value: hasSession ? String(sessionId) : t('sessionStatusNone') },
    {
      key: 'pending',
      label: t('sessionStatusPending'),
      value: `${formatTokensShort(pending)}${threshold > 0 ? ` / ${formatTokensShort(threshold)}` : ''}`,
    },
    { key: 'commits', label: t('sessionStatusCommits'), value: String(state?.commitCount ?? 0) },
    {
      key: 'lastCommit',
      label: t('sessionStatusLastCommit'),
      value: state?.lastCommitAt ? formatTime(state.lastCommitAt) : t('syncNever'),
    },
    {
      key: 'task',
      label: t('sessionStatusTask'),
      value: task ? `${String(task.taskId).slice(0, 8)} · ${String(task.status)}` : t('sessionStatusIdle'),
    },
    // 运行中任务的具体步骤（LLM 提取 / 向量嵌入…），没有运行任务时不占一行。
    ...(task && String(task.stage ?? '').trim() !== ''
      ? [{ key: 'stage', label: t('sessionStatusStage'), value: stageText(task.stage, t) }]
      : []),
  ]
  return (
    <section className={`ov-session ovsync-tone-${tone}`} data-ov-session-card="openviking">
      <div className="ov-sessionHead">
        <span className={`ovsync-dot ovsync-dotLg${running ? ' ovsync-dotBusy' : ''}`} aria-hidden="true" />
        <span className="ov-sessionTitle">{t('sessionStatus')}</span>
        <span className="ov-sessionTone">{hasSession ? syncLabel(tone, state, t) : t('navNoSession')}</span>
      </div>
      {/* 进度条：审美对齐 dsh context 的用量条——细、2px 圆角、color-mix 填充、宽度变化走 .28s 缓动。 */}
      <div className="ov-sessionProg" data-ov-prog={progMode}>
        <div className="ov-sessionProgHead">
          <span className="ov-sessionProgLabel">{t('sessionStatusProgress')}</span>
          <span className="ov-sessionProgValue">{progValue}</span>
        </div>
        <div
          className="ov-sessionProgTrack"
          role={progMode === 'run' ? 'progressbar' : undefined}
          aria-busy={progMode === 'run' ? 'true' : undefined}
          aria-valuemin={progMode === 'ratio' || progMode === 'error' ? 0 : undefined}
          aria-valuemax={progMode === 'ratio' || progMode === 'error' ? 100 : undefined}
          aria-valuenow={progMode === 'ratio' || progMode === 'error' ? percent : undefined}
        >
          <span className="ov-sessionProgFill" style={progMode === 'ratio' || progMode === 'error' ? { width: `${percent}%` } : undefined} />
        </div>
      </div>
      <dl className="ov-sessionRows">
        {rows.map((row) => (
          <div className="ov-sessionRow" key={row.key}>
            <dt className="ov-sessionKey">{row.label}</dt>
            <dd className="ov-sessionValue">{row.value}</dd>
          </div>
        ))}
      </dl>
      {stateError !== '' ? (
        <div className="ov-sessionError" role="alert">
          {stateError}
        </div>
      ) : null}
    </section>
  )
}

/**
 * 拉取一次完整状态快照，并按固定间隔自动刷新。
 * @param ctx - 浏览器插件上下文。
 * @returns 状态、错误、加载标记与手动刷新函数。
 */
/** 服务连通性轮询（15s）。传 null 表示不启用（hook 顺序必须稳定，所以用 null 而不是条件调用）。 */
function useOvStatus(ctx: any) {
  const [status, setStatus] = useState<OvStatus | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const enabled = ctx !== null && ctx !== undefined

  const refresh = useCallback(async () => {
    if (!enabled) return
    setLoading(true)
    try {
      const result = await ctx.connection.rpc.call('/api', STATUS_ENDPOINT, {})
      if (!result?.ok) {
        setError(String(result?.error?.message ?? 'unknown error'))
        setStatus(null)
      } else {
        setStatus(result.value as OvStatus)
        setError('')
      }
    } catch (cause: any) {
      setError(String(cause?.message ?? cause))
      setStatus(null)
    } finally {
      setLoading(false)
    }
  }, [ctx?.connection, enabled])

  useEffect(() => {
    if (!enabled) return
    void refresh()
    const timer = setInterval(() => {
      void refresh()
    }, 15_000)
    return () => clearInterval(timer)
  }, [refresh, enabled])

  return { status, error, loading, refresh }
}

/**
 * 渲染某个状态子页的内容。
 * @param props - 状态快照、当前子页与修复回调。
 * @returns 子页内容。
 */
function StatusPanels({
  status,
  tab,
  t,
  repair,
  repairing,
  onRepair,
  onDismissRepair,
}: {
  status: OvStatus
  tab: TabKey
  t: (key: string) => string
  repair: OvRepair | null
  repairing: boolean
  onRepair: (taskIds: string[]) => void
  onDismissRepair: () => void
}): React.ReactNode {
  if (tab === 'overview') return <Overview status={status} t={t} />
  if (tab === 'capture') return <Capture status={status} t={t} />
  if (tab === 'memory') return <Memory status={status} t={t} />
  if (tab === 'tasks') {
    return (
      <Tasks
        status={status}
        t={t}
        repair={repair}
        repairing={repairing}
        onRepair={onRepair}
        onDismissRepair={onDismissRepair}
      />
    )
  }
  if (tab === 'components') return <Components status={status} t={t} />
  if (tab === 'studio') return <StudioFrame url={status.url} t={t} />
  return null
}

/**
 * 内嵌 OpenViking Studio 首页。
 * @param props - 服务地址与翻译函数。
 * @returns 可全高滚动的 iframe。
 */
function StudioFrame({ url, t }: { url: string; t: (key: string) => string }): React.ReactNode {
  const [loaded, setLoaded] = useState(false)
  const base = String(url ?? '').replace(/\/+$/, '')
  if (base === '') return <div className="ov-empty">{t('studioNoUrl')}</div>
  const src = `${base}/studio/home`
  return (
    <div className="ovstudio">
      {loaded ? null : <div className="ovstudio-loading">{t('studioLoading')}</div>}
      <iframe
        className="ovstudio-frame"
        src={src}
        title={t('studio')}
        onLoad={() => setLoaded(true)}
        allow="clipboard-read; clipboard-write"
        referrerPolicy="no-referrer"
      />
    </div>
  )
}

/**
 * 状态子页的标签定义。
 * @param t - 字典翻译函数。
 * @returns 标签数组。
 */
function statusTabs(t: (key: string) => string) {
  return [
    { value: 'overview' as const, label: t('overview'), id: 'ov-tab-overview', panelId: 'ov-panel-overview' },
    { value: 'capture' as const, label: t('autoCapture'), id: 'ov-tab-capture', panelId: 'ov-panel-capture' },
    { value: 'memory' as const, label: t('memoryTitle'), id: 'ov-tab-memory', panelId: 'ov-panel-memory' },
    { value: 'tasks' as const, label: t('tasks'), id: 'ov-tab-tasks', panelId: 'ov-panel-tasks' },
    { value: 'components' as const, label: t('componentsTitle'), id: 'ov-tab-components', panelId: 'ov-panel-components' },
    { value: 'studio' as const, label: t('studio'), id: 'ov-tab-studio', panelId: 'ov-panel-studio' },
  ]
}

/**
 * 构造页面组件（闭包持有宿主上下文与翻译函数）。
 * @param ctx - 浏览器插件上下文。
 * @param t - 字典翻译函数。
 * @returns 页面组件。
 */
function createSection(ctx: any, t: (key: string) => string) {
  return function OpenVikingSection(): React.ReactNode {
    const [tab, setTab] = useState<TabKey>('overview')
    const [localeRevision, setLocaleRevision] = useState(0)
    const [repairing, setRepairing] = useState(false)
    const [repair, setRepair] = useState<OvRepair | null>(null)
    const { status, error, loading, refresh } = useOvStatus(ctx)

    useEffect(() => {
      return ctx.locale.subscribe(() => setLocaleRevision((value) => value + 1))
    }, [ctx.locale])

    const repairTasks = useCallback(
      async (taskIds: string[]) => {
        setRepairing(true)
        try {
          const result = await ctx.connection.rpc.call('/api', REPAIR_ENDPOINT, { taskIds })
          if (!result?.ok) {
            setRepair({ ok: false, results: [], error: String(result?.error?.message ?? 'unknown error') })
          } else {
            setRepair(result.value as OvRepair)
          }
        } catch (cause: any) {
          setRepair({ ok: false, results: [], error: String(cause?.message ?? cause) })
        } finally {
          setRepairing(false)
          await refresh()
        }
      },
      [ctx.connection, refresh],
    )

    useStyle()

    const tabs = useMemo(() => statusTabs(t), [localeRevision, t])

    return (
      <div className="ov-page" data-locale-revision={localeRevision}>
        <header className="ov-header">
          <div className="ov-headerText">
            <h2 className="ov-title">{t('title')}</h2>
            <p className="ov-subtitle">{t('subtitle')}</p>
          </div>
          <Button size="sm" onClick={() => void refresh()} disabled={loading}>
            {loading ? t('refreshing') : t('refresh')}
          </Button>
        </header>

        <SegmentedTabs items={tabs as any} value={tab} onChange={(value: TabKey) => setTab(value)} label={t('title')} />

        {error !== '' ? (
          <div className="ov-error" role="alert">
            <StateDot state="error" />
            <span>
              {t('failed')}: {error}
            </span>
            <Button size="sm" onClick={() => void refresh()}>
              {t('reload')}
            </Button>
          </div>
        ) : null}

        {status === null && error === '' ? <div className="ov-loading">{t('refreshing')}</div> : null}

        {status !== null ? (
          <StatusPanels
            status={status}
            tab={tab}
            t={t}
            repair={repair}
            repairing={repairing}
            onRepair={(taskIds) => void repairTasks(taskIds)}
            onDismissRepair={() => setRepair(null)}
          />
        ) : null}
      </div>
    )
  }
}

/**
 * 读一个就绪检查的状态。`/ready` 里既有字符串，也有带子检查的对象。
 * @param check - 检查项。
 * @returns 状态字符串。
 */
function checkStatus(check: unknown): string {
  if (typeof check === 'string') return check
  const status = (check as { status?: string } | null)?.status
  return typeof status === 'string' ? status : ''
}

/**
 * 总览页。
 */
function Overview({ status, t }: { status: OvStatus; t: (key: string) => string }): React.ReactNode {
  const checks = status.ready?.checks ?? {}
  const readyCount = Object.values(checks).filter((check) => checkStatus(check) === 'ok').length
  return (
    <div className="ov-stack">
      <section className="ov-hero">
        <div className="ov-heroTop">
          <div className="ov-heroText">
            <div className="ov-workspace">{t('workspace')}</div>
            <div className="ov-url">{status.url || t('empty')}</div>
          </div>
        </div>
        <div className="ov-badges">
          <Pill active={status.connected}>
            <StateDot state={status.connected ? 'done' : 'error'} size={8} />
            <span className="ov-badgeText">{status.connected ? t('connected') : t('disconnected')}</span>
          </Pill>
          <Pill>
            <span className="ov-badgeText">
              {t('version')} {status.version || t('empty')}
            </span>
          </Pill>
        </div>
        <div className="ov-actions">
          {status.url !== '' ? (
            <a className="ov-linkButton" href={status.url} target="_blank" rel="noreferrer">
              {t('open')}
            </a>
          ) : null}
          <a className="ov-linkButton ov-linkButtonGhost" href="https://github.com/volcengine/OpenViking" target="_blank" rel="noreferrer">
            {t('official')}
          </a>
        </div>
      </section>

      <div className="ov-cards">
        <article className="ov-card">
          <div className="ov-cardTitle">{t('autoCapture')}</div>
          <div className="ov-cardValue">{status.autoCapture.enabled ? t('autoCaptureOn') : t('autoCaptureOff')}</div>
          <div className="ov-cardHint">{t('autoCaptureHint')}</div>
        </article>
        <article className="ov-card">
          <div className="ov-cardTitle">{t('componentsTitle')}</div>
          <div className="ov-cardValue">
            {readyCount}/{Object.keys(checks).length || 0} {t('componentReady')}
          </div>
          <div className="ov-cardHint">{status.connected ? t('queueHealthy') : (status.healthError || t('disconnected'))}</div>
        </article>
      </div>

      <div className="ov-stats">
        <Stat label={t('memoryTotal')} value={status.memories?.total ?? null} />
        <Stat label={t('sessionTotal')} value={status.sessions.total} />
        <Stat label={t('queuePending')} value={status.queue.pending} />
        <Stat label={t('queueInProgress')} value={status.queue.inProgress} />
      </div>

      <ServerConfig status={status} t={t} />
    </div>
  )
}

/**
 * 自动记忆页。
 */
function Capture({ status, t }: { status: OvStatus; t: (key: string) => string }): React.ReactNode {
  const sourceLabel =
    status.autoCapture.source === 'env'
      ? t('captureSourceEnv')
      : status.autoCapture.source === 'ovcli.conf'
        ? t('captureSourceFile')
        : t('captureSourceDefault')
  return (
    <div className="ov-stack">
      <div className="ov-cards">
        <article className="ov-card">
          <div className="ov-cardTitle">{t('autoCapture')}</div>
          <div className="ov-cardValue">
            <StateDot state={status.autoCapture.enabled ? 'done' : 'idle'} size={10} />
            <span>{status.autoCapture.enabled ? t('autoCaptureOn') : t('autoCaptureOff')}</span>
          </div>
          <div className="ov-cardHint">
            {t('captureSource')}: {sourceLabel}
          </div>
        </article>
        <article className="ov-card">
          <div className="ov-cardTitle">{t('commitThreshold')}</div>
          <div className="ov-cardValue">{status.captureConfig.commitTokenThreshold} tokens</div>
          <div className="ov-cardHint">{t('commitThresholdHint')}</div>
        </article>
      </div>
      <div className="ov-cards">
        <article className="ov-card">
          <div className="ov-cardTitle">{t('localPending')}</div>
          <div className="ov-cardValue">{status.pendingLocal}</div>
          <div className="ov-cardHint">{t('localPendingHint')}</div>
        </article>
        <article className="ov-card">
          <div className="ov-cardTitle">{t('captureMode')}</div>
          <div className="ov-cardValue">{status.captureConfig.captureMode}</div>
          <div className="ov-cardHint">
            {t('queuePending')}: {status.queue.pending ?? t('empty')} · {t('queueInProgress')}: {status.queue.inProgress ?? t('empty')}
          </div>
        </article>
      </div>
    </div>
  )
}

/**
 * 记忆与会话页。
 */
function Memory({ status, t }: { status: OvStatus; t: (key: string) => string }): React.ReactNode {
  const categories = Object.entries(status.memories?.byCategory ?? {}).filter(([, count]) => count > 0)
  return (
    <div className="ov-stack">
      <div className="ov-cards">
        <article className="ov-card">
          <div className="ov-cardTitle">{t('memoryTotal')}</div>
          <div className="ov-cardValue">{status.memories?.total ?? t('empty')}</div>
          <div className="ov-cardHint">{t('memoryVectorNote')}</div>
        </article>
        <article className="ov-card">
          <div className="ov-cardTitle">{t('sessionsTitle')}</div>
          <div className="ov-cardValue">{status.sessions.total}</div>
          <div className="ov-cardHint">
            {t('sessionRecent')}: {status.sessions.recentCount} · {t('sessionLast')}: {formatTime(status.sessions.lastModified)}
          </div>
        </article>
      </div>

      <section className="ov-panel">
        <h3 className="ov-panelTitle">{t('memoryByCategory')}</h3>
        {categories.length === 0 ? (
          <div className="ov-empty">{t('empty')}</div>
        ) : (
          <ul className="ov-list">
            {categories.map(([name, count]) => (
              <li key={name} className="ov-listItem">
                <span className="ov-listLabel">{name}</span>
                <span className="ov-listValue">{count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="ov-panel">
        <h3 className="ov-panelTitle">{t('sessionsTitle')}</h3>
        {status.sessions.recent.length === 0 ? (
          <div className="ov-empty">{t('empty')}</div>
        ) : (
          <ul className="ov-list">
            {status.sessions.recent.map((session) => (
              <li key={session.sessionId} className="ov-listItem">
                <span className="ov-listLabel ov-ellipsis">{session.sessionId}</span>
                <span className="ov-listValue">{formatTime(session.modified)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/**
 * 任务中心页：后台任务概况 + 失败任务的一键修复。
 */
function Tasks({
  status,
  t,
  repair,
  repairing,
  onRepair,
  onDismissRepair,
}: {
  status: OvStatus
  t: (key: string) => string
  repair: OvRepair | null
  repairing: boolean
  onRepair: (taskIds: string[]) => void
  onDismissRepair: () => void
}): React.ReactNode {
  const tasks = status.tasks
  if (tasks === null || tasks === undefined) {
    return (
      <div className="ov-stack">
        <p className="ov-hint">{t('tasksHint')}</p>
        <div className="ov-empty">{t('empty')}</div>
      </div>
    )
  }
  if (tasks.error !== '') {
    return (
      <div className="ov-stack">
        <p className="ov-hint">{t('tasksHint')}</p>
        <div className="ov-error" role="alert">
          <StateDot state="error" />
          <span>
            {t('failed')}: {tasks.error}
          </span>
        </div>
      </div>
    )
  }

  const counts = tasks.counts ?? { total: 0, pending: 0, running: 0, cancelling: 0, completed: 0, failed: 0, cancelled: 0 }
  const running = (counts.pending ?? 0) + (counts.running ?? 0) + (counts.cancelling ?? 0)
  const byType = Object.entries(tasks.byType ?? {}).sort((a, b) => b[1] - a[1])
  const repairBox = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    if (repair === null) return
    const node = repairBox.current
    if (!node || typeof node.scrollIntoView !== 'function') return
    node.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [repair])

  return (
    <div className="ov-stack">
      <p className="ov-hint">{t('tasksHint')}</p>

      <div className="ov-stats">
        <Stat label={t('taskTotal')} value={counts.total ?? 0} />
        <Stat label={t('taskActive')} value={running} />
        <Stat label={t('taskFailed')} value={counts.failed ?? 0} />
        <Stat label={t('taskLatest')} value={null} text={formatTime(tasks.latestAt)} />
      </div>

      <div className="ov-cards">
        <section className="ov-panel">
          <h3 className="ov-panelTitle">{t('taskByStatus')}</h3>
          <ul className="ov-list">
            <StatusRow label={t('taskPending')} value={counts.pending ?? 0} state="warning" />
            <StatusRow label={t('taskRunning')} value={counts.running ?? 0} state="warning" />
            <StatusRow label={t('taskCompleted')} value={counts.completed ?? 0} state="done" />
            <StatusRow label={t('taskFailed')} value={counts.failed ?? 0} state={counts.failed ? 'error' : 'idle'} />
            <StatusRow label={t('taskUnresolved')} value={counts.unresolved ?? 0} state={counts.unresolved ? 'warning' : 'done'} />
            <StatusRow label={t('taskCancelled')} value={(counts.cancelled ?? 0) + (counts.cancelling ?? 0)} state="idle" />
          </ul>
          {counts.failed ? <p className="ov-hint">{t('taskUnresolvedHint')}</p> : null}
        </section>

        <section className="ov-panel">
          <h3 className="ov-panelTitle">{t('taskByType')}</h3>
          {byType.length === 0 ? (
            <div className="ov-empty">{t('empty')}</div>
          ) : (
            <ul className="ov-list">
              {byType.map(([name, count]) => (
                <li key={name} className="ov-listItem">
                  <span className="ov-listLabel ov-ellipsis">{name}</span>
                  <span className="ov-listValue">{count}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="ov-panel ov-repairBox">
        <div className="ov-repairText">
          <h3 className="ov-panelTitle">{t('taskRepairAll')}</h3>
          <p className="ov-hint ov-hintFlush">{t('taskRepairHint')}</p>
        </div>
        <div className="ov-repairActions">
          {repair !== null && repair.ok !== false ? (
            <Pill>
              <span className="ov-badgeText">
                {t('taskUnresolved')} {counts.unresolved ?? 0}
              </span>
            </Pill>
          ) : null}
          <Button size="sm" onClick={() => onRepair([])} disabled={repairing || (counts.failed ?? 0) === 0}>
            {repairing ? t('taskRepairing') : t('taskRepairStart')}
          </Button>
        </div>
      </section>

      {repair !== null ? (
        <div ref={repairBox}>
          <RepairResult repair={repair} t={t} onDismiss={onDismissRepair} />
        </div>
      ) : null}
    </div>
  )
}

/**
 * 一键修复的结果面板。
 */
function RepairResult({ repair, t, onDismiss }: { repair: OvRepair; t: (key: string) => string; onDismiss: () => void }): React.ReactNode {
  return (
    <section className="ov-panel" role="status">
      <div className="ov-panelHeader">
        <h3 className="ov-panelTitle">{t('taskRepairResult')}</h3>
        <div className="ov-actions">
          <Button size="sm" onClick={onDismiss}>
            {t('dismiss')}
          </Button>
        </div>
      </div>
      {repair.ok === false ? (
        <div className="ov-error ov-errorInline">
          <StateDot state="error" />
          <span>{repair.error || t('failed')}</span>
        </div>
      ) : (
        <>
          <div className="ov-badges ov-badgesSpaced">
            <Pill>
              <span className="ov-badgeText">
                {t('taskRepaired')}: {repair.retried ?? 0}
              </span>
            </Pill>
            <Pill>
              <span className="ov-badgeText">
                {t('taskCovered')}: {repair.covered ?? 0}
              </span>
            </Pill>
            <Pill>
              <span className="ov-badgeText">
                {t('taskNoPending')}: {repair.empty ?? 0}
              </span>
            </Pill>
            <Pill>
              <span className="ov-badgeText">
                {t('taskUnresolved')}: {repair.failed ?? 0}
              </span>
            </Pill>
          </div>
          {repair.results.length === 0 ? (
            <div className="ov-empty">{t('taskNoFailed')}</div>
          ) : (
            <ul className="ov-list ov-listSpaced">
              {repair.results.map((item) => (
                <li key={`${item.taskId}-${item.action}`} className="ov-listItem ov-taskCell">
                  <span className="ov-listLabel ov-taskCell">
                    <StateDot state={item.ok === true ? 'done' : 'error'} size={10} />
                    <span className="ov-listLabelText ov-ellipsis">{item.taskId || '—'}</span>
                  </span>
                  <span className="ov-listValue ov-ellipsis">{`${actionLabel(item.action, t)} · ${item.message}`}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}

/**
 * 组件健康页。
 */
function Components({ status, t }: { status: OvStatus; t: (key: string) => string }): React.ReactNode {
  const checks = status.ready?.checks ?? {}
  const entries = Object.entries(checks)
  return (
    <div className="ov-stack">
      <section className="ov-panel">
        <h3 className="ov-panelTitle">{t('componentsTitle')}</h3>
        {entries.length === 0 ? (
          <div className="ov-empty">{status.readyError || t('empty')}</div>
        ) : (
          <ul className="ov-list">
            {entries.map(([name, check]) => (
              <li key={name} className="ov-listItem">
                <span className="ov-listLabel">
                  <StateDot state={checkStatus(check) === 'ok' ? 'done' : 'warning'} size={10} />
                  <span className="ov-listLabelText">{name}</span>
                </span>
                <span className="ov-listValue">
                  {checkStatus(check) === 'ok' ? t('componentReady') : t('componentNotReady')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="ov-panel">
        <h3 className="ov-panelTitle">{t('queueTitle')}</h3>
        <ul className="ov-list">
          <QueueRow label={t('queuePending')} value={status.queue.pending} />
          <QueueRow label={t('queueInProgress')} value={status.queue.inProgress} />
          <QueueRow label={t('queueProcessed')} value={status.queue.processed} />
          <QueueRow label={t('queueErrors')} value={status.queue.hasErrors ? 1 : 0} />
        </ul>
      </section>
    </div>
  )
}

/**
 * 服务端配置页。
 */
function ServerConfig({ status, t }: { status: OvStatus; t: (key: string) => string }): React.ReactNode {
  const [open, setOpen] = useState(false)
  return (
    <div className="ov-stack">
      <DisclosureRow
        icon={<IconChevronDownOutlineRegular />}
        title={t('serverConfig')}
        open={open}
        expandable
        onToggle={() => setOpen((value) => !value)}
      >
        <ul className="ov-list ov-listSpaced">
          <ConfigRow label={t('serverUrl')} value={status.url || t('empty')} />
          <ConfigRow label={t('serverApiKey')} value={status.apiKeyPresent ? status.apiKeyMasked : t('serverApiKeyMissing')} />
          <ConfigRow label={t('serverAuthMode')} value={status.authMode || t('empty')} />
          <ConfigRow label={t('serverVersion')} value={status.version || t('empty')} />
          <ConfigRow label={t('serverCheckedAt')} value={formatTime(status.checkedAt)} />
        </ul>
        <p className="ov-hint">{t('serverConfigHint')}</p>
      </DisclosureRow>
    </div>
  )
}

/**
 * 一个统计块。
 */
function Stat({ label, value, text }: { label: string; value: number | null; text?: string }): React.ReactNode {
  return (
    <div className="ov-stat">
      <div className="ov-statValue ov-ellipsis">{text !== undefined ? text : value === null ? '—' : value}</div>
      <div className="ov-statLabel">{label}</div>
    </div>
  )
}

/**
 * 状态分布里的一行。
 */
function StatusRow({ label, value, state }: { label: string; value: number; state: 'done' | 'error' | 'warning' | 'idle' }): React.ReactNode {
  return (
    <li className="ov-listItem">
      <span className="ov-listLabel">
        <StateDot state={state} size={10} />
        <span className="ov-listLabelText">{label}</span>
      </span>
      <span className="ov-listValue">{value}</span>
    </li>
  )
}

/**
 * 队列里的一行。
 */
function QueueRow({ label, value }: { label: string; value: number | null }): React.ReactNode {
  return (
    <li className="ov-listItem">
      <span className="ov-listLabel">{label}</span>
      <span className="ov-listValue">{value === null ? '—' : value}</span>
    </li>
  )
}

/**
 * 配置里的一行。
 */
function ConfigRow({ label, value }: { label: string; value: string }): React.ReactNode {
  return (
    <li className="ov-listItem">
      <span className="ov-listLabel">{label}</span>
      <span className="ov-listValue ov-ellipsis">{value}</span>
    </li>
  )
}

/**
 * 取修复动作的本地化文案。
 * @param action - 修复动作。
 * @param t - 字典翻译函数。
 * @returns 文案。
 */
function actionLabel(action: string, t: (key: string) => string): string {
  if (action === 'retried') return t('taskActionRetried')
  if (action === 'covered') return t('taskActionCovered')
  if (action === 'empty') return t('taskActionEmpty')
  if (action === 'skipped') return t('taskActionSkipped')
  if (action === 'unsupported') return t('taskActionUnsupported')
  if (action === 'missing') return t('taskActionMissing')
  return action
}

/**
 * 格式化时间戳。
 * @param value - ISO 时间串。
 * @returns 本地化时间；无法解析时返回空串占位。
 */
function formatTime(value: string): string {
  if (!value) return '—'
  const stamp = Date.parse(value)
  if (!Number.isFinite(stamp)) return value
  return new Date(stamp).toLocaleString()
}

/**
 * 注入页面样式（幂等）。
 */
function useStyle(): void {
  useEffect(() => {
    const id = 'openviking-settings-style'
    if (document.getElementById(id) !== null) return
    const style = document.createElement('style')
    style.id = id
    style.textContent = PAGE_CSS
    document.head.appendChild(style)
  }, [])
}