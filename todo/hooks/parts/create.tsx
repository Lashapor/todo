import type { CreateMessage, CreatePart } from '../../types'

import { iconSlot } from './faces'
import { PLUS_ICON } from './icons'
import { trackHover } from './pointer'
import type { Surface } from './state'
import { CREATE_FILL, CREATE_HOVER, CREATE_INK, PLUS_PX, SELECT_INK } from './theme'

export const Create = (props: CreatePart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const isHovered = trackHover(surface, () => {
    const message: CreateMessage = { create: props.action }
    surface.post(message)
  })
  if (props.isCompact) {
    return (
      <Text color={SELECT_INK} weight="semibold">
        {props.action === 'open' ? `[+ ${props.label}]` : `[${props.label}]`}
      </Text>
    )
  }
  const fill = isHovered ? CREATE_HOVER : CREATE_FILL
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      justifyContent="center"
      columnGap={0.4}
      height={props.height}
      borderStyle="single"
      borderColor={fill}
      backgroundColor={fill}
      padding={0}
      paddingX={0.7}
    >
      {props.action === 'open' && iconSlot(ui, PLUS_ICON(PLUS_PX), 'Add', PLUS_PX)}
      <Text size="footnote" weight="semibold" color={CREATE_INK} wrap="clip">
        {props.label}
      </Text>
    </Box>
  )
}
