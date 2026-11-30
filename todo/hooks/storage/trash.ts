import type { EngineInterface } from 'claude-code'

import type { Project } from '../../types'

import { folderName } from '../projects/keys'
import { copyCollapsedKey, copyDayFoldsKey, copyOrderKey, copyTasksKey } from './copy'
import { fileExists, seenMtime } from './files'
import { homeFolder } from './paths'

const TRASH_TIMEOUT_MS = 10000

export type FileOutcome = 'kept' | 'trashed' | 'shared' | 'missing' | 'failed'

export async function trashTasksFile($: EngineInterface, entry: Project, others: readonly Project[]): Promise<FileOutcome> {
  if (entry.file === '' || !(await fileExists($, entry.file))) return 'missing'
  if (others.some(one => one.file === entry.file)) return 'shared'
  const home = await homeFolder($)
  if (home === undefined) return 'failed'
  const stamp = await $.clock.now()
  const target = `${home}/.Trash/${folderName(entry.file).replace(/\.json$/i, '')}-${stamp}.json`
  try {
    const ran = await $.process.run(['mv', entry.file, target], { timeoutMs: TRASH_TIMEOUT_MS })
    if (ran.exitCode !== 0) return 'failed'
  } catch {
    return 'failed'
  }
  seenMtime.delete(entry.file)
  await $.store.delete(copyTasksKey(entry))
  await $.store.delete(copyCollapsedKey(entry))
  await $.store.delete(copyOrderKey(entry))
  await $.store.delete(copyDayFoldsKey(entry))
  return 'trashed'
}
