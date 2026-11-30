import type { EngineInterface } from 'claude-code'

import type { SettingField, Settings, Status, TextStep } from '../../types'

import {
  closeCalendar,
  closeMenu,
  CREATE_ERROR_KEY,
  readSettings,
  readViewMode,
  updateOpenSections,
  updatePathDrafts,
  updatePendingDelete,
  updatePendingStatusRemove,
  updateProjectErrors,
  updateProjectForm,
  updateSettings,
  updateViewMode,
} from '../state'
import { settleInstructions } from '../projects/instruction'
import { serially } from '../storage/serially'
import { sameJson, toggleId } from '../util'
import { datedStatusesOf, settingsFrom } from './model'

export async function statusesNow($: EngineInterface) {
  return (await storedSettings($)).statuses
}

export async function datedStatusesNow($: EngineInterface) {
  return datedStatusesOf(await storedSettings($))
}

export async function toggleSettings($: EngineInterface) {
  await closeMenu($)
  await closeCalendar($)
  await settleInstructions($)
  const next = (await readViewMode($)) === 'settings' ? 'list' : 'settings'
  if (next === 'settings') await updatePathDrafts($, () => ({}))
  await updatePendingDelete($, () => null)
  await updatePendingStatusRemove($, () => null)
  await updateProjectForm($, () => null)
  await updateProjectErrors($, current => Object.fromEntries(Object.entries(current).filter(([key]) => key === CREATE_ERROR_KEY)))
  await updateViewMode($, () => next)
}

export async function storedSettings($: EngineInterface) {
  return settingsFrom(await $.store.get('settings'))
}

export async function showSettings($: EngineInterface, known: Settings) {
  if (!sameJson(settingsFrom(await readSettings($)), known)) await updateSettings($, () => known)
}

export function writeSettings($: EngineInterface, change: (known: Settings) => Settings) {
  return serially(async () => {
    const next = change(await storedSettings($))
    await $.store.set('settings', next)
    await showSettings($, next)
  })
}

export function setTextSize($: EngineInterface, field: SettingField, step: TextStep) {
  return writeSettings($, known => ({ ...known, ...({ [field]: step } as Partial<Settings>) }))
}

export function toggleShowIds($: EngineInterface) {
  return writeSettings($, known => ({ ...known, showIds: !known.showIds }))
}

export function toggleDateGroup($: EngineInterface, status: Status) {
  return writeSettings($, known => {
    const grouped = datedStatusesOf(known)
    return { ...known, groupByDate: grouped.includes(status) ? grouped.filter(one => one !== status) : known.statuses.map(one => one.id).filter(id => id === status || grouped.includes(id)) }
  })
}

export function setAllDateGroups($: EngineInterface, isOn: boolean) {
  return writeSettings($, known => ({ ...known, groupByDate: isOn ? known.statuses.map(one => one.id) : [] }))
}

export async function toggleSection($: EngineInterface, id: string) {
  await settleInstructions($)
  return updateOpenSections($, ids => toggleId(ids, id))
}
