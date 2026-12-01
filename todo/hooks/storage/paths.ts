import type { EngineInterface } from 'claude-code'

export const FILE_FOLDER = 'ToDo'

export type Platform = 'macos' | 'windows' | 'wsl' | 'linux' | 'unknown'

const DRIVE_PATH = /^[A-Za-z]:([\\/]|$)/
const UNC_PATH = /^[\\/]{2}[^\\/]+[\\/][^\\/]+/
const GIT_BASH_PATH = /^\/([A-Za-z])(\/|$)/
const PLATFORMS: readonly Platform[] = ['macos', 'windows', 'wsl', 'linux']

export const isDrivePath = (path: string) => DRIVE_PATH.test(path)
export const isUncPath = (path: string) => UNC_PATH.test(path)
const isWindowsShaped = (path: string) => isDrivePath(path) || isUncPath(path)

export const separatorOf = (path: string) => (isWindowsShaped(path) ? '\\' : '/')

const trimmedEnd = (path: string) => {
  const trimmed = path.replace(/[\\/]+$/, '')
  return trimmed === '' && path !== '' ? path.slice(0, 1) : trimmed
}

export const joinPath = (base: string, ...parts: string[]) => [trimmedEnd(base), ...parts].join(separatorOf(base))

const windowsShape = (path: string) => {
  const isUnc = isUncPath(path)
  const body = path.replace(/\//g, '\\').replace(/\\{2,}/g, '\\')
  const joined = isUnc ? `\\${body}` : body
  const dropped = /^[A-Za-z]:\\$/.test(joined) ? joined : joined.replace(/\\+$/, '')
  return isDrivePath(dropped) ? `${dropped.slice(0, 1).toUpperCase()}${dropped.slice(1)}` : dropped
}

export const pathFromInput = (text: string, home: string | undefined, platform: Platform) => {
  const trimmed = text.trim()
  const unquoted = trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"') ? trimmed.slice(1, -1).trim() : trimmed
  const expanded =
    home !== undefined && (unquoted === '~' || unquoted.startsWith('~/') || unquoted.startsWith('~\\'))
      ? unquoted === '~'
        ? home
        : joinPath(home, unquoted.slice(2))
      : unquoted
  const bash = platform === 'windows' ? GIT_BASH_PATH.exec(expanded) : null
  const native = bash !== null ? `${(bash[1] ?? '').toUpperCase()}:\\${expanded.slice(bash[0].length)}` : expanded
  return isWindowsShaped(native) ? windowsShape(native) : native
}

export const isAbsolutePath = (path: string, platform: Platform) =>
  platform === 'windows' ? /^[A-Za-z]:[\\/]/.test(path) || isUncPath(path) : path.startsWith('/')

export const fullPathMessage = (platform: Platform) =>
  platform === 'windows' ? 'Use a full path, like D:\\Tasks or D:\\Tasks\\work.json' : 'Use a full path, starting with / or ~/'

const comparable = (path: string) => {
  const unified = trimmedEnd(path.trim().replace(/\\/g, '/').replace(/(?!^)\/{2,}/g, '/'))
  return isWindowsShaped(path.trim()) ? unified.toLowerCase() : unified
}

export const samePath = (a: string, b: string) => a !== '' && b !== '' && comparable(a) === comparable(b)

export const sameRoot = (a: string | null, b: string | null) => (a === null || b === null ? a === b : a === b || samePath(a, b))

export const canonicalRoot = (root: string) => (isWindowsShaped(root) ? windowsShape(root) : root)

export async function platformOf($: EngineInterface): Promise<Platform> {
  try {
    const platform = (await $.session.info()).platform
    if (platform !== undefined && PLATFORMS.includes(platform)) return platform
  } catch {}
  try {
    if ((await $.env.get('OS')) === 'Windows_NT') return 'windows'
  } catch {}
  return 'unknown'
}

async function envValue($: EngineInterface, read: () => Promise<string | undefined>) {
  try {
    const value = await read()
    return value === undefined || value.trim() === '' ? undefined : value.trim()
  } catch {
    return undefined
  }
}

export async function homeFolder($: EngineInterface) {
  const platform = await platformOf($)
  const home = await envValue($, () => $.env.get('HOME'))
  const profile = await envValue($, () => $.env.get('USERPROFILE'))
  if (platform === 'windows') {
    const drive = await envValue($, () => $.env.get('HOMEDRIVE'))
    const homePath = await envValue($, () => $.env.get('HOMEPATH'))
    const found = profile ?? (drive !== undefined && homePath !== undefined ? `${drive}${homePath}` : undefined) ?? (home !== undefined && isDrivePath(home) ? home : undefined)
    return found === undefined ? undefined : trimmedEnd(windowsShape(found))
  }
  const found = home ?? profile
  return found === undefined ? undefined : trimmedEnd(found)
}
