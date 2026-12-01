import { drawsSnapped } from '../snap'
import type { EngineInterface } from 'claude-code'

import type { Status, Task } from '../../types'

import { dropLayout } from '../drag/layout'
import { shownStatusOf } from '../statuses/list'
import { toggleDay, toggleGroup } from '../tasks/actions'
import { isDayFolded } from '../tasks/day-folds'
import { activeFilter, filterChips, groupMembers, groupRows, isFiltering } from '../tasks/group-filter'
import { dayBuckets, formatDate, typeCounts } from '../tasks/model'
import type { DayBucket } from '../tasks/model'
import { matchesSearch } from '../tasks/search'
import { isTopLevel } from '../tasks/subtasks'
import {
  CHEVRON,
  CREATE_HEIGHT,
  DAY_HEIGHT,
  ENTRY_HEIGHT,
  FILLER_MIN,
  FILLER_RESERVE,
  GAP_HEIGHT,
  GROUP_HEIGHT,
  GROUP_LABEL_CHAR,
  GROUP_LABEL_PAD,
  groupTintOf,
  HAIRLINE_HEIGHT,
  MENU_DROP,
  menuHeightOf,
  ROW_HEIGHT,
  SECTION_GAP,
} from '../theme'
import { round2 } from '../util'
import type { View } from '../view'
import type { Menus } from './menus'
import type { TaskRow } from './task-row'

export function groupsOf($: EngineInterface, v: View, menus: Menus, rows: TaskRow) {
  const { Box, Button, canDrag, columnFlow, currentMenu, datedStatuses, dayFolds, e, expanded, filters, folded, form, sizes, groupLabelWidth, idOf, inPaintOrder, isExpanded, isFloating, isSearching, isTerminal, list, open, pane, part, query, shownOf, statuses, Text, total, visibleSubtasks } = v
  const { optionsFor } = menus
  const { hairline, row } = rows

  const showsPriorities = sizes.showPriorities === true

  const isFilteringOf = (status: Status) => isFiltering(activeFilter(filters[status], groupMembers(list, statuses, status), showsPriorities))

  const isDayShutOf = (status: Status, day: string) => !isSearching && !isFilteringOf(status) && isDayFolded(dayFolds, status, day)

  const rowsOf = (status: Status, members: readonly Task[]) => groupRows(groupMembers(list, statuses, status), filters[status], showsPriorities, members)

  const membersOf = (status: Status) =>
    list.filter(task => shownOf(task) === status && isTopLevel(list, task) && (matchesSearch(task, query, idOf(task)) || visibleSubtasks(task).length > 0))

  const isDrawn = (members: readonly Task[]) => members.length > 0 || (!isSearching && total > 0)

  const group = (status: Status) => {
    const members = membersOf(status)
    if (!isDrawn(members)) return undefined
    const isFolded = folded.includes(status) && !isSearching
    const shown = shownStatusOf(statuses, status)
    const tint = groupTintOf(shown.color)
    const filter = activeFilter(filters[status], groupMembers(list, statuses, status), showsPriorities)
    const shownRows = rowsOf(status, members)
    const header = part(
      `group-${status}`,
      {
        kind: 'group',
        status,
        label: shown.name,
        labelWidth: groupLabelWidth,
        count: members.length,
        types: typeCounts(members),
        chips: filterChips(members, filter, showsPriorities),
        ownLabelWidth: round2(shown.name.length * GROUP_LABEL_CHAR + GROUP_LABEL_PAD),
        hasFilter: isFiltering(filter),
        fill: isFolded ? tint.folded : tint.open,
        hoverFill: tint.hover,
        isFolded,
        isCompact: isTerminal,
      },
      isTerminal ? 1 : GROUP_HEIGHT,
    ) ?? (
      <Button
        key={`group-${status}`}
        plain
        label={`${isFolded ? CHEVRON.closed : CHEVRON.open}  ${shown.name}   ${members.length}`}
        onPress={() => toggleGroup($, status)}
      />
    )
    const withKids = (task: Task, index: number) => [
      ...(index === 0 || isTerminal ? [] : [hairline(`line-${task.id}`)]),
      row(task),
      ...(isExpanded(task) && !(isFloating && open.includes(task.id)) ? visibleSubtasks(task).flatMap(kid => [...(isTerminal ? [] : [hairline(`line-${kid.id}`)]), row(kid, true)]) : []),
    ]
    const dayHeader = (bucket: DayBucket, isDayShut: boolean) =>
      part(
        `day-${status}-${bucket.day}`,
        { kind: 'day', status, day: bucket.day, label: formatDate(bucket.day), count: bucket.tasks.length, isFolded: isDayShut, height: DAY_HEIGHT, isCompact: isTerminal },
        isTerminal ? 1 : DAY_HEIGHT,
      ) ?? (
        <Button
          key={`day-${status}-${bucket.day}`}
          plain
          dimColor
          label={`${isDayShut ? CHEVRON.closed : CHEVRON.open}  ${formatDate(bucket.day)}   ${bucket.tasks.length}`}
          onPress={() => toggleDay($, status, bucket.day)}
        />
      )
    const byDay = () =>
      dayBuckets(shownRows).flatMap(bucket => {
        const isDayShut = isDayShutOf(status, bucket.day)
        return [dayHeader(bucket, isDayShut), ...(isDayShut ? [] : bucket.tasks.flatMap(withKids))]
      })
    const body = isFolded ? [] : datedStatuses.includes(status) ? byDay() : shownRows.flatMap(withKids)

    return (
      <Box key={`group-box-${status}`} flexDirection={columnFlow}>
        {inPaintOrder([header, ...body])}
      </Box>
    )
  }

  const visualHeights = () => {
    const heights: { id: string; height: number }[] = [{ id: 'entry', height: form === null ? CREATE_HEIGHT : ENTRY_HEIGHT }]
    for (const { id: status } of statuses) {
      const members = membersOf(status)
      if (!isDrawn(members)) continue
      heights.push({ id: `group-${status}`, height: GROUP_HEIGHT + GAP_HEIGHT })
      if (folded.includes(status)) continue
      const shownRows = rowsOf(status, members)
      const buckets = datedStatuses.includes(status) ? dayBuckets(shownRows) : [{ day: '', tasks: shownRows }]
      for (const bucket of buckets) {
        if (bucket.day !== '') heights.push({ id: `day-${status}-${bucket.day}`, height: DAY_HEIGHT })
        if (bucket.day !== '' && isDayShutOf(status, bucket.day)) continue
        for (const task of bucket.tasks) heights.push({ id: task.id, height: ROW_HEIGHT + HAIRLINE_HEIGHT })
      }
    }
    return heights
  }

  const overhang = () => {
    if (!isFloating || currentMenu === null) return 0
    const heights = pane === 'list' ? visualHeights() : []
    const anchor = currentMenu.kind === 'project' ? -1 : heights.findIndex(entry => entry.id === currentMenu.taskId)
    if (currentMenu.kind !== 'project' && anchor < 0) return 0
    const below = heights.slice(anchor + 1).reduce((sum, entry) => sum + entry.height, 0)
    const count = optionsFor(currentMenu.kind).length
    return round2(Math.max(0, menuHeightOf(count) + MENU_DROP - below))
  }

  const empty = (
    <Box key="empty" flexDirection="column" gap="xs" paddingY="md" alignItems="center">
      <Text weight="medium">No tasks yet</Text>
      <Text size="footnote" dimColor>
        Press + Create to add your first task.
      </Text>
    </Box>
  )

  const noMatch = (
    <Box key="no-match" flexDirection="column" paddingY="md" alignItems="center">
      <Text weight="medium">No tasks match</Text>
    </Box>
  )

  const filler = part('filler', { kind: 'filler' }, Math.max(FILLER_MIN, e.props.scroll.bodyRows - visualHeights().reduce((sum, one) => sum + one.height, 0) - FILLER_RESERVE))

  const listHeight = dropLayout(list, statuses, folded, '', expanded, datedStatuses, dayFolds, filters, showsPriorities).height
  const underlay =
    canDrag && total > 0 ? (
      <Box key="underlay-box" position="absolute" top={0} left={0} right={0}>
        {part('underlay', { kind: 'underlay', line: null, lineIndent: false, box: null, isPressed: false, ...(drawsSnapped() ? { isSnapped: true } : {}) }, round2(listHeight), '100%')}
      </Box>
    ) : undefined

  const groups = (
    <Box key="groups" flexDirection={columnFlow} gap={SECTION_GAP} {...(isFloating ? { position: 'relative' as const } : {})}>
      {[...(underlay === undefined ? [] : [underlay]), ...inPaintOrder(statuses.map(one => group(one.id)).filter(one => one !== undefined))]}
    </Box>
  )

  return { overhang, empty, noMatch, filler, groups }
}

export type Groups = ReturnType<typeof groupsOf>
