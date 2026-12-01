import type { EngineInterface } from 'claude-code'

import type { DragMessage, Status, StatusDef, Task } from '../../types'

import { datedStatusesNow, showsPrioritiesNow, statusesNow } from '../settings/store'
import { readActiveFilters, readCollapsed, readDayFolds, readExpandedIds, readOpenIds, readTasks, updateExpandedIds } from '../state'
import { shownStatusOf } from '../statuses/list'
import { mutateTasks, statusPatch } from '../tasks/mutate'
import { isTopLevel, parentOf } from '../tasks/subtasks'
import { logDrag } from './debug-log'
import { chooseDrop, dropLayout, probeOf } from './layout'
import type { DropChoice } from './layout'
import { endLiveDrag } from './live'

const moveTask = (list: readonly Task[], statuses: readonly StatusDef[], id: string, status: Status, index: number) => {
  const task = list.find(one => one.id === id)
  if (task === undefined) return [...list]
  const shownOf = (one: Task) => shownStatusOf(statuses, one.status).id
  const rest = list.filter(one => one.id !== id)
  const parent = parentOf(list, task)
  const moved = parent !== undefined || shownOf(task) === status ? task : { ...task, ...statusPatch(task, status) }
  const members = parent !== undefined ? rest.filter(one => one.parentId === parent.id) : rest.filter(one => shownOf(one) === status && isTopLevel(list, one))
  const anchor = members[index]
  const last = members[members.length - 1]
  const at = anchor !== undefined ? rest.indexOf(anchor) : last !== undefined ? rest.indexOf(last) + 1 : 0
  return [...rest.slice(0, at), moved, ...rest.slice(at)]
}

const unnestTask = (list: readonly Task[], statuses: readonly StatusDef[], id: string, status: Status, index: number) => {
  const task = list.find(one => one.id === id)
  if (task === undefined) return [...list]
  const { parentId: _parent, subNumber: _sub, ...loose } = task
  const shownOf = (one: Task) => shownStatusOf(statuses, one.status).id
  const moved: Task = shownOf(task) === status ? loose : { ...loose, ...statusPatch(loose, status) }
  const rest = list.filter(one => one.id !== id)
  const members = rest.filter(one => shownOf(one) === status && isTopLevel(rest, one))
  const anchor = members[index]
  const last = members[members.length - 1]
  const at = anchor !== undefined ? rest.indexOf(anchor) : last !== undefined ? rest.indexOf(last) + 1 : 0
  return [...rest.slice(0, at), moved, ...rest.slice(at)]
}

const nestTask = (list: readonly Task[], id: string, parentId: string) => {
  const task = list.find(one => one.id === id)
  if (task === undefined || task.parentId === parentId) return [...list]
  const { subNumber: _sub, ...rest0 } = task
  const moved: Task = { ...rest0, parentId }
  const rest = list.filter(one => one.id !== id)
  const kids = rest.filter(one => one.parentId === parentId)
  const anchor = kids[kids.length - 1] ?? rest.find(one => one.id === parentId)
  const at = anchor === undefined ? rest.length : rest.indexOf(anchor) + 1
  return [...rest.slice(0, at), moved, ...rest.slice(at)]
}

const appliedDrop = (list: readonly Task[], statuses: readonly StatusDef[], id: string, choice: DropChoice) => {
  const task = list.find(one => one.id === id)
  const isSubtask = task !== undefined && parentOf(list, task) !== undefined
  if (choice.kind === 'nest') return nestTask(list, id, choice.parentId)
  if (choice.kind === 'header') return isSubtask ? unnestTask(list, statuses, id, choice.status, 0) : moveTask(list, statuses, id, choice.status, 0)
  if (isSubtask && !choice.isSibling) return unnestTask(list, statuses, id, choice.slot.status, choice.slot.index)
  return moveTask(list, statuses, id, choice.slot.status, choice.slot.index)
}

const decisionOf = (list: readonly Task[], id: string, choice: DropChoice) => {
  if (choice.kind !== 'slot') return { decision: choice.kind, target: choice.kind === 'nest' ? { parentId: choice.parentId } : { status: choice.status, index: 0 } }
  const task = list.find(one => one.id === id)
  const isUnnest = task !== undefined && parentOf(list, task) !== undefined && !choice.isSibling
  return { decision: isUnnest ? 'unnest' : 'moved', target: { status: choice.slot.status, index: choice.slot.index } }
}

export async function onDrag($: EngineInterface, message: DragMessage) {
  const at = await $.clock.now()
  const polled = endLiveDrag()?.polled ?? []
  const log = (decision: string, extra: Record<string, unknown> = {}) =>
    logDrag($, { at, task: message.drag, phase: message.phase, offset: message.offset, trace: message.trace, polled, decision, ...extra })
  if (message.phase === 'cancel') return log('cancelled')
  if ((await readOpenIds($)).length > 0) return log('ignored: a task is open')
  const list = await readTasks($)
  const statuses = await statusesNow($)
  const layout = dropLayout(list, statuses, await readCollapsed($), message.drag, await readExpandedIds($), await datedStatusesNow($), await readDayFolds($), await readActiveFilters($), await showsPrioritiesNow($))
  const choice = chooseDrop(layout, list, statuses, message.drag, probeOf(layout, message.offset, message.grip))
  if (choice === undefined) return log('ignored: released away from every drop position')
  if (choice.mark === null && choice.kind === 'nest') return log('ignored: already a subtask of that task')
  const { decision, target } = decisionOf(list, message.drag, choice)
  await log(decision, target)
  const updatedAt = await $.clock.now()
  await mutateTasks($, all => appliedDrop(all, statuses, message.drag, choice).map(task => (task.id === message.drag ? { ...task, updatedAt } : task)))
  if (choice.kind === 'nest') await updateExpandedIds($, ids => (ids.includes(choice.parentId) ? ids : [...ids, choice.parentId]))
}
