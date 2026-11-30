import type { Task } from '../../types'

import type { ProjectData } from '../storage/file-format'
import { parentOf } from './subtasks'

export const readableId = (key: string, task: Task, list: readonly Task[]) => {
  const parent = parentOf(list, task)
  return parent === undefined ? `${key}-${task.number ?? 0}` : `${key}-${parent.number ?? 0}.${task.subNumber ?? 0}`
}

export const projectNumberId = (key: string, task: Task) => (task.number === undefined ? undefined : `${key}-${task.number}`)

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value > 0

const subNumbersOf = (kids: readonly Task[], counter: unknown) => {
  const used = new Set<number>()
  const numbers = new Map<string, number>()
  for (const kid of kids) {
    if (isCount(kid.subNumber) && !used.has(kid.subNumber)) {
      used.add(kid.subNumber)
      numbers.set(kid.id, kid.subNumber)
    }
  }
  let next = Math.max(isCount(counter) ? counter : 1, ...[...used].map(number => number + 1))
  for (const kid of kids) {
    if (numbers.has(kid.id)) continue
    numbers.set(kid.id, next)
    next += 1
  }
  return { numbers, next }
}

export const numbered = (data: ProjectData): ProjectData => {
  const isSub = (task: Task) => parentOf(data.tasks, task) !== undefined
  const byAge = data.tasks.map((task, index) => ({ task, index })).sort((a, b) => a.task.createdAt - b.task.createdAt || a.index - b.index)
  const used = new Set<number>()
  const numbers = new Map<string, number>()
  for (const { task } of byAge) {
    const number = task.number
    if (!isCount(number) || used.has(number)) continue
    used.add(number)
    if (!isSub(task)) numbers.set(task.id, number)
  }
  let next = Math.max(data.nextNumber ?? 1, ...[...used].map(number => number + 1))
  for (const { task } of byAge) {
    if (isSub(task) || numbers.has(task.id)) continue
    numbers.set(task.id, next)
    next += 1
  }
  const subNumbers = new Map<string, number>()
  const counters = new Map<string, number>()
  for (const parent of data.tasks) {
    const kids = data.tasks.filter(task => task.parentId === parent.id && isSub(task))
    if (kids.length === 0) continue
    const assigned = subNumbersOf(kids, parent.nextSubNumber)
    assigned.numbers.forEach((number, id) => subNumbers.set(id, number))
    counters.set(parent.id, assigned.next)
  }
  const withNumbers = (task: Task): Task => {
    const number = numbers.get(task.id)
    const subNumber = subNumbers.get(task.id)
    const counter = counters.get(task.id)
    return {
      ...task,
      ...(number !== undefined && task.number !== number ? { number } : {}),
      ...(subNumber !== undefined && task.subNumber !== subNumber ? { subNumber } : {}),
      ...(counter !== undefined && task.nextSubNumber !== counter ? { nextSubNumber: counter } : {}),
    }
  }
  return { ...data, nextNumber: next, tasks: data.tasks.map(task => (numbers.has(task.id) || subNumbers.has(task.id) || counters.has(task.id) ? withNumbers(task) : task)) }
}
