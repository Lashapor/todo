import type { EngineInterface } from 'claude-code'

import type { ChoiceField, ChoiceOption, CreateDraft } from '../../types'

import { CREATE_ERROR_KEY, CREATE_ID, entryKey } from '../state'
import { drawnText, typeField, typedText } from '../tasks/fields'
import { chipOf } from '../statuses/list'
import { chooseField, closeCreate, createTask, openCreate } from '../tasks/create'
import { PRIORITY, PRIORITY_ORDER, TYPE_LABEL, TYPE_ORDER } from '../tasks/model'
import {
  CHOICE_LABEL_WIDTH,
  CHOICE_ROW_GAP,
  CHOICES_WIDTH,
  CONTROL_HEIGHT,
  CREATE_HEIGHT,
  CREATE_LABEL,
  CREATE_WIDTH,
  DIVIDER,
  SUBMIT_WIDTH,
} from '../theme'
import { round2 } from '../util'
import type { View } from '../view'
import type { Search } from './search'
import type { TaskFields } from './task-fields'

export function createFormOf($: EngineInterface, v: View, taskFields: TaskFields, search: Search) {
  const { Box, Button, descriptionRows, entryHint, errorLine, fieldDrafts, fieldRows, form, Input, isTerminal, list, part, round, statusChoiceRows, statusChoicesWidth, statuses, statusPerRow, Text } = v
  const { descriptionField } = taskFields
  const { searchField } = search

  const createButton = (
    <Box key="entry" flexDirection="row" alignItems="center" gap="xs">
      {part('create-open', { kind: 'create', action: 'open', label: CREATE_LABEL, height: CREATE_HEIGHT, isCompact: isTerminal }, isTerminal ? 1 : CREATE_HEIGHT, isTerminal ? CREATE_LABEL.length + 4 : CREATE_WIDTH) ?? (
        <Button key="create-open" variant="primary" label={`+ ${CREATE_LABEL}`} onPress={() => openCreate($)} />
      )}
      {searchField}
    </Box>
  )

  const choiceOptions = (field: ChoiceField): ChoiceOption[] => {
    if (field === 'status') return statuses.map(({ id: value, name }) => ({ value, label: name, chip: chipOf(value, statuses), level: null, taskType: null }))
    if (field === 'priority') return PRIORITY_ORDER.map(value => ({ value, label: PRIORITY[value].label, chip: null, level: PRIORITY[value], taskType: null }))
    return TYPE_ORDER.map(value => ({ value, label: TYPE_LABEL[value], chip: null, level: null, taskType: value }))
  }

  const choiceRow = (field: ChoiceField, label: string, value: string) => {
    const options = choiceOptions(field)
    const perRow = field === 'status' ? statusPerRow : options.length
    const rows = field === 'status' ? statusChoiceRows : 1
    return (
        <Box key={`choice-row-${field}`} flexDirection="row" alignItems={rows > 1 ? 'flex-start' : 'center'} gap="xs">
          <Box width={CHOICE_LABEL_WIDTH} flexShrink={0} {...(isTerminal ? {} : { height: CONTROL_HEIGHT })} flexDirection="row" alignItems="center">
            <Text size="footnote" dimColor>
              {label}
            </Text>
          </Box>
          {part(
            `choose-${field}`,
            { kind: 'choices', field, options, value, perRow, rowGap: CHOICE_ROW_GAP, height: CONTROL_HEIGHT, isCompact: isTerminal },
            isTerminal ? 1 : round2(rows * CONTROL_HEIGHT + (rows - 1) * CHOICE_ROW_GAP),
            field === 'status' ? statusChoicesWidth : CHOICES_WIDTH,
          ) ?? (
            <Box flexDirection="row" gap="xs" flexWrap="wrap">
              {choiceOptions(field).map(option => (
                <Button
                  key={`choose-${field}-${option.value}`}
                  plain
                  dimColor={option.value !== value}
                  label={`${option.label}${option.value === value ? ' ✓' : ''}`}
                  onPress={() => chooseField($, field, option.value)}
                />
              ))}
            </Box>
          )}
        </Box>
    )
  }

  const formFrame = isTerminal ? {} : { borderStyle: 'single', borderColor: DIVIDER, padding: 0, paddingX: 0.8, paddingY: 0.6 }

  const createForm = (draft: CreateDraft) => {
    const title = drawnText(fieldDrafts, CREATE_ID, 'title', draft.title)
    const description = drawnText(fieldDrafts, CREATE_ID, 'description', draft.description)
    return (
      <Box key="entry" flexDirection="column" gap="xs" {...formFrame}>
        <Text weight="semibold">{draft.parentId === undefined ? 'New task' : 'New subtask'}</Text>
        {draft.parentId !== undefined && (
          <Text key="create-parent" size="footnote" dimColor wrap="truncate-end">
            {`Subtask of: ${list.find(one => one.id === draft.parentId)?.title ?? ''}`}
          </Text>
        )}
        <Input
          key={entryKey(round)}
          placeholder="Title"
          value={title}
          {...fieldRows}
          {...entryHint}
          autoFocus
          onInput={text => typeField($, CREATE_ID, 'title', text, title)}
          onSubmit={title => createTask($, { title })}
        />
        {errorLine(CREATE_ERROR_KEY)}
        {descriptionField(
          CREATE_ID,
          `create-description-${round}`,
          description,
          'Description (markdown)',
          <Input
            key={`create-description-${round}`}
            placeholder="Description, markdown works: **bold**, *italic*, - list, `code`, [link](url)"
            value={description}
            rows={descriptionRows(typedText(fieldDrafts, CREATE_ID, 'description', draft.description))}
            {...entryHint}
            onInput={text => typeField($, CREATE_ID, 'description', text, description)}
            onSubmit={description => createTask($, { description })}
          />,
        )}
        {choiceRow('status', 'Status', draft.status)}
        {choiceRow('priority', 'Priority', draft.priority)}
        {choiceRow('type', 'Type', draft.type)}
        <Box flexDirection="row" justifyContent="flex-end" gap="xs">
          <Button key="create-cancel" variant="secondary" label="Cancel" onPress={() => closeCreate($)} />
          {part('create-submit', { kind: 'create', action: 'submit', label: CREATE_LABEL, height: CREATE_HEIGHT, isCompact: isTerminal }, isTerminal ? 1 : CREATE_HEIGHT, isTerminal ? CREATE_LABEL.length + 2 : SUBMIT_WIDTH) ?? (
            <Button key="create-submit" variant="primary" label="Create" onPress={() => createTask($, {})} />
          )}
        </Box>
      </Box>
    )
  }

  const entry = form === null ? createButton : createForm(form)

  return { entry }
}

export type CreateForm = ReturnType<typeof createFormOf>
