import * as React from 'react'
const settingsInject = ["@deepseek-ai/dsh-client-locale","@deepseek-ai/dsh-client-connection","@deepseek-ai/dsh-client-ui-conversation","@deepseek-ai/dsh-client-ui-renderer","@deepseek-ai/dsh-client-ui-sidebar","@deepseek-ai/dsh-client-ui-sidebar-right","@deepseek-ai/dsh-client-ui-layout","@deepseek-ai/dsh-client-ui-session"];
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


import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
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
import type {
  OvRepair,
  OvStatus,
  OvSurfaceProps,
  OvSyncTone,
  OvTranslate,
} from './ovTypes.ts'
import {
  FLOW_STEP_ORDER,
  causeAdvice,
  causeLabel,
  flowStepOf,
  pickError,
  stageText,
  syncLabel,
  syncTone,
  taskDispositionLabel,
  unresolvedFailureCount,
} from './ovFormat.ts'
import { OvMeter, OvStageTrail, OvStatusDot } from './progress.tsx'
import { ovStore, useOvStore, useSessionSync, type SessionSnapshot } from './ovStore.ts'

/** 字典命名空间。 */
const NS = 'settings.openviking'

/** 需要的浏览器服务。uiSession 用于右侧栏自己取当前会话（该插槽不保证传 sessionId）；
 * layout 用于在全局面板里把主栏切回会话界面（否则右侧栏没有挂载的会话，openTab 会抛错）。
 */


/** 宿主任务修复路由。 */
const REPAIR_ENDPOINT = 'openviking/tasks/repair'

/** 当前会话状态与手动提交通道。 */
const SYNC_ENDPOINT = 'openviking/session'

type TabKey = 'overview' | 'capture' | 'memory' | 'tasks' | 'components' | 'studio'

/**
 * 挂载 OpenViking 状态页。
 * @param ctx - 浏览器插件上下文。
 */
function applySettings(ctx: any): void {
  // 全局状态仓库：一个 ctx 只有一套 status 定时器与在飞请求，所有 UI 面共享同一份快照。
  // `apply` 可能被重复调用（插件重载/多实例），`attach` 负责重置快照、清掉旧定时器。
  ovStore.attach(ctx)
  ctx.effect(() => () => ovStore.dispose(), 'openviking-settings: store')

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

  // 会话标题行右侧的状态按钮：彩色圆点 + 状态，按下打开右侧栏操作台。
  // 这里只读：提交统一走右侧栏的「当前会话」面板，免得在顶栏误触写记忆。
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
          (props: any) => <TopStatusChip ctx={ctx} t={t} sessionId={props?.sessionId} />,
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

  // 右侧栏「OpenViking」标签：右侧栏的起始页（guide）里出现入口卡片。
  // 这是一个单实例标签（当前会话操作台），不允许多开，所以不声明 multiple。
  // 左侧栏不注册任何入口。
  const RIGHT_TAB_ID = 'openviking'
  ctx.effect(
    () => {
      report.rightTabRegistered = true
      diag()
      return ctx.sidebarRightTabs.register({
        id: RIGHT_TAB_ID,
        kind: 'openviking',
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
          (props: any) => <SessionPanel ctx={ctx} t={t} sessionId={props?.sessionId} />,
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

  // 左侧栏「OpenViking」：图标 + 行尾待处理数，点开后 main 区域显示全局页。
  // 注册方式照抄官方 dsh-client-ui-schedule：`main` + `key` 提供正文，`sidebar.panellist` + `id` 提供图标。
  const LEFT_PANEL_ID = 'openviking'
  ctx.effect(
    () =>
      ctx.slots.inject('main', () => {
        report.mainRegistered = true
        diag()
        return ctx.slots.register(
          { name: 'main', key: LEFT_PANEL_ID, locale: NS },
          (props: any) => <GlobalPage ctx={ctx} t={t} sessionId={props?.sessionId} />,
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
          (props: any) => <OpenVikingNavCount t={t} wide={props?.wide} />,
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
 * OpenViking 官方品牌标识（mark E，volcengine/OpenViking PR #5743）三档光学尺寸路径（100×100 网格）。
 * 小尺寸（≤23px）适当加粗左斜杠防止发虚，中等尺寸（24–63px）与大图（≥64px）按官方规范切换。
 */
const OV_MARK_MICRO = 'M19 84H31L70 16.45H65.5ZM37 84 76 16.45V84Z'
const OV_MARK_SMALL = 'M20.5 84H31L70 16.45H67ZM37 84 76 16.45V84Z'
const OV_MARK_MASTER = 'M22 84H31L70 16.45H68.5ZM37 84 76 16.45V84Z'

function openVikingMarkPath(size: number): string {
  if (size <= 23) return OV_MARK_MICRO
  if (size < 64) return OV_MARK_SMALL
  return OV_MARK_MASTER
}

/**
 * OpenViking 官方品牌标识（mark E），使用 currentColor 自动适配宿主明暗主题与选中态。
 * @param props - 尺寸与类名。
 * @returns 标识节点。
 */
function OpenVikingLogo({ size = 18, className }: { size?: number; className?: string }): React.ReactNode {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
      <path d={openVikingMarkPath(size)} />
    </svg>
  )
}

/**
 * 设置面板与右栏引导使用的 OpenViking 官方图标。
 * @param props - 图标尺寸、选中态与类名。
 * @returns 图标元素。
 */
function OpenVikingIcon({ size = 16, className }: { size?: number; active?: boolean; className?: string }): React.ReactNode {
  return <OpenVikingLogo size={size} className={className} />
}



/**
 * 打开右侧 OpenViking 标签（公开 API `sidebarRight.openTab`）。
 *
 * 全局面板（左侧「OpenViking 概览」）占据主栏时，右侧栏没有「屏幕上的会话」，
 * 宿主会让命令直接 throw——面板也不会被画出来。这时先 `ctx.layout.selectPanel(null)`
 * 回到会话界面（不改变当前会话），再等右侧栏挂载后重试打开。
 * 旧 host 可能没有 sidebarRight / layout：静默降级、不抛错，芯片本身仍可读。
 * @param ctx - 浏览器插件上下文。
 * @returns 是否成功发起打开。
 */
function openOvPanel(ctx: any): boolean {
  const right = ctx?.sidebarRight
  if (!right || typeof right.openTab !== 'function') return false
  const attempt = (): boolean => {
    try {
      right.openTab('openviking')
      return true
    } catch {
      return false
    }
  }
  if (attempt()) return true
  const layout = ctx?.layout
  if (!layout || typeof layout.selectPanel !== 'function') return false
  try {
    layout.selectPanel(null)
  } catch {
    return false
  }
  // 会话界面重新挂载需要一两帧；右侧栏的 store 建好之后 openTab 才不再抛错。
  let tries = 0
  const timer = globalThis.setInterval(() => {
    tries += 1
    if (attempt() || tries >= 20) globalThis.clearInterval(timer)
  }, 100)
  return true
}

/**
 * 顶栏的 OpenViking 状态芯片：只读展示当前对话的记忆同步状态，按下打开右侧栏操作台。
 *
 * 它不提供任何写操作：顶栏在滚动、切换会话时会被频繁重建，把「压缩并提交」放在这里
 * 容易误触；提交统一收进右侧栏的「当前会话」面板与设置页。
 * @param props - 插件上下文、翻译函数与插槽传入的会话 ID。
 * @returns 只读状态芯片。
 */
function TopStatusChip({ ctx, t, sessionId: sessionIdProp }: OvSurfaceProps): React.ReactNode {
  useStyle()
  // 插槽通常带 sessionId；拿不到时回退到当前视图的会话（与右侧栏同一口径）。
  const current = useCurrentSessionId(ctx)
  const sessionId = sessionIdProp ?? current
  const hasSession = typeof sessionId === 'string' && sessionId !== ''
  const session = useSessionSync(hasSession ? sessionId : undefined)
  // 首页（没有会话）时改看服务连通性：显示「服务未连接」而不是误标成同步失败。
  // 连通性走全局 store 的单例轮询，芯片不再自起一条定时器。
  const global = useOvStore(!hasSession)
  const phase = String(session.state?.sync?.phase ?? 'idle')
  const waiting = phase === 'compacting' && session.state?.sync?.waiting === true
  const running = session.action !== null || session.state?.runningTask != null || phase === 'compacting'
  const offline = !hasSession && (global.error !== '' || global.status?.connected === false)
  // 只有首次加载（还没有任何结果）才显示「连接中」：之后每 15s 的静默刷新仍是旧
  // status，不能因为一次 loading=true 就闪回「连接中…」。
  const connecting = !hasSession && !offline && global.loading === true && global.updatedAt === 0
  const tone: OvSyncTone = session.actionError !== ''
    ? 'error'
    : running
      ? 'running'
      : offline
        ? 'error'
        : syncTone(session.state)
  const lastTaskError = String(session.state?.lastTask?.error ?? session.state?.lastTask?.cause ?? '')
    .replace(/^Error:\s*/, '')
    .trim()
  const stateError = pickError({
    actionError: session.actionError,
    pollError: session.pollError,
    lastTaskError,
    stateError: String(session.state?.error ?? ''),
  })
  const text = !hasSession
    ? offline
      ? t('navOffline')
      : connecting
        ? t('navConnecting')
        : t('navNoSession')
    : session.actionError !== ''
      ? t('syncFailed')
      : running
        ? waiting
          ? t('syncWaiting')
          : phase === 'compacting'
            ? t('syncCompacting')
            : t('syncSyncing')
        : syncLabel(syncTone(session.state), session.state, t)
  // 芯片只有一个词位，失败原因放 title / aria-label，鼠标悬停与读屏都能看到。
  const hint = stateError !== '' ? stateError : t('topChipHint')
  return (
    <button
      type="button"
      className={`ov-topChip ov-topChip-tone-${tone}`}
      data-ov-top-chip="openviking"
      data-ov-tone={tone}
      onClick={() => {
        if (hasSession) openOvPanel(ctx)
      }}
      disabled={!hasSession}
      title={hint}
      // 读屏必须听到与屏幕一致的状态词；失败原因仍在 title 里，aria-label 只追加。
      aria-label={stateError !== '' ? `${text} — ${stateError}` : text}
    >
      <span className="ov-topChip-dot" aria-hidden="true" />
      <span className="ov-topChipText">{text}</span>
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
 * 右侧栏「OpenViking」正文：当前会话的操作台（窄栏）。
 *
 * 只做「这一个会话」的事：状态点、待处理额度、三步流水线、提交计数，
 * 以及压缩并同步 / 仅提交 / 刷新三个动作；跨会话的看板留给左侧全局页，
 * 配置与诊断留在设置页。插槽通常带 sessionId；拿不到时回退到 uiSession.current，
 * 只有当前视图的会话才是这个窄栏要盯的会话。
 * @param props - 插件上下文、翻译函数与插槽传入的会话 ID。
 * @returns 会话操作台面板。
 */
function SessionPanel({ ctx, t, sessionId: sessionIdProp }: OvSurfaceProps): React.ReactNode {
  useStyle()
  const current = useCurrentSessionId(ctx)
  const sessionId = current ?? sessionIdProp
  const session = useSessionSync(sessionId)
  const hasSession = typeof sessionId === 'string' && sessionId !== ''
  const global = useOvStore(hasSession)
  const recent = (global.status?.tasks?.recent ?? [])
    .filter((task) => task.resourceId === sessionId)
    .slice(0, 3)
  const running = session.action !== null || session.state?.runningTask != null
  const tone: OvSyncTone = session.actionError !== '' ? 'error' : running ? 'running' : syncTone(session.state)
  const stage = session.progress?.stage || session.state?.runningTask?.stage || ''
  const error = pickError({
    actionError: session.actionError,
    pollError: session.pollError,
    lastTaskError: String(session.state?.lastTask?.error ?? ''),
    stateError: String(session.state?.error ?? ''),
  })

  if (!hasSession) {
    return (
      <div className="ov-sessionPanel" data-ov-panel="session" data-ov-width="narrow">
        <p className="ov-empty">{t('navNoSession')}</p>
      </div>
    )
  }

  const shortId = sessionId.length > 14 ? `${sessionId.slice(0, 12)}…` : sessionId
  const commits = Number(session.state?.commitCount ?? 0)
  const lastCommitAt = String(session.state?.lastCommitAt ?? '')
  return (
    <div className="ov-sessionPanel" data-ov-panel="session" data-ov-width="narrow" data-ov-session-id={sessionId}>
      <header className="ov-sessionPanelHead">
        <OvStatusDot tone={tone} pulse={running} />
        <div className="ov-sessionPanelHeadText">
          <h3 className="ov-sessionPanelTitle">{t('sessionPanelTitle')}</h3>
          <p className="ov-sessionPanelId" title={sessionId}>
            {shortId}
          </p>
        </div>
        {running ? <Pill active>{session.compacting ? t('syncCompacting') : t('syncExtracting')}</Pill> : null}
      </header>
      <OvMeter
        pending={Number(session.state?.pendingTokens ?? 0)}
        threshold={Number(session.state?.threshold ?? 0)}
        tone={tone}
        label={t('pendingTokens')}
      />
      <OvStageTrail stage={stage} running={running} t={t} />
      <dl className="ov-sessionMeta">
        <div className="ov-sessionMetaRow">
          <dt>{t('commits')}</dt>
          <dd>{commits}</dd>
        </div>
        <div className="ov-sessionMetaRow">
          <dt>{t('lastCommit')}</dt>
          <dd title={lastCommitAt}>{lastCommitAt !== '' ? formatTime(lastCommitAt) : '—'}</dd>
        </div>
      </dl>
      {error !== '' ? (
        <div className="ov-error ov-sessionError" role="alert">
          <span className="ov-sessionErrorText">{error}</span>
          <Button
            size="sm"
            variant="outline"
            data-ov-action="retry"
            onClick={() => {
              ovStore.clearActionError(sessionId)
              void ovStore.retry(sessionId)
            }}
          >
            {t('retry')}
          </Button>
        </div>
      ) : null}
      <div className="ov-sessionActions">
        <Button
          size="sm"
          variant="primary"
          data-ov-action="sync"
          disabled={session.busy || session.compacting}
          onClick={() => void ovStore.sync(sessionId)}
        >
          {t('syncAndCompact')}
        </Button>
        <Button
          size="sm"
          variant="outline"
          data-ov-action="commit"
          disabled={session.busy || session.compacting}
          onClick={() => void ovStore.commit(sessionId)}
        >
          {t('commitOnly')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          data-ov-action="refresh"
          disabled={session.busy}
          onClick={() => void ovStore.refreshSession(sessionId, { force: true })}
        >
          {t('refresh')}
        </Button>
      </div>
      {recent.length > 0 ? (
        <section className="ov-sessionRecent">
          <h4 className="ov-sessionRecentTitle">{t('recentSessionTasks')}</h4>
          {recent.map((task) => (
            <div className="ov-sessionRecentItem" key={task.taskId} data-ov-recent-task data-session-id={task.resourceId}>
              <span>{task.type}</span>
              <span>{task.status}</span>
              <span>{task.stage}</span>
            </div>
          ))}
        </section>
      ) : null}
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
 * 只统计跨会话仍待处理的失败，已恢复的历史失败记录不告警；为 0 时不显示，收起态（窄栏）不显示。
 * @param props - 翻译函数与是否展开。
 * @returns 计数节点或空。
 */
function OpenVikingNavCount({ t, wide = false }: { t: OvTranslate; wide?: boolean }): React.ReactNode {
  // 只订阅全局 status 快照，和左页/顶栏共用同一个 store 定时器，不再自起轮询。
  const snapshot = useOvStore(wide === true)
  const unresolved = unresolvedFailureCount(snapshot.status?.tasks?.counts)
  if (wide !== true || unresolved <= 0) return null
  return (
    <span className="ovnav-count ovnav-countError" title={t('navFailedDesc')}>
      {unresolved > 99 ? '99+' : String(unresolved)}
    </span>
  )
}

/**
 * 左侧栏「OpenViking」全局页：跨会话总览 + 当前会话速览 + 记忆流水线 + 状态子页。
 *
 * 这一页以只读为主：队列/记忆/会话计数、当前会话的进度与阶段，以及各状态子页；
 * 任务子页可一键修复失败任务；压缩、提交这些写操作统一留在右侧栏的会话操作台，
 * 避免在主视图误触。
 * @param props - 插件上下文、翻译函数与插槽传入的会话 ID。
 * @returns 全局页。
 */
function GlobalPage({
  ctx,
  t,
  sessionId: sessionIdProp,
}: {
  ctx: any
  t: (key: string) => string
  sessionId?: string
}): React.ReactNode {
  useStyle()
  const [tab, setTab] = useState<TabKey>('overview')
  const [localeRevision, setLocaleRevision] = useState(0)
  const [repairing, setRepairing] = useState(false)
  const [repair, setRepair] = useState<OvRepair | null>(null)
  const current = useCurrentSessionId(ctx)
  const sessionId = current ?? sessionIdProp
  const hasSession = typeof sessionId === 'string' && sessionId !== ''
  const global = useOvStore(true)
  const session = useSessionSync(hasSession ? sessionId : undefined)
  const status = global.status
  const running = session.action !== null || session.state?.runningTask != null || session.compacting
  const tone: OvSyncTone = session.actionError !== '' ? 'error' : running ? 'running' : syncTone(session.state)
  const stage = session.progress?.stage || session.state?.runningTask?.stage || ''
  const healthLabel = status === null ? t('disconnected') : status.connected ? t('queueHealthy') : t('disconnected')
  const error = global.error
  // 会话 ID 原样渲染、由 CSS 省略，避免截断后复制/排查时分不清是哪个会话。
  // 页头指标与流水线节点同源：会话 → 待处理 → 处理中 → 记忆 → 失败任务，口径永远一致。
  const kpis = [
    { key: 'sessions', label: t('globalSessions'), value: status?.sessions?.total ?? null },
    { key: 'pending', label: t('globalPending'), value: status?.queue?.pending ?? null },
    { key: 'running', label: t('globalRunning'), value: status?.queue?.inProgress ?? null },
    { key: 'memories', label: t('globalMemories'), value: status?.memories?.total ?? null },
    { key: 'unresolved', label: t('globalFailed'), value: status ? unresolvedFailureCount(status.tasks?.counts) : null },
  ]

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
        await ovStore.refreshStatus({ force: true })
      }
    },
    [ctx.connection],
  )

  const tabs = useMemo(() => statusTabs(t), [localeRevision, t])

  return (
    <div className="ovside-panel ov-global" data-ov-panel="global" data-ov-width="wide" data-ov-session-id={hasSession ? sessionId : undefined}>
      <header className="ov-globalHeader">
        <div className="ov-globalHeading">
          <div className="ov-pulseEyebrow">{t('flowEyebrow')}</div>
          <div className="ov-globalTitleRow">
            <span className="ov-pulseBeacon" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <h2 className="ov-title" data-ov-global-title>
              {t('globalTitle')}
            </h2>
            <span className="ov-pulseBadge" data-state={status === null ? 'offline' : status.connected ? 'ok' : 'warn'} title={healthLabel}>
              <span className="ov-pulseBadgeDot" aria-hidden="true" />
              {healthLabel}
            </span>
          </div>
          <p className="ov-subtitle">{t('globalDesc')}</p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => void ovStore.refreshStatus({ force: true })} disabled={global.loading}>
          {global.loading ? t('refreshing') : t('refresh')}
        </Button>
      </header>

      <div className="ov-globalKpi" data-ov-global-kpi role="group" aria-label={t('flowTitle')}>
        {kpis.map((kpi) => (
          <div className="ov-kpi" data-key={kpi.key} key={kpi.key}>
            <span className="ov-kpiValue">{kpi.value === null ? '—' : kpi.value}</span>
            <span className="ov-kpiLabel">{kpi.label}</span>
          </div>
        ))}
      </div>

      <section className="ov-sessionMini" data-ov-session-mini data-ov-session-id={hasSession ? sessionId : undefined}>
        <header className="ov-sessionMiniHead">
          <OvStatusDot tone={tone} pulse={running} />
          <span className="ov-sessionMiniTitle">{t('sessionPanelTitle')}</span>
          {hasSession ? (
            <span className="ov-sessionMiniId" title={sessionId}>
              {sessionId}
            </span>
          ) : null}
        </header>
        {hasSession ? (
          <>
            <OvMeter
              pending={Number(session.state?.pendingTokens ?? 0)}
              threshold={Number(session.state?.threshold ?? 0)}
              tone={tone}
              label={t('pendingTokens')}
              compact
            />
            <OvStageTrail stage={stage} running={running} t={t} compact />
            <div className="ov-sessionMiniActions">
              <Button size="sm" variant="outline" data-ov-action="open-right" onClick={() => openOvPanel(ctx)}>
                {t('openRightPanel')}
              </Button>
            </div>
          </>
        ) : (
          <p className="ov-empty">{t('navNoSession')}</p>
        )}
      </section>

      <MemoryFlow t={t} status={status} session={session} />

      <SegmentedTabs items={tabs as any} value={tab} onChange={(value: TabKey) => setTab(value)} label={t('globalTitle')} />

      {error !== '' ? (
        <div className="ov-error" role="alert">
          <StateDot state="error" />
          <span>
            {t('failed')}: {error}
          </span>
          <Button size="sm" variant="outline" onClick={() => void ovStore.refreshStatus({ force: true })}>
            {t('reload')}
          </Button>
        </div>
      ) : null}

      {status === null && error === '' ? <div className="ov-loading">{t('refreshing')}</div> : null}

      {status !== null ? (
        <div className="ov-globalView" data-ov-global-view data-ov-view={tab}>
          <StatusPanels
            status={status}
            tab={tab}
            t={t}
            repair={repair}
            repairing={repairing}
            onRepair={(taskIds) => void repairTasks(taskIds)}
            onDismissRepair={() => setRepair(null)}
          />
        </div>
      ) : null}
    </div>
  )
}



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
 * @param session - 会话快照（运行中任务与压缩动作在 store 里）。
 * @returns 流水线卡片。
 */
function MemoryFlow({ t, status, session }: { t: (key: string) => string; status: OvStatus | null; session: SessionSnapshot }): React.ReactNode {
  const inProgress = status?.queue?.inProgress ?? null
  const task = session.state?.runningTask ?? null
  const busy = session.action !== null || session.compacting || task !== null || Number(inProgress ?? 0) > 0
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
 * 构造设置页组件（闭包持有宿主上下文与翻译函数）。
 * 注册处保持工厂形状；内部只渲染只读的 `SettingsSection`。
 * @param ctx - 浏览器插件上下文。
 * @param t - 字典翻译函数。
 * @returns 设置页组件。
 */
function createSection(ctx: any, t: OvTranslate) {
  return function OpenVikingSettingsSection(): React.ReactNode {
    return <SettingsSection ctx={ctx} t={t} />
  }
}

/**
 * 设置页：只读连接配置与诊断，不承载任何写入动作。
 * 阈值、模型、开关等没有宿主写接口的项只显示值，不渲染可交互控件。
 * @param props - 宿主上下文与翻译函数。
 * @returns 设置页内容。
 */
function SettingsSection({ ctx, t }: { ctx: any; t: OvTranslate }): React.ReactNode {
  const snapshot = useOvStore(true)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<null | { ok: boolean; text: string }>(null)
  const [localeRevision, setLocaleRevision] = useState(0)

  useEffect(() => ctx.locale.subscribe(() => setLocaleRevision((value) => value + 1)), [ctx.locale])

  useStyle()

  // 「测试连接」必须留下看得见的结果：只刷新状态的话，按钮点完没有任何反馈。
  // 故意不用 useCallback——每次渲染都拿最新的 t，避免切换语言后结果行还是旧语言。
  const test = async (): Promise<void> => {
    setTesting(true)
    try {
      await ovStore.refreshStatus({ force: true })
      const next = ovStore.getSnapshot()
      const status = next.status
      if (status !== null && status.connected && next.error === '') {
        const version = String(status.version ?? '').trim()
        setTestResult({ ok: true, text: version === '' ? t('testOk') : `${t('testOk')} · ${version}` })
      } else {
        const reason = next.error !== '' ? next.error : String(status?.healthError ?? '')
        setTestResult({ ok: false, text: reason === '' ? t('testFailed') : `${t('testFailed')}: ${reason}` })
      }
    } finally {
      setTesting(false)
    }
  }

  const status = snapshot.status

  return (
    <div className="ov-page ov-settings" data-ov-panel="settings" data-locale-revision={localeRevision}>
      <header className="ov-header">
        <div className="ov-headerText">
          <h2 className="ov-title">{t('settingsTitle')}</h2>
          <p className="ov-subtitle">{t('settingsDesc')}</p>
        </div>
        <Pill active={status?.connected === true}>
          <StateDot state={status === null ? 'idle' : status.connected ? 'done' : 'error'} size={8} />
          <span className="ov-badgeText">{status === null ? t('refreshing') : status.connected ? t('connected') : t('notConnected')}</span>
        </Pill>
      </header>

      <p className="ov-hint ov-settingsReadonly">{t('settingsReadonly')}</p>

      {snapshot.error !== '' ? (
        <div className="ov-error" role="alert">
          <StateDot state="error" />
          <span>
            {t('failed')}: {snapshot.error}
          </span>
        </div>
      ) : null}

      <section className="ov-settingBlock">
        <h3 className="ov-settingTitle">{t('connection')}</h3>
        {status !== null ? (
          <ServerConfig status={status} t={t} />
        ) : (
          <div className="ov-loading">{t('refreshing')}</div>
        )}
        <div className="ov-settingActions">
          <Button size="sm" variant="outline" data-ov-action="test-connection" disabled={testing} onClick={() => void test()}>
            {testing ? t('refreshing') : t('testConnection')}
          </Button>
          {testResult !== null ? (
            <span className="ov-testResult" role="status" data-ov-test-result={testResult.ok ? 'ok' : 'failed'}>
              <StateDot state={testResult.ok ? 'done' : 'error'} size={8} />
              <span>{testResult.text}</span>
            </span>
          ) : null}
        </div>
      </section>

      {status !== null ? (
        <section className="ov-settingBlock">
          <Capture status={status} t={t} />
        </section>
      ) : null}

      {status !== null ? (
        <section className="ov-settingBlock">
          <Components status={status} t={t} />
        </section>
      ) : null}

      <section className="ov-settingBlock">
        <h3 className="ov-settingTitle">{t('logs')}</h3>
        <p className="ov-hint">{t('settingsLogsHint')}</p>
      </section>
    </div>
  )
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

      {/* 计数不在这里重复：页头 KPI 行与「记忆流水线」已经给出同一组数字。 */}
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
  const unresolved = unresolvedFailureCount(counts)
  const byType = Object.entries(tasks.byType ?? {}).sort((a, b) => b[1] - a[1])
  const failed = tasks.failed ?? []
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
            <StatusRow label={t('taskFailed')} value={counts.failed ?? 0} state="idle" />
            <StatusRow label={t('taskUnresolved')} value={unresolved} state={unresolved ? 'warning' : 'done'} />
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

      {failed.length > 0 ? (
        <section className="ov-panel" data-ov-failed-list>
          <h3 className="ov-panelTitle">{t('taskFailed')}</h3>
          <ul className="ov-list">
            {failed.map((task) => {
              const disposition = task.disposition || 'open'
              const resolved = disposition === 'covered' || disposition === 'empty'
              const advice = causeAdvice(task.cause, t)
              return (
                <li
                  key={task.taskId}
                  className="ov-listItem ov-failedItem"
                  data-ov-failed-item
                  data-task-id={task.taskId}
                  data-disposition={disposition}
                  title={resolved && task.error !== '' ? task.error : undefined}
                >
                  <div className="ov-failedItemHead">
                    <span className="ov-listLabel ov-ellipsis" title={task.taskId}>
                      {task.type}
                    </span>
                    <span className="ov-listValue">
                      {taskDispositionLabel(disposition, t)}
                      {resolved ? '' : ` · ${causeLabel(task.cause, t)}`}
                    </span>
                  </div>
                  {!resolved && advice !== '' ? <p className="ov-hint ov-hintFlush">{advice}</p> : null}
                  {!resolved && task.error !== '' ? <p className="ov-hint ov-hintFlush">{task.error}</p> : null}
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      <section className="ov-panel ov-repairBox">
        <div className="ov-repairText">
          <h3 className="ov-panelTitle">{t('taskRepairAll')}</h3>
          <p className="ov-hint ov-hintFlush">{t('taskRepairHint')}</p>
        </div>
        <div className="ov-repairActions">
          {repair !== null && repair.ok !== false ? (
            <Pill>
              <span className="ov-badgeText">
                {t('taskUnresolved')} {unresolved}
              </span>
            </Pill>
          ) : null}
          <Button size="sm" variant="outline" onClick={() => onRepair([])} disabled={repairing || unresolved === 0}>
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
          <Button size="sm" variant="ghost" onClick={onDismiss}>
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
    <div className="ov-stack" data-ov-server-config="openviking">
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
 * 注入页面样式（按 id 幂等，但内容始终跟随当前 bundle）。
 *
 * 不能写成「已存在就 return」：宿主重载插件时会在同一个 document 里重新执行本模块，
 * 上一版留下的 `<style id="openviking-settings-style">` 还在 head 里，直接 return 会让
 * 新 CSS 永远不生效（实测：`.ovstudio` 一直停在旧规则，Studio 容器只有 150px）。
 */
function useStyle(): void {
  useEffect(() => {
    const id = 'openviking-settings-style'
    let style = document.getElementById(id) as HTMLStyleElement | null
    if (style === null) {
      style = document.createElement('style')
      style.id = id
      document.head.appendChild(style)
    }
    if (style.textContent !== PAGE_CSS) style.textContent = PAGE_CSS
  }, [])
}

const commandPlugin = (function(){
const h = React.createElement;

    // OpenViking mark, lifted from @openviking/dsh-memory-plugin/icon.svg.
    // The original is `transform="scale(.24)"` on a 0..84 path; the scaled
    // bounds are x 4.92..18.24, y 3.95..20.16, hence the viewBox below.
    const MARK_PATH_OV = 'M20.5 84H31L70 16.45H67ZM37 84 76 16.45V84Z';
    const MARK_VIEWBOX_OV = '4 3 15 18';
    const ARM_COLOR_OV = 'var(--dsw-alias-state-error-primary, #e5484d)';
    const ARM_BG_OV = 'rgba(229,72,77,.14)';
    const ARM_BG_HOVER_OV = 'rgba(229,72,77,.22)';

    // Resting look mirrors the shipped `.add` button (InputBar.module.css).
    // Kept inline as well as in the stylesheet: the inline copy is what
    // guarantees the red "armed" state is visible even when the <style> tag
    // cannot be inserted (CSP, document not ready, future loader changes).
    const REST_STYLE_OV = {
      display: 'grid',
      placeItems: 'center',
      flex: 'none',
      width: '32px',
      height: '32px',
      padding: '0',
      border: 'none',
      borderRadius: '999px',
      background: 'var(--dsw-specific-selector, rgba(127,127,127,.14))',
      color: 'var(--dsw-alias-label-primary, currentColor)',
      cursor: 'pointer',
      transition: 'background 120ms ease, color 120ms ease',
    };
    const ARMED_STYLE_OV = Object.assign({}, REST_STYLE_OV, {
      color: ARM_COLOR_OV,
      background: ARM_BG_OV,
    });

    function OvMark_OV() {
      return h(
        'svg',
        {
          viewBox: MARK_VIEWBOX_OV,
          width: 16,
          height: 16,
          'aria-hidden': 'true',
          focusable: 'false',
          style: { display: 'block' },
        },
        h('path', { d: MARK_PATH_OV, transform: 'scale(.24)', fill: 'currentColor' }),
      );
    }

    function OvButton_OV(props) {
      const inputActions = props && props.inputActions;
      const [armed, setArmed] = React.useState(false);

      const onClick = () => {
        if (!armed) {
          setArmed(true);
          return;
        }
        setArmed(false);
        if (!inputActions || typeof inputActions.setDraft !== 'function') {
          // Should not happen: `inputActions` is a session-scope standard prop
          // provided by dsh-client-ui-conversation's apply.ts. Keep the failure
          // loud instead of silently doing nothing on the second click.
          if (typeof console !== 'undefined' && console.error) {
            console.error(
              '[dsh-ov-command] inputActions.setDraft is unavailable; cannot submit /ov',
            );
          }
          return;
        }
        // setDraft replaces the whole draft synchronously (Lexical update is
        // applied before it returns), so submit() below sees "/ov".
        inputActions.setDraft('/ov');
        if (typeof inputActions.submit === 'function') inputActions.submit();
      };

      return h(
        'button',
        {
          type: 'button',
          className: armed ? 'ov-cmd-button is-armed' : 'ov-cmd-button',
          style: armed ? ARMED_STYLE_OV : REST_STYLE_OV,
          'data-ov-armed': armed ? '1' : '0',
          'aria-pressed': armed ? 'true' : 'false',
          'aria-label': armed
            ? 'OpenViking：再点一次，上传当前会话并删除本会话'
            : 'OpenViking：上传当前会话',
          title: armed
            ? '再点一次：上传到 OpenViking 并删除本会话'
            : 'OpenViking：上传当前会话（点两次）',
          // Keep the editor focused so the user can keep typing.
          onMouseDown: (event) => event.preventDefault(),
          onClick,
        },
        h(OvMark_OV),
      );
    }

    const CSS_OV = [
      '.ov-cmd-button{display:grid;place-items:center;flex:none;width:32px;height:32px;padding:0;',
      'border:none;border-radius:999px;',
      'background:var(--dsw-specific-selector, rgba(127,127,127,.14));',
      'color:var(--dsw-alias-label-primary, currentColor);',
      'cursor:pointer;transition:background 120ms ease,color 120ms ease;}',
      '.ov-cmd-button:hover{background:var(--dsw-alias-interactive-bg-hover-solid, rgba(127,127,127,.24));}',
      '.ov-cmd-button.is-armed{color:' + ARM_COLOR_OV + ';background:' + ARM_BG_OV + ';}',
      '.ov-cmd-button.is-armed:hover{background:' + ARM_BG_HOVER_OV + ';}',
    ].join('');

    const STYLE_TAG_ID = 'dsh-ov-command-style';

    // The `styles` builtin is only injected into dynamic client halves, so a
    // static bundle has to add its own <style> tag. Idempotent, and the inline
    // styles above remain the source of truth for the armed colour.
    function ensureStyleTag() {
      if (typeof document === 'undefined' || !document) return;
      if (document.getElementById(STYLE_TAG_ID)) return;
      const parent = document.head || document.documentElement;
      if (!parent) return;
      const tag = document.createElement('style');
      tag.id = STYLE_TAG_ID;
      tag.textContent = CSS_OV;
      parent.appendChild(tag);
    }

    const plugin = {
      inject: ['slots'],
      apply(ctx) {
        ensureStyleTag();
        ctx.slots.inject('conversation.input.left', () =>
          ctx.slots.register(
            { name: 'conversation.input.left', id: 'ov-command', order: 0 },
            OvButton_OV,
          ),
        );
      },
    };
     return plugin;

return plugin;
})();

export const inject = [...new Set([...settingsInject, "slots"])];
export function apply(ctx) { applySettings(ctx); commandPlugin.apply(ctx); }
