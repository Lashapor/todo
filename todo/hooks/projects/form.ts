import type { EngineInterface } from 'claude-code'

import type { ProjectForm } from '../../types'

import { clearProjectError, closeMenu, forgetShown, NEW_PROJECT_KEY, readProjectForm, setProjectError, updateFieldRound, updateProjectForm } from '../state'
import { fileExists } from '../storage/files'
import { homeFolder, samePath } from '../storage/paths'
import { inspectProjectFile } from '../storage/project-data'
import { singleLine } from '../util'
import { instructionFrom } from './instruction'
import { newChatField } from './new-chat'
import { cleanKey, defaultKeyOf, folderName, holderOf, takenMessage, uniqueName } from './keys'
import { defaultFile, dismissedKey, newCustomId, readRegistry, saveRegistry, shownProjects, taskFileFrom } from './registry'

async function projectFormError($: EngineInterface, message: string) {
  await setProjectError($, NEW_PROJECT_KEY, message)
  return false
}

async function addProjectFrom($: EngineInterface, rawName: string, rawPath: string, rawKey?: string) {
  const typedName = singleLine(rawName).trim()
  const typedPath = singleLine(rawPath).trim()
  const home = await homeFolder($)
  const list = await readRegistry($)
  const shown = await shownProjects($)
  const holder = typedName === '' ? undefined : holderOf(shown, typedName)
  if (holder !== undefined) return projectFormError($, takenMessage(holder))
  if (typedName === '' && typedPath === '') return projectFormError($, 'Add a project name.')
  if (typedPath === '' && home === undefined) return projectFormError($, 'Type where to save the task file: no home folder is known.')
  const resolved = typedPath === '' ? { path: defaultFile(home, typedName, list) } : await taskFileFrom($, typedPath, typedName, shown)
  if ('error' in resolved) return projectFormError($, resolved.message)
  const path = resolved.path
  const owner = shown.find(one => samePath(one.file, path))
  if (owner !== undefined) return projectFormError($, `"${owner.name}" already uses this file.`)
  if (!(await fileExists($, path))) {
    if (typedName === '') return projectFormError($, 'Add a project name.')
    await saveRegistry($, [...list, { id: await newCustomId($), name: typedName, root: null, file: path, key: cleanKey(rawKey, typedName) }])
    await clearProjectError($, NEW_PROJECT_KEY)
    $.ui.toast(`Added "${typedName}". Its tasks will be saved in ${path}`)
    return true
  }
  const stored = await inspectProjectFile($, path)
  if (stored === undefined) return projectFormError($, `Could not read a task file at ${path}`)
  const name = typedName !== '' ? typedName : uniqueName(stored.project.name !== '' ? stored.project.name : folderName(path).replace(/\.json$/i, ''), shown)
  const idTaken = stored.project.id === '' || shown.some(entry => entry.id === stored.project.id)
  const root = typeof stored.project.root === 'string' && !list.some(entry => entry.root === stored.project.root) ? stored.project.root : null
  const id = idTaken ? await newCustomId($) : stored.project.id
  await saveRegistry($, [...list, { id, name, root, file: path, key: cleanKey(rawKey ?? stored.project.key, name), ...instructionFrom(stored.project.instruction), ...newChatField(stored.project.newChat) }])
  if (root !== null) await $.store.delete(dismissedKey(root))
  await clearProjectError($, NEW_PROJECT_KEY)
  $.ui.toast(`Added "${name}" with the ${stored.tasks.length} tasks in ${path}`)
  return true
}

export async function openProjectForm($: EngineInterface) {
  await closeMenu($)
  await forgetShown($)
  await updateProjectForm($, current => current ?? { name: '', path: '' })
}

export async function closeProjectForm($: EngineInterface) {
  await updateProjectForm($, () => null)
  await forgetShown($)
  await clearProjectError($, NEW_PROJECT_KEY)
}

export function patchProjectForm($: EngineInterface, patch: Partial<ProjectForm>) {
  return updateProjectForm($, current => (current === null ? null : { ...current, ...patch }))
}

export async function submitProjectForm($: EngineInterface) {
  const form = await readProjectForm($)
  if (form === null) return
  if (!(await addProjectFrom($, form.name, form.path, form.key ?? defaultKeyOf(form.name)))) return
  await updateProjectForm($, () => null)
  await updateFieldRound($, round => round + 1)
}
