import type { Chip, ColorName, Status, StatusDef } from '../../types'

import { COLOR_ORDER, toneOf } from '../theme'

export const TODO_STATUS: Status = 'todo'
export const ONGOING_STATUS: Status = 'ongoing'
export const REVIEW_STATUS: Status = 'review'
export const DONE_STATUS: Status = 'finished'
export const ANCHOR_STATUSES: readonly Status[] = [TODO_STATUS, DONE_STATUS]
export const DEFAULT_TODO: StatusDef = { id: TODO_STATUS, name: 'ToDo', color: 'blue' }
export const DEFAULT_DONE: StatusDef = { id: DONE_STATUS, name: 'Done', color: 'green' }
export const DEFAULT_STATUSES: readonly StatusDef[] = [DEFAULT_TODO, { id: ONGOING_STATUS, name: 'In Progress', color: 'yellow' }, { id: REVIEW_STATUS, name: 'Review', color: 'purple' }, DEFAULT_DONE]
export const LEGACY_STATUSES: readonly Status[] = [TODO_STATUS, ONGOING_STATUS, DONE_STATUS]

export const statusOf = (statuses: readonly StatusDef[], id: Status) => statuses.find(one => one.id === id)
export const shownStatusOf = (statuses: readonly StatusDef[], id: Status): StatusDef => statusOf(statuses, id) ?? statuses[0] ?? DEFAULT_TODO
export const isKnownStatus = (statuses: readonly StatusDef[], value: unknown): value is Status => typeof value === 'string' && statusOf(statuses, value) !== undefined
export const isDone = (status: Status) => status === DONE_STATUS
export const chipOf = (status: Status, statuses: readonly StatusDef[]): Chip => {
  const shown = shownStatusOf(statuses, status)
  return { label: shown.name, ...toneOf(shown.color) }
}

export const isStatus = (value: unknown): value is Status => typeof value === 'string'

export const defaultStatusOf = (id: Status) => DEFAULT_STATUSES.find(one => one.id === id)

export const cleanStatusName = (text: string) => text.replace(/\s+/g, ' ').trim()

export const squashed = (text: string) => text.replace(/\s+/g, '').toLowerCase()
export const statusKey = (id: string) => `status:${id}`
export const NEW_STATUS_ID = 'new'
export const statusHolder = (statuses: readonly StatusDef[], name: string, exceptId?: string) =>
  statuses.find(one => one.id !== exceptId && (squashed(one.name) === squashed(name) || squashed(one.id) === squashed(name)))
export const statusTakenMessage = (holder: StatusDef) => `A status named "${holder.name}" already exists. Pick another name.`

export const newStatusId = (name: string, statuses: readonly StatusDef[]) => {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'status'
  let id = base
  for (let suffix = 2; statuses.some(one => one.id === id); suffix += 1) id = `${base}-${suffix}`
  return id
}

export const freeColor = (statuses: readonly StatusDef[]): ColorName => COLOR_ORDER.find(color => !statuses.some(one => one.color === color)) ?? 'gray'
