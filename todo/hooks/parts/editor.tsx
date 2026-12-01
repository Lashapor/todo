import type { ClientPointerEvent } from 'claude-code'

import type { CopyMessage, EditorDoneMessage, EditorMessage, EditorPart, TextSize } from '../../types'

import { caretAt, codeOf, erase, layoutLines, linkOf, newline, offsetIn, put, rowAt, shiftLines, spanOf, toggleLines, wrapWith } from './editor-text'
import type { VisualLine } from './editor-text'
import { across, down, isLeftDown, round3 } from './pointer'
import type { EditorState, PartState, Snap, Surface } from './state'
import { EDGE_INK, HAIRLINE, NOT_HOVERED, SCROLL_BAR } from './theme'

const EDITOR_PAD = { x: 0.6, y: 0.3 }
const EDITOR_LINE: Record<TextSize, number> = { caption: 1, footnote: 1.1, body: 1.25, heading: 1.55, title: 1.9 }
const MONO_CELLS: Record<TextSize, number> = { caption: 0.85, footnote: 0.95, body: 1.05, heading: 1.3, title: 1.6 }
const MIN_EDITOR_ROWS = 3
const HISTORY_LIMIT = 100
const RECENT_LIMIT = 8
const FALLBACK_COLUMNS = 60
const CARET_FILL = '#2f6fed'
const CARET_INK = '#ffffff'
const SELECTION_FILL = '#2f6fed40'
const FOCUS_EDGE = '#2f6fed99'
const NAMED_KEYS = new Set([
  'up', 'down', 'left', 'right', 'return', 'enter', 'tab', 'backspace', 'delete', 'pageup', 'pagedown', 'home', 'end',
  'escape', 'insert', 'clear', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12',
])

const keyText = (key: string) => (key === 'space' ? ' ' : NAMED_KEYS.has(key) ? undefined : key)

export const Editor = (props: EditorPart, surface: Surface) => {
  const ui = surface.elements
  const { Box, Text } = ui
  const lineHeight = props.isCompact ? 1 : EDITOR_LINE[props.size]
  const charCells = props.isCompact ? 1 : MONO_CELLS[props.size]
  const padX = props.isCompact ? 0 : EDITOR_PAD.x
  const padY = props.isCompact ? 0 : EDITOR_PAD.y
  const columns = surface.columns > 0 ? surface.columns : FALLBACK_COLUMNS
  const width = Math.max(8, Math.floor((columns - 2 * padX - SCROLL_BAR) / charCells))
  const maxVisible = Math.max(MIN_EDITOR_ROWS, Math.floor(props.maxRows / lineHeight))

  const fresh = (): EditorState => ({
    ...caretAt(props.text, props.text.length),
    scroll: 0,
    isFocused: false,
    synced: props.text,
    recent: [],
    undo: [],
    redo: [],
    isSelecting: false,
  })
  const stateNow = (): PartState => surface.state ?? { hovered: NOT_HOVERED }
  const editNow = (): EditorState => stateNow().edit ?? fresh()

  const synced = (): EditorState => {
    const edit = editNow()
    if (props.text === edit.synced) return edit
    if (edit.recent.includes(props.text) || props.text === edit.text) return { ...edit, synced: props.text }
    const at = Math.min(edit.cursor, props.text.length)
    return { ...edit, ...caretAt(props.text, at), synced: props.text, recent: [] }
  }

  const visibleOf = (count: number) => Math.min(maxVisible, Math.max(MIN_EDITOR_ROWS, count + 1))
  const inView = (edit: EditorState): EditorState => {
    const lines = layoutLines(edit.text, width)
    const row = rowAt(lines, edit.cursor)
    const visible = visibleOf(lines.length)
    const top = Math.min(edit.scroll, Math.max(0, lines.length - visible))
    const scroll = row < top ? row : row >= top + visible ? row - visible + 1 : top
    return { ...edit, scroll: Math.max(0, scroll) }
  }

  const store = (edit: EditorState) => surface.setState({ ...stateNow(), edit: inView(edit) })

  const commit = (edit: EditorState, next: Snap) => {
    if (next.text === edit.text) {
      store({ ...edit, cursor: next.cursor, anchor: next.anchor, goal: undefined })
      return
    }
    const message: EditorMessage = { editor: props.id, value: next.text }
    surface.post(message)
    store({
      ...edit,
      ...next,
      goal: undefined,
      synced: edit.synced,
      recent: [...edit.recent, next.text].slice(-RECENT_LIMIT),
      undo: [...edit.undo, { text: edit.text, cursor: edit.cursor, anchor: edit.anchor }].slice(-HISTORY_LIMIT),
      redo: [],
    })
  }

  const travel = (edit: EditorState, from: 'undo' | 'redo') => {
    const stack = edit[from]
    const target = stack[stack.length - 1]
    if (target === undefined) return
    const other = from === 'undo' ? 'redo' : 'undo'
    const message: EditorMessage = { editor: props.id, value: target.text }
    surface.post(message)
    store({
      ...edit,
      ...target,
      recent: [...edit.recent, target.text].slice(-RECENT_LIMIT),
      [from]: stack.slice(0, -1),
      [other]: [...edit[other], { text: edit.text, cursor: edit.cursor, anchor: edit.anchor }],
    })
  }

  const move = (edit: EditorState, to: number, isExtending: boolean, goal?: number) =>
    store({ ...edit, cursor: Math.max(0, Math.min(edit.text.length, to)), anchor: isExtending ? edit.anchor : Math.max(0, Math.min(edit.text.length, to)), goal })

  const copySelection = (edit: EditorState) => {
    const [from, to] = spanOf(edit)
    if (from === to) return false
    const message: CopyMessage = { copyText: edit.text.slice(from, to) }
    surface.post(message)
    return true
  }

  const onShortcut = (edit: EditorState, key: string, isShift: boolean) => {
    if (key === 'b') return commit(edit, wrapWith(edit, '**', '**', 'bold text'))
    if (key === 'i') return commit(edit, wrapWith(edit, '*', '*', 'italic text'))
    if (key === 'e') return commit(edit, codeOf(edit))
    if (key === 'k') return commit(edit, linkOf(edit))
    if (isShift && key === 'x') return commit(edit, wrapWith(edit, '~~', '~~', 'text'))
    if (isShift && (key === '8' || key === '*')) return commit(edit, toggleLines(edit, 'bullet'))
    if (isShift && (key === '7' || key === '&')) return commit(edit, toggleLines(edit, 'number'))
    if (isShift && (key === '9' || key === '(')) return commit(edit, toggleLines(edit, 'quote'))
    if (isShift && key === 'h') return commit(edit, toggleLines(edit, 'heading'))
    if (key === 'z') return travel(edit, isShift ? 'redo' : 'undo')
    if (key === 'y') return travel(edit, 'redo')
    if (key === 'a') return store({ ...edit, anchor: 0, cursor: edit.text.length })
    if (key === 'c') return void copySelection(edit)
    if (key === 'x') return copySelection(edit) ? commit(edit, put(edit, '')) : undefined
    if (key === 'return' || key === 'enter') {
      const message: EditorDoneMessage = { editorDone: props.id }
      surface.post(message)
    }
    return undefined
  }

  const onArrow = (edit: EditorState, key: string, isShift: boolean, isMeta: boolean) => {
    const lines = layoutLines(edit.text, width)
    const row = rowAt(lines, edit.cursor)
    const line = lines[row] ?? { start: 0, end: 0 }
    const [from, to] = spanOf(edit)
    const column = edit.goal ?? edit.cursor - line.start
    const page = Math.max(1, visibleOf(lines.length) - 1)
    if (key === 'left') return move(edit, isMeta ? line.start : !isShift && from !== to ? from : edit.cursor - 1, isShift)
    if (key === 'right') return move(edit, isMeta ? line.end : !isShift && from !== to ? to : edit.cursor + 1, isShift)
    if (key === 'home') return move(edit, line.start, isShift)
    if (key === 'end') return move(edit, line.end, isShift)
    if (key === 'up') return isMeta ? move(edit, 0, isShift) : move(edit, row === 0 ? 0 : offsetIn(lines, row - 1, column), isShift, column)
    if (key === 'down')
      return isMeta ? move(edit, edit.text.length, isShift) : move(edit, row >= lines.length - 1 ? edit.text.length : offsetIn(lines, row + 1, column), isShift, column)
    if (key === 'pageup') return move(edit, offsetIn(lines, row - page, column), isShift, column)
    if (key === 'pagedown') return move(edit, offsetIn(lines, row + page, column), isShift, column)
    return undefined
  }

  surface.onKey(event => {
    const edit = { ...synced(), isFocused: true }
    const isCommand = event.meta === true || event.ctrl === true
    const isShift = event.shift === true
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
    if (isCommand && key !== 'backspace' && key !== 'delete' && !['left', 'right', 'up', 'down'].includes(key)) return onShortcut(edit, key, isShift)
    if (['left', 'right', 'up', 'down', 'home', 'end', 'pageup', 'pagedown'].includes(key)) return onArrow(edit, key, isShift, isCommand)
    if (key === 'return' || key === 'enter') return commit(edit, isShift ? put(edit, '\n') : newline(edit))
    if (key === 'tab') return commit(edit, shiftLines(edit, isShift))
    if (key === 'backspace') return commit(edit, erase(edit, false, isCommand))
    if (key === 'delete') return commit(edit, erase(edit, true, isCommand))
    const typed = keyText(event.key)
    if (typed !== undefined) return commit(edit, put(edit, typed))
    return undefined
  })

  const offsetAtPointer = (edit: EditorState, event: ClientPointerEvent) => {
    const lines = layoutLines(edit.text, width)
    const row = edit.scroll + Math.floor(Math.max(0, down(event) - padY) / lineHeight)
    if (row >= lines.length) return edit.text.length
    return offsetIn(lines, row, Math.round(Math.max(0, across(event) - padX) / charCells))
  }

  surface.onPointer(event => {
    const state = stateNow()
    const edit = synced()
    if (event.type === 'leave') return surface.setState({ ...state, hovered: NOT_HOVERED, edit })
    if (event.type === 'enter') return surface.setState({ ...state, hovered: 0, edit })
    if (event.type === 'up') return edit.isSelecting ? surface.setState({ ...state, edit: { ...edit, isSelecting: false } }) : undefined
    if (event.type === 'move' && edit.isSelecting) {
      const at = offsetAtPointer(edit, event)
      return at === edit.cursor ? undefined : surface.setState({ ...state, edit: inView({ ...edit, cursor: at }) })
    }
    if (!isLeftDown(event)) return undefined
    const at = offsetAtPointer(edit, event)
    return surface.setState({ ...state, edit: { ...edit, cursor: at, anchor: event.shift === true ? edit.anchor : at, isFocused: true, isSelecting: true, goal: undefined } })
  })

  const edit = synced()
  if (edit !== surface.state?.edit && surface.state?.edit !== undefined) surface.setState({ ...stateNow(), edit })
  const lines = layoutLines(edit.text, width)
  const visible = visibleOf(lines.length)
  const top = Math.min(edit.scroll, Math.max(0, lines.length - visible))
  const [from, to] = spanOf(edit)
  const caretRow = rowAt(lines, edit.cursor)
  const showsCaret = edit.isFocused && from === to

  const lineView = (line: VisualLine, row: number) => {
    const text = edit.text.slice(line.start, line.end)
    const pieces: { text: string; kind: 'plain' | 'selected' | 'caret' }[] = []
    const cut = (start: number, end: number, kind: 'plain' | 'selected') => {
      if (end > start) pieces.push({ text: edit.text.slice(start, end), kind })
    }
    if (showsCaret && row === caretRow) {
      cut(line.start, edit.cursor, 'plain')
      const under = edit.cursor < line.end ? edit.text.slice(edit.cursor, edit.cursor + 1) : ' '
      pieces.push({ text: under, kind: 'caret' })
      cut(Math.min(line.end, edit.cursor + 1), line.end, 'plain')
    } else {
      const selFrom = Math.max(line.start, Math.min(line.end, from))
      const selTo = Math.max(line.start, Math.min(line.end, to))
      cut(line.start, selFrom, 'plain')
      cut(selFrom, selTo, 'selected')
      cut(selTo, line.end, 'plain')
      if (from !== to && to > line.end && from <= line.end && row < lines.length - 1) pieces.push({ text: ' ', kind: 'selected' })
    }
    return (
      <Box height={lineHeight} flexShrink={0} flexDirection="row" alignItems="center">
        <Text size={props.size} mono wrap="clip">
          {pieces.length === 0 && text === '' ? ' ' : pieces.map(piece => (
            <Text
              {...(piece.kind === 'caret' ? { backgroundColor: CARET_FILL, color: CARET_INK } : {})}
              {...(piece.kind === 'selected' ? { backgroundColor: SELECTION_FILL } : {})}
            >
              {piece.text}
            </Text>
          ))}
        </Text>
      </Box>
    )
  }

  const shown = lines.slice(top, top + visible)
  const isEmpty = edit.text === '' && !edit.isFocused
  const thumb = lines.length > visible ? round3(Math.max(lineHeight, (visible * visible * lineHeight) / lines.length)) : 0
  const thumbTop = lines.length > visible ? round3(((visible * lineHeight - thumb) * top) / (lines.length - visible)) : 0

  return (
    <Box
      flexDirection="column"
      height={round3(visible * lineHeight + 2 * padY)}
      position="relative"
      overflow="hidden"
      {...(props.isCompact
        ? {}
        : {
            borderStyle: 'single' as const,
            borderColor: edit.isFocused ? FOCUS_EDGE : HAIRLINE,
            padding: 0,
            paddingX: padX,
            paddingY: padY,
          })}
    >
      {isEmpty ? (
        <Text size={props.size} dimColor wrap="truncate-end">
          {props.placeholder}
        </Text>
      ) : (
        shown.map((line, index) => lineView(line, top + index))
      )}
      {thumb > 0 && (
        <Box position="absolute" top={Math.floor(padY + thumbTop)} right={0} paddingTop={round3(padY + thumbTop - Math.floor(padY + thumbTop))}>
          <Box width={SCROLL_BAR} height={thumb} backgroundColor={EDGE_INK} />
        </Box>
      )}
    </Box>
  )
}
