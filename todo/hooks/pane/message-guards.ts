import type {
  ActionMessage,
  CalendarDayMessage,
  CalendarStepMessage,
  DayFoldMessage,
  GroupFilterMessage,
  ChatMessage,
  ChoiceField,
  DragMessage,
  DragTargetMessage,
  GroupMessage,
  NotesMessage,
  PickMessage,
  RowMessage,
  RowTarget,
  SegmentMessage,
} from '../../types'

import { isSettingField, isStep } from '../settings/model'
import { isStatus } from '../statuses/list'
import { isObject } from '../util'

const ROW_TARGETS: readonly RowTarget[] = ['done', 'select', 'toggle', 'priority', 'status', 'subtasks', 'chat']

export const isRowMessage = (value: unknown): value is RowMessage =>
  isObject(value) && typeof value.id === 'string' && ROW_TARGETS.includes(value.target as RowTarget)

export const isDragTargetMessage = (value: unknown): value is DragTargetMessage =>
  isObject(value) &&
  typeof value.dragTarget === 'string' &&
  typeof value.offset === 'number' &&
  (value.grip === undefined || typeof value.grip === 'number') &&
  (value.phase === 'press' || value.phase === 'move')

export const isUnderlayPoll = (value: unknown) => isObject(value) && value.underlay === 'poll'

export const isChatMessage = (value: unknown): value is ChatMessage =>
  isObject(value) && typeof value.id === 'string' && (value.chat === 'new' || value.chat === 'here')

export const isDragMessage = (value: unknown): value is DragMessage =>
  isObject(value) &&
  typeof value.drag === 'string' &&
  typeof value.offset === 'number' &&
  (value.grip === undefined || typeof value.grip === 'number') &&
  Array.isArray(value.trace) &&
  (value.phase === 'drop' || value.phase === 'cancel')

export const isChoiceMessage = (value: unknown): value is { choose: ChoiceField; value: string } =>
  isObject(value) && typeof value.value === 'string' && (value.choose === 'status' || value.choose === 'priority' || value.choose === 'type')

export const isGroupMessage = (value: unknown): value is GroupMessage => isObject(value) && isStatus(value.group)

export const isPickMessage = (value: unknown): value is PickMessage =>
  isObject(value) &&
  typeof value.id === 'string' &&
  typeof value.pick === 'string' &&
  (value.field === 'status' || value.field === 'priority' || value.field === 'project')

export const isSegmentMessage = (value: unknown): value is SegmentMessage => isObject(value) && isSettingField(value.setting) && isStep(value.step)

export const isActionMessage = (value: unknown): value is ActionMessage =>
  isObject(value) && typeof value.value === 'string' && (value.action === 'delete' || value.action === 'remove' || value.action === 'edit' || value.action === 'deleteSelected' || value.action === 'clearSearch' || value.action === 'addSubtask' || value.action === 'toggleIds' || value.action === 'instructionInfo' || value.action === 'resetInstruction' || value.action === 'chatPlace' || value.action === 'groupByDate' || value.action === 'groupAllByDate' || value.action === 'togglePriorities' || value.action === 'openChat')

export const isCalendarStepMessage = (value: unknown): value is CalendarStepMessage =>
  isObject(value) && typeof value.calendar === 'string' && (value.step === 'toggle' || value.step === 'previous' || value.step === 'next')

export const isCalendarDayMessage = (value: unknown): value is CalendarDayMessage => isObject(value) && typeof value.calendar === 'string' && typeof value.day === 'string'

export const isDayFoldMessage = (value: unknown): value is DayFoldMessage => isObject(value) && typeof value.dayFold === 'string' && typeof value.day === 'string'

export const isGroupFilterMessage = (value: unknown): value is GroupFilterMessage =>
  isObject(value) && typeof value.groupFilter === 'string' && typeof value.value === 'string' && (value.kind === 'type' || value.kind === 'priority' || value.kind === 'clear')

export const isNotesMessage = (value: unknown): value is NotesMessage => isObject(value) && typeof value.edit === 'string'
