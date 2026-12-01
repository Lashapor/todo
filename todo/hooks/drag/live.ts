import { drawsSnapped } from '../snap'
import type { EngineInterface } from 'claude-code'

import type { DragTargetMessage, DropMark, ListPart, StatusDef, Task } from '../../types'

import { datedStatusesNow, showsPrioritiesNow, statusesNow } from '../settings/store'
import { readActiveFilters, readCollapsed, readDayFolds, readExpandedIds, readOpenIds, readSearchText, readTasks } from '../state'
import { chooseDrop, dropLayout, probeOf } from './layout'
import type { DropLayout } from './layout'

type PolledTarget = { at: number; offset: number; line: number | null; box: number | null }
type LiveDrag = { id: string; layout: DropLayout; list: Task[]; statuses: readonly StatusDef[]; offset: number; mark: DropMark | null; startedAt: number; polled: PolledTarget[] }

const LIVE_DRAG_LIMIT_MS = 60000
const POLLED_LIMIT = 40
let liveDrag: LiveDrag | null = null

const markFor = (drag: LiveDrag, offset: number, grip: number | undefined) =>
  chooseDrop(drag.layout, drag.list, drag.statuses, drag.id, probeOf(drag.layout, offset, grip))?.mark ?? null

export async function trackDrag($: EngineInterface, message: DragTargetMessage) {
  const now = await $.clock.now()
  if (message.phase === 'press' || liveDrag === null || liveDrag.id !== message.dragTarget) {
    if ((await readOpenIds($)).length > 0 || (await readSearchText($)).trim() !== '') {
      liveDrag = null
      return
    }
    const list = await readTasks($)
    const statuses = await statusesNow($)
    const layout = dropLayout(list, statuses, await readCollapsed($), message.dragTarget, await readExpandedIds($), await datedStatusesNow($), await readDayFolds($), await readActiveFilters($), await showsPrioritiesNow($))
    liveDrag = { id: message.dragTarget, layout, list, statuses, offset: 0, mark: null, startedAt: now, polled: [] }
  }
  liveDrag = { ...liveDrag, offset: message.offset, mark: message.phase === 'press' ? null : markFor(liveDrag, message.offset, message.grip) }
}

export const endLiveDrag = () => {
  const ended = liveDrag
  liveDrag = null
  return ended
}

export async function underlayAnswer($: EngineInterface): Promise<ListPart> {
  const now = await $.clock.now()
  if (liveDrag !== null && now - liveDrag.startedAt > LIVE_DRAG_LIMIT_MS) liveDrag = null
  const line = liveDrag?.mark?.line ?? null
  const box = liveDrag?.mark?.box ?? null
  if (liveDrag !== null) {
    const last = liveDrag.polled[liveDrag.polled.length - 1]
    const boxTop = box?.top ?? null
    if (last === undefined || last.offset !== liveDrag.offset || last.line !== line || last.box !== boxTop) {
      liveDrag = { ...liveDrag, polled: [...liveDrag.polled, { at: now, offset: liveDrag.offset, line, box: boxTop }].slice(-POLLED_LIMIT) }
    }
  }
  return { kind: 'underlay', line, lineIndent: liveDrag?.mark?.indent === true, box, isPressed: liveDrag !== null, ...(drawsSnapped() ? { isSnapped: true } : {}) }
}

export const isDragLive = () => liveDrag !== null
