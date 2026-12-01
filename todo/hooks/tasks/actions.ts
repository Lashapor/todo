import type { EngineInterface } from 'claude-code'

import type { FilterKind, Priority, Status } from '../../types'

import { showsPrioritiesNow, statusesNow } from '../settings/store'
import {
  closeCalendar,
  closeMenu,
  PANE,
  readActiveFilters,
  readCollapsed,
  readDayFolds,
  readMenu,
  readOpenIds,
  readPendingTaskDelete,
  readTasks,
  setActiveFilter,
  updateEditingIds,
  updateOpenIds,
  updatePendingTaskDelete,
  updateSelectedIds,
  updateShortcutIds,
} from '../state'
import { isDone, isKnownStatus, shownStatusOf } from '../statuses/list'
import { toggleId } from '../util'
import { isDayFolded, liveDayFolds, NO_DAY_FOLDS, tasksOnDay, toggledDayFolds } from './day-folds'
import { activeFilter, effectiveFilter, groupMembers, isFiltering, matchesFilter, NO_FILTER, toggledFilter } from './group-filter'
import { settleClosed, settleTask } from './fields'
import { NEXT_TYPE } from './model'
import { finishPatch, mutateProject, mutateTasks, patchTask, statusPatch } from './mutate'
import { withSubtasks } from './subtasks'

export function toggleFinished($: EngineInterface, id: string) {
  return patchTask($, id, current => finishPatch(current, !isDone(current.status)))
}

export function toggleType($: EngineInterface, id: string) {
  return patchTask($, id, current => ({ type: NEXT_TYPE[current.type] }))
}

export async function pickStatus($: EngineInterface, id: string, status: Status) {
  await closeMenu($)
  if (!isKnownStatus(await statusesNow($), status)) return
  await patchTask($, id, current => statusPatch(current, status))
}

export async function pickPriority($: EngineInterface, id: string, priority: Priority) {
  await closeMenu($)
  await patchTask($, id, () => ({ priority }))
}

async function closeTasksIn($: EngineInterface, status: Status) {
  const statuses = await statusesNow($)
  return closeTasks($, new Set((await readTasks($)).filter(task => shownStatusOf(statuses, task.status).id === status).map(task => task.id)))
}

async function closeTasks($: EngineInterface, inGroup: ReadonlySet<string>) {
  const keep = (ids: readonly string[]) => ids.filter(id => !inGroup.has(id))
  await closeCalendar($)
  await updateOpenIds($, keep)
  await updateEditingIds($, keep)
  await settleClosed($)
  const current = await readMenu($)
  if (current !== null && current.kind !== 'project' && inGroup.has(current.taskId)) await closeMenu($)
}

export async function toggleGroup($: EngineInterface, status: Status) {
  if (!(await readCollapsed($)).includes(status)) await closeTasksIn($, status)
  await mutateProject($, data => ({
    ...data,
    collapsed: data.collapsed.includes(status) ? data.collapsed.filter(one => one !== status) : [...data.collapsed, status],
  }))
}

export async function toggleGroupFilter($: EngineInterface, status: Status, kind: FilterKind, value: string) {
  const statuses = await statusesNow($)
  const list = await readTasks($)
  const members = groupMembers(list, statuses, status)
  const next = effectiveFilter(toggledFilter(effectiveFilter((await readActiveFilters($))[status], members), kind, value), members)
  await setActiveFilter($, status, next)
  const shown = activeFilter(next, members, await showsPrioritiesNow($))
  await closeTasks($, withSubtasks(list, members.filter(task => !matchesFilter(task, shown)).map(task => task.id)))
  if (isFiltering(shown) && (await readCollapsed($)).includes(status)) await mutateProject($, data => ({ ...data, collapsed: data.collapsed.filter(one => one !== status) }))
}

export function clearGroupFilter($: EngineInterface, status: Status) {
  return setActiveFilter($, status, NO_FILTER)
}

export async function toggleDay($: EngineInterface, status: Status, day: string) {
  const statuses = await statusesNow($)
  if (!isDayFolded(await readDayFolds($), status, day)) {
    const list = await readTasks($)
    await closeTasks($, withSubtasks(list, tasksOnDay(list, statuses, status, day)))
  }
  await mutateProject($, data => ({ ...data, dayFolds: liveDayFolds(toggledDayFolds(data.dayFolds ?? NO_DAY_FOLDS, status, day), data.tasks, statuses) }))
}

export async function openTask($: EngineInterface, id: string) {
  await closeMenu($)
  await closeCalendar($)
  const isOpen = (await readOpenIds($)).includes(id)
  if (isOpen) {
    await updateOpenIds($, ids => ids.filter(one => one !== id))
    await updateEditingIds($, ids => ids.filter(one => one !== id))
    await settleTask($, id)
    return
  }
  const task = (await readTasks($)).find(one => one.id === id)
  if (task !== undefined && task.description.trim() === '') await updateEditingIds($, ids => (ids.includes(id) ? ids : [...ids, id]))
  await updateOpenIds($, ids => [...ids, id])
}

export async function askTaskDelete($: EngineInterface, ids: readonly string[], from: 'bulk' | 'task') {
  await closeMenu($)
  await updatePendingTaskDelete($, () => (ids.length === 0 ? null : { ids: [...ids], from }))
}

export async function confirmTaskDelete($: EngineInterface) {
  const pending = await readPendingTaskDelete($)
  await updatePendingTaskDelete($, () => null)
  if (pending === null) return
  const doomed = withSubtasks(await readTasks($), pending.ids)
  await mutateTasks($, all => all.filter(task => !doomed.has(task.id)))
  await updateSelectedIds($, ids => ids.filter(id => !doomed.has(id)))
  $.ui.toast(doomed.size === 1 ? 'Task deleted' : `${doomed.size} tasks deleted`)
}

export async function startEditing($: EngineInterface, id: string) {
  await closeMenu($)
  await updateEditingIds($, ids => (ids.includes(id) ? ids : [...ids, id]))
  void $.ui.focus({ requestId: PANE, key: `description-${id}` }).catch(() => undefined)
}

export async function togglePlain($: EngineInterface, id: string) {
  await settleTask($, id)
  await updateShortcutIds($, ids => toggleId(ids, id))
}
