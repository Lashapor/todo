import type { EngineInterface } from 'claude-code'

import { sentTaskText } from './text'

export const PERSON_SOURCES: readonly (string | undefined)[] = [undefined, 'user', 'sdk']

export async function firstPromptTasks($: EngineInterface, prompt: string, agentId: string | undefined, source: string | undefined) {
  if (agentId !== undefined || !PERSON_SOURCES.includes(source)) return undefined
  const sent = sentTaskText(prompt)
  if (sent === undefined) return undefined
  return (await $.session.turns()) === 0 ? sent : undefined
}
