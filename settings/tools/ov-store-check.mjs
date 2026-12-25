import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const out = join(process.cwd(), 'tools', 'node_modules', '.cache', 'ov-store.cjs')
mkdirSync(dirname(out), { recursive: true })
await build({ entryPoints: ['src/ovStore.ts'], bundle: true, format: 'cjs', platform: 'node', target: 'node22', outfile: out, external: ['react'], logLevel: 'silent' })
// Capture the production timer functions through a brand-checking wrapper. The
// browser's setInterval is a host function: it throws `Illegal invocation` when
// called with a non-window `this`, which is exactly the failure the real GUI hit.
const realSetInterval = globalThis.setInterval
const realClearInterval = globalThis.clearInterval
globalThis.setInterval = function (fn, ms, ...args) {
  if (this !== globalThis) throw new TypeError('Illegal invocation')
  return realSetInterval.call(globalThis, fn, ms, ...args)
}
globalThis.clearInterval = function (id) {
  if (this !== globalThis) throw new TypeError('Illegal invocation')
  return realClearInterval.call(globalThis, id)
}
const { createOvStore } = require(out)
// The bundle captured the wrappers above; restore the real functions so the
// fixed code's `globalThis.setInterval` path still schedules a real timer.
globalThis.setInterval = realSetInterval
globalThis.clearInterval = realClearInterval

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const STATUS = { connected: true, url: 'http://ov', tasks: { counts: { failed: 2 } } }
const assertCall = (call) => assert.deepEqual(call, { api: '/api', endpoint: 'openviking/status', payload: {} })

function makeClock() {
  let id = 0
  const timers = new Map()
  return {
    setInterval(fn, ms) { const key = ++id; timers.set(key, { fn, ms }); return key },
    clearInterval(key) { timers.delete(key) },
    fire() { for (const timer of [...timers.values()]) timer.fn() },
    delays() { return [...timers.values()].map((timer) => timer.ms) },
  }
}
function makeVisibility() {
  const listeners = new Set()
  return {
    hidden: false,
    addEventListener(_type, cb) { listeners.add(cb) },
    removeEventListener(_type, cb) { listeners.delete(cb) },
    setHidden(value) {
      this.hidden = value
      for (const cb of [...listeners]) cb()
    },
    listenerCount() { return listeners.size },
  }
}
function makeCtx(status = STATUS) {
  const calls = []
  return {
    calls,
    ctx: {
      connection: {
        rpc: {
          async call(api, endpoint, payload) {
            calls.push({ api, endpoint, payload })
            return { ok: true, value: status }
          },
        },
      },
    },
  }
}
/** 手动控制每个 RPC 何时 resolve，用来制造 stale / 在飞状态。 */
function makeDeferredCtx() {
  const calls = []
  let resolveNext = null
  return {
    calls,
    ctx: {
      connection: {
        rpc: {
          call(api, endpoint, payload) {
            calls.push({ api, endpoint, payload })
            return new Promise((resolve) => { resolveNext = resolve })
          },
        },
      },
    },
    resolve(value = STATUS) {
      const done = resolveNext
      assert.ok(done, 'deferred RPC has a pending call')
      resolveNext = null
      done({ ok: true, value })
    },
  }
}

// 1) 共享轮询 / 可见性 / 引用计数 / 快照与请求形状
{
  const clock = makeClock()
  const visibility = makeVisibility()
  const { ctx, calls } = makeCtx()
  const store = createOvStore({ scheduler: clock, visibility })
  store.attach(ctx)

  const seen = []
  const unsubA = store.subscribe(() => seen.push(store.getSnapshot()))
  const unsubB = store.subscribe(() => seen.push(store.getSnapshot()))
  await flush()
  assert.equal(calls.length, 1, 'two subscribers must share one initial status request')
  assertCall(calls[0])
  assert.deepEqual(clock.delays(), [15000])
  assert.equal(store.getSnapshot().status.connected, true)

  // seen 只在监听器里收集；这里显式断言其语义，而不是只收集不断言。
  assert.ok(seen.length >= 2, 'listeners observe loading and settled snapshots')
  assert.ok(seen.every((snap) => Object.isFrozen(snap)), 'every observed snapshot is frozen')
  for (let i = 1; i < seen.length; i += 1) {
    assert.ok(seen[i].revision >= seen[i - 1].revision, 'revision never decreases')
  }
  assert.equal(seen.at(-1).loading, false, 'last observed snapshot is settled')
  assert.equal(seen.at(-1).status.connected, true, 'last observed snapshot carries status')

  clock.fire()
  await flush()
  assert.equal(calls.length, 2, '15s tick refreshes status')
  assertCall(calls[1])
  visibility.setHidden(true)
  assert.deepEqual(clock.delays(), [], 'hidden clears timer')
  visibility.setHidden(false)
  await flush()
  assert.equal(calls.length, 3, 'visible refreshes immediately')
  assertCall(calls[2])
  assert.deepEqual(clock.delays(), [15000])

  unsubA()
  assert.deepEqual(clock.delays(), [15000], 'one subscriber left keeps timer')
  unsubB()
  assert.deepEqual(clock.delays(), [], 'last unsubscribe stops timer')
}

// 2) 新 epoch：已有订阅者时 attach 必须立即刷新并恢复 timer；旧 epoch 的响应必须丢弃
{
  const clock = makeClock()
  const visibility = makeVisibility()
  const oldCtx = makeDeferredCtx()
  const store = createOvStore({ scheduler: clock, visibility })
  store.attach(oldCtx.ctx)
  store.subscribe(() => {})
  await flush()
  assert.equal(oldCtx.calls.length, 1, 'initial refresh starts on subscribe')
  assertCall(oldCtx.calls[0])

  const next = makeCtx({ connected: false, url: 'http://next', tasks: { counts: { failed: 0 } } })
  store.attach(next.ctx)
  await flush()
  assert.equal(next.calls.length, 1, 'attach with live subscribers refreshes the new ctx immediately')
  assertCall(next.calls[0])
  assert.deepEqual(clock.delays(), [15000], 'attach restores the polling timer for existing subscribers')

  oldCtx.resolve({ connected: false, url: 'http://old', tasks: { counts: { failed: 9 } } })
  await flush()
  assert.equal(store.getSnapshot().status.url, 'http://next', 'stale epoch response is dropped')
  assert.equal(store.getSnapshot().loading, false)

  store.dispose()
  assert.deepEqual(clock.delays(), [], 'dispose clears timer')
  assert.equal(visibility.listenerCount(), 0, 'dispose unbinds visibility listener')
  assert.equal(store.getSnapshot().status, null, 'dispose clears snapshot')
  assert.equal(store.getSnapshot().loading, false, 'disposed snapshot is not a stale loading object')

  visibility.setHidden(false)
  clock.fire()
  await flush()
  assert.equal(next.calls.length, 1, 'disposed store never requests again')
}

// 3) force：在飞时不新增请求，settle 后补发一次尾随刷新
{
  const clock = makeClock()
  const visibility = makeVisibility()
  const deferred = makeDeferredCtx()
  const store = createOvStore({ scheduler: clock, visibility })
  store.attach(deferred.ctx)
  const unsub = store.subscribe(() => {})
  await flush()
  assert.equal(deferred.calls.length, 1)

  void store.refreshStatus({ force: true })
  assert.equal(deferred.calls.length, 1, 'force during in-flight does not start a second request')

  deferred.resolve({ connected: false, url: 'http://first', tasks: { counts: { failed: 1 } } })
  await flush()
  assert.equal(deferred.calls.length, 2, 'force schedules exactly one trailing refresh')
  assertCall(deferred.calls[1])

  deferred.resolve({ connected: true, url: 'http://second', tasks: { counts: { failed: 0 } } })
  await flush()
  assert.equal(store.getSnapshot().status.url, 'http://second', 'trailing refresh lands')
  assert.equal(store.getSnapshot().loading, false)

  unsub()
  store.dispose()
}

console.log('ov-store-check: global ok')

// 4) 会话通道：同会话多订阅共享一次请求、引用计数停表、runningTask 收紧到 1.5s、退订保留快照
{
  let sessionState = { ok: true, sessionId: 's1', pendingTokens: 12480, threshold: 40000, commitCount: 3, runningTask: null, lastTask: null, sync: { phase: 'idle' }, error: '' }
  let sessionCalls = 0
  const sessionClock = makeClock()
  const sessionVisibility = makeVisibility()
  const sessionStore = createOvStore({ scheduler: sessionClock, visibility: sessionVisibility })
  const sessionCtx = {
    connection: {
      rpc: {
        async call(_api, endpoint, payload) {
          if (endpoint !== 'openviking/session') throw new Error('unexpected ' + endpoint)
          sessionCalls += 1
          assert.deepEqual(payload, { action: 'status', sessionId: 's1' }, 'session status request shape')
          return { ok: true, value: sessionState }
        },
      },
    },
  }
  sessionStore.attach(sessionCtx)
  const seenSession = []
  const off1 = sessionStore.subscribeSession('s1', () => seenSession.push(sessionStore.getSessionSnapshot('s1')))
  const off2 = sessionStore.subscribeSession('s1', () => seenSession.push(sessionStore.getSessionSnapshot('s1')))
  await flush()
  assert.equal(sessionCalls, 1, 'two subscribers on same session share one request')
  assert.equal(sessionStore.getSessionSnapshot('s1').state.pendingTokens, 12480)
  assert.equal(sessionStore.getSessionSnapshot('s1').phase, 'ready')
  assert.deepEqual(sessionClock.delays(), [10000])
  assert.ok(seenSession.length >= 2, 'session listeners observe loading and settled snapshots')
  assert.ok(seenSession.every((snap) => Object.isFrozen(snap)), 'every observed session snapshot is frozen')
  for (let i = 1; i < seenSession.length; i += 1) {
    assert.ok(seenSession[i].revision >= seenSession[i - 1].revision, 'session revision never decreases')
  }

  sessionState = { ...sessionState, runningTask: { taskId: 't1', stage: 'embedding' } }
  sessionClock.fire()
  await flush()
  assert.equal(sessionCalls, 2)
  assert.deepEqual(sessionClock.delays(), [1500], 'running task tightens poll to 1.5s')

  off1()
  assert.deepEqual(sessionClock.delays(), [1500])
  off2()
  assert.deepEqual(sessionClock.delays(), [], 'last session unsubscribe stops timer')
  assert.equal(sessionStore.getSessionSnapshot(undefined).state, null, 'undefined session is frozen empty')
  assert.equal(sessionStore.getSessionSnapshot(undefined).phase, 'idle')
  assert.ok(Object.isFrozen(sessionStore.getSessionSnapshot(undefined)), 'empty session snapshot is frozen')
  assert.equal(sessionStore.getSessionSnapshot('s1').state.pendingTokens, 12480, 'snapshot is retained after the last unsubscribe')

  // 再次打开同一会话：先给旧值，再立即刷新一次
  const before = sessionCalls
  const off3 = sessionStore.subscribeSession('s1', () => {})
  assert.equal(sessionStore.getSessionSnapshot('s1').state.pendingTokens, 12480, 'reopening shows the retained snapshot')
  await flush()
  assert.equal(sessionCalls, before + 1, 'reopening a session refreshes immediately')
  off3()
  assert.deepEqual(sessionClock.delays(), [], 'closing the reopened session stops the timer again')
  sessionStore.dispose()
}

// 5) 会话通道：hidden 暂停、可见即刷新、失败保留旧 state 并写 pollError、恢复后清除
{
  const clock = makeClock()
  const visibility = makeVisibility()
  const STATE = { ok: true, sessionId: 's1', pendingTokens: 100, threshold: 40000, commitCount: 0, runningTask: null, lastTask: null, sync: { phase: 'idle' }, error: '' }
  let reply = { ok: true, value: STATE }
  let calls = 0
  const store = createOvStore({ scheduler: clock, visibility })
  store.attach({ connection: { rpc: { async call() { calls += 1; return reply } } } })
  const off = store.subscribeSession('s1', () => {})
  await flush()
  assert.equal(calls, 1)
  assert.deepEqual(clock.delays(), [10000])

  visibility.setHidden(true)
  assert.deepEqual(clock.delays(), [], 'hidden stops session polling even with no global subscribers')
  visibility.setHidden(false)
  await flush()
  assert.equal(calls, 2, 'becoming visible refreshes the session immediately')
  assert.deepEqual(clock.delays(), [10000])

  reply = { ok: false, error: { message: 'rpc down' } }
  clock.fire()
  await flush()
  let snap = store.getSessionSnapshot('s1')
  assert.equal(calls, 3)
  assert.equal(snap.pollError, 'rpc down')
  assert.equal(snap.error, 'rpc down')
  assert.equal(snap.state.pendingTokens, 100, 'failed poll keeps the previous state')
  assert.equal(snap.phase, 'ready', 'a transient poll failure does not turn a ready session red')
  assert.deepEqual(clock.delays(), [10000], 'failed poll keeps the normal cadence')

  reply = { ok: true, value: { ...STATE, pendingTokens: 200 } }
  clock.fire()
  await flush()
  snap = store.getSessionSnapshot('s1')
  assert.equal(snap.state.pendingTokens, 200)
  assert.equal(snap.pollError, '', 'a recovered poll clears pollError')
  assert.equal(snap.error, '')
  off()
  store.dispose()
}

// 6) 会话通道：stale 响应丢弃、attach/dispose 清理会话定时器与监听器
{
  const clock = makeClock()
  const visibility = makeVisibility()
  const pending = []
  let calls = 0
  const store = createOvStore({ scheduler: clock, visibility })
  store.attach({ connection: { rpc: { call(_api, _endpoint, payload) { calls += 1; return new Promise((resolve) => pending.push({ resolve, payload })) } } } })
  const off = store.subscribeSession('s1', () => {})
  assert.equal(pending.length, 1)

  // 退订后立刻重开：新 epoch 必须重新请求，旧响应不得覆盖新值
  off()
  const off2 = store.subscribeSession('s1', () => {})
  assert.equal(pending.length, 2, 'reopening starts a fresh request even if the previous one is still in flight')
  pending[1].resolve({ ok: true, value: { ok: true, sessionId: 's1', pendingTokens: 222, threshold: 40000, sync: { phase: 'idle' } } })
  await flush()
  assert.equal(store.getSessionSnapshot('s1').state.pendingTokens, 222)
  pending[0].resolve({ ok: true, value: { ok: true, sessionId: 's1', pendingTokens: 111, threshold: 40000, sync: { phase: 'idle' } } })
  await flush()
  assert.equal(store.getSessionSnapshot('s1').state.pendingTokens, 222, 'stale epoch response is dropped')
  off2()
  assert.deepEqual(clock.delays(), [])

  // 有在飞订阅时 attach：停表、重置通道，旧订阅退订不得抛错
  const off3 = store.subscribeSession('s1', () => {})
  assert.deepEqual(clock.delays(), [10000])
  store.attach({ connection: { rpc: { async call() { calls += 1; return { ok: true, value: { ok: true, sessionId: 's1' } } } } } })
  assert.deepEqual(clock.delays(), [], 'attach clears session timers')
  assert.equal(store.getSessionSnapshot('s1').state, null, 'attach resets the session channel')
  off3()

  const off4 = store.subscribeSession('s1', () => {})
  await flush()
  assert.deepEqual(clock.delays(), [10000])
  const callsBeforeDispose = calls
  store.dispose()
  assert.deepEqual(clock.delays(), [], 'dispose clears session timers')
  assert.equal(visibility.listenerCount(), 0, 'dispose unbinds the visibility listener')
  assert.equal(store.getSessionSnapshot('s1').state, null, 'dispose leaves no session snapshot')
  visibility.setHidden(false)
  clock.fire()
  await flush()
  assert.equal(calls, callsBeforeDispose, 'a disposed store never requests again')
  off4()
}

// 7) force：无在飞时立即刷新；在飞时排队一次尾随刷新（Task 4 动作后强制刷新依赖它）
{
  const clock = makeClock()
  const visibility = makeVisibility()
  const pending = []
  let calls = 0
  const store = createOvStore({ scheduler: clock, visibility })
  store.attach({ connection: { rpc: { call() { calls += 1; return new Promise((resolve) => pending.push(resolve)) } } } })
  store.subscribeSession('s1', () => {})
  assert.equal(calls, 1)
  void store.refreshSession('s1', { force: true })
  assert.equal(calls, 1, 'force does not stack a second request while one is in flight')
  pending[0]({ ok: true, value: { ok: true, sessionId: 's1', pendingTokens: 1 } })
  await flush()
  assert.equal(calls, 2, 'the queued refresh runs as soon as the in-flight request settles')
  assert.deepEqual(clock.delays(), [10000])
  pending[1]({ ok: true, value: { ok: true, sessionId: 's1', pendingTokens: 2 } })
  await flush()
  assert.equal(store.getSessionSnapshot('s1').state.pendingTokens, 2)
  void store.refreshSession('s1', { force: true })
  assert.equal(calls, 3, 'force refreshes immediately when nothing is in flight')
  pending[2]({ ok: true, value: { ok: true, sessionId: 's1', pendingTokens: 3 } })
  await flush()
  assert.equal(store.getSessionSnapshot('s1').state.pendingTokens, 3)
  store.dispose()
}

console.log('ov-store-check: session ok')

// 8) Task 3 review Important 回归：同步 throw 不得把会话通道卡死
//    旧实现把 async IIFE 的返回值（此时已 resolve）写进 inFlight，finally 先于赋值执行，
//    之后每次定时器都复用一个已完成的 Promise，通道永久不再发请求。
{
  const clock = makeClock()
  const visibility = makeVisibility()
  let calls = 0
  const store = createOvStore({ scheduler: clock, visibility })
  store.attach({
    connection: {
      rpc: {
        call() {
          calls += 1
          throw new Error('sync boom')
        },
      },
    },
  })
  const off = store.subscribeSession('s1', () => {})
  await flush()
  assert.equal(calls, 1, 'the first failing tick fires exactly once')
  assert.equal(store.getSessionSnapshot('s1').pollError, 'sync boom', 'sync throw is recorded as pollError')
  assert.equal(store.getSessionSnapshot('s1').phase, 'error', 'a channel that never got state turns error')
  assert.deepEqual(clock.delays(), [10000], 'a sync throw still restores the session timer')

  clock.fire()
  await flush()
  assert.ok(calls >= 2, 'a sync throw must not leave a resolved promise blocking the channel')
  assert.equal(store.getSessionSnapshot('s1').pollError, 'sync boom', 'the retry failure is recorded again')
  off()
  store.dispose()
}
console.log('ov-store-check: sync-throw ok')

// 9) 动作：commit 成功后立即按 taskId 轮询，终态停表；sync 清 compacting；终态后允许再次 commit
{
  const actions = []
  let taskStatus = 'queued'
  let taskCalls = 0
  const actionClock = makeClock()
  const actionStore = createOvStore({ scheduler: actionClock, visibility: makeVisibility() })
  actionStore.attach({
    connection: {
      rpc: {
        async call(_api, endpoint, payload) {
          if (endpoint !== 'openviking/session') throw new Error('unexpected ' + endpoint)
          actions.push(payload.action)
          if (payload.action === 'status') return { ok: true, value: { ok: true, sessionId: 's1', pendingTokens: 1, threshold: 40000, sync: { phase: 'idle' } } }
          if (payload.action === 'commit') return { ok: true, value: { ok: true, taskId: 'task-1' } }
          if (payload.action === 'sync') return { ok: true, value: { ok: true } }
          if (payload.action === 'task') {
            taskCalls += 1
            return { ok: true, value: { status: taskStatus, stage: 'extracting', totalTokens: 12, memoriesWritten: 1 } }
          }
          return { ok: true, value: {} }
        },
      },
    },
  })
  const off = actionStore.subscribeSession('s1', () => {})
  await flush()
  const commit = await actionStore.commit('s1')
  assert.equal(commit.ok, true)
  assert.equal(commit.taskId, 'task-1')
  assert.ok(actions.includes('commit'))
  assert.equal(actionStore.getSessionSnapshot('s1').taskId, 'task-1')
  assert.equal(actionStore.getSessionSnapshot('s1').busy, false, 'commit settles busy once the RPC returns')
  assert.equal(actionStore.getSessionSnapshot('s1').action, null, 'commit clears the action once the RPC returns')
  assert.deepEqual(actionClock.delays().slice().sort((a, b) => a - b), [1500, 10000], 'separate task timer (1.5s) and status timer (10s)')
  await flush()
  assert.ok(taskCalls >= 1, 'commit starts task polling immediately')

  taskStatus = 'completed'
  actionClock.fire()
  await flush()
  assert.equal(actionStore.getSessionSnapshot('s1').progress.phase, 'done', 'task terminal phase stops polling')
  const taskCallsAfterDone = taskCalls
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.equal(taskCalls, taskCallsAfterDone, 'no task polling after terminal')
  actionClock.fire()
  await flush()
  assert.equal(taskCalls, taskCallsAfterDone, 'the task timer is cleared, not merely paused')
  assert.ok(!actionClock.delays().includes(1500), 'terminal task restores the idle 10s status cadence')

  const sync = await actionStore.sync('s1')
  assert.equal(sync.ok, true)
  assert.deepEqual(Object.keys(sync).sort(), ['ok'], 'sync outcome carries no taskId')
  assert.ok(actions.includes('sync'))
  assert.equal(actionStore.getSessionSnapshot('s1').compacting, false)
  assert.equal(actionStore.getSessionSnapshot('s1').action, null)

  const second = await actionStore.commit('s1')
  assert.equal(second.ok, true, 'new commit after previous terminal is allowed')
  off()
  actionStore.dispose()
}

// 10) 动作：在飞时 busy 直接忽略，不叠加第二个请求
{
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const calls = []
  const busyStore = createOvStore({ scheduler: makeClock(), visibility: makeVisibility() })
  busyStore.attach({ connection: { rpc: { call(_api, _endpoint, payload) { calls.push(payload.action); return gate.then(() => ({ ok: true, value: { ok: true } })) } } } })
  busyStore.subscribeSession('s1', () => {})
  const first = busyStore.sync('s1')
  const second = await busyStore.commit('s1')
  assert.deepEqual(second, { ok: false, reason: 'busy', ignored: true })
  assert.equal(calls.filter((action) => action === 'commit').length, 0, 'busy ignore must not send the RPC')
  assert.equal(busyStore.getSessionSnapshot('s1').action, 'sync', 'the first action keeps the channel')
  release()
  await first
  assert.equal(busyStore.getSessionSnapshot('s1').action, null, 'the first action clears after settling')
  assert.equal(busyStore.getSessionSnapshot('s1').compacting, false)
  busyStore.dispose()
}

// 11) 动作：无会话 / 已销毁 / hidden 不阻止显式动作
{
  const clock = makeClock()
  const visibility = makeVisibility()
  let calls = 0
  const store = createOvStore({ scheduler: clock, visibility })
  store.attach({ connection: { rpc: { async call() { calls += 1; return { ok: true, value: { ok: true } } } } } })
  assert.deepEqual(await store.commit(undefined), { ok: false, reason: 'no-session' })
  assert.deepEqual(await store.sync(''), { ok: false, reason: 'no-session' })
  assert.deepEqual(await store.retry(undefined), { ok: false, reason: 'no-session' })
  assert.equal(calls, 0, 'no-session actions never hit the RPC')

  store.subscribeSession('s1', () => {})
  await flush()
  visibility.setHidden(true)
  const before = calls
  const hiddenSync = await store.sync('s1')
  assert.equal(hiddenSync.ok, true, 'hidden pauses polling but does not block explicit actions')
  assert.ok(calls > before)

  store.dispose()
  assert.deepEqual(await store.sync('s1'), { ok: false, reason: 'disposed' })
}

// 12) 动作：错误信封与 value.ok===false 都写 actionError；clearActionError 可清
{
  const clock = makeClock()
  const calls = []
  let reply = { ok: false, error: { message: 'rpc down' } }
  const store = createOvStore({ scheduler: clock, visibility: makeVisibility() })
  const ctx = {
    connection: {
      rpc: {
        async call(_api, _endpoint, payload) {
          calls.push(payload.action)
          if (payload.action === 'status') return { ok: true, value: { ok: true, sessionId: 's1', sync: { phase: 'idle' } } }
          return reply
        },
      },
    },
  }
  store.attach(ctx)
  store.subscribeSession('s1', () => {})
  await flush()

  const failedCommit = await store.commit('s1')
  assert.deepEqual(failedCommit, { ok: false, reason: 'error', error: 'rpc down' })
  let snap = store.getSessionSnapshot('s1')
  assert.equal(snap.actionError, 'rpc down')
  assert.equal(snap.action, null)
  assert.equal(snap.busy, false)
  assert.equal(snap.error, 'rpc down', 'actionError wins the derived error')
  assert.equal(snap.taskId, '', 'a failed commit leaves no task id')

  reply = { ok: true, value: { ok: false, error: 'server busy' } }
  const failedSync = await store.sync('s1')
  assert.deepEqual(failedSync, { ok: false, reason: 'error', error: 'server busy' })
  snap = store.getSessionSnapshot('s1')
  assert.equal(snap.actionError, 'server busy')
  assert.equal(snap.compacting, false, 'failed sync clears compacting')
  assert.equal(snap.action, null)

  store.clearActionError('s1')
  assert.equal(store.getSessionSnapshot('s1').actionError, '')
  assert.equal(store.getSessionSnapshot('s1').error, '', 'clearing actionError recomputes the derived error')

  reply = { ok: true, value: { ok: true } }
  const retried = await store.retry('s1')
  assert.equal(retried.ok, true)
  assert.equal(calls.filter((action) => action === 'sync').length, 2, 'retry replays the last action (sync)')
  store.dispose()
}

// 13) 动作：retry 按 lastAction 重放 commit；任务失败后 actionError 为空也回到 commit
{
  const clock = makeClock()
  const calls = []
  let actionReply = { ok: true, value: { ok: true, taskId: 'task-r' } }
  let taskReply = { ok: true, value: { status: 'completed' } }
  const store = createOvStore({ scheduler: clock, visibility: makeVisibility() })
  store.attach({
    connection: {
      rpc: {
        async call(_api, _endpoint, payload) {
          calls.push(payload.action)
          if (payload.action === 'status') return { ok: true, value: { ok: true, sessionId: 's1', sync: { phase: 'idle' } } }
          if (payload.action === 'task') return taskReply
          return actionReply
        },
      },
    },
  })
  store.subscribeSession('s1', () => {})
  await flush()

  actionReply = { ok: false, error: { message: 'commit down' } }
  const failed = await store.commit('s1')
  assert.equal(failed.ok, false)
  actionReply = { ok: true, value: { ok: true, taskId: 'task-r' } }
  const retriedCommit = await store.retry('s1')
  assert.equal(retriedCommit.ok, true)
  assert.equal(retriedCommit.taskId, 'task-r')
  assert.equal(calls.filter((action) => action === 'commit').length, 2, 'retry replays commit')
  await flush()

  // 任务返回 failed 且 actionError 为空：retry 仍应回到 commit
  taskReply = { ok: true, value: { status: 'failed', error: 'extract failed' } }
  await store.commit('s1')
  await flush()
  assert.equal(store.getSessionSnapshot('s1').progress.phase, 'failed')
  const retriedAfterTaskFailure = await store.retry('s1')
  assert.equal(retriedAfterTaskFailure.ok, true)
  assert.equal(calls.filter((action) => action === 'commit').length, 4, 'retry after a failed task re-commits')
  store.dispose()
}

// 14) 任务轮询：ok:false / 404 / throw 一律置 failed 且不自动重试
{
  const clock = makeClock()
  let taskReply = { ok: false, error: { message: 'task 404', code: 404 } }
  let taskCalls = 0
  const store = createOvStore({ scheduler: clock, visibility: makeVisibility() })
  store.attach({
    connection: {
      rpc: {
        async call(_api, _endpoint, payload) {
          if (payload.action === 'status') return { ok: true, value: { ok: true, sessionId: 's1', sync: { phase: 'idle' } } }
          if (payload.action === 'commit') return { ok: true, value: { ok: true, taskId: 'task-x' } }
          if (payload.action === 'task') {
            taskCalls += 1
            if (taskReply === 'throw') throw new Error('task socket died')
            return taskReply
          }
          return { ok: true, value: { ok: true } }
        },
      },
    },
  })
  store.subscribeSession('s1', () => {})
  await flush()
  await store.commit('s1')
  await flush()
  assert.equal(taskCalls, 1)
  let snap = store.getSessionSnapshot('s1')
  assert.equal(snap.progress.phase, 'failed')
  assert.equal(snap.progress.error, 'task 404')
  const afterFail = taskCalls
  clock.fire()
  await flush()
  assert.equal(taskCalls, afterFail, 'a failed task is not retried automatically')
  assert.equal(store.getSessionSnapshot('s1').progress.phase, 'failed', 'the failure sticks across status polls')
  store.dispose()

  // throw 变体
  const throwClock = makeClock()
  let throwCalls = 0
  const throwStore = createOvStore({ scheduler: throwClock, visibility: makeVisibility() })
  throwStore.attach({
    connection: {
      rpc: {
        async call(_api, _endpoint, payload) {
          if (payload.action === 'status') return { ok: true, value: { ok: true, sessionId: 's2', sync: { phase: 'idle' } } }
          if (payload.action === 'commit') return { ok: true, value: { ok: true, taskId: 'task-y' } }
          throwCalls += 1
          throw new Error('task socket died')
        },
      },
    },
  })
  throwStore.subscribeSession('s2', () => {})
  await flush()
  await throwStore.commit('s2')
  await flush()
  snap = throwStore.getSessionSnapshot('s2')
  assert.equal(snap.progress.phase, 'failed')
  assert.equal(snap.progress.error, 'task socket died')
  const afterThrow = throwCalls
  throwClock.fire()
  await flush()
  assert.equal(throwCalls, afterThrow, 'a throwing task is not retried automatically')
  throwStore.dispose()
}

// 15) 任务轮询：同一时刻只允许一个 task 在飞；dispose 清掉任务定时器
{
  const clock = makeClock()
  let taskCalls = 0
  let resolveTask
  const store = createOvStore({ scheduler: clock, visibility: makeVisibility() })
  store.attach({
    connection: {
      rpc: {
        call(_api, _endpoint, payload) {
          if (payload.action === 'status') return Promise.resolve({ ok: true, value: { ok: true, sessionId: 's1', sync: { phase: 'idle' } } })
          if (payload.action === 'commit') return Promise.resolve({ ok: true, value: { ok: true, taskId: 'task-z' } })
          taskCalls += 1
          return new Promise((resolve) => { resolveTask = resolve })
        },
      },
    },
  })
  store.subscribeSession('s1', () => {})
  await flush()
  await store.commit('s1')
  await flush()
  assert.equal(taskCalls, 1, 'the first task tick starts immediately')
  clock.fire()
  await flush()
  assert.equal(taskCalls, 1, 'a tick while the task request is in flight is coalesced')
  resolveTask({ ok: true, value: { status: 'running', stage: 'embedding' } })
  await flush()
  assert.equal(store.getSessionSnapshot('s1').progress.phase, 'running')
  clock.fire()
  await flush()
  assert.equal(taskCalls, 2)
  store.dispose()
  assert.deepEqual(clock.delays(), [], 'dispose clears both the status and task timers')
  clock.fire()
  await flush()
  assert.equal(taskCalls, 2, 'a disposed store never polls a task again')
}

// 16) 任务轮询随 hidden 暂停 / visible 恢复；退订停、重订续
{
  const clock = makeClock()
  const visibility = makeVisibility()
  const calls = []
  const store = createOvStore({ scheduler: clock, visibility })
  store.attach({
    connection: {
      rpc: {
        async call(_api, _endpoint, payload) {
          calls.push(payload.action)
          if (payload.action === 'status') return { ok: true, value: { ok: true, sessionId: 's1', sync: { phase: 'idle' } } }
          if (payload.action === 'commit') return { ok: true, value: { ok: true, taskId: 'task-h' } }
          if (payload.action === 'task') return { ok: true, value: { status: 'running', stage: 'embedding' } }
          return { ok: true, value: { ok: true } }
        },
      },
    },
  })
  const taskCalls = () => calls.filter((action) => action === 'task').length
  const off = store.subscribeSession('s1', () => {})
  await flush()
  await store.commit('s1')
  await flush()
  const afterCommit = taskCalls()
  assert.ok(afterCommit >= 1)

  visibility.setHidden(true)
  assert.equal(store.getSessionSnapshot('s1').progress.phase, 'running')
  clock.fire()
  await flush()
  assert.equal(taskCalls(), afterCommit, 'hidden pauses task polling')
  assert.deepEqual(clock.delays(), [], 'hidden clears both timers')

  visibility.setHidden(false)
  await flush()
  assert.equal(taskCalls(), afterCommit + 1, 'visible resumes task polling immediately')
  assert.ok(clock.delays().includes(1500))

  off()
  const afterOff = taskCalls()
  clock.fire()
  await flush()
  assert.equal(taskCalls(), afterOff, 'unsubscribe stops task polling')
  const off2 = store.subscribeSession('s1', () => {})
  await flush()
  assert.equal(taskCalls(), afterOff + 1, 'resubscribe resumes polling a non-terminal task')
  off2()
  store.dispose()
}

console.log('ov-store-check: actions ok')

/**
 * Regression for the real-browser `Illegal invocation` crash: the production
 * scheduler must invoke `setInterval`/`clearInterval` with `window` as `this`.
 * The bundle captured brand-checking wrappers at require time; a bare
 * `{ setInterval, clearInterval }` call throws here, while the fixed
 * `globalThis.setInterval(...)` path passes.
 */
{
  const calls = []
  const store = createOvStore()
  store.attach({
    connection: {
      rpc: {
        async call(_api, _endpoint) {
          calls.push('status')
          return { ok: true, value: {} }
        },
      },
    },
  })
  let error = null
  let off = null
  try {
    off = store.subscribe(() => {})
  } catch (cause) {
    error = cause
  }
  off?.()
  store.dispose()
  assert.equal(error, null, `default scheduler must call host timers with window this: ${String(error)}`)
  assert.equal(calls.length, 1, 'first subscribe refreshes global status exactly once')
  console.log('ov-store-check: host timer binding ok')
}