import type { EngineInterface } from 'claude-code'

import type { DayFolds, Status, Task } from '../../types'

import { settingsFrom } from '../settings/model'
import {
  readActiveFilters,
  readCalendar,
  readCollapsed,
  readDayFolds,
  readEditingIds,
  readMenu,
  readOpenIds,
  readPendingTaskDelete,
  readSelectedIds,
  readSettings,
  readTasks,
  updateCalendar,
  setActiveFilter,
  updateCollapsed,
  updateDayFolds,
  updateEditingIds,
  updateMenu,
  updateOpenIds,
  updatePendingTaskDelete,
  updateSelectedIds,
  updateTasks,
} from '../state'
import { sameJson } from '../util'
import { activeFilter, effectiveFilter, groupMembers, matchesFilter } from './group-filter'
import { withSubtasks } from './subtasks'

async function pruneUi($: EngineInterface, list: readonly Task[]) {
  const settings = settingsFrom(await readSettings($))
  const statuses = settings.statuses
  const hidden: string[] = []
  for (const [status, filter] of Object.entries(await readActiveFilters($))) {
    const members = groupMembers(list, statuses, status)
    const kept = effectiveFilter(filter, members)
    if (!sameJson(kept, filter)) await setActiveFilter($, status, kept)
    const shown = activeFilter(kept, members, settings.showPriorities === true)
    hidden.push(...members.filter(task => !matchesFilter(task, shown)).map(task => task.id))
  }
  const ids = new Set(list.map(task => task.id))
  const shut = withSubtasks(list, hidden)
  const keep = (current: readonly string[]) => current.filter(id => ids.has(id))
  const keepShown = (current: readonly string[]) => current.filter(id => ids.has(id) && !shut.has(id))
  const open = await readOpenIds($)
  if (keepShown(open).length !== open.length) await updateOpenIds($, keepShown)
  const editing = await readEditingIds($)
  if (keepShown(editing).length !== editing.length) await updateEditingIds($, keepShown)
  const selected = await readSelectedIds($)
  if (keep(selected).length !== selected.length) await updateSelectedIds($, keep)
  const current = await readMenu($)
  if (current !== null && current.kind !== 'project' && (!ids.has(current.taskId) || shut.has(current.taskId))) await updateMenu($, () => null)
  const pending = await readPendingTaskDelete($)
  if (pending !== null && !pending.ids.some(id => ids.has(id))) await updatePendingTaskDelete($, () => null)
  const calendar = await readCalendar($)
  if (calendar !== null && (!ids.has(calendar.taskId) || shut.has(calendar.taskId))) await updateCalendar($, () => null)
}

export async function showTasks($: EngineInterface, list: Task[]) {
  if (!sameJson(await readTasks($), list)) await updateTasks($, () => list)
  await pruneUi($, list)
}

export async function showDayFolds($: EngineInterface, folds: DayFolds | undefined) {
  const shown = folds ?? { folded: [], opened: [] }
  if (!sameJson(await readDayFolds($), shown)) await updateDayFolds($, () => shown)
}

export async function showCollapsed($: EngineInterface, list: Status[]) {
  if (!sameJson(await readCollapsed($), list)) await updateCollapsed($, () => list)
}
