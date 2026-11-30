import type { DropMark, Status, StatusDef, Task } from '../../types'

import { shownStatusOf } from '../statuses/list'
import { isTopLevel, parentOf, subtasksOf } from '../tasks/subtasks'
import { DROP_REACH, GAP_HEIGHT, GROUP_HEIGHT, HAIRLINE_HEIGHT, NEST_EDGE, ROW_HEIGHT } from '../theme'
import { round2, round3 } from '../util'

type DropSlot = { status: Status; at: number; index: number; boundary: number; ids: string[] }
type DropHeader = { status: Status; top: number }
type DropRow = { id: string; top: number; isTopLevel: boolean }
type DropZone = { from: number; to: number }

const slotsAlong = (members: readonly Task[], tops: readonly number[], ends: readonly number[], status: Status, draggedId: string): DropSlot[] => {
  const ids = members.map(task => task.id)
  const dragged = ids.indexOf(draggedId)
  return ids.concat(['']).map((_, at) => {
    const before = tops[at]
    const boundary = before === undefined ? (ends[at - 1] ?? 0) : at === 0 ? before : before - HAIRLINE_HEIGHT / 2
    return { status, at, index: dragged >= 0 && dragged < at ? at - 1 : at, boundary, ids }
  })
}

const subtaskSlots = (list: readonly Task[], task: Task, parentId: string): DropSlot[] => {
  const siblings = subtasksOf(list, parentId)
  const step = ROW_HEIGHT + HAIRLINE_HEIGHT
  const draggedTop = siblings.findIndex(one => one.id === task.id) * step
  const tops = siblings.map((_, index) => index * step)
  return slotsAlong(siblings, tops, tops.map(top => top + ROW_HEIGHT), task.status, task.id).map(slot => ({ ...slot, boundary: round2(slot.boundary - draggedTop) }))
}

export type DropLayout = { slots: DropSlot[]; siblingSlots: DropSlot[]; siblingZone: DropZone | null; rows: DropRow[]; headers: DropHeader[]; draggedTop: number; height: number }

export const dropLayout = (list: readonly Task[], statuses: readonly StatusDef[], folded: readonly Status[], draggedId: string, expanded: readonly string[] = []): DropLayout => {
  const draggedTask = list.find(task => task.id === draggedId)
  const parent = draggedTask === undefined ? undefined : parentOf(list, draggedTask)
  const rowTops = new Map<string, number>()
  const slots: DropSlot[] = []
  const headers: DropHeader[] = []
  const rows: DropRow[] = []
  let y = 0
  statuses.forEach(({ id: status }, order) => {
    const members = list.filter(task => shownStatusOf(statuses, task.status).id === status && isTopLevel(list, task))
    if (order > 0) y += GAP_HEIGHT
    headers.push({ status, top: y })
    y += GROUP_HEIGHT
    if (folded.includes(status) || members.length === 0) return
    const ends: number[] = []
    const tops = members.map((member, index) => {
      if (index > 0) y += HAIRLINE_HEIGHT
      const top = y
      rowTops.set(member.id, top)
      rows.push({ id: member.id, top, isTopLevel: true })
      y += ROW_HEIGHT
      if (expanded.includes(member.id)) {
        for (const kid of subtasksOf(list, member.id)) {
          y += HAIRLINE_HEIGHT
          rowTops.set(kid.id, y)
          rows.push({ id: kid.id, top: y, isTopLevel: false })
          y += ROW_HEIGHT
        }
      }
      ends.push(y)
      return top
    })
    slots.push(...slotsAlong(members, tops, ends, status, draggedId))
  })
  if (draggedTask !== undefined && parent !== undefined) {
    const siblings = subtasksOf(list, parent.id)
    const tops = siblings.map(one => rowTops.get(one.id))
    if (tops.some(top => top === undefined)) return { slots: [], siblingSlots: subtaskSlots(list, draggedTask, parent.id), siblingZone: null, rows: [], headers: [], draggedTop: 0, height: y }
    const known = tops.map(top => top ?? 0)
    const siblingSlots = slotsAlong(siblings, known, known.map(top => top + ROW_HEIGHT), draggedTask.status, draggedId)
    const siblingZone = { from: (rowTops.get(parent.id) ?? 0) + ROW_HEIGHT - NEST_EDGE, to: (known[known.length - 1] ?? 0) + ROW_HEIGHT }
    return { slots, siblingSlots, siblingZone, rows, headers, draggedTop: rowTops.get(draggedId) ?? 0, height: y }
  }
  return { slots, siblingSlots: [], siblingZone: null, rows, headers, draggedTop: rowTops.get(draggedId) ?? 0, height: y }
}

export const changesNothing = (slot: DropSlot, draggedId: string) => {
  const at = slot.ids.indexOf(draggedId)
  return at >= 0 && (slot.at === at || slot.at === at + 1)
}

export const probeOf = (layout: DropLayout, offset: number, grip = ROW_HEIGHT / 2) => layout.draggedTop + grip + offset

const nearestSlot = (slots: readonly DropSlot[], probe: number) => {
  let best: DropSlot | undefined
  let distance = DROP_REACH
  for (const slot of slots) {
    const gap = Math.abs(slot.boundary - probe)
    if (gap < distance) {
      distance = gap
      best = slot
    }
  }
  return best
}

export type DropChoice =
  | { kind: 'slot'; slot: DropSlot; isSibling: boolean; mark: DropMark | null }
  | { kind: 'header'; status: Status; mark: DropMark | null }
  | { kind: 'nest'; parentId: string; mark: DropMark | null }

const headerChanges = (list: readonly Task[], statuses: readonly StatusDef[], dragged: Task, status: Status) => {
  if (!isTopLevel(list, dragged) || shownStatusOf(statuses, dragged.status).id !== status) return true
  const first = list.find(task => shownStatusOf(statuses, task.status).id === status && isTopLevel(list, task))
  return first?.id !== dragged.id
}

const nestTarget = (layout: DropLayout, list: readonly Task[], dragged: Task, probe: number) => {
  if (subtasksOf(list, dragged.id).length > 0) return undefined
  return layout.rows.find(row => row.isTopLevel && row.id !== dragged.id && probe >= row.top + NEST_EDGE && probe <= row.top + ROW_HEIGHT - NEST_EDGE)
}

const slotChoice = (slot: DropSlot | undefined, draggedId: string, isSibling: boolean): DropChoice | undefined => {
  if (slot === undefined) return undefined
  const mark = changesNothing(slot, draggedId) ? null : isSibling ? { line: round3(slot.boundary), indent: true } : { line: round3(slot.boundary) }
  return { kind: 'slot', slot, isSibling, mark }
}

export const chooseDrop = (layout: DropLayout, list: readonly Task[], statuses: readonly StatusDef[], draggedId: string, probe: number): DropChoice | undefined => {
  const dragged = list.find(task => task.id === draggedId)
  if (dragged === undefined) return undefined
  const header = layout.headers.find(one => probe >= one.top && probe < one.top + GROUP_HEIGHT)
  if (header !== undefined) {
    const mark = headerChanges(list, statuses, dragged, header.status) ? { box: { top: round3(header.top), height: GROUP_HEIGHT } } : null
    return { kind: 'header', status: header.status, mark }
  }
  const target = nestTarget(layout, list, dragged, probe)
  if (target !== undefined) {
    const mark = dragged.parentId === target.id ? null : { box: { top: round3(target.top), height: ROW_HEIGHT } }
    return { kind: 'nest', parentId: target.id, mark }
  }
  const zone = layout.siblingZone
  if (layout.siblingSlots.length > 0 && (zone === null || (probe >= zone.from && probe < zone.to))) return slotChoice(nearestSlot(layout.siblingSlots, probe), draggedId, true)
  return slotChoice(nearestSlot(layout.slots, probe), draggedId, false)
}
