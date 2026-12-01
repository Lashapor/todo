import type { ElementTable, EngineInterface, RenderElement, RenderInput, RenderSurface } from 'claude-code'

import type { ListPart, SubtaskCount, Task } from '../types'

import { addToThisChat, openNewChat } from './chat/send'
import { defaultKeyOf, folderName, keyOf } from './projects/keys'
import { datedStatusesOf, settingsFrom } from './settings/model'
import {
  closeCalendar,
  closeMenu,
  readActiveId,
  readCalendar,
  readCollapsed,
  readCreateDraft,
  readDayFolds,
  readDraftProject,
  readDragTracing,
  readEditingIds,
  readEntryRound,
  readFieldDrafts,
  readExpandedIds,
  readFieldRound,
  readGroupFilters,
  readInstructionDrafts,
  readMenu,
  readOpenIds,
  readOpenInfoIds,
  readOpenProjectIds,
  readOpenSections,
  readPathDrafts,
  readPendingDelete,
  readPendingStatusRemove,
  readPendingTaskDelete,
  readProjectErrors,
  readProjectForm,
  readProjects,
  readSearchDrawn,
  readSearchRound,
  readSearchText,
  readSelectedIds,
  readSessionRoot,
  readSettings,
  readShownFields,
  readShortcutIds,
  readTasks,
  readViewMode,
  updateEditingIds,
  updateOpenIds,
  updateSelectedIds,
} from './state'
import { isDone, shownStatusOf } from './statuses/list'
import { localDayOf } from './tasks/dates'
import { homeFolder, platformOf } from './storage/paths'
import { flushTasks, settleTask } from './tasks/fields'
import { readableId } from './tasks/ids'
import { matchesSearch } from './tasks/search'
import { isTopLevel, subtasksOf } from './tasks/subtasks'
import {
  ACTION_CHIP_HEIGHT,
  ACTION_SIZE,
  CHAR_WIDTH,
  CHIP_ICON_GAP,
  CHIP_ICON_WIDTH,
  CHIP_PAD,
  CHOICE_CHAR_WIDTH,
  CHOICE_LABEL_WIDTH,
  CHOICE_SEGMENT_PAD,
  CHOICES_WIDTH,
  DESCRIPTION_SHARE,
  ENTER_HINT,
  ERROR_INK,
  FORM_PAD_X,
  GROUP_LABEL_CHAR,
  GROUP_LABEL_MIN,
  GROUP_LABEL_PAD,
  ID_CHAR_WIDTH,
  ID_PAD,
  MENU_WIDTH,
  MIN_DESCRIPTION_ROWS,
  PANE_PAD,
  ROW_PAD_X,
  STATUS_MENU_PAD,
} from './theme'
import { keyToken, round2 } from './util'

export type Part = (key: string, props: ListPart, height?: number, width?: number | string) => RenderElement | undefined

export async function readView($: EngineInterface, e: RenderInput<'Pane'>, elements: ElementTable, hasClients: boolean, part: Part) {
  const { Box, Text, Button, Input, Link } = elements

  const round = await readEntryRound($)
  const pathRound = await readFieldRound($)
  const list = await readTasks($)
  const open = await readOpenIds($)
  const editing = await readEditingIds($)
  const selected = await readSelectedIds($)
  const currentMenu = await readMenu($)
  const folded = await readCollapsed($)
  const groupFilters = await readGroupFilters($)
  const dayFolds = await readDayFolds($)
  const registry = await readProjects($)
  const activeProjectId = await readActiveId($)
  const draft = await readDraftProject($)
  const active = registry.find(entry => entry.id === activeProjectId) ?? (draft?.id === activeProjectId ? draft : undefined) ?? registry[0]
  const filters = groupFilters[activeProjectId] ?? {}
  const root = await readSessionRoot($)
  const homePath = await homeFolder($)
  const platform = await platformOf($)
  const pane = await readViewMode($)
  const sizes = settingsFrom(await readSettings($))
  const statuses = sizes.statuses
  const datedStatuses = datedStatusesOf(sizes)
  const calendar = await readCalendar($)
  const today = localDayOf(await $.clock.now())
  const shownOf = (task: Task) => shownStatusOf(statuses, task.status).id
  const statusRemoving = await readPendingStatusRemove($)
  const longestStatus = Math.max(0, ...statuses.map(one => one.name.length))
  const groupLabelWidth = round2(Math.max(GROUP_LABEL_MIN, longestStatus * GROUP_LABEL_CHAR + GROUP_LABEL_PAD))
  const statusMenuWidth = round2(Math.max(MENU_WIDTH.status, longestStatus * CHAR_WIDTH[ACTION_SIZE[sizes.status]] + STATUS_MENU_PAD))
  const choicesRoom = e.props.bodyColumns - 2 * PANE_PAD.x - 2 * FORM_PAD_X - CHOICE_LABEL_WIDTH - 1.2
  const statusSegment = Math.max(CHOICES_WIDTH / 3, longestStatus * CHOICE_CHAR_WIDTH + CHOICE_SEGMENT_PAD)
  const statusFit = Math.max(1, Math.min(statuses.length, Math.floor(choicesRoom / statusSegment)))
  const statusChoiceRows = e.surface === 'terminal' ? 1 : Math.ceil(statuses.length / statusFit)
  const statusPerRow = Math.ceil(statuses.length / statusChoiceRows)
  const statusChoicesWidth = round2(statusPerRow === statuses.length ? Math.max(CHOICES_WIDTH, Math.min(choicesRoom, statuses.length * statusSegment)) : statusPerRow * statusSegment)
  const drafts = await readPathDrafts($)
  const shownFields = await readShownFields($)
  const form = await readCreateDraft($)
  const pending = await readPendingDelete($)
  const errors = await readProjectErrors($)
  const shortcuts = await readShortcutIds($)
  const pendingDeleteTasks = await readPendingTaskDelete($)
  const newProject = await readProjectForm($)
  const sectionsOpen = await readOpenSections($)
  const projectsOpen = await readOpenProjectIds($)
  const fieldDrafts = await readFieldDrafts($)
  const instructionDrafts = await readInstructionDrafts($)
  const infoOpen = await readOpenInfoIds($)
  const query = await readSearchText($)
  const queryRound = await readSearchRound($)
  const drawnQuery = await readSearchDrawn($)
  const isSearching = query.trim() !== ''
  const isTerminal = e.surface === 'terminal'
  const isFloating = e.surface === 'desktop' && hasClients
  const canReadNotes = isFloating
  const canDrag = isFloating && pane === 'list' && !isSearching && open.length === 0
  const isTracing = await readDragTracing($)
  const projectKey = active === undefined ? defaultKeyOf(folderName(root)) : keyOf(active)
  const idOf = (task: Task) => readableId(projectKey, task, list)
  const idWidth = sizes.showIds ? round2(Math.max(0, ...list.map(task => idOf(task).length)) * ID_CHAR_WIDTH + ID_PAD) : 0
  const actionSize = ACTION_SIZE[sizes.title]
  const actionHeight = ACTION_CHIP_HEIGHT[actionSize]
  const actionChipWidth = (label: string, icons: number) => {
    const pieces = icons + (label === '' ? 0 : 1)
    return round2(CHIP_PAD + label.length * CHAR_WIDTH[actionSize] + icons * CHIP_ICON_WIDTH + Math.max(0, pieces - 1) * CHIP_ICON_GAP)
  }
  const descriptionCap = Math.max(MIN_DESCRIPTION_ROWS, Math.floor(e.props.scroll.bodyRows * DESCRIPTION_SHARE))
  const wrapColumns = Math.max(10, Math.floor(e.props.bodyColumns - 2 * PANE_PAD.x - 2 * ROW_PAD_X - 2))
  const linesOf = (text: string) => text.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / wrapColumns)), 0)
  const descriptionRows = (text: string) => Math.min(descriptionCap, Math.max(MIN_DESCRIPTION_ROWS, linesOf(text) + 1))

  const projectName = active?.name ?? folderName(root)
  const chatRoot = active?.root ?? root
  const total = list.length
  const isSelecting = selected.length > 0
  const selectedTasks = list.filter(task => selected.includes(task.id))
  const visibleIds = list.filter(task => !folded.includes(shownOf(task))).map(task => task.id)
  const isAllSelected = visibleIds.length > 0 && visibleIds.every(id => selected.includes(id))
  const columnFlow = isFloating ? ('column-reverse' as const) : ('column' as const)
  const inPaintOrder = <T,>(items: readonly T[]) => (isFloating ? [...items].reverse() : [...items])

  const close = async (id: string) => {
    await closeCalendar($)
    await updateOpenIds($, ids => ids.filter(one => one !== id))
    await updateEditingIds($, ids => ids.filter(one => one !== id))
    await settleTask($, id)
  }
  const stopEditing = async (id: string) => {
    await updateEditingIds($, ids => ids.filter(one => one !== id))
    await settleTask($, id)
  }
  const afterSend = async (isSent: boolean) => {
    if (!isSent) return
    await updateSelectedIds($, () => [])
    await closeMenu($)
  }
  const saved = async (chosen: readonly Task[]) => {
    await flushTasks($, chosen.map(task => task.id))
    const all = await readTasks($)
    return { all, now: chosen.map(task => all.find(one => one.id === task.id) ?? task) }
  }
  const sendHere = async (chosen: readonly Task[]) => {
    const { all, now } = await saved(chosen)
    return afterSend(await addToThisChat($, now, projectName, all, projectKey, statuses, active?.instruction))
  }
  const sendNew = async (chosen: readonly Task[], surface: RenderSurface) => {
    const { all, now } = await saved(chosen)
    return afterSend(await openNewChat($, now, projectName, chatRoot, surface, all, projectKey, statuses, active?.instruction, active?.newChat))
  }

  const expanded = await readExpandedIds($)
  const visibleSubtasks = (task: Task) =>
    task.parentId !== undefined && !isTopLevel(list, task) ? [] : subtasksOf(list, task.id).filter(child => matchesSearch(child, query, idOf(child)))
  const isExpanded = (task: Task) => expanded.includes(task.id) || (isSearching && visibleSubtasks(task).length > 0)
  const subtaskCount = (task: Task): SubtaskCount | null => {
    if (!isTopLevel(list, task)) return null
    const kids = subtasksOf(list, task.id)
    return kids.length === 0 ? null : { done: kids.filter(kid => isDone(kid.status)).length, total: kids.length, isOpen: isExpanded(task) }
  }

  const entryHint = isTerminal ? { submitLabel: ENTER_HINT } : {}
  const fieldRows = isTerminal ? {} : { rows: 2 }

  const errorLine = (key: string) => {
    const message = errors[key]
    return message === undefined ? undefined : (
      <Text key={`error-${keyToken(key)}`} size="footnote" color={ERROR_INK}>
        {message}
      </Text>
    )
  }

  return { e, part, hasClients, Box, Text, Button, Input, Link, round, pathRound, list, open, editing, selected, currentMenu, folded, filters, dayFolds, registry, draft, active, pane, sizes, statuses, datedStatuses, calendar, today, shownOf, statusRemoving, groupLabelWidth, statusMenuWidth, statusChoiceRows, statusPerRow, statusChoicesWidth, drafts, shownFields, form, pending, shortcuts, fieldDrafts, instructionDrafts, infoOpen, pendingDeleteTasks, newProject, sectionsOpen, projectsOpen, query, queryRound, drawnQuery, isSearching, isTerminal, isFloating, canReadNotes, canDrag, isTracing, projectKey, idOf, idWidth, actionSize, actionHeight, actionChipWidth, descriptionCap, descriptionRows, projectName, total, isSelecting, selectedTasks, visibleIds, isAllSelected, columnFlow, inPaintOrder, close, stopEditing, sendHere, sendNew, expanded, visibleSubtasks, isExpanded, subtaskCount, entryHint, fieldRows, errorLine, homePath, platform }
}

export type View = Awaited<ReturnType<typeof readView>>
