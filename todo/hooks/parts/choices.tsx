import type { ClientPointerEvent } from 'claude-code'

import type { ChoiceMessage, ChoiceOption, ChoicesPart } from '../../types'

import { priorityIcon, statusMark, typeIcon } from './faces'
import { across, down, round3, trackIndex } from './pointer'
import type { Surface, Ui } from './state'
import { COMPACT_TICK, HOVER_FILL, NEUTRAL_FILL, PX_X, PX_Y, QUIET_INK, SEGMENT_ON, SELECT_INK } from './theme'

const choiceFace = (ui: Ui, option: ChoiceOption) => {
  if (option.chip !== null) return statusMark(ui, option.chip, false)
  if (option.level !== null) return priorityIcon(ui, option.level)
  if (option.taskType !== null) return typeIcon(ui, option.taskType)
  return undefined
}

export const Choices = (props: ChoicesPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const count = Math.max(1, props.options.length)
  const perRow = props.isCompact ? count : Math.max(1, Math.min(count, props.perRow))
  const lines = Math.ceil(count / perRow)
  const rowOf = (event: ClientPointerEvent) => (props.isCompact ? 0 : Math.max(0, Math.min(lines - 1, Math.floor(down(event) / (props.height + props.rowGap)))))
  const indexAt = (event: ClientPointerEvent) =>
    Math.max(0, Math.min(count - 1, rowOf(event) * perRow + Math.max(0, Math.min(perRow - 1, Math.floor((across(event) / Math.max(1, surface.columns)) * perRow)))))

  const hovered = trackIndex(surface, indexAt, event => {
    const option = props.options[indexAt(event)]
    if (option === undefined) return
    const message: ChoiceMessage = { choose: props.field, value: option.value }
    surface.post(message)
  })

  if (props.isCompact) {
    return (
      <Box flexDirection="row">
        {props.options.map(option => (
          <Box width={Math.max(1, Math.floor(surface.columns / count))} flexShrink={0}>
            <Text color={option.value === props.value ? SELECT_INK : QUIET_INK} wrap="truncate-end">
              {`${option.value === props.value ? COMPACT_TICK.on : COMPACT_TICK.off} ${option.label}`}
            </Text>
          </Box>
        ))}
      </Box>
    )
  }

  const segment = (option: ChoiceOption, index: number) => {
    const isOn = option.value === props.value
    return (
      <Box
        width={Math.max(0, round3((surface.columns - 2 * PX_X) / perRow))}
        flexShrink={0}
        height={round3(props.height - 2 * PX_Y)}
        flexDirection="row"
        alignItems="center"
        justifyContent="center"
        columnGap={0.5}
        borderStyle={isOn ? 'single' : undefined}
        borderColor={isOn ? SEGMENT_ON : undefined}
        backgroundColor={isOn ? SEGMENT_ON : index === hovered ? HOVER_FILL : undefined}
        padding={0}
      >
        {choiceFace(ui, option)}
        <Text size="footnote" weight={isOn ? 'semibold' : 'regular'} color={isOn ? SELECT_INK : undefined} wrap="truncate-end">
          {option.label}
        </Text>
      </Box>
    )
  }

  return (
    <Box flexDirection="column" rowGap={props.rowGap}>
      {Array.from({ length: lines }, (_, line) => (
        <Box flexDirection="row" alignItems="center" height={props.height} borderStyle="single" borderColor={NEUTRAL_FILL} backgroundColor={NEUTRAL_FILL} padding={0}>
          {props.options.slice(line * perRow, (line + 1) * perRow).map((option, at) => segment(option, line * perRow + at))}
        </Box>
      ))}
    </Box>
  )
}
