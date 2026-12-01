import type { EngineInterface } from 'claude-code'

import { openProjectForm } from '../projects/form'
import { DIVIDER, GUIDE_WIDTH, SUB_GAP, SUB_INDENT } from '../theme'
import type { View } from '../view'
import { SETTING_FIELDS } from './model'
import type { PanelControls } from './panel-controls'
import type { ProjectCards } from './project-cards'
import type { StatusRows } from './status-rows'

export function settingsPanelOf($: EngineInterface, v: View, panelControls: PanelControls, statusRows: StatusRows, projectCards: ProjectCards) {
  const { Box, Button, hasClients, isTerminal, newProject, sectionsOpen, statuses, Text } = v
  const { idSwitch, prioritySwitch, sectionHeader, sizeRow } = panelControls
  const { addStatusField, dateGroupBlock, statusRow } = statusRows
  const { projectFormView, projectRow, settingsProjects } = projectCards

  const settingsPanel = (
    <Box key="settings" flexDirection="column" gap="sm">
      <Text size="footnote" weight="semibold">
        Settings
      </Text>
      <Box flexDirection="column" gap="xs">
        {sectionHeader('text', 'Text size')}
        {sectionsOpen.includes('text') && SETTING_FIELDS.map(sizeRow)}
      </Box>
      <Box flexDirection="column" gap="xs">
        {sectionHeader('statuses', 'Statuses')}
        {sectionsOpen.includes('statuses') && [...statuses.map(statusRow), addStatusField(), dateGroupBlock()]}
      </Box>
      <Box flexDirection="column" gap="xs">
        {sectionHeader('projects', 'Projects', newProject === null ? 'Add project' : null)}
        {!hasClients && newProject === null && <Button key="project-form-open" variant="primary" label="+ Add project" onPress={() => openProjectForm($)} />}
        {(newProject !== null || sectionsOpen.includes('projects')) && (
          <Box key="project-list" flexDirection="row" alignItems="stretch" paddingLeft={SUB_INDENT}>
            {!isTerminal && <Box width={GUIDE_WIDTH} flexShrink={0} backgroundColor={DIVIDER} />}
            <Box flexGrow={1} flexShrink={1} minWidth={0} flexDirection="column" alignItems="stretch" gap="xs" paddingLeft={isTerminal ? 1 : SUB_GAP}>
              {newProject !== null && projectFormView(newProject)}
              {sectionsOpen.includes('projects') && settingsProjects.map(projectRow)}
            </Box>
          </Box>
        )}
      </Box>
      <Box flexDirection="column" gap="xs">
        {sectionHeader('more', 'More')}
        {sectionsOpen.includes('more') && [idSwitch, prioritySwitch]}
      </Box>
    </Box>
  )

  return { settingsPanel }
}

export type SettingsPanel = ReturnType<typeof settingsPanelOf>
