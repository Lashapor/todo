import type { ClientPointerEvent } from 'claude-code'

import type { CalendarCell, CalendarDayMessage, CalendarPart, CalendarStepMessage } from '../../types'

import { iconSlot } from './faces'
import { ICON } from './icons'
import { across, down, round3, trackIndex } from './pointer'
import type { Surface, Ui } from './state'
import {
  CALENDAR,
  CALENDAR_ARROW,
  CALENDAR_PICK_FILL,
  CALENDAR_PICK_INK,
  CALENDAR_TODAY_EDGE,
  CHEVRON_PX,
  HOVER_FILL,
  NOT_HOVERED,
  QUIET_INK,
  SELECT_INK,
} from './theme'

const WEEK = 7

const weeksOf = (cells: readonly CalendarCell[]) => Array.from({ length: Math.ceil(cells.length / WEEK) }, (_, week) => cells.slice(week * WEEK, week * WEEK + WEEK))

const cellFace = (ui: Ui, cell: CalendarCell, isHovered: boolean) => {
  const { Box, Text } = ui
  const fill = cell.isSelected ? CALENDAR_PICK_FILL : isHovered ? HOVER_FILL : undefined
  const edge = cell.isSelected ? CALENDAR_PICK_FILL : cell.isToday ? CALENDAR_TODAY_EDGE : isHovered ? HOVER_FILL : undefined
  const ink = cell.isSelected ? CALENDAR_PICK_INK : cell.isToday ? SELECT_INK : cell.isOutside ? QUIET_INK : undefined
  return (
    <Box
      width={CALENDAR.mark.across}
      height={CALENDAR.mark.down}
      flexShrink={0}
      flexDirection="row"
      alignItems="center"
      justifyContent="center"
      borderStyle={edge === undefined ? undefined : 'single'}
      borderColor={edge}
      backgroundColor={fill}
      padding={0}
    >
      <Text
        size="footnote"
        tabular
        weight={cell.isSelected ? 'semibold' : cell.isToday ? 'medium' : 'regular'}
        color={ink}
        {...(cell.isOutside && !cell.isSelected ? { dimColor: true } : {})}
      >
        {cell.label}
      </Text>
    </Box>
  )
}

export const Calendar = (props: CalendarPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const columns = Math.max(WEEK, surface.columns)
  const step = columns / WEEK
  const gridTop = CALENDAR.head + CALENDAR.weekdays

  const indexAt = (event: ClientPointerEvent) => {
    const x = across(event)
    const y = down(event)
    if (y < CALENDAR.head) {
      if (x < CALENDAR.arrow) return CALENDAR_ARROW.previous
      if (x >= columns - CALENDAR.arrow) return CALENDAR_ARROW.next
      return NOT_HOVERED
    }
    if (y < gridTop) return NOT_HOVERED
    const index = Math.floor((y - gridTop) / CALENDAR.cell) * WEEK + Math.min(WEEK - 1, Math.max(0, Math.floor(x / step)))
    return index >= 0 && index < props.cells.length ? index : NOT_HOVERED
  }

  const hovered = trackIndex(surface, indexAt, event => {
    const index = indexAt(event)
    if (index === CALENDAR_ARROW.previous || index === CALENDAR_ARROW.next) {
      const message: CalendarStepMessage = { calendar: props.id, step: index === CALENDAR_ARROW.previous ? 'previous' : 'next' }
      surface.post(message)
      return
    }
    const cell = props.cells[index]
    if (cell === undefined) return
    const message: CalendarDayMessage = { calendar: props.id, day: cell.day }
    surface.post(message)
  })

  const arrow = (index: number, source: string, alt: string) => (
    <Box
      width={CALENDAR.arrow}
      height={CALENDAR.mark.down}
      flexShrink={0}
      flexDirection="row"
      alignItems="center"
      justifyContent="center"
      borderStyle={hovered === index ? 'single' : undefined}
      borderColor={hovered === index ? HOVER_FILL : undefined}
      backgroundColor={hovered === index ? HOVER_FILL : undefined}
      padding={0}
    >
      {iconSlot(ui, source, alt, CHEVRON_PX)}
    </Box>
  )

  return (
    <Box flexDirection="column" width={columns}>
      <Box flexDirection="row" alignItems="center" justifyContent="space-between" height={CALENDAR.head}>
        {arrow(CALENDAR_ARROW.previous, ICON.left(CHEVRON_PX), 'Previous month')}
        <Text size="footnote" weight="semibold" wrap="truncate-end">
          {props.title}
        </Text>
        {arrow(CALENDAR_ARROW.next, ICON.right(CHEVRON_PX), 'Next month')}
      </Box>
      <Box flexDirection="row" alignItems="center" height={CALENDAR.weekdays}>
        {props.weekdays.map(name => (
          <Box width={round3(step)} flexShrink={0} flexDirection="row" justifyContent="center">
            <Text size="caption" color={QUIET_INK}>
              {name}
            </Text>
          </Box>
        ))}
      </Box>
      {weeksOf(props.cells).map((week, row) => (
        <Box flexDirection="row" alignItems="center" height={CALENDAR.cell}>
          {week.map((cell, column) => (
            <Box width={round3(step)} height={CALENDAR.cell} flexShrink={0} flexDirection="row" alignItems="center" justifyContent="center">
              {cellFace(ui, cell, hovered === row * WEEK + column)}
            </Box>
          ))}
        </Box>
      ))}
    </Box>
  )
}
