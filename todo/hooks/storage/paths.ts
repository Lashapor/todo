import type { EngineInterface } from 'claude-code'

export const FILE_FOLDER = 'ToDo'

export async function homeFolder($: EngineInterface) {
  try {
    const home = await $.env.get('HOME')
    return home === undefined || home === '' ? undefined : home.replace(/\/+$/, '')
  } catch {
    return undefined
  }
}

export const expandHome = (path: string, home: string | undefined) =>
  home !== undefined && (path === '~' || path.startsWith('~/')) ? `${home}${path.slice(1)}` : path
