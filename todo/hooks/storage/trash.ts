import type { EngineInterface } from 'claude-code'

import type { Project } from '../../types'

import { folderName } from '../projects/keys'
import { copyCollapsedKey, copyDayFoldsKey, copyOrderKey, copyTasksKey } from './copy'
import { fileExists, seenMtime } from './files'
import { homeFolder, isUncPath, joinPath, platformOf, samePath } from './paths'
import type { Platform } from './paths'

const TRASH_TIMEOUT_MS = 10000

export type FileOutcome = 'kept' | 'trashed' | 'shared' | 'missing' | 'failed'

export const trashName = (platform: Platform) => (platform === 'windows' ? 'Recycle Bin' : 'Trash')

const powershellQuoted = (path: string) => `'${path.replace(/'/g, "''")}'`

export const recycleCommand = (path: string) => [
  'powershell.exe',
  '-NoProfile',
  '-NonInteractive',
  '-Command',
  `Add-Type -AssemblyName Microsoft.VisualBasic; [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile(${powershellQuoted(path)}, 'OnlyErrorDialogs', 'SendToRecycleBin')`,
]

async function trashCommand($: EngineInterface, platform: Platform, file: string) {
  if (platform === 'windows') return recycleCommand(file)
  if (platform === 'linux' || platform === 'wsl') return ['gio', 'trash', file]
  const home = await homeFolder($)
  if (home === undefined) return undefined
  return ['mv', file, joinPath(home, '.Trash', `${folderName(file).replace(/\.json$/i, '')}-${await $.clock.now()}.json`)]
}

export async function trashTasksFile($: EngineInterface, entry: Project, others: readonly Project[]): Promise<FileOutcome> {
  if (entry.file === '' || !(await fileExists($, entry.file))) return 'missing'
  if (others.some(one => samePath(one.file, entry.file))) return 'shared'
  const platform = await platformOf($)
  if (platform === 'windows' && isUncPath(entry.file)) return 'failed'
  const command = await trashCommand($, platform, entry.file)
  if (command === undefined) return 'failed'
  try {
    const ran = await $.process.run(command, { timeoutMs: TRASH_TIMEOUT_MS })
    if (ran.exitCode !== 0) return 'failed'
  } catch {
    return 'failed'
  }
  if (await fileExists($, entry.file)) return 'failed'
  seenMtime.delete(entry.file)
  if (!keepsCopyAfterTrash(platform)) await dropCopy($, entry)
  return 'trashed'
}

const keepsCopyAfterTrash = (platform: Platform) => platform === 'windows' || platform === 'linux' || platform === 'wsl'

async function dropCopy($: EngineInterface, entry: Project) {
  await $.store.delete(copyTasksKey(entry))
  await $.store.delete(copyCollapsedKey(entry))
  await $.store.delete(copyOrderKey(entry))
  await $.store.delete(copyDayFoldsKey(entry))
}
