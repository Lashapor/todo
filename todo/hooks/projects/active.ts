import type { EngineInterface } from 'claude-code'

import type { Project } from '../../types'

import {
  closeMenu,
  readDraftProject,
  readProjects,
  readSessionRoot,
  updateActiveId,
  updateCollapsed,
  updateEditingIds,
  updateMenu,
  updateOpenIds,
  updateSelectedIds,
} from '../state'
import { loadProjectData } from '../storage/project-data'
import { serially } from '../storage/serially'
import { settleAll } from '../tasks/fields'
import { showTasks } from '../tasks/shown'
import { activeKey } from './registry'

export async function loadProject($: EngineInterface, entry: Project) {
  await settleAll($)
  return serially(async () => {
    await updateActiveId($, () => entry.id)
    const loaded = await loadProjectData($, entry)
    await updateCollapsed($, () => loaded.collapsed)
    await updateOpenIds($, () => [])
    await updateEditingIds($, () => [])
    await updateSelectedIds($, () => [])
    await updateMenu($, () => null)
    await showTasks($, loaded.tasks)
  })
}

export async function pickProject($: EngineInterface, id: string) {
  await closeMenu($)
  const draft = await readDraftProject($)
  const entry = (await readProjects($)).find(one => one.id === id) ?? (draft?.id === id ? draft : undefined)
  if (entry === undefined) return
  await $.store.set(activeKey(await readSessionRoot($)), entry.id)
  await loadProject($, entry)
}
