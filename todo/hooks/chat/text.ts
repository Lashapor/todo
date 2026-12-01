import type { NewChatSetting, StatusDef, Task } from '../../types'

import { defaultKeyOf } from '../projects/keys'
import { DEFAULT_DONE, DEFAULT_STATUSES, defaultStatusOf, DONE_STATUS, ONGOING_STATUS, REVIEW_STATUS, shownStatusOf, statusOf } from '../statuses/list'
import { readableId } from '../tasks/ids'
import { PRIORITY, TYPE_LABEL } from '../tasks/model'
import { isTopLevel, subtasksOf } from '../tasks/subtasks'

const URL_LIMIT = 8000
const ONE_TASK_LEAD = 'Task: '
const ONE_TASK_SECOND = 'Type: '
const MANY_TASKS_LEAD = 'Tasks from my todo list'
const TASK_ID_SHAPE = /^[A-Za-z0-9_]+-\d+(?:\.\d+)?$/
const LISTED_TASK = /^(\d+)\. (\S+) .* \[[^\]]*\]$/
const PASTED_OPEN = /^<pasted_content\b[^>]*>\s*/
export const CHAT_TITLE_LIMIT = 60
const CUT_MARK = '...'

const indent = (text: string) =>
  text
    .split('\n')
    .map(line => `   ${line}`)
    .join('\n')

export const chatNameOf = (codes: readonly string[], title?: string) => {
  const [only] = codes
  return capped(codes.length === 1 && only !== undefined && title !== undefined ? `${only} - ${title}` : codes.join('-'))
}

const namingText = (chatName: string) => `Also name this chat "${chatName}".`

const ruleText = (named: string, isOne: boolean, ongoing: string | undefined, review: string | undefined, done: string) => {
  const start = ongoing === undefined ? [] : [`BEFORE ANYTHING ELSE, set ${named} to "${ongoing}" with todo_update, then do the work.`]
  const subject = ongoing !== undefined ? (isOne ? 'the work' : 'the work on a task') : isOne ? `the work on ${named}` : `the work on any of ${named}`
  const finish = review === undefined ? [] : [`When ${subject} is finished and waiting for my check, set it to "${review}"${ongoing === undefined ? ' with todo_update' : ''}.`]
  const guard = `Never set ${isOne ? 'it' : 'a task'} to "${done}" unless I say ${isOne ? 'it' : 'that task'} is done.`
  return [...start, ...finish, guard].join(' ')
}

const workRule = (ids: readonly string[], statuses: readonly StatusDef[], chatName: string) => {
  if (ids.length === 0) return ''
  const ongoing = statusOf(statuses, ONGOING_STATUS)
  const review = statusOf(statuses, REVIEW_STATUS)
  const done = statusOf(statuses, DONE_STATUS)?.name ?? DEFAULT_DONE.name
  const rule = ongoing === undefined && review === undefined ? [] : [ruleText(ids.join(', '), ids.length === 1, ongoing?.name, review?.name, done)]
  return [...rule, namingText(chatName)].join(' ')
}

export const INSTRUCTION_PLACEHOLDERS = { ids: '{ids}', inProgress: '{inProgress}', review: '{review}', done: '{done}', chatName: '{chatName}' } as const

export const defaultInstruction = () =>
  `${ruleText(INSTRUCTION_PLACEHOLDERS.ids, false, INSTRUCTION_PLACEHOLDERS.inProgress, INSTRUCTION_PLACEHOLDERS.review, INSTRUCTION_PLACEHOLDERS.done)} ${namingText(INSTRUCTION_PLACEHOLDERS.chatName)}`

const statusNameOf = (statuses: readonly StatusDef[], id: string) => statusOf(statuses, id)?.name ?? defaultStatusOf(id)?.name ?? id

const filledInstruction = (instruction: string, ids: readonly string[], statuses: readonly StatusDef[], chatName: string) =>
  instruction
    .replaceAll(INSTRUCTION_PLACEHOLDERS.ids, ids.join(', '))
    .replaceAll(INSTRUCTION_PLACEHOLDERS.chatName, chatName)
    .replaceAll(INSTRUCTION_PLACEHOLDERS.inProgress, statusNameOf(statuses, ONGOING_STATUS))
    .replaceAll(INSTRUCTION_PLACEHOLDERS.review, statusNameOf(statuses, REVIEW_STATUS))
    .replaceAll(INSTRUCTION_PLACEHOLDERS.done, statusNameOf(statuses, DONE_STATUS))

const withWorkRule = (text: string, ids: readonly string[], statuses: readonly StatusDef[], instruction: string | undefined, chatName: string) => {
  const rule = typeof instruction !== 'string' ? workRule(ids, statuses, chatName) : filledInstruction(instruction, ids, statuses, chatName).trim()
  return rule === '' ? text : `${text}\n\n${rule}`
}

export const promptFor = (
  chosen: readonly Task[],
  name: string,
  withDescriptions = true,
  all: readonly Task[] = chosen,
  key = defaultKeyOf(name),
  statuses: readonly StatusDef[] = DEFAULT_STATUSES,
  instruction?: string,
) => {
  const named = (task: Task) => `${readableId(key, task, all)} ${task.title}`
  const statusName = (task: Task) => shownStatusOf(statuses, task.status).name
  const describe = (task: Task) => `${TYPE_LABEL[task.type]}, ${PRIORITY[task.priority].label}, ${statusName(task)}`
  const descriptionOf = (task: Task) => (withDescriptions ? task.description.trim() : '')
  const chosenIds = new Set(chosen.map(task => task.id))
  const list = chosen.filter(task => task.parentId === undefined || !chosenIds.has(task.parentId))
  const subtaskLines = (task: Task, pad: string) =>
    isTopLevel(all, task) ? subtasksOf(all, task.id).map(kid => `${pad}- ${named(kid)} [${describe(kid)}]`) : []
  const ids = list.map(task => readableId(key, task, all))
  const [only] = list
  if (list.length === 1 && only !== undefined) {
    const description = descriptionOf(only)
    const head = `${ONE_TASK_LEAD}${named(only)}\n${ONE_TASK_SECOND}${TYPE_LABEL[only.type]} | Priority: ${PRIORITY[only.priority].label} | Status: ${statusName(only)}`
    const kids = subtaskLines(only, '   ')
    const withKids = kids.length === 0 ? head : `${head}\nSubtasks:\n${kids.join('\n')}`
    return withWorkRule(description === '' ? withKids : `${withKids}\n\n${description}`, ids, statuses, instruction, chatNameOf(ids, only.title))
  }
  const items = list.map((task, index) => {
    const description = descriptionOf(task)
    const head = [`${index + 1}. ${named(task)} [${describe(task)}]`, ...subtaskLines(task, '   ')].join('\n')
    return description === '' ? head : `${head}\n${indent(description)}`
  })
  return withWorkRule(`${MANY_TASKS_LEAD} (project ${name}, key ${key}):\n\n${items.join('\n\n')}`, ids, statuses, instruction, chatNameOf(ids))
}

const capped = (title: string) => (title.length <= CHAT_TITLE_LIMIT ? title : `${title.slice(0, CHAT_TITLE_LIMIT - CUT_MARK.length).trimEnd()}${CUT_MARK}`)

const oneTaskTitle = (first: string, second: string) => {
  const [id = '', ...words] = first.slice(ONE_TASK_LEAD.length).split(' ')
  const title = words.join(' ').trim()
  return TASK_ID_SHAPE.test(id) && title !== '' && second.startsWith(ONE_TASK_SECOND) ? chatNameOf([id], title) : undefined
}

const listedIds = (lines: readonly string[]) =>
  lines.reduce<string[]>((ids, line) => {
    const found = LISTED_TASK.exec(line)
    const id = found?.[2] ?? ''
    return Number(found?.[1]) === ids.length + 1 && TASK_ID_SHAPE.test(id) ? [...ids, id] : ids
  }, [])

const oneTaskCode = (first: string, second: string) => {
  const [id = ''] = first.slice(ONE_TASK_LEAD.length).split(' ')
  return oneTaskTitle(first, second) === undefined ? undefined : id
}

export const sentTaskText = (prompt: string) => {
  const [first = '', second = '', ...rest] = prompt.trimStart().replace(PASTED_OPEN, '').split('\n')
  if (first.startsWith(ONE_TASK_LEAD)) {
    const code = oneTaskCode(first, second)
    const title = oneTaskTitle(first, second)
    return code === undefined || title === undefined ? undefined : { codes: [code], title }
  }
  if (!first.startsWith(MANY_TASKS_LEAD)) return undefined
  const codes = listedIds([second, ...rest])
  return codes.length === 0 ? undefined : { codes, title: chatNameOf(codes) }
}

export const chatTitleOf = (prompt: string) => sentTaskText(prompt)?.title

export const projectKeyOfCode = (code: string) => code.slice(0, code.indexOf('-'))

const SSH_PORT_SHAPE = /^[1-9]\d{0,4}$/

const placeQuery = (root: string, setting: NewChatSetting | undefined) => {
  const environment = setting?.environment?.trim() ?? ''
  const host = setting?.sshHost?.trim() ?? ''
  if (setting?.where === 'cloud' && environment !== '') return `environment=${encodeURIComponent(environment)}`
  if (setting?.where === 'ssh' && host !== '') {
    const port = setting.sshPort?.trim() ?? ''
    const folder = setting.sshFolder?.trim() ?? ''
    return [`ssh_host=${encodeURIComponent(host)}`, ...(SSH_PORT_SHAPE.test(port) ? [`ssh_port=${port}`] : []), ...(folder === '' ? [] : [`ssh_folder=${encodeURIComponent(folder)}`])].join('&')
  }
  return `folder=${encodeURIComponent(root)}`
}

const newChatHref = (text: string, place: string) => `claude://code/new?q=${encodeURIComponent(text)}&${place}`

const placeOnlyHref = (place: string) => `claude://code/new?${place}`

export const newChatTarget = (
  list: readonly Task[],
  name: string,
  root: string,
  all: readonly Task[],
  key: string,
  statuses: readonly StatusDef[],
  instruction?: string,
  setting?: NewChatSetting,
) => {
  const place = placeQuery(root, setting)
  const full = promptFor(list, name, true, all, key, statuses, instruction)
  const withAll = newChatHref(full, place)
  if (withAll.length <= URL_LIMIT) return { href: withAll, full, isComplete: true }
  const short = newChatHref(promptFor(list, name, false, all, key, statuses, instruction), place)
  if (short.length <= URL_LIMIT) return { href: short, full, isComplete: false }
  return { href: placeOnlyHref(place), full, isComplete: false }
}
