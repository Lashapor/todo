import type { EngineInterface } from 'claude-code'

import type { Status, Task } from '../../types'

import {
  readCollapsed,
  readEditingIds,
  readMenu,
  readOpenIds,
  readPendingTaskDelete,
  readSelectedIds,
  readTasks,
  updateCollapsed,
  updateEditingIds,
  updateMenu,
  updateOpenIds,
  updatePendingTaskDelete,
  updateSelectedIds,
  updateTasks,
} from '../state'
import { sameJson } from '../util'

async function pruneUi($: EngineInterface, list: readonly Task[]) {
  const ids = new Set(list.map(task => task.id))
  const keep = (current: readonly string[]) => current.filter(id => ids.has(id))
  const open = await readOpenIds($)
  if (keep(open).length !== open.length) await updateOpenIds($, keep)
  const editing = await readEditingIds($)
  if (keep(editing).length !== editing.length) await updateEditingIds($, keep)
  const selected = await readSelectedIds($)
  if (keep(selected).length !== selected.length) await updateSelectedIds($, keep)
  const current = await readMenu($)
  if (current !== null && current.kind !== 'project' && !ids.has(current.taskId)) await updateMenu($, () => null)
  const pending = await readPendingTaskDelete($)
  if (pending !== null && !pending.ids.some(id => ids.has(id))) await updatePendingTaskDelete($, () => null)
}

export async function showTasks($: EngineInterface, list: Task[]) {
  if (!sameJson(await readTasks($), list)) await updateTasks($, () => list)
  await pruneUi($, list)
}

export async function showCollapsed($: EngineInterface, list: Status[]) {
  if (!sameJson(await readCollapsed($), list)) await updateCollapsed($, () => list)
}
