import type { DayFoldMessage, DayPart } from '../../types'

import { iconSlot } from './faces'
import { ICON } from './icons'
import { fullWidth, trackHover } from './pointer'
import type { Surface } from './state'
import { CHEVRON, CLEAR_FILL, DAY_CHEVRON_PX, DAY_COUNT_GAP, DAY_PAD_X, HOVER_FILL, QUIET_INK, ROOMY } from './theme'

export const Day = (props: DayPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const isHovered = trackHover(surface, () => {
    const message: DayFoldMessage = { dayFold: props.status, day: props.day }
    surface.post(message)
  })

  if (props.isCompact) {
    return (
      <Box flexDirection="row" alignItems="center" height={1} {...fullWidth(true, surface)} columnGap={1}>
        <Box width={2} flexShrink={0} flexDirection="row" justifyContent="center">
          <Text color={QUIET_INK}>{props.isFolded ? CHEVRON.closed : CHEVRON.open}</Text>
        </Box>
        <Text color={QUIET_INK}>{props.label}</Text>
        <Text color={QUIET_INK} dimColor>
          {String(props.count)}
        </Text>
      </Box>
    )
  }

  const fill = isHovered ? HOVER_FILL : CLEAR_FILL
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      height={props.height}
      borderStyle="single"
      borderColor={fill}
      backgroundColor={fill}
      padding={0}
      paddingX={DAY_PAD_X}
      columnGap={ROOMY.gap}
    >
      <Box width={ROOMY.lead} flexShrink={0} flexDirection="row" alignItems="center" justifyContent="center">
        {iconSlot(ui, props.isFolded ? ICON.dayRight() : ICON.dayDown(), props.isFolded ? 'Folded' : 'Open', DAY_CHEVRON_PX)}
      </Box>
      <Box flexDirection="row" alignItems="center" columnGap={DAY_COUNT_GAP} minWidth={0}>
        <Text size="caption" weight="medium" color={QUIET_INK} wrap="truncate-end">
          {props.label}
        </Text>
        <Text size="caption" color={QUIET_INK} tabular dimColor>
          {String(props.count)}
        </Text>
      </Box>
    </Box>
  )
}
