import type { EngineInterface } from 'claude-code'

import { closeMenu, readActiveId, readDraftProject, updateDraftProject, updatePendingDelete } from '../state'
import { platformOf } from '../storage/paths'
import { serially } from '../storage/serially'
import { trashName, trashTasksFile } from '../storage/trash'
import type { FileOutcome } from '../storage/trash'
import { loadProject } from './active'
import { dismissedKey, findProject, isDefaultProject, rememberActive, saveRegistry, shownProjects } from './registry'

export async function askDelete($: EngineInterface, id: string) {
  await closeMenu($)
  await updatePendingDelete($, current => (current?.id === id ? current : { id, withFile: false }))
}

export function chooseDeleteFile($: EngineInterface, withFile: boolean) {
  return updatePendingDelete($, current => (current === null ? null : { ...current, withFile }))
}

const deleteNote = (name: string, outcome: FileOutcome, file: string, bin: string) => {
  if (outcome === 'trashed') return `Deleted "${name}" and moved its tasks file to the ${bin}`
  if (outcome === 'shared') return `Deleted "${name}". Its tasks file is kept because another project uses it`
  if (outcome === 'failed') return `Deleted "${name}", but could not move ${file} to the ${bin}. The file is kept`
  if (outcome === 'missing') return `Deleted "${name}". It had no tasks file to move`
  return `Deleted "${name}". Its tasks file is kept: ${file}`
}

export async function deleteProject($: EngineInterface, id: string, withFile: boolean) {
  await updatePendingDelete($, () => null)
  const { list, entry } = await findProject($, id)
  if (entry === undefined) return
  if (isDefaultProject(entry)) {
    $.ui.toast('The Default project cannot be deleted.')
    return
  }
  const others = (await shownProjects($)).filter(one => one.id !== id)
  const next = others[0]
  if (next === undefined) {
    $.ui.toast('This is your only project. Add another project before deleting it.')
    return
  }
  await saveRegistry($, list.filter(one => one.id !== id))
  if (entry.root !== null) await $.store.set(dismissedKey(entry.root), true)
  if ((await readDraftProject($))?.id === id) await updateDraftProject($, () => null)
  const outcome = withFile ? await serially(() => trashTasksFile($, entry, others)) : 'kept'
  $.ui.toast(deleteNote(entry.name, outcome, entry.file, trashName(await platformOf($))))
  if (id !== (await readActiveId($))) return
  await rememberActive($, next.id)
  await loadProject($, next)
}
