import type { EngineInterface } from 'claude-code'

import type { FieldDraft, Task, TextField } from '../../types'

import { CREATE_ID, readCreateDraft, readFieldDrafts, readOpenIds, readTasks, updateCreateDraft, updateFieldDrafts } from '../state'
import { singleLine } from '../util'
import { patchTask } from './mutate'

export const SAVE_PAUSE_MS = 600

export const fieldKeyOf = (target: string, field: TextField) => `${field}:${target}`

export const drawnText = (drafts: Readonly<Record<string, FieldDraft>>, target: string, field: TextField, stored: string) =>
  drafts[fieldKeyOf(target, field)]?.drawn ?? stored

export const typedText = (drafts: Readonly<Record<string, FieldDraft>>, target: string, field: TextField, stored: string) =>
  drafts[fieldKeyOf(target, field)]?.text ?? stored

const cleaned = (field: TextField, text: string) => (field === 'title' ? singleLine(text) : text)

async function storedText($: EngineInterface, target: string, field: TextField) {
  if (target === CREATE_ID) return (await readCreateDraft($))?.[field] ?? ''
  return (await readTasks($)).find(task => task.id === target)?.[field] ?? ''
}

async function writeDraft($: EngineInterface, target: string, field: TextField, text: string, drawn: string | undefined) {
  const key = fieldKeyOf(target, field)
  const fallback = drawn ?? (await storedText($, target, field))
  await updateFieldDrafts($, drafts => {
    const was = drafts[key]
    const draft: FieldDraft = { target, field, drawn: was?.drawn ?? fallback, text, saved: was?.saved ?? fallback, round: (was?.round ?? 0) + 1 }
    return { ...drafts, [key]: draft }
  })
  return (await readFieldDrafts($))[key]
}

const fieldPatch = (field: TextField, text: string) => (): Partial<Task> => (field === 'title' ? { title: text } : { description: text })

async function saveDraft($: EngineInterface, key: string) {
  const draft = (await readFieldDrafts($))[key]
  if (draft === undefined || draft.target === CREATE_ID || draft.text === draft.saved) return
  await patchTask($, draft.target, fieldPatch(draft.field, draft.text))
  await updateFieldDrafts($, drafts => {
    const now = drafts[key]
    return now === undefined ? drafts : { ...drafts, [key]: { ...now, saved: draft.text } }
  })
}

async function saveIfIdle($: EngineInterface, key: string, round: number) {
  if ((await readFieldDrafts($))[key]?.round !== round) return
  await saveDraft($, key)
}

export async function typeField($: EngineInterface, target: string, field: TextField, text: string, drawn?: string) {
  const value = cleaned(field, text)
  const draft = await writeDraft($, target, field, value, drawn)
  if (target === CREATE_ID) {
    await updateCreateDraft($, current => (current === null ? null : { ...current, [field]: value }))
    return
  }
  if (draft === undefined) return
  const key = fieldKeyOf(target, field)
  $.clock.after(SAVE_PAUSE_MS, () => void saveIfIdle($, key, draft.round))
}

export async function submitField($: EngineInterface, target: string, field: TextField, text: string) {
  await writeDraft($, target, field, cleaned(field, text), undefined)
  await saveDraft($, fieldKeyOf(target, field))
}

async function settleWhere($: EngineInterface, isDone: (draft: FieldDraft) => boolean) {
  const done = Object.entries(await readFieldDrafts($)).filter(([, draft]) => isDone(draft))
  if (done.length === 0) return
  for (const [key] of done) await saveDraft($, key)
  const keys = new Set(done.map(([key]) => key))
  await updateFieldDrafts($, drafts => Object.fromEntries(Object.entries(drafts).filter(([key]) => !keys.has(key))))
}

export function settleTask($: EngineInterface, id: string) {
  return settleWhere($, draft => draft.target === id)
}

export async function settleClosed($: EngineInterface) {
  const open = await readOpenIds($)
  return settleWhere($, draft => draft.target !== CREATE_ID && !open.includes(draft.target))
}

export function settleAll($: EngineInterface) {
  return settleWhere($, () => true)
}

export function forgetCreateFields($: EngineInterface) {
  return updateFieldDrafts($, drafts => Object.fromEntries(Object.entries(drafts).filter(([, draft]) => draft.target !== CREATE_ID)))
}

export async function flushTasks($: EngineInterface, ids: readonly string[]) {
  for (const [key, draft] of Object.entries(await readFieldDrafts($))) if (ids.includes(draft.target)) await saveDraft($, key)
}
