import type { Project } from '../../types'

export const folderName = (root: string) => root.split(/[\\/]/).filter(Boolean).pop() ?? root
const nameKey = (name: string) => name.replace(/\s+/g, ' ').trim().toLowerCase()
export const MAX_KEY = 10
const MAX_DEFAULT_KEY = 8
export const defaultKeyOf = (name: string) => {
  const word = (name.trim().split(/\s+/)[0] ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, MAX_DEFAULT_KEY)
  return word === '' ? 'task' : word
}
export const isValidKey = (key: string) => /^[A-Za-z0-9_]{1,10}$/.test(key)
export const cleanKey = (raw: string | undefined, name: string) => {
  const key = (raw ?? '').trim()
  return isValidKey(key) ? key : defaultKeyOf(name)
}
export const keyOf = (entry: Pick<Project, 'key' | 'name'>) => cleanKey(entry.key, entry.name)

export const holderOf = (taken: readonly Project[], name: string, exceptId?: string) =>
  taken.find(entry => entry.id !== exceptId && nameKey(entry.name) === nameKey(name))
export const uniqueName = (raw: string, taken: readonly Project[], exceptId?: string) => {
  const base = raw.replace(/\s+/g, ' ').trim()
  let name = base
  for (let suffix = 2; holderOf(taken, name, exceptId) !== undefined; suffix += 1) name = `${base} (${suffix})`
  return name
}
export const withUniqueNames = (list: readonly Project[]) =>
  list.reduce<Project[]>((kept, entry) => [...kept, holderOf(kept, entry.name) === undefined ? entry : { ...entry, name: uniqueName(entry.name, kept) }], [])
export const takenMessage = (holder: Project) => `A project named "${holder.name}" already exists. Pick another name.`
export const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project'

export const sameName = (a: string, b: string) => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim()
