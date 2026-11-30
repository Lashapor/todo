import type { ClientPointerEvent } from 'claude-code'

import type { MenuPart, PickMessage } from '../../types'

import { iconSlot, levelFace, lozenge } from './faces'
import { ICON } from './icons'
import { down, fullWidth, trackIndex } from './pointer'
import type { Surface } from './state'
import { CHEVRON_PX, HAIRLINE, HOVER_FILL, MENU_EDGE, MENU_FILL, MENU_PAD, NOT_HOVERED, OPTION_HEIGHT, QUIET_INK } from './theme'

export const Menu = (props: MenuPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const optionHeight = props.isCompact ? 1 : OPTION_HEIGHT
  const firstOptionTop = props.isCompact ? 1 : MENU_PAD + MENU_EDGE
  const isTinted = !props.isCompact && props.options.some(option => option.fill !== null)
  const optionAt = (event: ClientPointerEvent) => {
    const index = Math.floor((down(event) - firstOptionTop) / optionHeight)
    return index >= 0 && index < props.options.length ? index : NOT_HOVERED
  }

  const hovered = trackIndex(surface, optionAt, event => {
    const option = props.options[optionAt(event)]
    if (option === undefined) return
    const message: PickMessage = { id: props.id, field: props.field, pick: option.value }
    surface.post(message)
  })

  const mark = (isCurrent: boolean) =>
    props.isCompact ? (
      <Text color={QUIET_INK}>{isCurrent ? '*' : ' '}</Text>
    ) : (
      <Box width={1} flexShrink={0} flexDirection="row" justifyContent="flex-end">
        {isCurrent && iconSlot(ui, ICON.tick(CHEVRON_PX), 'Current', CHEVRON_PX)}
      </Box>
    )

  return (
    <Box
      flexDirection="column"
      borderStyle={props.isCompact ? 'round' : 'single'}
      {...fullWidth(props.isCompact, surface)}
      borderColor={HAIRLINE}
      backgroundColor={props.isCompact ? undefined : MENU_FILL}
      padding={0}
      paddingY={props.isCompact || isTinted ? 0 : MENU_PAD}
    >
      {isTinted && <Box height={MENU_PAD} flexShrink={0} backgroundColor={props.options[0]?.fill ?? undefined} />}
      {props.options.map((option, index) => (
        <Box
          flexDirection="row"
          alignItems="center"
          justifyContent="space-between"
          height={optionHeight}
          paddingX={1}
          columnGap={1}
          backgroundColor={index === hovered ? (option.hoverFill ?? HOVER_FILL) : (option.fill ?? undefined)}
        >
          <Box flexDirection="row" alignItems="center" flexShrink={1} minWidth={0}>
            {option.chip !== null && lozenge(ui, option.chip, props.isCompact, props.statusSize)}
            {option.level !== null && levelFace(ui, option.level, props.isCompact, true)}
            {option.label !== null && <Text wrap="truncate-end">{option.label}</Text>}
          </Box>
          {mark(option.value === props.current)}
        </Box>
      ))}
      {isTinted && <Box height={MENU_PAD} flexShrink={0} backgroundColor={props.options[props.options.length - 1]?.fill ?? undefined} />}
    </Box>
  )
}
