import type { EngineInterface } from 'claude-code'

import type { Task } from '../../types'

import { PANE, readSearchDrawn, readSearchRound, readSearchText, updateSearchDrawn, updateSearchRound, updateSearchText } from '../state'
import { singleLine } from '../util'

export async function setSearch($: EngineInterface, text: string) {
  const value = singleLine(text)
  if ((await readSearchText($)) !== value) await updateSearchText($, () => value)
}

export async function settleSearch($: EngineInterface) {
  const text = await readSearchText($)
  if ((await readSearchDrawn($)) === text) return
  await updateSearchDrawn($, () => text)
  await updateSearchRound($, round => round + 1)
}

export async function clearSearch($: EngineInterface) {
  await updateSearchText($, () => '')
  await updateSearchDrawn($, () => '')
  const round = (await readSearchRound($)) + 1
  await updateSearchRound($, () => round)
  void $.ui.focus({ requestId: PANE, key: `search-${round}` }).catch(() => undefined)
}

export const matchesSearch = (task: Task, query: string, id = '') => {
  const needle = query.trim().toLowerCase()
  return needle === '' || task.title.toLowerCase().includes(needle) || task.description.toLowerCase().includes(needle) || id.toLowerCase().includes(needle)
}
