import type { EngineInterface } from 'claude-code'

import type { Project } from '../../types'

import { loadProject } from '../projects/active'
import { cleanKey, holderOf, isValidKey, keyOf, MAX_KEY } from '../projects/keys'
import { currentProject, defaultFile, defaultFolderOf, isDefaultProject, knownProjects, newCustomId, readRegistry, rememberActive, saveRegistry, shownProjects, taskFileFrom } from '../projects/registry'
import { fileExists, writeProjectFile } from '../storage/files'
import { homeFolder, platformOf, samePath } from '../storage/paths'
import { inspectProjectFile } from '../storage/project-data'
import { singleLine } from '../util'
import { toolFail } from './shared'
import type { ToolAnswer } from './shared'

export async function toolProjects($: EngineInterface): Promise<ToolAnswer> {
  const shown = await currentProject($)
  const list = await knownProjects($)
  const home = await homeFolder($)
  return {
    result: {
      projects: list.map(entry => ({ id: entry.id, name: entry.name, key: keyOf(entry), isShown: entry.id === shown?.id, file: entry.file, isDefault: isDefaultProject(entry) })),
      defaultFolder: defaultFolderOf(home) ?? null,
      platform: await platformOf($),
    },
  }
}

export async function toolAddProject($: EngineInterface, input: Record<string, unknown>): Promise<ToolAnswer> {
  const name = typeof input.name === 'string' ? singleLine(input.name).trim() : ''
  if (name === '') return toolFail('name is required and cannot be empty.')
  const home = await homeFolder($)
  const list = await readRegistry($)
  const shown = await shownProjects($)
  const holder = holderOf(shown, name)
  if (holder !== undefined) return toolFail(`The name "${name}" is already used by the project "${holder.name}" (id ${holder.id}). Choose another name.`)
  const suggested = defaultFile(home, name, list)
  if (input.file === undefined || input.file === null || input.file === '') {
    return {
      result: {
        created: false,
        suggestedFile: suggested === '' ? null : suggested,
        message: `Nothing was created yet. Ask the user where to save the task file for "${name}"${suggested === '' ? '' : `, offering ${suggested}`}, then call todo_add_project again with file set to the path they chose.`,
      },
    }
  }
  if (typeof input.file !== 'string') return toolFail('file must be the absolute path of a .json file or of a folder.')
  const resolved = await taskFileFrom($, singleLine(input.file), name, shown)
  if ('error' in resolved) return toolFail(resolved.error === 'relative' ? `file must be an absolute path. ${resolved.message}.` : resolved.error === 'notJson' ? 'file must end in .json.' : resolved.message)
  const path = resolved.path
  const owner = shown.find(one => samePath(one.file, path))
  if (owner !== undefined) return toolFail(`The project "${owner.name}" already uses ${path}. Choose another path.`)
  const rawKey = typeof input.key === 'string' ? input.key.trim() : ''
  if (rawKey !== '' && !isValidKey(rawKey)) return toolFail(`key "${rawKey}" is not valid: use letters, digits and _ only, at most ${MAX_KEY} characters.`)
  const entry: Project = { id: await newCustomId($), name, root: null, file: path, key: cleanKey(rawKey, name) }
  let loaded = 0
  if (await fileExists($, path)) {
    const stored = await inspectProjectFile($, path)
    if (stored === undefined) return toolFail(`${path} already exists and is not a ToDo task file. Nothing was created. Choose another path.`)
    loaded = stored.tasks.length
  } else if (!(await writeProjectFile($, path, entry, { tasks: [], collapsed: ['finished'] }))) {
    return toolFail(`Could not write ${path}. Nothing was created. Choose another path.`)
  }
  await saveRegistry($, [...list, entry])
  await rememberActive($, entry.id)
  await loadProject($, entry)
  return {
    result: {
      created: true,
      project: { id: entry.id, name, file: path },
      isShown: true,
      loadedTasks: loaded,
      message: loaded > 0 ? `Created "${name}" from the existing task file with ${loaded} tasks; it is now shown in the ToDo pane.` : `Created "${name}" with its task file at ${path}; it is now shown in the ToDo pane.`,
    },
  }
}
