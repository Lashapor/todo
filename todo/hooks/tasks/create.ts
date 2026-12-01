import type { EngineInterface } from 'claude-code'

import type { ChoiceField, CreateDraft, Task } from '../../types'

import { showsPrioritiesNow, statusesNow } from '../settings/store'
import {
  clearProjectError,
  closeMenu,
  CREATE_ERROR_KEY,
  entryKey,
  PANE,
  readActiveFilters,
  readCreateDraft,
  readEntryRound,
  readNewType,
  readTasks,
  setActiveFilter,
  setProjectError,
  updateCreateDraft,
  updateEntryRound,
  updateNewType,
} from '../state'
import { isKnownStatus, TODO_STATUS } from '../statuses/list'
import { singleLine } from '../util'
import { forgetCreateFields } from './fields'
import { isPriority, isTaskType } from './model'
import { activeFilter, groupMembers, isFiltering, matchesFilter, NO_FILTER } from './group-filter'
import { mutateProject } from './mutate'
import { settleSearch } from './search'
import { isTopLevel } from './subtasks'

export async function openCreate($: EngineInterface, parentId?: string) {
  await closeMenu($)
  await settleSearch($)
  const type = await readNewType($)
  const fresh: CreateDraft = { title: '', description: '', status: 'todo', priority: 'medium', type }
  await updateCreateDraft($, current => {
    const base = current ?? fresh
    if (parentId !== undefined) return { ...base, parentId }
    const { parentId: _, ...rest } = base
    return current === null ? rest : base
  })
  const round = await readEntryRound($)
  void $.ui.focus({ requestId: PANE, key: entryKey(round) }).catch(() => undefined)
}

export async function closeCreate($: EngineInterface) {
  await updateCreateDraft($, () => null)
  await forgetCreateFields($)
  await clearProjectError($, CREATE_ERROR_KEY)
}

export function patchCreate($: EngineInterface, patch: Partial<CreateDraft>) {
  return updateCreateDraft($, current => (current === null ? null : { ...current, ...patch }))
}

export async function chooseField($: EngineInterface, field: ChoiceField, value: string) {
  if (field === 'status') return isKnownStatus(await statusesNow($), value) ? patchCreate($, { status: value }) : undefined
  if (field === 'priority' && isPriority(value)) return patchCreate($, { priority: value })
  if (field === 'type' && isTaskType(value)) return patchCreate($, { type: value })
  return undefined
}

export async function createTask($: EngineInterface, patch: Partial<CreateDraft>) {
  const current = await readCreateDraft($)
  if (current === null) return
  const form = { ...current, ...patch }
  const title = singleLine(form.title).trim()
  if (title === '') {
    await updateCreateDraft($, () => form)
    await setProjectError($, CREATE_ERROR_KEY, 'Add a title to create the task.')
    return
  }
  const createdAt = await $.clock.now()
  const all = await readTasks($)
  const parent = form.parentId === undefined ? undefined : all.find(one => one.id === form.parentId && isTopLevel(all, one))
  const status = isKnownStatus(await statusesNow($), form.status) ? form.status : TODO_STATUS
  const task: Task = {
    id: `${createdAt}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    description: form.description,
    status,
    priority: form.priority,
    type: form.type,
    createdAt,
    ...(parent === undefined ? {} : { parentId: parent.id }),
  }
  await mutateProject($, data => ({ tasks: [task, ...data.tasks], collapsed: data.collapsed.filter(one => one !== status) }))
  if (parent === undefined) {
    const filter = activeFilter((await readActiveFilters($))[status], groupMembers(await readTasks($), await statusesNow($), status), await showsPrioritiesNow($))
    if (isFiltering(filter) && !matchesFilter(task, filter)) await setActiveFilter($, status, NO_FILTER)
  }
  await updateNewType($, () => form.type)
  await closeCreate($)
  await updateEntryRound($, round => round + 1)
}
