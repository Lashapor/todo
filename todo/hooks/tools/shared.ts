import type { EngineInterface } from 'claude-code'

import type { Priority, Project, Status, StatusDef, Task, TaskType } from '../../types'

import { keyOf } from '../projects/keys'
import { currentProject, knownProjects } from '../projects/registry'
import { shownStatusOf, squashed } from '../statuses/list'
import { projectNumberId, readableId } from '../tasks/ids'

export type ToolAnswer = { result: unknown } | { deny: string }
type ToolTask = { id: string; readableId: string; number: number; title: string; description: string; type: TaskType; priority: Priority; status: Status; statusName: string; parentId: string | null }

export const toolFail = (text: string): ToolAnswer => ({ deny: text })
export const toolCrash = (error: unknown): ToolAnswer => toolFail(`The ToDo tool failed: ${error instanceof Error ? error.message : String(error)}.`)
export const asModelText = (answer: ToolAnswer): { result: string } | { deny: string } =>
  'deny' in answer ? answer : { result: JSON.stringify(answer.result, null, 2) }
export const toolReply = (work: Promise<ToolAnswer>) => work.catch(toolCrash).then(asModelText)
export const toolTask = (task: Task, key: string, statuses: readonly StatusDef[], list: readonly Task[]): ToolTask => ({
  id: task.id,
  readableId: readableId(key, task, list),
  number: task.number ?? 0,
  title: task.title,
  description: task.description,
  type: task.type,
  priority: task.priority,
  status: task.status,
  statusName: shownStatusOf(statuses, task.status).name,
  parentId: task.parentId ?? null,
})

export const resolveTask = (list: readonly Task[], raw: unknown, key: string) => {
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined
  const text = String(raw).trim()
  const byId = list.find(task => task.id === text)
  if (byId !== undefined) return byId
  const lower = text.toLowerCase()
  const byReadable = list.find(task => readableId(key, task, list).toLowerCase() === lower)
  if (byReadable !== undefined) return byReadable
  const byOldNumber = list.find(task => projectNumberId(key, task)?.toLowerCase() === lower)
  if (byOldNumber !== undefined) return byOldNumber
  const bare = /^#?(\d+)$/.exec(text)
  return bare === null ? undefined : list.find(task => task.number === Number(bare[1]))
}

export const taskChoices = (list: readonly Task[], key: string) => list.map(task => `${readableId(key, task, list)} ("${task.title}")`).join(', ')

const projectChoices = (list: readonly Project[]) => list.map(entry => `"${entry.name}" (id ${entry.id})`).join(', ')

export async function findToolProject($: EngineInterface, wanted: unknown): Promise<Project | string> {
  const list = await knownProjects($)
  if (wanted === undefined || wanted === null || wanted === '') {
    const shown = await currentProject($)
    return shown ?? `No project is shown in the pane. Projects: ${projectChoices(list)}.`
  }
  if (typeof wanted !== 'string') return `project must be a project name or id. Projects: ${projectChoices(list)}.`
  const byId = list.find(entry => entry.id === wanted)
  if (byId !== undefined) return byId
  const byKey = list.filter(entry => keyOf(entry).toLowerCase() === wanted.trim().toLowerCase())
  if (byKey.length === 1 && byKey[0] !== undefined) return byKey[0]
  const key = wanted.replace(/\s+/g, ' ').trim().toLowerCase()
  const byName = list.filter(entry => entry.name.replace(/\s+/g, ' ').trim().toLowerCase() === key)
  if (byName.length === 1 && byName[0] !== undefined) return byName[0]
  if (byName.length > 1) return `More than one project is named "${wanted}": ${projectChoices(byName)}. Give the id.`
  return `No project named "${wanted}". Projects: ${projectChoices(list)}.`
}

const choiceError = (field: string, value: unknown, choices: readonly string[]) =>
  `${field} "${String(value)}" is not valid. Choose one of: ${choices.join(', ')}.`

type Picked<T> = { value: T | undefined } | { error: string }

export const pickChoice = <T extends string>(field: string, value: unknown, choices: readonly T[]): Picked<T> => {
  if (value === undefined || value === null) return { value: undefined }
  return choices.includes(value as T) ? { value: value as T } : { error: choiceError(field, value, choices) }
}

export const pickToolStatus = (value: unknown, statuses: readonly StatusDef[]): Picked<Status> => {
  if (value === undefined || value === null) return { value: undefined }
  const text = typeof value === 'string' ? value : String(value)
  const found = statuses.find(one => one.id === text) ?? statuses.find(one => squashed(one.id) === squashed(text) || squashed(one.name) === squashed(text))
  return found === undefined || squashed(text) === '' ? { error: choiceError('status', value, statuses.map(one => one.name)) } : { value: found.id }
}

export const toolStatuses = (statuses: readonly StatusDef[]) => statuses.map(one => ({ id: one.id, name: one.name }))

export const toolInput = (e: object) => {
  const { tool: _tool, tool_use_id: _id, ...rest } = e as Record<string, unknown>
  return rest
}
