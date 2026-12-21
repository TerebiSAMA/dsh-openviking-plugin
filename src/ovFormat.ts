/**
 * OpenViking 浏览器半的纯格式化函数。
 *
 * 这些函数原先定义在 `client.tsx` 里，现在单独成文件，方便单元测试（esbuild
 * 打成 CJS 后直接 require）和后续多个 UI 面共用。函数体保持原样，只把翻译函数
 * 的参数类型统一成 `OvTranslate`。
 */

import type { OvCommitPhase, OvSyncState, OvSyncTone, OvTranslate } from './ovTypes.ts'

/** 把服务端任务状态映射成进度阶段。 */
export function commitPhase(status: string): OvCommitPhase {
  const value = String(status ?? '').toLowerCase()
  if (value === 'completed' || value === 'succeeded' || value === 'success') return 'done'
  if (value === 'failed' || value === 'error') return 'failed'
  if (value === 'cancelled' || value === 'canceled') return 'cancelled'
  if (value === 'running' || value === 'processing') return 'running'
  return 'queued'
}

/** 阶段是否已到终态。 */
export function commitFinished(phase: OvCommitPhase): boolean {
  return phase === 'done' || phase === 'failed' || phase === 'cancelled'
}

/** 失败根因对应的文案键。 */
export function causeLabel(cause: string, t: OvTranslate): string {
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

/** 失败根因对应的处理建议文案键。 */
export function causeAdvice(cause: string, t: OvTranslate): string {
  switch (cause) {
    case 'auth':
      return t('taskAdviceAuth')
    case 'budget':
      return t('taskAdviceBudget')
    case 'timeout':
      return t('taskAdviceTimeout')
    case 'cancelled':
      return t('taskAdviceCancelled')
    case 'unknown':
      return t('taskAdviceUnknown')
    default:
      return t('taskAdviceNone')
  }
}

/** 把会话状态归成一个色调。 */
export function syncTone(state: OvSyncState | null): OvSyncTone {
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
export function formatTokensShort(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0'
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return String(Math.round(value))
}

/** 同步状态的短文案。 */
export function syncLabel(tone: OvSyncTone, state: OvSyncState | null, t: OvTranslate): string {
  if (tone === 'running') return t('syncSyncing')
  if (tone === 'error') return t('syncFailed')
  if (tone === 'pending') return `${t('syncPending')} ${formatTokensShort(Number(state?.pendingTokens ?? 0))}`
  return t('syncIdle')
}

/**
 * 按优先级挑出要展示的错误：动作失败 > 轮询失败 > 上次任务失败 > 状态自报错误。
 *
 * 空字符串与纯空白都视为「没有这条」，这样调用方不用自己再 trim 一遍。
 */
export function pickError(input: { actionError?: string; pollError?: string; lastTaskError?: string; stateError?: string }): string {
  for (const value of [input.actionError, input.pollError, input.lastTaskError, input.stateError]) {
    const text = String(value ?? '').trim()
    if (text !== '') return text
  }
  return ''
}

/**
 * 界面告警只统计仍待处理的失败任务。
 *
 * `failed` 是服务端任务审计里的历史原始记录，重试成功后旧记录不会被改写；
 * `unresolved` 才是宿主对失败任务逐条判定后仍需处理的数目。旧版宿主不返回
 * `unresolved` 时退回原始失败数，避免把未知状态误报成零。
 */
export function unresolvedFailureCount(counts: { failed?: number; unresolved?: number | null } | null | undefined): number {
  const raw = counts?.unresolved
  if (raw !== undefined && raw !== null && Number.isFinite(Number(raw))) return Math.max(0, Number(raw))
  const failed = Number(counts?.failed ?? 0)
  return Number.isFinite(failed) ? Math.max(0, failed) : 0
}

/** 失败任务逐条处置结果对应的文案键。 */
export function taskDispositionLabel(disposition: string | undefined, t: OvTranslate): string {
  switch (disposition) {
    case 'covered':
      return t('taskCovered')
    case 'empty':
      return t('taskNoPending')
    default:
      return t('taskUnresolved')
  }
}

/** 流水线上的一步。 */
export type OvFlowStep = 'extract' | 'embed' | 'write'

/** 处理后端返回的 `stage`：只认已知档位，其余一律当「未知」，不硬塞进某一步。 */
export function flowStepOf(stage: string | undefined | null): OvFlowStep | null {
  const key = String(stage ?? '').trim().toLowerCase()
  if (key === 'extracting' || key === 'extract' || key === 'llm') return 'extract'
  if (key === 'embedding' || key === 'embed' || key === 'vector') return 'embed'
  if (key === 'semantic') return 'write'
  return null
}

/** 三步在流水线上的先后顺序，用于把「当前步」之前的两步画成已完成。 */
export const FLOW_STEP_ORDER: readonly ['extract', 'embed', 'write'] = ['extract', 'embed', 'write']

/**
 * 把服务端任务阶段翻译成可读文案。
 *
 * 服务端 `stage` 的取值随版本变化，所以只映射已知值，未知值原样透出，
 * 免得「不知道」把真正的阶段名吃掉。
 * @param stage - 服务端返回的 `stage`。
 * @param t - 翻译函数。
 * @returns 阶段文案。
 */
export function stageText(stage: string | undefined, t: OvTranslate): string {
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
