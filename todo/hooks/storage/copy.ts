import type { EngineInterface } from 'claude-code'

import type { Project } from '../../types'

import { collapsedFrom, dayFoldsFrom, inOldOrder, tasksFrom } from '../tasks/model'
import { counterFrom, FILE_VERSION, ORDERED_FILE_VERSION } from './file-format'
import type { ProjectData } from './file-format'

export const copyTasksKey = (entry: Project) => (entry.root !== null ? `project:${entry.root}` : `project:custom:${entry.id}`)
export const copyCollapsedKey = (entry: Project) => (entry.root !== null ? `collapsed:${entry.root}` : `collapsed:custom:${entry.id}`)

export const copyDayFoldsKey = (entry: Project) => `days:${copyTasksKey(entry)}`

export const copyOrderKey = (entry: Project) => `order:${copyTasksKey(entry)}`

const copyCounterKey = (entry: Project) => `next:${copyTasksKey(entry)}`

export async function readCopy($: EngineInterface, entry: Project): Promise<ProjectData> {
  const tasks = tasksFrom(await $.store.get(copyTasksKey(entry)))
  const marker = await $.store.get(copyOrderKey(entry))
  const isOrdered = typeof marker === 'number' && marker >= ORDERED_FILE_VERSION && marker <= FILE_VERSION
  const days = await $.store.get(copyDayFoldsKey(entry))
  const stored = typeof days === 'object' && days !== null ? (days as { folded?: unknown; opened?: unknown }) : {}
  return {
    tasks: isOrdered ? tasks : inOldOrder(tasks),
    collapsed: collapsedFrom(await $.store.get(copyCollapsedKey(entry))),
    ...counterFrom(await $.store.get(copyCounterKey(entry))),
    dayFolds: dayFoldsFrom(stored.folded, stored.opened),
  }
}

export async function writeCopy($: EngineInterface, entry: Project, data: ProjectData) {
  await $.store.set(copyTasksKey(entry), data.tasks)
  await $.store.set(copyCollapsedKey(entry), data.collapsed)
  await $.store.set(copyOrderKey(entry), FILE_VERSION)
  if (data.nextNumber !== undefined) await $.store.set(copyCounterKey(entry), data.nextNumber)
  if (data.dayFolds !== undefined) await $.store.set(copyDayFoldsKey(entry), data.dayFolds)
}

export async function legacyRoots($: EngineInterface) {
  const roots: string[] = []
  for (const key of await $.store.keys()) {
    if (key.startsWith('project:/') && tasksFrom(await $.store.get(key)).length > 0) roots.push(key.slice('project:'.length))
  }
  return roots
}
