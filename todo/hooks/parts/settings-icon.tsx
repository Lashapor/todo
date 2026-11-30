import type { SettingsIconPart } from '../../types'

import { iconSlot } from './faces'
import { ICON, ICON_GRAY } from './icons'
import { trackHover } from './pointer'
import type { Surface } from './state'
import { HOVER_FILL, ICON_PX, OPEN_FILL, QUIET_INK, SELECT_INK } from './theme'

export const SettingsIcon = (props: SettingsIconPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const isHovered = trackHover(surface, () => surface.post({ settings: 'toggle' }))
  if (props.isCompact) return <Text color={props.isActive ? SELECT_INK : QUIET_INK}>{'[=]'}</Text>
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      justifyContent="center"
      height={props.height}
      borderStyle="single"
      borderColor={props.isActive || isHovered ? OPEN_FILL : '#00000000'}
      backgroundColor={props.isActive ? OPEN_FILL : isHovered ? HOVER_FILL : undefined}
      padding={0}
    >
      {iconSlot(ui, ICON.sliders(ICON_PX, ICON_GRAY), 'Settings', ICON_PX)}
    </Box>
  )
}
