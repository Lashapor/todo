import type { DayFolds, Status, StatusDef, Task } from '../../types'

import { DONE_STATUS, shownStatusOf } from '../statuses/list'
import { meetingDayOf } from './model'
import { isTopLevel } from './subtasks'

export const NO_DAY_FOLDS: DayFolds = { folded: [], opened: [] }

export const dayKey = (status: Status, day: string) => `${status}@${day}`

export const isDayFolded = (folds: DayFolds, status: Status, day: string) => {
  const key = dayKey(status, day)
  if (folds.folded.includes(key)) return true
  if (folds.opened.includes(key)) return false
  return status === DONE_STATUS
}

export const toggledDayFolds = (folds: DayFolds, status: Status, day: string): DayFolds => {
  const key = dayKey(status, day)
  const isFolding = !isDayFolded(folds, status, day)
  const folded = folds.folded.filter(one => one !== key)
  const opened = folds.opened.filter(one => one !== key)
  return isFolding ? { folded: [...folded, key], opened } : { folded, opened: [...opened, key] }
}

export const liveDayFolds = (folds: DayFolds, list: readonly Task[], statuses: readonly StatusDef[]): DayFolds => {
  const live = new Set(list.filter(task => isTopLevel(list, task)).map(task => dayKey(shownStatusOf(statuses, task.status).id, meetingDayOf(task))))
  return { folded: folds.folded.filter(key => live.has(key)), opened: folds.opened.filter(key => live.has(key)) }
}

export const tasksOnDay = (list: readonly Task[], statuses: readonly StatusDef[], status: Status, day: string) =>
  list.filter(task => isTopLevel(list, task) && shownStatusOf(statuses, task.status).id === status && meetingDayOf(task) === day).map(task => task.id)
