import type { EngineInterface } from 'claude-code'

import type { Task } from '../../types'

import { PANE, readSearchRound, readSearchText, updateSearchRound, updateSearchText } from '../state'
import { singleLine } from '../util'

export async function setSearch($: EngineInterface, text: string) {
  const value = singleLine(text)
  if ((await readSearchText($)) !== value) await updateSearchText($, () => value)
}

export async function clearSearch($: EngineInterface) {
  await updateSearchText($, () => '')
  const round = (await readSearchRound($)) + 1
  await updateSearchRound($, () => round)
  void $.ui.focus({ requestId: PANE, key: `search-${round}` }).catch(() => undefined)
}

export const matchesSearch = (task: Task, query: string, id = '') => {
  const needle = query.trim().toLowerCase()
  return needle === '' || task.title.toLowerCase().includes(needle) || task.description.toLowerCase().includes(needle) || id.toLowerCase().includes(needle)
}
