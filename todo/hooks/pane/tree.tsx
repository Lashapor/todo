import type { ElementTable, EngineInterface, RenderInput } from 'claude-code'

import { settingsPanelOf } from '../settings/panel'
import type { SettingsPanel } from '../settings/panel'
import { panelControlsOf } from '../settings/panel-controls'
import { projectCardsOf } from '../settings/project-cards'
import { statusRowsOf } from '../settings/status-rows'
import { matchesSearch } from '../tasks/search'
import { PANE_PAD, SECTION_GAP } from '../theme'
import { readView } from '../view'
import type { Part } from '../view'
import { bulkBarOf } from './bulk-bar'
import type { BulkBar } from './bulk-bar'
import { createFormOf } from './create-form'
import type { CreateForm } from './create-form'
import { groupsOf } from './groups'
import type { Groups } from './groups'
import { headerOf } from './header'
import type { Header } from './header'
import { menusOf } from './menus'
import { notesOf } from './notes'
import { openedTaskOf } from './opened-task'
import { searchOf } from './search'
import { taskControlsOf } from './task-controls'
import type { TaskControls } from './task-controls'
import { taskFieldsOf } from './task-fields'
import { taskRowOf } from './task-row'

export async function renderPane($: EngineInterface, e: RenderInput<'Pane'>, elements: ElementTable, hasClients: boolean, part: Part) {
  const v = await readView($, e, elements, hasClients, part)
  const panelControls = panelControlsOf($, v)
  const statusRows = statusRowsOf($, v, panelControls)
  const projectCards = projectCardsOf($, v, panelControls)
  const panel = settingsPanelOf($, v, panelControls, statusRows, projectCards)
  const menus = menusOf($, v)
  const taskControls = taskControlsOf($, v)
  const notes = notesOf(v)
  const taskFields = taskFieldsOf($, v)
  const opened = openedTaskOf(v, taskControls, notes, taskFields)
  const rows = taskRowOf($, v, menus, opened)
  const groupList = groupsOf($, v, menus, rows)
  const bulk = bulkBarOf($, v, taskControls)
  const top = headerOf($, v, menus)
  const search = searchOf($, v)
  const creation = createFormOf($, v, taskFields, search)
  const { Box, columnFlow, idOf, inPaintOrder, isFloating, isSearching, isSelecting, list, open, pane, pendingDeleteTasks, query, total } = v
  const { settingsPanel } = panel
  const { taskDeleteConfirm } = taskControls
  const { empty, filler, groups, noMatch, overhang } = groupList
  const { bulkBar } = bulk
  const { header, projectMenuInline } = top
  const { entry } = creation

  const hang = overhang()

  const listView =
    pane === 'settings'
      ? [settingsPanel]
      : [
          entry,
          ...(isSelecting ? [bulkBar()] : []),
          ...(isSelecting && pendingDeleteTasks?.from === 'bulk' ? [taskDeleteConfirm('bulk-delete-confirm')] : []),
          ...(total === 0 ? [empty] : []),
          ...(total > 0 && isSearching && list.every(task => !matchesSearch(task, query, idOf(task))) ? [noMatch] : []),
          groups,
          ...(open.length > 0 && isFloating ? [filler] : []),
        ]
  const sections = [header, ...(projectMenuInline === undefined ? [] : [projectMenuInline]), ...listView, ...(hang > 0 ? [<Box key="overhang" height={hang} flexShrink={0} />] : [])]

  return (
    <Box flexDirection={columnFlow} gap={SECTION_GAP} paddingX={PANE_PAD.x} paddingY={PANE_PAD.y}>
      {inPaintOrder(sections)}
    </Box>
  )
}
