import type { EngineInterface, RenderSurface } from 'claude-code'

import type { ChatWhere, NewChatSetting, StatusDef, Task } from '../../types'

import { defaultKeyOf, folderName, keyOf } from '../projects/keys'
import { currentProject } from '../projects/registry'
import { statusesNow } from '../settings/store'
import { BULK_ID, closeMenu, readSelectedIds, readSessionRoot, readTasks, updateSelectedIds } from '../state'
import { platformOf } from '../storage/paths'
import type { Platform } from '../storage/paths'
import { flushTasks } from '../tasks/fields'
import { newChatTarget, promptFor } from './text'

export const openCommand = (platform: Platform, href: string) =>
  platform === 'windows' ? ['rundll32', 'url.dll,FileProtocolHandler', href] : platform === 'linux' || platform === 'wsl' ? ['xdg-open', href] : ['open', href]

export async function openUrl($: EngineInterface, href: string) {
  try {
    const ran = await $.process.run(openCommand(await platformOf($), href), { timeoutMs: 10000 })
    return ran.exitCode === 0
  } catch {
    return false
  }
}

export async function openNewChat(
  $: EngineInterface,
  list: readonly Task[],
  name: string,
  root: string,
  surface: RenderSurface,
  all: readonly Task[],
  key: string,
  statuses: readonly StatusDef[],
  instruction?: string,
  setting?: NewChatSetting,
) {
  const target = newChatTarget(list, name, root, all, key, statuses, instruction, setting)
  const isOpened = await openUrl($, target.href)
  if (isOpened && target.isComplete) {
    $.ui.toast('Opened a new chat with the text filled in, not sent')
    return true
  }
  const copied = await $.ui.copy({ text: target.full, surface })
  if (isOpened) {
    $.ui.toast(copied.isCopied ? 'Too long for the link: new chat opened, full text copied, paste it there' : 'New chat opened with titles only')
    return true
  }
  $.ui.toast(copied.isCopied ? 'Could not open a new chat. The text is copied, paste it into one.' : 'Could not open a new chat')
  return false
}

export async function addToThisChat($: EngineInterface, list: readonly Task[], name: string, all: readonly Task[], key: string, statuses: readonly StatusDef[], instruction?: string) {
  const text = promptFor(list, name, true, all, key, statuses, instruction)
  const draft = await $.prompt.read()
  const glue = draft.text.trim() === '' ? '' : '\n\n'
  const filled = await $.prompt.fill({ text: `${glue}${text}`, mode: 'append' })
  $.ui.toast(filled.isFilled ? 'Added to the prompt, not sent' : 'Could not add to the prompt right now')
  return filled.isFilled
}

export async function sendTask($: EngineInterface, id: string, where: ChatWhere, surface: RenderSurface) {
  const selected = await readSelectedIds($)
  await flushTasks($, id === BULK_ID ? selected : [id])
  const all = await readTasks($)
  const chosen = id === BULK_ID ? all.filter(task => selected.includes(task.id)) : all.filter(task => task.id === id)
  if (chosen.length === 0) return
  const entry = await currentProject($)
  const root = await readSessionRoot($)
  const name = entry?.name ?? folderName(root)
  const entryKey = entry === undefined ? defaultKeyOf(name) : keyOf(entry)
  const statuses = await statusesNow($)
  const isSent =
    where === 'new'
      ? await openNewChat($, chosen, name, entry?.root ?? root, surface, all, entryKey, statuses, entry?.instruction, entry?.newChat)
      : await addToThisChat($, chosen, name, all, entryKey, statuses, entry?.instruction)
  if (!isSent) return
  await updateSelectedIds($, () => [])
  await closeMenu($)
}
