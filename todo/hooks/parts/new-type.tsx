import type { NewTypePart } from '../../types'

import { typeIcon } from './faces'
import { fullWidth, trackHover } from './pointer'
import type { Surface } from './state'
import { COMPACT_TYPE, HOVER_FILL, NEW_TYPE_HEIGHT, TYPE_INK } from './theme'

export const NewType = (props: NewTypePart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const isHovered = trackHover(surface, () => surface.post({ newType: 'toggle' }))
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      justifyContent="center"
      height={props.isCompact ? 1 : NEW_TYPE_HEIGHT}
      {...fullWidth(props.isCompact, surface)}
      backgroundColor={isHovered && !props.isCompact ? HOVER_FILL : undefined}
    >
      {props.isCompact ? <Text color={TYPE_INK[props.taskType]}>{COMPACT_TYPE[props.taskType]}</Text> : typeIcon(ui, props.taskType)}
    </Box>
  )
}
