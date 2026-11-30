import type { EngineInterface } from 'claude-code'

import type { StatusDef } from '../../types'

import { clearProjectError, updatePathDrafts, updatePendingStatusRemove } from '../state'
import { addStatus, askStatusRemove, confirmStatusRemove, renameStatus, saveStatus, setColor } from '../statuses/edit'
import { ANCHOR_STATUSES, cleanStatusName, DEFAULT_TODO, NEW_STATUS_ID, statusKey } from '../statuses/list'
import { COLOR_ORDER, DANGER_EDGE, SETTINGS_CONTROL_HEIGHT, SWATCH_STEP, SWATCHES } from '../theme'
import { round2 } from '../util'
import type { View } from '../view'
import type { PanelControls } from './panel-controls'

export function statusRowsOf($: EngineInterface, v: View, panelControls: PanelControls) {
  const { Box, Button, entryHint, errorLine, Input, isTerminal, list, part, pathRound, projectName, statuses, statusRemoving, Text } = v
  const { draftText, solid } = panelControls

  const statusSwatches = (status: StatusDef) =>
    part(
      `color-${status.id}`,
      { kind: 'swatches', status: status.id, value: status.color, options: SWATCHES, height: SETTINGS_CONTROL_HEIGHT, isCompact: isTerminal },
      isTerminal ? 1 : SETTINGS_CONTROL_HEIGHT,
      isTerminal ? SWATCHES.length * 2 : round2(SWATCHES.length * SWATCH_STEP),
    ) ?? (
      <Box key={`color-${status.id}`} flexDirection="row" gap="xs" flexWrap="wrap">
        {COLOR_ORDER.map(name => (
          <Button key={`color-${status.id}-${name}`} plain dimColor={status.color !== name} label={name} onPress={() => setColor($, status.id, name)} />
        ))}
      </Box>
    )

  const statusRemoveConfirm = (status: StatusDef) => {
    const using = list.filter(task => task.status === status.id).length
    const first = statuses.find(one => one.id !== status.id)?.name ?? DEFAULT_TODO.name
    const count = using === 0 ? 'No task' : using === 1 ? '1 task' : `${using} tasks`
    return (
      <Box key={`status-remove-box-${status.id}`} flexDirection="column" gap="xs" {...(isTerminal ? {} : { borderStyle: 'single', borderColor: DANGER_EDGE, padding: 0, paddingX: 0.8, paddingY: 0.5 })}>
        <Text size="footnote" weight="semibold">{`Remove the status "${status.name}"?`}</Text>
        <Text size="footnote" dimColor>
          {`${count} in "${projectName}" ${using === 1 ? 'uses' : 'use'} it. No task is changed or deleted: tasks with this status show under "${first}" and keep it until their status is changed.`}
        </Text>
        <Box flexDirection="row" justifyContent="flex-end" gap="xs">
          <Button key={`status-remove-cancel-${status.id}`} variant="secondary" label="Cancel" onPress={() => updatePendingStatusRemove($, () => null)} />
          {solid(`status-remove-confirm-${status.id}`, 'confirmStatusRemove', status.id, 'softRed', 'Remove') ?? (
            <Button key={`status-remove-confirm-${status.id}`} variant="primary" label="Remove" onPress={() => confirmStatusRemove($)} />
          )}
        </Box>
      </Box>
    )
  }

  const statusRow = (status: StatusDef) => {
    const key = statusKey(status.id)
    const nameDraft = draftText(key, status.name)
    const isEdited = cleanStatusName(nameDraft) !== status.name
    return (
      <Box key={`status-${status.id}`} flexDirection="column" gap="xs">
        <Box flexDirection="row" alignItems="center" gap="xs" flexWrap="wrap">
          <Input
            key={`status-name-${status.id}-${pathRound}`}
            placeholder={status.name}
            value={nameDraft}
            {...entryHint}
            onInput={async text => {
              await updatePathDrafts($, current => ({ ...current, [key]: text }))
              await clearProjectError($, key)
            }}
            onSubmit={text => renameStatus($, status.id, text)}
          />
          {statusSwatches(status)}
          {isEdited &&
            (solid(`status-save-${status.id}`, 'saveStatus', status.id, 'softBlue', 'Save') ?? (
              <Button key={`status-save-${status.id}`} variant="primary" label="Save" onPress={() => saveStatus($, status.id)} />
            ))}
          {!ANCHOR_STATUSES.includes(status.id) &&
            (solid(`status-remove-${status.id}`, 'askStatusRemove', status.id, 'softRed', 'Remove') ?? (
              <Button key={`status-remove-${status.id}`} plain dimColor label="Remove" onPress={() => askStatusRemove($, status.id)} />
            ))}
        </Box>
        {errorLine(key)}
        {statusRemoving === status.id && statusRemoveConfirm(status)}
      </Box>
    )
  }

  const addStatusField = () => (
    <Box key="status-add-row" flexDirection="column" gap="xs">
      <Box flexDirection="row" alignItems="center" gap="xs">
        <Input
          key={`status-name-${NEW_STATUS_ID}-${pathRound}`}
          placeholder="Add status"
          value={draftText(statusKey(NEW_STATUS_ID), '')}
          {...entryHint}
          onInput={async text => {
            await updatePathDrafts($, current => ({ ...current, [statusKey(NEW_STATUS_ID)]: text }))
            await clearProjectError($, statusKey(NEW_STATUS_ID))
          }}
          onSubmit={text => addStatus($, text)}
        />
        {solid('status-add', 'addStatus', '', 'softBlue', 'Add', true) ?? <Button key="status-add" variant="primary" label="+ Add" onPress={() => saveStatus($, NEW_STATUS_ID)} />}
      </Box>
      {errorLine(statusKey(NEW_STATUS_ID))}
    </Box>
  )

  return { statusRow, addStatusField }
}

export type StatusRows = ReturnType<typeof statusRowsOf>
