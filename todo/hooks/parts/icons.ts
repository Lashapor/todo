import type { Priority, TaskType } from '../../types'

export const SVG_HEAD = '<svg xmlns="http://www.w3.org/2000/svg"'
const CHECK_PATH = 'M4.6 8.3l2.2 2.2 4.6-4.8'
const filledSquare = (px: number, fill: string, mark: string) =>
  `${SVG_HEAD} width="${px}" height="${px}" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="${fill}"/>${mark}</svg>`
const whiteCheck = `<path d="${CHECK_PATH}" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`
const outlineSquare = (px: number, stroke: string) =>
  `${SVG_HEAD} width="${px}" height="${px}" viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="3" fill="none" stroke="${stroke}" stroke-width="1.5"/></svg>`
const chevron = (px: number, path: string, stroke: string) =>
  `${SVG_HEAD} width="${px}" height="${px}" viewBox="0 0 12 12"><path d="${path}" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
export const ICON_GRAY = '#8a8f98'
const smallChevron = (path: string) =>
  `${SVG_HEAD} width="10" height="10" viewBox="0 0 10 10"><path d="${path}" fill="none" stroke="${ICON_GRAY}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const FEATURE_BLUE = '#4688ec'
const BUG_RED = '#e2584a'
const EPIC_PURPLE = '#a45cf0'

export const TYPE_STROKE: Record<TaskType, string> = { epic: EPIC_PURPLE, feature: FEATURE_BLUE, bug: BUG_RED }
export const PRIORITY_STROKE: Record<Priority, string> = { high: '#e2584a', medium: '#e8a33d', low: '#4688ec' }
export const PRIORITY_PATH: Record<Priority, string> = { high: 'M3.5 10.5L8 6l4.5 4.5', medium: 'M3.5 6.2h9M3.5 9.8h9', low: 'M3.5 5.5L8 10l4.5-4.5' }

export const ICON = {
  epic: (px: number) =>
    `${SVG_HEAD} width="${px}" height="${px}" viewBox="0 0 16 16" fill="none" stroke="${EPIC_PURPLE}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9.4 1.6L3.6 9.1h4.1l-1.1 5.3 5.8-7.6H8.3l1.1-5.2z"/></svg>`,
  feature: (px: number) =>
    `${SVG_HEAD} width="${px}" height="${px}" viewBox="0 0 16 16" fill="none" stroke="${FEATURE_BLUE}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1.25" y="1.25" width="13.5" height="13.5" rx="3"/><path d="${CHECK_PATH}"/></svg>`,
  bug: (px: number) =>
    `${SVG_HEAD} width="${px}" height="${px}" viewBox="0 0 16 16" fill="none" stroke="${BUG_RED}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="8" cy="9.6" rx="3.4" ry="4.1"/><path d="M8 7.2v6.2M5.9 5.9a2.3 2.3 0 0 1 4.2 0M6.7 4.1L5.6 2.3M9.3 4.1l1.1-1.8M4.6 8.1L2.5 7.2M4.6 10.2H2.3M4.9 12.2l-2 1.1M11.4 8.1l2.1-.9M11.4 10.2h2.3M11.1 12.2l2 1.1"/></svg>`,
  done: (px: number) => filledSquare(px, '#22a06b', whiteCheck),
  selected: (px: number) => filledSquare(px, '#2f6fed', whiteCheck),
  empty: (px: number) => outlineSquare(px, ICON_GRAY),
  right: (px: number) => chevron(px, 'M4.5 2.5L8 6l-3.5 3.5', ICON_GRAY),
  left: (px: number) => chevron(px, 'M7.5 2.5L4 6l3.5 3.5', ICON_GRAY),
  down: (px: number) => chevron(px, 'M2.5 4.5L6 8l3.5-3.5', ICON_GRAY),
  tick: (px: number) => chevron(px, 'M2.4 6.3l2.3 2.3 4.9-5', '#2f6fed'),
  sparkle: () =>
    `${SVG_HEAD} width="16" height="16" viewBox="0 0 16 16"><defs><linearGradient id="spark" x1="1" y1="1" x2="15" y2="15" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8b5cf6"/><stop offset="0.5" stop-color="#3b82f6"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs><path fill="url(#spark)" d="M6.5 1C7 4.5 8.5 6 12 6.5 8.5 7 7 8.5 6.5 12 6 8.5 4.5 7 1 6.5 4.5 6 6 4.5 6.5 1z"/><path fill="url(#spark)" d="M12.5 9.5c.3 1.5 1 2.2 2.5 2.5-1.5.3-2.2 1-2.5 2.5-.3-1.5-1-2.2-2.5-2.5 1.5-.3 2.2-1 2.5-2.5z"/></svg>`,
  bubble: () =>
    `${SVG_HEAD} width="16" height="16" viewBox="0 0 16 16"><defs><linearGradient id="talk" x1="1" y1="2" x2="15" y2="14" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3b82f6"/><stop offset="1" stop-color="#14b8a6"/></linearGradient></defs><path fill="url(#talk)" d="M3.5 2h9A2.5 2.5 0 0 1 15 4.5v5a2.5 2.5 0 0 1-2.5 2.5H7.5L4 15v-3h-.5A2.5 2.5 0 0 1 1 9.5v-5A2.5 2.5 0 0 1 3.5 2z"/><circle cx="5" cy="7" r="1" fill="#ffffff"/><circle cx="8" cy="7" r="1" fill="#ffffff"/><circle cx="11" cy="7" r="1" fill="#ffffff"/></svg>`,
  pencil: () =>
    `${SVG_HEAD} width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="${ICON_GRAY}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 2.5l3 3L5.5 13.5 2 14l.5-3.5z"/><path d="M9 4l3 3"/></svg>`,
  cross: () =>
    `${SVG_HEAD} width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="${ICON_GRAY}" stroke-width="1.6" stroke-linecap="round"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>`,
  trash: () =>
    `${SVG_HEAD} width="16" height="16" viewBox="0 0 16 16"><path fill="${BUG_RED}" d="M6.5 1h3a1 1 0 0 1 1 1v1H14a.5.5 0 0 1 .5.5V4a.5.5 0 0 1-.5.5H2a.5.5 0 0 1-.5-.5v-.5A.5.5 0 0 1 2 3h3.5V2a1 1 0 0 1 1-1z"/><path fill="${BUG_RED}" d="M3 5.5h10l-.8 8.6A1.5 1.5 0 0 1 10.7 15.5H5.3a1.5 1.5 0 0 1-1.5-1.4z"/><path d="M6.5 7.5v5.5M9.5 7.5v5.5" stroke="#ffffff" stroke-width="1" stroke-linecap="round"/></svg>`,
  dayRight: () => smallChevron('M3.75 2L6.75 5l-3 3'),
  dayDown: () => smallChevron('M2 3.75L5 6.75l3-3'),
  goChat: () =>
    `${SVG_HEAD} width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#2f6fed" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 2.5h9.6a1.7 1.7 0 0 1 1.7 1.7v5.9a1.7 1.7 0 0 1-1.7 1.7H7.4L4.3 14.3v-2.5H3.2a1.7 1.7 0 0 1-1.7-1.7V4.2a1.7 1.7 0 0 1 1.7-1.7z"/><path d="M6.4 9.2l3.4-3.4M7.3 5.8h2.5v2.5"/></svg>`,
  calendar: (stroke = ICON_GRAY) =>
    `${SVG_HEAD} width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="${stroke}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="12" height="11" rx="2.2"/><path d="M2 6.6h12M5.4 1.6v2.8M10.6 1.6v2.8"/></svg>`,
  sliders: (px: number, stroke: string) =>
    `${SVG_HEAD} width="${px}" height="${px}" viewBox="0 0 16 16" fill="none" stroke="${stroke}" stroke-width="1.4" stroke-linecap="round"><path d="M2 4h12M2 8h12M2 12h12"/><circle cx="5.5" cy="4" r="1.7" fill="${stroke}"/><circle cx="10.5" cy="8" r="1.7" fill="${stroke}"/><circle cx="7.5" cy="12" r="1.7" fill="${stroke}"/></svg>`,
}
export const SWATCH_TICK = (px: number) => chevron(px, 'M2.4 6.3l2.3 2.3 4.9-5', '#ffffff')
export const PLUS_ICON = (px: number, stroke = '#ffffff') =>
  `${SVG_HEAD} width="${px}" height="${px}" viewBox="0 0 12 12"><path d="M6 1.75v8.5M1.75 6h8.5" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round"/></svg>`
