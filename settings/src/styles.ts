/**
 * 页面样式。手�?bundle 不经�?CSS Modules 构建，因此这里是一段普�?CSS 文本�? * 由页面组件在挂载时注入一次（幂等）�? *
 * 取色沿用 DSH 的设计令牌（`--dsw-alias-*`），跟随应用主题自动切换�? */

/** 页面样式表�?*/
export const PAGE_CSS = `
.ov-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  min-width: 0;
  padding: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 1.6;
}

.ov-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.ov-headerText {
  min-width: 0;
}

.ov-title {
  margin: 0;
  font-size: 20px;
  font-weight: 500;
  line-height: 28px;
  color: var(--dsw-alias-label-primary);
}

.ov-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-secondary);
}

.ov-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
  container: ov-stack / inline-size;
}

.ov-hero {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 12px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-alias-bg-layer-1);
}

.ov-heroTop {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ov-heroText {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ov-workspace {
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
}

.ov-url {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
  word-break: break-all;
}

.ov-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ov-badgeText {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ov-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ov-linkButton {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 30px;
  padding: 0 12px;
  border: 0.5px solid transparent;
  border-radius: 999px;
  background: var(--dsw-alias-button-primary-fill);
  color: var(--dsw-alias-label-primary-foreground);
  font-size: 12px;
  line-height: 18px;
  text-decoration: none;
  transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out);
}

.ov-linkButtonGhost {
  background: var(--dsw-alias-bg-layer-2);
  border-color: var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
}

@media (hover: hover) {
  .ov-linkButton:hover {
    background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-button-primary-fill));
  }

  .ov-linkButtonGhost:hover {
    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-3));
  }
}

.ov-linkButton:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary));
  outline-offset: 1px;
}

.ov-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.ov-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-alias-bg-layer-1);
}

.ov-cardTitle {
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  color: var(--dsw-alias-label-secondary);
}

.ov-cardValue {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
}

.ov-cardHint {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}

.ov-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.ov-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 8px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-2);
}

.ov-statValue {
  font-size: 20px;
  font-weight: 600;
  line-height: 26px;
  font-variant-numeric: tabular-nums;
  text-align: center;
  color: var(--dsw-alias-label-primary);
}

.ov-statLabel {
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  color: var(--dsw-alias-label-secondary);
}

@container ov-stack (width <= 700px) {
  .ov-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@container ov-stack (width <= 560px) {
  .ov-cards {
    grid-template-columns: minmax(0, 1fr);
  }
}

.ov-panel {
  padding: 10px 12px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-alias-bg-layer-1);
}

.ov-panelTitle {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}

.ov-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ov-listSpaced {
  gap: 8px;
  margin-top: 8px;
}

.ov-listItem {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
  padding: 6px 0;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 13px;
}

.ov-listItem:last-child {
  border-bottom: none;
}

/* 失败任务行：ov-listItem 是单行两端对齐，这里要「类型+根因」一行、建议与错误另起。 */
.ov-failedItem {
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  padding: 8px 0;
}

.ov-failedItemHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

.ov-listLabel {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--dsw-alias-label-primary);
}

.ov-listLabelText {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ov-listValue {
  flex: none;
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
}

.ov-ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ov-empty,
.ov-loading {
  padding: 8px 0;
  font-size: 13px;
  color: var(--dsw-alias-label-tertiary);
}

.ov-error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: 0.5px solid var(--dsw-alias-state-error-primary);
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}

.ov-hint {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}

.ov-hintFlush {
  margin-top: 0;
}

.ov-panelHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

.ov-panelHeader .ov-panelTitle {
  margin-bottom: 0;
}

.ov-badgesSpaced {
  margin: 8px 0 4px;
}

.ov-errorInline {
  margin: 8px 0 0;
}

.ov-listValue.ov-ellipsis {
  flex: 1 1 auto;
  min-width: 0;
  text-align: right;
}

.ov-repairBox {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.ov-repairText {
  min-width: 0;
  flex: 1 1 320px;
}

.ov-repairActions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
  flex: none;
}

/* 顶栏芯片：只读状态 + 打开右侧栏。 */
.ov-topChip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 180px;
  height: 24px;
  box-sizing: border-box;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color var(--ds-transition-duration, 0.2s) ease-in-out;
}

.ov-topChip:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.ov-topChip:disabled {
  cursor: default;
  opacity: 0.6;
}

.ov-topChipText {
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 状态圆点：颜色只由 tone 决定，取主题里的状态色。 */
.ov-topChip-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ov-topChip-color, var(--dsw-alias-label-secondary));
}

.ov-topChip-tone-idle {
  --ov-topChip-color: var(--dsw-alias-state-success-primary);
}

.ov-topChip-tone-pending {
  --ov-topChip-color: var(--dsw-alias-state-warn-primary);
}

.ov-topChip-tone-running {
  --ov-topChip-color: var(--dsw-alias-brand-primary-new-colorprimary-new-color);
}

.ov-topChip-tone-error {
  --ov-topChip-color: var(--dsw-alias-label-danger);
}

.ov-topChip:focus-visible {
  outline: 2px solid var(--dsw-alias-border-focused);
  outline-offset: 2px;
}

/* ===================== 右侧栏「OpenViking」标�?===================== */

/* 面板外壳：撑满 main / 右栏，内容区自己滚动。 */
.ovside-panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  box-sizing: border-box;
}

/* 右侧栏标签标题（标签页顶部那一行）�?*/
.ovside-tabTitle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: inherit;
  font-weight: 500;
}

/* ===================== 左侧栏「OpenViking 会话概览�?===================== */

.ovnav-icon {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  line-height: 0;
  vertical-align: middle;
}

/* 行尾失败数：走官方 sidebar.panellist.trailing 插槽，右对齐，不压图标。 */
.ovnav-count {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  min-width: 12px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}

/* 失败数用危险色，和顶栏 error tone 对齐。 */
.ovnav-countError {
  color: var(--dsw-alias-label-danger, #cf222e);
}

.ov-overview {
  --ov-pulse-accent: var(--dsw-alias-state-business-primary, #8b5cf6);
  --ov-pulse-line: color-mix(in srgb, var(--ov-pulse-accent) 22%, var(--dsw-alias-border-l2));
  gap: 10px;
  padding: 16px;
  overflow-y: auto;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 1.6;
}

/* ===================== 概览页头带（对齐 dsh-context「多 Agent 编队」页） ===================== */

/* 眉标 + 标题（带信号条与连接胶囊）+ 副标题，右侧四格指标，刷新压在指标下方。
 * 底色是白卡上叠一层极淡的紫/品牌双色渐变，外加一层同色系投影，不做重描边。 */
.ov-pulseHeader {
  display: grid;
  grid-template-columns: minmax(210px, 1fr) auto;
  gap: 10px 20px;
  padding: 15px 16px 13px;
  overflow: hidden;
  border: 1px solid var(--ov-pulse-line);
  border-radius: 14px;
  background-color: var(--dsw-alias-bg-layer-1);
  background-image:
    radial-gradient(circle at 8% 0%, color-mix(in srgb, var(--ov-pulse-accent) 14%, transparent), transparent 42%),
    linear-gradient(
      115deg,
      color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 5%, transparent),
      transparent 55%
    );
  box-shadow: 0 8px 28px color-mix(in srgb, var(--ov-pulse-accent) 7%, transparent);
  box-sizing: border-box;
}

.ov-pulseHeading {
  min-width: 0;
}

.ov-pulseEyebrow {
  color: var(--ov-pulse-accent);
  letter-spacing: 0.18em;
  font-size: 10px;
  font-weight: 750;
  line-height: 14px;
  text-transform: uppercase;
}

.ov-pulseTitleRow {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  margin-top: 3px;
}

/* 标题旁的三根小信号条：纯装饰，表达「这条流水线在动」。 */
.ov-pulseBeacon {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 16px;
  flex: none;
}

.ov-pulseBeacon i {
  width: 3px;
  border-radius: 1px;
  background: color-mix(in srgb, var(--ov-pulse-accent) 75%, transparent);
  animation: ov-pulse-beacon 1.4s ease-in-out infinite;
}

.ov-pulseBeacon i:nth-child(1) {
  height: 8px;
  animation-delay: 0s;
}

.ov-pulseBeacon i:nth-child(2) {
  height: 12px;
  animation-delay: 0.18s;
}

.ov-pulseBeacon i:nth-child(3) {
  height: 16px;
  animation-delay: 0.36s;
}

.ov-pulseBadge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  height: 20px;
  padding: 0 7px;
  border: 1px solid color-mix(in srgb, var(--ov-pulse-accent) 26%, var(--dsw-alias-border-l2));
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 62%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  font-weight: 650;
  line-height: 18px;
  white-space: nowrap;
}

.ov-pulseBadgeDot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-label-tertiary);
}

.ov-pulseBadge[data-state='ok'] .ov-pulseBadgeDot {
  background: var(--dsw-alias-state-success-primary, #1f883d);
}

.ov-pulseBadge[data-state='warn'] .ov-pulseBadgeDot {
  background: var(--dsw-alias-state-warn-primary, #bf8700);
}

.ov-pulseSubtitle {
  margin-top: 4px;
  max-width: 520px;
}

.ov-pulseStats {
  display: grid;
  grid-template-columns: repeat(4, minmax(62px, 1fr));
  align-self: start;
  gap: 6px;
  min-width: 0;
}

.ov-pulseStat {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  padding: 7px 9px 6px;
  border: 1px solid color-mix(in srgb, var(--ov-pulse-accent) 13%, var(--dsw-alias-border-l2));
  border-radius: 9px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent);
  box-sizing: border-box;
}

.ov-pulseStatLabel {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 14px;
}

.ov-pulseStatValue {
  color: var(--dsw-alias-label-primary);
  font-size: 18px;
  font-weight: 650;
  line-height: 24px;
  font-variant-numeric: tabular-nums;
}

.ov-pulseActions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  grid-column: 2;
}

@keyframes ov-pulse-beacon {
  0%,
  100% {
    opacity: 0.35;
  }
  50% {
    opacity: 1;
  }
}

/* ===================== 概览页「记忆流水线」 ===================== */

/* 会话总数 → 待处理 → 处理中 → 记忆条目：一条横向链路。
 * 连线在忙时跑光点、空闲时是虚线；「处理中」是链路里唯一会呼吸的节点，
 * 它脚下再拉一条思维导图分支，把三步作为孩子挂在主干右侧。
 * 动效只用 transform/opacity/box-shadow，避免触发重排；reduced-motion 下全部静止。 */
/* 卡片本体：与「编队」页的卡片同语汇——白卡、1px 描边、轻微投影、12px 圆角。 */
.ov-flow {
  --ov-flow-accent: var(--ov-pulse-accent, var(--dsw-alias-state-business-primary, #8b5cf6));
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--color-neutral-500, #6e7781) 8%, transparent);
  box-sizing: border-box;
}

/* 卡头：图标方块 + 标题/副标题 + 右侧运行胶囊。 */
.ov-flowHead {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

/* 图标：三个小圆点组成的「节点图」示意，底色取页头同款品牌淡色。 */
.ov-flowIcon {
  position: relative;
  flex: none;
  width: 18px;
  height: 18px;
  margin-top: 1px;
  border: 0.5px solid color-mix(in srgb, var(--ov-flow-accent) 32%, transparent);
  border-radius: 5px;
  background: color-mix(in srgb, var(--ov-flow-accent) 12%, transparent);
}

.ov-flowIcon i {
  position: absolute;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--ov-flow-accent) 88%, transparent);
}

.ov-flowIcon i:nth-child(1) {
  top: 4px;
  left: 4px;
}

.ov-flowIcon i:nth-child(2) {
  top: 4px;
  right: 4px;
}

.ov-flowIcon i:nth-child(3) {
  bottom: 4px;
  left: 50%;
  margin-left: -1.5px;
}

.ov-flowText {
  min-width: 0;
}

.ov-flowTitle {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 18px;
}

.ov-flowSubtitle {
  margin-top: 1px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 15px;
}

/* 运行胶囊：把「空闲 / 运行中 · 阶段」压进一枚小胶囊，和编队页的筛选 chip 同形。 */
.ov-flowChip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  max-width: 46%;
  height: 22px;
  margin-left: auto;
  padding: 0 8px;
  border: 1px solid color-mix(in srgb, var(--ov-pulse-line, var(--dsw-alias-border-l2)) 90%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 72%, transparent);
  box-sizing: border-box;
}

/* 图例：等待 / 进行中 / 完成 三块色标 + 一条连线示意。 */
.ov-flowLegend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 14px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 15px;
}

.ov-flowLegendItem {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.ov-flowLegendItem i {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background: var(--dsw-alias-border-l2);
}

.ov-flowLegendItem[data-tone='active'] i {
  background: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
}

.ov-flowLegendItem[data-tone='done'] i {
  background: var(--dsw-alias-state-success-primary, #1f883d);
}

.ov-flowLegendEdge b {
  width: 18px;
  height: 2px;
  border-radius: 1px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 32%, transparent);
}

/* 画布：整条流程画在这块浅色底板上；窄了就横向滚动，方块不缩小、不换行。 */
.ov-flowCanvas {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 12px 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 62%, transparent);
  overflow-x: auto;
  overflow-y: hidden;
  box-sizing: border-box;
}

/* 头部右上：空闲说「空闲」，忙时说「运行中 · 当前阶段」——最需要的信息放在最靠前�?*/
.ov-flowTone {
  display: block;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}

.ov-flowToneDot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-border-l3, #8b949e);
}

.ov-flow[data-ov-flow='busy'] .ov-flowChip {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 32%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 7%, transparent);
}

.ov-flow[data-ov-flow='busy'] .ov-flowTone {
  color: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
}

.ov-flow[data-ov-flow='busy'] .ov-flowToneDot {
  background: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
  animation: ov-flow-pulse 1.6s ease-in-out infinite;
}

/* 流程轨道：七个方块并排，方块之间用箭头连起来。 */
.ov-flowTrack {
  display: flex;
  align-items: stretch;
  min-width: 0;
}

/* 方块：计数方块显示大数字，工位方块显示状态；七个一样大，沿轨道均分。 */
.ov-flowBox {
  --ov-box-hue: var(--dsw-alias-label-secondary);
  position: relative;
  flex: 1 1 0;
  min-width: 96px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px 9px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-top: 2px solid color-mix(in srgb, var(--ov-box-hue) 70%, var(--dsw-alias-border-l2));
  border-radius: 12px;
  background-color: var(--dsw-alias-bg-layer-1);
  background-image: linear-gradient(125deg, color-mix(in srgb, var(--ov-box-hue) 9%, transparent), transparent 62%);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--color-neutral-500, #6e7781) 8%, transparent);
  box-sizing: border-box;
  transition:
    border-color 0.2s var(--ds-ease-in-out, ease-in-out),
    box-shadow 0.2s var(--ds-ease-in-out, ease-in-out);
}

/* 每条色带说明这块在链路里是什么：会话=紫、待处理=琥珀、处理中与向量=品牌蓝、
 * LLM 提取=紫、写入与记忆=绿。 */
.ov-flowBox[data-key='sessions'],
.ov-flowBox[data-key='extract'] {
  --ov-box-hue: var(--dsw-alias-state-business-primary, #8b5cf6);
}

.ov-flowBox[data-key='pending'] {
  --ov-box-hue: var(--dsw-alias-state-warn-primary, #bf8700);
}

.ov-flowBox[data-key='running'],
.ov-flowBox[data-key='embed'] {
  --ov-box-hue: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
}

.ov-flowBox[data-key='write'],
.ov-flowBox[data-key='memories'] {
  --ov-box-hue: var(--dsw-alias-state-success-primary, #1f883d);
}

/* 状态圆点：等待=灰虚线空心，进行中=品牌色实心呼吸，完成=成功绿实心。 */
.ov-flowBoxDot {
  flex: none;
  width: 7px;
  height: 7px;
  margin-bottom: 3px;
  border: 1px dashed var(--dsw-alias-border-l3, #8b949e);
  border-radius: 50%;
  background: transparent;
}

.ov-flowBoxLabel {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: var(--dsw-alias-label-secondary);
}

.ov-flowBoxValue {
  margin-top: auto;
  font-size: 24px;
  font-weight: 650;
  line-height: 30px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
}

/* 工位的「值」是状态文案，比计数小一号。 */
.ov-flowBox[data-role='step'] .ov-flowBoxValue {
  font-size: 13px;
  line-height: 18px;
  font-weight: 600;
  color: var(--dsw-alias-label-secondary);
}

/* 进行中：品牌色描边 + 呼吸，圆点点亮。 */
.ov-flowBox[data-state='active'] {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 45%, transparent);
  border-top-color: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
  background-color: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 5%, var(--dsw-alias-bg-layer-1));
  animation: ov-flow-breathe 2.4s ease-in-out infinite;
}

.ov-flowBox[data-state='active'] .ov-flowBoxDot {
  border-style: solid;
  border-color: transparent;
  background: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
  animation: ov-flow-pulse 1.6s ease-in-out infinite;
}

.ov-flowBox[data-state='active'] .ov-flowBoxLabel {
  font-weight: 600;
  color: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
}

.ov-flowBox[data-state='active'] .ov-flowBoxValue {
  color: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
}

/* 完成：绿点 + 绿字。 */
.ov-flowBox[data-state='done'] {
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary, #1f883d) 30%, var(--dsw-alias-border-l2));
}

.ov-flowBox[data-state='done'] .ov-flowBoxDot {
  border-style: solid;
  border-color: transparent;
  background: var(--dsw-alias-state-success-primary, #1f883d);
}

.ov-flowBox[data-state='done'] .ov-flowBoxValue {
  color: var(--dsw-alias-state-success-primary, #1f883d);
}

/* 计数里的「处理中」：数字方块也在跑时点亮圆点，但不呼吸，免得和工位抢戏。 */
.ov-flowBox[data-active='true'] .ov-flowBoxDot {
  border-style: solid;
  border-color: transparent;
  background: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
  animation: ov-flow-pulse 1.6s ease-in-out infinite;
}

/* 箭头：空闲灰虚线，忙时品牌色实线，箭头三角跟着变色。 */
.ov-flowArrow {
  position: relative;
  flex: 0 0 18px;
  min-width: 18px;
  align-self: center;
  height: 10px;
}

.ov-flowArrow::before {
  content: '';
  position: absolute;
  left: 1px;
  right: 7px;
  top: 50%;
  margin-top: -0.5px;
  border-top: 1px dashed color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 28%, var(--dsw-alias-border-l2));
}

.ov-flowArrow::after {
  content: '';
  position: absolute;
  right: 1px;
  top: 50%;
  margin-top: -3px;
  width: 0;
  height: 0;
  border-left: 5px solid color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 40%, var(--dsw-alias-border-l2));
  border-top: 3px solid transparent;
  border-bottom: 3px solid transparent;
}

.ov-flow[data-ov-flow='busy'] .ov-flowArrow::before {
  border-top-style: solid;
  border-top-color: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 50%, transparent);
}

.ov-flow[data-ov-flow='busy'] .ov-flowArrow::after {
  border-left-color: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 55%, transparent);
}

.ov-flowMeta {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 11px;
  line-height: 15px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-tertiary);
}

@keyframes ov-flow-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

@keyframes ov-flow-breathe {
  0%,
  100% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 20%, transparent);
  }
  50% {
    box-shadow: 0 0 0 6px color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 0%, transparent);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ov-pulseBeacon i,
  .ov-flowToneDot,
  .ov-flowBoxDot,
  .ov-flowBox[data-state='active'] {
    animation: none;
  }

  .ov-flowBox,
  .ov-flowBoxDot,
  .ov-flowArrow::before,
  .ov-flowArrow::after {
    transition: none;
  }
}

@media (max-width: 620px) {
  /* 窄屏：页头改单列，指标两行两列；轨道横向滚动，方块与箭头略收紧。 */
  .ov-pulseHeader {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }

  .ov-pulseStats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .ov-pulseActions {
    grid-column: 1;
    justify-content: flex-start;
  }

  .ov-flowBox {
    min-width: 88px;
    padding: 9px 10px 8px;
  }

  .ov-flowBoxValue {
    font-size: 20px;
    line-height: 26px;
  }

  .ov-flowArrow {
    flex-basis: 14px;
    min-width: 14px;
  }
}

.ovstudio {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  /* 必须用确定高度而不是 min-height：Chrome 里列向 flex 容器只有在高度确定时
     才会把剩余空间分给 flex 子项；只写 min-height 只会把容器撑高，iframe 仍停在
     默认的 150px，Studio 首页被裁掉一半。 */
  height: 560px;
  min-height: 560px;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}

body:not([data-ds-dark-theme]) .ovstudio {
  box-shadow: var(--dsw-shadow-lv1), var(--dsw-shadow-lv1-blur);
}

.ovstudio-frame {
  width: 100%;
  height: 100%;
  min-height: 0;
  flex: 1 1 auto;
  border: 0;
  border-radius: 12px;
  background: transparent;
}

.ovstudio-loading {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  pointer-events: none;
}

/* ---- 进度原语（Task 5）：顶部芯片 / 右侧会话面板 / 左侧全局页共用 ---- */
/* 只新增本段选择器，不覆盖已有的 .ov-* 规则。颜色只用 --dsw-alias-* 令牌。 */
.ov-meter {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.ov-meterLabel,
.ov-meterText {
  flex: none;
  color: var(--dsw-alias-label-secondary);
}

.ov-meterText {
  white-space: nowrap;
}

.ov-meterTrack {
  position: relative;
  flex: 1 1 96px;
  min-width: 48px;
  max-width: 100%;
  height: 5px;
  overflow: hidden;
  border-radius: 2px;
  background: color-mix(in srgb, var(--dsw-alias-border-l3) 60%, transparent);
}

.ov-meterFill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  border-radius: 2px;
  background: var(--dsw-alias-state-business-primary);
  transition: width 0.28s ease-in-out;
}

/* 色调：idle 绿、pending 黄、running 蓝、error 红，和状态点保持一致。 */
.ov-meter[data-tone='idle'] .ov-meterFill {
  background: var(--dsw-alias-state-success-primary);
}

.ov-meter[data-tone='pending'] .ov-meterFill {
  background: var(--dsw-alias-state-warn-primary);
}

.ov-meter[data-tone='running'] .ov-meterFill {
  background: var(--dsw-alias-state-business-primary);
}

.ov-meter[data-tone='error'] .ov-meterFill {
  background: var(--dsw-alias-state-error-primary);
}

/* 阈值未知：没有轨道，数字用次要色，不暗示任何百分比。 */
.ov-meter[data-ov-meter='unknown'] .ov-meterText {
  color: var(--dsw-alias-label-tertiary);
}

.ov-meter[data-compact='true'] {
  gap: 4px;
  font-size: 10px;
}

.ov-meter[data-compact='true'] .ov-meterTrack {
  flex-basis: 72px;
  height: 4px;
}

.ov-stageTrail {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.2;
}

.ov-stageTrailStep {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  color: var(--dsw-alias-label-tertiary);
}

.ov-stageTrailStep[data-state='done'] {
  color: var(--dsw-alias-label-secondary);
}

.ov-stageTrailStep[data-state='active'] {
  color: var(--dsw-alias-label-primary);
}

.ov-stageTrailDot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-border-l3);
}

.ov-stageTrailStep[data-state='done'] .ov-stageTrailDot {
  background: var(--dsw-alias-state-success-primary);
}

.ov-stageTrailStep[data-state='active'] .ov-stageTrailDot {
  background: var(--dsw-alias-state-business-primary);
  animation: ov-stage-trail-pulse 1.4s ease-in-out infinite;
}

.ov-stageTrailStep[data-state='waiting'] .ov-stageTrailDot {
  background: var(--dsw-alias-border-l3);
}

/* 步与步之间的箭头用伪元素画，不额外占 DOM。 */
.ov-stageTrailStep + .ov-stageTrailStep::before {
  content: '→';
  color: var(--dsw-alias-label-tertiary);
}

.ov-stageTrail[data-compact='true'] {
  gap: 4px;
  font-size: 10px;
}

@keyframes ov-stage-trail-pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.35;
  }
}

.ov-statusDot {
  display: inline-block;
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--dsw-alias-label-tertiary);
}

.ov-statusDot[data-ov-status-dot='idle'] {
  background: var(--dsw-alias-state-success-primary);
}

.ov-statusDot[data-ov-status-dot='pending'] {
  background: var(--dsw-alias-state-warn-primary);
}

.ov-statusDot[data-ov-status-dot='running'] {
  background: var(--dsw-alias-state-business-primary);
}

.ov-statusDot[data-ov-status-dot='error'] {
  background: var(--dsw-alias-state-error-primary);
}

.ov-statusDotPulse {
  animation: ov-status-dot-pulse 1.4s ease-in-out infinite;
}

@keyframes ov-status-dot-pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ov-meterFill {
    transition: none;
  }

  .ov-stageTrailStep[data-state='active'] .ov-stageTrailDot,
  .ov-statusDotPulse {
    animation: none;
  }
}

/* ---- 会话操作台（A 方案 · 右侧窄栏，Task 7） ---- */

.ov-sessionPanel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 12px;
  color: var(--dsw-alias-label-primary);
  font-family: var(--font-sans);
}

.ov-sessionPanelHead {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ov-sessionPanelHeadText {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ov-sessionPanelTitle {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
}

.ov-sessionPanelId {
  margin: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ov-sessionMeta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}

.ov-sessionMetaRow {
  display: flex;
  gap: 6px;
  min-width: 0;
}

.ov-sessionMetaRow dt,
.ov-sessionMetaRow dd {
  margin: 0;
}

.ov-sessionMetaRow dd {
  color: var(--dsw-alias-label-primary);
  font-variant-numeric: tabular-nums;
}

.ov-sessionError {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-radius: var(--dsw-radius-sm, 6px);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-state-error-primary);
  font-size: 11px;
}

.ov-sessionErrorText {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ov-sessionActions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ov-sessionRecent {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-top: 8px;
  border-top: 1px solid var(--dsw-alias-border-l1);
}

.ov-sessionRecentTitle {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 600;
}

.ov-sessionRecentItem {
  display: flex;
  gap: 8px;
  min-width: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
}

.ov-sessionRecentItem span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ov-sessionRecentItem span:first-child {
  color: var(--dsw-alias-label-primary);
}

/* 左侧栏全局页：页头 + KPI + 当前会话速览 + 流水线 + 状态子页。
 * 桌面端铺满 main；窄屏（分栏收起）时同一套 DOM 自动换行，不做第二套布局。 */
.ov-global {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  min-width: 0;
  /* 允许在 .ovside-panel（height:100%）里收缩，并在内容超高时自己滚动；
     否则 Studio 这类固定高度的内容会被宿主直接裁掉且滚不出来。 */
  min-height: 0;
  padding: 20px 24px 32px;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 1.6;
  overflow-x: hidden;
  overflow-y: auto;
}

.ov-globalHeader {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.ov-globalHeading {
  min-width: 0;
}

.ov-globalTitleRow {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
}

.ov-globalKpi {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
  gap: 8px;
}

.ov-kpi {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-alias-bg-layer-1);
}

.ov-kpiValue {
  font-size: 22px;
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
}

.ov-kpiLabel {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
}

.ov-sessionMini {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 12px 14px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-alias-bg-layer-1);
}

.ov-sessionMiniHead {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ov-sessionMiniTitle {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
}

.ov-sessionMiniId {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-tertiary);
  font-family: var(--dsw-font-mono);
  font-size: 11px;
}

.ov-sessionMiniActions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}

.ov-globalView {
  min-width: 0;
}

@media (max-width: 720px) {
  .ov-global {
    padding: 16px 16px 24px;
  }
}

.ov-settings {
  gap: 14px;
}

.ov-settingBlock {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-alias-bg-layer-1);
}

.ov-settingTitle {
  margin: 0;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}

.ov-settingActions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
}

/* 「测试连接」的结果行：没有它，按钮点完看不出成功还是失败。 */
.ov-testResult {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}

.ov-testResult[data-ov-test-result='failed'] {
  color: var(--dsw-alias-label-danger, var(--dsw-alias-label-secondary));
}

.ov-settingsReadonly {
  color: var(--dsw-alias-label-tertiary);
}
`
