import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { CalendarView, CreateDraft, DayFolds, FieldDraft, GroupFilter, InstructionDraft, Menu, PendingDelete, PendingTaskDelete, Project, ProjectForm, Settings, ShownFields, Status, Task, TaskType, View } from '../types'

export const PANE = 'todo'
export const PANE_TITLE = 'ToDo'

const tasks = atom({ plugin: 'todo', key: 'tasks' } as const, [], { shape: 'tasks-3' })

export function readTasks($: EngineInterface) {
  return read($, tasks)
}

export function updateTasks($: EngineInterface, change: (current: Task[]) => Task[]) {
  return update($, tasks, change)
}

const openIds = atom({ plugin: 'todo', key: 'openIds' } as const, [], { shape: 'open-1' })

export function readOpenIds($: EngineInterface) {
  return read($, openIds)
}

export function updateOpenIds($: EngineInterface, change: (current: string[]) => string[]) {
  return update($, openIds, change)
}

const editingIds = atom({ plugin: 'todo', key: 'editingIds' } as const, [], { shape: 'editing-1' })

export function readEditingIds($: EngineInterface) {
  return read($, editingIds)
}

export function updateEditingIds($: EngineInterface, change: (current: string[]) => string[]) {
  return update($, editingIds, change)
}

const selectedIds = atom({ plugin: 'todo', key: 'selectedIds' } as const, [], { shape: 'selected-1' })

export function readSelectedIds($: EngineInterface) {
  return read($, selectedIds)
}

export function updateSelectedIds($: EngineInterface, change: (current: string[]) => string[]) {
  return update($, selectedIds, change)
}

const menu = atom({ plugin: 'todo', key: 'menu' } as const, null, { shape: 'menu-3' })

export function readMenu($: EngineInterface) {
  return read($, menu)
}

export function updateMenu($: EngineInterface, change: (current: Menu) => Menu) {
  return update($, menu, change)
}

const collapsed = atom({ plugin: 'todo', key: 'collapsed' } as const, ['finished'], { shape: 'collapsed-1' })

export function readCollapsed($: EngineInterface) {
  return read($, collapsed)
}

export function updateCollapsed($: EngineInterface, change: (current: Status[]) => Status[]) {
  return update($, collapsed, change)
}

const sessionRoot = atom({ plugin: 'todo', key: 'sessionRoot' } as const, '', { shape: 'session-root-1' })

export function readSessionRoot($: EngineInterface) {
  return read($, sessionRoot)
}

export function updateSessionRoot($: EngineInterface, change: (current: string) => string) {
  return update($, sessionRoot, change)
}

const projects = atom({ plugin: 'todo', key: 'projects' } as const, [], { shape: 'projects-1' })

export function readProjects($: EngineInterface) {
  return read($, projects)
}

export function updateProjects($: EngineInterface, change: (current: Project[]) => Project[]) {
  return update($, projects, change)
}

const activeId = atom({ plugin: 'todo', key: 'activeId' } as const, '', { shape: 'active-1' })

export function readActiveId($: EngineInterface) {
  return read($, activeId)
}

export function updateActiveId($: EngineInterface, change: (current: string) => string) {
  return update($, activeId, change)
}

const draftProject = atom({ plugin: 'todo', key: 'draftProject' } as const, null, { shape: 'draft-project-1' })

export function readDraftProject($: EngineInterface) {
  return read($, draftProject)
}

export function updateDraftProject($: EngineInterface, change: (current: Project | null) => Project | null) {
  return update($, draftProject, change)
}

const view = atom({ plugin: 'todo', key: 'view' } as const, 'list', { shape: 'view-1' })

export function readViewMode($: EngineInterface) {
  return read($, view)
}

export function updateViewMode($: EngineInterface, change: (current: View) => View) {
  return update($, view, change)
}

const settings = atom(
  { plugin: 'todo', key: 'settings' } as const,
  { title: 'small', description: 'small', status: 'small' },
  { shape: 'settings-3' },
)

export function readSettings($: EngineInterface) {
  return read($, settings)
}

export function updateSettings($: EngineInterface, change: (current: Readonly<Record<string, unknown>>) => Settings) {
  return update($, settings, change)
}

const pathDrafts = atom({ plugin: 'todo', key: 'pathDrafts' } as const, {}, { shape: 'drafts-1' })

export function readPathDrafts($: EngineInterface) {
  return read($, pathDrafts)
}

export function updatePathDrafts($: EngineInterface, change: (current: Record<string, string>) => Record<string, string>) {
  return update($, pathDrafts, change)
}

const newType = atom({ plugin: 'todo', key: 'newType' } as const, 'feature', { shape: 'new-type-1' })

export function readNewType($: EngineInterface) {
  return read($, newType)
}

export function updateNewType($: EngineInterface, change: (current: TaskType) => TaskType) {
  return update($, newType, change)
}

const entryRound = atom({ plugin: 'todo', key: 'entryRound' } as const, 0, { shape: 'entry-1' })

export function readEntryRound($: EngineInterface) {
  return read($, entryRound)
}

export function updateEntryRound($: EngineInterface, change: (current: number) => number) {
  return update($, entryRound, change)
}

const fieldRound = atom({ plugin: 'todo', key: 'fieldRound' } as const, 0, { shape: 'field-1' })

export function readFieldRound($: EngineInterface) {
  return read($, fieldRound)
}

export function updateFieldRound($: EngineInterface, change: (current: number) => number) {
  return update($, fieldRound, change)
}

const createDraft = atom({ plugin: 'todo', key: 'createDraft' } as const, null, { shape: 'create-1' })

export function readCreateDraft($: EngineInterface) {
  return read($, createDraft)
}

export function updateCreateDraft($: EngineInterface, change: (current: CreateDraft | null) => CreateDraft | null) {
  return update($, createDraft, change)
}

const pendingDelete = atom({ plugin: 'todo', key: 'pendingDelete' } as const, null, { shape: 'pending-delete-1' })

export function readPendingDelete($: EngineInterface) {
  return read($, pendingDelete)
}

export function updatePendingDelete($: EngineInterface, change: (current: PendingDelete) => PendingDelete) {
  return update($, pendingDelete, change)
}

const projectErrors = atom({ plugin: 'todo', key: 'projectErrors' } as const, {}, { shape: 'project-errors-1' })

export function readProjectErrors($: EngineInterface) {
  return read($, projectErrors)
}

export function updateProjectErrors($: EngineInterface, change: (current: Record<string, string>) => Record<string, string>) {
  return update($, projectErrors, change)
}

const shortcutIds = atom({ plugin: 'todo', key: 'shortcutIds' } as const, [], { shape: 'shortcuts-1' })

export function readShortcutIds($: EngineInterface) {
  return read($, shortcutIds)
}

export function updateShortcutIds($: EngineInterface, change: (current: string[]) => string[]) {
  return update($, shortcutIds, change)
}

const paneClosed = atom({ plugin: 'todo', key: 'paneClosed' } as const, false, { shape: 'pane-closed-1' })

export function readPaneClosed($: EngineInterface) {
  return read($, paneClosed)
}

export function updatePaneClosed($: EngineInterface, change: (current: boolean) => boolean) {
  return update($, paneClosed, change)
}

const dragTracing = atom({ plugin: 'todo', key: 'dragTracing' } as const, false, { shape: 'drag-tracing-1' })

export function readDragTracing($: EngineInterface) {
  return read($, dragTracing)
}

export function updateDragTracing($: EngineInterface, change: (current: boolean) => boolean) {
  return update($, dragTracing, change)
}

const searchText = atom({ plugin: 'todo', key: 'searchText' } as const, '', { shape: 'search-1' })

export function readSearchText($: EngineInterface) {
  return read($, searchText)
}

export function updateSearchText($: EngineInterface, change: (current: string) => string) {
  return update($, searchText, change)
}

const expandedIds = atom({ plugin: 'todo', key: 'expandedIds' } as const, [], { shape: 'expanded-1' })

export function readExpandedIds($: EngineInterface) {
  return read($, expandedIds)
}

export function updateExpandedIds($: EngineInterface, change: (current: string[]) => string[]) {
  return update($, expandedIds, change)
}

const searchRound = atom({ plugin: 'todo', key: 'searchRound' } as const, 0, { shape: 'search-round-1' })

export function readSearchRound($: EngineInterface) {
  return read($, searchRound)
}

export function updateSearchRound($: EngineInterface, change: (current: number) => number) {
  return update($, searchRound, change)
}

const paneSeen = atom({ plugin: 'todo', key: 'paneSeen' } as const, false, { shape: 'pane-seen-1' })

export function readPaneSeen($: EngineInterface) {
  return read($, paneSeen)
}

export function updatePaneSeen($: EngineInterface, change: (current: boolean) => boolean) {
  return update($, paneSeen, change)
}

const pendingTaskDelete = atom({ plugin: 'todo', key: 'pendingTaskDelete' } as const, null, { shape: 'task-delete-1' })

export function readPendingTaskDelete($: EngineInterface) {
  return read($, pendingTaskDelete)
}

export function updatePendingTaskDelete($: EngineInterface, change: (current: PendingTaskDelete) => PendingTaskDelete) {
  return update($, pendingTaskDelete, change)
}

const projectForm = atom({ plugin: 'todo', key: 'projectForm' } as const, null, { shape: 'project-form-1' })

export function readProjectForm($: EngineInterface) {
  return read($, projectForm)
}

export function updateProjectForm($: EngineInterface, change: (current: ProjectForm | null) => ProjectForm | null) {
  return update($, projectForm, change)
}

const openSections = atom({ plugin: 'todo', key: 'openSections' } as const, [], { shape: 'sections-1' })

export function readOpenSections($: EngineInterface) {
  return read($, openSections)
}

export function updateOpenSections($: EngineInterface, change: (current: string[]) => string[]) {
  return update($, openSections, change)
}

const openProjectIds = atom({ plugin: 'todo', key: 'openProjectIds' } as const, [], { shape: 'open-projects-1' })

export function readOpenProjectIds($: EngineInterface) {
  return read($, openProjectIds)
}

export function updateOpenProjectIds($: EngineInterface, change: (current: string[]) => string[]) {
  return update($, openProjectIds, change)
}

const pendingStatusRemove = atom({ plugin: 'todo', key: 'pendingStatusRemove' } as const, null, { shape: 'status-remove-1' })

export function readPendingStatusRemove($: EngineInterface) {
  return read($, pendingStatusRemove)
}

export function updatePendingStatusRemove($: EngineInterface, change: (current: string | null) => string | null) {
  return update($, pendingStatusRemove, change)
}

const fieldDrafts = atom({ plugin: 'todo', key: 'fieldDrafts' } as const, {}, { shape: 'field-drafts-1' })

export function readFieldDrafts($: EngineInterface) {
  return read($, fieldDrafts)
}

export function updateFieldDrafts($: EngineInterface, change: (current: Record<string, FieldDraft>) => Record<string, FieldDraft>) {
  return update($, fieldDrafts, change)
}

const instructionDrafts = atom({ plugin: 'todo', key: 'instructionDrafts' } as const, {}, { shape: 'instruction-drafts-2' })

export function readInstructionDrafts($: EngineInterface) {
  return read($, instructionDrafts)
}

export function updateInstructionDrafts($: EngineInterface, change: (current: Record<string, InstructionDraft>) => Record<string, InstructionDraft>) {
  return update($, instructionDrafts, change)
}

const openInfoIds = atom({ plugin: 'todo', key: 'openInfoIds' } as const, [], { shape: 'open-info-1' })

export function readOpenInfoIds($: EngineInterface) {
  return read($, openInfoIds)
}

export function updateOpenInfoIds($: EngineInterface, change: (current: string[]) => string[]) {
  return update($, openInfoIds, change)
}

const calendar = atom({ plugin: 'todo', key: 'calendar' } as const, null, { shape: 'calendar-1' })

export function readCalendar($: EngineInterface) {
  return read($, calendar)
}

export function updateCalendar($: EngineInterface, change: (current: CalendarView) => CalendarView) {
  return update($, calendar, change)
}

const dayFolds = atom({ plugin: 'todo', key: 'dayFolds' } as const, { folded: [], opened: [] }, { shape: 'day-folds-1' })

export function readDayFolds($: EngineInterface) {
  return read($, dayFolds)
}

export function updateDayFolds($: EngineInterface, change: (current: DayFolds) => DayFolds) {
  return update($, dayFolds, change)
}

const searchDrawn = atom({ plugin: 'todo', key: 'searchDrawn' } as const, '', { shape: 'search-drawn-1' })

export function readSearchDrawn($: EngineInterface) {
  return read($, searchDrawn)
}

export function updateSearchDrawn($: EngineInterface, change: (current: string) => string) {
  return update($, searchDrawn, change)
}

const shownFields = atom({ plugin: 'todo', key: 'shownFields' } as const, { round: 0, values: {} }, { shape: 'shown-fields-1' })

export function readShownFields($: EngineInterface) {
  return read($, shownFields)
}

export function updateShownFields($: EngineInterface, change: (current: ShownFields) => ShownFields) {
  return update($, shownFields, change)
}

const groupFilters = atom({ plugin: 'todo', key: 'groupFilters' } as const, {}, { shape: 'group-filters-1' })

export function readGroupFilters($: EngineInterface) {
  return read($, groupFilters)
}

export function updateGroupFilters($: EngineInterface, change: (current: Record<string, Record<Status, GroupFilter>>) => Record<string, Record<Status, GroupFilter>>) {
  return update($, groupFilters, change)
}

export async function readActiveFilters($: EngineInterface): Promise<Record<Status, GroupFilter>> {
  return (await read($, groupFilters))[await read($, activeId)] ?? {}
}

export async function setActiveFilter($: EngineInterface, status: Status, filter: GroupFilter) {
  const project = await read($, activeId)
  const current = (await read($, groupFilters))[project]?.[status]
  if (JSON.stringify(current ?? { types: [], priorities: [] }) === JSON.stringify(filter)) return
  await update($, groupFilters, all => ({ ...all, [project]: { ...(all[project] ?? {}), [status]: filter } }))
}

export const entryKey = (round: number) => `new-${round}`

export const NEW_PROJECT_KEY = 'new'
export const CREATE_ERROR_KEY = 'create'

export const CREATE_ID = 'create'
export const BULK_ID = 'selected'

export function toggleMenu($: EngineInterface, taskId: string, kind: 'priority' | 'status') {
  return update($, menu, (current): Menu => (current !== null && current.kind === kind && current.taskId === taskId ? null : { taskId, kind }))
}

export function toggleProjectMenu($: EngineInterface) {
  return update($, menu, (current): Menu => (current?.kind === 'project' ? null : { kind: 'project' }))
}

export function closeMenu($: EngineInterface) {
  return update($, menu, () => null)
}

export async function closeCalendar($: EngineInterface) {
  if ((await read($, calendar)) !== null) await update($, calendar, () => null)
}

export function setProjectError($: EngineInterface, key: string, message: string | undefined) {
  return update($, projectErrors, current => {
    const rest = Object.fromEntries(Object.entries(current).filter(([one]) => one !== key))
    return message === undefined ? rest : { ...rest, [key]: message }
  })
}

export async function clearProjectError($: EngineInterface, key: string) {
  if ((await read($, projectErrors))[key] !== undefined) await setProjectError($, key, undefined)
}

export async function rememberShown($: EngineInterface, key: string, value: string) {
  const round = await read($, fieldRound)
  const current = await read($, shownFields)
  if (current.round === round && current.values[key] !== undefined) return
  await update($, shownFields, now => ({ round, values: { ...(now.round === round ? now.values : {}), [key]: value } }))
}

export async function forgetShown($: EngineInterface, key?: string) {
  const current = await read($, shownFields)
  if (Object.keys(current.values).length === 0 || (key !== undefined && current.values[key] === undefined)) return
  await update($, shownFields, now => ({ ...now, values: key === undefined ? {} : Object.fromEntries(Object.entries(now.values).filter(([one]) => one !== key)) }))
}

export async function forgetDraft($: EngineInterface, key: string) {
  await update($, pathDrafts, drafts => Object.fromEntries(Object.entries(drafts).filter(([one]) => one !== key)))
  await forgetShown($, key)
}
