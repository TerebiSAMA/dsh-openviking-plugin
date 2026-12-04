# OpenViking 四区域信息架构与统一进度条 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** 把 OpenViking 插件从 6 个入口、3 份完整仪表盘、4 类独立轮询，收敛为「顶部只读状态、右侧当前会话操作台、左侧全局页、设置配置页」，并用一套 `ovStore` 与三个进度原语统一状态、轮询和视觉语义。

**Architecture:** 先抽出纯类型/格式化函数与模块级 store，再用 TDD 逐个替换 UI 面：`SessionPanel` 取代右侧完整视图，`TopStatusChip` 取代会话标题行的可点击同步芯片并删除 `conversation.view`，`GlobalPage` 承接 6 个页签，`SettingsSection` 只保留配置/诊断。所有面共享同一 store 快照；旧 `useOvSync`/`useOvStatus` 在迁移完成后删除。

**Tech Stack:** React 18、TypeScript（esbuild 转译）、DSH client slots/primitives、jsdom + `node:assert`（render-check）、esbuild + `react-dom/server`（纯组件测试）、Node 22。

**Spec:** 《OpenViking 信息架构与进度条统一建议》（主文档：《OpenViking 插件顶部与侧边栏状态入口》§23）

---

## Global Constraints

- 仓库：`<本地来源仓库>`。包 id 保持 `@openviking/dsh-openviking-settings`，版本仍为 `0.2.0`；本计划不发布新版本。
- 不新增运行时依赖；复用现有 `react@18.3.1`、`esbuild`、`jsdom`。不要引入状态库、路由库或 UI 组件库。
- 所有 UI 文案必须走 `ctx.locale` / `t()`；新增 key 同时补 `zh`、`en`、`ja`、`es`、`fr`、`de`、`ru`、`pt` 八个字典（非中英可用英文值）。
- 只使用 `--dsw-alias-*` 主题令牌；不得写死颜色。明暗主题、`prefers-reduced-motion` 都必须可用。
- 插件 UI 不得用 iframe 承载宿主 HTML；`StudioFrame` 是唯一例外（OpenViking Studio 外部页面）。不得 import 其他 Harness Client 包当模块；只用 `ctx.slots`/`ctx.locale`/`ctx.connection`/`ctx.layout`。
- 每个 slot 注册都必须经 `ctx.effect(() => ctx.slots.inject(...))`；store 必须在 `apply()` 里通过 `ctx.effect(() => () => ovStore.dispose(), ...)` 释放。
- 会话 id 为空/undefined 时不轮询、不发动作；必须返回冻结空快照并显示「无会话」而不是「同步失败」。
- 一个 ctx 只能有一个 store；同一会话无论挂几个面，只允许一个状态 timer、一个任务轮询 timer，以及每个动作一个在飞请求；不允许每个 UI 面各起一套。隐藏页面暂停轮询；可见时立即刷新一次再恢复。
- 不修改宿主 `index.js` 的 RPC 协议；配置写入不在本计划范围（宿主没有写路由）。设置页只做只读配置 + 诊断，必须明确标注「只读」。
- 提交步骤使用 `~/.dsh/bin/git` 或 MSYS bash 中的 `git`（PowerShell 的 PATH 里没有 git）。不要用 `write` 直接改 `client.js`；它由 `tools/build-client.mjs` 生成。
- 构建命令：`cd tools && node build-client.mjs`（脚本按自身路径定位根目录）。测试命令：`node tools/unit-check.mjs`、`node tools/ov-store-check.mjs`、`node tools/render-check.mjs`。
- **render-check 加载根 `client.js`，不是 `src`**：任何 `client.tsx`/`styles.ts`/`locales.ts` 改动后，必须先 `cd tools && node build-client.mjs`，再跑 `node tools/render-check.mjs`；否则测的是旧 bundle（Task 7–12 的 Step 4 都按此顺序）。

## Review Focus

1. **首页/无会话**：顶部芯片不能把「没有会话」或「服务未连接」误标成「同步失败」；无 sessionId 时不得每 10 秒打一次空请求。
2. **多面同时打开**：左页、右栏、顶部芯片、设置页同时挂载时，全局 status 与会话 status 请求必须去重；切换会话后旧响应不得落到新会话。
3. **窄右栏**：右侧面板在 280–360px 宽时必须不横向溢出，进度/阶段/按钮可换行；不能给 body 加 `ovview-open` 而隐藏输入区。
4. **只读设置**：没有宿主写接口的阈值/模型/开关必须标为只读，不能渲染成可点击但无效的控件；测试连接必须是真实 RPC。
5. **错误语义与重试**：`actionError > pollError > lastTask.error > state.error`；轮询失败不能把芯片变红；重试只重放本会话上一次动作（commit 或 sync）。

---

## File Structure

**Create**

- `src/ovTypes.ts` — 共享类型：`OvStatus`、`OvSyncState`、`OvCommitProgress`、`OvTask`、`OvTasks`、`OvRepair`、`OvSyncTone`、`OvCommitPhase`、`OvTranslate`、`OvSurfaceProps`。
- `src/ovFormat.ts` — 纯函数：`commitPhase`、`commitFinished`、`causeLabel`、`syncTone`、`formatTokensShort`、`syncLabel`、`pickError`、`flowStepOf`、`stageText`、`FLOW_STEP_ORDER`。
- `src/ovStore.ts` — 模块级 store：全局 status、按 sessionId 的会话通道、动作、轮询、去重、可见性、dispose；导出 `ovStore`、`createOvStore`、`useOvStore`、`useSessionSync`。
- `src/progress.tsx` — `OvMeter`、`OvStageTrail`、`OvStatusDot`。
- `tools/unit-check.mjs` — 纯函数/字典测试。
- `tools/ov-store-check.mjs` — store 状态机/定时器/竞态测试。
- `tools/render-check/harness.mjs` — jsdom、假 ctx、slot 渲染、`renderSlot`/`click`/`flush`/`unmountAll`。
- `tools/render-check/fixtures.mjs` — 状态/会话/任务/修复夹具。
- `tools/render-check/checks.mjs` — P0–P9 断言函数。
- `docs/superpowers/plans/2026-12-03-openviking-ia-refactor.md` — 本文件。

**Modify**

- `src/client.tsx` — 删除 `conversation.view` 注册与 `OpenVikingView`/`SyncButton`/`useOvSync`/`useOvStatus`；新增 `TopStatusChip`、`SessionPanel`、`GlobalPage`、`SettingsSection`；保留既有 `Overview`/`Capture`/`Memory`/`Tasks`/`Components`/`ServerConfig`/`MemoryFlow`/`StatusPanels`/`StudioFrame`。
- `src/styles.ts` — 新增四区域/进度原语样式；删除旧全局面板死 CSS。
- `src/locales.ts` — 新 key + 八字典同步。
- `tools/render-check.mjs` — 变成薄 runner，调用 `tools/render-check/run` 或直接 import checks。
- `tools/build-client.mjs` — 不改；只作为构建命令。

**Delete**

- `conversation.view` 注册块（`client.tsx:183-207`）。
- `OpenVikingView`（`client.tsx:1169-1325`）、`SyncProgress`（1080-1126）、`CommitProgress`（1127-1168）、`SyncButton`（699-773）、`useOvSync`（513-691）、`useOvStatus`（1460-1502）。
- `OpenVikingOverview`（854-930）改名为 `GlobalPage` 并重写；`OpenVikingPanel`（794-803）改名为 `SessionPanel` 并重写；`createSection`（1587-1664）改名为 `SettingsSection` 并重写。
- 旧断言：顶部整页、5/6 页签在右栏、`ovsync-progress*`、`ovview-open`、每组件独立轮询。

---

## Task 1: 抽出共享类型与纯格式化函数

**Files:**
- Create: `src/ovTypes.ts`
- Create: `src/ovFormat.ts`
- Create: `tools/unit-check.mjs`
- Modify: `src/client.tsx:1-56`（类型定义）、`src/client.tsx:426-505`（格式化函数）、`src/client.tsx:938-950`（流水线步骤）、`src/client.tsx:1339-1351`（`stageText`）

**Interfaces:**
- Consumes: 无。
- Produces:
  - `OvTranslate = (key: string, vars?: Record<string, unknown>) => string`
  - `OvTask`、`OvTasks`、`OvRepairItem`、`OvRepair`、`OvStatus`、`OvSyncState`、`OvCommitProgress`、`OvSyncTone = 'idle' | 'pending' | 'running' | 'error'`、`OvCommitPhase = 'compacting' | 'queued' | 'running' | 'done' | 'failed' | 'cancelled'`
  - `commitPhase(status: string): OvCommitPhase`
  - `commitFinished(phase: OvCommitPhase): boolean`
  - `causeLabel(cause: string, t: OvTranslate): string`
  - `syncTone(state: OvSyncState | null): OvSyncTone`
  - `formatTokensShort(value: number): string`
  - `syncLabel(tone: OvSyncTone, state: OvSyncState | null, t: OvTranslate): string`
  - `pickError(input: { actionError?: string; pollError?: string; lastTaskError?: string; stateError?: string }): string`
  - `flowStepOf(stage: string | undefined | null): 'extract' | 'embed' | 'write' | null`
  - `FLOW_STEP_ORDER: readonly ['extract', 'embed', 'write']`
  - `stageText(stage: string | undefined, t: OvTranslate): string`

- [x] **Step 1: 写失败的纯函数测试**

`tools/unit-check.mjs`：

```js
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const out = join(mkdtempSync(join(tmpdir(), 'ov-format-')), 'ovFormat.cjs')
await build({
  entryPoints: ['src/ovFormat.ts'],
  bundle: true,
  format: 'cjs',
  platform: 'node',
  target: 'node22',
  outfile: out,
  logLevel: 'silent',
})
const fmt = require(out)
const t = (key) => key

const tokenCases = [[0, '0'], [-1, '0'], [999, '999'], [1000, '1.0K'], [12480, '12.5K'], [14200, '14.2K'], [1_000_000, '1.0M'], [NaN, '0']]
for (const [input, expected] of tokenCases) assert.equal(fmt.formatTokensShort(input), expected)

assert.equal(fmt.commitPhase('completed'), 'done')
assert.equal(fmt.commitPhase('failed'), 'failed')
assert.equal(fmt.commitPhase('cancelled'), 'cancelled')
assert.equal(fmt.commitPhase('running'), 'running')
assert.equal(fmt.commitPhase('weird'), 'queued')
assert.equal(fmt.commitFinished('done'), true)
assert.equal(fmt.commitFinished('running'), false)

assert.equal(fmt.syncTone(null), 'idle')
assert.equal(fmt.syncTone({ ok: false }), 'error')
assert.equal(fmt.syncTone({ runningTask: { taskId: 't' } }), 'running')
assert.equal(fmt.syncTone({ lastTask: { status: 'failed' } }), 'error')
assert.equal(fmt.syncTone({ pendingTokens: 40000, threshold: 40000 }), 'pending')
assert.equal(fmt.syncTone({ pendingTokens: 1, threshold: 40000 }), 'idle')

assert.equal(fmt.flowStepOf('extracting'), 'extract')
assert.equal(fmt.flowStepOf('embedding'), 'embed')
assert.equal(fmt.flowStepOf('semantic'), 'write')
assert.equal(fmt.flowStepOf('unknown'), null)
assert.equal(JSON.stringify(fmt.FLOW_STEP_ORDER), JSON.stringify(['extract', 'embed', 'write']))
assert.equal(fmt.stageText('extracting', t), 'stageExtracting')
assert.equal(fmt.stageText('', t), 'stageUnknown')
assert.equal(fmt.stageText('custom', t), 'custom')
assert.equal(fmt.syncLabel('pending', { pendingTokens: 12480 }, t), 'syncPending 12.5K')
assert.equal(fmt.pickError({ actionError: 'a', pollError: 'b', lastTaskError: 'c', stateError: 'd' }), 'a')
assert.equal(fmt.pickError({ pollError: 'b', lastTaskError: 'c', stateError: 'd' }), 'b')
assert.equal(fmt.pickError({ lastTaskError: 'c', stateError: 'd' }), 'c')
assert.equal(fmt.pickError({ stateError: 'd' }), 'd')
assert.equal(fmt.pickError({}), '')

console.log('unit-check: ok')
```

- [x] **Step 2: 跑测试确认失败**

Run: `node tools/unit-check.mjs`
Expected: FAIL — `Cannot find module .../src/ovFormat.ts` 或 esbuild 报 entry point not found。

- [x] **Step 3: 创建类型文件并搬函数**

`src/ovTypes.ts` 原样搬 `client.tsx` 的类型（L42-128、L429-445），并加：

```ts
export type OvTranslate = (key: string, vars?: Record<string, unknown>) => string
export type OvSurfaceProps = { ctx: any; t: OvTranslate; sessionId?: string }
```

`src/ovFormat.ts` 搬 `commitPhase`/`commitFinished`/`causeLabel`/`syncTone`/`formatTokensShort`/`syncLabel`/`flowStepOf`/`FLOW_STEP_ORDER`/`stageText`，函数体不改；`stageText` 的 `t` 参数类型改 `OvTranslate`。新增 `pickError`：按 `actionError → pollError → lastTaskError → stateError` 返回第一个非空 trim 值，空则返回 `''`。`client.tsx` 改为从 `./ovTypes.ts`、`./ovFormat.ts` 导入，删除本地定义。

- [x] **Step 4: 跑测试确认通过**

Run: `node tools/unit-check.mjs`
Expected: `unit-check: ok`

- [x] **Step 5: 构建并提交**

Run: `cd tools && node build-client.mjs`
Expected: `built .../client.js (... bytes)`，无 esbuild error。

```bash
~/.dsh/bin/git add src/ovTypes.ts src/ovFormat.ts src/client.tsx tools/unit-check.mjs
~/.dsh/bin/git commit -m "refactor(openviking): extract shared types and formatters"
```

---

## Task 2: 全局 status store（引用计数、去重、可见性）

**Files:**
- Create: `src/ovStore.ts`
- Create: `tools/ov-store-check.mjs`
- Modify: `src/client.tsx:160-355`（`apply` 里 attach/dispose；只加，不删旧 hook）
- Test: `tools/ov-store-check.mjs`

**Interfaces:**
- Consumes: `src/ovTypes.ts` 的 `OvStatus`；`OvTranslate` 不需要。
- Produces:
  - `type OvScheduler = { setInterval(fn: () => void, ms: number): unknown; clearInterval(handle: unknown): void }`
  - `type OvVisibility = { hidden: boolean; addEventListener(type: 'visibilitychange', cb: () => void): void; removeEventListener(type: 'visibilitychange', cb: () => void): void }`
  - `type OvStoreSnapshot = { status: OvStatus | null; error: string; loading: boolean; updatedAt: number; revision: number }`
  - `createOvStore(options?: { scheduler?: OvScheduler; visibility?: OvVisibility }): OvStore`
  - `ovStore: OvStore`
  - `useOvStore(enabled?: boolean): OvStoreSnapshot`
  - `OvStore.attach(ctx: any): void`
  - `OvStore.dispose(): void`
  - `OvStore.getSnapshot(): OvStoreSnapshot`
  - `OvStore.subscribe(listener: () => void): () => void`
  - `OvStore.refreshStatus(opts?: { force?: boolean }): Promise<void>`

- [x] **Step 1: 写失败的全局 store 测试**

`tools/ov-store-check.mjs`（先只覆盖全局部分；Task 3/4 继续追加）：

```js
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const out = join(process.cwd(), 'tools', 'node_modules', '.cache', 'ov-store.cjs')
mkdirSync(dirname(out), { recursive: true })
await build({ entryPoints: ['src/ovStore.ts'], bundle: true, format: 'cjs', platform: 'node', target: 'node22', outfile: out, external: ['react'], logLevel: 'silent' })
const { createOvStore } = require(out)

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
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
      for (const cb of listeners) cb()
    },
  }
}
function makeCtx(status = { connected: true, url: 'http://ov', tasks: { counts: { failed: 2 } } }) {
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
assert.deepEqual(clock.delays(), [15000])
assert.equal(store.getSnapshot().status.connected, true)

clock.fire()
await flush()
assert.equal(calls.length, 2, '15s tick refreshes status')
visibility.setHidden(true)
assert.deepEqual(clock.delays(), [], 'hidden clears timer')
visibility.setHidden(false)
await flush()
assert.equal(calls.length, 3, 'visible refreshes immediately')
assert.deepEqual(clock.delays(), [15000])

unsubA()
assert.deepEqual(clock.delays(), [15000], 'one subscriber left keeps timer')
unsubB()
assert.deepEqual(clock.delays(), [], 'last unsubscribe stops timer')

console.log('ov-store-check: global ok')
```

- [x] **Step 2: 跑测试确认失败**

Run: `node tools/ov-store-check.mjs`
Expected: FAIL — `createOvStore is not a function`。

- [x] **Step 3: 实现全局 store**

`src/ovStore.ts` 至少包含：

```ts
import { useSyncExternalStore } from 'react'
import type { OvStatus } from './ovTypes.ts'

export type OvScheduler = {
  setInterval(fn: () => void, ms: number): unknown
  clearInterval(handle: unknown): void
}
export type OvVisibility = {
  hidden: boolean
  addEventListener(type: 'visibilitychange', cb: () => void): void
  removeEventListener(type: 'visibilitychange', cb: () => void): void
}
export type OvStoreSnapshot = {
  status: OvStatus | null
  error: string
  loading: boolean
  updatedAt: number
  revision: number
}

const EMPTY: OvStoreSnapshot = Object.freeze({ status: null, error: '', loading: false, updatedAt: 0, revision: 0 })

export function createOvStore(options: { scheduler?: OvScheduler; visibility?: OvVisibility } = {}) {
  const scheduler = options.scheduler ?? { setInterval, clearInterval }
  const visibility = options.visibility ?? (typeof document !== 'undefined' ? document : null)
  let ctx: any = null
  let snapshot: OvStoreSnapshot = EMPTY
  let listeners = new Set<() => void>()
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
  const clearTimer = () => { if (timer !== null) { scheduler.clearInterval(timer); timer = null } }
  const retime = () => {
    clearTimer()
    if (disposed || refs === 0 || visibility?.hidden === true) return
    timer = scheduler.setInterval(() => void refreshStatus(), 15_000)
  }
  const refreshStatus = async (opts: { force?: boolean } = {}): Promise<void> => {
    if (!ctx || disposed) return
    if (inFlight) {
      if (opts.force) trailing = true
      return inFlight
    }
    const current = ++seq
    emit({ ...snapshot, loading: true })
    inFlight = (async () => {
      try {
        const result = await ctx.connection.rpc.call('/api', 'openviking/status', {})
        if (current !== seq || disposed) return
        if (result?.ok === false) {
          emit({ ...snapshot, loading: false, error: String(result?.error?.message ?? 'error'), updatedAt: Date.now() })
        } else {
          emit({ ...snapshot, status: (result?.value ?? result) as OvStatus, loading: false, error: '', updatedAt: Date.now() })
        }
      } catch (cause: any) {
        if (current === seq && !disposed) {
          emit({ ...snapshot, loading: false, error: String(cause?.message ?? cause), updatedAt: Date.now() })
        }
      } finally {
        inFlight = null
        retime()
        if (trailing) { trailing = false; void refreshStatus() }
      }
    })()
    return inFlight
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
    if (disposed || refs === 0) return
    if (visibility?.hidden === true) clearTimer()
    else { void refreshStatus(); retime() }
  }
  const store = {
    attach(next: any) {
      ctx = next
      disposed = false
      seq += 1
      clearTimer()
      snapshot = EMPTY
      if (!visibilityBound && visibility) {
        visibility.addEventListener('visibilitychange', onVisibility)
        visibilityBound = true
      }
      emit(snapshot)
    },
    dispose() {
      disposed = true
      seq += 1
      clearTimer()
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
  }
  return store
}

export const ovStore = createOvStore()
export function useOvStore(enabled = true): OvStoreSnapshot {
  const subscribe = enabled ? ovStore.subscribe : () => () => {}
  const getSnapshot = enabled ? ovStore.getSnapshot : () => EMPTY
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
```

在 `apply(ctx)` 开头加：

```ts
ovStore.attach(ctx)
ctx.effect(() => () => ovStore.dispose(), 'openviking-settings: store')
```

注意：`attach` 要允许 `apply` 在测试里被多次调用；每次重置快照并清旧 timer。

- [x] **Step 4: 跑测试确认通过**

Run: `node tools/ov-store-check.mjs`
Expected: `ov-store-check: global ok`

- [x] **Step 5: 构建并提交**

Run: `cd tools && node build-client.mjs`
Expected: 构建成功。

```bash
~/.dsh/bin/git add src/ovStore.ts src/client.tsx tools/ov-store-check.mjs
~/.dsh/bin/git commit -m "feat(openviking): add shared global status store"
```

---

## Task 3: 会话通道（10s/1.5s、引用计数、stale、hidden）

**Files:**
- Modify: `src/ovStore.ts`
- Modify: `tools/ov-store-check.mjs`
- Test: `tools/ov-store-check.mjs`

**Interfaces:**
- Consumes: Task 2 的 `createOvStore`、scheduler/visibility。
- Produces:
  - `type SessionSnapshot = { sessionId: string; phase: 'idle' | 'loading' | 'ready' | 'error'; state: OvSyncState | null; progress: OvCommitProgress | null; taskId: string; action: 'commit' | 'sync' | null; lastAction: 'commit' | 'sync' | null; busy: boolean; compacting: boolean; actionError: string; pollError: string; error: string; updatedAt: number; revision: number }`
  - `OvStore.subscribeSession(sessionId: string, listener: () => void): () => void`
  - `OvStore.getSessionSnapshot(sessionId: string | undefined): SessionSnapshot`
  - `OvStore.refreshSession(sessionId: string | undefined, opts?: { force?: boolean }): Promise<void>`
  - `useSessionSync(sessionId: string | undefined): SessionSnapshot`

- [x] **Step 1: 追加失败的会话通道测试**

在 `tools/ov-store-check.mjs` 的全局断言后追加（同一 store 先取消全局订阅）：

```js
unsubB()
let sessionState = { ok: true, sessionId: 's1', pendingTokens: 12480, threshold: 40000, commitCount: 3, runningTask: null, lastTask: null, sync: { phase: 'idle' }, error: '' }
let sessionCalls = 0
const sessionClock = makeClock()
const sessionStore = createOvStore({ scheduler: sessionClock, visibility: makeVisibility() })
sessionStore.attach({
  connection: { rpc: { async call(_api, endpoint, payload) {
    if (endpoint !== 'openviking/session') throw new Error('unexpected ' + endpoint)
    sessionCalls += 1
    return { ok: true, value: sessionState }
  } } },
})
const seenSession = []
const off1 = sessionStore.subscribeSession('s1', () => seenSession.push(sessionStore.getSessionSnapshot('s1')))
const off2 = sessionStore.subscribeSession('s1', () => seenSession.push(sessionStore.getSessionSnapshot('s1')))
await flush()
assert.equal(sessionCalls, 1, 'two subscribers on same session share one request')
assert.equal(sessionStore.getSessionSnapshot('s1').state.pendingTokens, 12480)
assert.deepEqual(sessionClock.delays(), [10000])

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
```

测试自己持有 `sessionClock` 并用 `delays()`/`fire()` 驱动；`createOvStore` 不暴露 `__clock*` 测试专用 API。

- [x] **Step 2: 跑测试确认失败**

Run: `node tools/ov-store-check.mjs`
Expected: FAIL — `subscribeSession is not a function`。

- [x] **Step 3: 实现按会话的通道**

在 `createOvStore` 内加 `const sessions = new Map<string, SessionEntry>()`。每个 entry：

```ts
type SessionEntry = {
  id: string
  snapshot: SessionSnapshot
  listeners: Set<() => void>
  refs: number
  timer: unknown
  inFlight: Promise<void> | null
  epoch: number
  seq: number
}
```

关键规则：

- `subscribeSession(id, listener)`：`ensure(id)`；`refs += 1`；首次订阅立即 `refreshSession(id)` 并 `retime(id)`；返回的 unsubscribe 在 `refs` 归零时 `epoch += 1`、清 timer，但保留快照（同会话再次打开可先显示旧值，再刷新）。
- `desiredDelay(entry)`：`busy || state?.runningTask != null || state?.sync?.phase === 'compacting' || state?.sync?.phase === 'committing' ? 1500 : 10000`。
- `refreshSession(id, {force})`：`inFlight` 去重；`seq += 1`；请求 `ctx.connection.rpc.call('/api', 'openviking/session', { action: 'status', sessionId: id })`；响应校验 `seq === entry.seq && entry.refs > 0 && !disposed`；`ok === false` 只写 `pollError` 并保持 `state`；成功写 `state`、清 `pollError`、`phase='ready'`；`finally` 后 `retime`。
- `retime(entry)`：先清 timer；`refs === 0 || disposed || visibility.hidden` 则不建；否则按 `desiredDelay` 建 interval，回调 `void refreshSession(id)`。
- `visibilitychange`：隐藏时清所有 session timer；可见时对每个 `refs > 0` 的 entry 调 `refreshSession(id)` 并 `retime`。
- `getSessionSnapshot(id)`：`undefined`/空串返回冻结 `EMPTY_SESSION`；未知 id 返回 `idle` 空快照（不创建 entry）。
- `useSessionSync(sessionId)`：`useSyncExternalStore` 订阅 `subscribeSession`，`getSessionSnapshot`；`sessionId` 变化时重新订阅。空 session 用 no-op subscribe + 冻结快照。
- `attach(next)` 扩展：清空 `sessions` 中所有 timer/listener，重置 map，再绑定新 ctx；`dispose()` 扩展：遍历所有 entry 清 timer、`epoch += 1`、清 listeners，避免插件卸载/热重载后仍有会话定时器。

- [x] **Step 4: 跑测试确认通过**

Run: `node tools/ov-store-check.mjs`
Expected: `ov-store-check: session ok`

- [x] **Step 5: 构建并提交**

Run: `cd tools && node build-client.mjs`
Expected: 构建成功。

```bash
~/.dsh/bin/git add src/ovStore.ts tools/ov-store-check.mjs
~/.dsh/bin/git commit -m "feat(openviking): add per-session polling channel"
```

---

## Task 4: 会话动作（commit / sync / retry / task poll）

**Files:**
- Modify: `src/ovStore.ts`
- Modify: `tools/ov-store-check.mjs`
- Test: `tools/ov-store-check.mjs`

**Interfaces:**
- Consumes: Task 3 的 `SessionEntry`、`refreshSession`。
- Produces:
  - `type Action = 'commit' | 'sync'`
  - `type ActionOutcome = { ok: true; taskId?: string } | { ok: false; reason: 'no-session' | 'busy' | 'disposed' | 'error'; error?: string; ignored?: boolean }`
  - `OvStore.commit(sessionId: string | undefined): Promise<ActionOutcome>`
  - `OvStore.sync(sessionId: string | undefined): Promise<ActionOutcome>`
  - `OvStore.retry(sessionId: string | undefined): Promise<ActionOutcome>`
  - `OvStore.clearActionError(sessionId: string | undefined): void`

- [x] **Step 1: 追加失败的动作测试**

在 `tools/ov-store-check.mjs` 追加：

```js
let actions = []
let taskStatus = 'queued'
let taskCalls = 0
const actionClock = makeClock()
const actionStore = createOvStore({ scheduler: actionClock, visibility: makeVisibility() })
actionStore.attach({
  connection: { rpc: { async call(_api, endpoint, payload) {
    if (endpoint !== 'openviking/session') throw new Error('unexpected ' + endpoint)
    actions.push(payload.action)
    if (payload.action === 'status') return { ok: true, value: { ok: true, sessionId: 's1', pendingTokens: 1, threshold: 40000, sync: { phase: 'idle' } } }
    if (payload.action === 'commit') return { ok: true, value: { ok: true, taskId: 'task-1' } }
    if (payload.action === 'sync') return { ok: true, value: { ok: true } }
    if (payload.action === 'task') { taskCalls += 1; return { ok: true, value: { status: taskStatus, stage: 'extracting', totalTokens: 12, memoriesWritten: 1 } } }
    return { ok: true, value: {} }
  } } },
})
const off = actionStore.subscribeSession('s1', () => {})
await flush()
const commit = await actionStore.commit('s1')
assert.equal(commit.ok, true)
assert.ok(actions.includes('commit'))
assert.equal(actionStore.getSessionSnapshot('s1').taskId, 'task-1')
await flush()
assert.ok(taskCalls >= 1, 'commit starts task polling immediately')

taskStatus = 'completed'
actionClock.fire()
await flush()
assert.equal(actionStore.getSessionSnapshot('s1').progress.phase, 'done', 'task terminal phase stops polling')
const taskCallsAfterDone = taskCalls
await new Promise((resolve) => setTimeout(resolve, 20))
assert.equal(taskCalls, taskCallsAfterDone, 'no task polling after terminal')

const sync = await actionStore.sync('s1')
assert.equal(sync.ok, true)
assert.ok(actions.includes('sync'))
assert.equal(actionStore.getSessionSnapshot('s1').compacting, false)

const second = await actionStore.commit('s1')
assert.equal(second.ok, true, 'new commit after previous terminal is allowed')

off()
```

再补一个“busy 忽略”用例（用 deferred promise）：

```js
let release
const gate = new Promise((resolve) => { release = resolve })
const busyStore = createOvStore({ scheduler: makeClock(), visibility: makeVisibility() })
busyStore.attach({ connection: { rpc: { call: () => gate.then(() => ({ ok: true, value: { ok: true } })) } } })
busyStore.subscribeSession('s1', () => {})
const first = busyStore.sync('s1')
const second = await busyStore.commit('s1')
assert.deepEqual(second, { ok: false, reason: 'busy', ignored: true })
release()
await first
```

- [x] **Step 2: 跑测试确认失败**

Run: `node tools/ov-store-check.mjs`
Expected: FAIL — `commit is not a function`。

- [x] **Step 3: 实现动作与任务轮询**

遵循旧 `useOvSync` 的协议，搬到 entry 上：

- `commit(id)`：
  - `guardAction`：无 session → `no-session`；`disposed` → `disposed`；`entry.snapshot.action !== null` → `busy`；若 `progress` 非终态 → `busy`。
  - 置 `action='commit'`、`busy=true`、`compacting=false`、`lastAction='commit'`、`actionError=''`、`progress=null`、`taskId=''`；emit；`retime`。
  - `rpc.call('/api','openviking/session',{action:'commit',sessionId})`；错误信封/`value.ok===false` → `actionError`、`action=null`、`busy=false`、`retime`，返回 `{ok:false,reason:'error'}`。
  - 成功：`taskId=value.taskId`；`progress={taskId,phase:'queued',...}`；`await refreshSession`；启动 task poll；返回 `{ok:true,taskId}`。
- `sync(id)`：置 `action='sync'`、`compacting=true`、`lastAction='sync'`；调 `{action:'sync'}`；成功后 `await refreshSession`；失败写 `actionError`；`finally` 清 action/compacting；启动/依赖 1.5s 状态轮询。
- `retry(id)`：`lastAction === 'commit'` → `commit`；否则 → `sync`。若 `actionError` 为空且 task 失败，也走 `commit`。
- task poll：`progress` 非空且 phase 非终态时，立即 `tickTask`，并以 1.5s interval 重复；`tickTask` 调 `{action:'task',taskId}`，更新 `progress` 字段；终态 `done|failed|cancelled` 清 timer、`await refreshSession`；`ok===false`/404/throw → `progress.phase='failed'`、`progress.error=...`、清 timer（不自动重试）。
- `clearActionError(id)`：清 `actionError` 并 emit。
- 任何动作成功/失败都 `retime`；`hidden` 只停轮询，不阻止显式动作。

- [x] **Step 4: 跑测试确认通过**

Run: `node tools/ov-store-check.mjs`
Expected: `ov-store-check: actions ok`（三组输出全过）

- [x] **Step 5: 构建并提交**

Run: `cd tools && node build-client.mjs`
Expected: 构建成功。

```bash
~/.dsh/bin/git add src/ovStore.ts tools/ov-store-check.mjs
~/.dsh/bin/git commit -m "feat(openviking): add session commit sync and task polling"
```

---

## Task 5: 进度原语 `OvMeter` / `OvStageTrail` / `OvStatusDot`

**Files:**
- Create: `src/progress.tsx`
- Create: `tools/progress-check.mjs`
- Test: `tools/progress-check.mjs`

**Interfaces:**
- Consumes: `ovFormat.ts` 的 `flowStepOf`、`FLOW_STEP_ORDER`、`OvSyncTone`；`OvTranslate`。
- Produces:
  - `OvMeter({ pending, threshold, tone = 'idle', label, compact = false }: { pending: number; threshold: number; tone?: OvSyncTone; label?: string; compact?: boolean }): React.ReactNode`
  - `OvStageTrail({ stage, running = false, t, compact = false }: { stage?: string | null; running?: boolean; t: OvTranslate; compact?: boolean }): React.ReactNode`
  - `OvStatusDot({ tone, pulse = false }: { tone: OvSyncTone; pulse?: boolean }): React.ReactNode`

- [x] **Step 1: 写失败的组件测试**

`tools/progress-check.mjs`：

```js
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import React from 'react'

const require = createRequire(import.meta.url)
const out = join(process.cwd(), 'tools', 'node_modules', '.cache', 'ov-progress.cjs')
mkdirSync(dirname(out), { recursive: true })
await build({ entryPoints: ['src/progress.tsx'], bundle: true, format: 'cjs', platform: 'node', target: 'node22', outfile: out, external: ['react', 'react/jsx-runtime'], logLevel: 'silent' })
const { OvMeter, OvStageTrail, OvStatusDot } = require(out)
const t = (key) => key

const meter = renderToStaticMarkup(React.createElement(OvMeter, { pending: 12480, threshold: 40000, tone: 'idle' }))
assert.match(meter, /data-ov-meter="ratio"/)
assert.match(meter, /role="progressbar"/)
assert.match(meter, /aria-valuenow="31"/)
assert.match(meter, /aria-valuemax="100"/)
assert.match(meter, /width:31%/)

const unknown = renderToStaticMarkup(React.createElement(OvMeter, { pending: 100, threshold: 0 }))
assert.match(unknown, /data-ov-meter="unknown"/)
assert.doesNotMatch(unknown, /role="progressbar"/)

const trail = renderToStaticMarkup(React.createElement(OvStageTrail, { stage: 'embedding', running: true, t }))
assert.match(trail, /data-ov-stage-trail="openviking"/)
assert.match(trail, /role="status"/)
assert.match(trail, /data-step="extract" data-state="done"/)
assert.match(trail, /data-step="embed" data-state="active"/)
assert.match(trail, /data-step="write" data-state="waiting"/)
assert.doesNotMatch(trail, /aria-valuenow/)

const idle = renderToStaticMarkup(React.createElement(OvStageTrail, { running: false, t }))
assert.match(idle, /data-step="extract" data-state="waiting"/)

const dot = renderToStaticMarkup(React.createElement(OvStatusDot, { tone: 'error' }))
assert.match(dot, /data-ov-status-dot="error"/)
assert.match(dot, /aria-hidden="true"/)

console.log('progress-check: ok')
```

- [x] **Step 2: 跑测试确认失败**

Run: `node tools/progress-check.mjs`
Expected: FAIL — module not found 或导出 undefined。

- [x] **Step 3: 实现三个纯展示组件**

规则：

- `OvMeter`：
  - `threshold > 0` 时：`ratio = Math.max(0, Math.min(100, Math.round((pending / threshold) * 100)))`；根节点 `data-ov-meter="ratio"`，`role="progressbar"`，`aria-valuemin="0"`，`aria-valuemax="100"`，`aria-valuenow={ratio}`；fill 用 inline `width:${ratio}%`；`data-tone={tone}`；`compact` 时加 `data-compact="true"`。
  - `threshold <= 0`：`data-ov-meter="unknown"`，只显示 pending token 文案，不加 `role`/`aria-valuenow`。
  - 使用 `formatTokensShort` 显示 `12.5K / 40K`；`label` 可选。
- `OvStageTrail`：
  - 三步骤 `extract/embed/write`；`flowStepOf(stage)` 得到 active index；`running=false` 时全部 `waiting`；`running=true` 且 index>=0 时之前 `done`、当前 `active`、之后 `waiting`；未知 stage 时全部 `waiting` 且加 `data-unknown="true"`。
  - 根 `data-ov-stage-trail="openviking"`、`role="status"`、`aria-busy={running ? 'true':'false'}`；绝不输出 `aria-valuenow` 或百分比。
- `OvStatusDot`：`<span data-ov-status-dot={tone} aria-hidden="true" className={...} />`；`pulse` 仅加类名，不改变语义。

- [x] **Step 4: 跑测试确认通过**

Run: `node tools/progress-check.mjs`
Expected: `progress-check: ok`

- [x] **Step 5: 构建并提交**

Run: `cd tools && node build-client.mjs`
Expected: 构建成功。

```bash
~/.dsh/bin/git add src/progress.tsx tools/progress-check.mjs
~/.dsh/bin/git commit -m "feat(openviking): add accessible progress primitives"
```

---

## Task 6: render-check 基座（jsdom + slot harness + 夹具）

**Files:**
- Create: `tools/render-check/harness.mjs`
- Create: `tools/render-check/fixtures.mjs`
- Create: `tools/render-check/checks.mjs`
- Modify: `tools/render-check.mjs`（改为薄 runner）
- Test: `node tools/render-check.mjs`

**Interfaces:**
- Produces:
  - `createEnvironment(): Env` — jsdom、`window.__ModuleLoader__`、假 primitives、假 ctx。
  - `loadPlugin(env): Promise<{ apply: Function }>`
  - `renderSlot(env, slotName: string, props?: object): { container: HTMLElement; unmount: () => void }`
  - `click(env, element: Element): void`
  - `flush(env): Promise<void>` — 等两个 macrotask，让 React 与 mock RPC 落地。
  - `cleanup(env): void` — 逆序执行 `ctx.effect` cleanup，卸载 root，关闭 jsdom。
  - `fixtures.status`、`fixtures.session`、`fixtures.tasks`、`fixtures.repair`、`fixtures.makeStatus(overrides)`。
- 假 ctx 必须包含：`slots`（`inject`/`register`）、`locale`（`bind`/`register`/`subscribe`）、`connection.rpc.call`、`uiSession.current`（默认 `'demo-0001'`，测试可置 `null`）、`sidebarRightTabs.register`（收进 `rightTabs`）、`sidebarRight`（`mounted.getSnapshot`、`openTab`、`focus`、`openTabs.getSnapshot`、`isExpanded`、`toggleExpanded`）、`layout`（只做 spy，不应被调用）、`effect`（立即执行并记录 cleanup）。`Env` 还要暴露 `sourceText`（`client.js` 原文）供 P11 检查旧符号是否已删除。

- [x] **Step 1: 写失败的 P0/P1 检查**

`tools/render-check/checks.mjs` 初始只放 P0/P1：

```js
import assert from 'node:assert/strict'
import { loadPlugin, renderSlot, cleanup } from './harness.mjs'

export const checks = {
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
    const slot = env.registered.find((item) => item.name === 'settings.section')
    assert.ok(slot?.component, 'settings.section component missing')
    const view = renderSlot(env, 'settings.section', {})
    assert.ok(view.container.querySelector('.ov-page'), 'settings section did not render')
  },
}
```

runner 仍会因 `harness.mjs` 不存在而失败。

- [x] **Step 2: 跑测试确认失败**

Run: `node tools/render-check.mjs`
Expected: FAIL — `ERR_MODULE_NOT_FOUND`（`harness.mjs`）。

- [x] **Step 3: 实现 harness 与 fixtures**

要点：

- jsdom：`new JSDOM('<!doctype html><div id="root"></div>', { url: 'http://127.0.0.1/', pretendToBeVisual: true })`；把 `window`、`document`、`navigator`、`HTMLElement`、`MouseEvent` 挂到 `globalThis`；每个 check 结束后恢复。
- `window.__ModuleLoader__ = { load({ id, factory }) { env.module = factory(env.require) } }`；`env.require` 只允许 `react`、`react/jsx-runtime`、`react-dom`、`react-dom/client`、`@deepseek-ai/dsh-client-ui-primitives`、`@deepseek-ai/dsh-client-ui-slots`；primitives 用轻量 fake（`Button` 渲染 `<button>`、`SegmentedTabs` 渲染 `role="tablist"` + 每个 tab 的 `role="tab"`、`StateDot` 渲染 `data-state`）。
- `env.sourceText = readFileSync(join(process.cwd(), 'client.js'), 'utf8')`，供 P11 检查旧符号；`loadPlugin` 读取 `client.js` 时复用同一份文本，避免测试与 bundle 不一致。
- `ctx.slots.inject(name, cb)` 立即调用 `cb()`，把返回的 disposer 存入 `env.cleanups`；`ctx.slots.register(options, component)` 往 `env.registered` 推 `{ ...options, component }`，返回移除函数。
- `ctx.effect(fn, label)` 立即执行 `fn()`，把返回的 cleanup 存入 `env.cleanups`；`apply` 返回后 `env.cleanups` 包含 store dispose 与所有 slot 的 remove。
- `renderSlot`：找 `env.registered.filter(item => item.name === slotName).at(-1)`；用 `ReactDOM.createRoot` 挂到新 div；`flush` 用两次 `setTimeout(0)`；返回 `{container, unmount}`。
- `click`：`element.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))`。
- `env.rpcCalls` 记录 `{endpoint, payload}`；`env.sidebarCalls` 记录 `openTab/focus/toggleExpanded`；`env.layoutCalls` 记录 `openRightbar/selectPanel`（测试断言为空）。
- fixtures 至少包含：`status`（connected、url、memories.total=128、sessions.total=4、queue.pending=2、queue.inProgress=1、tasks.counts.failed=2、tasks.recent 两条不同 `resourceId`、threshold=40000）；`session`（sessionId='demo-0001'、pendingTokens=12480、threshold=40000、commitCount=3、runningTask.stage='embedding'、lastTask=null、sync.phase='idle'）；`task`（status='running'、stage='embedding'）；`repair`（ok、results）。

- [x] **Step 4: 跑测试确认 P0/P1 通过**

Run: `node tools/render-check.mjs`
Expected: `render-check: p0/p1 ok`，退出码 0。此时旧 951 行断言已删除/迁移；后续 Task 7–10 再加新断言。

- [x] **Step 5: 提交**

```bash
~/.dsh/bin/git add tools/render-check.mjs tools/render-check/harness.mjs tools/render-check/fixtures.mjs tools/render-check/checks.mjs
~/.dsh/bin/git commit -m "test(openviking): add slot-level render-check harness"
```

---

## Task 7: `SessionPanel`（右侧只做当前会话操作台）

**Files:**
- Modify: `src/client.tsx`：新增 `SessionPanel`；`sidebar.right.pane.tab` 注册体替换；`sidebarRightTabs.register` 去掉 `multiple: true`
- Modify: `src/styles.ts`
- Modify: `src/locales.ts`
- Modify: `tools/render-check/checks.mjs`
- Test: `node tools/render-check.mjs`

**Interfaces:**
- Consumes: Task 3/4 的 `useSessionSync`、`ovStore.sync/commit/retry/refreshSession/clearActionError`；Task 5 的 `OvMeter`/`OvStageTrail`/`OvStatusDot`；Task 6 的 harness。
- Produces: `SessionPanel({ ctx, t, sessionId }: OvSurfaceProps): React.ReactNode`
- 注册：`sidebar.right.pane.tab` key=`openviking` → `SessionPanel`；`sidebarRightTabs.register` 定义保持 `id/kind/title/guide`，删除 `multiple: true`（OpenViking 是单例当前会话面板，`openTab('openviking')` 必须聚焦已有标签而不是每次新建）。

- [x] **Step 1: 写失败的 SessionPanel 检查**

在 `tools/render-check/checks.mjs` 追加：

```js
import { fixtures } from './fixtures.mjs'

checks['p4 session panel is narrow and action-only'] = async (env) => {
  env.fixtures.session = fixtures.session
  env.fixtures.status = fixtures.status
  await loadPlugin(env)
  const view = renderSlot(env, 'sidebar.right.pane.tab', { sessionId: 'demo-0001' })
  await flush(env)
  const panel = view.container.querySelector('[data-ov-panel="session"]')
  assert.ok(panel, 'session panel missing')
  assert.equal(view.container.querySelector('[role="tablist"]'), null, 'right panel must not own tabs')
  const meter = panel.querySelector('[data-ov-meter="ratio"]')
  assert.ok(meter)
  assert.equal(meter.getAttribute('aria-valuenow'), '31')
  assert.equal(meter.getAttribute('aria-valuemax'), '100')
  const trail = panel.querySelector('[data-ov-stage-trail="openviking"]')
  assert.ok(trail)
  assert.equal(trail.getAttribute('role'), 'status')
  assert.equal(panel.querySelector('[data-step="embed"]').getAttribute('data-state'), 'active')
  assert.ok(panel.textContent.includes('syncAndCompact'))
  assert.ok(panel.textContent.includes('commitOnly'))
  assert.equal(panel.querySelector('.ovview-root'), null)
}

checks['p4 session panel actions call store once and busy disables'] = async (env) => {
  env.fixtures.session = fixtures.session
  await loadPlugin(env)
  const view = renderSlot(env, 'sidebar.right.pane.tab', { sessionId: 'demo-0001' })
  await flush(env)
  const buttons = [...view.container.querySelectorAll('button')]
  click(env, buttons.find((button) => button.textContent.includes('syncAndCompact')))
  await flush(env)
  assert.deepEqual(env.rpcCalls.filter((call) => call.payload.action === 'sync').length, 1)
  assert.equal(buttons.find((button) => button.textContent.includes('commitOnly')).disabled, true)
}
```

- [x] **Step 2: 跑测试确认失败**

Run: `node tools/render-check.mjs`
Expected: FAIL — `[data-ov-panel="session"]` missing 或 actions 不存在。

- [x] **Step 3: 实现 SessionPanel**

结构（类名可微调，`data-ov-*` 必须保留）：

```tsx
function SessionPanel({ ctx, t, sessionId: sessionIdProp }: OvSurfaceProps): React.ReactNode {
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
  if (!hasSession) return <div className="ov-sessionPanel" data-ov-panel="session" data-ov-width="narrow"><p className="ov-empty">{t('navNoSession')}</p></div>
  return (
    <div className="ov-sessionPanel" data-ov-panel="session" data-ov-width="narrow" data-ov-session-id={sessionId}>
      <header className="ov-sessionHead">
        <OvStatusDot tone={tone} pulse={running} />
        <div>
          <h3>{t('sessionPanelTitle')}</h3>
          <p className="ov-muted">{sessionId.length > 14 ? `${sessionId.slice(0, 12)}…` : sessionId}</p>
        </div>
        {running ? <Pill active>{session.compacting ? t('syncCompacting') : t('syncExtracting')}</Pill> : null}
      </header>
      <OvMeter pending={Number(session.state?.pendingTokens ?? 0)} threshold={Number(session.state?.threshold ?? 0)} tone={tone} label={t('pendingTokens')} />
      <OvStageTrail stage={stage} running={running} t={t} />
      <dl className="ov-sessionMeta">
        <div><dt>{t('commits')}</dt><dd>{session.state?.commitCount ?? 0}</dd></div>
        <div><dt>{t('lastCommit')}</dt><dd>{session.state?.lastCommitAt ?? '—'}</dd></div>
      </dl>
      {error !== '' ? (
        <div className="ov-error" role="alert">
          <span>{error}</span>
          <Button size="sm" onClick={() => { ovStore.clearActionError(sessionId); void ovStore.retry(sessionId) }}>{t('retry')}</Button>
        </div>
      ) : null}
      <div className="ov-sessionActions">
        <Button variant="primary" disabled={session.busy || session.compacting} onClick={() => void ovStore.sync(sessionId)}>{t('syncAndCompact')}</Button>
        <Button disabled={session.busy || session.compacting} onClick={() => void ovStore.commit(sessionId)}>{t('commitOnly')}</Button>
        <Button size="sm" disabled={session.busy} onClick={() => void ovStore.refreshSession(sessionId, { force: true })}>{t('refresh')}</Button>
      </div>
      {recent.length > 0 ? (
        <section className="ov-recent">
          <h4>{t('recentSessionTasks')}</h4>
          {recent.map((task) => <div key={task.taskId} data-ov-recent-task data-session-id={task.resourceId}>{task.type} · {task.status} · {task.stage}</div>)}
        </section>
      ) : null}
    </div>
  )
}
```

要点：
- 右栏不渲染 `.ovview-root`、不渲染 6 页签、不加 `ovview-open`；不隐藏 composer。
- `sync` 是“压缩并同步”；`commit` 是“仅提交”；两者失败后同一 `retry` 按 `lastAction` 重放。
- `pollError` 只作为内联警告；不要把它算进 `tone=error`（除非 `actionError` 非空）。
- 会话 id 超过 14 位时只显示前 12 位 + `…`，避免窄栏溢出；不额外抽 helper。
- 在 `apply` 中把 `sidebar.right.pane.tab` 组件从 `OpenVikingPanel` 换成 `SessionPanel`；删除 `OpenVikingPanel` 壳（Task 11 再彻底删）。
- `sidebarRightTabs.register` 删除 `multiple: true`；保留 `id/kind/priority/title/guide`。

- [x] **Step 4: 跑测试确认通过**

Run:
```bash
cd tools && node build-client.mjs
cd .. && node tools/render-check.mjs
```
Expected: P4 两项通过；P0/P1 仍通过。

- [x] **Step 5: 构建并提交**

Run: `cd tools && node build-client.mjs`
Expected: 构建成功。

```bash
~/.dsh/bin/git add src/client.tsx src/styles.ts src/locales.ts client.js tools/render-check/checks.mjs
~/.dsh/bin/git commit -m "feat(openviking): replace right panel with session console"
```

---

## Task 8: `TopStatusChip`、删除 `conversation.view`、右栏单例

**Files:**
- Modify: `src/client.tsx`：`inject`、删除 `conversation.view` effect、替换 `conversation.session.header.utilities` 组件、`sidebarRightTabs.register` 已无 `multiple`
- Modify: `src/styles.ts`、`src/locales.ts`
- Modify: `tools/render-check/checks.mjs`
- Test: `node tools/render-check.mjs`

**Interfaces:**
- Consumes: `ctx.sidebarRight.openTab(kind, options?)`（公开 API；`sidebarRight` 由 `ui-sidebar-right` 提供）；`ctx.uiSession.current`；`useSessionSync`/`useOvStore`。
- Produces: `TopStatusChip({ ctx, t, sessionId }: OvSurfaceProps): React.ReactNode`
- 注册：`conversation.session.header.utilities` id=`ovsync` order=10 → `TopStatusChip`；不再注册 `conversation.view`；`inject` 加 `'sidebarRight'`。
- 关键 API 决策（已由源码勘察确认）：`ctx.layout.openRightbar` 只上报“右栏当前呈现”，**不能打开右栏**；必须用 `ctx.sidebarRight.openTab('openviking')`。`openTab` 会展开并聚焦；去掉 `multiple:true` 后重复点击会聚焦已有标签，不会堆叠。

- [x] **Step 1: 写失败的顶部芯片检查**

```js
checks['p3 top chip is read-only and opens the right tab'] = async (env) => {
  env.fixtures.session = fixtures.session
  await loadPlugin(env)
  assert.equal(env.registered.some((item) => item.name === 'conversation.view'), false, 'conversation.view must be gone')
  assert.notEqual(env.rightTabs[0]?.multiple, true, 'openviking right tab must be singleton')
  const view = renderSlot(env, 'conversation.session.header.utilities', { sessionId: 'demo-0001' })
  await flush(env)
  const chip = view.container.querySelector('[data-ov-top-chip="openviking"]')
  assert.ok(chip)
  assert.equal(chip.querySelector('[role="progressbar"]'), null)
  click(env, chip)
  await flush(env)
  assert.deepEqual(env.sidebarCalls.filter((call) => call.method === 'openTab'), [{ method: 'openTab', kind: 'openviking' }])
  assert.equal(env.rpcCalls.some((call) => call.payload.action === 'sync' || call.payload.action === 'commit'), false)
  assert.equal(env.layoutCalls.length, 0, 'layout.openRightbar must not be used to open')
}

checks['p3 top chip without session does not throw or poll'] = async (env) => {
  await loadPlugin(env)
  env.uiSession.current = null
  const view = renderSlot(env, 'conversation.session.header.utilities', {})
  const chip = view.container.querySelector('[data-ov-top-chip="openviking"]')
  assert.ok(chip)
  click(env, chip)
  await flush(env)
  assert.equal(env.sidebarCalls.length, 0)
  assert.equal(env.rpcCalls.filter((call) => call.payload.action === 'status' && call.payload.sessionId).length, 0)
}
```

- [x] **Step 2: 跑测试确认失败**

Run: `node tools/render-check.mjs`
Expected: FAIL — `conversation.view` 仍注册、chip 不存在或点击触发 sync。

- [x] **Step 3: 实现 TopStatusChip 与注册切换**

```tsx
function openOvPanel(ctx: any): boolean {
  const right = ctx?.sidebarRight
  if (!right) return false
  try {
    right.openTab('openviking')
    return true
  } catch {
    return false
  }
}

function TopStatusChip({ ctx, t, sessionId: sessionIdProp }: OvSurfaceProps): React.ReactNode {
  const current = useCurrentSessionId(ctx)
  const sessionId = sessionIdProp ?? current
  const session = useSessionSync(sessionId)
  const global = useOvStore(typeof sessionId !== 'string' || sessionId === '')
  const hasSession = typeof sessionId === 'string' && sessionId !== ''
  const running = session.action !== null || session.state?.runningTask != null
  const tone: OvSyncTone = !hasSession
    ? (global.error !== '' || global.status?.connected === false ? 'error' : 'idle')
    : session.actionError !== ''
      ? 'error'
      : running ? 'running' : syncTone(session.state)
  const error = pickError({
    actionError: session.actionError,
    pollError: session.pollError,
    lastTaskError: String(session.state?.lastTask?.error ?? ''),
    stateError: String(session.state?.error ?? ''),
  })
  const text = !hasSession
    ? (global.status?.connected === false ? t('navOffline') : global.loading ? t('navConnecting') : t('navNoSession'))
    : running ? t('syncExtracting') : syncLabel(tone, session.state, t)
  return (
    <button
      type="button"
      className={`ov-topChip ov-topChip-${tone}`}
      data-ov-top-chip="openviking"
      data-tone={tone}
      disabled={!hasSession}
      title={error || t('topChipHint')}
      aria-label={error ? `${text} — ${error}` : text}
      onClick={() => { if (hasSession) openOvPanel(ctx) }}
    >
      <OvStatusDot tone={tone} pulse={running} />
      <span className="ov-topChipText">{text}</span>
    </button>
  )
}
```

- 删除 `conversation.view` 的整个 `ctx.effect`（`client.tsx:183-207`）。
- `conversation.session.header.utilities` 注册的组件改为 `TopStatusChip`。
- `inject` 行改为 `['slots', 'locale', 'connection', 'uiSession', 'sidebarRightTabs', 'sidebarRight']`。
- `sidebarRightTabs.register` 确认没有 `multiple`（Task 7 已删）。
- 不调用 `ctx.layout`；不存在降级路径时按钮对无会话禁用，点击不抛错。
- 样式用 `.ov-topChip`（不要复用 `.ovsync-chip`），保持窄高度和圆点。

- [x] **Step 4: 跑测试确认通过**

Run:
```bash
cd tools && node build-client.mjs
cd .. && node tools/render-check.mjs
```
Expected: P3 两项通过；P4/P0/P1 仍通过。

- [x] **Step 5: 构建并提交**

Run: `cd tools && node build-client.mjs`
Expected: 构建成功。

```bash
~/.dsh/bin/git add src/client.tsx src/styles.ts src/locales.ts client.js tools/render-check/checks.mjs
~/.dsh/bin/git commit -m "feat(openviking): replace sync chip with read-only top status and remove view"
```

---

## Task 9: `GlobalPage`（左侧全局页，承接 6 页签）

**Files:**
- Modify: `src/client.tsx`：`main` 注册 → `GlobalPage`；新增组件；`MemoryFlow` props 改为 `session`；`Overview` 删除 `ServerConfig`
- Modify: `src/styles.ts`、`src/locales.ts`
- Modify: `tools/render-check/checks.mjs`
- Test: `node tools/render-check.mjs`

**Interfaces:**
- Consumes: `useOvStore`、`useSessionSync`、`StatusPanels`、`MemoryFlow`、`openOvPanel`。
- Produces: `GlobalPage({ ctx, t, sessionId }: OvSurfaceProps): React.ReactNode`
- 注册：`main` key=`openviking` → `GlobalPage`（保持 key/order 不变）。

- [x] **Step 1: 写失败的全局页检查**

```js
checks['p5 global page owns tabs and KPI but no commit'] = async (env) => {
  env.fixtures.status = fixtures.status
  env.fixtures.session = fixtures.session
  await loadPlugin(env)
  const view = renderSlot(env, 'main', { sessionId: 'demo-0001' })
  await flush(env)
  const page = view.container.querySelector('[data-ov-panel="global"]')
  assert.ok(page)
  assert.equal(page.getAttribute('data-ov-width'), 'wide')
  const tabs = [...page.querySelectorAll('[role="tab"]')].map((el) => el.getAttribute('data-tab'))
  assert.deepEqual(tabs, ['overview', 'capture', 'memory', 'tasks', 'components', 'studio'])
  assert.ok(page.querySelector('[data-ov-global-kpi]'))
  assert.ok(page.querySelector('[data-ov-session-mini]'))
  const miniMeter = page.querySelector('[data-ov-session-mini] [data-ov-meter]')
  assert.ok(miniMeter, 'current-session mini should show a compact meter')
  assert.equal(miniMeter.getAttribute('data-compact'), 'true')
  assert.equal(page.querySelector('button[data-ov-action="sync"], button[data-ov-action="commit"]'), null)
  assert.equal(page.querySelector('[data-ov-server-config]'), null)
}

checks['p5 global mini opens the right tab'] = async (env) => {
  await loadPlugin(env)
  const view = renderSlot(env, 'main', { sessionId: 'demo-0001' })
  await flush(env)
  click(env, view.container.querySelector('[data-ov-action="open-right"]'))
  await flush(env)
  assert.deepEqual(env.sidebarCalls.filter((call) => call.method === 'openTab'), [{ method: 'openTab', kind: 'openviking' }])
}
```

- [x] **Step 2: 跑测试确认失败**

Run: `node tools/render-check.mjs`
Expected: FAIL — `[data-ov-panel="global"]` 不存在或页签/ServerConfig 不符。

- [x] **Step 3: 实现 GlobalPage**

```tsx
function GlobalPage({ ctx, t, sessionId: sessionIdProp }: OvSurfaceProps): React.ReactNode {
  const current = useCurrentSessionId(ctx)
  const sessionId = current ?? sessionIdProp
  const snapshot = useOvStore(true)
  const session = useSessionSync(sessionId)
  const [tab, setTab] = useState<TabKey>('overview')
  const [localeRevision, setLocaleRevision] = useState(0)
  const [repairing, setRepairing] = useState(false)
  const [repair, setRepair] = useState<OvRepair | null>(null)
  useEffect(() => ctx.locale.subscribe(() => setLocaleRevision((value) => value + 1)), [ctx.locale])
  useStyle()
  const status = snapshot.status
  const tabs = useMemo(() => statusTabs(t), [localeRevision, t])
  const repairTasks = useCallback(async (taskIds: string[]) => {
    setRepairing(true)
    try {
      const result = await ctx.connection.rpc.call('/api', REPAIR_ENDPOINT, { taskIds })
      setRepair(!result?.ok
        ? { ok: false, results: [], error: String(result?.error?.message ?? 'unknown error') }
        : result.value as OvRepair)
    } catch (cause: any) {
      setRepair({ ok: false, results: [], error: String(cause?.message ?? cause) })
    } finally {
      setRepairing(false)
      await ovStore.refreshStatus({ force: true })
    }
  }, [ctx.connection, t])
  return (
    <div className="ov-page ov-global" data-ov-panel="global" data-ov-width="wide" data-locale-revision={localeRevision}>
      <header className="ov-header">
        <div><h2>{t('globalTitle')}</h2><p>{t('globalDesc')}</p></div>
        <Button size="sm" onClick={() => void ovStore.refreshStatus({ force: true })} disabled={snapshot.loading}>{snapshot.loading ? t('refreshing') : t('refresh')}</Button>
      </header>
      {snapshot.error !== '' ? <div className="ov-error" role="alert">{snapshot.error}</div> : null}
      {status === null && snapshot.loading ? <div className="ov-loading">{t('refreshing')}</div> : null}
      {status !== null ? <>
        <section className="ov-kpi" data-ov-global-kpi>
          <Stat label={t('globalSessions')} value={status.sessions.total} />
          <Stat label={t('globalPending')} value={status.queue.pending ?? 0} />
          <Stat label={t('globalRunning')} value={status.queue.inProgress ?? 0} />
          <Stat label={t('globalMemories')} value={status.memories?.total ?? 0} />
          <Stat label={t('globalFailed')} value={status.tasks?.counts.failed ?? 0} />
        </section>
        <section className="ov-sessionMini" data-ov-session-mini data-ov-session-id={sessionId}>
          <OvStatusDot tone={session.actionError !== '' ? 'error' : session.action !== null || session.state?.runningTask ? 'running' : 'idle'} pulse={session.action !== null} />
          <OvMeter compact pending={Number(session.state?.pendingTokens ?? 0)} threshold={Number(session.state?.threshold ?? 0)} tone={session.actionError !== '' ? 'error' : 'idle'} label={t('pendingTokens')} />
          <OvStageTrail compact stage={session.state?.runningTask?.stage} running={session.action !== null || session.state?.runningTask != null} t={t} />
          <Button size="sm" data-ov-action="open-right" onClick={() => openOvPanel(ctx)}>{t('openRightPanel')}</Button>
        </section>
        <MemoryFlow t={t} status={status} session={session} />
        <SegmentedTabs items={tabs as any} value={tab} onChange={(value: TabKey) => setTab(value)} label={t('globalTitle')} />
        <StatusPanels status={status} tab={tab} t={t} repair={repair} repairing={repairing} onRepair={(ids) => void repairTasks(ids)} onDismissRepair={() => setRepair(null)} />
      </> : null}
    </div>
  )
}
```

同步修改：
- `MemoryFlow` 签名 `{ t, status, session }: { t; status: OvStatus | null; session: SessionSnapshot }`；内部 `const task = session.state?.runningTask ?? null`，`busy = task !== null || Number(inProgress ?? 0) > 0 || session.action !== null`。
- `Overview` 删除末尾 `<ServerConfig>`；保留 hero 的 URL/版本作为摘要。
- `main` 注册组件改为 `GlobalPage`。
- `StatusPanels` 的 `Overview` 现在不再显示 ServerConfig；设置页单独使用 ServerConfig。
- 添加 `data-ov-*`：`data-ov-global-kpi`、`data-ov-session-mini`、`data-ov-action="open-right"`；`SegmentedTabs` 的 fake 会给每个 tab 加 `data-tab`，测试依赖它。

- [x] **Step 4: 跑测试确认通过**

Run:
```bash
cd tools && node build-client.mjs
cd .. && node tools/render-check.mjs
```
Expected: P5 两项通过；P3/P4 仍通过。

- [x] **Step 5: 构建并提交**

Run: `cd tools && node build-client.mjs`
Expected: 构建成功。

```bash
~/.dsh/bin/git add src/client.tsx src/styles.ts src/locales.ts client.js tools/render-check/checks.mjs
~/.dsh/bin/git commit -m "feat(openviking): move global dashboard to left main panel"
```

---

## Task 10: `SettingsSection`（设置页只做配置/诊断）

**Files:**
- Modify: `src/client.tsx`：`createSection` 改为 `SettingsSection`（保留注册 id/order/icon 不变）
- Modify: `src/styles.ts`、`src/locales.ts`
- Modify: `tools/render-check/checks.mjs`
- Test: `node tools/render-check.mjs`

**Interfaces:**
- Consumes: `useOvStore`、`ServerConfig`、`Capture`、`Components`；`ovStore.refreshStatus({force:true})`。
- Produces: `SettingsSection({ ctx, t }: { ctx: any; t: OvTranslate }): React.ReactNode`
- 注册：`settings.section` id=`openviking` order=60 → `SettingsSection`；`settings.section.icon` 不变。

- [x] **Step 1: 写失败的设置页检查**

```js
checks['p2 settings is config and diagnostics only'] = async (env) => {
  env.fixtures.status = fixtures.status
  await loadPlugin(env)
  const view = renderSlot(env, 'settings.section', {})
  await flush(env)
  const page = view.container.querySelector('[data-ov-panel="settings"]')
  assert.ok(page)
  assert.ok(page.textContent.includes('settingsReadonly'))
  assert.ok(page.textContent.includes('testConnection'))
  assert.ok(page.textContent.includes('globalSessions') === false)
  assert.equal(page.querySelector('[role="tablist"]'), null)
  assert.equal(page.querySelector('[role="progressbar"]'), null)
  assert.equal(page.querySelector('[data-ov-global-kpi]'), null)
  assert.ok(page.querySelector('[data-ov-server-config]'), 'server config must be shown')
}

checks['p2 test connection forces one status refresh'] = async (env) => {
  await loadPlugin(env)
  const view = renderSlot(env, 'settings.section', {})
  await flush(env)
  click(env, view.container.querySelector('[data-ov-action="test-connection"]'))
  await flush(env)
  assert.ok(env.rpcCalls.some((call) => call.endpoint === 'openviking/status'))
}
```

- [x] **Step 2: 跑测试确认失败**

Run: `node tools/render-check.mjs`
Expected: FAIL — `[data-ov-panel="settings"]` 不存在，或设置页仍有 6 页签。

- [x] **Step 3: 实现 SettingsSection**

```tsx
function SettingsSection({ ctx, t }: { ctx: any; t: OvTranslate }): React.ReactNode {
  const snapshot = useOvStore(true)
  const [testing, setTesting] = useState(false)
  useStyle()
  const test = async () => {
    setTesting(true)
    try { await ovStore.refreshStatus({ force: true }) } finally { setTesting(false) }
  }
  return (
    <div className="ov-page ov-settings" data-ov-panel="settings">
      <header className="ov-header">
        <div><h2>{t('settingsTitle')}</h2><p>{t('settingsDesc')}</p></div>
        <Pill active={snapshot.status?.connected ?? false}>{snapshot.status?.connected ? t('connected') : t('notConnected')}</Pill>
      </header>
      <p className="ov-hint">{t('settingsReadonly')}</p>
      <section className="ov-settingBlock">
        <h3>{t('connection')}</h3>
        {snapshot.status ? <ServerConfig status={snapshot.status} t={t} /> : <div className="ov-loading">{t('refreshing')}</div>}
        <Button size="sm" data-ov-action="test-connection" disabled={testing} onClick={() => void test()}>{testing ? t('refreshing') : t('testConnection')}</Button>
      </section>
      {snapshot.status ? <section className="ov-settingBlock"><Capture status={snapshot.status} t={t} /></section> : null}
      {snapshot.status ? <section className="ov-settingBlock"><Components status={snapshot.status} t={t} /></section> : null}
      <section className="ov-settingBlock">
        <h3>{t('logs')}</h3>
        <p className="ov-hint">{t('settingsLogsHint')}</p>
      </section>
    </div>
  )
}
```

要点：
- `ServerConfig` 根节点加 `data-ov-server-config="openviking"`（修改现有组件），方便测试和定位。
- 不渲染 `StatusPanels`、`statusTabs`、`SegmentedTabs`、`MemoryFlow`、`Tasks`、`Progress`。
- `settingsReadonly` 明确写“当前宿主未提供写入接口，以下为只读展示”；如果未来加接口，再改复制。
- `createSection` 保留函数名但返回 `SettingsSection`（注册处不用改），或直接把注册组件改为 `SettingsSection`；推荐后者，删掉 `createSection`。
- `Capture` 现在只读；不要给它加 `onChange`。阈值/模型/开关显示值即可。

- [x] **Step 4: 跑测试确认通过**

Run:
```bash
cd tools && node build-client.mjs
cd .. && node tools/render-check.mjs
```
Expected: P2 两项通过；P0/P1/P3/P4/P5 仍通过。

- [x] **Step 5: 构建并提交**

Run: `cd tools && node build-client.mjs`
Expected: 构建成功。

```bash
~/.dsh/bin/git add src/client.tsx src/styles.ts src/locales.ts client.js tools/render-check/checks.mjs
~/.dsh/bin/git commit -m "feat(openviking): make settings config and diagnostics only"
```

---

## Task 11: 行尾失败数、删除旧 UI/轮询、清死 CSS

**Files:**
- Modify: `src/client.tsx`：`OpenVikingNavCount` 改 store；删除 `OpenVikingView`、`SyncButton`、`SyncProgress`、`CommitProgress`、`useOvSync`、`useOvStatus`、`OpenVikingOverview`、`OpenVikingPanel`、`createSection` 残余
- Modify: `src/styles.ts`：删除旧选择器
- Modify: `tools/render-check/checks.mjs`
- Test: `node tools/render-check.mjs`

**Interfaces:**
- Produces: `OpenVikingNavCount` 使用 `useOvStore`；数字取 `status.tasks?.counts.failed ?? 0`。
- 删除后保留 `MemoryFlow`/`StatusPanels`/`Overview`/`Capture`/`Memory`/`Tasks`/`Components`/`ServerConfig`/`StudioFrame`，因为 GlobalPage/Settings 仍用。

- [x] **Step 1: 写失败的行尾/窄栏/共享/残留检查**

```js
checks['p6 trailing shows global failed not queue'] = async (env) => {
  env.fixtures.status = fixtures.makeStatus({ queue: { ...fixtures.status.queue, pending: 2, inProgress: 1 }, tasks: { ...fixtures.status.tasks, counts: { ...fixtures.status.tasks.counts, failed: 2 } } })
  await loadPlugin(env)
  const view = renderSlot(env, 'sidebar.panellist.trailing', { wide: true })
  await flush(env)
  const count = view.container.querySelector('.ovnav-count')
  assert.equal(count.textContent, '2')
  assert.ok(count.getAttribute('title').includes('navFailedDesc'))
}

checks['p7 session panel has narrow contract and no legacy chrome'] = async (env) => {
  env.fixtures.session = fixtures.session
  await loadPlugin(env)
  const view = renderSlot(env, 'sidebar.right.pane.tab', { sessionId: 'demo-0001' })
  await flush(env)
  const panel = view.container.querySelector('[data-ov-panel="session"]')
  assert.ok(panel)
  assert.equal(panel.getAttribute('data-ov-width'), 'narrow')
  assert.equal(panel.querySelector('[role="tablist"]'), null)
  assert.equal(panel.querySelector('.ovview-root'), null)
  assert.equal(panel.querySelector('[data-ov-top-chip]'), null)
  assert.equal(panel.hasAttribute('style'), false)
}

checks['p9 three surfaces share one session status request'] = async (env) => {
  env.fixtures.session = fixtures.session
  await loadPlugin(env)
  renderSlot(env, 'conversation.session.header.utilities', { sessionId: 'demo-0001' })
  renderSlot(env, 'sidebar.right.pane.tab', { sessionId: 'demo-0001' })
  renderSlot(env, 'main', { sessionId: 'demo-0001' })
  await flush(env)
  const statusCalls = env.rpcCalls.filter((call) => call.endpoint === 'openviking/session' && call.payload.action === 'status' && call.payload.sessionId === 'demo-0001')
  assert.equal(statusCalls.length, 1, 'three surfaces must share one session status request')
}

checks['p11 no legacy ui symbols'] = async (env) => {
  await loadPlugin(env)
  assert.equal(env.registered.some((item) => item.name === 'conversation.view'), false)
  const source = env.sourceText
  for (const symbol of ['OpenVikingView', 'SyncButton', 'SyncProgress', 'CommitProgress', 'useOvSync', 'useOvStatus', 'ovview-root', 'ovsync-progress']) {
    assert.equal(source.includes(symbol), false, `legacy symbol still in bundle: ${symbol}`)
  }
}
```

- [x] **Step 2: 跑测试确认失败**

Run: `node tools/render-check.mjs`
Expected: FAIL — 行尾仍显示 3，或旧符号仍在 bundle。

- [x] **Step 3: 改 NavCount 并删除旧代码**

```tsx
function OpenVikingNavCount({ ctx, t, wide = false }: { ctx: any; t: OvTranslate; wide?: boolean }): React.ReactNode {
  const snapshot = useOvStore(wide === true)
  const failed = Number(snapshot.status?.tasks?.counts?.failed ?? 0)
  if (wide !== true || failed <= 0) return null
  return <span className="ovnav-count ovnav-countError" title={t('navFailedDesc')}>{failed > 99 ? '99+' : String(failed)}</span>
}
```

删除清单（按行号删除前先 grep 确认无引用）：
- `conversation.view` 注册（已在 Task 8 删除）。
- `SyncButton`（699-773）、`useOvSync`（513-691）、`useOvStatus`（1460-1502）。
- `OpenVikingView`（1169-1325）、`SyncProgress`（1080-1126）、`CommitProgress`（1127-1168）。
- `OpenVikingOverview`（854-930）、`OpenVikingPanel`（794-803）、`createSection`（1587-1665）；`OpenVikingNavIcon` 保留，`OpenVikingLogo` 保留。
- `StatusPanels`/`Overview`/`Capture`/`Memory`/`Tasks`/`RepairResult`/`Components`/`ServerConfig`/`StudioFrame`/`statusTabs` 保留。
- `useOvSync` 删除后，`SessionPanel`/`TopStatusChip`/`GlobalPage` 必须全部用 store；grep 确认没有 `useOvSync(`/`useOvStatus(`。
- `MemoryFlow` 只接受 `session: SessionSnapshot`；`OpenVikingOverview` 删除后无旧调用。
- 删除 `client.tsx` 顶部不再使用的 import（`useRef`、未用 primitives 等），保持 build 无警告。

CSS 清理：
- `grep -n "ovview-\|ovsync-progress\|ov-sessionProg\|ovsync-bar\|ovsync-chipNav" src/styles.ts src/client.tsx`；把只在已删组件中出现的规则整段删除。
- 保留 `ovsync-chip` 若仍被其他插件使用？本仓库不再用；删除 `.ovsync-chip*`。
- 新增类保留在 `.ov-*` 命名空间；不要删 `ov-flow*`/`ov-page`/`ov-header`/`ov-error`/`ov-empty` 等共享样式。
- 构建后 `grep` 生成的 `client.js` 不应含旧符号（测试 P11 会查）。

- [x] **Step 4: 跑测试确认通过**

Run:
```bash
cd tools && node build-client.mjs
cd .. && node tools/render-check.mjs
```
Expected: P6/P7/P9/P11 通过；P8 由 unit-check 的 `pickError` 覆盖；所有 P0–P5 通过。

- [x] **Step 5: 构建并提交**

Run: `cd tools && node build-client.mjs`
Expected: 构建成功。

```bash
~/.dsh/bin/git add src/client.tsx src/styles.ts src/locales.ts client.js tools/render-check/checks.mjs
~/.dsh/bin/git commit -m "refactor(openviking): remove legacy view and unify status entry"
```

---

## Task 12: 字典、全量测试、构建与手动验收

> **执行结果（2026-12-03，task-12 收口）**
>
> - 状态：自动化全绿，手动验收待用户执行（本任务不代签手验）。
> - 字典：八语言 key 集合在本次收口前已与 `zh` 一致（`ja/es/fr/de/ru/pt` 是 `en` 的别名导出，各 205 key），因此 Step 2 未出现预期的 RED；仍按 Step 1 加入键集合/类型一致性测试作为回归护栏。
> - 代码小修（Task 10/11 review 遗留）：设置页去掉 `Capture`/`Components` 外层重复 `<h3>`；`status === null` 时 Pill 显示中性 `refreshing` 而不是红色 `notConnected`；`styles.ts` 三处 `--dsw-radius-md` 补 `, 12px` 回退；`settingsLogsHint` 与 `locale/en.json`、`locale/zh.json` 的 meta 描述改为「设置页只读诊断，任务中心/修复/Studio 在左侧全局页」。
> - 测试加固：P11 旧符号清单加 `SessionStatusCard`/`ovview-open`/`body.ovview-open`；P6 夹具改为 `failed=4`、`pending=2`、`inProgress=1` 并断言显示 `4`，另加 `failed=0 → 无 .ovnav-count`；P9 断言所有 `openviking/session` status 调用总数为 1（不再只看 demo sessionId）；P2 加断言：无 `input/textarea/select`、`[data-ov-server-config="openviking"]` 精确值、无 `data-ov-action="sync|commit"`。
> - 证据：`node tools/unit-check.mjs` → `unit-check: ok`（exit 0）；`node tools/progress-check.mjs` → `progress-check: ok`；`node tools/ov-store-check.mjs` → global/session/sync-throw/actions 四段 ok；`node tools/render-check.mjs` → `24 passed, 0 failed, 24 total`。构建 `client.js` 磁盘大小 163894 字节，SHA256 `ae60eeebbf7dc3d1032f99fc3279f0cc2666697d717c8f88b791941300815ac5`。
> - Step 6 的 git 提交按 controller 收口要求**未执行**（本轮不落 git 历史）。
> - 手动验收项（Step 5）保持未勾选，等用户在完整重启 DSH 后确认。

**Files:**
- Modify: `src/locales.ts`（补齐 key）
- Modify: `tools/unit-check.mjs`（字典完整性）
- Modify: `docs/superpowers/plans/2026-12-03-openviking-ia-refactor.md`（勾选/结果）
- 更新：OpenViking 设计建议 §10、主文档 §23

**Interfaces:**
- 无新接口；这是收口任务。

新增 key（zh / en；其余六语言用英文值）：
- `topChipHint`: “打开 OpenViking 右侧栏” / “Open OpenViking in the right sidebar”
- `sessionPanelTitle`: “当前会话” / “Current session”
- `sessionPanelDesc`: “压缩、提交与最近任务” / “Compact, commit, and recent tasks”
- `syncAndCompact`: “压缩并同步” / “Compact & sync”
- `commitOnly`: “仅提交” / “Commit only”
- `recentSessionTasks`: “本会话最近任务” / “Recent tasks in this session”
- `globalTitle`: “OpenViking 全局” / “OpenViking overview”
- `globalDesc`: “跨会话状态、任务与记忆” / “Cross-session status, tasks, and memories”
- `globalSessions` / `globalPending` / `globalRunning` / `globalMemories` / `globalFailed`
- `openRightPanel`: “打开右侧栏” / “Open right panel”
- `settingsTitle` / `settingsDesc` / `settingsReadonly` / `testConnection` / `settingsLogsHint`
- `navFailedDesc`: “全局失败任务，点击进入任务中心” / “Failed tasks across sessions; open Task Center”
- `retry`: “重试” / “Retry”
- `pendingTokens`: “待处理 Token” / “Pending tokens”
- `commits` / `lastCommit` / `connected` / `notConnected` / `logs`（若已有同名 key，复用，不重复加）
- `shortSession` 不需要 key（只截 id）。

- [x] **Step 1: 加字典完整性测试**

在 `tools/unit-check.mjs` 追加：

```js
const localeDir = 'src/locales.ts'
const localeOut = join(mkdtempSync(join(tmpdir(), 'ov-locale-')), 'locales.cjs')
await build({ entryPoints: [localeDir], bundle: true, format: 'cjs', platform: 'node', target: 'node22', outfile: localeOut, logLevel: 'silent' })
const locales = require(localeOut)
const zhKeys = Object.keys(locales.zh).sort()
for (const name of ['en', 'ja', 'es', 'fr', 'de', 'ru', 'pt']) {
  const keys = Object.keys(locales[name]).sort()
  assert.deepEqual(keys, zhKeys, `${name} locale keys differ from zh`)
}
```

- [x] **Step 2: 跑测试确认失败**（实际未红：八语言 key 已一致；测试保留为回归护栏）

Run: `node tools/unit-check.mjs`
Expected: FAIL — 新 key 只在 zh/en 有，其他字典缺。

- [x] **Step 3: 补字典并更新文档**（无需补 key；文档见执行结果块）

- 在 `src/locales.ts` 的 `zh`/`en` 加完整 key；其余六个字典补英文值，保证 key 集合一致。
- 若新 key 与旧 key 重复（如 `refresh`、`failed`、`syncCompacting`），复用旧 key，不重复定义。
- 更新设计建议 §10「实施状态」：计划已落盘，等待 review；未改代码。
- 更新主文档 §23：链接计划文件；记录 A 方案、API 结论（`ctx.sidebarRight.openTab`）、`multiple:false` 决策。
- 把计划文件写入 OpenViking：本地与 OpenViking 两份计划文档。

- [x] **Step 4: 全量测试**（unit/progress/store/render 全绿）

Run:
```bash
cd tools && node build-client.mjs
cd ..
node tools/unit-check.mjs
node tools/progress-check.mjs
node tools/ov-store-check.mjs
node tools/render-check.mjs
```
Expected: 四个测试全部 `ok`；`built .../client.js (... bytes)` 无错误。

- [ ] **Step 5: 手动验收（在 DSH 中完整重启后）**

- 顶部：会话标题行只有只读状态芯片；点击打开右栏并聚焦 OpenViking（已有标签时聚焦，不新增）。
- 右侧：窄宽 280–360px 无横向滚动；只显示当前会话 meter/stage/actions/recent；压缩并同步、仅提交、重试均可用；不隐藏输入框。
- 左侧：OpenViking 图标打开全局页；6 页签顺序正确；KPI/当前会话小卡/流水线可见；无提交按钮、无服务端凭据。
- 设置：只有连接/只读配置/组件健康/日志；无 6 页签/进度条；测试连接会发一次 status。
- 行尾：失败数正确（不是 pending+inProgress）；0 或窄栏不显示。
- 明暗主题、中英文、`prefers-reduced-motion`、多会话切换、Studio iframe 均正常。
- 旧功能回归：同步/提交/失败重试/一键修复/记忆列表/任务列表/组件状态/服务端信息不丢。

- [x] **Step 6: 最终提交（已取消）**——按 controller 收口口径，本轮不执行 git；构建已由 Step 4 完成。

```bash
cd tools && node build-client.mjs
cd ..
~/.dsh/bin/git add src/client.tsx src/ovTypes.ts src/ovFormat.ts src/ovStore.ts src/progress.tsx src/styles.ts src/locales.ts client.js tools docs/superpowers/plans/2026-12-03-openviking-ia-refactor.md
~/.dsh/bin/git commit -m "feat(openviking): complete four-surface IA and unified progress"
```

**完成后回报：** 给出测试命令输出、构建输出、手动验收勾选、计划/设计文档 URI；如果没有完成，明确卡在哪一步（不要用“应该可以”）。

---

## Self-Review

- **Spec coverage:** Task 7 右栏；Task 8 顶部 + 删除 view + 右栏单例；Task 9 左页 6 页签/KPI/流水线/当前会话小卡；Task 10 设置只读；Task 11 行尾失败数与旧 UI 清理；Task 12 字典/测试/手验。进度原语 Task 5；store Task 2–4；Timeline 不复用已在 Spec 结论中说明，本计划不引入。
- **Step scan:** 每个 UI 任务先写失败断言、再实现、再跑通过、再构建/提交；没有“TBD”“handle edge cases”。
- **Type consistency:** `OvSurfaceProps`、`SessionSnapshot`、`ActionOutcome`、`OvStore` 名称在 Task 2–10 一致；`MemoryFlow` 从 `sync` 改为 `session` 在 Task 9 明确；`createSection` 删除后不再被引用。
- **Review Focus:** 首页无会话/多面共享/窄栏/只读设置/错误优先级均有对应断言（P3/P4/P2/P7/P8/P9）。
- **Proportion:** 计划以接口、断言和决策为主，未贴完整组件实现；组件代码块只保留结构关键行。