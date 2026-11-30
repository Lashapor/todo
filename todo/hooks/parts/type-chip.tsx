import type { TypeChipMessage, TypeChipPart } from '../../types'

import { TYPE_ALT, typeIcon } from './faces'
import { trackHover } from './pointer'
import type { Surface } from './state'
import { CHIP_ICON_PX, CHIP_PAD_X, NEUTRAL_FILL, NEUTRAL_HOVER, TYPE_INK } from './theme'

export const TypeChip = (props: TypeChipPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const isHovered = trackHover(surface, () => {
    const message: TypeChipMessage = { toggleType: props.id }
    surface.post(message)
  })
  if (props.isCompact) return <Text color={TYPE_INK[props.taskType]}>{TYPE_ALT[props.taskType]}</Text>
  const fill = isHovered ? NEUTRAL_HOVER : NEUTRAL_FILL
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      justifyContent="center"
      columnGap={0.6}
      height={props.height}
      borderStyle="single"
      borderColor={fill}
      backgroundColor={fill}
      padding={0}
      paddingX={CHIP_PAD_X}
    >
      {typeIcon(ui, props.taskType, CHIP_ICON_PX)}
      {props.isIconOnly !== true && (
        <Text size={props.size} weight="medium" wrap="clip">
          {TYPE_ALT[props.taskType]}
        </Text>
      )}
    </Box>
  )
}
