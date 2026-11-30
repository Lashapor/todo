import type { ClientPointerEvent } from 'claude-code'

import type { ColorMessage, ProjectColorMessage, SwatchesPart } from '../../types'

import { iconSlot } from './faces'
import { SWATCH_TICK } from './icons'
import { across, trackIndex } from './pointer'
import type { Surface } from './state'
import { CHEVRON_PX, COMPACT_PICK, COMPACT_SWATCH_STEP, NOT_HOVERED, SWATCH_DOT, SWATCH_SIZE, SWATCH_STEP } from './theme'

export const Swatches = (props: SwatchesPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const step = props.isCompact ? COMPACT_SWATCH_STEP : SWATCH_STEP
  const indexAt = (event: ClientPointerEvent) => {
    const index = Math.floor(across(event) / step)
    return index >= 0 && index < props.options.length ? index : NOT_HOVERED
  }

  const hovered = trackIndex(surface, indexAt, event => {
    const option = props.options[indexAt(event)]
    if (option === undefined) return
    if (props.projectId !== undefined) {
      const message: ProjectColorMessage = { projectColor: props.projectId, name: option.name }
      surface.post(message)
      return
    }
    const message: ColorMessage = { color: props.status, name: option.name }
    surface.post(message)
  })

  if (props.isCompact) {
    return (
      <Box flexDirection="row">
        {props.options.map(option => (
          <Box width={COMPACT_SWATCH_STEP} flexShrink={0}>
            <Text color={option.ink}>{option.name === props.value ? COMPACT_PICK.on : COMPACT_PICK.off}</Text>
          </Box>
        ))}
      </Box>
    )
  }

  return (
    <Box flexDirection="row" alignItems="center" height={props.height}>
      {props.options.map((option, index) => (
        <Box width={step} height={props.height} flexShrink={0} flexDirection="row" alignItems="center" justifyContent="center">
          <Box
            width={SWATCH_SIZE.across}
            height={SWATCH_SIZE.down}
            flexShrink={0}
            flexDirection="row"
            alignItems="center"
            justifyContent="center"
            borderStyle="single"
            borderColor={option.name === props.value || index === hovered ? option.ink : option.edge}
            backgroundColor={option.name === props.value ? option.ink : option.fill}
            padding={0}
          >
            {option.name === props.value ? (
              iconSlot(ui, SWATCH_TICK(CHEVRON_PX), option.name, CHEVRON_PX)
            ) : (
              <Box width={SWATCH_DOT.across} height={SWATCH_DOT.down} flexShrink={0} borderStyle="single" borderColor={option.ink} backgroundColor={option.ink} padding={0} />
            )}
          </Box>
        </Box>
      ))}
    </Box>
  )
}
