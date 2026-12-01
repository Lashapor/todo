import type { ClientPointerEvent } from 'claude-code'

import { parseTitle } from '../markdown'

import type { DragMessage, DragTargetMessage, RowMessage, RowPart, RowTarget, SubtaskCount, TracePoint } from '../../types'

import { checkIcon, iconSlot, levelFace, spansText, statusMark, typeIcon } from './faces'
import { ICON } from './icons'
import { across, down, fullWidth, isHoverMove, isLeftDown, layoutOf, round3, targetAt } from './pointer'
import type { PartState, Press, Surface, Ui } from './state'
import {
  CHEVRON,
  CHEVRON_PX,
  COMPACT_PICK,
  COMPACT_TICK,
  COMPACT_TYPE,
  DONE_INK,
  DRAG_FILL,
  DRAG_THRESHOLD,
  ID_ZONE,
  EDGE_INK,
  HOVER_FILL,
  ICON_PX,
  LINK_INK,
  NEUTRAL_FILL,
  NOT_HOVERED,
  NOTES_MARK,
  OPEN_FILL,
  QUIET_INK,
  ROW_HEIGHT,
  SELECT_INK,
  SELECTED_FILL,
  STEP_DOWN,
  TARGET_STEPS,
  TRACE_LIMIT,
  TYPE_INK,
} from './theme'

const SUBTASK_CHIP_WIDTH = 6
const SUBTASK_CHIP_HEIGHT = 1
const COMPACT_INDENT = 2
const ROW_INDENT = 2.72

const indentOf = (props: RowPart) => (props.indent ? (props.isCompact ? COMPACT_INDENT : ROW_INDENT) : 0)

const subtaskChip = (ui: Ui, subtasks: SubtaskCount, isCompact: boolean, isFaded: boolean) => {
  const { Box, Text } = ui
  const label = `${subtasks.done}/${subtasks.total}`
  if (isCompact) return <Text color={QUIET_INK}>{`${subtasks.isOpen ? CHEVRON.open : CHEVRON.closed}${label}`}</Text>
  return (
    <Box
      width={SUBTASK_CHIP_WIDTH}
      height={SUBTASK_CHIP_HEIGHT}
      flexShrink={0}
      flexDirection="row"
      alignItems="center"
      justifyContent="center"
      columnGap={0.3}
      borderStyle="single"
      borderColor={NEUTRAL_FILL}
      backgroundColor={NEUTRAL_FILL}
      padding={0}
    >
      {iconSlot(ui, subtasks.isOpen ? ICON.down(CHEVRON_PX) : ICON.right(CHEVRON_PX), subtasks.isOpen ? 'Hide subtasks' : 'Show subtasks', CHEVRON_PX, isFaded)}
      <Text size="caption" color={QUIET_INK} tabular wrap="truncate-end" {...(isFaded ? { dimColor: true } : {})}>
        {label}
      </Text>
    </Box>
  )
}

export const Row = (props: RowPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const layout = layoutOf(props.isCompact)
  const postRowTarget = (target: RowTarget) => {
    const message: RowMessage = { id: props.id, target }
    surface.post(message)
  }
  const postTarget = (phase: DragTargetMessage['phase'], offset: number, grip: number) => {
    const message: DragTargetMessage = { dragTarget: props.id, phase, offset: round3(offset), grip: round3(grip) }
    surface.post(message)
  }
  const postDrag = (phase: DragMessage['phase'], offset: number, trace: TracePoint[], grip: number) => {
    const message: DragMessage = { drag: props.id, phase, offset: round3(offset), trace, grip: round3(grip) }
    surface.post(message)
  }
  const idStart = layout.padX + indentOf(props) + layout.lead + layout.gap
  const isOnId = (x: number) => props.isLinked && props.idWidth > 0 && x >= idStart && x < idStart + props.idWidth
  const stateNow = (): PartState => surface.state ?? { hovered: NOT_HOVERED }
  const point = (at: string, event: ClientPointerEvent): TracePoint => ({ at, t: Date.now(), x: round3(across(event)), y: round3(down(event)), buttons: event.button ?? '' })
  const traced = (press: Press, at: string, event: ClientPointerEvent) =>
    !props.isTracing || press.trace.length >= TRACE_LIMIT ? press.trace : [...press.trace, point(at, event)]

  surface.onPointer(event => {
    const state = stateNow()
    const press = state.press
    if (press !== undefined && event.type === 'move') {
      const offset = down(event) - press.y
      const isDragging = press.isDragging || Math.abs(offset) > DRAG_THRESHOLD
      const last = press.trace[press.trace.length - 1]
      const isNewStep = last === undefined || Math.round(last.y * 2) !== Math.round(down(event) * 2)
      const step = isDragging ? Math.round(offset * TARGET_STEPS) : undefined
      const isNewTarget = step !== undefined && step !== press.step
      if (isNewTarget) postTarget('move', offset, press.y)
      if (isDragging === press.isDragging && !isNewTarget && !(props.isTracing && isNewStep)) return
      surface.setState({ ...state, press: { ...press, isDragging, step, trace: isNewStep ? traced(press, 'move', event) : press.trace } })
      return
    }
    if (press !== undefined && event.type === 'up') {
      surface.setState({ hovered: state.hovered })
      const trace = traced(press, 'up', event)
      if (press.isDragging) postDrag('drop', down(event) - press.y, trace, press.y)
      else postRowTarget(press.target)
      return
    }
    if (event.type === 'leave') {
      surface.setState({ ...state, hovered: NOT_HOVERED })
      return
    }
    if (event.type === 'enter' || isHoverMove(event)) {
      const zone = isOnId(across(event)) ? ID_ZONE : 0
      if (event.type === 'enter' || state.hovered !== zone) surface.setState({ ...state, hovered: zone })
      return
    }
    if (!isLeftDown(event)) return
    const zoneTarget = targetAt(across(event), surface.columns, layout, indentOf(props), props.subtasks === null || props.isCompact ? 0 : SUBTASK_CHIP_WIDTH)
    const target: RowTarget = zoneTarget === 'toggle' && isOnId(across(event)) ? 'chat' : zoneTarget
    if (props.canDrag) {
      surface.setState({ ...state, press: { y: down(event), isDragging: false, target, trace: props.isTracing ? [point('down', event)] : [] } })
      postTarget('press', 0, down(event))
      return
    }
    postRowTarget(target)
  })
  surface.onKey(event => {
    const state = stateNow()
    if (event.key !== 'escape' || state.press === undefined) return
    surface.setState({ hovered: state.hovered })
    if (state.press.isDragging) postDrag('cancel', 0, state.press.trace, state.press.y)
  })
  const isHovered = stateNow().hovered !== NOT_HOVERED
  const isMoving = stateNow().press?.isDragging === true
  const isFaded = props.isFaded && !isHovered && !isMoving
  const showsSelect = props.isSelected || props.isSelecting || isHovered || props.isCompact
  const showsCheck = isHovered || props.isCompact
  const title = parseTitle(props.title)

  const fill = isMoving ? DRAG_FILL : props.isSelected ? SELECTED_FILL : props.isOpen ? OPEN_FILL : isHovered ? HOVER_FILL : undefined
  const doneTick = props.isCompact ? (
    <Text color={props.isFinished ? DONE_INK : EDGE_INK}>{props.isFinished ? COMPACT_TICK.on : COMPACT_TICK.off}</Text>
  ) : (
    checkIcon(ui, props.isFinished, 'done', isFaded)
  )
  const selectTick = props.isCompact ? (
    <Text color={props.isSelected ? SELECT_INK : EDGE_INK}>{props.isSelected ? COMPACT_PICK.on : COMPACT_PICK.off}</Text>
  ) : (
    checkIcon(ui, props.isSelected, 'selected', isFaded)
  )
  const typeFace = props.isCompact ? <Text color={TYPE_INK[props.taskType]}>{COMPACT_TYPE[props.taskType]}</Text> : typeIcon(ui, props.taskType, ICON_PX, isFaded)

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      height={props.isCompact ? 1 : ROW_HEIGHT}
      {...fullWidth(props.isCompact, surface)}
      paddingX={layout.padX}
      paddingLeft={layout.padX + indentOf(props)}
      columnGap={layout.gap}
      backgroundColor={fill}
    >
      <Box width={layout.lead} flexShrink={0} flexDirection="row" alignItems="center">
        {showsCheck ? doneTick : typeFace}
      </Box>
      {props.idWidth > 0 && (
        <Box width={props.idWidth} flexShrink={0} flexDirection="row" alignItems="center">
          <Text
            size={STEP_DOWN[props.titleSize]}
            tabular
            wrap="truncate-end"
            {...(props.isLinked ? { color: LINK_INK, ...(stateNow().hovered === ID_ZONE ? { underline: true } : {}), ...(isFaded ? { dimColor: true } : {}) } : { dimColor: true })}
          >
            {props.taskId}
          </Text>
        </Box>
      )}
      <Box flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden" flexDirection="row" alignItems="center" columnGap={1}>
        {props.isCompact && typeFace}
        {spansText(ui, title.spans, props.titleSize, {
          wrap: 'truncate-end',
          ...(title.isHeading || (props.isOpen && !props.isCompact) ? { weight: 'semibold' } : {}),
          ...(props.isFinished ? { strikethrough: true } : {}),
          ...(props.isFinished || isFaded ? { dimColor: true } : {}),
        })}
        {props.hasNotes && <Text color={EDGE_INK}>{NOTES_MARK}</Text>}
      </Box>
      {props.subtasks !== null && subtaskChip(ui, props.subtasks, props.isCompact, isFaded)}
      <Box width={layout.priority} flexShrink={0} flexDirection="row" alignItems="center" justifyContent="center">
        {levelFace(ui, props.priority, props.isCompact, false, isFaded)}
      </Box>
      <Box width={layout.status} flexShrink={0} flexDirection="row" alignItems="center" justifyContent="center">
        {statusMark(ui, props.status, props.isCompact, isFaded, 'quiet')}
      </Box>
      <Box width={layout.select} flexShrink={0} flexDirection="row" alignItems="center">
        {showsSelect && selectTick}
      </Box>
    </Box>
  )
}
