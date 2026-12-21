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
assert.equal(fmt.pickError({ actionError: '  ', pollError: 'b' }), 'b')
assert.equal(fmt.pickError({ actionError: '   ', pollError: '', lastTaskError: ' ', stateError: '' }), '')
assert.equal(fmt.pickError({}), '')

// —— 界面告警只数仍待处理的失败；历史原始失败记录不能把徽标/KPI 重新点亮 ——
assert.equal(fmt.unresolvedFailureCount({ failed: 30, unresolved: 0 }), 0)
assert.equal(fmt.unresolvedFailureCount({ failed: 30, unresolved: 2 }), 2)
assert.equal(fmt.unresolvedFailureCount({ failed: 4 }), 4)
assert.equal(fmt.unresolvedFailureCount({ failed: 4, unresolved: null }), 4)
assert.equal(fmt.unresolvedFailureCount({ failed: -1, unresolved: -3 }), 0)
assert.equal(fmt.unresolvedFailureCount(null), 0)
assert.equal(fmt.taskDispositionLabel('covered', t), 'taskCovered')
assert.equal(fmt.taskDispositionLabel('empty', t), 'taskNoPending')
assert.equal(fmt.taskDispositionLabel('open', t), 'taskUnresolved')
assert.equal(fmt.taskDispositionLabel('unsupported', t), 'taskUnresolved')
assert.equal(fmt.taskDispositionLabel('', t), 'taskUnresolved')

// —— 失败根因与处理建议：任务中心失败列表靠这两个函数出文案 ——
assert.equal(fmt.causeLabel('auth', t), 'taskCauseAuth')
assert.equal(fmt.causeLabel('budget', t), 'taskCauseBudget')
assert.equal(fmt.causeLabel('timeout', t), 'taskCauseTimeout')
assert.equal(fmt.causeLabel('cancelled', t), 'taskCauseCancelled')
assert.equal(fmt.causeLabel('unknown', t), 'taskCauseUnknown')
assert.equal(fmt.causeLabel('', t), 'taskCauseNone')
assert.equal(fmt.causeLabel('weird', t), 'taskCauseNone')
assert.equal(fmt.causeAdvice('auth', t), 'taskAdviceAuth')
assert.equal(fmt.causeAdvice('budget', t), 'taskAdviceBudget')
assert.equal(fmt.causeAdvice('timeout', t), 'taskAdviceTimeout')
assert.equal(fmt.causeAdvice('cancelled', t), 'taskAdviceCancelled')
assert.equal(fmt.causeAdvice('unknown', t), 'taskAdviceUnknown')
assert.equal(fmt.causeAdvice('', t), 'taskAdviceNone')
assert.equal(fmt.causeAdvice('weird', t), 'taskAdviceNone')

// —— 字典键集合一致性：八种语言的 key 必须与 zh 完全一致，且值非空 ——
const localesOut = join(mkdtempSync(join(tmpdir(), 'ov-locales-')), 'locales.cjs')
await build({
  entryPoints: ['src/locales.ts'],
  bundle: true,
  format: 'cjs',
  platform: 'node',
  target: 'node22',
  outfile: localesOut,
  logLevel: 'silent',
})
const locales = require(localesOut)
const names = ['en', 'ja', 'es', 'fr', 'de', 'ru', 'pt']
const zhKeys = Object.keys(locales.zh).sort()
assert.ok(zhKeys.length > 0, 'zh dictionary must not be empty')
for (const name of names) {
  const dict = locales[name]
  assert.ok(dict, `missing dictionary ${name}`)
  const keys = Object.keys(dict).sort()
  const missing = zhKeys.filter((key) => !keys.includes(key))
  const extra = keys.filter((key) => !zhKeys.includes(key))
  assert.deepEqual(missing, [], `${name} is missing keys: ${missing.join(', ')}`)
  assert.deepEqual(extra, [], `${name} has extra keys: ${extra.join(', ')}`)
  for (const key of keys) assert.equal(typeof dict[key], 'string', `${name}.${key} must be a string`)
  // 注：空串是合法值（如 taskAdviceNone 表示「无需建议」），这里只校验键集合与类型。
}
// 信息架构改版新增的 key，防止后续再次改名时只改一处。
for (const key of ['topChipHint', 'navFailedDesc', 'settingsLogsHint', 'sessionPanelTitle', 'syncAndCompact', 'commitOnly', 'globalTitle']) {
  assert.ok(Object.prototype.hasOwnProperty.call(locales.zh, key), `zh missing key ${key}`)
  assert.ok(Object.prototype.hasOwnProperty.call(locales.en, key), `en missing key ${key}`)
}

console.log('unit-check: ok')
