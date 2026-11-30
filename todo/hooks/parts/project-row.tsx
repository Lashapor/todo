import type { ProjectRowPart, ProjectToggleMessage } from '../../types'

import { iconSlot } from './faces'
import { trackHover } from './pointer'
import { SECTION_CHEVRON_PX, sectionChevron } from './section'
import type { Surface } from './state'
import { CHEVRON, SELECT_INK } from './theme'

export const ProjectRow = (props: ProjectRowPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const isHovered = trackHover(surface, () => {
    const message: ProjectToggleMessage = { projectToggle: props.id }
    surface.post(message)
  })
  if (props.isCompact) return <Text>{`${props.isOpen ? CHEVRON.open : CHEVRON.closed} ${props.name}${props.isActive ? ' (in use)' : ''}`}</Text>
  const fill = isHovered || props.isOpen ? props.hoverFill : props.fill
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
      paddingX={0.6}
    >
      {iconSlot(ui, sectionChevron(props.isOpen), props.isOpen ? 'Collapse' : 'Expand', SECTION_CHEVRON_PX)}
      <Box flexGrow={1} flexShrink={1} minWidth={0}>
        <Text size="footnote" weight="semibold" wrap="truncate-end">
          {props.name}
        </Text>
      </Box>
      {props.isActive && (
        <Text size="caption" color={SELECT_INK}>
          in use
        </Text>
      )}
    </Box>
  )
}
