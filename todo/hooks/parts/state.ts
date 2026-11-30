import type { ClientSurface } from 'claude-code'

import type { RowTarget, TracePoint } from '../../types'

export type Press = { y: number; isDragging: boolean; target: RowTarget; trace: TracePoint[]; step?: number }
export type Snap = { text: string; cursor: number; anchor: number }
export type EditorState = Snap & {
  scroll: number
  isFocused: boolean
  synced: string
  recent: string[]
  undo: Snap[]
  redo: Snap[]
  isSelecting: boolean
  goal?: number
}
export type PartState = { hovered: number; press?: Press; scroll?: number; edit?: EditorState; isPolling?: boolean }
export type Surface = ClientSurface<PartState>
export type Ui = Surface['elements']
export type Layout = {
  padX: number
  gap: number
  lead: number
  priority: number
  status: number
  select: number
}
