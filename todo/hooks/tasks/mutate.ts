import type { EngineInterface } from 'claude-code'

import type { Project, Status, Task } from '../../types'

import { currentProject, defaultOf, ensureRegistry, registerDraft } from '../projects/registry'
import { readDraftProject, readSessionRoot, updateActiveId } from '../state'
import { DONE_STATUS, isDone, TODO_STATUS } from '../statuses/list'
import type { ProjectData } from '../storage/file-format'
import { loadProjectData, saveProjectData } from '../storage/project-data'
import { serially } from '../storage/serially'
import { isObject } from '../util'
import { numbered } from './ids'
import { showCollapsed, showDayFolds, showTasks } from './shown'

async function projectToChange($: EngineInterface) {
  const shown = await currentProject($)
  if (shown !== undefined) return shown
  const list = await ensureRegistry($, await readSessionRoot($))
  const fallback = defaultOf(list) ?? list[0]
  if (fallback !== undefined) await updateActiveId($, () => fallback.id)
  return fallback
}

export function mutateProject($: EngineInterface, change: (data: ProjectData) => ProjectData) {
  return serially(async () => {
    const entry = await projectToChange($)
    if (entry === undefined) return
    const loaded = await loadProjectData($, entry)
    const next = numbered({ nextNumber: loaded.nextNumber, dayFolds: loaded.dayFolds, ...change({ tasks: loaded.tasks, collapsed: loaded.collapsed, nextNumber: loaded.nextNumber, ...(loaded.dayFolds === undefined ? {} : { dayFolds: loaded.dayFolds }) }) })
    if (next.tasks.length > 0) await registerDraft($, entry)
    const isDraft = (await readDraftProject($))?.id === entry.id
    if (!isDraft) await saveProjectData($, entry, next, loaded.isFileUsable)
    await showTasks($, next.tasks)
    await showCollapsed($, next.collapsed)
    await showDayFolds($, next.dayFolds)
  })
}

export function mutateTasks($: EngineInterface, change: (list: Task[]) => Task[]) {
  return mutateProject($, data => ({ ...data, tasks: change(data.tasks) }))
}

export const toFrontOnNewStatus = (before: readonly Task[], after: Task[], id: string) => {
  const was = before.find(task => task.id === id)
  const now = after.find(task => task.id === id)
  if (was === undefined || now === undefined || was.status === now.status) return after
  return [now, ...after.filter(task => task.id !== id)]
}

export async function patchTask($: EngineInterface, id: string, patch: (task: Task) => Partial<Task>) {
  const updatedAt = await $.clock.now()
  await mutateTasks($, list =>
    toFrontOnNewStatus(
      list,
      list.map(task => (task.id === id ? { ...task, ...patch(task), id: task.id, updatedAt } : task)),
      id,
    ),
  )
}

export const finishPatch = (task: Task, isFinished: boolean): Partial<Task> => {
  if (isFinished) {
    return {
      status: DONE_STATUS,
      statusBeforeFinish: isDone(task.status) ? task.statusBeforeFinish : task.status,
    }
  }
  return { status: task.statusBeforeFinish ?? TODO_STATUS, statusBeforeFinish: undefined }
}

export const statusPatch = (task: Task, status: Status): Partial<Task> =>
  isDone(status) ? finishPatch(task, true) : { status, statusBeforeFinish: undefined }

export function mutateEntry<T,>($: EngineInterface, entry: Project, change: (data: ProjectData) => { data: ProjectData; value: T } | string) {
  return serially(async (): Promise<T | string> => {
    const loaded = await loadProjectData($, entry)
    const changed = change({ tasks: loaded.tasks, collapsed: loaded.collapsed, nextNumber: loaded.nextNumber })
    if (typeof changed === 'string') return changed
    const data = numbered({ nextNumber: loaded.nextNumber, dayFolds: loaded.dayFolds, ...changed.data })
    const found = isObject(changed.value) && typeof (changed.value as { id?: unknown }).id === 'string' ? data.tasks.find(task => task.id === (changed.value as { id: string }).id) : undefined
    const outcome = { data, value: (found ?? changed.value) as T }
    if (outcome.data.tasks.length > 0) await registerDraft($, entry)
    const isDraft = (await readDraftProject($))?.id === entry.id
    if (!isDraft) await saveProjectData($, entry, outcome.data, loaded.isFileUsable)
    if ((await currentProject($))?.id === entry.id) {
      await showTasks($, outcome.data.tasks)
      await showCollapsed($, outcome.data.collapsed)
      await showDayFolds($, outcome.data.dayFolds)
    }
    return outcome.value
  })
}
