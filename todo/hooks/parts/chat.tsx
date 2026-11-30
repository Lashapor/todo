import type { ChatMessage, ChatPart } from '../../types'

import { iconSlot } from './faces'
import { ICON } from './icons'
import { trackHover } from './pointer'
import type { Surface } from './state'
import { CHIP_ICON_PX, CHIP_PAD_X, NEUTRAL_FILL, NEUTRAL_HOVER } from './theme'

export const Chat = (props: ChatPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const isHovered = trackHover(surface, () => {
    const message: ChatMessage = { chat: props.where, id: props.id }
    surface.post(message)
  })
  if (props.isCompact) return <Text>{props.label}</Text>
  const fill = isHovered ? NEUTRAL_HOVER : NEUTRAL_FILL
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      justifyContent="center"
      columnGap={0.5}
      height={props.height}
      borderStyle="single"
      borderColor={fill}
      backgroundColor={fill}
      padding={0}
      paddingX={CHIP_PAD_X}
    >
      {iconSlot(ui, ICON.sparkle(), 'AI', CHIP_ICON_PX)}
      {props.isIconOnly !== true && (
        <Text size={props.size} weight="medium" wrap="clip">
          {props.label}
        </Text>
      )}
      {iconSlot(ui, ICON.bubble(), 'Chat', CHIP_ICON_PX)}
    </Box>
  )
}
