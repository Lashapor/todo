import type { EngineInterface } from 'claude-code'

import { BULK_ID, updateSelectedIds } from '../state'
import { askTaskDelete } from '../tasks/actions'
import { DELETE_WIDTH, SELECTION_EDGE, SELECTION_TINT } from '../theme'
import type { View } from '../view'
import type { TaskControls } from './task-controls'

export function bulkBarOf($: EngineInterface, v: View, taskControls: TaskControls) {
  const { actionChipWidth, actionHeight, actionSize, Box, Button, isAllSelected, isTerminal, part, selected, selectedTasks, sendHere, sendNew, Text, visibleIds } = v
  const { chatChip } = taskControls

  const bulkFrame = isTerminal
    ? {}
    : { borderStyle: 'single', borderColor: SELECTION_EDGE, backgroundColor: SELECTION_TINT, padding: 0, paddingY: 0.6 }

  const bulkBar = () => (
    <Box key="bulk" flexDirection="row" alignItems="center" justifyContent="space-between" gap="xs" flexWrap="wrap" {...bulkFrame} paddingX="sm">
      <Box flexDirection="row" alignItems="center" gap="xs">
        <Text weight="semibold" tabular>
          {selected.length} selected
        </Text>
        <Button key="bulk-all" plain dimColor label={isAllSelected ? 'Clear' : 'Select all'} onPress={() => updateSelectedIds($, () => (isAllSelected ? [] : visibleIds))} />
        {!isAllSelected && (
          <Button key="bulk-clear" plain dimColor label="Clear" onPress={() => updateSelectedIds($, () => [])} />
        )}
      </Box>
      <Box flexDirection="row" alignItems="center" gap="xs">
        {chatChip('bulk-new', BULK_ID, 'new') ?? <Button key="bulk-new" variant="secondary" label="Open in new chat" onPress={press => sendNew(selectedTasks, press.surface)} />}
        {chatChip('bulk-here', BULK_ID, 'here') ?? <Button key="bulk-here" variant="primary" label="Add to this chat" onPress={() => sendHere(selectedTasks)} />}
        {part(
          'bulk-delete',
          { kind: 'action', action: 'deleteSelected', value: BULK_ID, label: 'Delete', tone: 'danger', size: actionSize, height: actionHeight, isCompact: isTerminal },
          isTerminal ? 1 : actionHeight,
          isTerminal ? DELETE_WIDTH : actionChipWidth('', 1),
        ) ?? <Button key="bulk-delete" plain dimColor label="Delete" onPress={() => askTaskDelete($, selected, 'bulk')} />}
      </Box>
    </Box>
  )

  return { bulkBar }
}

export type BulkBar = ReturnType<typeof bulkBarOf>
