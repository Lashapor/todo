import type { ChatPlace, NewChatSetting, Project } from '../../types'

import { isObject } from '../util'

export const CHAT_PLACES: readonly ChatPlace[] = ['local', 'cloud', 'ssh']
export const NEW_CHAT_TEXT_FIELDS = ['environment', 'sshHost', 'sshPort', 'sshFolder', 'section'] as const
export type NewChatTextField = (typeof NEW_CHAT_TEXT_FIELDS)[number]

export const isChatPlace = (value: unknown): value is ChatPlace => CHAT_PLACES.includes(value as ChatPlace)

export const newChatFrom = (value: unknown): NewChatSetting | undefined => {
  if (!isObject(value) || !isChatPlace(value.where)) return undefined
  const texts = NEW_CHAT_TEXT_FIELDS.flatMap(field => (typeof value[field] === 'string' ? [[field, value[field]] as const] : []))
  return { where: value.where, ...Object.fromEntries(texts) }
}

export const newChatOf = (entry: Pick<Project, 'newChat'> | undefined): NewChatSetting => newChatFrom(entry?.newChat) ?? { where: 'local' }

export const newChatField = (value: unknown) => {
  const setting = newChatFrom(value)
  return setting === undefined ? {} : { newChat: setting }
}
