import type { ClientPointerEvent } from 'claude-code'

import type { FilterChip, GroupFilterMessage, GroupMessage, GroupPart, Priority, TaskType } from '../../types'

import { iconSlot, priorityIcon, typeIcon } from './faces'
import { ICON, PRIORITY_STROKE, TYPE_STROKE } from './icons'
import { across, fullWidth, round3, trackIndex } from './pointer'
import type { Surface, Ui } from './state'
import {
  CHEVRON,
  CHEVRON_PX,
  CHIP_ICON_PX,
  CLEAR_FILL,
  COMPACT_PRIORITY,
  COMPACT_TYPE,
  FILTER_CHIP,
  FILTER_CLEAR,
  FILTER_CLEAR_INDEX,
  GROUP_COLUMNS,
  GROUP_FRAME,
  GROUP_HEIGHT,
  HAIRLINE,
  HOVER_FILL,
  NOT_HOVERED,
  PX_X,
  QUIET_INK,
  SELECTED_TINT,
  TYPE_INK,
} from './theme'

type Fit = { label: number; level: number }
type Item = { chip: FilterChip; index: number } | { chip: null; index: -1 }
type Zone = { from: number; to: number; index: number }

const isTypeChip = (chip: FilterChip): chip is FilterChip & { value: TaskType } => chip.kind === 'type'
const toneOf = (chip: FilterChip) => (isTypeChip(chip) ? TYPE_STROKE[chip.value] : PRIORITY_STROKE[chip.value as Priority])

const itemsOf = (chips: readonly FilterChip[]): Item[] => {
  const items: Item[] = []
  chips.forEach((chip, index) => {
    const before = chips[index - 1]
    if (before !== undefined && before.kind !== chip.kind) items.push({ chip: null, index: -1 })
    items.push({ chip, index })
  })
  return items
}

const chipWidth = (chip: FilterChip, level: number) => {
  if (level >= 2) return round3(FILTER_CHIP.frame + CHIP_ICON_PX * PX_X)
  const tight = FILTER_CHIP.frame + CHIP_ICON_PX * PX_X + FILTER_CHIP.iconGap + String(chip.count).length * FILTER_CHIP.digit
  return round3(level === 0 ? Math.max(GROUP_COLUMNS.kind, tight) : tight)
}

const itemWidth = (item: Item, level: number) => (item.chip === null ? FILTER_CHIP.separator : chipWidth(item.chip, level))

const clusterWidth = (items: readonly Item[], level: number) =>
  items.reduce((sum, item) => sum + itemWidth(item, level), 0) + Math.max(0, items.length - 1) * (FILTER_CHIP.gaps[level] ?? 0)

const fixedWidth = (label: number) =>
  2 * GROUP_FRAME.edge + GROUP_FRAME.left + GROUP_FRAME.right + GROUP_COLUMNS.arrow + 2 * GROUP_FRAME.gap + label

export const groupFitOf = (props: GroupPart, columns: number): Fit => {
  const items = itemsOf(props.chips)
  const tries: Fit[] = [
    { label: props.labelWidth, level: 0 },
    { label: Math.min(props.labelWidth, props.ownLabelWidth), level: 0 },
    { label: Math.min(props.labelWidth, props.ownLabelWidth), level: 1 },
    { label: Math.min(props.labelWidth, props.ownLabelWidth), level: 2 },
  ]
  const fit = tries.find(one => fixedWidth(one.label) + clusterWidth(items, one.level) <= columns)
  if (fit !== undefined) return fit
  const rest = columns - fixedWidth(0) - clusterWidth(items, 2)
  return { label: round3(Math.max(GROUP_FRAME.labelMin, Math.min(props.ownLabelWidth, rest))), level: 2 }
}

export const isClearShown = (props: GroupPart, columns: number) => {
  if (!props.hasFilter) return false
  const fit = groupFitOf(props, columns)
  return fixedWidth(fit.label) + clusterWidth(itemsOf(props.chips), fit.level) + GROUP_FRAME.gap + FILTER_CLEAR.width <= columns
}

export const zonesOf = (props: GroupPart, columns: number): Zone[] => {
  const fit = groupFitOf(props, columns)
  const gap = FILTER_CHIP.gaps[fit.level] ?? 0
  let x = GROUP_FRAME.edge + GROUP_FRAME.left + GROUP_COLUMNS.arrow + 2 * GROUP_FRAME.gap + fit.label
  const zones: Zone[] = []
  for (const item of itemsOf(props.chips)) {
    const width = itemWidth(item, fit.level)
    if (item.chip !== null) zones.push({ from: x - gap / 2, to: x + width + gap / 2, index: item.index + 1 })
    x += width + gap
  }
  if (isClearShown(props, columns)) zones.push({ from: columns - GROUP_FRAME.edge - GROUP_FRAME.right - FILTER_CLEAR.width - FILTER_CLEAR.reach, to: columns, index: FILTER_CLEAR_INDEX })
  return zones
}

const chipFace = (ui: Ui, chip: FilterChip, level: number, isHovered: boolean) => {
  const { Box, Text } = ui
  const tone = toneOf(chip)
  const fill = chip.isSelected ? `${tone}${SELECTED_TINT.fill}` : isHovered ? HOVER_FILL : CLEAR_FILL
  const edge = chip.isSelected ? `${tone}${SELECTED_TINT.edge}` : fill
  return (
    <Box
      width={chipWidth(chip, level)}
      height={FILTER_CHIP.height}
      flexShrink={0}
      flexDirection="row"
      alignItems="center"
      columnGap={FILTER_CHIP.iconGap}
      borderStyle="single"
      borderColor={edge}
      backgroundColor={fill}
      padding={0}
      paddingX={FILTER_CHIP.padX}
    >
      {isTypeChip(chip) ? typeIcon(ui, chip.value) : priorityIcon(ui, { label: chip.label, name: chip.value as Priority })}
      {level < 2 && (
        <Text size="footnote" tabular wrap="truncate-end" color={chip.isSelected ? tone : QUIET_INK} weight={chip.isSelected ? 'semibold' : 'regular'}>
          {String(chip.count)}
        </Text>
      )}
    </Box>
  )
}

export const Group = (props: GroupPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const zoneAt = (event: ClientPointerEvent) => {
    const x = across(event)
    return zonesOf(props, surface.columns).find(zone => x >= zone.from && x < zone.to)?.index ?? 0
  }
  const hovered = trackIndex(surface, zoneAt, event => {
    const index = zoneAt(event)
    if (index === FILTER_CLEAR_INDEX) {
      const message: GroupFilterMessage = { groupFilter: props.status, kind: 'clear', value: '' }
      surface.post(message)
      return
    }
    const chip = props.isCompact ? undefined : props.chips[index - 1]
    if (chip !== undefined) {
      const message: GroupFilterMessage = { groupFilter: props.status, kind: chip.kind, value: chip.value }
      surface.post(message)
      return
    }
    const message: GroupMessage = { group: props.status }
    surface.post(message)
  })

  if (props.isCompact) {
    return (
      <Box flexDirection="row" alignItems="center" height={1} {...fullWidth(true, surface)} columnGap={1}>
        <Box width={2} flexShrink={0} flexDirection="row" justifyContent="center">
          <Text color={QUIET_INK}>{props.isFolded ? CHEVRON.closed : CHEVRON.open}</Text>
        </Box>
        <Text weight="semibold">{props.label}</Text>
        {props.chips.map(chip => (
          <Text color={isTypeChip(chip) ? TYPE_INK[chip.value] : PRIORITY_STROKE[chip.value as Priority]}>
            {`${isTypeChip(chip) ? COMPACT_TYPE[chip.value] : COMPACT_PRIORITY[chip.value as Priority]}${chip.count}`}
          </Text>
        ))}
      </Box>
    )
  }

  const fit = groupFitOf(props, surface.columns)
  const fill = hovered !== NOT_HOVERED ? props.hoverFill : props.fill
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      height={GROUP_HEIGHT}
      borderStyle="single"
      borderColor={fill}
      backgroundColor={fill}
      padding={0}
      paddingLeft={GROUP_FRAME.left}
      paddingRight={GROUP_FRAME.right}
      columnGap={GROUP_FRAME.gap}
    >
      <Box width={GROUP_COLUMNS.arrow} flexShrink={0} flexDirection="row" alignItems="center" justifyContent="center">
        {iconSlot(ui, props.isFolded ? ICON.right(CHEVRON_PX) : ICON.down(CHEVRON_PX), props.isFolded ? 'Folded' : 'Open', CHEVRON_PX)}
      </Box>
      <Box width={fit.label} flexShrink={0} minWidth={0}>
        <Text weight="semibold" wrap="truncate-end">
          {props.label}
        </Text>
      </Box>
      <Box flexDirection="row" alignItems="center" flexShrink={0} columnGap={FILTER_CHIP.gaps[fit.level] ?? 0}>
        {itemsOf(props.chips).map(item =>
          item.chip === null ? (
            <Box width={FILTER_CHIP.separator} height={FILTER_CHIP.separatorHeight} flexShrink={0} backgroundColor={HAIRLINE} />
          ) : (
            chipFace(ui, item.chip, fit.level, hovered === item.index + 1)
          ),
        )}
      </Box>
      {isClearShown(props, surface.columns) && (
        <Box flexGrow={1} flexDirection="row" justifyContent="flex-end">
          <Box
            width={FILTER_CLEAR.width}
            height={FILTER_CLEAR.height}
            flexShrink={0}
            flexDirection="row"
            alignItems="center"
            justifyContent="center"
            borderStyle="single"
            borderColor={hovered === FILTER_CLEAR_INDEX ? HOVER_FILL : CLEAR_FILL}
            backgroundColor={hovered === FILTER_CLEAR_INDEX ? HOVER_FILL : CLEAR_FILL}
            padding={0}
          >
            {iconSlot(ui, ICON.cross(), 'Clear filter', CHIP_ICON_PX)}
          </Box>
        </Box>
      )}
    </Box>
  )
}
