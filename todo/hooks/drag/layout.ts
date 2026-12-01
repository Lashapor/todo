import type { DayFolds, DropMark, GroupFilter, Status, StatusDef, Task } from '../../types'

import { shownStatusOf } from '../statuses/list'
import { isDayFolded, NO_DAY_FOLDS } from '../tasks/day-folds'
import { activeFilter, groupRows, isFiltering } from '../tasks/group-filter'
import { dayBuckets } from '../tasks/model'
import { isTopLevel, parentOf, subtasksOf } from '../tasks/subtasks'
import { DAY_HEIGHT, DROP_REACH, GAP_HEIGHT, GROUP_HEIGHT, HAIRLINE_HEIGHT, NEST_EDGE, ROW_HEIGHT } from '../theme'
import { round2, round3 } from '../util'

type DropSlot = { status: Status; at: number; index: number; boundary: number; ids: string[] }
type DropHeader = { status: Status; top: number }
type DropRow = { id: string; top: number; isTopLevel: boolean }
type DropZone = { from: number; to: number }
type DropBucket = DropZone & { status: Status; ids: string[] }
type DropRegion = DropZone & { status: Status }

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

const statusIndexAt = (statusIds: readonly string[], bucketIds: readonly string[], at: number, draggedId: string) => {
  const others = statusIds.filter(id => id !== draggedId)
  const after = bucketIds.slice(at).find(id => id !== draggedId)
  if (after !== undefined) return others.indexOf(after)
  const before = bucketIds.slice(0, at).filter(id => id !== draggedId).pop()
  return before !== undefined ? others.indexOf(before) + 1 : Math.max(0, statusIds.indexOf(draggedId))
}

export type DropLayout = {
  slots: DropSlot[]
  siblingSlots: DropSlot[]
  siblingZone: DropZone | null
  rows: DropRow[]
  headers: DropHeader[]
  buckets: DropBucket[]
  regions: DropRegion[]
  draggedTop: number
  height: number
}

export const dropLayout = (
  list: readonly Task[],
  statuses: readonly StatusDef[],
  folded: readonly Status[],
  draggedId: string,
  expanded: readonly string[] = [],
  dated: readonly Status[] = [],
  dayFolds: DayFolds = NO_DAY_FOLDS,
  filters: Readonly<Record<Status, GroupFilter>> = {},
  showsPriorities = false,
): DropLayout => {
  const draggedTask = list.find(task => task.id === draggedId)
  const parent = draggedTask === undefined ? undefined : parentOf(list, draggedTask)
  const rowTops = new Map<string, number>()
  const slots: DropSlot[] = []
  const headers: DropHeader[] = []
  const rows: DropRow[] = []
  const buckets: DropBucket[] = []
  const regions: DropRegion[] = []
  let y = 0
  const placeRows = (members: readonly Task[]) => {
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
    return { tops, ends }
  }
  statuses.forEach(({ id: status }, order) => {
    const all = list.filter(task => shownStatusOf(statuses, task.status).id === status && isTopLevel(list, task))
    const isFiltered = isFiltering(activeFilter(filters[status], all, showsPriorities))
    const members = groupRows(all, filters[status], showsPriorities)
    const statusIds = all.map(task => task.id)
    if (order > 0) y += GAP_HEIGHT
    headers.push({ status, top: y })
    const regionTop = y
    y += GROUP_HEIGHT
    if (folded.includes(status) || members.length === 0) return
    if (!dated.includes(status)) {
      const { tops, ends } = placeRows(members)
      const rowIds = members.map(task => task.id)
      const placed = slotsAlong(members, tops, ends, status, draggedId)
      slots.push(...(isFiltered ? placed.map(slot => ({ ...slot, index: statusIndexAt(statusIds, rowIds, slot.at, draggedId) })) : placed))
      return
    }
    for (const bucket of dayBuckets(members)) {
      const from = y
      y += DAY_HEIGHT
      const ids = bucket.tasks.map(task => task.id)
      if (!isFiltered && isDayFolded(dayFolds, status, bucket.day)) {
        buckets.push({ status, from, to: y, ids })
        continue
      }
      const { tops, ends } = placeRows(bucket.tasks)
      buckets.push({ status, from, to: y, ids })
      if (ids.includes(draggedId)) slots.push(...slotsAlong(bucket.tasks, tops, ends, status, draggedId).map(slot => ({ ...slot, index: statusIndexAt(statusIds, ids, slot.at, draggedId) })))
    }
    regions.push({ status, from: regionTop, to: y })
  })
  if (draggedTask !== undefined && parent !== undefined) {
    const siblings = subtasksOf(list, parent.id)
    const tops = siblings.map(one => rowTops.get(one.id))
    if (tops.some(top => top === undefined)) return { slots: [], siblingSlots: subtaskSlots(list, draggedTask, parent.id), siblingZone: null, rows: [], headers: [], buckets: [], regions: [], draggedTop: 0, height: y }
    const known = tops.map(top => top ?? 0)
    const siblingSlots = slotsAlong(siblings, known, known.map(top => top + ROW_HEIGHT), draggedTask.status, draggedId)
    const siblingZone = { from: (rowTops.get(parent.id) ?? 0) + ROW_HEIGHT - NEST_EDGE, to: (known[known.length - 1] ?? 0) + ROW_HEIGHT }
    return { slots, siblingSlots, siblingZone, rows, headers, buckets, regions, draggedTop: rowTops.get(draggedId) ?? 0, height: y }
  }
  return { slots, siblingSlots: [], siblingZone: null, rows, headers, buckets, regions, draggedTop: rowTops.get(draggedId) ?? 0, height: y }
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

const isMemberOf = (list: readonly Task[], statuses: readonly StatusDef[], dragged: Task, status: Status) => isTopLevel(list, dragged) && shownStatusOf(statuses, dragged.status).id === status

const ownBucket = (layout: DropLayout, status: Status, draggedId: string) => layout.buckets.find(bucket => bucket.status === status && bucket.ids.includes(draggedId))

const headerChanges = (layout: DropLayout, list: readonly Task[], statuses: readonly StatusDef[], dragged: Task, status: Status) => {
  if (!isMemberOf(list, statuses, dragged, status)) return true
  const bucket = ownBucket(layout, status, dragged.id)
  if (bucket !== undefined) return bucket.ids[0] !== dragged.id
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
  const headerChoice = (header: DropHeader): DropChoice => {
    const mark = headerChanges(layout, list, statuses, dragged, header.status) ? { box: { top: round3(header.top), height: GROUP_HEIGHT } } : null
    return { kind: 'header', status: header.status, mark }
  }
  const header = layout.headers.find(one => probe >= one.top && probe < one.top + GROUP_HEIGHT)
  if (header !== undefined) return headerChoice(header)
  const target = nestTarget(layout, list, dragged, probe)
  if (target !== undefined) {
    const mark = dragged.parentId === target.id ? null : { box: { top: round3(target.top), height: ROW_HEIGHT } }
    return { kind: 'nest', parentId: target.id, mark }
  }
  const zone = layout.siblingZone
  if (layout.siblingSlots.length > 0 && (zone === null || (probe >= zone.from && probe < zone.to))) return slotChoice(nearestSlot(layout.siblingSlots, probe), draggedId, true)
  const region = layout.regions.find(one => probe >= one.from && probe < one.to)
  if (region === undefined) return slotChoice(nearestSlot(layout.slots, probe), draggedId, false)
  if (!isMemberOf(list, statuses, dragged, region.status)) {
    const regionHeader = layout.headers.find(one => one.status === region.status)
    return regionHeader === undefined ? undefined : headerChoice(regionHeader)
  }
  const bucket = ownBucket(layout, region.status, draggedId)
  if (bucket === undefined || probe < bucket.from || probe >= bucket.to) return undefined
  return slotChoice(nearestSlot(layout.slots.filter(slot => slot.status === region.status), probe), draggedId, false)
}
