import type { ClientPointerEvent } from 'claude-code'

import type { RowTarget } from '../../types'

import type { Layout, Surface } from './state'
import { COMPACT, NOT_HOVERED, ROOMY } from './theme'

export const layoutOf = (isCompact: boolean) => (isCompact ? COMPACT : ROOMY)
const hoveredOf = (surface: Surface) => surface.state?.hovered ?? NOT_HOVERED
export const fullWidth = (isCompact: boolean, surface: Surface) => (isCompact ? { width: surface.columns } : {})
export const isLeftDown = (event: ClientPointerEvent) => event.type === 'down' && (event.button ?? 'left') === 'left'
export const isHoverMove = (event: ClientPointerEvent) => event.type === 'enter' || (event.type === 'move' && event.button === undefined)
export const across = (event: ClientPointerEvent) => event.fine?.x ?? event.x + 0.5
export const down = (event: ClientPointerEvent) => event.fine?.y ?? event.y + 0.5
export const round3 = (value: number) => Number(value.toFixed(3))

export const trackHover = (surface: Surface, onDown: (event: ClientPointerEvent) => void) => {
  surface.onPointer(event => {
    if (event.type === 'leave') {
      surface.setState({ hovered: NOT_HOVERED })
      return
    }
    if (event.type === 'enter' || (isHoverMove(event) && hoveredOf(surface) === NOT_HOVERED)) {
      surface.setState({ hovered: 0 })
      return
    }
    if (isLeftDown(event)) onDown(event)
  })
  return hoveredOf(surface) !== NOT_HOVERED
}

export const trackIndex = (surface: Surface, indexAt: (event: ClientPointerEvent) => number, onDown: (event: ClientPointerEvent) => void) => {
  surface.onPointer(event => {
    if (event.type === 'leave') {
      surface.setState({ hovered: NOT_HOVERED })
      return
    }
    if (isHoverMove(event)) {
      const index = indexAt(event)
      if (event.type === 'enter' || index !== hoveredOf(surface)) surface.setState({ hovered: index })
      return
    }
    if (isLeftDown(event)) onDown(event)
  })
  return hoveredOf(surface)
}

export const targetAt = (x: number, columns: number, layout: Layout, indent = 0, chip = 0): RowTarget => {
  const half = layout.gap / 2
  if (x < indent + layout.padX + layout.lead + half) return 'done'
  const selectStart = columns - layout.padX - layout.select - half
  if (x >= selectStart) return 'select'
  const statusStart = selectStart - layout.gap - layout.status
  if (x >= statusStart) return 'status'
  const priorityStart = statusStart - layout.gap - layout.priority
  if (x >= priorityStart) return 'priority'
  if (chip > 0 && x >= priorityStart - layout.gap - chip) return 'subtasks'
  return 'toggle'
}
