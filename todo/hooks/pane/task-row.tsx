import type { EngineInterface } from 'claude-code'

import type { ListPart, Task } from '../../types'

import { TEXT_SIZE } from '../settings/model'
import { toggleMenu, updateExpandedIds, updateSelectedIds } from '../state'
import { chipOf, isDone, shownStatusOf } from '../statuses/list'
import { chatLinkOf } from '../chat/link'
import { openTask, toggleFinished } from '../tasks/actions'
import { PRIORITY } from '../tasks/model'
import { CARD_BORDER_COLUMNS, CARD_BORDER_LINES, CARD_EDGE, CARD_GAP, DIVIDER, HAIRLINE_HEIGHT, MENU_DROP, ROW_HEIGHT } from '../theme'
import { round2, toggleId } from '../util'
import type { View } from '../view'
import type { Menus } from './menus'
import type { OpenedTask } from './opened-task'

export function taskRowOf($: EngineInterface, v: View, menus: Menus, opened: OpenedTask) {
  const { Box, Button, canDrag, currentMenu, idOf, idWidth, isExpanded, isFloating, isSelecting, isTerminal, isTracing, open, part, selected, shownOf, sizes, statuses, subtaskCount, visibleSubtasks } = v
  const { floatingMenu, inlineMenu, menuRight } = menus
  const { cardParts, openedTask } = opened

  const rowPart = (task: Task, indent = false): ListPart => ({
    kind: 'row',
    id: task.id,
    title: task.title,
    hasNotes: task.description.trim() !== '',
    status: chipOf(task.status, statuses),
    priority: PRIORITY[task.priority],
    taskType: task.type,
    titleSize: TEXT_SIZE.title[sizes.title],
    isTracing,
    taskId: idOf(task),
    idWidth,
    isLinked: chatLinkOf(task.chat) !== undefined,
    isFaded: open.length > 0 && !open.includes(task.id) && !(isFloating && task.parentId !== undefined && open.includes(task.parentId)),
    canDrag,
    indent,
    subtasks: subtaskCount(task),
    isFinished: isDone(task.status),
    isSelected: selected.includes(task.id),
    isSelecting,
    isOpen: open.includes(task.id),
    isCompact: isTerminal,
  })

  const plainRow = (task: Task) => (
    <Box flexDirection="row" alignItems="center" gap="xs" paddingX="xs">
      <Button key={`check-${task.id}`} plain label={isDone(task.status) ? '✓' : '○'} onPress={() => toggleFinished($, task.id)} />
      <Box flexGrow={1}>
        <Button key={`open-${task.id}`} plain label={task.title} onPress={() => openTask($, task.id)} />
      </Box>
      {subtaskCount(task) !== null && (
        <Button
          key={`subtasks-${task.id}`}
          plain
          dimColor
          label={`${subtaskCount(task)?.done ?? 0}/${subtaskCount(task)?.total ?? 0}`}
          onPress={() => updateExpandedIds($, ids => toggleId(ids, task.id))}
        />
      )}
      <Button key={`prio-${task.id}`} plain dimColor label={PRIORITY[task.priority].label} onPress={() => toggleMenu($, task.id, 'priority')} />
      <Button key={`status-${task.id}`} plain label={shownStatusOf(statuses, task.status).name} onPress={() => toggleMenu($, task.id, 'status')} />
      <Button
        key={`select-${task.id}`}
        plain
        dimColor
        label={selected.includes(task.id) ? '●' : '○'}
        onPress={() => updateSelectedIds($, ids => toggleId(ids, task.id))}
      />
    </Box>
  )

  const kidRowsOf = (task: Task) =>
    isExpanded(task) ? visibleSubtasks(task).flatMap((kid, index) => [...(index === 0 ? [] : [hairline(`line-${kid.id}`)]), row(kid, true)]) : []

  const card = (task: Task, rowMenu: 'status' | 'priority' | undefined, current: string, indent: boolean) => {
    return (
      <Box key={`task-${task.id}`} flexDirection="column" position="relative" paddingY={CARD_GAP}>
        <Box key={`card-${task.id}`} flexDirection="column" borderStyle="single" borderColor={CARD_EDGE} padding={0} overflow="hidden">
          {part(`row-${task.id}`, rowPart(task, indent), ROW_HEIGHT)}
          <Box key={`opened-${task.id}`} flexDirection="column">
            {cardParts(task, kidRowsOf(task))}
          </Box>
        </Box>
        {rowMenu !== undefined && floatingMenu(task.id, rowMenu, current, round2(CARD_GAP / 2 + CARD_BORDER_LINES + ROW_HEIGHT + MENU_DROP), round2(menuRight(rowMenu) + CARD_BORDER_COLUMNS))}
      </Box>
    )
  }

  const row = (task: Task, indent = false) => {
    const rowMenu = currentMenu !== null && currentMenu.kind !== 'project' && currentMenu.taskId === task.id ? currentMenu.kind : undefined
    const current = rowMenu === 'status' ? shownOf(task) : task.priority
    if (isFloating && open.includes(task.id)) return card(task, rowMenu, current, indent)
    return (
      <Box key={`task-${task.id}`} flexDirection="column" {...(isFloating ? { position: 'relative' as const } : {})}>
        {part(`row-${task.id}`, rowPart(task, indent), isTerminal ? 1 : ROW_HEIGHT) ?? plainRow(task)}
        {!isFloating && rowMenu !== undefined && inlineMenu(task.id, rowMenu, current)}
        {open.includes(task.id) && openedTask(task)}
        {isFloating && rowMenu !== undefined && floatingMenu(task.id, rowMenu, current, round2(ROW_HEIGHT + MENU_DROP), menuRight(rowMenu))}
      </Box>
    )
  }

  const hairline = (key: string) => <Box key={key} height={HAIRLINE_HEIGHT} flexShrink={0} backgroundColor={DIVIDER} />

  return { row, hairline }
}

export type TaskRow = ReturnType<typeof taskRowOf>
