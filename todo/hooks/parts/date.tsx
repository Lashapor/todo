import type { CalendarStepMessage, DatePart } from '../../types'

import { iconSlot } from './faces'
import { ICON } from './icons'
import { trackHover } from './pointer'
import type { Surface } from './state'
import { CHIP_ICON_PX, CLEAR_FILL, DATE_PAD_X, NEUTRAL_FILL, QUIET_INK, SEGMENT_ON, SELECT_INK } from './theme'

const OPEN_STROKE = '#2f6fed'

export const DateChip = (props: DatePart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const isHovered = trackHover(surface, () => {
    const message: CalendarStepMessage = { calendar: props.id, step: 'toggle' }
    surface.post(message)
  })
  if (props.isCompact) return <Text color={props.isOpen ? SELECT_INK : QUIET_INK}>{props.label}</Text>
  const fill = props.isOpen ? SEGMENT_ON : isHovered ? NEUTRAL_FILL : CLEAR_FILL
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
      paddingX={DATE_PAD_X}
    >
      {props.isIconOnly === true ? (
        iconSlot(ui, ICON.calendar(props.isOpen ? OPEN_STROKE : undefined), props.label, CHIP_ICON_PX)
      ) : (
        <Text size={props.size} color={props.isOpen ? SELECT_INK : QUIET_INK} wrap="truncate-end">
          {props.label}
        </Text>
      )}
    </Box>
  )
}
