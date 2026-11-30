import type { ProjectChipPart } from '../../types'

import { iconSlot } from './faces'
import { ICON } from './icons'
import { trackHover } from './pointer'
import type { Surface } from './state'
import { CHEVRON, CHEVRON_PX } from './theme'

export const ProjectChip = (props: ProjectChipPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const isHovered = trackHover(surface, () => surface.post({ projectMenu: 'toggle' }))
  if (props.isCompact) return <Text wrap="truncate-end">{`${props.name} ${CHEVRON.open}`}</Text>
  const fill = props.isOpen || isHovered ? props.hoverFill : props.fill
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      columnGap={0.6}
      height={props.height}
      borderStyle="single"
      borderColor={fill}
      backgroundColor={fill}
      padding={0}
      paddingX={0.9}
    >
      <Box flexGrow={1} flexShrink={1} minWidth={0}>
        <Text size="footnote" weight="medium" wrap="truncate-end">
          {props.name}
        </Text>
      </Box>
      {iconSlot(ui, ICON.down(CHEVRON_PX), 'Choose a project', CHEVRON_PX)}
    </Box>
  )
}
