import type { EngineInterface } from 'claude-code'

import type { SettingField, Settings, TextStep } from '../../types'

import {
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
import { settingsFrom } from './model'

export async function statusesNow($: EngineInterface) {
  return (await storedSettings($)).statuses
}

export async function toggleSettings($: EngineInterface) {
  await closeMenu($)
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

export async function toggleSection($: EngineInterface, id: string) {
  await settleInstructions($)
  return updateOpenSections($, ids => toggleId(ids, id))
}
