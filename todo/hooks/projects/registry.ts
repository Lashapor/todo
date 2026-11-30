import type { EngineInterface } from 'claude-code'

import type { Project } from '../../types'

import { readActiveId, readDraftProject, readProjects, updateDraftProject, updateProjects } from '../state'
import { legacyRoots } from '../storage/copy'
import { FILE_FOLDER, homeFolder } from '../storage/paths'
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

export const defaultFile = (home: string | undefined, name: string, taken: readonly Project[]) => {
  if (home === undefined) return ''
  const used = new Set(taken.map(entry => entry.file))
  const base = `${home}/${FILE_FOLDER}/${slugOf(name)}`
  let path = `${base}.json`
  for (let suffix = 2; used.has(path); suffix += 1) path = `${base}-${suffix}.json`
  return path
}

export const rootedProject = (root: string, home: string | undefined, taken: readonly Project[]): Project => ({
  id: root,
  name: uniqueName(folderName(root), taken),
  root,
  file: defaultFile(home, folderName(root), taken),
  key: defaultKeyOf(folderName(root)),
})

export async function ensureRegistry($: EngineInterface, root: string) {
  const home = await homeFolder($)
  const stored = await readRegistry($)
  const list = [...stored]
  const isSeeded = (await $.store.get('projectsSeeded')) === true
  const roots = isSeeded ? [] : await legacyRoots($)
  for (const one of roots) {
    if (!list.some(entry => entry.root === one)) list.push(rootedProject(one, home, list))
  }
  const unique = withUniqueNames(list).map(entry => (entry.key !== undefined && isValidKey(entry.key) ? entry : { ...entry, key: keyOf(entry) }))
  const renamed = unique.filter((entry, index) => entry.name !== list[index]?.name)
  if (!sameJson(stored, unique) || !sameJson(await readProjects($), unique)) await saveRegistry($, unique)
  if (renamed.length > 0) $.ui.toast(`Renamed duplicate project names: ${renamed.map(entry => entry.name).join(', ')}`)
  if (!isSeeded) await $.store.set('projectsSeeded', true)
  return unique
}

export const activeKey = (root: string) => `active:${root}`
export const dismissedKey = (root: string) => `dismissed:${root}`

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
