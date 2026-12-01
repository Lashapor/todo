import type { EngineInterface } from 'claude-code'

import type { Project } from '../../types'

import { readActiveId, readDraftProject, readProjects, readSessionRoot, updateDraftProject, updateProjects } from '../state'
import { legacyRoots, readCopy } from '../storage/copy'
import { fileExists, pathKind } from '../storage/files'
import { canonicalRoot, FILE_FOLDER, fullPathMessage, homeFolder, isAbsolutePath, joinPath, pathFromInput, platformOf, sameRoot, samePath } from '../storage/paths'
import { sameJson } from '../util'
import { defaultKeyOf, folderName, isValidKey, keyOf, slugOf, uniqueName, withUniqueNames } from './keys'

const isProject = (value: unknown): value is Project => {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Project
  return (
    typeof entry.id === 'string' &&
    typeof entry.name === 'string' &&
    (entry.root === null || typeof entry.root === 'string') &&
    typeof entry.file === 'string'
  )
}

export async function readRegistry($: EngineInterface) {
  const stored = await $.store.get('projects')
  return Array.isArray(stored) ? stored.filter(isProject) : []
}

export async function saveRegistry($: EngineInterface, list: Project[]) {
  await $.store.set('projects', list)
  if (!sameJson(await readProjects($), list)) await updateProjects($, () => list)
}

export const DEFAULT_ID = 'default'
export const DEFAULT_NAME = 'Default'

export const isDefaultProject = (entry: Pick<Project, 'isDefault'> | undefined) => entry?.isDefault === true

export const defaultOf = <T extends Pick<Project, 'isDefault'>>(list: readonly T[]) => list.find(isDefaultProject)

const isNamedDefault = (entry: Project) => entry.name.trim().toLowerCase() === DEFAULT_NAME.toLowerCase()

const withoutFlag = (entry: Project): Project => {
  const { isDefault, ...rest } = entry
  return isDefault === undefined ? entry : rest
}

export const fileInFolder = (folder: string, name: string, taken: readonly Project[]) => {
  const base = joinPath(folder, slugOf(name))
  const isUsed = (path: string) => taken.some(entry => samePath(entry.file, path))
  let path = `${base}.json`
  for (let suffix = 2; isUsed(path); suffix += 1) path = `${base}-${suffix}.json`
  return path
}

export const defaultFile = (home: string | undefined, name: string, taken: readonly Project[]) =>
  home === undefined ? '' : fileInFolder(joinPath(home, FILE_FOLDER), name, taken)

export const defaultFolderOf = (home: string | undefined) => (home === undefined ? undefined : joinPath(home, FILE_FOLDER))

export const rootedProject = (root: string, home: string | undefined, taken: readonly Project[]): Project => ({
  id: root,
  name: uniqueName(folderName(root), taken),
  root,
  file: defaultFile(home, folderName(root), taken),
  key: defaultKeyOf(folderName(root)),
})

const healedName = (entry: Project, taken: readonly Project[]) => {
  if (entry.root === null || entry.name !== entry.root || folderName(entry.root) === entry.root) return entry
  const name = uniqueName(folderName(entry.root), taken, entry.id)
  return { ...entry, name, ...(entry.key === undefined || entry.key === defaultKeyOf(entry.name) ? { key: defaultKeyOf(name) } : {}) }
}

async function healedFile($: EngineInterface, entry: Project, home: string | undefined, taken: readonly Project[]) {
  if (entry.file !== '' || home === undefined) return entry
  const hasSavedTasks = (await readCopy($, entry)).tasks.length > 0
  let others = taken
  let file = defaultFile(home, entry.name, others)
  while (hasSavedTasks && (await fileExists($, file))) {
    others = [...others, { ...entry, file }]
    file = defaultFile(home, entry.name, others)
  }
  return { ...entry, file }
}

async function healed($: EngineInterface, list: readonly Project[], home: string | undefined) {
  const done: Project[] = []
  for (const [index, entry] of list.entries()) {
    const others = [...done, ...list.slice(index + 1)]
    done.push(await healedFile($, healedName(entry, others), home, others))
  }
  return done
}

const withDefault = (list: readonly Project[], home: string | undefined) => {
  const found = defaultOf(list) ?? list.find(isNamedDefault) ?? list.find(entry => entry.id === DEFAULT_ID)
  const others = list.filter(entry => entry !== found).map(withoutFlag)
  const entry: Project = found === undefined ? { id: DEFAULT_ID, name: uniqueName(DEFAULT_NAME, others), root: null, file: defaultFile(home, DEFAULT_NAME, others), key: defaultKeyOf(DEFAULT_NAME), isDefault: true } : { ...found, isDefault: true }
  return [entry, ...others]
}

export async function ensureRegistry($: EngineInterface, root: string) {
  const home = await homeFolder($)
  const stored = await readRegistry($)
  const list = [...stored]
  const isSeeded = (await $.store.get('projectsSeeded')) === true
  const roots = isSeeded ? [] : await legacyRoots($)
  for (const one of roots) {
    if (!list.some(entry => sameRoot(entry.root, one))) list.push(rootedProject(one, home, list))
  }
  const base = withDefault(list, home)
  const uniqueNamed = withUniqueNames(base)
  const renamed = uniqueNamed.filter(entry => base.find(one => one.id === entry.id)?.name !== entry.name)
  const unique = (await healed($, uniqueNamed, home)).map(entry => (entry.key !== undefined && isValidKey(entry.key) ? entry : { ...entry, key: keyOf(entry) }))
  if (!sameJson(stored, unique) || !sameJson(await readProjects($), unique)) await saveRegistry($, unique)
  if (renamed.length > 0) $.ui.toast(`Renamed duplicate project names: ${renamed.map(entry => entry.name).join(', ')}`)
  if (!isSeeded) await $.store.set('projectsSeeded', true)
  return unique
}

export const activeKey = (root: string) => `active:${root}`
export const dismissedKey = (root: string) => `dismissed:${root}`

export const ownProject = (list: readonly Project[], root: string) => (root === '' ? undefined : list.find(entry => entry.root !== null && sameRoot(entry.root, root)))

const storedRootOf = (list: readonly Project[], root: string) => ownProject(list, root)?.root ?? canonicalRoot(root)

export async function rememberedProject($: EngineInterface, list: readonly Project[], root: string) {
  for (const key of [...new Set([storedRootOf(list, root), canonicalRoot(root), root])].map(activeKey)) {
    const id = await $.store.get(key)
    if (typeof id === 'string') return id
  }
  return undefined
}

export async function rememberActive($: EngineInterface, id: string) {
  const root = await readSessionRoot($)
  await $.store.set(activeKey(storedRootOf(await readRegistry($), root)), id)
}

export type TaskFile = { path: string } | { error: 'relative' | 'notJson' | 'noName'; message: string }

export async function taskFileFrom($: EngineInterface, text: string, name: string, taken: readonly Project[]): Promise<TaskFile> {
  const platform = await platformOf($)
  const path = pathFromInput(text, await homeFolder($), platform)
  if (!isAbsolutePath(path, platform)) return { error: 'relative', message: fullPathMessage(platform) }
  if (path.toLowerCase().endsWith('.json')) return { path }
  if ((await pathKind($, path)) === 'file') return { error: 'notJson', message: 'The task file has to end in .json' }
  if (name.trim() === '') return { error: 'noName', message: 'Add a project name.' }
  return { path: fileInFolder(path, name, taken) }
}

export async function currentProject($: EngineInterface) {
  const id = await readActiveId($)
  const draft = await readDraftProject($)
  return (await readProjects($)).find(entry => entry.id === id) ?? (draft?.id === id ? draft : undefined)
}

export async function registerDraft($: EngineInterface, entry: Project) {
  const draft = await readDraftProject($)
  if (draft?.id !== entry.id) return
  const list = await readRegistry($)
  if (!list.some(one => one.id === entry.id)) await saveRegistry($, [...list, { ...entry, name: uniqueName(entry.name, list) }])
  await updateDraftProject($, () => null)
}

export async function shownProjects($: EngineInterface) {
  const list = await readRegistry($)
  const draft = await readDraftProject($)
  return draft === null || list.some(one => one.id === draft.id) ? list : [...list, draft]
}

export async function newCustomId($: EngineInterface) {
  return `custom-${await $.clock.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export async function findProject($: EngineInterface, id: string) {
  const list = await readRegistry($)
  const draft = await readDraftProject($)
  const registered = list.find(one => one.id === id)
  const entry = registered ?? (draft?.id === id ? draft : undefined)
  return { list, entry, isDraft: registered === undefined }
}

export async function storeEntry($: EngineInterface, list: Project[], entry: Project, isDraft: boolean) {
  await saveRegistry($, isDraft ? [...list, entry] : list.map(one => (one.id === entry.id ? entry : one)))
  if (isDraft) await updateDraftProject($, () => null)
}

export async function knownProjects($: EngineInterface) {
  const list = await readRegistry($)
  const draft = await readDraftProject($)
  return draft === null || list.some(entry => entry.id === draft.id) ? list : [...list, draft]
}
