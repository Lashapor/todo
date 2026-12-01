import type { CalendarPart, Task } from '../../types'

import { dayText, monthGrid, monthTitle, WEEKDAYS } from '../tasks/dates'
import { chatLinkOf } from '../chat/link'
import { meetingDayOf, TYPE_LABEL } from '../tasks/model'
import { isTopLevel } from '../tasks/subtasks'
import {
  BAR_GAP,
  BAR_PAD_Y,
  CALENDAR_HEIGHT,
  CALENDAR_PAD_Y,
  CALENDAR_WIDTH,
  CARD_BORDER_COLUMNS,
  CARD_PAD_X,
  CARD_PAD_Y,
  CHAT_LABEL,
  DATE_PAD,
  GO_CHAT_LABEL,
  GO_CHAT_PAD,
  DIVIDER,
  FRAME_GAP,
  HAIRLINE_HEIGHT,
  NOTES_INSET,
  PANE_PAD,
  ROW_PAD_X,
} from '../theme'
import { round2 } from '../util'
import type { View } from '../view'
import type { Notes } from './notes'
import type { TaskControls } from './task-controls'
import type { TaskFields } from './task-fields'

type BarFit = { isIconOnly: boolean; hasDate: boolean }

const BAR_FITS: readonly BarFit[] = [
  { isIconOnly: false, hasDate: true },
  { isIconOnly: false, hasDate: false },
  { isIconOnly: true, hasDate: false },
]

export function openedTaskOf(v: View, taskControls: TaskControls, notes: Notes, taskFields: TaskFields) {
  const { actionChipWidth, actionSize, Box, calendar, canReadNotes, columnFlow, e, editing, inPaintOrder, list, part, pendingDeleteTasks, Text, today } = v
  const { chatControl, goChatControl, dateControl, dateLabel, dateWidth, deleteControl, editControl, subtaskControl, taskDeleteConfirm, typeControl } = taskControls
  const { notesView, titleView } = notes
  const { editFields } = taskFields

  const isEditingOf = (task: Task) => !canReadNotes || editing.includes(task.id)

  const deleteAsk = (task: Task) => (pendingDeleteTasks?.from === 'task' && pendingDeleteTasks.ids.includes(task.id) ? taskDeleteConfirm(`task-delete-${task.id}`) : undefined)

  const openedTask = (task: Task) => {
    const isEditing = isEditingOf(task)
    return (
      <Box key={`opened-${task.id}`} flexDirection="column" gap="xs" paddingX={ROW_PAD_X} paddingY={0.8}>
        <Box flexDirection="row" alignItems="center" gap="xs" flexWrap="wrap">
          {typeControl(task)}
          {chatControl(task, 'new')}
          {chatControl(task, 'here')}
          {goChatControl(task)}
          <Box flexGrow={1} />
          <Text size={actionSize} dimColor>
            {dateLabel(task)}
          </Text>
          {deleteControl(task)}
        </Box>
        {deleteAsk(task)}
        {isEditing ? withSubtaskBar(task, editFields(task), 2, 0) : [notesView(task), subtaskBar(task, NOTES_INSET)]}
      </Box>
    )
  }

  const subtaskBar = (task: Task, inset: number) =>
    isTopLevel(list, task) ? (
      <Box key={`subtask-bar-${task.id}`} flexDirection="row" alignItems="center" paddingLeft={inset}>
        {subtaskControl(task)}
      </Box>
    ) : undefined

  const withSubtaskBar = (task: Task, fields: readonly JSX.Element[], after: number, inset: number) => [...fields.slice(0, after), subtaskBar(task, inset), ...fields.slice(after)]

  const barRoom = e.props.bodyColumns - 2 * PANE_PAD.x - 2 * CARD_BORDER_COLUMNS - 2 * CARD_PAD_X

  const barWidth = (task: Task, fit: BarFit) => {
    const icon = (label: string) => (fit.isIconOnly ? '' : label)
    const chips = [
      actionChipWidth(icon(TYPE_LABEL[task.type]), 1),
      actionChipWidth(icon(CHAT_LABEL.new), 2),
      actionChipWidth(icon(CHAT_LABEL.here), 2),
      ...(chatLinkOf(task.chat) === undefined ? [] : [actionChipWidth(icon(GO_CHAT_LABEL), 1) + (fit.isIconOnly ? 0 : GO_CHAT_PAD)]),
      dateWidth(task, !fit.hasDate) - (fit.hasDate ? DATE_PAD : 0),
      ...(isEditingOf(task) ? [] : [actionChipWidth(icon('Edit'), 1)]),
      actionChipWidth('', 1),
    ]
    return chips.reduce((sum, width) => sum + width, 0) + chips.length * BAR_GAP
  }

  const barFitOf = (task: Task) => BAR_FITS.find(fit => barWidth(task, fit) <= barRoom) ?? { isIconOnly: true, hasDate: false }

  const actionBar = (task: Task) => {
    const fit = barFitOf(task)
    return (
      <Box key={`card-bar-${task.id}`} flexDirection="row" alignItems="center" columnGap={BAR_GAP} paddingX={CARD_PAD_X} paddingY={BAR_PAD_Y}>
        {typeControl(task, fit.isIconOnly)}
        {chatControl(task, 'new', fit.isIconOnly)}
        {chatControl(task, 'here', fit.isIconOnly)}
        {goChatControl(task, fit.isIconOnly)}
        <Box flexGrow={1} />
        <Box key={`card-date-${task.id}`} flexShrink={1} minWidth={0} overflow="hidden" flexDirection="row">
          {dateControl(task, !fit.hasDate)}
        </Box>
        {!isEditingOf(task) && editControl(task, fit.isIconOnly)}
        {deleteControl(task)}
      </Box>
    )
  }

  const calendarPart = (task: Task, month: string): CalendarPart => {
    const picked = meetingDayOf(task)
    const [, monthNumber] = month.split('-')
    return {
      kind: 'calendar',
      id: task.id,
      title: monthTitle(month),
      weekdays: [...WEEKDAYS],
      cells: monthGrid(month).map(parts => {
        const day = dayText(parts)
        return { label: String(parts.date), day, isSelected: day === picked, isToday: day === today, isOutside: parts.month !== Number(monthNumber) }
      }),
    }
  }

  const calendarBlock = (task: Task) =>
    calendar === null || calendar.taskId !== task.id
      ? []
      : [
          cardLine(`card-calendar-line-${task.id}`),
          <Box key={`card-calendar-${task.id}`} flexDirection="row" justifyContent="center" paddingX={CARD_PAD_X} paddingY={CALENDAR_PAD_Y}>
            {part(`calendar-${task.id}`, calendarPart(task, calendar.month), CALENDAR_HEIGHT, round2(Math.min(CALENDAR_WIDTH, barRoom)))}
          </Box>,
        ]

  const cardLine = (key: string) => <Box key={key} height={HAIRLINE_HEIGHT} flexShrink={0} backgroundColor={DIVIDER} />

  const cardBody = (task: Task) => (
    <Box key={`card-body-${task.id}`} flexDirection="column" gap={FRAME_GAP} paddingX={CARD_PAD_X} paddingY={CARD_PAD_Y}>
      {deleteAsk(task)}
      {isEditingOf(task) ? (
        editFields(task)
      ) : (
        <Box key={`notes-${task.id}`} flexDirection="column" gap={FRAME_GAP}>
          {titleView(task)}
          {notesView(task)}
        </Box>
      )}
    </Box>
  )

  const cardFooter = (task: Task, kidRows: readonly JSX.Element[]) => {
    if (!isTopLevel(list, task)) return undefined
    const addBar = (
      <Box key={`card-add-${task.id}`} flexDirection="row" alignItems="center" paddingX={CARD_PAD_X} paddingY={BAR_PAD_Y}>
        {subtaskControl(task)}
      </Box>
    )
    const kids = kidRows.length === 0 ? [] : [cardLine(`card-kids-line-${task.id}`), ...kidRows]
    return (
      <Box key={`card-footer-${task.id}`} flexDirection={columnFlow}>
        {inPaintOrder([...kids, addBar])}
      </Box>
    )
  }

  const cardParts = (task: Task, kidRows: readonly JSX.Element[]) => [actionBar(task), ...calendarBlock(task), cardLine(`card-line-${task.id}`), cardBody(task), cardFooter(task, kidRows)]

  return { openedTask, cardParts, barFitOf }
}

export type OpenedTask = ReturnType<typeof openedTaskOf>
