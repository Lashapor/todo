import type { EngineInterface } from 'claude-code'

import type { ChatPlace, Project } from '../../types'

import { forgetShown, readInstructionDrafts, updateFieldRound, updateInstructionDrafts, updateOpenInfoIds, updateOpenProjectIds } from '../state'
import { fileExists, readProjectFile, writeProjectFile } from '../storage/files'
import { serially } from '../storage/serially'
import { sameJson, toggleId } from '../util'
import { newChatOf } from './new-chat'
import type { NewChatTextField } from './new-chat'
import { findProject, storeEntry } from './registry'

export const INSTRUCTION_SAVE_MS = 600

export type ProjectTextField = 'instruction' | NewChatTextField

export const instructionFrom = (value: unknown) => (typeof value === 'string' ? { instruction: value } : {})

export const projectDraftKey = (field: ProjectTextField, id: string) => `${field}:${id}`

const splitDraftKey = (key: string) => {
  const at = key.indexOf(':')
  return { field: key.slice(0, at) as ProjectTextField, id: key.slice(at + 1) }
}

const withoutInstruction = (entry: Project): Project => {
  const copy = { ...entry }
  delete copy.instruction
  return copy
}

const withText = (entry: Project, field: ProjectTextField, text: string): Project =>
  field === 'instruction' ? { ...entry, instruction: text } : { ...entry, newChat: { ...newChatOf(entry), [field]: text } }

async function storeProjectChange($: EngineInterface, id: string, change: (entry: Project) => Project) {
  const { list, entry, isDraft } = await findProject($, id)
  if (entry === undefined) return
  const changed = change(entry)
  if (sameJson(changed, entry)) return
  await storeEntry($, list, changed, isDraft)
  await serially(async () => {
    if (changed.file === '' || !(await fileExists($, changed.file))) return
    const stored = await readProjectFile($, changed.file)
    if (stored !== undefined) await writeProjectFile($, changed.file, changed, stored)
  })
}

async function saveDraft($: EngineInterface, key: string) {
  const draft = (await readInstructionDrafts($))[key]
  if (draft === undefined) return
  const { field, id } = splitDraftKey(key)
  await storeProjectChange($, id, entry => withText(entry, field, draft.text))
}

async function saveIfIdle($: EngineInterface, key: string, round: number) {
  if ((await readInstructionDrafts($))[key]?.round === round) await saveDraft($, key)
}

export async function typeProjectText($: EngineInterface, id: string, field: ProjectTextField, text: string, drawn: string) {
  const key = projectDraftKey(field, id)
  await updateInstructionDrafts($, drafts => {
    const was = drafts[key]
    return { ...drafts, [key]: { drawn: was?.drawn ?? drawn, text, round: (was?.round ?? 0) + 1 } }
  })
  const round = (await readInstructionDrafts($))[key]?.round ?? 0
  $.clock.after(INSTRUCTION_SAVE_MS, () => void saveIfIdle($, key, round))
}

export function typeInstruction($: EngineInterface, id: string, text: string, drawn: string) {
  return typeProjectText($, id, 'instruction', text, drawn)
}

export async function resetInstruction($: EngineInterface, id: string) {
  const key = projectDraftKey('instruction', id)
  await updateInstructionDrafts($, drafts => Object.fromEntries(Object.entries(drafts).filter(([one]) => one !== key)))
  await storeProjectChange($, id, withoutInstruction)
  await updateFieldRound($, round => round + 1)
}

export async function settleInstructions($: EngineInterface) {
  const keys = Object.keys(await readInstructionDrafts($))
  if (keys.length === 0) return
  for (const key of keys) await saveDraft($, key)
  await updateInstructionDrafts($, () => ({}))
}

export async function setChatPlace($: EngineInterface, id: string, where: ChatPlace) {
  await settleInstructions($)
  await storeProjectChange($, id, entry => ({ ...entry, newChat: { ...newChatOf(entry), where } }))
}

export function toggleInstructionInfo($: EngineInterface, id: string) {
  return updateOpenInfoIds($, ids => toggleId(ids, id))
}

export async function toggleProjectCard($: EngineInterface, id: string) {
  await settleInstructions($)
  await forgetShown($)
  await updateOpenProjectIds($, ids => toggleId(ids, id))
}
