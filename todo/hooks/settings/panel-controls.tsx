import type { EngineInterface } from 'claude-code'

import type { SettingField, SolidAction, SolidTone } from '../../types'

import {
  CHEVRON,
  DIVIDER,
  ID_SWITCH_WIDTH,
  MORE_LABEL_WIDTH,
  PLUS_WIDTH,
  SECTION_HEIGHT,
  SEGMENTS_WIDTH,
  SETTING_LABEL_WIDTH,
  SETTINGS_BUTTON_HEIGHT,
  SETTINGS_CONTROL_HEIGHT,
  SOLID_PAD,
} from '../theme'
import { round2 } from '../util'
import type { View } from '../view'
import { SETTING_LABEL, STEP_LABEL, STEPS } from './model'
import { setTextSize, togglePriorities, toggleSection, toggleShowIds } from './store'

export function panelControlsOf($: EngineInterface, v: View) {
  const { Box, Button, drafts, Input, isTerminal, part, pathRound, sectionsOpen, shownFields, sizes, Text } = v

  const sectionHeader = (id: string, title: string, actionLabel: string | null = null) => {
    const isOpen = sectionsOpen.includes(id)
    return (
      part(`section-${id}`, { kind: 'section', id, title, isOpen, actionLabel, height: SECTION_HEIGHT, isCompact: isTerminal }, isTerminal ? 1 : SECTION_HEIGHT, '100%') ?? (
        <Button key={`section-${id}`} plain onPress={() => toggleSection($, id)}>
          <Text size="footnote" weight="semibold">
            {`${isOpen ? CHEVRON.open : CHEVRON.closed}  ${title}`}
          </Text>
        </Button>
      )
    )
  }

  const solid = (key: string, action: SolidAction, value: string, tone: SolidTone, label: string, hasPlus = false) =>
    part(
      key,
      { kind: 'solid', action, value, tone, hasPlus, label, height: SETTINGS_BUTTON_HEIGHT, isCompact: isTerminal },
      isTerminal ? 1 : SETTINGS_BUTTON_HEIGHT,
      isTerminal ? label.length + (hasPlus ? 4 : 2) : round2(label.length + SOLID_PAD + (hasPlus ? PLUS_WIDTH : 0)),
    )

  const labeledField = (label: string, input: ReturnType<typeof Input>) => (
    <Box key={`field-${label}`} flexDirection="column" alignItems="stretch" gap={0.2} width="100%">
      <Text size="caption" dimColor>
        {label}
      </Text>
      <Box flexDirection="row" width="100%">
        <Box flexGrow={1} flexShrink={1} minWidth={0} flexDirection="column">
          {input}
        </Box>
      </Box>
    </Box>
  )

  const idSwitchLabel = sizes.showIds ? 'On' : 'Off'
  const idSwitch = (
    <Box key="show-ids" flexDirection="row" alignItems="center" gap="xs">
      <Box width={MORE_LABEL_WIDTH} flexShrink={0}>
        <Text size="footnote">Show task IDs</Text>
      </Box>
      {part(
        'show-ids',
        { kind: 'action', action: 'toggleIds', value: '', label: idSwitchLabel, tone: 'neutral', size: 'footnote', height: SETTINGS_CONTROL_HEIGHT, isCompact: isTerminal },
        isTerminal ? 1 : SETTINGS_CONTROL_HEIGHT,
        isTerminal ? 4 : ID_SWITCH_WIDTH,
      ) ?? <Button key="show-ids" plain label={idSwitchLabel} onPress={() => toggleShowIds($)} />}
    </Box>
  )

  const priorityLabel = sizes.showPriorities === true ? 'On' : 'Off'
  const prioritySwitch = (
    <Box key="show-priorities-row" flexDirection="row" alignItems="center" gap="xs">
      <Box width={MORE_LABEL_WIDTH} flexShrink={0}>
        <Text size="footnote">Show priority counts</Text>
      </Box>
      {part(
        'show-priorities',
        { kind: 'action', action: 'togglePriorities', value: '', label: priorityLabel, tone: 'neutral', size: 'footnote', height: SETTINGS_CONTROL_HEIGHT, isCompact: isTerminal },
        isTerminal ? 1 : SETTINGS_CONTROL_HEIGHT,
        isTerminal ? 4 : ID_SWITCH_WIDTH,
      ) ?? <Button key="show-priorities" plain label={priorityLabel} onPress={() => togglePriorities($)} />}
    </Box>
  )

  const sizeRow = (field: SettingField) => (
    <Box key={`size-${field}`} flexDirection="row" alignItems="center" gap="xs">
      <Box width={SETTING_LABEL_WIDTH} flexShrink={0}>
        <Text size="footnote">{SETTING_LABEL[field]}</Text>
      </Box>
      {part(`size-${field}`, { kind: 'segments', field, value: sizes[field], height: SETTINGS_CONTROL_HEIGHT, isCompact: isTerminal }, isTerminal ? 1 : SETTINGS_CONTROL_HEIGHT, SEGMENTS_WIDTH) ?? (
        <Box flexDirection="row" gap="xs">
          {STEPS.map(step => (
            <Button
              key={`size-${field}-${step}`}
              plain
              dimColor={sizes[field] !== step}
              label={STEP_LABEL[step]}
              onPress={() => setTextSize($, field, step)}
            />
          ))}
        </Box>
      )}
    </Box>
  )

  const draftText = (key: string, fallback: string) => {
    const typed = drafts[key]
    return typeof typed === 'string' ? typed : fallback
  }

  const shownText = (key: string, live: string) => (shownFields.round === pathRound ? shownFields.values[key] : undefined) ?? live

  const cardFrame = isTerminal ? {} : { borderStyle: 'single', borderColor: DIVIDER, padding: 0, paddingX: 0.8, paddingY: 0.5 }

  return { sectionHeader, solid, labeledField, draftText, shownText, cardFrame, idSwitch, prioritySwitch, sizeRow }
}

export type PanelControls = ReturnType<typeof panelControlsOf>
