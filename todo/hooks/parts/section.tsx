import type { ClientPointerEvent } from 'claude-code'

import type { SectionMessage, SectionPart, SolidMessage } from '../../types'

import { iconSlot } from './faces'
import { ICON_GRAY, PLUS_ICON, SVG_HEAD } from './icons'
import { across, fullWidth, round3, trackIndex } from './pointer'
import type { Surface } from './state'
import { CHEVRON, PLUS_PX, SELECT_INK } from './theme'

export const SECTION_CHEVRON_PX = 12
const SECTION_FILL = '#7f848e1f'
const SECTION_HOVER = '#7f848e33'
const SECTION_ACTION = { rest: '#2f6fed1f', hover: '#2f6fed33', ink: '#2f6fed' }
const SECTION_ACTION_PAD = 3.2
export const sectionChevron = (isOpen: boolean) =>
  `${SVG_HEAD} width="${SECTION_CHEVRON_PX}" height="${SECTION_CHEVRON_PX}" viewBox="0 0 12 12"><path d="${isOpen ? 'M2.5 4.5L6 8l3.5-3.5' : 'M4.5 2.5L8 6l-3.5 3.5'}" fill="none" stroke="${ICON_GRAY}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`

export const sectionActionWidth = (label: string | null) => (label === null ? 0 : round3(label.length * 0.95 + SECTION_ACTION_PAD))

export const Section = (props: SectionPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const actionWidth = sectionActionWidth(props.actionLabel)
  const zoneAt = (event: ClientPointerEvent) => (actionWidth > 0 && across(event) >= surface.columns - actionWidth - 0.6 ? 1 : 0)
  const hovered = trackIndex(surface, zoneAt, event => {
    if (zoneAt(event) === 1) {
      const message: SolidMessage = { solid: 'openProjectForm', value: '' }
      surface.post(message)
      return
    }
    const message: SectionMessage = { section: props.id }
    surface.post(message)
  })
  if (props.isCompact) {
    return (
      <Box flexDirection="row" columnGap={1} {...fullWidth(true, surface)}>
        <Box flexGrow={1}>
          <Text weight="semibold">{`${props.isOpen ? CHEVRON.open : CHEVRON.closed} ${props.title}`}</Text>
        </Box>
        {props.actionLabel !== null && <Text color={SELECT_INK}>{`[+ ${props.actionLabel}]`}</Text>}
      </Box>
    )
  }
  const fill = hovered === 0 ? SECTION_HOVER : SECTION_FILL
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
          {props.title}
        </Text>
      </Box>
      {props.actionLabel !== null && (
        <Box
          flexDirection="row"
          alignItems="center"
          justifyContent="center"
          columnGap={0.3}
          width={actionWidth}
          height={round3(props.height - 0.3)}
          flexShrink={0}
          borderStyle="single"
          borderColor={hovered === 1 ? SECTION_ACTION.hover : SECTION_ACTION.rest}
          backgroundColor={hovered === 1 ? SECTION_ACTION.hover : SECTION_ACTION.rest}
          padding={0}
        >
          {iconSlot(ui, PLUS_ICON(PLUS_PX, SECTION_ACTION.ink), 'Add', PLUS_PX)}
          <Text size="footnote" weight="semibold" color={SECTION_ACTION.ink} wrap="clip">
            {props.actionLabel}
          </Text>
        </Box>
      )}
    </Box>
  )
}
