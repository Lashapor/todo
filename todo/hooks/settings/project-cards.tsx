import type { EngineInterface } from 'claude-code'

import type { ChatPlace, Project, ProjectForm } from '../../types'

import { askDelete, chooseDeleteFile, deleteProject } from '../projects/delete'
import { defaultInstruction } from '../chat/text'
import { saveProject, setProjectColor } from '../projects/edit'
import { closeProjectForm, patchProjectForm, submitProjectForm } from '../projects/form'
import { projectDraftKey, resetInstruction, setChatPlace, toggleProjectCard, typeInstruction, typeProjectText } from '../projects/instruction'
import type { ProjectTextField } from '../projects/instruction'
import { CHAT_PLACES, newChatOf } from '../projects/new-chat'
import { defaultKeyOf, keyOf, slugOf } from '../projects/keys'
import { isDefaultProject } from '../projects/registry'
import { clearProjectError, NEW_PROJECT_KEY, rememberShown, updatePathDrafts, updatePendingDelete } from '../state'
import { FILE_FOLDER, joinPath } from '../storage/paths'
import {
  CHAR_WIDTH,
  CHAT_PLACE_LABEL,
  CLOUD_HELP,
  CHEVRON,
  CHIP_PAD,
  DANGER_EDGE,
  ERROR_INK,
  INFO_COMPACT_LABEL,
  INFO_HEIGHT,
  INFO_LABEL,
  INFO_WIDTH,
  INSTRUCTION_HELP,
  INSTRUCTION_LABEL,
  isProjectColor,
  MIN_INSTRUCTION_ROWS,
  NEW_CHAT_LABEL,
  PROJECT_COLOR_ORDER,
  PROJECT_SWATCHES,
  projectTintOf,
  RESET_LABEL,
  SECTION_HEIGHT,
  SETTINGS_CONTROL_HEIGHT,
  SECTION_HELP,
  SECTION_LABEL,
  SSH_HELP,
  SWATCH_STEP,
} from '../theme'
import { keyToken, round2 } from '../util'
import type { View } from '../view'
import type { PanelControls } from './panel-controls'

const FORM_FIELD = { name: 'form:name', key: 'form:key', path: 'form:path' } as const

export function projectCardsOf($: EngineInterface, v: View, panelControls: PanelControls) {
  const { active, Box, Button, descriptionRows, draft, entryHint, errorLine, fieldRows, homePath, infoOpen, Input, instructionDrafts, isTerminal, part, pathRound, pending, platform, projectsOpen, registry, Text } = v

  const tagOf = (entry: Project) => keyToken(entry.id, settingsProjects.findIndex(one => one.id === entry.id))
  const { cardFrame, draftText, labeledField, shownText, solid } = panelControls

  const deleteChoice = (entry: Project, withFile: boolean, label: string) => (
    <Button
      key={`${withFile ? 'delete-file' : 'delete-keep'}-${tagOf(entry)}`}
      plain
      dimColor={pending?.withFile !== withFile}
      label={`${pending?.withFile === withFile ? '●' : '○'}  ${label}`}
      onPress={() => chooseDeleteFile($, withFile)}
    />
  )

  const deleteConfirm = (entry: Project, isOnly: boolean) => {
    const sharedWith = settingsProjects.find(one => one.id !== entry.id && entry.file !== '' && one.file === entry.file)
    const canTrash = entry.file !== '' && sharedWith === undefined
    const fileNote =
      entry.file === ''
        ? 'This project has no tasks file. Its tasks stay in the saved copy.'
        : sharedWith !== undefined
          ? `Its tasks file ${entry.file} is also used by "${sharedWith.name}", so it is always kept.`
          : `Its tasks are saved in ${entry.file}. Keeping the file lets you add the project back later by entering that path under Add project.`
    return (
      <Box key={`delete-box-${tagOf(entry)}`} flexDirection="column" gap="xs" {...(isTerminal ? {} : { borderStyle: 'single', borderColor: DANGER_EDGE, padding: 0, paddingX: 0.8, paddingY: 0.5 })}>
        <Text size="footnote" weight="semibold">{`Delete project "${entry.name}"?`}</Text>
        {isOnly ? (
          <Text size="footnote" color={ERROR_INK}>
            This is your only project. Add another project before deleting it.
          </Text>
        ) : (
          <Text size="footnote" dimColor>
            {fileNote}
          </Text>
        )}
        {!isOnly && deleteChoice(entry, false, 'Delete project only (keep tasks file)')}
        {!isOnly && canTrash && deleteChoice(entry, true, 'Delete project and its tasks file')}
        <Box flexDirection="row" justifyContent="flex-end" gap="xs">
          <Button key={`delete-cancel-${tagOf(entry)}`} variant="secondary" label="Cancel" onPress={() => updatePendingDelete($, () => null)} />
          {!isOnly &&
            (solid(`delete-confirm-${tagOf(entry)}`, 'confirmProjectDelete', entry.id, 'softRed', 'Delete') ?? (
              <Button
                key={`delete-confirm-${tagOf(entry)}`}
                variant="primary"
                label="Delete"
                onPress={() => deleteProject($, entry.id, canTrash && pending?.withFile === true)}
              />
            ))}
        </Box>
      </Box>
    )
  }

  const instructionHelp = (entry: Project) => (
    <Text key={`instruction-help-${tagOf(entry)}`} size="caption" dimColor>
      {INSTRUCTION_HELP}
    </Text>
  )

  const infoControl = (entry: Project) =>
    part(
      `instruction-info-${tagOf(entry)}`,
      { kind: 'action', action: 'instructionInfo', value: entry.id, label: isTerminal ? INFO_COMPACT_LABEL : INFO_LABEL, tone: 'plain', size: 'caption', height: INFO_HEIGHT, isCompact: isTerminal },
      isTerminal ? 1 : INFO_HEIGHT,
      isTerminal ? INFO_COMPACT_LABEL.length + 1 : INFO_WIDTH,
    )

  const resetControl = (entry: Project) =>
    part(
      `instruction-reset-${tagOf(entry)}`,
      { kind: 'action', action: 'resetInstruction', value: entry.id, label: RESET_LABEL, tone: 'plain', size: 'caption', height: INFO_HEIGHT, isCompact: isTerminal },
      isTerminal ? 1 : INFO_HEIGHT,
      isTerminal ? RESET_LABEL.length + 1 : round2(CHIP_PAD + RESET_LABEL.length * CHAR_WIDTH.caption),
    ) ?? <Button key={`instruction-reset-${tagOf(entry)}`} plain dimColor label={RESET_LABEL} onPress={() => resetInstruction($, entry.id)} />

  const instructionField = (entry: Project) => {
    const stored = typeof entry.instruction === 'string' ? entry.instruction : defaultInstruction()
    const draft = instructionDrafts[projectDraftKey('instruction', entry.id)]
    const drawn = draft?.drawn ?? stored
    const info = infoControl(entry)
    const showsHelp = info === undefined || infoOpen.includes(entry.id)
    return (
      <Box key={`instruction-${tagOf(entry)}`} flexDirection="column" alignItems="stretch" gap={0.2} width="100%">
        <Box flexDirection="row" alignItems="center" gap="xs">
          <Text size="caption" dimColor>
            {INSTRUCTION_LABEL}
          </Text>
          {info}
          <Box flexGrow={1} />
          {typeof entry.instruction === 'string' && resetControl(entry)}
        </Box>
        {showsHelp && instructionHelp(entry)}
        <Box flexDirection="row" width="100%">
          <Box flexGrow={1} flexShrink={1} minWidth={0} flexDirection="column">
            <Input
              key={`instruction-input-${tagOf(entry)}-${pathRound}`}
              placeholder="Nothing is added to the tasks sent"
              value={drawn}
              {...(isTerminal ? {} : { rows: Math.max(MIN_INSTRUCTION_ROWS, descriptionRows(draft?.text ?? stored)) })}
              {...entryHint}
              onInput={text => typeInstruction($, entry.id, text, drawn)}
              onSubmit={text => typeInstruction($, entry.id, text, drawn)}
            />
          </Box>
        </Box>
      </Box>
    )
  }

  const projectTextField = (entry: Project, field: ProjectTextField, label: string, placeholder: string, stored: string) => {
    const drawn = instructionDrafts[projectDraftKey(field, entry.id)]?.drawn ?? stored
    return (
      <Box key={`${field}-row-${tagOf(entry)}`} flexDirection="column" alignItems="stretch" gap={0.2} width="100%">
        <Text size="caption" dimColor>
          {label}
        </Text>
        <Box flexDirection="row" width="100%">
          <Box flexGrow={1} flexShrink={1} minWidth={0} flexDirection="column">
            <Input
              key={`${field}-${tagOf(entry)}-${pathRound}`}
              placeholder={placeholder}
              value={drawn}
              {...fieldRows}
              {...entryHint}
              onInput={text => typeProjectText($, entry.id, field, text, drawn)}
              onSubmit={text => typeProjectText($, entry.id, field, text, drawn)}
            />
          </Box>
        </Box>
      </Box>
    )
  }

  const placeChip = (entry: Project, where: ChatPlace, current: ChatPlace) =>
    part(
      `chat-place-${where}-${tagOf(entry)}`,
      { kind: 'action', action: 'chatPlace', value: `${where}:${entry.id}`, label: CHAT_PLACE_LABEL[where], tone: where === current ? 'neutral' : 'plain', size: 'caption', height: INFO_HEIGHT, isCompact: isTerminal },
      isTerminal ? 1 : INFO_HEIGHT,
      isTerminal ? CHAT_PLACE_LABEL[where].length + 3 : round2(CHIP_PAD + CHAT_PLACE_LABEL[where].length * CHAR_WIDTH.caption),
    ) ?? <Button key={`chat-place-${where}-${tagOf(entry)}`} plain dimColor={where !== current} label={`${where === current ? '●' : '○'}  ${CHAT_PLACE_LABEL[where]}`} onPress={() => setChatPlace($, entry.id, where)} />

  const newChatSection = (entry: Project) => {
    const setting = newChatOf(entry)
    const current = setting.where
    return (
      <Box key={`new-chat-${tagOf(entry)}`} flexDirection="column" alignItems="stretch" gap={0.2} width="100%">
        <Text size="caption" dimColor>
          {NEW_CHAT_LABEL}
        </Text>
        <Box flexDirection="row" alignItems="center" gap="xs" flexWrap="wrap">
          {CHAT_PLACES.map(where => placeChip(entry, where, current))}
        </Box>
        {current === 'cloud' && [
          <Text key={`cloud-help-${tagOf(entry)}`} size="caption" dimColor>
            {CLOUD_HELP}
          </Text>,
          projectTextField(entry, 'environment', 'Environment id', 'Environment id', setting.environment ?? ''),
        ]}
        {current === 'ssh' && [
          <Text key={`ssh-help-${tagOf(entry)}`} size="caption" dimColor>
            {SSH_HELP}
          </Text>,
          projectTextField(entry, 'sshHost', 'Host', 'user@host', setting.sshHost ?? ''),
          projectTextField(entry, 'sshPort', 'Port (optional)', '22', setting.sshPort ?? ''),
          projectTextField(entry, 'sshFolder', 'Folder', '~/project', setting.sshFolder ?? ''),
        ]}
        {projectTextField(entry, 'section', SECTION_LABEL, 'Section name', setting.section ?? '')}
        <Text key={`section-help-${tagOf(entry)}`} size="caption" dimColor>
          {SECTION_HELP}
        </Text>
      </Box>
    )
  }

  const projectRow = (entry: Project) => {
    const pathDraft = draftText(`path:${entry.id}`, entry.file)
    const nameDraft = draftText(`name:${entry.id}`, entry.name)
    const keyDraft = draftText(`key:${entry.id}`, keyOf(entry))
    const isConfirming = pending?.id === entry.id
    const isActive = entry.id === active?.id
    const isOpen = projectsOpen.includes(entry.id) || isConfirming
    const tint = projectTintOf(entry.color)
    return (
      <Box key={`project-${tagOf(entry)}`} flexDirection="column" gap="xs">
        <Box flexDirection="row" alignItems="center" gap="xs">
          <Box flexGrow={1} flexShrink={1} minWidth={0} flexDirection="column">
            {part(
              `project-row-${tagOf(entry)}`,
              { kind: 'projectRow', id: entry.id, name: entry.name, fill: tint.fill, hoverFill: tint.hover, isOpen, isActive, height: SECTION_HEIGHT, isCompact: isTerminal },
              isTerminal ? 1 : SECTION_HEIGHT,
              '100%',
            ) ?? (
              <Button key={`project-row-${tagOf(entry)}`} plain label={`${isOpen ? CHEVRON.open : CHEVRON.closed}  ${entry.name}${isActive ? '  (in use)' : ''}`} onPress={() => toggleProjectCard($, entry.id)} />
            )}
          </Box>
          {isOpen &&
            (solid(`project-save-${tagOf(entry)}`, 'saveProject', entry.id, 'softBlue', 'Save') ?? (
              <Button key={`project-save-${tagOf(entry)}`} variant="primary" label="Save" onPress={() => saveProject($, entry.id)} />
            ))}
          {isOpen &&
            !isDefaultProject(entry) &&
            (solid(`remove-${tagOf(entry)}`, 'askProjectDelete', entry.id, 'softRed', 'Delete') ?? (
              <Button key={`remove-${tagOf(entry)}`} plain dimColor label="Delete" onPress={() => askDelete($, entry.id)} />
            ))}
        </Box>
        {isOpen && (
          <Box key={`project-body-${tagOf(entry)}`} flexDirection="column" alignItems="stretch" width="100%" gap="xs" {...cardFrame}>
            {isConfirming && deleteConfirm(entry, settingsProjects.length === 1)}
            <Box key={`project-color-row-${tagOf(entry)}`} flexDirection="column" gap={0.2}>
              <Text size="caption" dimColor>
                Color
              </Text>
              {part(
                `project-color-${tagOf(entry)}`,
                { kind: 'swatches', status: 'todo', projectId: entry.id, value: isProjectColor(entry.color) ? entry.color : 'gray', options: PROJECT_SWATCHES, height: SETTINGS_CONTROL_HEIGHT, isCompact: isTerminal },
                isTerminal ? 1 : SETTINGS_CONTROL_HEIGHT,
                isTerminal ? PROJECT_SWATCHES.length * 2 : round2(PROJECT_SWATCHES.length * SWATCH_STEP),
              ) ?? (
                <Box flexDirection="row" gap="xs" flexWrap="wrap">
                  {PROJECT_COLOR_ORDER.map(name => (
                    <Button
                      key={`project-color-${tagOf(entry)}-${name}`}
                      plain
                      dimColor={(entry.color ?? 'gray') !== name}
                      label={name}
                      onPress={() => setProjectColor($, entry.id, name)}
                    />
                  ))}
                </Box>
              )}
            </Box>
            {labeledField(
              'Name',
              <Input
                key={`name-${tagOf(entry)}-${pathRound}`}
                placeholder="Project name"
                value={shownText(`name:${entry.id}`, nameDraft)}
                {...fieldRows}
                {...entryHint}
                onInput={async text => {
                  await rememberShown($, `name:${entry.id}`, shownText(`name:${entry.id}`, nameDraft))
                  await updatePathDrafts($, current => ({ ...current, [`name:${entry.id}`]: text }))
                  await clearProjectError($, `name:${entry.id}`)
                }}
                onSubmit={async text => {
                  await updatePathDrafts($, current => ({ ...current, [`name:${entry.id}`]: text }))
                  await saveProject($, entry.id)
                }}
              />,
            )}
            {labeledField(
              'Task ID prefix',
              <Input
                key={`key-${tagOf(entry)}-${pathRound}`}
                placeholder={defaultKeyOf(entry.name)}
                value={shownText(`key:${entry.id}`, keyDraft)}
                {...fieldRows}
                {...entryHint}
                onInput={async text => {
                  await rememberShown($, `key:${entry.id}`, shownText(`key:${entry.id}`, keyDraft))
                  await updatePathDrafts($, current => ({ ...current, [`key:${entry.id}`]: text }))
                }}
                onSubmit={async text => {
                  await updatePathDrafts($, current => ({ ...current, [`key:${entry.id}`]: text }))
                  await saveProject($, entry.id)
                }}
              />,
            )}
            {errorLine(`name:${entry.id}`)}
            {isDefaultProject(entry) ? (
              <Box key={`default-file-${tagOf(entry)}`} flexDirection="column" alignItems="stretch" gap={0.2} width="100%">
                <Text size="caption" dimColor>
                  File
                </Text>
                <Text size="footnote">{entry.file === '' ? 'Saved in the plugin storage until a home folder is known' : entry.file}</Text>
                <Text size="caption" dimColor>
                  The Default project always keeps its file here and cannot be deleted.
                </Text>
              </Box>
            ) : labeledField(
              'File',
              <Input
                key={`path-${tagOf(entry)}-${pathRound}`}
                placeholder="Full path of the task file"
                value={shownText(`path:${entry.id}`, pathDraft)}
                {...fieldRows}
                {...entryHint}
                onInput={async text => {
                  await rememberShown($, `path:${entry.id}`, shownText(`path:${entry.id}`, pathDraft))
                  await updatePathDrafts($, current => ({ ...current, [`path:${entry.id}`]: text }))
                }}
                onSubmit={async text => {
                  await updatePathDrafts($, current => ({ ...current, [`path:${entry.id}`]: text }))
                  await saveProject($, entry.id)
                }}
              />,
            )}
            {instructionField(entry)}
            {newChatSection(entry)}
          </Box>
        )}
      </Box>
    )
  }

  const defaultPathHint = (name: string) => {
    const file = `${slugOf(name.trim() === '' ? 'project' : name)}.json`
    return platform === 'windows' && homePath !== undefined ? joinPath(homePath, FILE_FOLDER, file) : `~/${FILE_FOLDER}/${file}`
  }

  const projectFormView = (form: ProjectForm) => (
    <Box key="project-form" flexDirection="column" alignItems="stretch" width="100%" gap="xs" {...cardFrame}>
      <Text size="footnote" weight="semibold">
        New project
      </Text>
      {labeledField(
        'Name',
        <Input
          key={`new-project-name-${pathRound}`}
          placeholder="Project name"
          value={shownText(FORM_FIELD.name, form.name)}
          {...fieldRows}
          {...entryHint}
          autoFocus
          onInput={async name => {
            await rememberShown($, FORM_FIELD.name, shownText(FORM_FIELD.name, form.name))
            await patchProjectForm($, { name })
            await clearProjectError($, NEW_PROJECT_KEY)
          }}
          onSubmit={async name => {
            await patchProjectForm($, { name })
            await submitProjectForm($)
          }}
        />,
      )}
      {labeledField(
        'Task ID prefix',
        <Input
          key={`new-project-key-${pathRound}`}
          placeholder={defaultKeyOf(form.name)}
          value={shownText(FORM_FIELD.key, form.key ?? defaultKeyOf(form.name))}
          {...fieldRows}
          {...entryHint}
          onInput={async key => {
            await rememberShown($, FORM_FIELD.key, shownText(FORM_FIELD.key, form.key ?? defaultKeyOf(form.name)))
            await patchProjectForm($, { key })
          }}
          onSubmit={async key => {
            await patchProjectForm($, { key })
            await submitProjectForm($)
          }}
        />,
      )}
      {labeledField(
        'File',
        <Input
          key={`new-project-path-${pathRound}`}
          placeholder={defaultPathHint(form.name)}
          value={shownText(FORM_FIELD.path, form.path)}
          {...fieldRows}
          {...entryHint}
          onInput={async path => {
            await rememberShown($, FORM_FIELD.path, shownText(FORM_FIELD.path, form.path))
            await patchProjectForm($, { path })
            await clearProjectError($, NEW_PROJECT_KEY)
          }}
          onSubmit={async path => {
            await patchProjectForm($, { path })
            await submitProjectForm($)
          }}
        />,
      )}
      <Text size="caption" dimColor>
        Where the tasks are saved. Leave it empty for the default. If a task file is there, its tasks are loaded.
      </Text>
      {errorLine(NEW_PROJECT_KEY)}
      <Box flexDirection="row" justifyContent="flex-end" gap="xs">
        <Button key="project-form-cancel" variant="secondary" label="Cancel" onPress={() => closeProjectForm($)} />
        {solid('project-add', 'addProject', '', 'softBlue', 'Add project') ?? (
          <Button key="project-add" variant="primary" label="Add project" onPress={() => submitProjectForm($)} />
        )}
      </Box>
    </Box>
  )

  const settingsProjects = draft === null || registry.some(entry => entry.id === draft.id) ? registry : [...registry, draft]

  return { projectRow, projectFormView, settingsProjects }
}

export type ProjectCards = ReturnType<typeof projectCardsOf>
