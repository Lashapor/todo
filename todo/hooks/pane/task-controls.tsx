import type { EngineInterface } from 'claude-code'

import type { ChatWhere, Task } from '../../types'

import { updatePendingTaskDelete } from '../state'
import { askTaskDelete, confirmTaskDelete, startEditing, toggleType } from '../tasks/actions'
import { openCreate } from '../tasks/create'
import { chatLinkOf, openTaskChat } from '../chat/link'
import { toggleCalendar } from '../tasks/calendar'
import { formatDate, meetingDayOf, TYPE_LABEL } from '../tasks/model'
import { withSubtasks } from '../tasks/subtasks'
import { CHAT_LABEL, CHIP_ICON_WIDTH, GO_CHAT_LABEL, GO_CHAT_PAD, CREATE_HEIGHT, DANGER_EDGE, DATE_CHAR_WIDTH, DATE_PAD, DELETE_WIDTH, SOLID_PAD, SUBTASK_LABEL } from '../theme'
import { round2 } from '../util'
import type { View } from '../view'

export function taskControlsOf($: EngineInterface, v: View) {
  const { actionChipWidth, actionHeight, actionSize, Box, Button, calendar, isTerminal, list, part, pendingDeleteTasks, sendHere, sendNew, Text } = v

  const dateLabel = (task: Task) => formatDate(meetingDayOf(task))

  const dateWidth = (task: Task, isIconOnly: boolean) => round2(DATE_PAD + (isIconOnly ? CHIP_ICON_WIDTH : dateLabel(task).length * DATE_CHAR_WIDTH[actionSize]))

  const dateControl = (task: Task, isIconOnly = false) =>
    part(
      `date-${task.id}`,
      { kind: 'date', id: task.id, label: dateLabel(task), isOpen: calendar?.taskId === task.id, size: actionSize, height: actionHeight, isCompact: isTerminal, isIconOnly },
      isTerminal ? 1 : actionHeight,
      isTerminal ? dateLabel(task).length + 1 : dateWidth(task, isIconOnly),
    ) ?? <Button key={`date-${task.id}`} plain dimColor label={dateLabel(task)} onPress={() => toggleCalendar($, task.id)} />

  const editControl = (task: Task, isIconOnly = false) =>
    part(
      `edit-${task.id}`,
      { kind: 'action', action: 'edit', value: task.id, label: 'Edit', tone: 'neutral', size: actionSize, height: actionHeight, isCompact: isTerminal, isIconOnly },
      isTerminal ? 1 : actionHeight,
      isTerminal ? 5 : actionChipWidth(isIconOnly ? '' : 'Edit', 1),
    ) ?? <Button key={`edit-${task.id}`} plain dimColor label="Edit" onPress={() => startEditing($, task.id)} />

  const deleteControl = (task: Task) =>
    part(
      `delete-${task.id}`,
      { kind: 'action', action: 'delete', value: task.id, label: 'Delete', tone: 'danger', size: actionSize, height: actionHeight, isCompact: isTerminal },
      isTerminal ? 1 : actionHeight,
      isTerminal ? DELETE_WIDTH : actionChipWidth('', 1),
    ) ?? <Button key={`delete-${task.id}`} plain dimColor label="Delete" onPress={() => askTaskDelete($, [task.id], 'task')} />

  const chatChip = (key: string, id: string, where: ChatWhere, isIconOnly = false) =>
    part(
      key,
      { kind: 'chat', id, where, label: CHAT_LABEL[where], size: actionSize, height: actionHeight, isCompact: isTerminal, isIconOnly },
      isTerminal ? 1 : actionHeight,
      isTerminal ? CHAT_LABEL[where].length + 1 : actionChipWidth(isIconOnly ? '' : CHAT_LABEL[where], 2),
    )

  const taskDeleteConfirm = (key: string) => {
    if (pendingDeleteTasks === null) return undefined
    const doomed = list.filter(task => pendingDeleteTasks.ids.includes(task.id))
    const [only] = doomed
    const extra = withSubtasks(list, pendingDeleteTasks.ids).size - doomed.length
    const tail = extra === 0 ? '' : ` and ${extra} ${extra === 1 ? 'subtask' : 'subtasks'}`
    const title = doomed.length === 1 && only !== undefined ? `Delete "${only.title}"${tail}?` : `Delete ${doomed.length} selected tasks${tail}?`
    const confirmLabel = doomed.length === 1 ? 'Delete task' : `Delete ${doomed.length} tasks`
    return (
      <Box key={key} flexDirection="column" gap="xs" {...(isTerminal ? {} : { borderStyle: 'single', borderColor: DANGER_EDGE, padding: 0, paddingX: 0.8, paddingY: 0.5 })}>
        <Text weight="semibold" wrap="truncate-end">
          {title}
        </Text>
        <Text size="footnote" dimColor>
          This cannot be undone.
        </Text>
        <Box flexDirection="row" justifyContent="flex-end" gap="xs">
          <Button key="task-delete-cancel" variant="secondary" label="Cancel" onPress={() => updatePendingTaskDelete($, () => null)} />
          {part(
            'task-delete-confirm',
            { kind: 'solid', action: 'confirmTaskDelete', value: '', tone: 'red', hasPlus: false, label: confirmLabel, height: CREATE_HEIGHT, isCompact: isTerminal },
            isTerminal ? 1 : CREATE_HEIGHT,
            isTerminal ? confirmLabel.length + 2 : round2(confirmLabel.length + SOLID_PAD),
          ) ?? <Button key="task-delete-confirm" variant="primary" label={confirmLabel} onPress={() => confirmTaskDelete($)} />}
        </Box>
      </Box>
    )
  }

  const chatControl = (task: Task, where: ChatWhere, isIconOnly = false) =>
    chatChip(`send-${where}-${task.id}`, task.id, where, isIconOnly) ?? (
      <Button
        key={`send-${where}-${task.id}`}
        variant="secondary"
        label={where === 'new' ? 'New chat' : 'Add to this chat'}
        onPress={press => (where === 'new' ? sendNew([task], press.surface) : sendHere([task]))}
      />
    )

  const subtaskControl = (task: Task) =>
    part(
      `subtask-add-${task.id}`,
      { kind: 'action', action: 'addSubtask', value: task.id, label: SUBTASK_LABEL, tone: 'neutral', size: actionSize, height: actionHeight, isCompact: isTerminal },
      isTerminal ? 1 : actionHeight,
      isTerminal ? SUBTASK_LABEL.length + 1 : actionChipWidth(SUBTASK_LABEL, 0),
    ) ?? <Button key={`subtask-add-${task.id}`} plain dimColor label={SUBTASK_LABEL} onPress={() => openCreate($, task.id)} />

  const typeControl = (task: Task, isIconOnly = false) =>
    part(
      `type-chip-${task.id}`,
      { kind: 'typeChip', id: task.id, taskType: task.type, size: actionSize, height: actionHeight, isCompact: isTerminal, isIconOnly },
      isTerminal ? 1 : actionHeight,
      isTerminal ? 8 : actionChipWidth(isIconOnly ? '' : TYPE_LABEL[task.type], 1),
    ) ?? <Button key={`type-${task.id}`} plain dimColor label={TYPE_LABEL[task.type]} onPress={() => toggleType($, task.id)} />

  const goChatControl = (task: Task, isIconOnly = false) =>
    chatLinkOf(task.chat) === undefined
      ? undefined
      : (part(
          `go-chat-${task.id}`,
          { kind: 'action', action: 'openChat', value: task.id, label: GO_CHAT_LABEL, tone: 'neutral', size: actionSize, height: actionHeight, isCompact: isTerminal, isIconOnly },
          isTerminal ? 1 : actionHeight,
          isTerminal ? GO_CHAT_LABEL.length + 1 : round2(actionChipWidth(isIconOnly ? '' : GO_CHAT_LABEL, 1) + (isIconOnly ? 0 : GO_CHAT_PAD)),
        ) ?? <Button key={`go-chat-${task.id}`} plain dimColor label={GO_CHAT_LABEL} onPress={() => openTaskChat($, task.id)} />)

  return { goChatControl, editControl, deleteControl, chatChip, taskDeleteConfirm, chatControl, subtaskControl, typeControl, dateControl, dateLabel, dateWidth }
}

export type TaskControls = ReturnType<typeof taskControlsOf>
