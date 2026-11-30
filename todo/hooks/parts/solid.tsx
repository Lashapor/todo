import type { SolidMessage, SolidPart } from '../../types'

import { iconSlot } from './faces'
import { PLUS_ICON } from './icons'
import { trackHover } from './pointer'
import type { Surface } from './state'
import { CREATE_FILL, CREATE_HOVER, CREATE_INK, DANGER_INK, DANGER_SOLID, DANGER_SOLID_HOVER, PLUS_PX, SELECT_INK } from './theme'

const SOLID_FILL: Record<SolidPart['tone'], { rest: string; hover: string; ink: string; text: string }> = {
  blue: { rest: CREATE_FILL, hover: CREATE_HOVER, ink: SELECT_INK, text: CREATE_INK },
  red: { rest: DANGER_SOLID, hover: DANGER_SOLID_HOVER, ink: DANGER_INK, text: CREATE_INK },
  softBlue: { rest: '#2f6fed1f', hover: '#2f6fed33', ink: SELECT_INK, text: '#2f6fed' },
  softRed: { rest: '#e2584a1f', hover: '#e2584a33', ink: DANGER_INK, text: '#d2493b' },
}

export const Solid = (props: SolidPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const tone = SOLID_FILL[props.tone]
  const isHovered = trackHover(surface, () => {
    const message: SolidMessage = { solid: props.action, value: props.value }
    surface.post(message)
  })
  if (props.isCompact) {
    return (
      <Text color={tone.ink} weight="semibold">
        {`[${props.hasPlus ? '+ ' : ''}${props.label}]`}
      </Text>
    )
  }
  const fill = isHovered ? tone.hover : tone.rest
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
      {props.hasPlus && iconSlot(ui, PLUS_ICON(PLUS_PX, tone.text), 'Add', PLUS_PX)}
      <Text size="footnote" weight="semibold" color={tone.text} wrap="clip">
        {props.label}
      </Text>
    </Box>
  )
}
