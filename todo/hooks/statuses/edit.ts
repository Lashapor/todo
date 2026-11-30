import type { EngineInterface } from 'claude-code'

import type { ColorName, Status, StatusDef } from '../../types'

import { colorsOf } from '../settings/model'
import { statusesNow, writeSettings } from '../settings/store'
import {
  clearProjectError,
  forgetDraft,
  readPathDrafts,
  readPendingStatusRemove,
  setProjectError,
  updateFieldRound,
  updatePendingStatusRemove,
} from '../state'
import {
  ANCHOR_STATUSES,
  cleanStatusName,
  freeColor,
  isDone,
  isKnownStatus,
  NEW_STATUS_ID,
  newStatusId,
  statusHolder,
  statusKey,
  statusOf,
  statusTakenMessage,
} from './list'

function changeStatuses($: EngineInterface, change: (list: StatusDef[]) => StatusDef[]) {
  return writeSettings($, known => {
    const statuses = change(known.statuses)
    const removed = known.statuses.filter(one => !statuses.some(kept => kept.id === one.id)).map(one => one.id)
    const grouped = known.groupByDate === undefined ? {} : { groupByDate: known.groupByDate.filter(id => !removed.includes(id)) }
    return { ...known, statuses, colors: colorsOf(statuses), ...grouped }
  })
}

export function setColor($: EngineInterface, status: Status, name: ColorName) {
  return changeStatuses($, list => list.map(one => (one.id === status ? { ...one, color: name } : one)))
}

async function resetStatusField($: EngineInterface, id: string) {
  await forgetDraft($, statusKey(id))
  await updateFieldRound($, round => round + 1)
}

export async function renameStatus($: EngineInterface, id: string, text: string) {
  const name = cleanStatusName(text)
  const statuses = await statusesNow($)
  const current = statusOf(statuses, id)
  if (current === undefined || name === '' || name === current.name) {
    await clearProjectError($, statusKey(id))
    return resetStatusField($, id)
  }
  const holder = statusHolder(statuses, name, id)
  if (holder !== undefined) return setProjectError($, statusKey(id), statusTakenMessage(holder))
  await clearProjectError($, statusKey(id))
  await changeStatuses($, list => list.map(one => (one.id === id ? { ...one, name } : one)))
  return resetStatusField($, id)
}

export async function addStatus($: EngineInterface, text: string) {
  const name = cleanStatusName(text)
  if (name === '') return undefined
  const statuses = await statusesNow($)
  const holder = statusHolder(statuses, name)
  if (holder !== undefined) return setProjectError($, statusKey(NEW_STATUS_ID), statusTakenMessage(holder))
  await clearProjectError($, statusKey(NEW_STATUS_ID))
  const added: StatusDef = { id: newStatusId(name, statuses), name, color: freeColor(statuses) }
  await changeStatuses($, list => {
    const doneAt = list.findIndex(one => isDone(one.id))
    const at = doneAt < 0 ? list.length : doneAt
    return [...list.slice(0, at), added, ...list.slice(at)]
  })
  $.ui.toast(`Added the status "${name}"`)
  return resetStatusField($, NEW_STATUS_ID)
}

export async function saveStatus($: EngineInterface, id: string) {
  const typed = (await readPathDrafts($))[statusKey(id)]
  if (typeof typed !== 'string') return undefined
  return id === NEW_STATUS_ID ? addStatus($, typed) : renameStatus($, id, typed)
}

export async function askStatusRemove($: EngineInterface, id: string) {
  if (ANCHOR_STATUSES.includes(id) || !isKnownStatus(await statusesNow($), id)) return
  await updatePendingStatusRemove($, () => id)
}

export async function confirmStatusRemove($: EngineInterface) {
  const id = await readPendingStatusRemove($)
  await updatePendingStatusRemove($, () => null)
  if (id === null || ANCHOR_STATUSES.includes(id)) return
  const removed = statusOf(await statusesNow($), id)
  if (removed === undefined) return
  await changeStatuses($, list => list.filter(one => one.id !== id))
  await clearProjectError($, statusKey(id))
  $.ui.toast(`Removed the status "${removed.name}". Its tasks show in the first group until their status is changed.`)
}
