import type { EngineInterface, RenderSurface } from 'claude-code'

import type { ActionMessage, CalendarStepMessage, RowMessage } from '../../types'

import { openTaskChat } from '../chat/link'
import { sendTask } from '../chat/send'
import { onDrag } from '../drag/drop'
import { endLiveDrag } from '../drag/live'
import { pickProject } from '../projects/active'
import { askDelete, deleteProject } from '../projects/delete'
import { saveProject, setProjectColor } from '../projects/edit'
import { openProjectForm, submitProjectForm } from '../projects/form'
import { resetInstruction, setChatPlace, toggleInstructionInfo, toggleProjectCard } from '../projects/instruction'
import { isChatPlace } from '../projects/new-chat'
import { setAllDateGroups, setTextSize, toggleDateGroup, togglePriorities, toggleSection, toggleSettings, toggleShowIds } from '../settings/store'
import {
  closeCalendar,
  CREATE_ID,
  readCalendar,
  readOpenIds,
  readPendingDelete,
  readPendingTaskDelete,
  readSelectedIds,
  toggleMenu,
  toggleProjectMenu,
  updateEditingIds,
  updateExpandedIds,
  updateNewType,
  updateOpenIds,
  updateSelectedIds,
} from '../state'
import { askStatusRemove, confirmStatusRemove, saveStatus, setColor } from '../statuses/edit'
import { isStatus, NEW_STATUS_ID } from '../statuses/list'
import {
  askTaskDelete,
  confirmTaskDelete,
  openTask,
  pickPriority,
  pickStatus,
  startEditing,
  toggleFinished,
  clearGroupFilter,
  toggleDay,
  toggleGroup,
  toggleGroupFilter,
  toggleType,
} from '../tasks/actions'
import { pickMeetingDay, stepCalendar, toggleCalendar } from '../tasks/calendar'
import { chooseField, createTask, openCreate } from '../tasks/create'
import { isPriority, NEXT_TYPE } from '../tasks/model'
import { settleClosed, settleTask, typeField } from '../tasks/fields'
import { clearSearch } from '../tasks/search'
import { isColorName, isProjectColor } from '../theme'
import { isObject, toggleId } from '../util'
import {
  isActionMessage,
  isCalendarDayMessage,
  isCalendarStepMessage,
  isChatMessage,
  isChoiceMessage,
  isDayFoldMessage,
  isDragMessage,
  isGroupFilterMessage,
  isGroupMessage,
  isNotesMessage,
  isPickMessage,
  isRowMessage,
  isSegmentMessage,
} from './message-guards'

async function onRowMessage($: EngineInterface, message: RowMessage) {
  endLiveDrag()
  const { id, target } = message
  if (target === 'done') return toggleFinished($, id)
  if (target === 'select') return updateSelectedIds($, ids => toggleId(ids, id))
  if (target === 'priority' || target === 'status') return toggleMenu($, id, target)
  if (target === 'subtasks') return updateExpandedIds($, ids => toggleId(ids, id))
  if (target === 'chat') return openTaskChat($, id)
  return openTask($, id)
}

function onChatPlace($: EngineInterface, value: string) {
  const at = value.indexOf(':')
  const where = value.slice(0, at)
  return isChatPlace(where) ? setChatPlace($, value.slice(at + 1), where) : undefined
}

async function onAction($: EngineInterface, message: ActionMessage) {
  if (message.action === 'delete') return askTaskDelete($, [message.value], 'task')
  if (message.action === 'deleteSelected') return askTaskDelete($, await readSelectedIds($), 'bulk')
  if (message.action === 'edit') return startEditing($, message.value)
  if (message.action === 'clearSearch') return clearSearch($)
  if (message.action === 'addSubtask') return openCreate($, message.value)
  if (message.action === 'toggleIds') return toggleShowIds($)
  if (message.action === 'togglePriorities') return togglePriorities($)
  if (message.action === 'openChat') return openTaskChat($, message.value)
  if (message.action === 'instructionInfo') return toggleInstructionInfo($, message.value)
  if (message.action === 'resetInstruction') return resetInstruction($, message.value)
  if (message.action === 'chatPlace') return onChatPlace($, message.value)
  if (message.action === 'groupByDate') return toggleDateGroup($, message.value)
  if (message.action === 'groupAllByDate') return setAllDateGroups($, message.value === 'all')
  return askDelete($, message.value)
}

function onCalendarStep($: EngineInterface, message: CalendarStepMessage) {
  if (message.step === 'toggle') return toggleCalendar($, message.calendar)
  return stepCalendar($, message.calendar, message.step === 'next' ? 1 : -1)
}

function onEditorText($: EngineInterface, id: string, description: string) {
  return typeField($, id, 'description', description)
}

async function onEditorDone($: EngineInterface, id: string) {
  if (id === CREATE_ID) return createTask($, {})
  await updateEditingIds($, ids => ids.filter(one => one !== id))
  await settleTask($, id)
}

async function copyText($: EngineInterface, text: string, surface: RenderSurface) {
  const copied = await $.ui.copy({ text, surface })
  if (!copied.isCopied) $.ui.toast('Could not copy the selection')
}

async function onSolid($: EngineInterface, action: string, value: string) {
  if (action === 'confirmTaskDelete') return confirmTaskDelete($)
  if (action === 'saveProject') return saveProject($, value)
  if (action === 'askProjectDelete') return askDelete($, value)
  if (action === 'confirmProjectDelete') return deleteProject($, value, (await readPendingDelete($))?.withFile === true)
  if (action === 'openProjectForm') return openProjectForm($)
  if (action === 'addProject') return submitProjectForm($)
  if (action === 'saveStatus' || action === 'addStatus') return saveStatus($, action === 'addStatus' ? NEW_STATUS_ID : value)
  if (action === 'askStatusRemove') return askStatusRemove($, value)
  if (action === 'confirmStatusRemove') return confirmStatusRemove($)
  return undefined
}

const TASK_DELETE_KEYS: readonly string[] = ['task-delete-cancel', 'task-delete-confirm']

const isInsideOpened = (element: string, id: string) => element.endsWith(`-${id}`)

const isOnCalendar = (element: string, id: string) => element === `calendar-${id}` || element === `date-${id}`

export async function closeOutside($: EngineInterface, element: string) {
  const open = await readOpenIds($)
  if (open.length === 0) return
  const calendar = await readCalendar($)
  if (calendar !== null && !isOnCalendar(element, calendar.taskId)) await closeCalendar($)
  if (TASK_DELETE_KEYS.includes(element) && (await readPendingTaskDelete($))?.from === 'task') return
  const keep = open.filter(id => isInsideOpened(element, id))
  if (keep.length === open.length) return
  await updateOpenIds($, () => keep)
  await updateEditingIds($, ids => ids.filter(id => keep.includes(id)))
  await settleClosed($)
}

export async function onListMessage($: EngineInterface, data: unknown, surface: RenderSurface) {
  if (isObject(data) && data.closeOpened === true) return undefined
  if (isChatMessage(data)) return sendTask($, data.id, data.chat, surface)
  if (isCalendarStepMessage(data)) return onCalendarStep($, data)
  if (isCalendarDayMessage(data)) return pickMeetingDay($, data.calendar, data.day)
  if (isDragMessage(data)) return onDrag($, data)
  if (isGroupFilterMessage(data)) return data.kind === 'clear' ? clearGroupFilter($, data.groupFilter) : toggleGroupFilter($, data.groupFilter, data.kind, data.value)
  if (isGroupMessage(data)) return toggleGroup($, data.group)
  if (isDayFoldMessage(data)) return toggleDay($, data.dayFold, data.day)
  if (isRowMessage(data)) return onRowMessage($, data)
  if (isSegmentMessage(data)) return setTextSize($, data.setting, data.step)
  if (isObject(data) && typeof data.toggleType === 'string') return toggleType($, data.toggleType)
  if (isObject(data) && typeof data.color === 'string' && isColorName(data.name)) return setColor($, data.color, data.name)
  if (isObject(data) && typeof data.projectColor === 'string' && isProjectColor(data.name)) return setProjectColor($, data.projectColor, data.name)
  if (isActionMessage(data)) return onAction($, data)
  if (isNotesMessage(data)) return startEditing($, data.edit)
  if (isObject(data) && typeof data.editor === 'string' && typeof data.value === 'string') return onEditorText($, data.editor, data.value)
  if (isObject(data) && typeof data.editorDone === 'string') return onEditorDone($, data.editorDone)
  if (isObject(data) && typeof data.copyText === 'string') return copyText($, data.copyText, surface)
  if (isChoiceMessage(data)) return chooseField($, data.choose, data.value)
  if (isObject(data) && typeof data.section === 'string') return toggleSection($, data.section)
  if (isObject(data) && typeof data.projectToggle === 'string') return toggleProjectCard($, data.projectToggle)
  if (isObject(data) && data.create === 'open') return openCreate($)
  if (isObject(data) && data.create === 'submit') return createTask($, {})
  if (isObject(data) && typeof data.solid === 'string') return onSolid($, data.solid, typeof data.value === 'string' ? data.value : '')
  if (isObject(data) && data.newType === 'toggle') return updateNewType($, current => NEXT_TYPE[current])
  if (isObject(data) && data.settings === 'toggle') return toggleSettings($)
  if (isObject(data) && data.projectMenu === 'toggle') return toggleProjectMenu($)
  if (!isPickMessage(data)) return undefined
  if (data.field === 'status' && isStatus(data.pick)) return pickStatus($, data.id, data.pick)
  if (data.field === 'priority' && isPriority(data.pick)) return pickPriority($, data.id, data.pick)
  if (data.field === 'project') return pickProject($, data.pick)
  return undefined
}
