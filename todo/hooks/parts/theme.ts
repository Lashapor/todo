import type { Priority, TaskType, TextSize, TextStep } from '../../types'

import type { Layout } from './state'

export const NOT_HOVERED = -1
export const ID_ZONE = 1
export const PX_X = 0.12
export const PX_Y = 0.05
export const ROOMY: Layout = { padX: 0.5, gap: 0.8, lead: 1.92, priority: 1.92, status: 1.92, select: 1.92 }
export const COMPACT: Layout = { padX: 0, gap: 1, lead: 2, priority: 2, status: 2, select: 2 }
export const DRAG_THRESHOLD = 0.5
export const TARGET_STEPS = 8
export const POLL_TICK_MS = 50
export const IDLE_POLL_TICKS = 8
export const DROP_LINE = { height: 0.1, inset: 0.6, ink: 'suggestion' }
export const DROP_LINE_INDENT = 2.72
export const DROP_BOX = { fill: '#2f6fed1f', edge: 'suggestion' }
export const TRACE_LIMIT = 40
export const STEP_DOWN: Record<TextSize, TextSize> = { caption: 'caption', footnote: 'caption', body: 'footnote', heading: 'body', title: 'heading' }
export const ROW_HEIGHT = 1.45
export const GROUP_HEIGHT = 1.35
export const OPTION_HEIGHT = 1.4
export const MENU_PAD = 0.2
export const MENU_EDGE = 0.05
export const SWATCH_STEP = 3
export const COMPACT_SWATCH_STEP = 2
export const SWATCH_SIZE = { across: 2.4, down: 1 }
export const SWATCH_DOT = { across: 0.72, down: 0.3 }
export const ICON_PX = 16
export const CHEVRON_PX = 12
export const TYPE_COLUMNS: readonly TaskType[] = ['epic', 'feature', 'bug']
export const GROUP_COLUMNS = { arrow: 1.2, kind: 5.2, count: 2.8 }
export const GROUP_FRAME = { edge: 0.12, left: 0.6, right: 0.38, gap: 0.8, labelMin: 3 }
export const FILTER_CHIP = { height: 1.05, padX: 0.35, frame: 0.94, iconGap: 0.4, digit: 0.9, gaps: [0.8, 0.4, 0.3], separator: 0.12, separatorHeight: 0.8 }
export const FILTER_CLEAR = { width: 1.92, height: 1.05, reach: 0.3 }
export const FILTER_CLEAR_INDEX = 100
export const SELECTED_TINT = { fill: '24', edge: '80' }

export const NOTES_MARK = '≡'
export const CHEVRON = { closed: '▸', open: '▾' }
export const COMPACT_TICK = { on: '◉', off: '○' }
export const COMPACT_PICK = { on: '■', off: '□' }
export const COMPACT_TYPE: Record<TaskType, string> = { epic: '!', feature: '+', bug: '•' }

export const DONE_INK = 'success'
export const SELECT_INK = 'suggestion'
export const QUIET_INK = 'inactive'
export const EDGE_INK = 'subtle'
export const LINK_INK = 'suggestion'
export const DANGER_INK = 'error'
export const HAIRLINE = 'promptBorder'
export const MENU_FILL = 'userMessageBackground'
export const CLEAR_FILL = '#00000000'
export const DRAG_FILL = '#2f6fed24'
export const HOVER_FILL = '#7f848e1a'
export const OPEN_FILL = '#7f848e24'
export const SELECTED_FILL = '#2f6fed1a'
export const CODE_FILL = '#7f848e1f'
export const NEUTRAL_FILL = '#7f848e1a'
export const NEUTRAL_HOVER = '#7f848e2e'
export const DANGER_FILL = '#dc3c3d1f'
export const DANGER_HOVER = '#dc3c3d33'
export const SEGMENT_ON = '#2f6fed24'
export const TYPE_INK: Record<TaskType, string> = { epic: '#a45cf0', feature: 'success', bug: 'error' }
export const STEP_ORDER: readonly TextStep[] = ['small', 'medium', 'large']
export const STEP_LABEL: Record<TextStep, string> = { small: 'Small', medium: 'Medium', large: 'Large' }

export const CHIP_PAD_X = 0.55
export const DATE_PAD_X = 0.3
export const DAY_CHEVRON_PX = 10
export const DAY_PAD_X = 0.38
export const DAY_COUNT_GAP = 0.6
export const NEW_TYPE_HEIGHT = 0.8
export const CHIP_ICON_PX = 16
export const FADED_OPACITY = '0.4'

export const COMPACT_PRIORITY: Record<Priority, string> = { high: '^', medium: '=', low: 'v' }
export const COMPACT_STATUS = '■'

export const PLUS_PX = 12
export const CREATE_FILL = '#2f6fed'
export const CREATE_HOVER = '#2559c9'
export const CREATE_INK = '#ffffff'
export const DANGER_SOLID = '#e2584a'
export const DANGER_SOLID_HOVER = '#c9463a'
export const SCROLL_BAR = 0.24
export const CALENDAR = { head: 1.6, weekdays: 1.2, cell: 1.5, mark: { across: 3, down: 1.2 }, arrow: 2.6 }
export const CALENDAR_ARROW = { previous: 100, next: 101 }
export const CALENDAR_PICK_INK = '#ffffff'
export const CALENDAR_PICK_FILL = 'suggestion'
export const CALENDAR_TODAY_EDGE = '#2f6fed59'
