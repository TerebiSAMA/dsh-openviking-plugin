/**
 * render-check 的断言集合。
 *
 * `legacy *` 是旧 951 行 console-only 脚本的迁移：每条原来打印布尔值的地方都换成
 * assert，标签保留；host 假 ctx 换成 harness。P0–P5 是新信息架构的契约，Task 7+
 * 逐步转绿。
 */

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { click, flush, loadPlugin, mountComponent, renderSlot, wait } from './harness.mjs'
import { makeStatus, session as sessionFixture, status as statusFixture } from './fixtures.mjs'

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
/** OpenViking 官方 LOGO（mark E，PR #5743）三档光学路径（100×100 网格）。 */
const OV_MARK_MICRO = 'M19 84H31L70 16.45H65.5ZM37 84 76 16.45V84Z'
const OV_MARK_SMALL = 'M20.5 84H31L70 16.45H67ZM37 84 76 16.45V84Z'
const OV_MARK_MASTER = 'M22 84H31L70 16.45H68.5ZM37 84 76 16.45V84Z'

/** 取元素文本。 */
const textOf = (node) => node?.textContent ?? ''

/** 按完全匹配的按钮文字找按钮。 */
function buttonByText(root, label) {
  return Array.from(root.querySelectorAll('button')).find((node) => node.textContent === label)
}

/**
 * 点一个按钮并等待状态落地。
 * @param {object} env - 当前环境。
 * @param {HTMLElement} root - 查询根。
 * @param {string} label - 按钮文字。
 * @param {number} wait - 额外等待毫秒数。
 */
async function clickText(env, root, label, delay = 50) {
  const button = buttonByText(root, label)
  assert.ok(button, `button not found: ${label}`)
  click(env, button)
  if (delay > 0) await wait(env, delay)
  await flush(env)
  return button
}

/** 断言选择器存在，失败信息带 label 与 selector。 */
function requireElement(root, selector, label) {
  const node = root.querySelector(selector)
  assert.ok(node, `${label}: missing selector ${selector}`)
  return node
}

/** 挂 slot、等异步取数。 */
async function renderSlotSettled(env, slotName, props = {}, delay = 0) {
  const view = renderSlot(env, slotName, props)
  if (delay > 0) await wait(env, delay)
  await flush(env)
  return view
}

/** 挂组件、等异步取数。 */
async function renderComponentSettled(env, component, props = {}, delay = 0) {
  const view = mountComponent(env, component, props)
  if (delay > 0) await wait(env, delay)
  await flush(env)
  return view
}

/** 查已注册的 slot。 */
function findSlot(env, name, id) {
  return env.registered.find((item) => item.name === name && (id === undefined || item.id === id))
}

export const checks = {
  async 'legacy plugin metadata and section registration'(env) {
    const exports = await loadPlugin(env)
    assert.equal(env.module.id, '@openviking/dsh-openviking-settings', 'bundle id changed')
    assert.ok(Array.isArray(exports.inject), 'exports.inject is not an array')
    assert.ok(exports.inject.includes('uiSession'), 'inject declares uiSession')
    assert.ok(exports.inject.includes('sidebarRightTabs'), 'inject declares sidebarRightTabs')

    const section = findSlot(env, 'settings.section')
    assert.ok(section, 'settings.section was not registered')
    assert.equal(section.id, 'openviking', 'settings.section id changed')
    assert.equal(section.order, 60, 'settings.section order changed')
    assert.equal(section.locale, 'settings.openviking', 'settings.section locale changed')
    assert.equal(typeof section.label, 'function', 'settings.section label missing')
    assert.ok(textOf({ textContent: section.label() }).length > 0, 'settings.section label is empty')

    const icon = findSlot(env, 'settings.section.icon')
    assert.ok(icon, 'settings.section.icon was not registered')
    assert.equal(icon.id, 'openviking', 'settings.section.icon id changed')

    const names = new Set(env.registered.map((item) => item.name))
    assert.ok(names.has('sidebar.right.pane.tab'), 'right tab body registered')
    assert.ok(names.has('sidebar.right.pane.tab.title'), 'right tab title registered')
    assert.ok(names.has('main'), 'main panel registered')
    assert.ok(names.has('sidebar.panellist'), 'left sidebar icon registered')
    assert.ok(names.has('sidebar.panellist.trailing'), 'left sidebar count registered')
  },

  async 'legacy settings page, read-only config and diagnostics'(env) {
    await loadPlugin(env)
    assert.ok(findSlot(env, 'settings.section')?.component, 'settings section component registered')
    assert.ok(findSlot(env, 'settings.section.icon'), 'settings section icon registered')

    const view = await renderSlotSettled(env, 'settings.section', {})
    const container = view.container
    const page = requireElement(container, '[data-ov-panel="settings"]', 'legacy settings panel')
    const text = textOf(page)

    assert.ok(text.includes('设置'), 'settings title rendered')
    assert.ok(text.includes('只读'), 'read-only note rendered')
    assert.ok(text.includes('连接'), 'connection block rendered')
    assert.ok(text.includes('测试连接'), 'test connection action rendered')
    assert.ok(page.querySelector('[data-ov-server-config]') !== null, 'server config rendered')
    assert.ok(text.includes('v0.0.0-demo'), 'server version rendered')
    assert.ok(text.includes('组件') && text.includes('队列'), 'diagnostics rendered')
    assert.ok(text.includes('日志'), 'logs section rendered')

    assert.equal(page.querySelector('[role="tablist"]'), null, 'six task-center tabs removed')
    assert.ok(
      !Array.from(container.querySelectorAll('button')).some((node) => node.textContent === '任务中心'),
      'task center tab removed',
    )
    assert.ok(!text.includes('一键修复') && !text.includes('开始修复'), 'repair box left the settings page')
    assert.ok(env.document.getElementById('openviking-settings-style') !== null, 'style injected')
  },

  async 'legacy sync chip and conversation view lifecycle'(env) {
    env.fixtures.session = { ...env.fixtures.session, runningTask: null }
    env.rpcHandler = async (endpoint, method, payload) => {
      assert.equal(endpoint, '/api', `unexpected rpc endpoint ${endpoint}`)
      if (method === 'openviking/status') return { ok: true, value: env.fixtures.status }
      if (method === 'openviking/tasks/repair') return { ok: true, value: env.fixtures.repair }
      if (method === 'openviking/session') {
        const action = payload?.action ?? 'status'
        if (action === 'sync' || action === 'commit') throw new Error(`header chip must stay read-only: ${action}`)
        if (action === 'diag') return { ok: true, value: { ok: true } }
        return { ok: true, value: { ...env.fixtures.session, runningTask: null } }
      }
      throw new Error(`unexpected rpc: ${method} (${endpoint})`)
    }

    await loadPlugin(env)
    const syncAction = findSlot(env, 'conversation.session.header.utilities', 'ovsync')
    assert.ok(syncAction?.component, 'top chip registered')
    // 顶部标签行不再注册「同步」页：会话内的记忆操作 = 顶栏只读芯片 + 右侧栏面板。
    assert.equal(findSlot(env, 'conversation.view', 'ovsync'), undefined, 'conversation.view removed')

    const chip = await renderComponentSettled(env, syncAction.component, { sessionId: 'demo-session-0001' }, 50)
    const chipButton = chip.container.querySelector('[data-ov-top-chip="openviking"]')
    assert.ok(chipButton, 'top chip rendered')
    assert.equal(chipButton.querySelector('[role="progressbar"]'), null, 'top chip embeds no progress bar')
    assert.match(chip.container.innerHTML, /ov-topChip-tone-(idle|pending|running|error)/, 'top chip tone')
    click(env, chipButton)
    await wait(env, 150)
    await flush(env)
    assert.deepEqual(env.sidebarCalls, [{ method: 'openTab', kind: 'openviking' }], 'chip click opens the right tab')
    assert.equal(
      env.rpcCalls.some((call) => call.method === 'openviking/session' && ['sync', 'commit'].includes(call.payload?.action)),
      false,
      'chip click stays read-only',
    )
    assert.deepEqual(env.layoutCalls, [], 'chip does not drive ctx.layout')
    assert.equal(env.document.body.classList.contains('ovview-open'), false, 'chip keeps the composer')
    chip.unmount()

    // 达到阈值时芯片转成待提交状态（仍然只读）。
    env.fixtures.session = { ...env.fixtures.session, pendingTokens: 40000 }
    const pending = await renderComponentSettled(env, syncAction.component, { sessionId: 'demo-session-0001' }, 100)
    assert.match(pending.container.innerHTML, /ov-topChip-tone-pending/, 'top chip shows pending tone at threshold')
    assert.ok(textOf(pending.container).includes('待提交'), 'top chip shows pending text')
    pending.unmount()
    env.fixtures.session = { ...env.fixtures.session, pendingTokens: 12480 }
  },

  async 'legacy right tab, left sidebar entries and nav icon'(env) {
    await loadPlugin(env)
    const rightTab = env.rightTabs[0]
    assert.ok(rightTab, 'right tab type registered')
    assert.equal(rightTab.id, 'openviking', 'right tab id')
    assert.equal(rightTab.kind, 'openviking', 'right tab kind')
    assert.equal(rightTab.priority, 'builtin', 'right tab priority')
    assert.ok(rightTab.title?.(), 'right tab title')
    assert.equal((rightTab.guide ?? []).length, 1, 'right tab guide entries')
    assert.ok(rightTab.guide?.[0]?.id && rightTab.guide?.[0]?.title(), 'right tab guide entry shape')
    assert.equal(typeof rightTab.guide?.[0]?.icon, 'function', 'right tab guide has icon')

    const rightBody = findSlot(env, 'sidebar.right.pane.tab')
    const rightTitle = findSlot(env, 'sidebar.right.pane.tab.title')
    assert.ok(rightBody, 'right tab body registered')
    assert.equal(rightBody.key, 'openviking', 'right tab body key')
    assert.ok(rightTitle, 'right tab title slot registered')
    assert.equal(rightTitle.key, 'openviking', 'right tab title key')

    const right = await renderComponentSettled(env, rightBody.component, { sessionId: 'demo-session-0001' }, 50)
    const rightHost = right.container
    const rightPanel = rightHost.querySelector('[data-ov-panel="session"]')
    assert.ok(rightPanel !== null, 'right panel is the session console')
    assert.equal(rightHost.querySelector('.ovview-root'), null, 'right panel no longer wraps the full ovview')
    assert.equal(rightPanel?.getAttribute('data-ov-width'), 'narrow', 'right panel is narrow')
    assert.ok(textOf(rightPanel).includes('当前会话'), 'right panel shows its title')
    assert.ok(
      ['总览', '自动记忆', '记忆', '任务中心', '组件'].every((label) => !textOf(rightHost).includes(label)),
      'right panel no longer carries status tabs',
    )
    assert.ok(rightPanel?.querySelector('[data-ov-meter="ratio"]') !== null, 'right panel meters pending tokens')
    assert.ok(
      env.registered.some((item) => item.name === 'sidebar.panellist' && item.id === 'openviking'),
      'left sidebar entry registered',
    )
    assert.ok(
      env.registered.some((item) => item.name === 'main' && item.key === 'openviking'),
      'left sidebar main panel registered',
    )
    assert.ok(
      env.registered.some((item) => item.name === 'sidebar.panellist.trailing' && item.id === 'openviking'),
      'left sidebar trailing entry registered',
    )
    assert.ok(
      !env.registered.some((item) => item.name === 'conversation.header.leading'),
      'top nav chip removed',
    )
    const styleText = env.document.getElementById('openviking-settings-style').textContent
    assert.ok(
      ['.ovside-panel', '.ovside-tabTitle', '.ov-sessionPanel', '.ov-sessionMini', '.ov-sessionMeta', '.ovnav-count'].every(
        (selector) => styleText.includes(selector),
      ),
      'right tab styles injected',
    )
    assert.ok(!styleText.includes('.ovsync-'), 'legacy ovsync styles removed')
    assert.ok(!styleText.includes('.ovview-root'), 'legacy ovview styles removed')

    const navEntry = findSlot(env, 'sidebar.panellist')
    assert.ok(navEntry?.component, 'nav icon slot missing')
    const nav = await renderComponentSettled(env, navEntry.component, { size: 18, active: false }, 50)
    assert.ok(nav.container.querySelector('.ovnav-icon') !== null, 'nav icon renders')
    const navSvg = nav.container.querySelector('.ovnav-icon svg')
    assert.ok(
      navSvg?.getAttribute('viewBox') === '0 0 100 100' &&
        navSvg?.getAttribute('fill') === 'currentColor' &&
        navSvg?.querySelector('rect') === null &&
        navSvg?.querySelector('path')?.getAttribute('d') === OV_MARK_MICRO,
      'nav icon uses official openviking logo',
    )
    assert.ok(
      navSvg?.getAttribute('width') === '18' && navSvg?.getAttribute('height') === '18',
      'nav icon logo is square at slot size',
    )
    assert.ok(
      nav.container.querySelector('.ovnav-badge') === null && nav.container.querySelector('.ovnav-count') === null,
      'nav icon has no overlay badge',
    )
    assert.ok(
      ['.ovnav-icon', '.ovnav-count', '.ov-overview', '.ov-pulseHeader'].every((selector) => styleText.includes(selector)),
      'nav icon styles injected',
    )

    const navCountEntry = findSlot(env, 'sidebar.panellist.trailing')
    assert.ok(navCountEntry && navCountEntry.id === 'openviking', 'nav count slot registered')
    const count = await renderComponentSettled(env, navCountEntry.component, { wide: true }, 50)
    const navCount = count.container.querySelector('.ovnav-count')
    assert.ok(navCount !== null, 'nav count shows unresolved failures')
    assert.equal(
      navCount?.textContent,
      String(env.fixtures.status.tasks.counts.unresolved),
      'nav count equals unresolved failures, not recorded history',
    )
    assert.ok(navCount?.getAttribute('title')?.includes('待处理的失败任务'), 'nav count title explains unresolved failures')

    const collapsed = await renderComponentSettled(env, navCountEntry.component, { wide: false }, 50)
    assert.equal(collapsed.container.querySelector('.ovnav-count'), null, 'nav count hidden when collapsed')
  },

  async 'legacy global panel structure and KPI'(env) {
    env.fixtures.session = { ...env.fixtures.session, runningTask: null }
    await loadPlugin(env)
    env.uiSession.current = 'demo-session-0001'
    const main = findSlot(env, 'main')
    assert.ok(main?.component, 'main panel slot missing')
    env.document.body.classList.remove('ovview-open')
    const view = await renderComponentSettled(env, main.component, { sessionId: 'demo-session-0001' }, 50)
    const page = view.container.querySelector('[data-ov-panel="global"]')
    assert.ok(page !== null, 'global panel renders')
    assert.ok(page?.classList.contains('ov-global'), 'global panel keeps the ov-global shell')
    assert.equal(page?.getAttribute('data-ov-width'), 'wide', 'global panel is wide')
    assert.ok(textOf(page?.querySelector('[data-ov-global-title]')).includes('OpenViking'), 'global panel title')
    assert.equal(env.document.body.classList.contains('ovview-open'), false, 'global panel keeps composer')
    assert.deepEqual(
      Array.from(page?.querySelectorAll('[role="tab"]') ?? []).map((node) => node.getAttribute('data-tab')),
      ['overview', 'capture', 'memory', 'tasks', 'components', 'studio'],
      'global panel tabs',
    )
    const kpi = page?.querySelector('[data-ov-global-kpi]')
    assert.ok(kpi !== null, 'global panel has KPI strip')
    const kpiCards = Array.from(kpi?.querySelectorAll('.ov-kpi') ?? [])
    assert.equal(kpiCards.length, 5, 'global KPI has five metrics')
    assert.equal(
      kpiCards.map((node) => node.getAttribute('data-key')).join('|'),
      'sessions|pending|running|memories|unresolved',
      'global KPI metric keys',
    )
    assert.equal(
      kpiCards.map((node) => node.querySelector('.ov-kpiLabel')?.textContent).join(' | '),
      '会话总数 | 待处理 | 处理中 | 记忆条目 | 待处理失败',
      'global KPI metric labels',
    )
    assert.equal(
      kpiCards.map((node) => node.querySelector('.ov-kpiValue')?.textContent).join('|'),
      [
        env.fixtures.status.sessions.total,
        env.fixtures.status.queue.pending,
        env.fixtures.status.queue.inProgress,
        env.fixtures.status.memories.total,
        env.fixtures.status.tasks.counts.unresolved,
      ].join('|'),
      'global KPI metric values',
    )
    assert.ok(
      textOf(page?.querySelector('.ov-pulseBadge')).includes('队列正常'),
      'global panel badge shows connection',
    )
    const mini = page?.querySelector('[data-ov-session-mini]')
    assert.ok(mini !== null, 'global panel has session mini card')
    assert.ok(textOf(mini).includes('demo-session-0001'), 'global session mini shows the session id')
    assert.equal(mini?.getAttribute('data-ov-session-id'), 'demo-session-0001', 'global session mini exposes its session id')
    assert.equal(
      mini?.querySelector('[data-ov-meter]')?.getAttribute('data-compact'),
      'true',
      'global session mini meter is compact',
    )
    assert.equal(
      mini?.querySelector('[data-ov-stage-trail="openviking"]')?.getAttribute('data-compact'),
      'true',
      'global session mini stage trail is compact',
    )
    assert.ok(mini?.querySelector('[data-ov-action="open-right"]') !== null, 'global session mini has open-right action')
    assert.ok(
      page?.querySelector('[data-ov-global-view] .ov-stack') !== null,
      'global panel renders the selected status tab',
    )
    assert.ok(
      page?.querySelector('.ov-flowHead .ov-flowTitle') !== null && page?.querySelector('.ov-flowSubtitle') !== null,
      'global flow card head',
    )
    assert.equal(page?.querySelectorAll('.ov-flowLegend .ov-flowLegendItem').length, 4, 'global flow legend items')
    const boxes = Array.from(page?.querySelectorAll('.ov-flowCanvas .ov-flowTrack > .ov-flowBox') ?? [])
    assert.equal(boxes.length, 7, 'global flow boxes counted')
    assert.equal(
      boxes.map((node) => node.getAttribute('data-key')).join('|'),
      'sessions|pending|running|extract|embed|write|memories',
      'global flow box keys',
    )
    assert.equal(
      boxes.map((node) => node.querySelector('.ov-flowBoxLabel')?.textContent).join(' | '),
      '会话总数 | 待处理 | 处理中 | LLM 提取 | 向量嵌入 | 写入索引 | 记忆条目',
      'global flow box labels',
    )
    assert.equal(
      boxes.map((node) => node.querySelector('.ov-flowBoxValue')?.textContent).join('|'),
      `4|${env.fixtures.status.queue.pending}|${env.fixtures.status.queue.inProgress}|等待|等待|等待|128`,
      'global flow box values',
    )
    assert.equal(page?.querySelectorAll('.ov-flowCanvas .ov-flowArrow').length, 6, 'global flow arrows counted')
    assert.equal(page?.querySelector('.ov-flow')?.getAttribute('data-ov-flow'), 'busy', 'global flow busy marker')
    assert.equal(
      page?.querySelector('button[data-ov-action="sync"], button[data-ov-action="commit"]'),
      null,
      'global panel must not own commit actions',
    )
    assert.equal(page?.querySelector('[data-ov-server-config]'), null, 'global panel must not own server config')
  },

  async 'legacy memory flow three-stage states'(env) {
    await loadPlugin(env)
    await renderSlotSettled(env, 'settings.section', {})
    const main = findSlot(env, 'main')
    assert.ok(main?.component, 'main panel slot missing')
    let view = null

    const renderOverview = async (syncOverride, queueOverride) => {
      if (view) {
        view.unmount()
        view = null
      }
      env.fixtures.session = { ...env.fixtures.session, runningTask: null, ...syncOverride }
      if (queueOverride !== undefined) env.fixtures.status.queue = { ...env.fixtures.status.queue, ...queueOverride }
      env.document.body.classList.remove('ovview-open')
      view = await renderComponentSettled(env, main.component, { sessionId: 'demo-session-0001' }, 50)
      const host = view.container
      const boxes = Array.from(host.querySelectorAll('.ov-flowTrack > .ov-flowBox'))
      const stepBoxes = boxes.filter((node) => node.getAttribute('data-role') === 'step')
      return {
        flow: host.querySelector('.ov-flow'),
        panel: host.querySelector('.ov-overview')?.outerHTML ?? '',
        tone: textOf(host.querySelector('.ov-flowTone')),
        boxKeys: boxes.map((node) => node.getAttribute('data-key')),
        boxValues: boxes.map((node) => textOf(node.querySelector('.ov-flowBoxValue'))),
        arrowCount: host.querySelectorAll('.ov-flowTrack > .ov-flowArrow').length,
        stepStates: stepBoxes.map((node) => node.getAttribute('data-state')),
        activeStepIndex: stepBoxes.findIndex((node) => node.getAttribute('data-state') === 'active'),
        stepTexts: stepBoxes.map((node) => textOf(node.querySelector('.ov-flowBoxValue'))),
        busyNode: host.querySelector('.ov-flowBox[data-active="true"]') !== null,
        meta: textOf(host.querySelector('.ov-flowMeta')),
      }
    }

    const idleFlow = await renderOverview({ runningTask: null }, { inProgress: 0 })
    assert.equal(idleFlow.flow?.getAttribute('data-ov-flow'), 'idle', 'overview flow idle marker')
    assert.ok(idleFlow.tone.includes('空闲'), 'overview flow idle tone')
    assert.equal(idleFlow.busyNode, false, 'overview flow idle has no active box')
    assert.equal(idleFlow.activeStepIndex, -1, 'overview flow idle has no active step')
    assert.ok(idleFlow.boxKeys.length === 7 && idleFlow.arrowCount === 6, 'overview flow idle boxes')
    assert.equal(idleFlow.stepTexts.join('|'), '等待|等待|等待', 'overview flow idle step texts')
    assert.equal(
      idleFlow.boxValues.join('|'),
      `4|${env.fixtures.status.queue.pending}|0|等待|等待|等待|128`,
      'overview flow idle values',
    )

    const extractFlow = await renderOverview(
      { runningTask: { taskId: 'abc12345-def', status: 'running', stage: 'extracting', type: 'session_commit' } },
      { inProgress: 1 },
    )
    assert.ok(
      extractFlow.tone.includes('运行中') && extractFlow.tone.includes('LLM 提取'),
      'overview flow extract tone',
    )
    assert.equal(extractFlow.activeStepIndex, 0, 'overview flow extract active step')
    assert.ok(
      extractFlow.stepStates[1] === 'waiting' && extractFlow.stepStates[2] === 'waiting',
      'overview flow extract other steps waiting',
    )
    assert.equal(extractFlow.stepTexts.join('|'), '进行中|等待|等待', 'overview flow extract step texts')
    assert.equal(extractFlow.busyNode, true, 'overview flow busy running box marked')
    assert.ok(extractFlow.meta.includes('session_commit'), 'overview flow shows task type')
    const styleText = env.document.getElementById('openviking-settings-style').textContent
    assert.ok(
      [
        '.ov-flow {',
        '.ov-flowTrack',
        '.ov-flowBox',
        ".ov-flowBox[data-state='active']",
        '.ov-flowArrow',
        '.ov-flowBoxDot',
        'ov-flow-breathe',
        'ov-flow-pulse',
        '@media (prefers-reduced-motion',
        '@media (max-width: 620px)',
        '.ov-pulseHeader',
        '.ov-pulseBeacon',
        '.ov-flowCanvas',
        '.ov-flowLegend',
        '.ov-flowChip',
        ".ov-flowBox[data-key='running']",
      ].every((needle) => styleText.includes(needle)),
      'overview flow styles injected',
    )

    const embedFlow = await renderOverview(
      { runningTask: { taskId: 'abc12345-def', status: 'running', stage: 'embedding', type: 'content_write' } },
      { inProgress: 1 },
    )
    assert.ok(embedFlow.tone.includes('向量嵌入'), 'overview flow embed tone')
    assert.ok(embedFlow.stepStates[0] === 'done' && embedFlow.activeStepIndex === 1, 'overview flow embed marks first two steps')
    assert.equal(embedFlow.stepTexts.join('|'), '完成|进行中|等待', 'overview flow embed step texts')

    const writeFlow = await renderOverview(
      { runningTask: { taskId: 'abc12345-def', status: 'running', stage: 'semantic', type: 'content_write' } },
      { inProgress: 1 },
    )
    assert.ok(writeFlow.tone.includes('语义索引'), 'overview flow write tone')
    assert.equal(writeFlow.activeStepIndex, 2, 'overview flow write marks active step')
    assert.equal(writeFlow.stepTexts.join('|'), '完成|完成|进行中', 'overview flow write step texts')

    const unknownFlow = await renderOverview(
      { runningTask: { taskId: 'abc12345-def', status: 'running', stage: 'weird_stage', type: 'content_write' } },
      { inProgress: 1 },
    )
    assert.ok(unknownFlow.tone.includes('weird_stage'), 'overview flow passes unknown stage through')
    assert.equal(unknownFlow.activeStepIndex, -1, 'overview flow unknown stage has no lit step')

    const queuedFlow = await renderOverview({ runningTask: null }, { inProgress: 3 })
    assert.ok(queuedFlow.tone.includes('未知步骤'), 'overview flow falls back to unknown when queue busy')
    assert.equal(queuedFlow.activeStepIndex, -1, 'overview flow queue busy keeps no lit step')
    assert.equal(queuedFlow.stepTexts.join('|'), '等待|等待|等待', 'overview flow queue busy leaves all waiting')

    if (view) {
      view.unmount()
      view = null
    }
  },

  async 'legacy session console meter and stage'(env) {
    env.fixtures.session = { ...env.fixtures.session, runningTask: null }
    await loadPlugin(env)
    const rightBody = findSlot(env, 'sidebar.right.pane.tab')
    assert.ok(rightBody?.component, 'right tab body missing')
    const view = await renderComponentSettled(env, rightBody.component, { sessionId: 'demo-session-0001' }, 300)
    const panel = view.container.querySelector('[data-ov-panel="session"]')
    assert.ok(panel !== null, 'session console on first page')
    assert.ok(textOf(panel).includes('demo-0001'), 'session console shows session id')
    assert.ok(textOf(panel).includes('12.5K / 40.0K'), 'session console shows pending tokens against threshold')
    const meter = panel?.querySelector('[data-ov-meter="ratio"]')
    assert.equal(meter?.getAttribute('aria-valuenow'), '31', 'session meter exposes ratio')
    assert.equal(meter?.getAttribute('aria-valuemax'), '100', 'session meter max is 100')
    const fill = panel?.querySelector('.ov-meterFill')
    assert.ok((fill?.getAttribute('style') ?? '').includes('31%'), 'session meter fill follows ratio')
    const trail = panel?.querySelector('[data-ov-stage-trail="openviking"]')
    assert.ok(trail !== null, 'session console has the stage trail')
    assert.ok(
      ['extract', 'embed', 'write'].every(
        (step) => trail?.querySelector(`[data-step="${step}"]`)?.getAttribute('data-state') === 'waiting',
      ),
      'idle session leaves every stage waiting',
    )
    view.unmount()

    env.fixtures.session = {
      ...env.fixtures.session,
      runningTask: { taskId: 'demo-task-7001', status: 'running', stage: 'embedding', type: 'content_write' },
    }
    const runningView = await renderComponentSettled(env, rightBody.component, { sessionId: 'demo-session-0001' }, 300)
    const runningPanel = runningView.container.querySelector('[data-ov-panel="session"]')
    assert.equal(
      runningPanel?.querySelector('[data-step="embed"]')?.getAttribute('data-state'),
      'active',
      'running session lights the embedding stage',
    )
    assert.equal(
      runningPanel?.querySelector('[data-ov-status-dot]')?.getAttribute('data-ov-status-dot'),
      'running',
      'running session shows a running dot',
    )
    assert.ok(textOf(runningPanel).includes('正在抽取'), 'running session shows the extracting pill')
    runningView.unmount()
  },

  async 'legacy session console aesthetics and CSS tokens'(env) {
    env.fixtures.session = { ...env.fixtures.session, runningTask: null }
    await loadPlugin(env)
    const rightBody = findSlot(env, 'sidebar.right.pane.tab')
    assert.ok(rightBody?.component, 'right tab body missing')
    const view = await renderComponentSettled(env, rightBody.component, { sessionId: 'demo-session-0001' }, 300)
    const panel = view.container.querySelector('[data-ov-panel="session"]')
    const css = env.document.getElementById('openviking-settings-style').textContent
    assert.ok(panel !== null, 'session console renders')
    assert.ok(panel?.querySelector('.ov-sessionPanelHead') !== null, 'session console header renders')
    assert.equal(panel?.querySelectorAll('.ov-sessionActions button').length, 3, 'session console exposes three actions')
    assert.ok(
      /\.ov-sessionPanel\s*\{[^}]*display:\s*flex/.test(css) && /\.ov-sessionPanel\s*\{[^}]*padding:\s*12px/.test(css),
      'session console lays out as a padded column',
    )
    assert.ok(
      /\.ov-sessionActions\s*\{[^}]*display:\s*flex/.test(css) && /\.ov-sessionActions\s*\{[^}]*gap:\s*6px/.test(css),
      'session actions sit in a tight flex row',
    )
    assert.ok(
      /\.ov-sessionRecent\s*\{[^}]*border-top:\s*1px solid var\(--dsw-alias-border-l1\)/.test(css),
      'recent tasks separator uses theme border token',
    )
    assert.ok(
      /\.ov-sessionError\s*\{[^}]*color:\s*var\(--dsw-alias-state-error-primary\)/.test(css),
      'session error uses the theme error token',
    )
    const panelCss = css.slice(css.indexOf('.ov-sessionPanel'))
    assert.ok(
      !/#[0-9a-fA-F]{3,8}\b/.test(panelCss) && !/rgb\(/.test(panelCss) && !panelCss.includes('gradient('),
      'session console styling uses theme tokens only',
    )
    view.unmount()
  },

  async 'legacy failure semantics and composer safety'(env) {
    env.fixtures.session = { ...env.fixtures.session, runningTask: null }
    let syncFailure = ''
    let failStatusPoll = false
    env.rpcHandler = async (endpoint, method, payload) => {
      if (method === 'openviking/status') return { ok: true, value: env.fixtures.status }
      if (method === 'openviking/tasks/repair') return { ok: true, value: env.fixtures.repair }
      if (method === 'openviking/session') {
        const action = payload?.action ?? 'status'
        if (action === 'status' && failStatusPoll) {
          throw new Error('The underlying connection was closed')
        }
        if (action === 'sync') {
          if (syncFailure !== '') return { ok: true, value: { ok: false, error: syncFailure } }
          return { ok: true, value: { ok: true, started: true, sync: env.fixtures.session.sync } }
        }
        if (action === 'commit') return { ok: true, value: { ok: true, taskId: 'demo-task-9999', sessionId: 'demo-session-0001' } }
        if (action === 'task') return { ok: true, value: env.fixtures.task }
        if (action === 'diag') return { ok: true, value: { ok: true } }
        return { ok: true, value: env.fixtures.session }
      }
      throw new Error(`unexpected rpc: ${method} (${endpoint})`)
    }
    await loadPlugin(env)
    const syncAction = findSlot(env, 'conversation.session.header.utilities', 'ovsync')
    const rightBody = findSlot(env, 'sidebar.right.pane.tab')
    assert.ok(syncAction?.component && rightBody?.component, 'sync chip / right body missing')

    env.fixtures.session = {
      ...env.fixtures.session,
      ok: false,
      error: '会话找不到对应的 OpenViking 会话',
      lastTask: { status: 'failed', error: 'Error: 抽取超时' },
    }
    const failed = await renderComponentSettled(env, syncAction.component, { sessionId: 'demo-session-0001' }, 50)
    assert.ok(textOf(failed.container).includes('同步失败'), 'state failure shows failed text')
    assert.ok(
      (failed.container.querySelector('button')?.getAttribute('title') ?? '').includes('抽取超时'),
      'state failure reason in title',
    )
    failed.unmount()

    env.fixtures.session = {
      ...env.fixtures.session,
      ok: true,
      error: '',
      lastTask: null,
    }
    const actionFail = await renderComponentSettled(env, rightBody.component, { sessionId: 'demo-session-0001' }, 50)
    const actionFailPanel = actionFail.container.querySelector('[data-ov-panel="session"]')
    assert.ok(actionFailPanel, 'session console rendered for action failure')
    syncFailure = '会话正在运行（或已有压缩在跑），压缩需要空闲状态'
    click(env, actionFailPanel.querySelector('[data-ov-action="sync"]'))
    await wait(env,250)
    await flush(env)
    assert.equal(
      actionFailPanel.querySelector('[data-ov-status-dot]')?.getAttribute('data-ov-status-dot'),
      'error',
      'action failure shows failure tone',
    )
    assert.ok(textOf(actionFailPanel).includes('压缩需要空闲状态'), 'action failure reason in console')
    assert.ok(!textOf(actionFailPanel).includes('已同步'), 'action failure never shows synced text')
    syncFailure = ''
    actionFail.unmount()

    env.fixtures.session = {
      ...env.fixtures.session,
      ok: true,
      error: '',
      lastTask: null,
      sync: { ...env.fixtures.session.sync, phase: 'idle' },
    }
    failStatusPoll = true
    // 每个断言块用独立会话，避免上一步的 actionError/pollError 留在 store 里污染下一步。
    const flaky = await renderComponentSettled(env, syncAction.component, { sessionId: 'demo-session-0002' }, 300)
    click(env, flaky.container.querySelector('button'))
    await wait(env,300)
    await flush(env)
    assert.ok(!textOf(flaky.container).includes('同步失败'), 'poll failure does not show sync failed')
    failStatusPoll = false
    flaky.unmount()

    env.fixtures.session = {
      ...env.fixtures.session,
      ok: false,
      error: '会话找不到对应的 OpenViking 会话',
      lastTask: { status: 'failed', error: 'Error: 抽取超时' },
    }
    // 右侧面板按 uiSession.current 选会话，直接换绑定才能拿到干净的 per-session 状态。
    env.setSession('demo-session-0003')
    const panelFailView = await renderComponentSettled(env, rightBody.component, { sessionId: 'demo-session-0003' }, 300)
    const panelFail = panelFailView.container.querySelector('[data-ov-panel="session"]')
    assert.equal(
      panelFail?.querySelector('[data-ov-status-dot]')?.getAttribute('data-ov-status-dot'),
      'error',
      'session console shows failure tone',
    )
    assert.ok(textOf(panelFail).includes('抽取超时'), 'session console shows failure reason')
    const retryButton = panelFail?.querySelector('[data-ov-action="retry"]')
    assert.ok(retryButton !== null && retryButton !== undefined, 'session console offers retry')
    const syncCallsBefore = env.rpcCalls.filter(
      (call) => call.method === 'openviking/session' && call.payload?.action === 'sync',
    ).length
    click(env, retryButton)
    await wait(env, 300)
    await flush(env)
    const syncCallsAfter = env.rpcCalls.filter(
      (call) => call.method === 'openviking/session' && call.payload?.action === 'sync',
    ).length
    assert.equal(syncCallsAfter - syncCallsBefore, 1, 'retry replays the last action exactly once')
    panelFailView.unmount()

    env.fixtures.session = { ...env.fixtures.session, ok: true, error: '', lastTask: null }
    env.document.body.classList.remove('ovview-open')
    const embedded = await renderComponentSettled(env, rightBody.component, { sessionId: 'demo-session-0001' }, 50)
    assert.equal(env.document.body.classList.contains('ovview-open'), false, 'right panel keeps composer')
    embedded.unmount()
  },

  async 'p0 plugin loads and registers core slots'(env) {
    await loadPlugin(env)
    const names = new Set(env.registered.map((item) => item.name))
    for (const name of [
      'conversation.session.header.utilities',
      'sidebar.right.pane.tab',
      'sidebar.right.pane.tab.title',
      'main',
      'sidebar.panellist',
      'sidebar.panellist.trailing',
      'settings.section',
      'settings.section.icon',
    ]) assert.ok(names.has(name), `missing slot ${name}`)
  },

  async 'p1 settings section renders without throwing'(env) {
    await loadPlugin(env)
    const slot = findSlot(env, 'settings.section')
    assert.ok(slot?.component, 'settings.section component missing')
    const view = renderSlot(env, 'settings.section', {})
    await flush(env)
    assert.ok(view.container.querySelector('.ov-page'), 'settings section did not render')
  },

  async 'p2 settings is config and diagnostics only'(env) {
    await loadPlugin(env)
    const view = await renderSlotSettled(env, 'settings.section', {})
    const page = requireElement(view.container, '[data-ov-panel="settings"]', 'p2 settings panel')
    assert.ok(textOf(page).includes('只读'), 'p2 settings must be labelled read-only')
    assert.ok(page.querySelector('[data-ov-server-config]'), 'p2 server config missing')
    assert.equal(
      page.querySelector('[data-ov-server-config]').getAttribute('data-ov-server-config'),
      'openviking',
      'p2 server config must be the openviking block',
    )
    assert.equal(page.querySelectorAll('input, textarea, select').length, 0, 'p2 settings must not render editable form fields')
    assert.equal(
      page.querySelectorAll('[data-ov-action="sync"], [data-ov-action="commit"]').length,
      0,
      'p2 settings must not render session write actions',
    )
    assert.equal(page.querySelector('[role="tablist"]'), null, 'p2 settings must not own global tabs')
    assert.equal(page.querySelector('[role="progressbar"]'), null, 'p2 settings must not own progress bars')
    assert.equal(page.querySelector('[data-ov-global-kpi]'), null, 'p2 settings must not own global KPI')
    assert.ok(!textOf(page).includes('会话总数'), 'p2 settings must not render global sessions')
    const testButton = requireElement(page, '[data-ov-action="test-connection"]', 'p2 test-connection button')
    assert.ok(textOf(testButton).includes('测试连接'), 'p2 test-connection label missing')
  },

  async 'p2 test connection refreshes the status once'(env) {
    await loadPlugin(env)
    const view = await renderSlotSettled(env, 'settings.section', {})
    const page = requireElement(view.container, '[data-ov-panel="settings"]', 'p2 settings panel')
    const testButton = requireElement(page, '[data-ov-action="test-connection"]', 'p2 test-connection button')

    const before = env.rpcCalls.filter((call) => call.endpoint === 'openviking/status').length
    assert.ok(before >= 1, 'p2 settings render must read the existing status')

    click(env, testButton)
    await flush(env)

    const after = env.rpcCalls.filter((call) => call.endpoint === 'openviking/status').length
    assert.equal(after, before + 1, 'p2 test connection must trigger exactly one status refresh')
  },

  async 'p3 top chip is read-only and opens the right tab'(env) {
    await loadPlugin(env)
    assert.equal(
      findSlot(env, 'conversation.view'),
      undefined,
      'p3 conversation.view must be removed',
    )
    assert.notEqual(env.rightTabs[0]?.multiple, true, 'p3 right tab type must not be multiple')
    const view = await renderSlotSettled(env, 'conversation.session.header.utilities', { sessionId: 'demo-0001' })
    const chip = requireElement(view.container, '[data-ov-top-chip="openviking"]', 'p3 top chip')
    assert.equal(chip.querySelector('[role="progressbar"]'), null, 'p3 top chip must not embed a progress bar')
    assert.equal(
      chip.className.includes('ovsync-chip'),
      false,
      'p3 top chip must not reuse the legacy ovsync-chip class',
    )
    assert.ok(
      (chip.getAttribute('aria-label') ?? '').includes((chip.textContent ?? '').trim()),
      'p3 top chip with a session must expose the visible status text via aria-label',
    )
    click(env, chip)
    await flush(env)
    assert.deepEqual(
      env.sidebarCalls,
      [{ method: 'openTab', kind: 'openviking' }],
      'p3 chip click must open the openviking right tab',
    )
    assert.equal(
      env.rpcCalls.some(
        (call) => call.method === 'openviking/session' && ['sync', 'commit'].includes(call.payload?.action),
      ),
      false,
      'p3 chip click must not trigger sync or commit',
    )
    assert.deepEqual(env.layoutCalls, [], 'p3 chip must not use ctx.layout')
    view.unmount()
  },

  async 'p3 top chip without session does not throw or poll'(env) {
    await loadPlugin(env)
    env.uiSession.current = null
    const noSession = await renderSlotSettled(env, 'conversation.session.header.utilities', {})
    const noSessionChip = requireElement(noSession.container, '[data-ov-top-chip="openviking"]', 'p3 no-session chip')
    assert.equal(noSessionChip.hasAttribute('disabled'), true, 'p3 no-session chip must be disabled')
    assert.equal(
      noSessionChip.className.includes('ovsync-chip'),
      false,
      'p3 no-session chip must not reuse the legacy ovsync-chip class',
    )
    assert.ok(
      (noSessionChip.getAttribute('aria-label') ?? '').includes((noSessionChip.textContent ?? '').trim()),
      'p3 no-session chip aria-label must contain the visible status text',
    )
    click(env, noSessionChip)
    await flush(env)
    assert.deepEqual(env.sidebarCalls, [], 'p3 no-session chip must not open a tab')
    assert.equal(
      env.rpcCalls.some(
        (call) => call.method === 'openviking/session' && call.payload?.sessionId === undefined && call.payload?.action === 'status',
      ),
      false,
      'p3 no-session chip must not poll without a session',
    )
    // 15s 静默刷新：已经有过结果后，再出现 loading=true 不能闪回「连接中…」。
    noSession.unmount()
    env.sidebarCalls.length = 0
    let releaseStatus = () => {}
    const statusGate = new Promise((resolve) => {
      releaseStatus = resolve
    })
    env.rpcHandler = (endpoint, method) =>
      method === 'openviking/status'
        ? statusGate.then(() => ({ ok: true, value: env.fixtures.status }))
        : Promise.resolve({ ok: false })
    const refreshing = await renderSlotSettled(env, 'conversation.session.header.utilities', {})
    const refreshingChip = requireElement(
      refreshing.container,
      '[data-ov-top-chip="openviking"]',
      'p3 refreshing chip',
    )
    assert.ok(
      env.rpcCalls.filter((call) => call.method === 'openviking/status').length >= 2,
      'p3 regression must drive a second status refresh',
    )
    assert.equal(
      (refreshingChip.textContent ?? '').trim(),
      '无会话',
      'p3 a later status refresh must not flash "连接中…"',
    )
    assert.ok(
      (refreshingChip.getAttribute('aria-label') ?? '').includes((refreshingChip.textContent ?? '').trim()),
      'p3 refreshing chip aria-label must contain the visible status text',
    )
    releaseStatus()
    await flush(env)
    refreshing.unmount()
    env.rpcHandler = undefined
  },

  async 'p4 session panel is narrow and action-only'(env) {
    env.fixtures.session = structuredClone(sessionFixture)
    env.fixtures.status = structuredClone(statusFixture)
    await loadPlugin(env)
    const view = await renderSlotSettled(env, 'sidebar.right.pane.tab', { sessionId: 'demo-0001' })
    const panel = requireElement(view.container, '[data-ov-panel="session"]', 'p4 session panel')
    assert.equal(panel.getAttribute('data-ov-width'), 'narrow', 'p4 session panel must be narrow')
    assert.equal(panel.querySelector('[role="tablist"]'), null, 'p4 session panel must not own tabs')
    assert.equal(panel.querySelector('.ovview-root'), null, 'p4 session panel must not mount the legacy full view')
    assert.equal(
      ['自动记忆', '任务中心', '组件'].some((label) => textOf(panel).includes(label)),
      false,
      'p4 session panel must not be the full dashboard',
    )
    assert.ok(textOf(panel).includes('当前会话'), 'p4 session panel title missing')
    const meter = requireElement(panel, '[data-ov-meter="ratio"]', 'p4 ratio meter')
    assert.equal(meter.getAttribute('aria-valuenow'), '31', 'p4 ratio meter aria-valuenow')
    assert.equal(meter.getAttribute('aria-valuemax'), '100', 'p4 ratio meter aria-valuemax')
    const trail = requireElement(panel, '[data-ov-stage-trail="openviking"]', 'p4 stage trail')
    assert.equal(trail.getAttribute('role'), 'status', 'p4 stage trail role')
    assert.ok(panel.querySelector('[data-step="embed"]'), 'p4 stage trail embed step missing')
    assert.equal(panel.querySelector('[data-step="embed"]')?.getAttribute('data-state'), 'active', 'p4 embed step must be active')

    const syncButton = requireElement(panel, 'button[data-ov-action="sync"]', 'p4 sync-and-compact button')
    assert.ok(textOf(syncButton).includes('压缩并同步'), 'p4 sync-and-compact action missing')
    const commitButton = requireElement(panel, 'button[data-ov-action="commit"]', 'p4 commit-only button')
    assert.ok(textOf(commitButton).includes('仅提交'), 'p4 commit-only action missing')
    const refreshButton = requireElement(panel, 'button[data-ov-action="refresh"]', 'p4 refresh button')
    assert.ok(textOf(refreshButton).includes('刷新'), 'p4 refresh action missing')
    view.unmount()
  },

  async 'p4 session panel actions call store once and busy disables'(env) {
    env.fixtures.session = { ...structuredClone(sessionFixture), runningTask: null }
    env.fixtures.status = structuredClone(statusFixture)
    // 让 sync 停在「在飞」状态：否则 flush 会把整条动作链跑完，busy 断言就失去意义。
    let releaseSync = () => {}
    const syncGate = new Promise((resolve) => {
      releaseSync = resolve
    })
    env.rpcHandler = async (endpoint, method, payload) => {
      if (method === 'openviking/status') return { ok: true, value: env.fixtures.status }
      if (method === 'openviking/session') {
        const action = payload?.action ?? 'status'
        if (action === 'status') return { ok: true, value: env.fixtures.session }
        if (action === 'sync') {
          await syncGate
          return { ok: true, value: { ok: true, started: true, sync: env.fixtures.session.sync } }
        }
        if (action === 'commit') return { ok: true, value: { ok: true, taskId: 'demo-task-9999' } }
        if (action === 'task') return { ok: true, value: env.fixtures.task }
        if (action === 'diag') return { ok: true, value: { ok: true } }
      }
      throw new Error(`unexpected rpc: ${method} (${endpoint})`)
    }
    await loadPlugin(env)
    const view = await renderSlotSettled(env, 'sidebar.right.pane.tab', { sessionId: 'demo-0001' })
    const panel = requireElement(view.container, '[data-ov-panel="session"]', 'p4 session panel')
    const syncButton = requireElement(panel, 'button[data-ov-action="sync"]', 'p4 sync-and-compact button')
    const commitButton = requireElement(panel, 'button[data-ov-action="commit"]', 'p4 commit-only button')
    assert.equal(commitButton.disabled, false, 'p4 commit-only must start enabled')
    click(env, syncButton)
    await flush(env)
    assert.equal(
      env.rpcCalls.filter((call) => call.method === 'openviking/session' && call.payload?.action === 'sync').length,
      1,
      'p4 sync-and-compact must issue exactly one sync RPC',
    )
    const busyCommit = requireElement(panel, 'button[data-ov-action="commit"]', 'p4 commit-only button')
    assert.equal(busyCommit.disabled, true, 'p4 commit-only must be disabled while sync is in flight')
    releaseSync()
    await flush(env)
    const idleCommit = requireElement(panel, 'button[data-ov-action="commit"]', 'p4 commit-only button')
    assert.equal(idleCommit.disabled, false, 'p4 commit-only must be enabled again after sync settles')
    view.unmount()
  },

  async 'p5 global page owns tabs and KPI but no commit'(env) {
    await loadPlugin(env)
    const view = await renderSlotSettled(env, 'main', { sessionId: 'demo-0001' })
    const page = requireElement(view.container, '[data-ov-panel="global"]', 'p5 global panel')
    assert.equal(page.getAttribute('data-ov-width'), 'wide', 'p5 global page must be wide')
    assert.deepEqual(
      Array.from(page.querySelectorAll('[role="tab"]')).map((node) => node.getAttribute('data-tab')),
      ['overview', 'capture', 'memory', 'tasks', 'components', 'studio'],
      'p5 global page tabs',
    )
    requireElement(page, '[data-ov-global-kpi]', 'p5 global KPI')
    const mini = requireElement(page, '[data-ov-session-mini]', 'p5 session mini card')
    const miniMeter = requireElement(mini, '[data-ov-meter]', 'p5 session mini meter')
    assert.equal(miniMeter.getAttribute('data-compact'), 'true', 'p5 session mini meter must be compact')
    assert.equal(
      page.querySelector('button[data-ov-action="sync"], button[data-ov-action="commit"]'),
      null,
      'p5 global page must not own commit actions',
    )
    assert.equal(page.querySelector('[data-ov-server-config]'), null, 'p5 global page must not own server config')
  },

  async 'p5 global page open-right hands off to the right tab'(env) {
    await loadPlugin(env)
    const view = await renderSlotSettled(env, 'main', { sessionId: 'demo-0001' })
    const page = requireElement(view.container, '[data-ov-panel="global"]', 'p5 global panel')
    const openRight = requireElement(page, '[data-ov-action="open-right"]', 'p5 open-right action')
    click(env, openRight)
    await flush(env)
    assert.deepEqual(
      env.sidebarCalls,
      [{ method: 'openTab', kind: 'openviking' }],
      'p5 open-right must only open the openviking right tab',
    )
  },

  async 'p5 global page prefers current session over a stale prop'(env) {
    await loadPlugin(env)
    env.uiSession.current = 'live-0002'
    const view = await renderSlotSettled(env, 'main', { sessionId: 'stale-0001' })
    const page = requireElement(view.container, '[data-ov-panel="global"]', 'p5 global panel')
    assert.equal(page.getAttribute('data-ov-session-id'), 'live-0002', 'p5 global uses the live session')
    const mini = requireElement(page, '[data-ov-session-mini]', 'p5 session mini')
    assert.equal(mini.getAttribute('data-ov-session-id'), 'live-0002', 'p5 mini uses the live session')
    assert.ok(textOf(mini).includes('live-0002'), 'p5 mini renders the live session id')
  },

  async 'p5 global page no session renders one empty label'(env) {
    await loadPlugin(env)
    env.uiSession.current = null
    const view = await renderSlotSettled(env, 'main', {})
    const page = requireElement(view.container, '[data-ov-panel="global"]', 'p5 global panel')
    assert.equal(page.getAttribute('data-ov-session-id'), null, 'p5 global has no session id')
    const mini = requireElement(page, '[data-ov-session-mini]', 'p5 session mini')
    assert.equal(mini.querySelectorAll('.ov-sessionMiniId').length, 0, 'p5 no-session header has no id slot')
    assert.equal(mini.querySelectorAll('.ov-empty').length, 1, 'p5 no-session body renders one empty label')
  },

  async 'p6 trailing shows global failed not queue'(env) {
    env.fixtures.status = makeStatus({ queue: { pending: 2, inProgress: 1 }, tasks: { counts: { failed: 4, unresolved: 4 } } })
    await loadPlugin(env)
    const view = renderSlot(env, 'sidebar.panellist.trailing', { wide: true })
    await flush(env)
    const count = view.container.querySelector('.ovnav-count')
    assert.ok(count, 'p6 trailing count missing')
    assert.equal(textOf(count), '4', 'p6 trailing must show failed task count, not queue')
    const title = count.getAttribute('title') ?? ''
    assert.ok(title.includes('待处理的失败任务'), `p6 title must be real zh text, got: ${title}`)
    view.unmount()

    // failed=0 时行尾计数必须消失，不能显示 0，也不能退化成队列数字。
    env.fixtures.status = makeStatus({ queue: { pending: 2, inProgress: 1 }, tasks: { counts: { failed: 0, unresolved: 0 } } })
    const clean = renderSlot(env, 'sidebar.panellist.trailing', { wide: true })
    await flush(env)
    assert.equal(clean.container.querySelector('.ovnav-count'), null, 'p6 zero failures must render no trailing count')
    clean.unmount()

    // 只有历史失败记录、没有待处理失败时，不能显示告警数字。
    env.fixtures.status = makeStatus({ tasks: { counts: { failed: 30, unresolved: 0 } } })
    const historyOnly = renderSlot(env, 'sidebar.panellist.trailing', { wide: true })
    await flush(env)
    assert.equal(historyOnly.container.querySelector('.ovnav-count'), null, 'p6 recorded failures alone must not show a badge')
    historyOnly.unmount()

    // 有 30 条历史记录但只剩 2 条待处理，数字必须是 2。
    env.fixtures.status = makeStatus({ tasks: { counts: { failed: 30, unresolved: 2 } } })
    const actionable = renderSlot(env, 'sidebar.panellist.trailing', { wide: true })
    await flush(env)
    assert.equal(textOf(actionable.container.querySelector('.ovnav-count')), '2', 'p6 badge counts only unresolved failures')
    actionable.unmount()
  },

  async 'p6 tasks tab lists failed tasks with cause and advice'(env) {
    await loadPlugin(env)
    const view = await renderSlotSettled(env, 'main', { sessionId: 'demo-0001' })
    const page = requireElement(view.container, '[data-ov-panel="global"]', 'p6 global panel')
    click(env, requireElement(page, '[data-tab="tasks"]', 'p6 tasks tab'))
    await flush(env)
    const list = requireElement(page, '[data-ov-failed-list]', 'p6 failed task list')
    const items = Array.from(list.querySelectorAll('[data-ov-failed-item]'))
    assert.deepEqual(
      items.map((node) => node.getAttribute('data-task-id')),
      ['demo-task-0003', 'demo-task-0004', 'demo-task-0005'],
      'p6 failed list must render every failed task in order',
    )
    const first = textOf(items[0])
    assert.ok(first.includes('session_commit'), `p6 failed item must show the task type, got: ${first}`)
    assert.ok(first.includes('抽取输出超限'), `p6 failed item must show the cause label, got: ${first}`)
    assert.ok(first.includes('提高服务端 vlm.max_tokens'), `p6 failed item must show the advice, got: ${first}`)
    assert.ok(first.includes('Response was cut off by the output-token budget'), `p6 failed item must show the error, got: ${first}`)
    const second = textOf(items[1])
    assert.ok(second.includes('content_write'), `p6 failed item must show the task type, got: ${second}`)
    assert.ok(second.includes('执行超时'), `p6 failed item must show the cause label, got: ${second}`)
    assert.ok(second.includes('提高服务端 vlm.timeout'), `p6 failed item must show the advice, got: ${second}`)
    assert.ok(second.includes('embedding service unavailable'), `p6 failed item must show the error, got: ${second}`)
    const third = textOf(items[2])
    assert.ok(third.includes('已覆盖'), `p6 recorded failure must show it is already covered, got: ${third}`)
    assert.ok(!third.includes('历史配额失败') && !third.includes('historical quota failure'), 'p6 covered history must not repeat the old error')
    assert.ok(!third.includes('提高服务端'), 'p6 covered history must not show repair advice')
    const repairButton = requireElement(page, '.ov-repairBox button', 'p6 repair button')
    assert.equal(repairButton.disabled, false, 'p6 actionable failures keep repair enabled')
    view.unmount()
  },

  async 'p6 recorded failures alone do not arm repair or look actionable'(env) {
    env.fixtures.status = makeStatus({ tasks: { counts: { failed: 3, unresolved: 0 } } })
    await loadPlugin(env)
    const view = await renderSlotSettled(env, 'main', { sessionId: 'demo-0001' })
    const page = requireElement(view.container, '[data-ov-panel="global"]', 'p6 global panel')
    click(env, requireElement(page, '[data-tab="tasks"]', 'p6 tasks tab'))
    await flush(env)
    const text = textOf(page)
    assert.ok(text.includes('历史失败记录'), 'p6 task detail labels raw failures as history')
    assert.ok(text.includes('待处理失败'), 'p6 task detail labels actionable failures separately')
    const repairButton = requireElement(page, '.ov-repairBox button', 'p6 repair button')
    assert.equal(repairButton.disabled, true, 'p6 historical records alone must not enable repair')
    view.unmount()
  },

  async 'p6 tasks tab hides the failed list when nothing failed'(env) {
    env.fixtures.status = makeStatus({ tasks: { counts: { failed: 0, unresolved: 0 }, failed: [] } })
    await loadPlugin(env)
    const view = await renderSlotSettled(env, 'main', { sessionId: 'demo-0001' })
    const page = requireElement(view.container, '[data-ov-panel="global"]', 'p6 global panel')
    click(env, requireElement(page, '[data-tab="tasks"]', 'p6 tasks tab'))
    await flush(env)
    assert.equal(
      page.querySelector('[data-ov-failed-list]'),
      null,
      'p6 zero failures must render no failed list',
    )
    view.unmount()
  },

  async 'p9 three surfaces share one session status request'(env) {
    env.fixtures.session = structuredClone(sessionFixture)
    await loadPlugin(env)
    renderSlot(env, 'conversation.session.header.utilities', { sessionId: 'demo-0001' })
    renderSlot(env, 'sidebar.right.pane.tab', { sessionId: 'demo-0001' })
    renderSlot(env, 'main', { sessionId: 'demo-0001' })
    await flush(env)
    const allStatusCalls = env.rpcCalls.filter(
      (call) => call.endpoint === 'openviking/session' && call.payload?.action === 'status',
    )
    assert.equal(allStatusCalls.length, 1, 'three surfaces must share one session status request, regardless of session id')
    const statusCalls = env.rpcCalls.filter(
      (call) => call.endpoint === 'openviking/session' && call.payload?.action === 'status' && call.payload?.sessionId === 'demo-0001',
    )
    assert.equal(statusCalls.length, 1, 'three surfaces must share one session status request')
  },

  async 'p11 no legacy ui symbols'(env) {
    await loadPlugin(env)
    assert.equal(env.registered.some((item) => item.name === 'conversation.view'), false, 'p11 conversation.view must stay removed')
    const source = env.sourceText
    for (const symbol of ['OpenVikingView', 'SyncButton', 'SyncProgress', 'CommitProgress', 'useOvSync', 'useOvStatus', 'ovview-root', 'ovsync-progress', 'SessionStatusCard', 'ovview-open', 'body.ovview-open']) {
      assert.equal(source.includes(symbol), false, `legacy symbol still in bundle: ${symbol}`)
    }
  },

  async 'p12 all logos use official openviking mark'(env) {
    await loadPlugin(env)

    // 1. 设置页导航图标（16px -> Micro）
    const settingsIconEntry = findSlot(env, 'settings.section.icon', 'openviking')
    assert.ok(settingsIconEntry?.component, 'p12 settings.section.icon registered')
    const settingsIcon = await renderComponentSettled(env, settingsIconEntry.component, { size: 16, active: false }, 0)
    const settingsSvg = requireElement(settingsIcon.container, 'svg', 'p12 settings icon svg')
    assert.equal(settingsSvg.getAttribute('viewBox'), '0 0 100 100', 'p12 settings icon viewBox')
    assert.equal(settingsSvg.getAttribute('width'), '16', 'p12 settings icon width')
    assert.equal(settingsSvg.getAttribute('height'), '16', 'p12 settings icon height')
    assert.equal(settingsSvg.getAttribute('fill'), 'currentColor', 'p12 settings icon uses currentColor')
    assert.equal(settingsSvg.querySelector('.ov-iconHelmet'), null, 'p12 settings icon removed legacy helmet')
    assert.equal(settingsSvg.querySelector('path')?.getAttribute('d'), OV_MARK_MICRO, 'p12 settings icon uses official micro mark')
    settingsIcon.unmount()

    // 2. 右侧栏引导图标（测试 24px -> Small、64px -> Master 光学尺寸切换）
    const guideIcon = env.rightTabs[0]?.guide?.[0]?.icon
    assert.equal(typeof guideIcon, 'function', 'p12 right tab guide icon registered')
    const guideSmall = await renderComponentSettled(env, guideIcon, { size: 24 }, 0)
    const guideSmallSvg = requireElement(guideSmall.container, 'svg', 'p12 guide icon 24px svg')
    assert.equal(guideSmallSvg.getAttribute('viewBox'), '0 0 100 100', 'p12 guide icon viewBox')
    assert.equal(guideSmallSvg.querySelector('path')?.getAttribute('d'), OV_MARK_SMALL, 'p12 guide icon 24px uses small mark')
    guideSmall.unmount()

    const guideMaster = await renderComponentSettled(env, guideIcon, { size: 64 }, 0)
    const guideMasterSvg = requireElement(guideMaster.container, 'svg', 'p12 guide icon 64px svg')
    assert.equal(guideMasterSvg.querySelector('path')?.getAttribute('d'), OV_MARK_MASTER, 'p12 guide icon 64px uses master mark')
    guideMaster.unmount()

    // 3. 左侧栏图标（18px -> Micro）
    const navEntry = findSlot(env, 'sidebar.panellist', 'openviking')
    assert.ok(navEntry?.component, 'p12 sidebar.panellist registered')
    const nav = await renderComponentSettled(env, navEntry.component, { size: 18, active: true }, 0)
    const navSvg = requireElement(nav.container, '.ovnav-icon svg', 'p12 nav icon svg')
    assert.equal(navSvg.getAttribute('viewBox'), '0 0 100 100', 'p12 nav icon viewBox')
    assert.equal(navSvg.getAttribute('fill'), 'currentColor', 'p12 nav icon fill')
    assert.equal(navSvg.querySelector('rect'), null, 'p12 nav icon has no legacy green tile')
    assert.equal(navSvg.querySelector('path')?.getAttribute('d'), OV_MARK_MICRO, 'p12 nav icon uses micro mark')
    nav.unmount()

    // 4. 插件清单图标 icon.svg（与官方 @openviking/dsh-memory-plugin/icon.svg 同款 mark E）
    const iconSvgText = fs.readFileSync(path.join(REPO_ROOT, 'icon.svg'), 'utf8')
    assert.ok(iconSvgText.includes(OV_MARK_SMALL), 'p12 icon.svg contains official mark E path')
    assert.ok(iconSvgText.includes('viewBox="0 0 24 24"'), 'p12 icon.svg uses 24x24 viewBox')
    assert.ok(iconSvgText.includes('#07090D') && iconSvgText.includes('#F2F4F6'), 'p12 icon.svg supports light and dark official colors')
    assert.equal(iconSvgText.includes('#2f6f4f'), false, 'p12 icon.svg removed legacy green color')
    assert.equal(iconSvgText.includes('<rect'), false, 'p12 icon.svg removed legacy rect')
  },
}
