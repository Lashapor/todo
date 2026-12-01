import type { EngineInterface } from 'claude-code'

import type { Project } from '../../types'

import { fileTextOf, parseFile } from './file-format'
import type { ProjectData } from './file-format'

export const seenMtime = new Map<string, number>()
const warnedPaths = new Set<string>()

export function warnFile($: EngineInterface, path: string) {
  if (warnedPaths.has(path)) return
  warnedPaths.add(path)
  $.ui.toast(`Could not use the task file ${path}. Using the saved copy.`)
}

export async function rememberMtime($: EngineInterface, path: string) {
  try {
    seenMtime.set(path, (await $.fs.stat(path)).mtimeMs)
  } catch {
    seenMtime.delete(path)
  }
}

export async function readProjectFile($: EngineInterface, path: string) {
  try {
    const text = await $.fs.read(path)
    return typeof text === 'string' ? parseFile(text) : undefined
  } catch {
    return undefined
  }
}

export async function writeProjectFile($: EngineInterface, path: string, entry: Project, data: ProjectData) {
  try {
    await $.fs.write(path, fileTextOf(entry, data))
    await rememberMtime($, path)
    return true
  } catch {
    warnFile($, path)
    return false
  }
}

export async function pathKind($: EngineInterface, path: string) {
  try {
    return (await $.fs.stat(path)).kind
  } catch {
    return undefined
  }
}

export async function fileExists($: EngineInterface, path: string) {
  try {
    return await $.fs.exists(path)
  } catch {
    return false
  }
}
