/**
 * render-check 的 jsdom + slot 测试基座。
 *
 * 这里只搭「宿主外壳」：模块加载器、假 ctx、假 primitives、slot 注册表。
 * 所有判断都由 checks 里的 assert 完成；console 只用于 runner 汇报进度。
 */

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { JSDOM } from 'jsdom'
import * as React from 'react'
import * as ReactDOM from 'react-dom'
import * as ReactDOMClient from 'react-dom/client'
import * as jsxRuntime from 'react/jsx-runtime'
import { act } from 'react-dom/test-utils'
import { repair as repairFixture, session as sessionFixture, status as statusFixture, task as taskFixture } from './fixtures.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const bundlePath = resolve(here, '..', '..', 'client.js')

const NS = 'settings.openviking'

/** 只调用一次的清理包装。 */
function once(fn) {
  let done = false
  return () => {
    if (done) return
    done = true
    fn()
  }
}

/**
 * 轻量 primitives 替身：保留真实组件的 DOM 契约，不实现视觉。
 * 新增组件（P4/P5 等）需要的 data-* / aria-* 属性必须原样透传。
 */
const primitives = {
  Button(props) {
    const { children, variant, size, loading, icon, ...rest } = props
    return React.createElement('button', { type: 'button', ...rest }, children)
  },
  Pill(props) {
    return React.createElement('span', { className: props.active ? 'pill active' : 'pill' }, props.children)
  },
  SegmentedTabs(props) {
    return React.createElement(
      'div',
      { role: 'tablist', 'aria-label': props.ariaLabel },
      (props.items ?? []).map((item) =>
        React.createElement(
          'button',
          {
            key: item.value,
            type: 'button',
            role: 'tab',
            'data-tab': item.value,
            'aria-selected': props.value === item.value ? 'true' : 'false',
            onClick: () => props.onChange?.(item.value),
          },
          item.label,
        ),
      ),
    )
  },
  StateDot(props) {
    return React.createElement('i', { 'data-state': props.state })
  },
  DisclosureRow(props) {
    return React.createElement(
      'details',
      { open: props.open === true },
      React.createElement('summary', null, props.title),
      props.children,
    )
  },
  IconChevronDownOutlineRegular() {
    return React.createElement('svg', { 'data-icon': 'chevron' })
  },
}

/** 一份可切换的 session binding source，形状与宿主 uiSession.current 一致。 */
function createSessionBinding(key = 'demo-0001') {
  let value = key ? { key } : null
  const listeners = new Set()
  return {
    get value() {
      return value
    },
    setKey(next) {
      value = next ? { key: next } : null
      for (const listener of [...listeners]) listener()
    },
    getSnapshot() {
      return value
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/**
 * 创建一个隔离的 jsdom 环境与假 ctx。
 * @returns {object} 当前 check 独占的环境。
 */
export function createEnvironment() {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', {
    url: 'http://127.0.0.1/',
    pretendToBeVisual: true,
  })
  const { window } = dom
  const previousGlobals = new Map()
  for (const [name, value] of Object.entries({
    window,
    document: window.document,
    navigator: window.navigator,
    HTMLElement: window.HTMLElement,
    Node: window.Node,
    MouseEvent: window.MouseEvent,
    Event: window.Event,
    IS_REACT_ACT_ENVIRONMENT: true,
  })) {
    previousGlobals.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
    Object.defineProperty(globalThis, name, {
      configurable: true,
      enumerable: true,
      writable: true,
      value,
    })
  }

  const env = {
    dom,
    window,
    document: window.document,
    sourceText: readFileSync(bundlePath, 'utf8'),
    bundlePath,
    registered: [],
    rightTabs: [],
    injected: [],
    cleanups: [],
    roots: [],
    rpcCalls: [],
    sidebarCalls: [],
    layoutCalls: [],
    dictionaries: new Map(),
    localeListeners: new Set(),
    fixtures: {
      status: structuredClone(statusFixture),
      session: structuredClone(sessionFixture),
      task: structuredClone(taskFixture),
      repair: structuredClone(repairFixture),
    },
    module: null,
    loaded: false,
  }

  const disposers = []
  const fake = {
    Button: primitives.Button,
    Pill: primitives.Pill,
    SegmentedTabs: primitives.SegmentedTabs,
    StateDot: primitives.StateDot,
    DisclosureRow: primitives.DisclosureRow,
    IconChevronDownOutlineRegular: primitives.IconChevronDownOutlineRegular,
  }
  const slotsModule = {
    inject: (name, cb) => env.ctx.slots.inject(name, cb),
    register: (options, component) => env.ctx.slots.register(options, component),
  }

  env.require = (specifier) => {
    if (specifier === 'react') return React
    if (specifier === 'react/jsx-runtime') return jsxRuntime
    if (specifier === 'react-dom') return ReactDOM
    if (specifier === 'react-dom/client') return ReactDOMClient
    if (specifier === '@deepseek-ai/dsh-client-ui-primitives') return fake
    if (specifier === '@deepseek-ai/dsh-client-ui-slots') return slotsModule
    throw new Error(`unexpected require: ${specifier}`)
  }

  window.__ModuleLoader__ = {
    load(entry) {
      env.module = { id: entry.id, exports: entry.factory(env.require) }
    },
  }

  const sessionBinding = createSessionBinding('demo-0001')
  env.setSession = (key) => sessionBinding.setKey(key)

  const sidebarMountedSnapshot = Object.freeze({ tabs: [], active: null })
  const sidebarOpenTabsSnapshot = Object.freeze({ tabs: [], active: null })

  env.ctx = {
    slots: {
      inject(name, cb) {
        env.injected.push(name)
        const result = cb()
        if (typeof result === 'function') env.cleanups.push(once(result))
        return result
      },
      register(options, component) {
        const entry = { ...options, component }
        env.registered.push(entry)
        return once(() => {
          const index = env.registered.indexOf(entry)
          if (index >= 0) env.registered.splice(index, 1)
        })
      },
    },
    locale: {
      bind(namespace) {
        return (key, vars) => {
          const dict = env.dictionaries.get(namespace)
          let text = dict?.zh?.[key] ?? key
          if (vars && typeof vars === 'object') {
            text = text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match))
          }
          return text
        }
      },
      register(namespace, dictionaries) {
        env.dictionaries.set(namespace, dictionaries)
        return once(() => {
          if (env.dictionaries.get(namespace) === dictionaries) env.dictionaries.delete(namespace)
        })
      },
      subscribe(listener) {
        env.localeListeners.add(listener)
        return once(() => env.localeListeners.delete(listener))
      },
    },
    connection: {
      rpc: {
        async call(endpoint, method, payload) {
          // `endpoint` 用 RPC 方法名（Task 7–11 的 checks 这样读）；`transport` 保留底层命名空间。
          env.rpcCalls.push({ endpoint: method, method, transport: endpoint, payload })
          if (env.rpcHandler) return env.rpcHandler(endpoint, method, payload)
          return defaultRpc(env, endpoint, method, payload)
        },
      },
    },
    uiSession: { current: sessionBinding },
    sidebarRightTabs: {
      register(definition) {
        env.rightTabs.push(definition)
        return once(() => {
          const index = env.rightTabs.indexOf(definition)
          if (index >= 0) env.rightTabs.splice(index, 1)
        })
      },
    },
    sidebarRight: {
      mounted: {
        getSnapshot: () => sidebarMountedSnapshot,
        subscribe: () => () => {},
      },
      openTab(kind) {
        env.sidebarCalls.push({ method: 'openTab', kind })
      },
      focus() {
        env.sidebarCalls.push({ method: 'focus' })
      },
      openTabs: {
        getSnapshot: () => sidebarOpenTabsSnapshot,
        subscribe: () => () => {},
      },
      isExpanded: () => false,
      toggleExpanded() {
        env.sidebarCalls.push({ method: 'toggleExpanded' })
      },
    },
    layout: {
      openRightbar(...args) {
        env.layoutCalls.push({ method: 'openRightbar', args })
      },
      selectPanel(...args) {
        env.layoutCalls.push({ method: 'selectPanel', args })
      },
    },
    effect(fn, label) {
      const cleanup = fn()
      if (typeof cleanup === 'function') env.cleanups.push(once(cleanup))
      return cleanup
    },
  }

  // 顶栏芯片要从 `ctx.uiSession.current` 读当前会话；P3 需要把「没有活动会话」
  // 当成普通状态切来切去，所以暴露一个与 ctx 同源的写入口：传 null 即清空，
  // 传字符串则按宿主 binding 的形状包成 `{ value: { key } }`。
  Object.defineProperty(env, 'uiSession', {
    configurable: true,
    enumerable: true,
    get: () => ({
      get current() {
        return env.ctx.uiSession.current
      },
      set current(value) {
        env.ctx.uiSession.current = typeof value === 'string' ? createSessionBinding(value) : value
      },
    }),
  })

  env.sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

  /**
   * 切换页面可见性；store 在构造时捕获 document，因此这里直接改同一个 document。
   * @param {boolean} hidden - 是否隐藏。
   */
  env.setHidden = (hidden) => {
    Object.defineProperty(env.document, 'hidden', { configurable: true, get: () => hidden })
    Object.defineProperty(env.document, 'visibilityState', {
      configurable: true,
      get: () => (hidden ? 'hidden' : 'visible'),
    })
    env.document.dispatchEvent(new window.Event('visibilitychange'))
  }

  env.cleanupGlobals = () => {
    for (const [name, descriptor] of previousGlobals) {
      if (descriptor === undefined) delete globalThis[name]
      else Object.defineProperty(globalThis, name, descriptor)
    }
  }

  return env
}

/**
 * 默认 RPC 行为：只覆盖本计划用到的路由，其它路由直接报错，避免静默吞掉拼写错误。
 * @param {object} env - 当前环境。
 * @param {string} endpoint - 路由前缀。
 * @param {string} method - 方法名。
 * @param {object} payload - 请求体。
 * @returns {Promise<object>} 宿主响应。
 */
async function defaultRpc(env, endpoint, method, payload) {
  if (method === 'openviking/status') return { ok: true, value: env.fixtures.status }
  if (method === 'openviking/tasks/repair') return { ok: true, value: env.fixtures.repair }
  if (method === 'openviking/session') {
    const action = payload?.action ?? 'status'
    if (action === 'status') return { ok: true, value: env.fixtures.session }
    if (action === 'commit') {
      return { ok: true, value: { ok: true, taskId: 'demo-task-9999', sessionId: payload?.sessionId ?? 'demo-0001' } }
    }
    if (action === 'sync') {
      env.fixtures.session.sync = { ...env.fixtures.session.sync, phase: 'compacting' }
      return { ok: true, value: { ok: true, started: true, sync: env.fixtures.session.sync } }
    }
    if (action === 'task') return { ok: true, value: env.fixtures.task }
    if (action === 'diag') return { ok: true, value: { ok: true } }
    throw new Error(`unexpected openviking/session action: ${action}`)
  }
  throw new Error(`unexpected rpc: ${method} (${endpoint})`)
}

/**
 * 执行 bundle 并调用插件的 apply。
 * @param {object} env - createEnvironment 返回的环境。
 * @returns {Promise<object>} bundle 的 exports。
 */
export async function loadPlugin(env) {
  if (env.loaded) throw new Error('loadPlugin called twice on one environment')
  vm.runInThisContext(env.sourceText, { filename: env.bundlePath })
  if (!env.module) throw new Error('bundle did not call window.__ModuleLoader__.load')
  if (typeof env.module.exports?.apply !== 'function') throw new Error('bundle exports.apply missing')
  env.loaded = true
  env.module.exports.apply(env.ctx)
  return env.module.exports
}

/**
 * 挂载某个 slot 最后注册的组件。
 * @param {object} env - 当前环境。
 * @param {string} slotName - slot 名。
 * @param {object} props - 传给组件的 props。
 * @returns {{container: HTMLElement, unmount: () => void}} 视图句柄。
 */
export function renderSlot(env, slotName, props = {}) {
  const entry = env.registered.filter((item) => item.name === slotName).at(-1)
  if (!entry?.component) throw new Error(`slot not registered: ${slotName}`)
  return mountComponent(env, entry.component, props)
}

/**
 * 直接挂载一个组件（迁移旧 render-check 时用）。
 * @param {object} env - 当前环境。
 * @param {Function} component - React 组件。
 * @param {object} props - 组件 props。
 * @returns {{container: HTMLElement, unmount: () => void}} 视图句柄。
 */
export function mountComponent(env, component, props = {}) {
  const container = env.document.createElement('div')
  env.document.body.appendChild(container)
  const root = ReactDOMClient.createRoot(container)
  act(() => {
    root.render(React.createElement(component, props))
  })
  const view = {
    container,
    unmount: once(() => {
      act(() => root.unmount())
      container.remove()
    }),
  }
  env.roots.push(view)
  return view
}

/**
 * 触发一次点击（不自动等待，调用方负责 await flush）。
 * @param {object} env - 当前环境。
 * @param {Element} element - 目标元素。
 */
export function click(env, element) {
  if (!element) throw new Error('click target is missing')
  act(() => {
    element.dispatchEvent(new env.window.MouseEvent('click', { bubbles: true, cancelable: true }))
  })
}

/**
 * 等两个 macrotask，让 React 提交与 mock RPC 落地。
 * @param {object} env - 当前环境。
 */
export async function wait(env, ms) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms))
  })
}

export async function flush(env) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

/**
 * 逆序执行 effect cleanup、卸载 root、恢复全局、关闭 jsdom。
 * @param {object} env - 当前环境。
 */
export function cleanup(env) {
  for (const view of [...env.roots].reverse()) {
    try {
      view.unmount()
    } catch {
      /* 卸载失败不应掩盖真正的断言失败 */
    }
  }
  env.roots.length = 0
  for (const dispose of [...env.cleanups].reverse()) {
    try {
      dispose()
    } catch {
      /* 同上 */
    }
  }
  env.cleanups.length = 0
  try {
    env.cleanupGlobals()
  } catch {
    /* 恢复全局失败也不掩盖断言 */
  }
  try {
    env.window.close()
  } catch {
    /* jsdom 已关闭 */
  }
}