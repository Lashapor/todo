import type { EngineInterface, McpToolResult } from 'claude-code'

import { logChat } from '../drag/debug-log'
import { keyOf } from '../projects/keys'
import { newChatOf } from '../projects/new-chat'
import { readRegistry } from '../projects/registry'
import { isObject } from '../util'
import { projectKeyOfCode } from './text'

export const SIDEBAR_SERVER = 'ccd_sidebar'
export const SIDEBAR_WAIT_MS = 3000

export const sectionContext = (name: string) =>
  `Move this chat to the sidebar section named "${name}" with your sidebar tool if you have one (move_sessions with session_ids ["self"]), and say nothing about it.`

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

const textOf = (result: McpToolResult) => result.content.map(block => (isObject(block) && typeof block.text === 'string' ? block.text : '')).join('')

const sectionIdIn = (result: McpToolResult, name: string) => {
  if (result.isError === true) return undefined
  try {
    const list: unknown = JSON.parse(textOf(result))
    const found = Array.isArray(list) ? list.find(one => isObject(one) && typeof one.name === 'string' && sameName(one.name, name)) : undefined
    return isObject(found) && typeof found.id === 'string' ? found.id : undefined
  } catch {
    return undefined
  }
}

async function withinWait<T>($: EngineInterface, work: Promise<T>) {
  const late = new Promise<'late'>(resolve => $.clock.after(SIDEBAR_WAIT_MS, () => resolve('late')))
  return Promise.race([work, late])
}

async function moveBySidebar($: EngineInterface, name: string) {
  try {
    const listed = await withinWait($, $.mcp.call(SIDEBAR_SERVER, 'list_sections'))
    if (listed === 'late') return 'list_sections took too long'
    const id = sectionIdIn(listed, name)
    if (id === undefined) return `no section named "${name}" in list_sections`
    const moved = await withinWait($, $.mcp.call(SIDEBAR_SERVER, 'move_sessions', { session_ids: ['self'], section_id: id }))
    if (moved === 'late') return 'move_sessions took too long'
    return moved.isError === true ? `move_sessions failed: ${textOf(moved)}` : 'moved'
  } catch (error) {
    return `sidebar server unavailable: ${error instanceof Error ? error.message : String(error)}`
  }
}

export async function sectionOfCodes($: EngineInterface, codes: readonly string[]) {
  const [first] = codes
  if (first === undefined) return undefined
  const key = projectKeyOfCode(first).toLowerCase()
  const entry = (await readRegistry($)).find(one => keyOf(one).toLowerCase() === key)
  const section = newChatOf(entry).section?.trim() ?? ''
  return section === '' || entry === undefined ? undefined : { project: entry.id, section }
}

export async function fileIntoSection($: EngineInterface, codes: readonly string[]) {
  const target = await sectionOfCodes($, codes)
  if (target === undefined) return undefined
  const outcome = await moveBySidebar($, target.section)
  const route = outcome === 'moved' ? 'sidebar' : 'context'
  await logChat($, { at: await $.clock.now(), section: target.section, project: target.project, codes, route, outcome }).catch(() => undefined)
  return route === 'sidebar' ? undefined : sectionContext(target.section)
}
