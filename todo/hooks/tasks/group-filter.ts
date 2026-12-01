import type { FilterChip, FilterKind, GroupFilter, Priority, Status, StatusDef, Task, TaskType } from '../../types'

import { shownStatusOf } from '../statuses/list'
import { isPriority, isTaskType, PRIORITY, PRIORITY_ORDER, TYPE_LABEL, TYPE_ORDER } from './model'
import { isTopLevel } from './subtasks'

export const NO_FILTER: GroupFilter = { types: [], priorities: [] }

export const isFiltering = (filter: GroupFilter) => filter.types.length > 0 || filter.priorities.length > 0

export const groupMembers = (list: readonly Task[], statuses: readonly StatusDef[], status: Status) =>
  list.filter(task => shownStatusOf(statuses, task.status).id === status && isTopLevel(list, task))

export const effectiveFilter = (filter: GroupFilter | undefined, members: readonly Task[]): GroupFilter => ({
  types: TYPE_ORDER.filter(type => filter?.types.includes(type) === true && members.some(task => task.type === type)),
  priorities: PRIORITY_ORDER.filter(priority => filter?.priorities.includes(priority) === true && members.some(task => task.priority === priority)),
})

export const activeFilter = (filter: GroupFilter | undefined, members: readonly Task[], showsPriorities: boolean): GroupFilter => {
  const effective = effectiveFilter(filter, members)
  return showsPriorities ? effective : { ...effective, priorities: [] }
}

export const matchesFilter = (task: Task, filter: GroupFilter) =>
  (filter.types.length === 0 || filter.types.includes(task.type)) && (filter.priorities.length === 0 || filter.priorities.includes(task.priority))

export const groupRows = (all: readonly Task[], filter: GroupFilter | undefined, showsPriorities: boolean, members: readonly Task[] = all) => {
  const effective = activeFilter(filter, all, showsPriorities)
  return members.filter(task => matchesFilter(task, effective))
}

export const toggledFilter = (filter: GroupFilter, kind: FilterKind, value: string): GroupFilter => {
  if (kind === 'type' && isTaskType(value)) {
    const types: TaskType[] = filter.types.includes(value) ? filter.types.filter(one => one !== value) : [...filter.types, value]
    return { ...filter, types: TYPE_ORDER.filter(type => types.includes(type)) }
  }
  if (kind === 'priority' && isPriority(value)) {
    const priorities: Priority[] = filter.priorities.includes(value) ? filter.priorities.filter(one => one !== value) : [...filter.priorities, value]
    return { ...filter, priorities: PRIORITY_ORDER.filter(priority => priorities.includes(priority)) }
  }
  return filter
}

export const filterChips = (members: readonly Task[], filter: GroupFilter, showsPriorities: boolean): FilterChip[] => [
  ...TYPE_ORDER.map(type => ({ kind: 'type' as const, value: type, label: TYPE_LABEL[type], count: members.filter(task => task.type === type).length, isSelected: filter.types.includes(type) })),
  ...(showsPriorities ? PRIORITY_ORDER : []).map(priority => ({ kind: 'priority' as const, value: priority, label: PRIORITY[priority].label, count: members.filter(task => task.priority === priority).length, isSelected: filter.priorities.includes(priority) })),
].filter(chip => chip.count > 0 || chip.isSelected)
