import type { ClientPointerEvent } from 'claude-code'

import type { SegmentMessage, SegmentsPart } from '../../types'

import { across, round3, trackIndex } from './pointer'
import type { Surface } from './state'
import { HOVER_FILL, NEUTRAL_FILL, PX_X, PX_Y, QUIET_INK, SEGMENT_ON, SELECT_INK, STEP_LABEL, STEP_ORDER } from './theme'

export const Segments = (props: SegmentsPart, surface: Surface) => {
  const { Box, Text } = surface.elements
  const indexAt = (event: ClientPointerEvent) =>
    Math.max(0, Math.min(STEP_ORDER.length - 1, Math.floor((across(event) / Math.max(1, surface.columns)) * STEP_ORDER.length)))

  const hovered = trackIndex(surface, indexAt, event => {
    const step = STEP_ORDER[indexAt(event)]
    if (step === undefined) return
    const message: SegmentMessage = { setting: props.field, step }
    surface.post(message)
  })

  if (props.isCompact) {
    return (
      <Box flexDirection="row" columnGap={1}>
        {STEP_ORDER.map(step => (
          <Text color={step === props.value ? SELECT_INK : QUIET_INK}>{STEP_LABEL[step]}</Text>
        ))}
      </Box>
    )
  }

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      height={props.height}
      borderStyle="single"
      borderColor={NEUTRAL_FILL}
      backgroundColor={NEUTRAL_FILL}
      padding={0}
    >
      {STEP_ORDER.map((step, index) => (
        <Box
          width={Math.max(0, round3((surface.columns - 2 * PX_X) / STEP_ORDER.length))}
          flexShrink={0}
          height={round3(props.height - 2 * PX_Y)}
          flexDirection="row"
          alignItems="center"
          justifyContent="center"
          borderStyle={step === props.value ? 'single' : undefined}
          borderColor={step === props.value ? SEGMENT_ON : undefined}
          backgroundColor={step === props.value ? SEGMENT_ON : index === hovered ? HOVER_FILL : undefined}
          padding={0}
        >
          <Text size="footnote" weight={step === props.value ? 'semibold' : 'regular'} color={step === props.value ? SELECT_INK : undefined}>
            {STEP_LABEL[step]}
          </Text>
        </Box>
      ))}
    </Box>
  )
}
