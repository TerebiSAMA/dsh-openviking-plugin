/**
 * 离线校验客户端 bundle：在 jsdom 里执行 `lib/client.js`，检查它是否按契约
 * 注册了 `settings.section`，并把页面渲染成 HTML 看看结构。
 *
 * 用法：node tools/render-check.mjs
 */

import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { JSDOM } from 'jsdom'
import * as React from 'react'
import * as ReactDOMClient from 'react-dom/client'
import { act } from 'react-dom/test-utils'

const here = dirname(fileURLToPath(import.meta.url))
const bundlePath = join(here, '..', 'client.js')

const dom = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', {
  pretendToBeVisual: true,
  url: 'http://127.0.0.1:54890/',
})

const { window } = dom
globalThis.window = window
globalThis.document = window.document
globalThis.HTMLElement = window.HTMLElement
globalThis.Node = window.Node
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const jsxRuntime = await import('react/jsx-runtime')

/** 运行时基线模块的替身：真实组件由 DSH 外壳提供，这里只保留结构。 */
const primitives = {
  Button: (props) => React.createElement('button', { type: 'button', onClick: props.onClick, disabled: props.disabled }, props.children),
  Pill: (props) => React.createElement('span', { className: props.active ? 'pill active' : 'pill' }, props.children),
  SegmentedTabs: (props) =>
    React.createElement(
      'div',
      { role: 'tablist' },
      props.items.map((item) =>
        React.createElement('button', { key: item.value, type: 'button', onClick: () => props.onChange(item.value) }, item.label),
      ),
    ),
  StateDot: (props) => React.createElement('i', { 'data-state': props.state }),
  DisclosureRow: (props) =>
    React.createElement('details', { open: props.open === true }, React.createElement('summary', null, props.title), props.children),
  IconChevronDownOutlineRegular: () => React.createElement('svg', { 'data-icon': 'chevron' }),
}

const bundleRequire = (specifier) => {
  if (specifier === 'react') return React
  if (specifier === 'react/jsx-runtime') return jsxRuntime
  if (specifier === '@deepseek-ai/dsh-client-ui-primitives') return primitives
  throw new Error(`unexpected require: ${specifier}`)
}

let loaded = null
const loader = {
  load(entry) {
    loaded = { id: entry.id, exports: entry.factory(bundleRequire) }
  },
}
window.__ModuleLoader__ = loader

const code = await readFile(bundlePath, 'utf8')
vm.runInThisContext(code, { filename: bundlePath })

if (!loaded) throw new Error('bundle did not call window.__ModuleLoader__.load')
console.log('bundle id:', loaded.id)
console.log('exports:', Object.keys(loaded.exports).sort().join(', '))
// 动态 cordis ctx 只暴露插件 inject 里声明过的服务（runner 会拒绝读取未声明的服务），顶栏/侧边栏靠 uiSession 取当前会话。
console.log('inject declares uiSession:', Array.isArray(loaded.exports.inject) && loaded.exports.inject.includes('uiSession'))
console.log(
  'inject declares sidebarRightTabs:',
  Array.isArray(loaded.exports.inject) && loaded.exports.inject.includes('sidebarRightTabs'),
)

/**
 * 一份**演示用**的状态快照（形状与宿主路由的真实返回一致）。
 * 这里刻意使用假地址、假会话与假密钥片段——自检脚本会进公开仓库，
 * 不能带上任何真实环境的信息。
 */
const sample = {
  url: 'http://127.0.0.1:1933',
  apiKeyMasked: 'demo…cret',
  apiKeyPresent: true,
  authMode: 'api_key',
  connected: true,
  version: 'v0.0.0-demo',
  healthStatus: 'ok',
  healthError: '',
  ready: { status: 'ready', checks: { agfs: { status: 'ok' }, vectordb: 'ok', embedding: 'ok', ollama: 'ok' } },
  readyError: '',
  memories: { total: 128, byCategory: { entities: 52, events: 61, preferences: 15 }, hotness: { warm: 128 }, staleness: {} },
  memoriesError: '',
  sessions: {
    total: 4,
    recentCount: 2,
    lastModified: '2026-01-01T00:00:00Z',
    recent: [{ sessionId: 'demo-session-0000', uri: 'viking://user/demo/sessions/0000', modified: '2026-01-01T00:00:00Z' }],
  },
  sessionsError: '',
  queue: { healthy: true, hasErrors: false, pending: 0, inProgress: 1, processed: 214, total: 215 },
  queueError: '',
  pendingLocal: 0,
  autoCapture: { enabled: true, source: 'default' },
  captureConfig: { commitTokenThreshold: 20000, captureMode: 'semantic' },
  tasks: {
    error: '',
    limit: 100,
    counts: { total: 3, pending: 0, running: 1, cancelling: 0, completed: 1, failed: 1, cancelled: 0, unknown: 0, unresolved: 1 },
    byType: { session_commit: 2, content_write: 1 },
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
      },
    ],
  },
  checkedAt: '2026-01-01T00:00:00.000Z',
}

/** 演示用的一键修复结果。 */
const repairSample = {
  ok: true,
  checkedAt: '2026-01-01T00:00:00.000Z',
  requested: 1,
  retried: 1,
  covered: 0,
  failed: 0,
  results: [
    { taskId: 'demo-task-0003', type: 'session_commit', action: 'retried', ok: true, newTaskId: 'demo-retry-0001', message: '已重新提交' },
  ],
}

/** 演示用的会话同步状态。 */
const syncSample = {
  ok: true,
  sessionId: 'demo-session-0001',
  pendingTokens: 12480,
  threshold: 40000,
  commitCount: 38,
  lastCommitAt: '2026-01-01T00:00:00Z',
  runningTask: null,
  lastTask: { taskId: 'demo-task-0001', status: 'completed', cause: '', error: '', updatedAt: '2026-01-01T00:00:00Z' },
  compaction: { state: 'idle', at: '', error: '', condensed: 0, tokens: 0 },
  sync: { phase: 'idle', at: '', taskId: '', error: '', cause: '', condensed: 0, tokens: 0, memories: 0, durationSeconds: null, totalTokens: 0 },
  checkedAt: '2026-01-01T00:00:00Z',
}

/** 记录发往宿主端的会话动作，便于断言走了哪条路径。 */
const syncCalls = []

/** 宿主回报的同步阶段；点过「压缩并同步」后变成 compressing。 */
let statusSyncPhase = 'idle'

/** 让状态轮询抛错，模拟宿主连接抖动。 */
let failStatusPoll = false

/** 让「压缩并同步」返回失败，模拟压缩被拒。 */
let syncFailure = ''

/** 演示用的任务进度（手动提交后由进度条轮询读取）。 */
let taskSample = {  ok: true,
  taskId: 'demo-task-9999',
  status: 'running',
  stage: 'extracting',
  error: '',
  cause: '',
  durationSeconds: null,
  totalTokens: 0,
  memoriesWritten: 0,
  memoriesEdited: 0,
  memoriesDeleted: 0,
  checkedAt: '2026-01-01T00:00:00Z',
}

const dictionaries = new Map()
const registered = []
const ctx = {
  locale: {
    bind: (ns) => (key) => dictionaries.get(ns)?.zh?.[key] ?? key,
    register: (ns, dicts) => {
      dictionaries.set(ns, dicts)
      return () => {}
    },
    subscribe: () => () => {},
  },
  slots: {
    inject: (_name, register) => register(),
    register: (options, component) => {
      registered.push({ options, component })
      return () => {}
    },
  },
  connection: {
    rpc: {
      call: async (_endpoint, method, payload) => {
        if (method === 'openviking/tasks/repair') return { ok: true, value: repairSample }
        if (method === 'openviking/session') {
          syncCalls.push(payload?.action ?? '')
          if (payload?.action === 'status' && failStatusPoll) {
            throw new Error('The underlying connection was closed')
          }
          if (payload?.action === 'commit') {
            return { ok: true, value: { ok: true, taskId: 'demo-task-9999', sessionId: 'demo-session-0001' } }
          }
          if (payload?.action === 'sync') {
            if (syncFailure !== '') return { ok: true, value: { ok: false, error: syncFailure } }
            statusSyncPhase = 'compacting'
            return { ok: true, value: { ok: true, started: true, sync: { ...syncSample.sync, phase: 'compacting' } } }
          }
          if (payload?.action === 'task') {
            return { ok: true, value: taskSample }
          }
          return { ok: true, value: { ...syncSample, sync: { ...syncSample.sync, phase: statusSyncPhase } } }
        }
        return { ok: true, value: sample }
      },
    },
  },
  effect: (fn) => fn(),
}

// 顶栏芯片拿不到 sessionId props，只能从 uiSession.current 取；这里给一个可切换的假 binding source。
const sessionListeners = new Set()
const mainBinding = {
  value: { key: 'demo-session-0001' },
  getSnapshot() {
    return mainBinding.value
  },
  subscribe(listener) {
    sessionListeners.add(listener)
    return () => sessionListeners.delete(listener)
  },
}
ctx.uiSession = { current: mainBinding }

// 右侧栏标签注册表：插件用 sidebarRightTabs.register 注册标签类型（id / kind / title / guide）。
const rightTabs = []
ctx.sidebarRightTabs = {
  register: (definition) => {
    rightTabs.push(definition)
    return () => {}
  },
}

loaded.exports.apply(ctx)

const section = registered.find((entry) => entry.options.name === 'settings.section')
const icon = registered.find((entry) => entry.options.name === 'settings.section.icon')
console.log('registered slots:', registered.map((entry) => `${entry.options.name}#${entry.options.id ?? ''}`).join(', '))
if (!section) throw new Error('settings.section was not registered')
console.log('section options:', JSON.stringify({ id: section.options.id, order: section.options.order, locale: section.options.locale }))
console.log('section label:', section.options.label())
console.log('icon registered:', Boolean(icon), icon?.options?.id)

// 挂载页面，等一次异步取数后打印 HTML。
const container = window.document.getElementById('root')
const root = ReactDOMClient.createRoot(container)
await act(async () => {
  root.render(React.createElement(section.component, {}))
  await new Promise((resolve) => setTimeout(resolve, 300))
})

/** 点击一个按钮。 */
const clickButton = async (label) => {
  const button = Array.from(container.querySelectorAll('button')).find((node) => node.textContent === label)
  if (!button) throw new Error(`button not found: ${label}`)
  await act(async () => {
    button.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
    await new Promise((resolve) => setTimeout(resolve, 300))
  })
}

const overviewHtml = container.innerHTML
console.log('--- rendered html (first 1200 chars) ---')
console.log(overviewHtml.slice(0, 1200))
console.log('--- overview checks ---')
console.log('contains title:', overviewHtml.includes('OpenViking'))
console.log('contains demo version:', overviewHtml.includes('v0.0.0-demo'))
console.log('contains demo memory total 128:', overviewHtml.includes('128'))
console.log('server config on overview:', overviewHtml.includes('服务端配置（已脱敏）'))
console.log('server config tab removed:', !Array.from(container.querySelectorAll('button')).some((node) => node.textContent === '服务端配置'))

await clickButton('任务中心')
const html = container.innerHTML
console.log('--- task center checks ---')
console.log('task tab rendered:', html.includes('任务中心'))
console.log('task stats rendered:', html.includes('任务总数'))
console.log('status panel rendered:', html.includes('按状态'))
console.log('unresolved row rendered:', html.includes('待处理'))
console.log('type panel rendered:', html.includes('按类型'))
console.log('repair box rendered:', html.includes('一键修复') && html.includes('开始修复'))
console.log('failed task panel removed:', !html.includes('>失败任务<'))
console.log('recent task panel removed:', !html.includes('>最近任务<'))
console.log('panel order:', Array.from(container.querySelectorAll('.ov-panelTitle')).map((node) => node.textContent).join(' | '))
console.log('panel order ok:', (Array.from(container.querySelectorAll('.ov-panelTitle')).map((node) => node.textContent).join('|') === '按状态|按类型|一键修复'))
console.log('repair box is a full row:', container.querySelector('.ov-cards .ov-repairBox') === null && container.querySelector('.ov-repairBox') !== null)

await clickButton('开始修复')
const afterRepair = container.innerHTML
console.log('repair result rendered:', afterRepair.includes('修复结果'))
console.log('repair summary pill rendered:', container.querySelector('.ov-repairActions .pill') !== null)
console.log('repair retried count rendered:', afterRepair.includes('已重跑'))
console.log('repair item message rendered:', afterRepair.includes('已重新提交'))

console.log('style injected:', window.document.getElementById('openviking-settings-style') !== null)

// 顶部「同步」按钮与「同步」标签页。
const syncAction = registered.find(
  (entry) => entry.options.name === 'conversation.session.header.utilities' && entry.options.id === 'ovsync',
)
const syncView = registered.find(
  (entry) => entry.options.name === 'conversation.view' && entry.options.id === 'ovsync',
)
console.log('sync button registered:', Boolean(syncAction))
console.log('sync view registered:', Boolean(syncView))

const chipHost = window.document.createElement('div')
window.document.body.appendChild(chipHost)
const chipRoot = ReactDOMClient.createRoot(chipHost)
await act(async () => {
  chipRoot.render(React.createElement(syncAction.component, { sessionId: 'demo-session-0001' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
console.log('sync chip text:', chipHost.textContent)
console.log('sync chip tone:', /ovsync-tone-(idle|pending|running|error)/.exec(chipHost.innerHTML)?.[0] ?? 'none')
await act(async () => {
  chipHost.querySelector('button').dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
console.log('sync chip click ok:', chipHost.querySelector('button') !== null)
console.log('chip triggered sync:', syncCalls.includes('sync'))
// 芯片测试把宿主状态推进到「压缩中」，后面的用例需要一个干净的起点。
statusSyncPhase = 'idle'

const viewHost = window.document.createElement('div')
window.document.body.appendChild(viewHost)
const viewRoot = ReactDOMClient.createRoot(viewHost)
await act(async () => {
  viewRoot.render(React.createElement(syncView.component, { sessionId: 'demo-session-0001' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
console.log('sync view has submit button:', viewHost.textContent.includes('立即提交'))
console.log('sync view shows pending:', viewHost.textContent.includes('待提交'))
console.log('view includes status tabs:', ['总览', '自动记忆', '记忆', '任务中心', '组件'].every((label) => viewHost.textContent.includes(label)))
console.log('view shows memory total:', viewHost.textContent.includes('128'))
console.log('view hides composer:', /\[data-conversation-region='composer'\]/.test(document.getElementById('openviking-settings-style').textContent))
console.log('view marks body ovview-open:', document.body.classList.contains('ovview-open'))

// 手动提交 → 进度条 → 终态摘要。
const submitButton = Array.from(viewHost.querySelectorAll('button')).find((node) => node.textContent === '立即提交')
if (!submitButton) throw new Error('submit button not found in sync view')
await act(async () => {
  submitButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 250))
})
console.log('progress bar shown:', viewHost.querySelector('.ovsync-progress') !== null)
console.log('progress track shown:', viewHost.querySelector('.ovsync-progressTrack') !== null)
console.log('progress fill shown:', viewHost.querySelector('.ovsync-progressFill') !== null)
console.log('progress text running:', viewHost.textContent.includes('正在抽取'))
console.log('progress has progressbar role:', viewHost.querySelector('[role="progressbar"]') !== null)

taskSample = {
  ...taskSample,
  status: 'completed',
  stage: 'completed',
  durationSeconds: 24,
  totalTokens: 14207,
  memoriesWritten: 3,
}
await act(async () => {
  await new Promise((resolve) => setTimeout(resolve, 1900))
})
console.log('progress done text:', viewHost.textContent.includes('提交完成'))
console.log('progress done shows memories:', viewHost.textContent.includes('3 条记忆'))
console.log('progress done shows tokens:', viewHost.textContent.includes('14.2K tokens'))
console.log('progress track removed:', viewHost.querySelector('.ovsync-progressTrack') === null)

taskSample = { ...taskSample, status: 'failed', stage: 'failed', error: 'boom', cause: 'timeout' }
await act(async () => {
  await new Promise((resolve) => setTimeout(resolve, 100))
})
console.log('progress style has keyframes:', /@keyframes ovsync-progress-slide/.test(document.getElementById('openviking-settings-style').textContent))
console.log('progress style has reduced motion:', /prefers-reduced-motion/.test(document.getElementById('openviking-settings-style').textContent))

// 「压缩并同步」：按钮存在，按下走 sync 动作，页面出现压缩阶段的进度条。
console.log('sync bar has compact button:', viewHost.textContent.includes('压缩并同步'))
console.log('sync bar keeps plain submit:', viewHost.textContent.includes('立即提交'))
const compactButton = Array.from(viewHost.querySelectorAll('button')).find((node) => node.textContent === '压缩并同步')
if (!compactButton) throw new Error('compact-and-sync button not found')
console.log('compact button enabled (idle session):', !compactButton.disabled)
await act(async () => {
  compactButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 250))
})
console.log('compact action invoked:', syncCalls.includes('sync'))
console.log('sync progress shown:', viewHost.textContent.includes('正在压缩'))
console.log('compact button shows busy label:', viewHost.textContent.includes('正在压缩'))

// 回归用例 1：状态轮询失败时，芯片不能变成「同步失败」。
// 轮询失败只是「暂时拿不到状态」，和「同步失败了」是两回事。
statusSyncPhase = 'idle'
failStatusPoll = true
const flakyHost = window.document.createElement('div')
window.document.body.appendChild(flakyHost)
const flakyRoot = ReactDOMClient.createRoot(flakyHost)
await act(async () => {
  flakyRoot.render(React.createElement(syncAction.component, { sessionId: 'demo-session-0001' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
await act(async () => {
  flakyHost.querySelector('button').dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
console.log('poll failure does not show sync failed:', !flakyHost.textContent.includes('同步失败'))
failStatusPoll = false

// 回归用例 2：同步动作真的失败时，芯片要显示失败，并且把原因挂在 title 上。
statusSyncPhase = 'idle'
syncFailure = '会话正在运行（或已有压缩在跑），压缩需要空闲状态'
const failHost = window.document.createElement('div')
window.document.body.appendChild(failHost)
const failRoot = ReactDOMClient.createRoot(failHost)
await act(async () => {
  failRoot.render(React.createElement(syncAction.component, { sessionId: 'demo-session-0001' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
await act(async () => {
  failHost.querySelector('button').dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
console.log('sync failure shows failed text:', failHost.textContent.includes('同步失败'))
console.log(
  'sync failure reason in title:',
  (failHost.querySelector('button')?.getAttribute('title') ?? '').includes('压缩需要空闲状态'),
)
syncFailure = ''

// ===== 右侧栏「OpenViking」标签：类型注册 + 正文 + 标题（左侧栏不再注册入口） =====
const rightTab = rightTabs[0]
console.log(
  'right tab type registered:',
  Boolean(rightTab),
  'id=',
  rightTab?.id,
  'kind=',
  rightTab?.kind,
  'priority=',
  rightTab?.priority,
)
console.log('right tab title:', rightTab?.title?.())
console.log('right tab guide entries:', (rightTab?.guide ?? []).map((entry) => `${entry.id}:${entry.title()}`).join(', '))
console.log('right tab guide has icon:', typeof rightTab?.guide?.[0]?.icon === 'function')
const rightBody = registered.find((entry) => entry.options.name === 'sidebar.right.pane.tab')
const rightTitle = registered.find((entry) => entry.options.name === 'sidebar.right.pane.tab.title')
console.log('right tab body registered:', Boolean(rightBody), 'key=', rightBody?.options?.key)
console.log('right tab title slot registered:', Boolean(rightTitle), 'key=', rightTitle?.options?.key)
const rightHost = window.document.createElement('div')
window.document.body.appendChild(rightHost)
const rightRoot = ReactDOMClient.createRoot(rightHost)
await act(async () => {
  rightRoot.render(React.createElement(rightBody.component, { sessionId: 'demo-session-0001' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
console.log('right panel wraps ovview:', rightHost.querySelector('.ovside-panel > .ovview-root') !== null)
console.log('right panel shows sync bar:', rightHost.querySelector('.ovsync-bar') !== null && rightHost.textContent.includes('当前对话同步'))
console.log(
  'right panel includes status tabs:',
  ['总览', '自动记忆', '记忆', '任务中心', '组件'].every((label) => rightHost.textContent.includes(label)),
)
console.log(
  'left sidebar entry registered:',
  registered.some((entry) => entry.options.name === 'sidebar.panellist' && entry.options.id === 'openviking'),
)
console.log(
  'left sidebar main panel registered:',
  registered.some((entry) => entry.options.name === 'main' && entry.options.key === 'openviking'),
)
console.log(
  'left sidebar trailing entry registered:',
  registered.some((entry) => entry.options.name === 'sidebar.panellist.trailing' && entry.options.id === 'openviking'),
)
console.log('top nav chip removed:', !registered.some((entry) => entry.options.name === 'conversation.header.leading'))
console.log(
  'right tab styles injected:',
  ['.ovside-panel', '.ovside-tabTitle', '.ov-session', '.ov-sessionRows', '.ovsync-chip:focus-visible'].every((selector) =>
    document.getElementById('openviking-settings-style').textContent.includes(selector),
  ),
)
console.log(
  'nav chip styles removed:',
  !document.getElementById('openviking-settings-style').textContent.includes('.ovsync-chipNav'),
)

// ===== 左侧栏「OpenViking 会话概览」：图标角标 + main 面板 =====
const navEntry = registered.find((entry) => entry.options.name === 'sidebar.panellist')
const navHost = window.document.createElement('div')
window.document.body.appendChild(navHost)
const navRoot = ReactDOMClient.createRoot(navHost)
await act(async () => {
  navRoot.render(React.createElement(navEntry.component, { size: 18, active: false }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
console.log('nav icon renders:', navHost.querySelector('.ovnav-icon') !== null)
const navSvg = navHost.querySelector('.ovnav-icon svg')
console.log(
  'nav icon uses openviking logo:',
  navSvg?.getAttribute('viewBox') === '0 0 64 64' &&
    navSvg?.querySelector('rect')?.getAttribute('fill') === '#2f6f4f',
)
console.log(
  'nav icon logo is square at slot size:',
  navSvg?.getAttribute('width') === '18' && navSvg?.getAttribute('height') === '18',
)
console.log(
  'nav icon has no overlay badge:',
  navHost.querySelector('.ovnav-badge') === null && navHost.querySelector('.ovnav-count') === null,
)
console.log(
  'nav icon styles injected:',
  ['.ovnav-icon', '.ovnav-count', '.ov-overview', '.ov-pulseHeader'].every((selector) =>
    document.getElementById('openviking-settings-style').textContent.includes(selector),
  ),
)

// 行尾待处理数：官方 sidebar.panellist.trailing 插槽
const navCountEntry = registered.find((entry) => entry.options.name === 'sidebar.panellist.trailing')
console.log(
  'nav count slot registered:',
  navCountEntry !== undefined && navCountEntry.options.id === 'openviking',
)
const countHost = window.document.createElement('div')
window.document.body.appendChild(countHost)
const countRoot = ReactDOMClient.createRoot(countHost)
await act(async () => {
  countRoot.render(React.createElement(navCountEntry.component, { wide: true }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
const navCount = countHost.querySelector('.ovnav-count')
console.log('nav count shows pending:', navCount !== null, 'text=', navCount?.textContent)
console.log('nav count equals queue pending + inProgress:', navCount?.textContent === '1')

const collapsedHost = window.document.createElement('div')
window.document.body.appendChild(collapsedHost)
const collapsedRoot = ReactDOMClient.createRoot(collapsedHost)
await act(async () => {
  collapsedRoot.render(React.createElement(navCountEntry.component, { wide: false }))
  await new Promise((resolve) => setTimeout(resolve, 100))
})
console.log('nav count hidden when collapsed:', collapsedHost.querySelector('.ovnav-count') === null)

const mainEntry = registered.find((entry) => entry.options.name === 'main')
const mainHost = window.document.createElement('div')
window.document.body.appendChild(mainHost)
const mainRoot = ReactDOMClient.createRoot(mainHost)
// 先清掉前面用例留下的对话视图类，才能判定「概览面板自己不隐藏对话框」
document.body.classList.remove('ovview-open')
await act(async () => {
  mainRoot.render(React.createElement(mainEntry.component, { sessionId: 'demo-session-0001' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
const ovPanel = mainHost.querySelector('.ov-overview')
console.log('overview panel renders:', ovPanel !== null)
console.log('overview panel title:', (ovPanel?.querySelector('.ov-title')?.textContent ?? '') !== '')
console.log('overview panel keeps composer:', !document.body.classList.contains('ovview-open'))
console.log('overview panel has session card:', ovPanel?.querySelector('[data-ov-session-card]') !== null)
console.log('overview panel has progress bar:', ovPanel?.querySelector('.ov-sessionProg') !== null)
console.log('overview panel has memory flow:', ovPanel?.querySelector('.ov-flow') !== null)
// 页头带：眉标 + 四格指标（与流水线节点同口径），对齐「编队」页的头部语言。
console.log('overview pulse header renders:', ovPanel?.querySelector('.ov-pulseHeader') !== null)
console.log('overview pulse eyebrow text:', (ovPanel?.querySelector('.ov-pulseEyebrow')?.textContent ?? '').includes('OpenViking'))
console.log('overview pulse header stats:', (ovPanel?.querySelectorAll('.ov-pulseStats > .ov-pulseStat') ?? []).length === 4)
console.log(
  'overview pulse header stat labels:',
  Array.from(ovPanel?.querySelectorAll('.ov-pulseStatLabel') ?? []).map((node) => node.textContent).join(' | ') === '会话总数 | 待处理 | 处理中 | 记忆条目',
)
console.log(
  'overview pulse header stat values:',
  Array.from(ovPanel?.querySelectorAll('.ov-pulseStatValue') ?? []).map((node) => node.textContent).join('|') === '4|0|1|128',
)
console.log('overview pulse badge shows connection:', (ovPanel?.querySelector('.ov-pulseBadge')?.textContent ?? '').includes('队列正常'))
// 卡片头/图例/画布：一条流程串起七个方块，方块之间是箭头。
console.log('overview flow card head:', ovPanel?.querySelector('.ov-flowHead .ov-flowTitle') !== null && ovPanel?.querySelector('.ov-flowSubtitle') !== null)
console.log('overview flow legend items:', (ovPanel?.querySelectorAll('.ov-flowLegend .ov-flowLegendItem') ?? []).length === 4)
const overviewBoxes = Array.from(ovPanel?.querySelectorAll('.ov-flowCanvas .ov-flowTrack > .ov-flowBox') ?? [])
console.log('overview flow boxes counted:', overviewBoxes.length === 7)
console.log(
  'overview flow box keys:',
  overviewBoxes.map((node) => node.getAttribute('data-key')).join('|') === 'sessions|pending|running|extract|embed|write|memories',
)
console.log(
  'overview flow box labels:',
  overviewBoxes.map((node) => node.querySelector('.ov-flowBoxLabel')?.textContent).join(' | ') ===
    '会话总数 | 待处理 | 处理中 | LLM 提取 | 向量嵌入 | 写入索引 | 记忆条目',
)
console.log(
  'overview flow box values:',
  overviewBoxes.map((node) => node.querySelector('.ov-flowBoxValue')?.textContent).join('|') === '4|0|1|等待|等待|等待|128',
)
console.log('overview flow arrows counted:', (ovPanel?.querySelectorAll('.ov-flowCanvas .ov-flowArrow') ?? []).length === 6)
console.log('overview flow busy marker:', ovPanel?.querySelector('.ov-flow')?.getAttribute('data-ov-flow') === 'busy')

// ===== 记忆流水线：处理中到底在做什么（stage → 三步）=====
async function renderOverview(syncOverride, queueOverride) {
  Object.assign(syncSample, syncOverride)
  if (queueOverride !== undefined) Object.assign(sample.queue, queueOverride)
  const host = window.document.createElement('div')
  window.document.body.appendChild(host)
  const root = ReactDOMClient.createRoot(host)
  await act(async () => {
    root.render(React.createElement(mainEntry.component, { sessionId: 'demo-session-0001' }))
    await new Promise((resolve) => setTimeout(resolve, 300))
  })
  const boxes = Array.from(host.querySelectorAll('.ov-flowTrack > .ov-flowBox'))
  const stepBoxes = boxes.filter((node) => node.getAttribute('data-role') === 'step')
  return {
    flow: host.querySelector('.ov-flow'),
    html: host.querySelector('.ov-flow')?.outerHTML ?? '',
    panel: host.querySelector('.ov-overview')?.outerHTML ?? '',
    tone: host.querySelector('.ov-flowTone')?.textContent ?? '',
    boxKeys: boxes.map((node) => node.getAttribute('data-key')),
    boxValues: boxes.map((node) => node.querySelector('.ov-flowBoxValue')?.textContent ?? ''),
    arrowCount: host.querySelectorAll('.ov-flowTrack > .ov-flowArrow').length,
    stepStates: stepBoxes.map((node) => node.getAttribute('data-state')),
    activeStepIndex: stepBoxes.findIndex((node) => node.getAttribute('data-state') === 'active'),
    stepTexts: stepBoxes.map((node) => node.querySelector('.ov-flowBoxValue')?.textContent ?? ''),
    busyNode: host.querySelector('.ov-flowBox[data-active="true"]') !== null,
    meta: host.querySelector('.ov-flowMeta')?.textContent ?? '',
  }
}

const idleFlow = await renderOverview({ runningTask: null }, { inProgress: 0 })
console.log('overview flow idle marker:', idleFlow.flow?.getAttribute('data-ov-flow') === 'idle')
console.log('overview flow idle tone:', idleFlow.tone.includes('空闲'))
console.log('overview flow idle has no active box:', idleFlow.busyNode === false)
console.log('overview flow idle has no active step:', idleFlow.activeStepIndex === -1)
console.log('overview flow idle boxes:', idleFlow.boxKeys.length === 7 && idleFlow.arrowCount === 6)
console.log('overview flow idle step texts:', idleFlow.stepTexts.join('|') === '等待|等待|等待')
console.log('overview flow idle values:', idleFlow.boxValues.join('|') === '4|0|0|等待|等待|等待|128')

const extractFlow = await renderOverview(
  { runningTask: { taskId: 'abc12345-def', status: 'running', stage: 'extracting', type: 'session_commit' } },
  { inProgress: 1 },
)
console.log('overview flow extract tone:', extractFlow.tone.includes('运行中') && extractFlow.tone.includes('LLM 提取'))
console.log('overview flow extract active step:', extractFlow.activeStepIndex === 0)
console.log('overview flow extract other steps waiting:', extractFlow.stepStates[1] === 'waiting' && extractFlow.stepStates[2] === 'waiting')
console.log('overview flow extract step texts:', extractFlow.stepTexts.join('|') === '进行中|等待|等待')
console.log('overview flow busy running box marked:', extractFlow.busyNode === true)
console.log('overview flow shows task type:', extractFlow.meta.includes('session_commit'))
console.log('overview flow styles injected:', ['.ov-flow {', '.ov-flowTrack', '.ov-flowBox', '.ov-flowBox[data-state=\'active\']', '.ov-flowArrow', '.ov-flowBoxDot', 'ov-flow-breathe', 'ov-flow-pulse', '@media (prefers-reduced-motion', '@media (max-width: 620px)', '.ov-pulseHeader', '.ov-pulseBeacon', '.ov-flowCanvas', '.ov-flowLegend', '.ov-flowChip', '.ov-flowBox[data-key=\'running\']'].every((needle) =>
  document.getElementById('openviking-settings-style').textContent.includes(needle),
))

const embedFlow = await renderOverview(
  { runningTask: { taskId: 'abc12345-def', status: 'running', stage: 'embedding', type: 'content_write' } },
  { inProgress: 1 },
)
console.log('overview flow embed tone:', embedFlow.tone.includes('向量嵌入'))
console.log('overview flow embed marks first two steps:', embedFlow.stepStates[0] === 'done' && embedFlow.activeStepIndex === 1)
console.log('overview flow embed step texts:', embedFlow.stepTexts.join('|') === '完成|进行中|等待')

const writeFlow = await renderOverview(
  { runningTask: { taskId: 'abc12345-def', status: 'running', stage: 'semantic', type: 'content_write' } },
  { inProgress: 1 },
)
console.log('overview flow write tone:', writeFlow.tone.includes('语义索引'))
console.log('overview flow write marks active step:', writeFlow.activeStepIndex === 2)
console.log('overview flow write step texts:', writeFlow.stepTexts.join('|') === '完成|完成|进行中')

const unknownFlow = await renderOverview(
  { runningTask: { taskId: 'abc12345-def', status: 'running', stage: 'weird_stage', type: 'content_write' } },
  { inProgress: 1 },
)
console.log('overview flow passes unknown stage through:', unknownFlow.tone.includes('weird_stage'))
console.log('overview flow unknown stage has no lit step:', unknownFlow.activeStepIndex === -1)

const queuedFlow = await renderOverview({ runningTask: null }, { inProgress: 3 })
console.log('overview flow falls back to unknown when queue busy:', queuedFlow.tone.includes('未知步骤'))
console.log('overview flow queue busy keeps no lit step:', queuedFlow.activeStepIndex === -1)
console.log('overview flow queue busy leaves all waiting:', queuedFlow.stepTexts.join('|') === '等待|等待|等待')

Object.assign(syncSample, { runningTask: null })
Object.assign(sample.queue, { inProgress: 1 })

// ===== 第一页（总览）顶部的「当前会话」状态卡 =====
const sessionCard = rightHost.querySelector('[data-ov-session-card]')
console.log('session card on first page:', sessionCard !== null)
console.log('session card shows session id:', (sessionCard?.textContent ?? '').includes('demo-session-0001'))
console.log('session card shows pending tokens:', (sessionCard?.textContent ?? '').includes('12.5K'))
console.log(
  'session card rows:',
  Array.from(sessionCard?.querySelectorAll('.ov-sessionKey') ?? []).map((node) => node.textContent).join(' | '),
)

// ===== 状态卡里的进度条：确定态按「待提交 / 阈值」给百分比，执行中转不确定动画 =====
const sessionProg = sessionCard?.querySelector('.ov-sessionProg')
const sessionProgTrack = sessionCard?.querySelector('.ov-sessionProgTrack')
const sessionProgFill = sessionCard?.querySelector('.ov-sessionProgFill')
console.log('session card progress bar:', sessionProg !== null && sessionProg !== undefined)
console.log('session progress mode (ratio):', sessionProg?.getAttribute('data-ov-prog') === 'ratio')
console.log('session progress percent text:', (sessionProg?.textContent ?? '').includes('31%'))
console.log(
  'session progress fill width follows percent:',
  (sessionProgFill?.getAttribute('style') ?? '').includes('31%'),
)
console.log(
  'session progress exposes aria value:',
  sessionProgTrack?.getAttribute('aria-valuenow') === '31' && sessionProgTrack?.getAttribute('aria-valuemax') === '100',
)
console.log(
  'session progress styles injected:',
  ['.ov-sessionProg', '.ov-sessionProgTrack', '.ov-sessionProgFill', 'ov-session-prog-slide'].every((selector) =>
    document.getElementById('openviking-settings-style').textContent.includes(selector),
  ),
)
// 执行中：没有可信百分比，走不确定动画（role=progressbar + data-ov-prog=run）。
const savedSyncPhase = statusSyncPhase
statusSyncPhase = 'compacting'
const progRunHost = window.document.createElement('div')
window.document.body.appendChild(progRunHost)
const progRunRoot = ReactDOMClient.createRoot(progRunHost)
await act(async () => {
  progRunRoot.render(React.createElement(rightBody.component, { sessionId: 'demo-session-0001' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
const progRun = progRunHost.querySelector('.ov-sessionProg')
console.log('session progress mode (run):', progRun?.getAttribute('data-ov-prog') === 'run')
console.log(
  'session progress indeterminate has progressbar role:',
  progRun?.querySelector('.ov-sessionProgTrack')?.getAttribute('role') === 'progressbar',
)
console.log('session progress run hides percent:', !(progRun?.textContent ?? '').includes('%'))
Object.assign(syncSample, { sync: { ...syncSample.sync, phase: savedSyncPhase } })
statusSyncPhase = savedSyncPhase

// ===== 总览页审美：对齐 dsh-context / 官方插件设计语言（无渐变、无 logo、固定列数、容器查询） =====
const ovCss = document.getElementById('openviking-settings-style').textContent
const overview = rightHost.querySelector('.ov-stack')
console.log('overview hero renders:', overview?.querySelector('.ov-hero') !== null)
console.log('overview hero drops logo block:', overview?.querySelector('.ov-logo') === null)
console.log('overview hero drops eyebrow:', overview?.querySelector('.ov-eyebrow') === null)
console.log('overview stats are 4 tiles:', (overview?.querySelectorAll('.ov-stats > .ov-stat') ?? []).length === 4)
console.log(
  'overview card titles use secondary label:',
  ovCss.includes('.ov-cardTitle') && /\.ov-cardTitle\s*\{[^}]*font-weight:\s*600/.test(ovCss),
)
console.log(
  'overview hero is flat (no gradient):',
  /\.ov-hero\s*\{[^}]*background:\s*var\(--dsw-alias-bg-layer-1\)/.test(ovCss) && !/\.ov-hero\s*\{[^}]*gradient/.test(ovCss),
)
console.log(
  'overview uses fixed grid columns:',
  /\.ov-stats\s*\{[^}]*grid-template-columns:\s*repeat\(4,/.test(ovCss) &&
    /\.ov-cards\s*\{[^}]*grid-template-columns:\s*repeat\(2,/.test(ovCss),
)
console.log(
  'overview adapts via container queries:',
  ovCss.includes('@container ov-stack (width <= 700px)') && ovCss.includes('@container ov-stack (width <= 560px)'),
)
console.log(
  'overview link buttons are pill shaped:',
  /\.ov-linkButton\s*\{[^}]*border-radius:\s*999px/.test(ovCss),
)
console.log(
  'overview interactive elements expose focus ring:',
  ovCss.includes('.ov-linkButton:focus-visible') && ovCss.includes('--dsw-focus-ring-width'),
)
console.log(
  'session card is a standalone card:',
  /\.ov-session\s*\{[^}]*border-radius:\s*var\(--dsw-radius-md,\s*12px\)/.test(ovCss) &&
    /\.ov-session\s*\{[^}]*border-left:\s*3px solid/.test(ovCss) &&
    /\.ov-session\s*\{[^}]*background:\s*var\(--dsw-alias-bg-layer-1\)/.test(ovCss),
)
console.log(
  'session card lifts above sync bar (light theme):',
  ovCss.includes('body:not([data-ds-dark-theme]) .ov-session'),
)

// ===== 回归：宿主自报的失败原因要进 title；动作失败不能显示「已同步」；状态卡要显示失败原因 =====
const stateFailHost = window.document.createElement('div')
window.document.body.appendChild(stateFailHost)
const stateFailRoot = ReactDOMClient.createRoot(stateFailHost)
const savedSyncSample = { ...syncSample }
Object.assign(syncSample, { ok: false, error: '会话找不到对应的 OpenViking 会话', lastTask: { status: 'failed', error: 'Error: 抽取超时' } })
await act(async () => {
  stateFailRoot.render(React.createElement(syncAction.component, { sessionId: 'demo-session-0001' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
const stateFailButton = stateFailHost.querySelector('button')
console.log('state failure shows failed text:', stateFailHost.textContent.includes('同步失败'))
console.log('state failure reason in title:', (stateFailButton?.getAttribute('title') ?? '').includes('抽取超时'))
Object.assign(syncSample, savedSyncSample)
await act(async () => {
  stateFailRoot.render(React.createElement(syncAction.component, { sessionId: 'demo-session-0001' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
// 动作失败：mock 让 sync 返回 ok:false，芯片文案不能是「已同步」。
syncFailure = '会话正在运行（或已有压缩在跑），压缩需要空闲状态'
const actionFailHost = window.document.createElement('div')
window.document.body.appendChild(actionFailHost)
const actionFailRoot = ReactDOMClient.createRoot(actionFailHost)
await act(async () => {
  actionFailRoot.render(React.createElement(syncAction.component, { sessionId: 'demo-session-0001' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
await act(async () => {
  actionFailHost.querySelector('button').dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
console.log('action failure never shows synced text:', !actionFailHost.textContent.includes('已同步'))
console.log('action failure shows failed text:', actionFailHost.textContent.includes('同步失败'))
syncFailure = ''
// 状态卡在失败态要显示原因（复用同一份 useOvSync 状态，不额外发请求）。
Object.assign(syncSample, { ok: false, error: '会话找不到对应的 OpenViking 会话', lastTask: { status: 'failed', error: 'Error: 抽取超时' } })
const cardFailHost = window.document.createElement('div')
window.document.body.appendChild(cardFailHost)
const cardFailRoot = ReactDOMClient.createRoot(cardFailHost)
await act(async () => {
  cardFailRoot.render(React.createElement(rightBody.component, { sessionId: 'demo-session-0001' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
const cardFail = cardFailHost.querySelector('[data-ov-session-card]')
console.log('session card shows failure tone:', cardFail?.classList.contains('ovsync-tone-error') === true)
console.log('session card shows failure reason:', (cardFail?.textContent ?? '').includes('抽取超时'))
Object.assign(syncSample, savedSyncSample)

// 右侧栏是「并排看状态」：不能给 body 打 ovview-open（那会把对话框输入区藏掉）。
document.body.classList.remove('ovview-open')
const embedHost = window.document.createElement('div')
window.document.body.appendChild(embedHost)
const embedRoot = ReactDOMClient.createRoot(embedHost)
await act(async () => {
  embedRoot.render(React.createElement(rightBody.component, { sessionId: 'demo-session-0001' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
})
console.log('right panel keeps composer:', !document.body.classList.contains('ovview-open'))

// ===== 可选：导出「记忆流水线」的三态对照页，供无头浏览器截图做视觉验收 =====
// 用法：OV_DUMP_PREVIEW=<输出 html 路径> node tools/render-check.mjs
// 说明：外壳的设计令牌（--dsw-alias-*）不在插件里，预览页用近似值补上；
// 它只用于看布局、动效与状态表达，颜色以真实 GUI 为准。
if (process.env.OV_DUMP_PREVIEW) {
  const previewCss = document.getElementById('openviking-settings-style').textContent
  const previewStates = [
    ['空闲', { runningTask: null }, { inProgress: 0, pending: 12 }],
    ['LLM 提取', { runningTask: { taskId: 'abc12345-def', status: 'running', stage: 'extracting', type: 'session_commit' } }, { inProgress: 1, pending: 12 }],
    ['向量嵌入', { runningTask: { taskId: 'abc12345-def', status: 'running', stage: 'embedding', type: 'content_write' } }, { inProgress: 1, pending: 12 }],
    ['写入索引', { runningTask: { taskId: 'abc12345-def', status: 'running', stage: 'semantic', type: 'content_write' } }, { inProgress: 1, pending: 12 }],
  ]
  const previewHtmls = []
  for (const [, syncOverride, queueOverride] of previewStates) {
    previewHtmls.push((await renderOverview(syncOverride, queueOverride)).panel)
  }
  const previewSections = previewStates.map(([label], index) => `<section><h2>${label}</h2><div class="panel">${previewHtmls[index]}</div></section>`)
  const tokens = `
    :root {
      --dsw-alias-bg-layer-1: #ffffff;
      --dsw-alias-bg-layer-2: #f6f8fa;
      --dsw-alias-border-l1: #e4e8ec;
      --dsw-alias-border-l2: #d1d9e0;
      --dsw-alias-border-l3: #8c959f;
      --dsw-alias-label-primary: #1f2328;
      --dsw-alias-label-secondary: #59636e;
      --dsw-alias-label-tertiary: #818b98;
      --dsw-alias-brand-primary-new-colorprimary-new-color: #0969da;
      --dsw-alias-state-success-primary: #1a7f37;
      --dsw-alias-state-business-primary: #8b5cf6;
      --dsw-alias-state-warn-primary: #bf8700;
      --dsw-radius-sm: 8px;
      --dsw-radius-md: 12px;
      --ds-ease-in-out: cubic-bezier(.4, 0, .2, 1);
      --ds-transition-duration: .2s;
      font-family: system-ui, -apple-system, 'Segoe UI', 'Microsoft YaHei', sans-serif;
    }
    .dark {
      --dsw-alias-bg-layer-1: #161b22;
      --dsw-alias-bg-layer-2: #21262d;
      --dsw-alias-border-l1: #30363d;
      --dsw-alias-border-l2: #3d444d;
      --dsw-alias-border-l3: #6e7681;
      --dsw-alias-label-primary: #e6edf3;
      --dsw-alias-label-secondary: #9aa4af;
      --dsw-alias-label-tertiary: #7d8590;
      --dsw-alias-brand-primary-new-colorprimary-new-color: #4493f8;
      --dsw-alias-state-success-primary: #3fb950;
      --dsw-alias-state-business-primary: #a78bfa;
      --dsw-alias-state-warn-primary: #d29922;
    }
    body { margin: 0; background: #eef1f4; color: var(--dsw-alias-label-primary); }
    main { display: flex; flex-direction: column; gap: 18px; padding: 20px; width: min(1240px, 100vw); box-sizing: border-box; }
    h2 { margin: 0 0 6px; font-size: 13px; font-weight: 600; color: #4a5560; }
    .panel { width: 100%; padding: 16px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; box-sizing: border-box; }
    .narrow { width: 380px; max-width: 100%; }
    .narrow .panel { width: 100%; }
  `
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>OpenViking 记忆流水线 · 视觉验收</title>
<style>${tokens}</style>
<style id="openviking-settings-style">${previewCss}</style>
</head>
<body><main>${previewSections.join('')}<section class="narrow"><h2>窄屏（380px，空闲）</h2><div class="panel">${previewHtmls[0]}</div></section><section class="dark"><h2>暗色主题（LLM 提取）</h2><div class="panel">${previewHtmls[1]}</div></section></main></body>
</html>`
  await writeFile(process.env.OV_DUMP_PREVIEW, html, 'utf8')
  console.log('preview written:', process.env.OV_DUMP_PREVIEW)
}

// 同步组件会挂 10 秒轮询定时器，自检脚本到这里就可以退出了。
process.exit(0)