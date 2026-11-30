import type { DayFolds, Level, Priority, Status, Task, TaskType, TypeCount } from '../../types'

import { DONE_STATUS, isStatus } from '../statuses/list'
import { isDay, localDayOf, MONTH_SHORT, parseDay } from './dates'

export const PRIORITY: Record<Priority, Level> = {
  high: { label: 'High', name: 'high' },
  medium: { label: 'Medium', name: 'medium' },
  low: { label: 'Low', name: 'low' },
}
export const PRIORITY_ORDER: readonly Priority[] = ['high', 'medium', 'low']
export const TYPE_LABEL: Record<TaskType, string> = { epic: 'Epic', feature: 'Feature', bug: 'Bug' }
export const TYPE_ORDER: readonly TaskType[] = ['epic', 'feature', 'bug']
export const NEXT_TYPE: Record<TaskType, TaskType> = { feature: 'bug', bug: 'epic', epic: 'feature' }

export const isPriority = (value: unknown): value is Priority => PRIORITY_ORDER.includes(value as Priority)

const isTask = (value: unknown): value is Task => {
  if (typeof value !== 'object' || value === null) return false
  const task = value as Task
  return (
    typeof task.id === 'string' &&
    typeof task.title === 'string' &&
    typeof task.description === 'string' &&
    isStatus(task.status) &&
    isPriority(task.priority) &&
    typeof task.createdAt === 'number'
  )
}

const withType = (task: Task): Task => {
  const { parentId, ...rest } = task
  return { ...rest, type: TYPE_ORDER.includes(task.type) ? task.type : 'feature', ...(typeof parentId === 'string' && parentId !== task.id ? { parentId } : {}) }
}

export const tasksFrom = (value: unknown): Task[] => (Array.isArray(value) ? value.filter(isTask).map(withType) : [])
export const collapsedFrom = (value: unknown): Status[] => (Array.isArray(value) ? value.filter(isStatus) : [DONE_STATUS])

const dayKeysFrom = (value: unknown): string[] => (Array.isArray(value) ? value.filter((one): one is string => typeof one === 'string') : [])

export const dayFoldsFrom = (folded: unknown, opened: unknown): DayFolds => ({ folded: dayKeysFrom(folded), opened: dayKeysFrom(opened) })

export const formatDate = (value: number | string) => {
  const day = parseDay(typeof value === 'number' ? localDayOf(value) : value)
  return day === undefined ? '' : `${MONTH_SHORT[day.month - 1]} ${day.date}, ${day.year}`
}

export const meetingDayOf = (task: Task) => (isDay(task.meetingDate) ? task.meetingDate : localDayOf(task.createdAt))

export type DayBucket = { day: string; tasks: Task[] }

export const dayBuckets = (members: readonly Task[]): DayBucket[] => {
  const buckets: DayBucket[] = []
  for (const task of members) {
    const day = meetingDayOf(task)
    const bucket = buckets.find(one => one.day === day)
    if (bucket === undefined) buckets.push({ day, tasks: [task] })
    else bucket.tasks.push(task)
  }
  return buckets.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))
}

const rankOf = <T extends string>(order: readonly T[], value: T) => order.indexOf(value)
const byPriorityThenNewest = (a: Task, b: Task) =>
  rankOf(PRIORITY_ORDER, a.priority) - rankOf(PRIORITY_ORDER, b.priority) || b.createdAt - a.createdAt
export const inOldOrder = (list: readonly Task[]) => [...list].sort(byPriorityThenNewest)

export const isTaskType = (value: unknown): value is TaskType => TYPE_ORDER.includes(value as TaskType)

export const typeCounts = (members: readonly Task[]): TypeCount[] =>
  TYPE_ORDER.map(type => ({ type, count: members.filter(task => task.type === type).length })).filter(entry => entry.count > 0)
