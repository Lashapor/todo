import type { Task } from '../../types'

export const parentOf = (list: readonly Task[], task: Task) =>
  task.parentId === undefined ? undefined : list.find(one => one.id === task.parentId && one.parentId === undefined)
export const isTopLevel = (list: readonly Task[], task: Task) => parentOf(list, task) === undefined
export const subtasksOf = (list: readonly Task[], id: string) => list.filter(one => one.parentId === id)
export const withSubtasks = (list: readonly Task[], ids: readonly string[]) => {
  const top = new Set(ids)
  return new Set([...ids, ...list.filter(task => task.parentId !== undefined && top.has(task.parentId) && parentOf(list, task) !== undefined).map(task => task.id)])
}
