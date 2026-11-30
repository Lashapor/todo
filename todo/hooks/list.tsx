import type { ClientModule } from 'claude-code'

import type { ListPart } from '../types'

import { Action } from './parts/action'
import { Calendar } from './parts/calendar'
import { Chat } from './parts/chat'
import { Choices } from './parts/choices'
import { Create } from './parts/create'
import { DateChip } from './parts/date'
import { Day } from './parts/day'
import { Editor } from './parts/editor'
import { Filler } from './parts/filler'
import { Group } from './parts/group'
import { Menu } from './parts/menu'
import { NewType } from './parts/new-type'
import { ProjectChip } from './parts/project-chip'
import { ProjectRow } from './parts/project-row'
import { Row } from './parts/row'
import { Section } from './parts/section'
import { Segments } from './parts/segments'
import { SettingsIcon } from './parts/settings-icon'
import { Solid } from './parts/solid'
import type { PartState } from './parts/state'
import { Swatches } from './parts/swatches'
import { TypeChip } from './parts/type-chip'
import { Underlay } from './parts/underlay'

const ListPartView: ClientModule<ListPart, PartState> = (props, surface) => {
  if (props.kind === 'filler') return Filler(props, surface)
  if (props.kind === 'underlay') return Underlay(props, surface)
  if (props.kind === 'editor') return Editor(props, surface)
  if (props.kind === 'group') return Group(props, surface)
  if (props.kind === 'menu') return Menu(props, surface)
  if (props.kind === 'newType') return NewType(props, surface)
  if (props.kind === 'settingsIcon') return SettingsIcon(props, surface)
  if (props.kind === 'projectChip') return ProjectChip(props, surface)
  if (props.kind === 'segments') return Segments(props, surface)
  if (props.kind === 'action') return Action(props, surface)
  if (props.kind === 'swatches') return Swatches(props, surface)
  if (props.kind === 'typeChip') return TypeChip(props, surface)
  if (props.kind === 'chat') return Chat(props, surface)
  if (props.kind === 'create') return Create(props, surface)
  if (props.kind === 'solid') return Solid(props, surface)
  if (props.kind === 'section') return Section(props, surface)
  if (props.kind === 'projectRow') return ProjectRow(props, surface)
  if (props.kind === 'choices') return Choices(props, surface)
  if (props.kind === 'date') return DateChip(props, surface)
  if (props.kind === 'calendar') return Calendar(props, surface)
  if (props.kind === 'day') return Day(props, surface)
  return Row(props, surface)
}

export default ListPartView
