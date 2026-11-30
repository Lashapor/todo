import type { DayFolds, Project, Status, Task } from '../../types'

import { keyOf } from '../projects/keys'
import { newChatField } from '../projects/new-chat'
import { collapsedFrom, dayFoldsFrom, inOldOrder, tasksFrom } from '../tasks/model'

export const FILE_VERSION = 5
const KNOWN_FILE_VERSIONS: readonly number[] = [1, 2, 3, 4, 5]
export const OLD_FILE_VERSION = 1
export const ORDERED_FILE_VERSION = 2

export type ProjectData = { tasks: Task[]; collapsed: Status[]; nextNumber?: number; dayFolds?: DayFolds }
export type Loaded = ProjectData & { isFileUsable: boolean }
type ProjectFile = { version: number; project: { id: string; name: string; root: string | null; key?: string; instruction?: string; newChat?: unknown }; tasks: Task[]; collapsed: Status[]; nextNumber?: number; dayFolds: DayFolds }
type StoredFile = Partial<ProjectFile> & { foldedDays?: unknown; openedDays?: unknown }

export const parseFile = (text: string): ProjectFile | undefined => {
  try {
    const value = JSON.parse(text) as StoredFile
    if (typeof value !== 'object' || value === null || !Array.isArray(value.tasks)) return undefined
    if (typeof value.version !== 'number' || !KNOWN_FILE_VERSIONS.includes(value.version)) return undefined
    const project = typeof value.project === 'object' && value.project !== null ? value.project : { id: '', name: '', root: null }
    const tasks = tasksFrom(value.tasks)
    return { version: value.version, project, tasks: value.version === OLD_FILE_VERSION ? inOldOrder(tasks) : tasks, collapsed: collapsedFrom(value.collapsed), ...counterFrom(value.nextNumber), dayFolds: dayFoldsFrom(value.foldedDays, value.openedDays) }
  } catch {
    return undefined
  }
}

export const fileTextOf = (entry: Project, data: ProjectData) =>
  `${JSON.stringify(
    { version: FILE_VERSION, project: { id: entry.id, name: entry.name, root: entry.root, key: keyOf(entry), ...(typeof entry.instruction === 'string' ? { instruction: entry.instruction } : {}), ...newChatField(entry.newChat) }, nextNumber: data.nextNumber ?? 1, tasks: data.tasks, collapsed: data.collapsed, ...dayFoldFields(data.dayFolds) },
    null,
    2,
  )}\n`

const dayFoldFields = (folds: DayFolds | undefined) => ({
  ...(folds !== undefined && folds.folded.length > 0 ? { foldedDays: folds.folded } : {}),
  ...(folds !== undefined && folds.opened.length > 0 ? { openedDays: folds.opened } : {}),
})

export const counterFrom = (value: unknown) => (typeof value === 'number' && Number.isInteger(value) && value > 0 ? { nextNumber: value } : {})
