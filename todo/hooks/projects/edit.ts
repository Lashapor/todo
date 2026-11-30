import type { EngineInterface } from 'claude-code'

import type { ColorName } from '../../types'

import { clearProjectError, forgetDraft, readActiveId, readPathDrafts, readProjectErrors, setProjectError, updateFieldRound } from '../state'
import { fileExists, readProjectFile, writeProjectFile } from '../storage/files'
import { expandHome, homeFolder } from '../storage/paths'
import { adoptProjectFile } from '../storage/project-data'
import { serially } from '../storage/serially'
import { singleLine } from '../util'
import { loadProject } from './active'
import { cleanKey, holderOf, sameName, takenMessage } from './keys'
import { findProject, shownProjects, storeEntry } from './registry'

async function setProjectKey($: EngineInterface, id: string, raw: string) {
  const { list, entry, isDraft } = await findProject($, id)
  if (entry === undefined) return
  const key = cleanKey(raw, entry.name)
  if (key !== entry.key) await storeEntry($, list, { ...entry, key }, isDraft)
}

export async function changePath($: EngineInterface, id: string, text: string) {
  const path = expandHome(singleLine(text).trim(), await homeFolder($))
  const { list, entry, isDraft } = await findProject($, id)
  if (entry === undefined || path === entry.file) return
  if (!path.startsWith('/')) {
    $.ui.toast('Use a full path, starting with / or ~/')
    return
  }
  const outcome = await serially(() => adoptProjectFile($, entry, path))
  if (outcome === 'failed') {
    $.ui.toast(`Could not use the task file ${path}`)
    return
  }
  const moved = { ...entry, file: path }
  await storeEntry($, list, moved, isDraft)
  await forgetDraft($, `path:${id}`)
  await updateFieldRound($, round => round + 1)
  $.ui.toast(outcome === 'loaded' ? `Loaded the tasks in ${path}` : `Tasks now saved to ${path}`)
  if (id === (await readActiveId($))) await loadProject($, moved)
}

export async function renameProject($: EngineInterface, id: string, text: string) {
  const name = singleLine(text).trim()
  const { list, entry, isDraft } = await findProject($, id)
  if (entry === undefined || name === '' || sameName(name, entry.name)) return
  const holder = holderOf(await shownProjects($), name, id)
  if (holder !== undefined) {
    await setProjectError($, `name:${id}`, takenMessage(holder))
    return
  }
  await clearProjectError($, `name:${id}`)
  const renamed = { ...entry, name }
  await storeEntry($, list, renamed, isDraft)
  await serially(async () => {
    if (renamed.file === '' || !(await fileExists($, renamed.file))) return
    const stored = await readProjectFile($, renamed.file)
    if (stored !== undefined) await writeProjectFile($, renamed.file, renamed, stored)
  })
  await forgetDraft($, `name:${id}`)
  await updateFieldRound($, round => round + 1)
}

export async function saveProject($: EngineInterface, id: string) {
  const drafts = await readPathDrafts($)
  const name = drafts[`name:${id}`]
  const path = drafts[`path:${id}`]
  const key = drafts[`key:${id}`]
  if (typeof key === 'string') {
    await setProjectKey($, id, key)
    await forgetDraft($, `key:${id}`)
  }
  if (typeof name === 'string') await renameProject($, id, name)
  if ((await readProjectErrors($))[`name:${id}`] !== undefined) return
  if (typeof path === 'string') await changePath($, id, path)
}

export async function setProjectColor($: EngineInterface, id: string, color: ColorName) {
  const { list, entry, isDraft } = await findProject($, id)
  if (entry === undefined || entry.color === color) return
  await storeEntry($, list, { ...entry, color }, isDraft)
}
