import type { ChatWhere, ColorName, MenuField, Swatch, TextSize, TextStep, Tone } from '../types'

import { round2 } from './util'

export const CHEVRON = { closed: '▸', open: '▾' }
export const ENTER_HINT = '↵'
export const DIVIDER = 'promptBorderShimmer'
export const LINK_INK = 'suggestion'
export const CODE_FILL = '#7f848e1f'
export const QUOTE_EDGE = 'subtle'
export const BULLET = '•'
export const BLANK_HEIGHT = 0.5
export const STEP_UP: Record<TextSize, TextSize> = { caption: 'footnote', footnote: 'body', body: 'heading', heading: 'title', title: 'title' }
export const SELECTION_TINT = '#2f6fed14'
export const SELECTION_EDGE = '#2f6fed59'
export const ROW_HEIGHT = 1.45
export const GROUP_HEIGHT = 1.35
export const CONTROL_HEIGHT = 1.3
const OPTION_HEIGHT = 1.4
const MENU_FRAME = 0.5
export const MENU_DROP = 0.1
export const HAIRLINE_HEIGHT = 0.05
export const FILLER_MIN = 3
export const SUBTASK_LABEL = '+ Subtask'
export const FILLER_RESERVE = 12
export const DROP_REACH = 1.45
export const NEST_EDGE = 0.4
export const ID_CHAR_WIDTH = 0.9
export const ID_PAD = 0.8
export const ID_SWITCH_WIDTH = 5
export const MORE_LABEL_WIDTH = 16
export const QUICK_ACTION_WIDTH = 6
export const DATE_GROUP_TITLE = 'Group by meeting date'
export const DATE_GROUP_HELP = "Splits a status's tasks into days by their meeting date, newest day first."
export const ENTRY_HEIGHT = 2.8
export const GAP_HEIGHT = 0.3
export const PANE_PAD = { x: 0.6, y: 0.5 }
export const SECTION_GAP = 0.6
export const ROW_PAD_X = 0.5
export const ROW_GAP = 0.8
export const SELECT_WIDTH = 1.92
export const MENU_WIDTH: Record<MenuField, number> = { status: 15, priority: 14, project: 26 }
export const SETTINGS_ICON_WIDTH = 2.6
export const SEGMENTS_WIDTH = 19
export const SETTING_LABEL_WIDTH = 9
export const DELETE_WIDTH = 7.5
type ActionSize = 'caption' | 'footnote' | 'body'
export const ACTION_SIZE: Record<TextStep, ActionSize> = { small: 'caption', medium: 'footnote', large: 'body' }
export const ACTION_CHIP_HEIGHT: Record<ActionSize, number> = { caption: 1.05, footnote: 1.1, body: 1.3 }
export const CHAR_WIDTH: Record<ActionSize, number> = { caption: 0.92, footnote: 0.98, body: 1.08 }
export const CHIP_PAD = 1.65
export const CHIP_ICON_WIDTH = 1.92
export const CHIP_ICON_GAP = 0.6
export const CHAT_LABEL: Record<ChatWhere, string> = { new: 'New', here: 'This' }
export const GO_CHAT_LABEL = 'Chat'
export const GO_CHAT_PAD = 1.2
export const CHIP_MAX_WIDTH = 26
export const CHIP_NAME_LIMIT = 24
export const CHIP_CHAR_WIDTH = 0.95
export const CHIP_FRAME_WIDTH = 4.9
export const ELLIPSIS = '…'
export const SWATCH_STEP = 3
export const CREATE_LABEL = 'Create'
export const CREATE_HEIGHT = 1.35
export const CREATE_WIDTH = 9.6
export const FIELD_RING = 'promptBorder'
export const NOTES_INSET = 0.4
export const CARD_EDGE = 'promptBorder'
export const CARD_GAP = 0.6
export const CARD_BORDER_LINES = 0.05
export const CARD_BORDER_COLUMNS = 0.12
export const CARD_PAD_X = 0.8
export const CARD_PAD_Y = 0.8
export const BAR_GAP = 0.6
export const DATE_PAD = 0.84
export const DATE_CHAR_WIDTH: Record<ActionSize, number> = { caption: 0.78, footnote: 0.85, body: 0.91 }
export const BAR_PAD_Y = 0.5
export const CALENDAR_HEIGHT = 11.8
export const CALENDAR_WIDTH = 27.3
export const CALENDAR_PAD_Y = 0.8
export const DAY_HEIGHT = 1.3
export const FRAME_EDGE = 'promptBorderShimmer'
export const FRAME_PAD_X = 1.4
export const FRAME_PAD_Y = 0.8
export const FRAME_GAP = 0.6
export const SEARCH_SHIFT = { down: -0.55, across: -0.12 }
export const SEARCH_CLEAR_SIZE = 1.05
export const SEARCH_CLEAR_WIDTH = 2.6
export const SEARCH_CLEAR_TOP = 0.1
export const SEARCH_CLEAR_RIGHT = 0.3
export const SUBMIT_WIDTH = 8
export const SOLID_PAD = 2.4
export const SETTINGS_CONTROL_HEIGHT = 1.1
export const SECTION_HEIGHT = 1.5
export const SUB_INDENT = 0.9
export const SUB_GAP = 0.7
export const GUIDE_WIDTH = 0.12
export const SETTINGS_BUTTON_HEIGHT = 1.2

export const PLUS_WIDTH = 1.9
export const CHOICES_WIDTH = 33
export const CHOICE_LABEL_WIDTH = 8
export const CHOICE_CHAR_WIDTH = 0.82
export const CHOICE_ROW_GAP = 0.2
export const CHOICE_SEGMENT_PAD = 3.4
export const FORM_PAD_X = 0.8
export const GROUP_LABEL_MIN = 7.2
export const GROUP_LABEL_CHAR = 0.95
export const GROUP_LABEL_PAD = 0.6
export const STATUS_MENU_PAD = 7.5
export const DESCRIPTION_SHARE = 0.7
export const MIN_DESCRIPTION_ROWS = 2
export const ERROR_INK = 'error'
export const INFO_LABEL = 'ⓘ'
export const INFO_COMPACT_LABEL = '(i)'
export const INFO_WIDTH = 2.6
export const INFO_HEIGHT = 1
export const RESET_LABEL = 'Reset to default'
export const INSTRUCTION_LABEL = 'AI instruction'
export const INSTRUCTION_HELP =
  'Added to the end of every task sent to a chat from this project. Use it to tell the AI how to work. {ids} becomes the codes of the tasks sent; {inProgress}, {review} and {done} become the current names of those statuses; {chatName} becomes the name for the chat: the task code and title for one task, or the codes joined by - for several. Leave it empty to add nothing.'
export const MIN_INSTRUCTION_ROWS = 3
export const CHAT_PLACE_LABEL = { local: 'Local folder', cloud: 'Cloud environment', ssh: 'SSH' } as const
export const NEW_CHAT_LABEL = 'New chats open in'
export const SECTION_LABEL = 'Sidebar section (experimental)'
export const SECTION_HELP = 'The name of one of your sidebar sections. When a task from this project starts a new chat, the chat is filed there if the app lets the plugin do it; otherwise Claude is asked to file it.'
export const CLOUD_HELP = 'The id of a cloud environment, as the app uses it after environment= in its addresses. With no id the chat opens in the local folder.'
export const SSH_HELP = 'Host as user@host or host, an optional port, and the remote folder starting with / or ~/. With no host the chat opens in the local folder.'

export const DANGER_EDGE = '#dc3c3d66'
export const EDITOR_HELP = '⌘B bold, ⌘I italic, ⌘K link, ⌘E code, ⌘⇧X strike, ⌘⇧8 list, ⌘⇧7 numbered, ⌘⇧9 quote, Tab indent, ⌘↵ done'

export const COLOR_ORDER: readonly ColorName[] = ['gray', 'blue', 'yellow', 'green', 'red', 'purple', 'teal']
const COLOR_BASE: Record<ColorName, { ink: string; base: string }> = {
  gray: { ink: 'inactive', base: '#7f848e' },
  blue: { ink: 'suggestion', base: '#2f6fed' },
  yellow: { ink: 'warning', base: '#e0a100' },
  green: { ink: 'success', base: '#1f9d55' },
  red: { ink: 'error', base: '#dc3c3d' },
  purple: { ink: '#8a63d2', base: '#8a63d2' },
  teal: { ink: '#14998b', base: '#14998b' },
  orange: { ink: '#e8730c', base: '#e8730c' },
  pink: { ink: '#d6409f', base: '#d6409f' },
  indigo: { ink: '#5b5bd6', base: '#5b5bd6' },
  lime: { ink: '#65a30d', base: '#65a30d' },
  cyan: { ink: '#0891b2', base: '#0891b2' },
  brown: { ink: '#92603a', base: '#92603a' },
}
export const PROJECT_COLOR_ORDER: readonly ColorName[] = [...COLOR_ORDER, 'orange', 'pink', 'indigo', 'lime', 'cyan', 'brown']
const TINT_ALPHA = { fill: '1f', edge: '66', open: '12', folded: '26', hover: '30' }
export const toneOf = (name: ColorName): Tone => ({
  ink: COLOR_BASE[name].ink,
  base: COLOR_BASE[name].base,
  fill: `${COLOR_BASE[name].base}${TINT_ALPHA.fill}`,
  edge: `${COLOR_BASE[name].base}${TINT_ALPHA.edge}`,
})
export const groupTintOf = (name: ColorName) => ({
  open: `${COLOR_BASE[name].base}${TINT_ALPHA.open}`,
  folded: `${COLOR_BASE[name].base}${TINT_ALPHA.folded}`,
  hover: `${COLOR_BASE[name].base}${TINT_ALPHA.hover}`,
})
const PROJECT_TINT = { fill: '29', hover: '40' }
export const isProjectColor = (value: unknown): value is ColorName => PROJECT_COLOR_ORDER.includes(value as ColorName)
export const projectTintOf = (color: unknown) => {
  const base = COLOR_BASE[isProjectColor(color) ? color : 'gray'].base
  return { fill: `${base}${PROJECT_TINT.fill}`, hover: `${base}${PROJECT_TINT.hover}` }
}

export const SWATCHES: Swatch[] = COLOR_ORDER.map(name => ({ name, ...toneOf(name) }))
export const PROJECT_SWATCHES: Swatch[] = PROJECT_COLOR_ORDER.map(name => ({ name, ...toneOf(name) }))

export const STATUS_COLUMN = 2.64

export const isColorName = (value: unknown): value is ColorName => COLOR_ORDER.includes(value as ColorName)

export const menuHeightOf = (count: number) => round2(count * OPTION_HEIGHT + MENU_FRAME)
