import type { EngineInterface } from 'claude-code'

import type { Task } from '../../types'

import { TEXT_SIZE } from '../settings/model'
import { togglePlain } from '../tasks/actions'
import { drawnText, submitField, typeField, typedText } from '../tasks/fields'
import { EDITOR_HELP } from '../theme'
import { singleLine } from '../util'
import type { View } from '../view'

export function taskFieldsOf($: EngineInterface, v: View) {
  const { Box, Button, canReadNotes, close, descriptionCap, descriptionRows, entryHint, fieldDrafts, fieldRows, Input, isFloating, part, shortcuts, sizes, stopEditing, Text } = v

  const editorBar = (id: string, isEditor: boolean) => (
    <Box key={`editor-bar-${id}`} flexDirection="row" alignItems="center" gap="xs" flexWrap="wrap">
      {isEditor && (
        <Text size="caption" dimColor>
          {EDITOR_HELP}
        </Text>
      )}
      <Box flexGrow={1} />
      <Button key={`plain-${id}`} plain dimColor label={isEditor ? 'Plain text' : 'Markdown shortcuts'} onPress={() => togglePlain($, id)} />
    </Box>
  )

  const descriptionField = (id: string, key: string, text: string, placeholder: string, input: ReturnType<typeof Input>) => {
    const editor =
      isFloating && shortcuts.includes(id)
        ? part(key, { kind: 'editor', id, text, size: TEXT_SIZE.description[sizes.description], maxRows: descriptionCap, placeholder, isCompact: false })
        : undefined
    return isFloating ? [editor ?? input, editorBar(id, editor !== undefined)] : [input]
  }

  const editFields = (task: Task) => {
    const title = drawnText(fieldDrafts, task.id, 'title', task.title)
    const description = drawnText(fieldDrafts, task.id, 'description', task.description)
    return [
      <Input
        key={`title-${task.id}`}
        placeholder="Task title"
        value={title}
        {...fieldRows}
        {...entryHint}
        autoFocus
        onInput={text => typeField($, task.id, 'title', text, title)}
        onSubmit={async text => {
          await submitField($, task.id, 'title', singleLine(text).trim() || task.title)
          await close(task.id)
        }}
      />,
      ...descriptionField(
        task.id,
        `description-${task.id}`,
        description,
        'Add a description',
        <Input
          key={`description-${task.id}`}
          placeholder="Add a description"
          value={description}
          rows={descriptionRows(typedText(fieldDrafts, task.id, 'description', task.description))}
          {...entryHint}
          onInput={text => typeField($, task.id, 'description', text, description)}
          onSubmit={async text => {
            await submitField($, task.id, 'description', text)
            if (canReadNotes) await stopEditing(task.id)
            else await close(task.id)
          }}
        />,
      ),
    ]
  }

  return { descriptionField, editFields }
}

export type TaskFields = ReturnType<typeof taskFieldsOf>
