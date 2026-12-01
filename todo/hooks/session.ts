import type { EngineInterface } from 'claude-code'

import { debugKey } from './drag/debug-log'
import { isDragLive } from './drag/live'
import { loadProject } from './projects/active'
import { settleInstructions } from './projects/instruction'
import { activeKey, currentProject, dismissedKey, ensureRegistry, readRegistry, rootedProject } from './projects/registry'
import { hasStatusList, settingsFrom } from './settings/model'
import { showSettings, storedSettings } from './settings/store'
import {
  PANE,
  PANE_TITLE,
  readPaneClosed,
  readPaneSeen,
  readProjects,
  readSessionRoot,
  updateDraftProject,
  updateDragTracing,
  updatePaneClosed,
  updatePaneSeen,
  updateProjects,
  updateSessionRoot,
  updateSettings,
} from './state'
import { homeFolder } from './storage/paths'
import { pollProjectData } from './storage/project-data'
import { serially } from './storage/serially'
import { settleAll } from './tasks/fields'
import { settleSearch } from './tasks/search'
import { showCollapsed, showDayFolds, showTasks } from './tasks/shown'
import { sameJson } from './util'

export const SYNC_MS = 2000

export async function initialize($: EngineInterface, root: string) {
  await settleSearch($)
  await updateSessionRoot($, () => root)
  const list = await ensureRegistry($, root)
  const storedSettings = await $.store.get('settings')
  const isTracing = (await $.store.get(debugKey)) === true
  await updateDragTracing($, () => isTracing)
  const known = settingsFrom(storedSettings)
  await updateSettings($, () => known)
  if (!hasStatusList(storedSettings)) await $.store.set('settings', known)
  const remembered = await $.store.get(activeKey(root))
  const own = list.find(one => one.root === root)
  const isDismissed = root !== '' && (await $.store.get(dismissedKey(root))) === true
  const draft = own === undefined && root !== '' && !isDismissed ? rootedProject(root, await homeFolder($), list) : null
  await updateDraftProject($, () => draft)
  const entry = list.find(one => one.id === remembered) ?? own ?? draft ?? list[0]
  if (entry !== undefined) await loadProject($, entry)
}

async function isPaneGone($: EngineInterface) {
  let isUp: boolean
  try {
    isUp = (await $.ui.panes()).some(pane => pane.id === PANE)
  } catch {
    return false
  }
  if (isUp) {
    if (!(await readPaneSeen($))) await updatePaneSeen($, () => true)
    return false
  }
  return readPaneSeen($)
}

export async function markPaneClosed($: EngineInterface) {
  await settleInstructions($)
  await settleSearch($)
  await settleAll($)
  await updatePaneClosed($, () => true)
  await updatePaneSeen($, () => false)
}

export async function refresh($: EngineInterface) {
  if (!isDragLive()) await showSettings($, await storedSettings($))
  if (await readPaneClosed($)) return
  if (await isPaneGone($)) {
    await markPaneClosed($)
    return
  }
  const root = await $.session.root()
  if (root !== (await readSessionRoot($))) {
    await initialize($, root)
    return
  }
  await serially(async () => {
    const list = await readRegistry($)
    if (list.length > 0 && !sameJson(await readProjects($), list)) await updateProjects($, () => list)
    const entry = await currentProject($)
    if (entry === undefined || isDragLive()) return
    const polled = await pollProjectData($, entry)
    if (polled === undefined) return
    await showTasks($, polled.tasks)
    await showCollapsed($, polled.collapsed)
    await showDayFolds($, polled.dayFolds)
  })
}

export async function settleFields($: EngineInterface) {
  await settleInstructions($)
  await settleSearch($)
  return settleAll($)
}

export function openPane($: EngineInterface) {
  return $.ui.open({ id: PANE, title: PANE_TITLE })
}
