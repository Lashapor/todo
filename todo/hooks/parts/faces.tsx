import type { TextProps } from 'claude-code'

import type { Span } from '../markdown'

import type { Chip, Level, TaskType, TextSize } from '../../types'

import { ICON, PRIORITY_PATH, PRIORITY_STROKE, SVG_HEAD } from './icons'
import { round3 } from './pointer'
import type { Ui } from './state'
import { CODE_FILL, COMPACT_PRIORITY, COMPACT_STATUS, FADED_OPACITY, ICON_PX, LINK_INK, PX_X, PX_Y, QUIET_INK } from './theme'

const fadedSource = (source: string, isFaded: boolean) => (isFaded ? source.replace('<svg ', `<svg opacity="${FADED_OPACITY}" `) : source)

const svgIcon = (source: string, alt: string, px: number) => h('Svg', { source, alt, width: px, height: px })

export const iconSlot = ({ Box }: Ui, source: string, alt: string, px: number, isFaded = false) => (
  <Box width={round3(px * PX_X)} height={round3(px * PX_Y)} flexShrink={0} flexDirection="row" alignItems="center" justifyContent="center">
    {svgIcon(fadedSource(source, isFaded), alt, px)}
  </Box>
)

export const TYPE_ALT: Record<TaskType, string> = { epic: 'Epic', feature: 'Feature', bug: 'Bug' }

export const typeIcon = (ui: Ui, type: TaskType, px = ICON_PX, isFaded = false) => iconSlot(ui, ICON[type](px), TYPE_ALT[type], px, isFaded)

export const checkIcon = (ui: Ui, isOn: boolean, kind: 'done' | 'selected', isFaded = false) =>
  iconSlot(ui, isOn ? ICON[kind](ICON_PX) : ICON.empty(ICON_PX), isOn ? (kind === 'done' ? 'Finished' : 'Selected') : 'Not checked', ICON_PX, isFaded)

const spanText = ({ Text }: Ui, span: Span) => (
  <Text
    {...(span.bold === true ? { weight: 'semibold' as const } : {})}
    {...(span.italic === true ? { italic: true } : {})}
    {...(span.strike === true ? { strikethrough: true } : {})}
    {...(span.code === true ? { mono: true, backgroundColor: CODE_FILL } : {})}
    {...(span.href !== undefined ? { color: LINK_INK, underline: true } : {})}
  >
    {span.text}
  </Text>
)

export const spansText = (ui: Ui, spans: readonly Span[], size: TextSize, extra: TextProps = {}) => {
  const { Text } = ui
  return (
    <Text size={size} {...extra}>
      {spans.map(span => spanText(ui, span))}
    </Text>
  )
}

export const lozenge = ({ Box, Text }: Ui, chip: Chip, isCompact: boolean, size: TextSize) =>
  isCompact ? (
    <Box backgroundColor={chip.fill} paddingX={1} flexShrink={0}>
      <Text color={chip.ink}>{chip.label}</Text>
    </Box>
  ) : (
    <Box borderStyle="single" borderColor={chip.edge} backgroundColor={chip.fill} padding={0} paddingX={0.9} paddingY={0.05} flexShrink={0}>
      <Text size={size} weight="medium" color={chip.ink}>
        {chip.label}
      </Text>
    </Box>
  )

export const priorityIcon = (ui: Ui, level: Level, isFaded = false) =>
  iconSlot(
    ui,
    `${SVG_HEAD} width="${ICON_PX}" height="${ICON_PX}" viewBox="0 0 16 16"><path d="${PRIORITY_PATH[level.name]}" fill="none" stroke="${PRIORITY_STROKE[level.name]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    level.label,
    ICON_PX,
    isFaded,
  )

export const levelFace = (ui: Ui, level: Level, isCompact: boolean, showsLabel: boolean, isFaded = false) => {
  const { Box, Text } = ui
  if (isCompact) return <Text color={PRIORITY_STROKE[level.name]}>{showsLabel ? level.label : COMPACT_PRIORITY[level.name]}</Text>

  return (
    <Box flexDirection="row" alignItems="center" columnGap={0.8}>
      {priorityIcon(ui, level, isFaded)}
      {showsLabel && (
        <Text size="footnote" color={QUIET_INK}>
          {level.label}
        </Text>
      )}
    </Box>
  )
}

const STATUS_PX = ICON_PX

const STATUS_TONE = { strong: { fill: '0.22', stroke: '1' }, quiet: { fill: '0.08', stroke: '0.4' } }

export const statusMark = (ui: Ui, chip: Chip, isCompact: boolean, isFaded = false, tone: keyof typeof STATUS_TONE = 'strong') => {
  const { Text } = ui
  if (isCompact) return <Text color={chip.ink}>{COMPACT_STATUS}</Text>
  const { fill, stroke } = STATUS_TONE[tone]
  const source = `${SVG_HEAD} width="${STATUS_PX}" height="${STATUS_PX}" viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="3" fill="${chip.base}" fill-opacity="${fill}" stroke="${chip.base}" stroke-opacity="${stroke}" stroke-width="1.5"/></svg>`
  return iconSlot(ui, source, chip.label, STATUS_PX, isFaded)
}
