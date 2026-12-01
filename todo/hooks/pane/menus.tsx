import type { EngineInterface } from 'claude-code'

import type { MenuField, MenuOption } from '../../types'

import { pickProject } from '../projects/active'
import { TEXT_SIZE } from '../settings/model'
import { chipOf } from '../statuses/list'
import { pickPriority, pickStatus } from '../tasks/actions'
import { isPriority, PRIORITY, PRIORITY_ORDER } from '../tasks/model'
import { MENU_WIDTH, menuHeightOf, projectTintOf, ROW_GAP, ROW_PAD_X, SELECT_WIDTH, STATUS_COLUMN } from '../theme'
import { placedAt } from '../snap'
import { round2 } from '../util'
import type { View } from '../view'

export function menusOf($: EngineInterface, v: View) {
  const { Box, Button, draft, isTerminal, part, registry, sizes, statuses, statusMenuWidth } = v

  const optionsFor = (field: MenuField): MenuOption[] => {
    if (field === 'status') return statuses.map(({ id: value }) => ({ value, chip: chipOf(value, statuses), level: null, label: null, fill: null, hoverFill: null }))
    if (field === 'priority') return PRIORITY_ORDER.map(value => ({ value, chip: null, level: PRIORITY[value], label: null, fill: null, hoverFill: null }))
    return [...registry, ...(draft === null || registry.some(entry => entry.id === draft.id) ? [] : [draft])].map(entry => {
      const tint = projectTintOf(entry.color)
      return { value: entry.id, chip: null, level: null, label: entry.name, fill: tint.fill, hoverFill: tint.hover }
    })
  }

  const plainMenu = (id: string, field: MenuField, current: string) => (
    <Box flexDirection="column">
      {optionsFor(field).map(option => (
        <Button
          key={`${field}-${id}-${option.value}`}
          plain
          label={`${option.chip?.label ?? option.level?.label ?? option.label ?? option.value}${option.value === current ? '  ✓' : ''}`}
          onPress={() =>
            field === 'status'
              ? pickStatus($, id, option.value)
              : field === 'priority' && isPriority(option.value)
                ? pickPriority($, id, option.value)
                : pickProject($, option.value)
          }
        />
      ))}
    </Box>
  )

  const menuCard = (id: string, field: MenuField, current: string) => {
    const options = optionsFor(field)
    const height = isTerminal ? options.length + 2 : menuHeightOf(options.length)
    return (
      part(
        `menu-${field}-${id}`,
        { kind: 'menu', id, field, options, current, statusSize: TEXT_SIZE.status[sizes.status], isCompact: isTerminal },
        height,
        field === 'status' ? statusMenuWidth : MENU_WIDTH[field],
      ) ?? plainMenu(id, field, current)
    )
  }

  const menuRight = (field: MenuField) =>
    round2(field === 'status' ? ROW_PAD_X + SELECT_WIDTH + ROW_GAP : ROW_PAD_X + SELECT_WIDTH + ROW_GAP + STATUS_COLUMN + ROW_GAP)

  const floatingMenu = (id: string, field: MenuField, current: string, top: number, right: number) => (
    <Box key={`menu-box-${field}-${id}`} position="absolute" {...placedAt(top, right)} flexDirection="column">
      {menuCard(id, field, current)}
    </Box>
  )

  const inlineMenu = (id: string, field: MenuField, current: string) => (
    <Box key={`menu-box-${field}-${id}`} flexDirection="row" justifyContent="flex-end" paddingRight={field === 'status' ? 0.75 : 10}>
      {menuCard(id, field, current)}
    </Box>
  )

  return { optionsFor, menuCard, menuRight, floatingMenu, inlineMenu }
}

export type Menus = ReturnType<typeof menusOf>
