import type { EngineInterface } from 'claude-code'

import type { Project } from '../../types'

import { numbered } from '../tasks/ids'
import { readCopy, writeCopy } from './copy'
import { counterFrom, OLD_FILE_VERSION } from './file-format'
import type { Loaded, ProjectData } from './file-format'
import { fileExists, readProjectFile, rememberMtime, seenMtime, warnFile, writeProjectFile } from './files'

export async function loadProjectData($: EngineInterface, entry: Project): Promise<Loaded> {
  const raw = await loadRawProjectData($, entry)
  return { ...numbered(raw), isFileUsable: raw.isFileUsable }
}

async function loadRawProjectData($: EngineInterface, entry: Project): Promise<Loaded> {
  if (entry.file === '') return { ...(await readCopy($, entry)), isFileUsable: false }
  if (!(await fileExists($, entry.file))) {
    const copy = await readCopy($, entry)
    if (copy.tasks.length === 0) return { ...copy, isFileUsable: true }
    return { ...copy, isFileUsable: await writeProjectFile($, entry.file, entry, copy) }
  }
  const stored = await readProjectFile($, entry.file)
  if (stored === undefined) {
    warnFile($, entry.file)
    return { ...(await readCopy($, entry)), isFileUsable: false }
  }
  await rememberMtime($, entry.file)
  if (stored.version === OLD_FILE_VERSION) await writeProjectFile($, entry.file, entry, numbered(stored))
  return { tasks: stored.tasks, collapsed: stored.collapsed, ...counterFrom(stored.nextNumber), dayFolds: stored.dayFolds, isFileUsable: true }
}

export async function saveProjectData($: EngineInterface, entry: Project, data: ProjectData, isFileUsable: boolean) {
  await writeCopy($, entry, data)
  if (!isFileUsable || entry.file === '') return
  if (data.tasks.length > 0 || (await fileExists($, entry.file))) await writeProjectFile($, entry.file, entry, data)
}

export async function pollProjectData($: EngineInterface, entry: Project): Promise<ProjectData | undefined> {
  if (entry.file === '') return numbered(await readCopy($, entry))
  let mtime: number
  try {
    mtime = (await $.fs.stat(entry.file)).mtimeMs
  } catch {
    return numbered(await readCopy($, entry))
  }
  if (seenMtime.get(entry.file) === mtime) return undefined
  const stored = await readProjectFile($, entry.file)
  if (stored === undefined) return undefined
  seenMtime.set(entry.file, mtime)
  return numbered({ tasks: stored.tasks, collapsed: stored.collapsed, ...counterFrom(stored.nextNumber), dayFolds: stored.dayFolds })
}

export async function adoptProjectFile($: EngineInterface, entry: Project, path: string): Promise<'loaded' | 'written' | 'failed' | 'conflict'> {
  if (await fileExists($, path)) {
    const isCopyOnly = entry.file === '' || !(await fileExists($, entry.file))
    if (isCopyOnly && (await readCopy($, entry)).tasks.length > 0) return 'conflict'
    const stored = await readProjectFile($, path)
    if (stored === undefined) return 'failed'
    await rememberMtime($, path)
    await writeCopy($, entry, stored)
    return 'loaded'
  }
  const current = await loadProjectData($, entry)
  seenMtime.delete(path)
  return (await writeProjectFile($, path, entry, current)) ? 'written' : 'failed'
}

export async function inspectProjectFile($: EngineInterface, path: string) {
  return ((await fileExists($, path)) ? readProjectFile($, path) : undefined)
}
