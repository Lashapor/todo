import type { ColorName, SettingField, Settings, Status, StatusDef, TextSize, TextStep } from '../../types'

import {
  cleanStatusName,
  DEFAULT_DONE,
  DEFAULT_STATUSES,
  DEFAULT_TODO,
  defaultStatusOf,
  DONE_STATUS,
  isStatus,
  LEGACY_STATUSES,
  TODO_STATUS,
} from '../statuses/list'
import { isColorName } from '../theme'

export const STEPS: readonly TextStep[] = ['small', 'medium', 'large']
export const STEP_LABEL: Record<TextStep, string> = { small: 'Small', medium: 'Medium', large: 'Large' }
export const SETTING_FIELDS: readonly SettingField[] = ['title', 'description', 'status']
export const SETTING_LABEL: Record<SettingField, string> = { title: 'Title', description: 'Description', status: 'Status' }
export const TEXT_SIZE: Record<SettingField, Record<TextStep, TextSize>> = {
  title: { small: 'footnote', medium: 'body', large: 'heading' },
  description: { small: 'footnote', medium: 'body', large: 'heading' },
  status: { small: 'caption', medium: 'footnote', large: 'body' },
}

export const colorsOf = (statuses: readonly StatusDef[]): Record<Status, ColorName> => Object.fromEntries(statuses.map(one => [one.id, one.color]))
const DEFAULT_SETTINGS: Settings = { title: 'small', description: 'small', status: 'small', colors: colorsOf(DEFAULT_STATUSES), statuses: [...DEFAULT_STATUSES], showIds: true }

export const isStep = (value: unknown): value is TextStep => STEPS.includes(value as TextStep)
export const isSettingField = (value: unknown): value is SettingField => SETTING_FIELDS.includes(value as SettingField)

const legacyColorsFrom = (value: unknown): Record<Status, ColorName> => {
  const stored = typeof value === 'object' && value !== null ? (value as Partial<Record<Status, unknown>>) : {}
  return Object.fromEntries(
    LEGACY_STATUSES.map(id => {
      const name = stored[id]
      return [id, isColorName(name) ? name : (defaultStatusOf(id)?.color ?? 'gray')]
    }),
  )
}

const statusEntryFrom = (raw: unknown, kept: readonly StatusDef[]): StatusDef | undefined => {
  if (typeof raw !== 'object' || raw === null) return undefined
  const entry = raw as Partial<Record<keyof StatusDef, unknown>>
  if (typeof entry.id !== 'string' || entry.id.trim() === '' || kept.some(one => one.id === entry.id)) return undefined
  const fallback = defaultStatusOf(entry.id)
  const typed = typeof entry.name === 'string' ? cleanStatusName(entry.name) : ''
  return { id: entry.id, name: typed !== '' ? typed : (fallback?.name ?? entry.id), color: isColorName(entry.color) ? entry.color : (fallback?.color ?? 'gray') }
}

const statusesFrom = (value: unknown, legacyColors: unknown): StatusDef[] => {
  if (!Array.isArray(value)) {
    const colors = legacyColorsFrom(legacyColors)
    return DEFAULT_STATUSES.map(one => ({ ...one, color: colors[one.id] ?? one.color }))
  }
  const kept = value.reduce<StatusDef[]>((list, raw) => {
    const entry = statusEntryFrom(raw, list)
    return entry === undefined ? list : [...list, entry]
  }, [])
  const withTodo = kept.some(one => one.id === TODO_STATUS) ? kept : [DEFAULT_TODO, ...kept]
  return withTodo.some(one => one.id === DONE_STATUS) ? withTodo : [...withTodo, DEFAULT_DONE]
}

export const hasStatusList = (value: unknown) => typeof value === 'object' && value !== null && Array.isArray((value as { statuses?: unknown }).statuses)

const groupByDateFrom = (value: unknown) => (Array.isArray(value) ? { groupByDate: value.filter(isStatus) } : {})

export const datedStatusesOf = (settings: Settings): readonly Status[] => settings.groupByDate ?? [DONE_STATUS]

export const settingsFrom = (value: unknown): Settings => {
  const stored = typeof value === 'object' && value !== null ? (value as Partial<Settings>) : {}
  const statuses = statusesFrom(stored.statuses, stored.colors)
  return {
    title: isStep(stored.title) ? stored.title : DEFAULT_SETTINGS.title,
    description: isStep(stored.description) ? stored.description : DEFAULT_SETTINGS.description,
    status: isStep(stored.status) ? stored.status : DEFAULT_SETTINGS.status,
    colors: colorsOf(statuses),
    statuses,
    showIds: stored.showIds !== false,
    ...groupByDateFrom(stored.groupByDate),
    ...(typeof stored.showPriorities === 'boolean' ? { showPriorities: stored.showPriorities } : {}),
  }
}
