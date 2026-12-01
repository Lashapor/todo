import type { EngineInterface } from 'claude-code'

import type { Task } from '../../types'

import { chatLinkOf, currentChat } from '../chat/link'
import { keyOf } from '../projects/keys'
import { statusesNow } from '../settings/store'
import { ONGOING_STATUS, TODO_STATUS } from '../statuses/list'
import { loadProjectData } from '../storage/project-data'
import { serially } from '../storage/serially'
import { PRIORITY_ORDER, TYPE_ORDER } from '../tasks/model'
import { mutateEntry, statusPatch, toFrontOnNewStatus } from '../tasks/mutate'
import { isTopLevel } from '../tasks/subtasks'
import { singleLine } from '../util'
import { findToolProject, pickChoice, pickToolStatus, resolveTask, taskChoices, toolFail, toolStatuses, toolTask } from './shared'
import type { ToolAnswer } from './shared'

export async function toolTasks($: EngineInterface, input: Record<string, unknown>): Promise<ToolAnswer> {
  const entry = await findToolProject($, input.project)
  if (typeof entry === 'string') return toolFail(entry)
  const loaded = await serially(() => loadProjectData($, entry))
  const statuses = await statusesNow($)
  return { result: { project: { id: entry.id, name: entry.name, key: keyOf(entry) }, statuses: toolStatuses(statuses), tasks: loaded.tasks.map(task => toolTask(task, keyOf(entry), statuses, loaded.tasks)) } }
}

export async function toolAdd($: EngineInterface, input: Record<string, unknown>): Promise<ToolAnswer> {
  const entry = await findToolProject($, input.project)
  if (typeof entry === 'string') return toolFail(entry)
  const title = typeof input.title === 'string' ? singleLine(input.title).trim() : ''
  if (title === '') return toolFail('title is required and cannot be empty.')
  if (input.description !== undefined && typeof input.description !== 'string') return toolFail('description must be text.')
  const statuses = await statusesNow($)
  const type = pickChoice('type', input.type, TYPE_ORDER)
  const priority = pickChoice('priority', input.priority, PRIORITY_ORDER)
  const status = pickToolStatus(input.status, statuses)
  if ('error' in type) return toolFail(type.error)
  if ('error' in priority) return toolFail(priority.error)
  if ('error' in status) return toolFail(status.error)
  const createdAt = await $.clock.now()
  const outcome = await mutateEntry<Task>($, entry, data => {
    const parentId = input.parentId
    let parent: Task | undefined
    if (parentId !== undefined && parentId !== null) {
      parent = resolveTask(data.tasks, parentId, keyOf(entry))
      if (parent === undefined) return `No task "${String(parentId)}" in "${entry.name}". Use a task ID from todo_tasks: ${taskChoices(data.tasks, keyOf(entry)) || 'this project has no tasks'}.`
      if (!isTopLevel(data.tasks, parent)) return `Task "${parent.title}" is itself a subtask; a subtask cannot have subtasks.`
    }
    const task: Task = {
      id: `${createdAt}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      description: typeof input.description === 'string' ? input.description : '',
      status: status.value ?? TODO_STATUS,
      priority: priority.value ?? 'medium',
      type: type.value ?? 'feature',
      createdAt,
      ...(parent === undefined ? {} : { parentId: parent.id }),
    }
    return { data: { tasks: [task, ...data.tasks], collapsed: data.collapsed }, value: task }
  })
  if (typeof outcome === 'string') return toolFail(outcome)
  const after = await serially(() => loadProjectData($, entry))
  return { result: { project: { id: entry.id, name: entry.name }, task: toolTask(outcome, keyOf(entry), statuses, after.tasks) } }
}

export async function toolUpdate($: EngineInterface, input: Record<string, unknown>): Promise<ToolAnswer> {
  const link = await currentChat($).catch(() => undefined)
  const entry = await findToolProject($, input.project)
  if (typeof entry === 'string') return toolFail(entry)
  if ((typeof input.taskId !== 'string' && typeof input.taskId !== 'number') || input.taskId === '') return toolFail('taskId is required. Task ids come from todo_tasks.')
  const taskId = String(input.taskId)
  const statuses = await statusesNow($)
  const type = pickChoice('type', input.type, TYPE_ORDER)
  const priority = pickChoice('priority', input.priority, PRIORITY_ORDER)
  const status = pickToolStatus(input.status, statuses)
  if ('error' in type) return toolFail(type.error)
  if ('error' in priority) return toolFail(priority.error)
  if ('error' in status) return toolFail(status.error)
  if (input.title !== undefined && (typeof input.title !== 'string' || singleLine(input.title).trim() === '')) return toolFail('title cannot be empty.')
  if (input.description !== undefined && typeof input.description !== 'string') return toolFail('description must be text.')
  const fields = ['title', 'description', 'type', 'priority', 'status'].filter(field => input[field] !== undefined)
  if (fields.length === 0) return toolFail('Give at least one of: title, description, type, priority, status.')
  const updatedAt = await $.clock.now()
  const outcome = await mutateEntry<Task>($, entry, data => {
    const current = resolveTask(data.tasks, taskId, keyOf(entry))
    if (current === undefined) {
      const ids = taskChoices(data.tasks, keyOf(entry))
      return `No task "${taskId}" in "${entry.name}". Task ids come from todo_tasks${ids === '' ? '; this project has no tasks.' : `: ${ids}.`}`
    }
    const currentId = current.id
    const patch: Partial<Task> = {
      ...(typeof input.title === 'string' ? { title: singleLine(input.title).trim() } : {}),
      ...(typeof input.description === 'string' ? { description: input.description } : {}),
      ...(type.value === undefined ? {} : { type: type.value }),
      ...(priority.value === undefined ? {} : { priority: priority.value }),
      ...(status.value === undefined || status.value === current.status ? {} : statusPatch(current, status.value)),
      ...(link !== undefined && (chatLinkOf(current.chat) === undefined || (status.value === ONGOING_STATUS && current.status !== ONGOING_STATUS)) ? { chat: link } : {}),
    }
    const changed = data.tasks.map(task => (task.id === currentId ? { ...task, ...patch, id: task.id, updatedAt } : task))
    const tasks = toFrontOnNewStatus(data.tasks, changed, currentId)
    const value = tasks.find(task => task.id === currentId) ?? current
    return { data: { tasks, collapsed: data.collapsed }, value }
  })
  if (typeof outcome === 'string') return toolFail(outcome)
  const after = await serially(() => loadProjectData($, entry))
  return { result: { project: { id: entry.id, name: entry.name }, task: toolTask(outcome, keyOf(entry), statuses, after.tasks) } }
}
