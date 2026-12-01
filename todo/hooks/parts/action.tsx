import type { ActionMessage, ActionPart } from '../../types'

import { iconSlot } from './faces'
import { ICON } from './icons'
import { trackHover } from './pointer'
import type { Surface } from './state'
import { CHIP_ICON_PX, CHIP_PAD_X, CLEAR_FILL, DANGER_FILL, DANGER_HOVER, DANGER_INK, NEUTRAL_FILL, NEUTRAL_HOVER } from './theme'

export const Action = (props: ActionPart, surface: Surface) => {
  const { Box, Text } = surface.elements
  const isHovered = trackHover(surface, () => {
    const message: ActionMessage = { action: props.action, value: props.value }
    surface.post(message)
  })
  const isDanger = props.tone === 'danger'
  const ink = isDanger ? DANGER_INK : undefined
  if (props.isCompact) return <Text color={ink}>{props.label}</Text>
  const fill = isDanger ? (isHovered ? DANGER_HOVER : DANGER_FILL) : props.tone === 'plain' ? (isHovered ? NEUTRAL_FILL : CLEAR_FILL) : isHovered ? NEUTRAL_HOVER : NEUTRAL_FILL
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      justifyContent="center"
      height={props.height}
      borderStyle="single"
      borderColor={fill}
      backgroundColor={fill}
      padding={0}
      paddingX={CHIP_PAD_X}
      columnGap={0.6}
    >
      {props.action === 'edit' && iconSlot(surface.elements, ICON.pencil(), props.label, CHIP_ICON_PX)}
      {props.action === 'openChat' && iconSlot(surface.elements, ICON.goChat(), props.label, CHIP_ICON_PX)}
      {props.action === 'clearSearch' ? (
        iconSlot(surface.elements, ICON.cross(), props.label, CHIP_ICON_PX)
      ) : isDanger ? (
        iconSlot(surface.elements, ICON.trash(), props.label, CHIP_ICON_PX)
      ) : props.isIconOnly === true ? undefined : (
        <Text size={props.size} weight="medium" color={ink} wrap="truncate-end">
          {props.label}
        </Text>
      )}
    </Box>
  )
}
