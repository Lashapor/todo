import type { EngineInterface } from 'claude-code'

import type { ChatLink, Task } from '../../types'

import { keyOf } from '../projects/keys'
import { knownProjects } from '../projects/registry'
import { readTasks } from '../state'
import { readableId } from '../tasks/ids'
import { mutateEntry } from '../tasks/mutate'
import { isObject } from '../util'
import { openUrl } from './send'
import { projectKeyOfCode, sentTaskText } from './text'
import { PERSON_SOURCES } from './title'

const CHAT_SESSION_SHAPE = /^local_[A-Za-z0-9-]{1,64}$/

export const isChatSession = (value: unknown): value is string => typeof value === 'string' && CHAT_SESSION_SHAPE.test(value)

export const chatLinkOf = (value: unknown): ChatLink | undefined => {
  if (!isObject(value) || !isChatSession(value.session) || typeof value.at !== 'number') return undefined
  return { session: value.session, at: value.at, ...(typeof value.cli === 'string' ? { cli: value.cli } : {}) }
}

export const chatHref = (link: ChatLink) => `claude://claude.ai/epitaxy/${link.session}`

export async function currentChat($: EngineInterface): Promise<ChatLink | undefined> {
  try {
    const session = await $.env.get('CLAUDE_CODE_HOST_SESSION_ID')
    if (!isChatSession(session)) return undefined
    const cli = await $.session.id().catch(() => undefined)
    return { session, at: await $.clock.now(), ...(typeof cli === 'string' && cli !== '' ? { cli } : {}) }
  } catch {
    return undefined
  }
}

const linked = (list: readonly Task[], key: string, codes: readonly string[], link: ChatLink) => {
  const wanted = new Set(codes.map(code => code.toLowerCase()))
  return list.map(task => (wanted.has(readableId(key, task, list).toLowerCase()) ? { ...task, chat: link } : task))
}

export async function linkSentTasks($: EngineInterface, prompt: string, agentId: string | undefined, source: string | undefined) {
  if (agentId !== undefined || !PERSON_SOURCES.includes(source)) return
  const sent = sentTaskText(prompt)
  if (sent === undefined) return
  const link = await currentChat($)
  if (link === undefined) return
  const projects = await knownProjects($)
  const keys = [...new Set(sent.codes.map(code => projectKeyOfCode(code).toLowerCase()))]
  for (const key of keys) {
    const entry = projects.find(one => keyOf(one).toLowerCase() === key)
    if (entry === undefined) continue
    const codes = sent.codes.filter(code => projectKeyOfCode(code).toLowerCase() === key)
    await mutateEntry($, entry, data => ({ data: { ...data, tasks: linked(data.tasks, keyOf(entry), codes, link) }, value: undefined }))
  }
}

export async function openTaskChat($: EngineInterface, id: string) {
  const link = chatLinkOf((await readTasks($)).find(task => task.id === id)?.chat)
  if (link === undefined) return
  if (!(await openUrl($, chatHref(link)))) $.ui.toast('Could not open the chat')
}
