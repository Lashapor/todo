import type { EngineInterface } from 'claude-code'

import { toggleSettings } from '../settings/store'
import { toggleProjectMenu } from '../state'
import {
  CHIP_CHAR_WIDTH,
  CHIP_FRAME_WIDTH,
  CHIP_MAX_WIDTH,
  CHIP_NAME_LIMIT,
  CONTROL_HEIGHT,
  ELLIPSIS,
  MENU_DROP,
  projectTintOf,
  SETTINGS_ICON_WIDTH,
} from '../theme'
import { round2 } from '../util'
import type { View } from '../view'
import type { Menus } from './menus'

export function headerOf($: EngineInterface, v: View, menus: Menus) {
  const { active, Box, Button, currentMenu, isFloating, isTerminal, pane, part, projectName, Text } = v
  const { floatingMenu, menuCard } = menus

  const chipName = projectName.length > CHIP_NAME_LIMIT ? `${projectName.slice(0, CHIP_NAME_LIMIT - 1).trimEnd()}${ELLIPSIS}` : projectName
  const chipWidth = round2(chipName.length * CHIP_CHAR_WIDTH + CHIP_FRAME_WIDTH)
  const isProjectMenuOpen = currentMenu?.kind === 'project'

  const header = (
    <Box key="header" flexDirection="row" alignItems="center" gap="xs" {...(isFloating ? { position: 'relative' as const } : {})}>
      <Text size="heading" weight="semibold">
        ToDo
      </Text>
      {part('settings-icon', { kind: 'settingsIcon', isActive: pane === 'settings', height: CONTROL_HEIGHT, isCompact: isTerminal }, isTerminal ? 1 : CONTROL_HEIGHT, isTerminal ? 3 : SETTINGS_ICON_WIDTH) ?? (
        <Button key="settings-open" plain dimColor label={pane === 'settings' ? 'Close settings' : 'Settings'} onPress={() => toggleSettings($)} />
      )}
      <Box flexGrow={1} />
      {part('project-chip', { kind: 'projectChip', name: chipName, fill: projectTintOf(active?.color).fill, hoverFill: projectTintOf(active?.color).hover, isOpen: isProjectMenuOpen, height: CONTROL_HEIGHT, isCompact: isTerminal }, isTerminal ? 1 : CONTROL_HEIGHT, isTerminal ? Math.min(CHIP_MAX_WIDTH, chipName.length + 3) : chipWidth) ?? (
        <Button key="project-open" plain label={projectName} onPress={() => toggleProjectMenu($)} />
      )}
      {isFloating && isProjectMenuOpen && floatingMenu('projects', 'project', active?.id ?? '', round2(CONTROL_HEIGHT + MENU_DROP), 0)}
    </Box>
  )

  const projectMenuInline = !isFloating && isProjectMenuOpen ? <Box key="project-menu">{menuCard('projects', 'project', active?.id ?? '')}</Box> : undefined

  return { header, projectMenuInline }
}

export type Header = ReturnType<typeof headerOf>
