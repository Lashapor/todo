import type { GroupMessage, GroupPart } from '../../types'

import { iconSlot, typeIcon } from './faces'
import { ICON } from './icons'
import { fullWidth, trackHover } from './pointer'
import type { Surface } from './state'
import { CHEVRON, CHEVRON_PX, COMPACT_TYPE, GROUP_COLUMNS, GROUP_HEIGHT, QUIET_INK, TYPE_COLUMNS, TYPE_INK } from './theme'

export const Group = (props: GroupPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const isHovered = trackHover(surface, () => {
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
        {props.types.map(entry => (
          <Text color={TYPE_INK[entry.type]}>{`${COMPACT_TYPE[entry.type]}${entry.count}`}</Text>
        ))}
      </Box>
    )
  }

  const fill = isHovered ? props.hoverFill : props.fill
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      height={GROUP_HEIGHT}
      borderStyle="single"
      borderColor={fill}
      backgroundColor={fill}
      padding={0}
      paddingX={0.6}
      columnGap={0.8}
    >
      <Box width={GROUP_COLUMNS.arrow} flexShrink={0} flexDirection="row" alignItems="center" justifyContent="center">
        {iconSlot(ui, props.isFolded ? ICON.right(CHEVRON_PX) : ICON.down(CHEVRON_PX), props.isFolded ? 'Folded' : 'Open', CHEVRON_PX)}
      </Box>
      <Box width={props.labelWidth} flexShrink={0} minWidth={0}>
        <Text weight="semibold" wrap="truncate-end">
          {props.label}
        </Text>
      </Box>
      {TYPE_COLUMNS.flatMap(type => {
        const count = props.types.find(entry => entry.type === type)?.count ?? 0
        if (count === 0) return []
        return [
          <Box width={GROUP_COLUMNS.kind} flexShrink={0} flexDirection="row" alignItems="center" columnGap={0.5}>
            {typeIcon(ui, type)}
            <Box width={GROUP_COLUMNS.count} flexShrink={0}>
              <Text size="footnote" color={QUIET_INK} tabular wrap="truncate-end">
                {String(count)}
              </Text>
            </Box>
          </Box>,
        ]
      })}
    </Box>
  )
}
