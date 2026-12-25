/**
 * OpenViking 的三个进度原语。
 *
 * 顶部芯片、右侧会话面板、左侧全局页共用同一套进度语义：
 * - `OvMeter`：有可信阈值时画确定进度条（role="progressbar"），阈值未知时只报数、不假装有百分比；
 * - `OvStageTrail`：画「提取 → 嵌入 → 写入」三步流水线，只报状态，不报百分比；
 * - `OvStatusDot`：状态色点，颜色语义由 `data-ov-status-dot` 决定。
 *
 * 组件只负责展示，不取数、不轮询；颜色全部来自主题令牌。
 */

import * as React from 'react'
import { FLOW_STEP_ORDER, flowStepOf, formatTokensShort } from './ovFormat.ts'
import type { OvSyncTone, OvTranslate } from './ovTypes.ts'

/** 每一步的文案键；三步的顺序以 `FLOW_STEP_ORDER` 为准。 */
const FLOW_STEP_LABELS: Record<(typeof FLOW_STEP_ORDER)[number], string> = {
  extract: 'flowStepExtract',
  embed: 'flowStepEmbed',
  write: 'flowStepWrite',
}

/** 进度条的 props。 */
export type OvMeterProps = {
  /** 已用量（token 数）。 */
  pending: number
  /** 触发提交的阈值；`<= 0` 或非法值表示阈值未知。 */
  threshold: number
  /** 状态色调，决定填充色。 */
  tone?: OvSyncTone
  /** 可选标签，放在条前。 */
  label?: string
  /** 紧凑模式，用于窄右栏/芯片。 */
  compact?: boolean
}

/**
 * 确定/未知两种进度展示。
 *
 * @param props - 见 `OvMeterProps`。
 * @returns 进度条节点。
 */
export function OvMeter({ pending, threshold, tone = 'idle', label, compact = false }: OvMeterProps): React.ReactNode {
  // 非数字、NaN、Infinity 一律按 0 处理，避免把 NaN% 写进样式。
  const pendingValue = Number.isFinite(Number(pending)) ? Number(pending) : 0
  const thresholdValue = Number.isFinite(Number(threshold)) ? Number(threshold) : 0
  const hasLabel = label !== undefined && label !== ''

  // 阈值未知：没有可信百分比，只报已用量，绝不出 role="progressbar"。
  if (!(thresholdValue > 0)) {
    return (
      <span className="ov-meter" data-ov-meter="unknown" data-tone={tone} data-compact={compact ? 'true' : undefined}>
        {hasLabel ? <span className="ov-meterLabel">{label}</span> : null}
        <span className="ov-meterText">{formatTokensShort(pendingValue)}</span>
      </span>
    )
  }

  const ratio = Math.max(0, Math.min(100, Math.round((pendingValue / thresholdValue) * 100)))
  return (
    <span
      className="ov-meter"
      data-ov-meter="ratio"
      data-tone={tone}
      data-compact={compact ? 'true' : undefined}
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={ratio}
      aria-label={label}
    >
      {hasLabel ? <span className="ov-meterLabel">{label}</span> : null}
      <span className="ov-meterTrack" aria-hidden="true">
        <span className="ov-meterFill" style={{ width: `${ratio}%` }} />
      </span>
      <span className="ov-meterText">{`${formatTokensShort(pendingValue)} / ${formatTokensShort(thresholdValue)}`}</span>
    </span>
  )
}

/** 阶段流水线的 props。 */
export type OvStageTrailProps = {
  /** 服务端返回的 stage；只用于定位「当前步」。 */
  stage?: string | null
  /** 是否在跑；不跑时三步都显示等待。 */
  running?: boolean
  /** 取文案的函数。 */
  t: OvTranslate
  /** 紧凑模式，用于窄右栏/芯片。 */
  compact?: boolean
}

/**
 * 三步流水线（提取 → 嵌入 → 写入）。
 *
 * 只画状态（done/active/waiting），不画百分比，也不输出 aria-valuenow；
 * 根节点用 role="status" 让读屏在阶段变化时播报。
 *
 * @param props - 见 `OvStageTrailProps`。
 * @returns 阶段轨迹节点。
 */
export function OvStageTrail({ stage, running = false, t, compact = false }: OvStageTrailProps): React.ReactNode {
  const activeStep = running ? flowStepOf(stage) : null
  const activeIndex = activeStep === null ? -1 : FLOW_STEP_ORDER.indexOf(activeStep)
  // 在跑但 stage 认不出来：三步全等待，并把「未知」透出来供排查。
  const unknown = running && activeStep === null
  return (
    <div
      className="ov-stageTrail"
      data-ov-stage-trail="openviking"
      data-unknown={unknown ? 'true' : undefined}
      data-compact={compact ? 'true' : undefined}
      role="status"
      aria-busy={running ? 'true' : 'false'}
    >
      {FLOW_STEP_ORDER.map((step, index) => {
        const state = activeIndex < 0 ? 'waiting' : index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'waiting'
        return (
          <span className="ov-stageTrailStep" data-step={step} data-state={state} key={step}>
            <span className="ov-stageTrailDot" aria-hidden="true" />
            <span className="ov-stageTrailLabel">{t(FLOW_STEP_LABELS[step])}</span>
          </span>
        )
      })}
    </div>
  )
}

/** 状态色点的 props。 */
export type OvStatusDotProps = {
  /** 状态色调。 */
  tone: OvSyncTone
  /** 是否呼吸；只影响动画类名，不改变语义。 */
  pulse?: boolean
}

/**
 * 状态色点。
 *
 * @param props - 见 `OvStatusDotProps`。
 * @returns 色点节点。
 */
export function OvStatusDot({ tone, pulse = false }: OvStatusDotProps): React.ReactNode {
  return <span data-ov-status-dot={tone} aria-hidden="true" className={pulse ? 'ov-statusDot ov-statusDotPulse' : 'ov-statusDot'} />
}