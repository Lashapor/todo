import type { EngineInterface } from 'claude-code'

import { updateDragTracing } from '../state'
import { fileExists } from '../storage/files'
import { FILE_FOLDER, homeFolder, joinPath } from '../storage/paths'

const DRAG_LOG = 'drag-debug.log'
const CHAT_LOG = 'chat-debug.log'
const DRAG_LOG_LINES = 400
export const debugKey = 'dragDebug'

async function logPath($: EngineInterface, name: string) {
  const home = await homeFolder($)
  return home === undefined ? undefined : joinPath(home, FILE_FOLDER, name)
}

function dragLogPath($: EngineInterface) {
  return logPath($, DRAG_LOG)
}

export function logDrag($: EngineInterface, entry: Record<string, unknown>) {
  return appendLine($, DRAG_LOG, entry)
}

export function logChat($: EngineInterface, entry: Record<string, unknown>) {
  return appendLine($, CHAT_LOG, entry)
}

async function appendLine($: EngineInterface, name: string, entry: Record<string, unknown>) {
  if ((await $.store.get(debugKey)) !== true) return
  const path = await logPath($, name)
  if (path === undefined) return
  const before = (await fileExists($, path)) ? await $.fs.read(path).catch(() => '') : ''
  const lines = (typeof before === 'string' ? before : '').split('\n').filter(line => line !== '')
  const next = [...lines, JSON.stringify(entry)].slice(-DRAG_LOG_LINES)
  await $.fs.write(path, `${next.join('\n')}\n`).catch(() => undefined)
}

export async function toggleDragDebug($: EngineInterface) {
  const isOn = (await $.store.get(debugKey)) !== true
  await $.store.set(debugKey, isOn)
  await updateDragTracing($, () => isOn)
  const path = await dragLogPath($)
  return isOn
    ? `Drag diagnostics are on. Each drag adds one line to ${path ?? DRAG_LOG}, each sidebar section move one line to ${CHAT_LOG} beside it.`
    : `Drag diagnostics are off. The log stays at ${path ?? DRAG_LOG}.`
}
