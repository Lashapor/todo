import { expect, test } from 'claude-code/testing'

import type { StatusDef, Task } from '../types'

import { sectionContext } from '../hooks/chat/section'
import { CHAT_TITLE_LIMIT, chatNameOf, chatTitleOf, defaultInstruction, projectKeyOfCode, promptFor } from '../hooks/chat/text'
import { DEFAULT_STATUSES } from '../hooks/statuses/list'

import { ALPHA_FILE, AT, CHAT_A, CHAT_B, chatOf, click, HOME, seedInOrder, openSettings, otherSession, familySeed, newTask, pressChip, rowOf, RULE_START, sentText, setDescription, start, svgsIn, tap, world, cardKey } from './helpers'
import type { DrawnNode } from './helpers'

test('the right checkbox selects; selected tasks go to this chat or a new chat, never sent', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await newTask(ui, 'first task')
  await newTask(ui, 'second task')
  const first = (await rowOf(ui, /first task/))?.props.id ?? ''
  const second = (await rowOf(ui, /second task/))?.props.id ?? ''

  expect(await ui.find({ key: 'bulk-here' })).toBeUndefined()
  await click(ui, first, AT.select)
  await click(ui, second, AT.select)
  expect((await rowOf(ui, /first task/))?.props.isSelected).toBe(true)
  expect(await ui.find({ type: 'Text', text: /^2 selected$/ })).toBeDefined()

  await pressChip(ui, 'bulk-new')
  const href = w.opened[0] ?? ''
  expect(href.startsWith('open claude://code/new?q=')).toBe(true)
  expect(href).toContain(`folder=${encodeURIComponent('/work/alpha')}`)
  expect(decodeURIComponent(href)).toContain('second task')
  expect(await ui.find({ key: 'bulk-here' })).toBeUndefined()

  await click(ui, first, AT.select)
  await click(ui, second, AT.select)
  await pressChip(ui, 'bulk-here')
  expect(w.filled[0]).toContain('first task')
  expect(w.filled[0]).toContain('second task')

  await click(ui, first, AT.title)
  await tap(ui, `send-here-${first}`, 1, 0, 8)
  expect(w.filled[1]).toMatch(/^Task: alpha-\d+ first task/)
  expect(w.submittedCount()).toBe(0)
  await ui.unmount()
})

test('the task type is part of the text sent to a chat', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 't-1', title: 'crash on save', description: '', status: 'ongoing', priority: 'high', type: 'bug', createdAt: 2 },
    { id: 't-2', title: 'old task', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  await click(ui, 't-1', AT.title)
  await tap(ui, 'send-here-t-1', 1, 0, 8)
  expect(w.filled[0]).toBe('Task: alpha-2 crash on save\nType: Bug | Priority: High | Status: In Progress\n\nBEFORE ANYTHING ELSE, set alpha-2 to "In Progress" with todo_update, then do the work. When the work is finished and waiting for my check, set it to "Review". Never set it to "Done" unless I say it is done. Also name this chat "alpha-2 - crash on save".')

  await click(ui, 't-1', AT.select)
  await click(ui, 't-2', AT.select)
  await pressChip(ui, 'bulk-here')
  expect(w.filled[1]).toContain('crash on save [Bug, High, In Progress]')
  expect(w.filled[1]).toContain('old task [Feature, Low, ToDo]')
  await ui.unmount()
})

test('a very long task falls back to titles only, then to copy', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await newTask(ui, 'big one')
  const id = (await rowOf(ui, /big one/))?.props.id ?? ''
  await click(ui, id, AT.title)
  await setDescription(ui, id, 'x'.repeat(9000))
  await tap(ui, `send-new-${id}`, 1, 0, 8)
  expect(w.opened[0]?.length).toBeLessThanOrEqual(8010)
  expect(w.opened[0]).not.toContain('xxxx')
  expect(w.copied[0]).toContain('x'.repeat(9000))

  await ui.input({ key: `title-${id}`, text: 'y'.repeat(9000), kind: 'change' })
  await tap(ui, `send-new-${id}`, 1, 0, 8)
  expect(w.opened[1]).toBe(`open claude://code/new?folder=${encodeURIComponent('/work/alpha')}`)
  expect(w.copied[1]).toContain('y'.repeat(9000))
  await ui.unmount()
})

test('the selection bar uses the AI and chat icon chips, and sends every selected task', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'b-1', title: 'first pick', description: '', status: 'todo', priority: 'medium', createdAt: 2 },
    { id: 'b-2', title: 'second pick', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  await click(ui, 'b-1', AT.select)
  await click(ui, 'b-2', AT.select)
  for (const [key, word] of [['bulk-new', 'New'], ['bulk-here', 'This']] as const) {
    expect((await ui.find({ key }))?.type).toBe('Client')
    await ui.resize({ columns: 8, rows: 1, in: key })
    const drawn = (await ui.drawn({ in: key })) as unknown as DrawnNode
    expect(JSON.stringify(drawn)).toContain(word)
    expect(svgsIn(drawn).map(svg => svg.alt)).toEqual(['AI', 'Chat'])
  }
  await pressChip(ui, 'bulk-here')
  expect(w.filled[0]).toContain('first pick')
  expect(w.filled[0]).toContain('second pick')
  expect(await ui.find({ key: 'bulk-here' })).toBeUndefined()
  await ui.unmount()
})

test('chat text for a parent lists its subtasks with type, priority and status', async ($, on) => {
  const w = world(on)
  familySeed(w)
  const ui = await start($, w)
  await click(ui, 'p-1', AT.title)
  await tap(ui, 'send-here-p-1', 1, 0, 8)
  expect(w.filled[0]).toBe('Task: alpha-3 parent one\nType: Feature | Priority: High | Status: ToDo\nSubtasks:\n   - alpha-3.1 child beta [Feature, Medium, ToDo]\n   - alpha-3.2 child alpha [Bug, Low, Done]\n\nBEFORE ANYTHING ELSE, set alpha-3 to "In Progress" with todo_update, then do the work. When the work is finished and waiting for my check, set it to "Review". Never set it to "Done" unless I say it is done. Also name this chat "alpha-3 - parent one".')
  await click(ui, 'p-1', AT.select)
  await click(ui, 'p-2', AT.select)
  await ui.press({ key: 'bulk-here' }).catch(async () => tap(ui, 'bulk-here', 1, 0, 8))
  expect(w.filled[1]).toContain('Tasks from my todo list (project alpha, key alpha):\n\n1. alpha-3 parent one [Feature, High, ToDo]\n   - alpha-3.1 child beta [Feature, Medium, ToDo]\n   - alpha-3.2 child alpha [Bug, Low, Done]')
  await ui.unmount()
})

test('chat text for one task ends with the status rule: In Progress before anything else, Review when finished, never Done', async ($, on) => {
  const one = await sentText($, on, undefined, ['c-1'])
  expect(one).toBe('Task: alpha-1 one\nType: Feature | Priority: Low | Status: ToDo\n\ndetails\n\nBEFORE ANYTHING ELSE, set alpha-1 to "In Progress" with todo_update, then do the work. When the work is finished and waiting for my check, set it to "Review". Never set it to "Done" unless I say it is done. Also name this chat "alpha-1 - one".')
  expect(one.indexOf(RULE_START)).toBeLessThan(one.indexOf('then do the work'))
  expect(one.indexOf('then do the work')).toBeLessThan(one.indexOf('"Review"'))
  expect(one.indexOf('"Review"')).toBeLessThan(one.indexOf('"Done"'))
})

test('chat text for several tasks ends with one status rule naming every task', async ($, on) => {
  const many = await sentText($, on, undefined, ['c-1', 'c-2'])
  expect(many.split('\n').pop()).toBe('BEFORE ANYTHING ELSE, set alpha-2, alpha-1 to "In Progress" with todo_update, then do the work. When the work on a task is finished and waiting for my check, set it to "Review". Never set a task to "Done" unless I say that task is done. Also name this chat "alpha-2-alpha-1".')
  expect(many.split(RULE_START).length).toBe(2)
})

test('the status rule uses the current names', async ($, on) => {
  const renamed = await sentText($, on, [{ id: 'todo', name: 'Open', color: 'blue' }, { id: 'ongoing', name: 'Doing', color: 'yellow' }, { id: 'review', name: 'Check', color: 'purple' }, { id: 'finished', name: 'Shipped', color: 'green' }], ['c-1'])
  expect(renamed.split('\n').pop()).toBe('BEFORE ANYTHING ELSE, set alpha-1 to "Doing" with todo_update, then do the work. When the work is finished and waiting for my check, set it to "Check". Never set it to "Shipped" unless I say it is done. Also name this chat "alpha-1 - one".')
})

test('the status rule leaves out the Review part when Review was removed', async ($, on) => {
  const text = await sentText($, on, [{ id: 'todo', name: 'ToDo', color: 'blue' }, { id: 'ongoing', name: 'In Progress', color: 'yellow' }, { id: 'finished', name: 'Done', color: 'green' }], ['c-1'])
  expect(text.split('\n').pop()).toBe('BEFORE ANYTHING ELSE, set alpha-1 to "In Progress" with todo_update, then do the work. Never set it to "Done" unless I say it is done. Also name this chat "alpha-1 - one".')
})

test('the status rule leaves out the In Progress part when it was removed', async ($, on) => {
  const text = await sentText($, on, [{ id: 'todo', name: 'ToDo', color: 'blue' }, { id: 'review', name: 'Review', color: 'purple' }, { id: 'finished', name: 'Done', color: 'green' }], ['c-1'])
  expect(text.split('\n').pop()).toBe('When the work on alpha-1 is finished and waiting for my check, set it to "Review" with todo_update. Never set it to "Done" unless I say it is done. Also name this chat "alpha-1 - one".')
})

test('with In Progress and Review both gone the rule is only the chat name', async ($, on) => {
  const text = await sentText($, on, [{ id: 'todo', name: 'ToDo', color: 'blue' }, { id: 'finished', name: 'Done', color: 'green' }], ['c-1'])
  expect(text).toBe('Task: alpha-1 one\nType: Feature | Priority: Low | Status: ToDo\n\ndetails\n\nAlso name this chat "alpha-1 - one".')
})

const sentTasks = [
  { id: 'n-1', title: 'Landing page', description: 'hero and footer\n1. not a task', status: 'todo', priority: 'high', type: 'feature', createdAt: 2, number: 17 },
  { id: 'n-2', title: 'Fix crash', description: '', status: 'ongoing', priority: 'low', type: 'bug', createdAt: 1, number: 18 },
  { id: 'n-3', title: 'Hero copy', description: '', status: 'todo', priority: 'low', type: 'feature', createdAt: 3, parentId: 'n-1', subNumber: 1 },
] as const satisfies readonly Task[]

test('the chat title is read back from the text the pane sends: one task, several tasks, a subtask', () => {
  const [landing, crash, hero] = sentTasks
  expect(chatTitleOf(promptFor([landing], 'Alpha', true, sentTasks, 'alpha'))).toBe('alpha-17 - Landing page')
  expect(chatTitleOf(promptFor([landing, crash], 'Alpha', true, sentTasks, 'alpha'))).toBe('alpha-17-alpha-18')
  expect(chatTitleOf(promptFor([hero], 'Alpha', true, sentTasks, 'alpha'))).toBe('alpha-17.1 - Hero copy')
  expect(chatTitleOf(promptFor([hero, crash], 'Alpha', false, sentTasks, 'alpha'))).toBe('alpha-17.1-alpha-18')
  expect(chatTitleOf(`  <pasted_content id="p1">\n${promptFor([crash], 'Alpha', true, sentTasks, 'alpha')}</pasted_content>`)).toBe('alpha-18 - Fix crash')
})

test('a chat title is never read from text that only contains a task, and a long one is cut with three dots', () => {
  const [landing] = sentTasks
  const sent = promptFor([landing], 'Alpha', true, sentTasks, 'alpha')
  expect(chatTitleOf(`please look at this\n\n${sent}`)).toBeUndefined()
  expect(chatTitleOf('Task: list the files')).toBeUndefined()
  expect(chatTitleOf('Tasks from my todo list are boring\n\n1. alpha-1 one [Feature]')).toBe('alpha-1')
  expect(chatTitleOf('Tasks from my todo list\n\n1. hello there')).toBeUndefined()
  const long = chatTitleOf(promptFor([{ ...landing, title: 'w'.repeat(200) }], 'Alpha', true, sentTasks, 'alpha')) ?? ''
  expect(long.length).toBe(CHAT_TITLE_LIMIT)
  expect(long.endsWith('...')).toBe(true)
  expect(long.startsWith('alpha-17 - www')).toBe(true)
})

test('the first prompt of a chat that starts with task text names the chat; later prompts and other prompts do not', async ($, on) => {
  let turns = 0
  on('session.turns', () => ({ value: turns }))
  on('classic.UserPromptSubmit', () => ({}))
  const sent = promptFor([sentTasks[0], sentTasks[1]], 'Alpha', true, sentTasks, 'alpha')
  expect((await $.classic.UserPromptSubmit({ prompt: sent })).sessionTitle).toBe('alpha-17-alpha-18')
  expect((await $.classic.UserPromptSubmit({ prompt: sent, source: 'user' })).sessionTitle).toBe('alpha-17-alpha-18')
  expect((await $.classic.UserPromptSubmit({ prompt: `look:\n${sent}` })).sessionTitle).toBeUndefined()
  expect((await $.classic.UserPromptSubmit({ prompt: sent, agent_id: 'helper' })).sessionTitle).toBeUndefined()
  expect((await $.classic.UserPromptSubmit({ prompt: sent, source: 'system' })).sessionTitle).toBeUndefined()
  turns = 1
  expect((await $.classic.UserPromptSubmit({ prompt: sent })).sessionTitle).toBeUndefined()
})

const CUSTOM = 'Work on {ids}. Start with "{inProgress}", end with "{review}", never "{done}". Keep {unknown} as typed.'

test('a project instruction replaces the generated rule with every placeholder filled, for one task and for several', () => {
  const [landing, crash] = sentTasks
  const one = promptFor([landing], 'Alpha', true, sentTasks, 'alpha', DEFAULT_STATUSES, CUSTOM)
  expect(one.endsWith('\n\nWork on alpha-17. Start with "In Progress", end with "Review", never "Done". Keep {unknown} as typed.')).toBe(true)
  expect(one).not.toContain(RULE_START)
  const renamed = [
    { id: 'todo', name: 'Backlog', color: 'blue' },
    { id: 'ongoing', name: 'Doing', color: 'yellow' },
    { id: 'finished', name: 'Shipped', color: 'green' },
  ] as const satisfies readonly StatusDef[]
  const many = promptFor([landing, crash], 'Alpha', true, sentTasks, 'alpha', renamed, CUSTOM)
  expect(many.endsWith('\n\nWork on alpha-17, alpha-18. Start with "Doing", end with "Review", never "Shipped". Keep {unknown} as typed.')).toBe(true)
  expect(promptFor([landing], 'Alpha', true, sentTasks, 'alpha', DEFAULT_STATUSES, '')).toBe(promptFor([landing], 'Alpha', true, sentTasks, 'alpha', DEFAULT_STATUSES, '   '))
  expect(promptFor([landing], 'Alpha', true, sentTasks, 'alpha', DEFAULT_STATUSES, '').endsWith('hero and footer\n1. not a task')).toBe(true)
  expect(promptFor([landing], 'Alpha', true, sentTasks, 'alpha', DEFAULT_STATUSES, undefined)).toContain(RULE_START)
  expect(chatTitleOf(promptFor([landing, crash], 'Alpha', true, sentTasks, 'alpha', DEFAULT_STATUSES, '1. alpha-99 sneaky [Bug]'))).toBe('alpha-17-alpha-18')
})

test('the pane sends a project instruction to this chat and to a new chat', async ($, on) => {
  const w = world(on)
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE, key: 'alpha', instruction: CUSTOM }]
  w.db['project:/work/alpha'] = [{ id: 'c-1', title: 'one', description: '', status: 'todo', priority: 'low', createdAt: 1 }]
  const ui = await start($, w)
  await click(ui, 'c-1', AT.title)
  await tap(ui, 'send-here-c-1', 1, 0, 8)
  expect(w.filled[0]).toBe('Task: alpha-1 one\nType: Feature | Priority: Low | Status: ToDo\n\nWork on alpha-1. Start with "In Progress", end with "Review", never "Done". Keep {unknown} as typed.')
  if ((await ui.find({ key: 'send-new-c-1' })) === undefined) await click(ui, 'c-1', AT.title)
  await tap(ui, 'send-new-c-1', 1, 0, 8)
  expect(decodeURIComponent(w.opened[0] ?? '')).toContain('Work on alpha-1. Start with "In Progress"')
  await ui.unmount()
})

const placeWorld = (on: Parameters<typeof world>[0], newChat?: Record<string, string>) => {
  const w = world(on)
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE, key: 'alpha', ...(newChat === undefined ? {} : { newChat }) }]
  w.db['project:/work/alpha'] = [{ id: 'c-1', title: 'one', description: '', status: 'todo', priority: 'low', createdAt: 1 }]
  return w
}
const sendNewOf = async (ui: Awaited<ReturnType<typeof start>>) => {
  if ((await ui.find({ key: 'send-new-c-1' })) === undefined) await click(ui, 'c-1', AT.title)
  await tap(ui, 'send-new-c-1', 1, 0, 8)
}
const linkTail = (opened: string) => opened.slice(opened.indexOf('&') + 1)

for (const [label, newChat, tail] of [
  ['local by default', undefined, `folder=${encodeURIComponent('/work/alpha')}`],
  ['a cloud environment', { where: 'cloud', environment: 'env_01 x' }, 'environment=env_01%20x'],
  ['SSH with port and folder', { where: 'ssh', sshHost: 'me@box.test', sshPort: '2222', sshFolder: '~/code' }, `ssh_host=${encodeURIComponent('me@box.test')}&ssh_port=2222&ssh_folder=${encodeURIComponent('~/code')}`],
  ['SSH with host only', { where: 'ssh', sshHost: 'box', sshPort: 'abc' }, 'ssh_host=box'],
  ['an empty cloud id falls back to local', { where: 'cloud', environment: ' ' }, `folder=${encodeURIComponent('/work/alpha')}`],
  ['local keeps the other values aside', { where: 'local', environment: 'env_9', sshHost: 'box' }, `folder=${encodeURIComponent('/work/alpha')}`],
] as const) {
  test(`New chat builds the link for ${label}`, async ($, on) => {
    const w = placeWorld(on, newChat)
    const ui = await start($, w)
    await sendNewOf(ui)
    const opened = w.opened[0] ?? ''
    expect(opened.startsWith('open claude://code/new?q=Task%3A%20alpha-1%20one')).toBe(true)
    expect(linkTail(opened)).toBe(tail)
    await ui.unmount()
  })
}

test('a very long task keeps the chosen place in the shorter links', async ($, on) => {
  const w = placeWorld(on, { where: 'ssh', sshHost: 'box' })
  w.db['project:/work/alpha'] = [{ id: 'c-1', title: 'y'.repeat(9000), description: '', status: 'todo', priority: 'low', createdAt: 1 }]
  const ui = await start($, w)
  await sendNewOf(ui)
  expect(w.opened[0]).toBe('open claude://code/new?ssh_host=box')
  await ui.unmount()
})

test('the place picked in Settings builds the link, survives a reload and another session writing settings, and Local restores the folder link', async ($, on) => {
  const w = placeWorld(on)
  w.db.settings = { title: 'small', description: 'small', status: 'small', statuses: DEFAULT_STATUSES, showIds: true }
  const first = await start($, w)
  await openSettings(first)
  await tap(first, cardKey(w, 'chat-place-ssh', '/work/alpha'), 1, 0, 6)
  await first.input({ key: cardKey(w, 'sshHost', '/work/alpha', '-0'), text: 'me@box', kind: 'change' })
  await first.input({ key: cardKey(w, 'sshFolder', '/work/alpha', '-0'), text: '/srv/app', kind: 'change' })
  await w.clock.advance(700)
  expect((JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { project: { newChat?: unknown } }).project.newChat).toEqual({ where: 'ssh', sshHost: 'me@box', sshFolder: '/srv/app' })
  await tap(first, 'settings-icon', 1, 0, 3)
  await first.unmount()

  const ui = await start($, w)
  otherSession(w, stored => {
    stored.title = 'large'
  })
  await w.clock.advance(2100)
  await sendNewOf(ui)
  expect(linkTail(w.opened[0] ?? '')).toBe(`ssh_host=${encodeURIComponent('me@box')}&ssh_folder=${encodeURIComponent('/srv/app')}`)
  await openSettings(ui)
  await tap(ui, cardKey(w, 'chat-place-local', '/work/alpha'), 1, 0, 6)
  await tap(ui, 'settings-icon', 1, 0, 3)
  await sendNewOf(ui)
  expect(linkTail(w.opened[1] ?? '')).toBe(`folder=${encodeURIComponent('/work/alpha')}`)
  await ui.unmount()
})

const sectionWorld = (on: Parameters<typeof world>[0], section?: string) => {
  const w = world(on)
  w.db.projects = [
    { id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE, key: 'alpha', ...(section === undefined ? {} : { newChat: { where: 'local', section } }) },
    { id: 'beta-id', name: 'Beta', root: null, file: '/data/beta.json', key: 'Beta', newChat: { where: 'local', section: 'Beta work' } },
  ]
  w.db.dragDebug = true
  on('session.turns', () => ({ value: 0 }))
  on('classic.UserPromptSubmit', () => ({}))
  return w
}
const chatLog = (w: ReturnType<typeof world>) =>
  (w.files[`${HOME}/ToDo/chat-debug.log`]?.text ?? '').trim().split('\n').filter(line => line !== '').map(line => JSON.parse(line) as { route: string; section: string; outcome: string })
const listed = [{ id: 'g-1', kind: 'custom', name: 'Client work' }, { id: 'g-2', kind: 'custom', name: 'Beta work' }]

test('the codes in the sent text find their project by key, and only a project with a section is filed', async ($, on) => {
  const w = sectionWorld(on, 'Client work')
  const tools: string[] = []
  on('mcp.call', (_, e) => {
    tools.push(e.tool)
    return { value: { content: [{ type: 'text', text: JSON.stringify(listed) }], isError: false } }
  })
  await $.classic.UserPromptSubmit({ prompt: promptFor([sentTasks[0], sentTasks[1]], 'Alpha', true, sentTasks, 'alpha') })
  await $.classic.UserPromptSubmit({ prompt: promptFor([sentTasks[2]], 'Beta', true, sentTasks, 'beta') })
  const before = tools.length
  await $.classic.UserPromptSubmit({ prompt: promptFor([sentTasks[0]], 'Gamma', true, sentTasks, 'gamma') })
  expect(tools.length).toBe(before)
  expect(chatLog(w).map(line => [line.section, line.route])).toEqual([
    ['Client work', 'sidebar'],
    ['Beta work', 'sidebar'],
  ])
  expect(projectKeyOfCode('alpha_x-12.3')).toBe('alpha_x')
})

test('route 1 moves the new chat into the section through the sidebar server, with no context and the prompt unchanged', async ($, on) => {
  const w = sectionWorld(on, 'client WORK')
  const calls: { tool: string; args: unknown }[] = []
  on('mcp.call', (_, e) => {
    calls.push({ tool: `${e.server}/${e.tool}`, args: e.args })
    return { value: { content: [{ type: 'text', text: e.tool === 'list_sections' ? JSON.stringify(listed) : 'Moved 1 session.' }], isError: false } }
  })
  const sent = promptFor([sentTasks[0]], 'Alpha', true, sentTasks, 'alpha')
  const result = await $.classic.UserPromptSubmit({ prompt: sent })
  expect(result.sessionTitle).toBe('alpha-17 - Landing page')
  expect(result.additionalContext).toBeUndefined()
  expect(calls).toEqual([
    { tool: 'ccd_sidebar/list_sections', args: {} },
    { tool: 'ccd_sidebar/move_sessions', args: { session_ids: ['self'], section_id: 'g-1' } },
  ])
  expect(chatLog(w).map(line => [line.route, line.outcome])).toEqual([['sidebar', 'moved']])
})

test('route 2 asks the model in one line of context when the sidebar server is missing, fails or has no such section', async ($, on) => {
  const w = sectionWorld(on, 'Client work')
  let mode: 'missing' | 'error' | 'unknown' = 'missing'
  on('mcp.call', (_, e) => {
    if (mode === 'missing') throw new Error('no connected MCP tool')
    if (mode === 'error') return { value: { content: [{ type: 'text', text: 'refused' }], isError: true } }
    return { value: { content: [{ type: 'text', text: e.tool === 'list_sections' ? JSON.stringify([{ id: 'g-9', name: 'Other' }]) : 'ok' }], isError: false } }
  })
  const sent = promptFor([sentTasks[0], sentTasks[1]], 'Alpha', true, sentTasks, 'alpha')
  for (const next of ['missing', 'error', 'unknown'] as const) {
    mode = next
    const result = await $.classic.UserPromptSubmit({ prompt: sent })
    expect(result.sessionTitle).toBe('alpha-17-alpha-18')
    expect(result.additionalContext).toEqual([sectionContext('Client work')])
    expect(result.block).toBeUndefined()
  }
  expect(chatLog(w).map(line => line.route)).toEqual(['context', 'context', 'context'])
  expect(chatLog(w)[0]?.outcome).toContain('sidebar server unavailable')
})

test('no section set, a later prompt or an ordinary prompt leaves the sidebar and the context alone', async ($, on) => {
  const w = sectionWorld(on)
  let calls = 0
  on('mcp.call', () => {
    calls += 1
    return { value: { content: [], isError: false } }
  })
  const sent = promptFor([sentTasks[0]], 'Alpha', true, sentTasks, 'alpha')
  expect((await $.classic.UserPromptSubmit({ prompt: sent })).additionalContext).toBeUndefined()
  expect((await $.classic.UserPromptSubmit({ prompt: 'hello there' })).additionalContext).toBeUndefined()
  expect(calls).toBe(0)
  expect(chatLog(w)).toEqual([])
})

test('a prompt carrying tasks sent from the pane links every named task to this chat, on the first prompt and a later one, and records nothing without a valid chat id', async ($, on) => {
  let turns = 0
  on('session.turns', () => ({ value: turns }))
  on('classic.UserPromptSubmit', () => ({}))
  const w = world(on)
  seedInOrder(w, [
    { id: 'c-1', title: 'one', description: '', status: 'todo', priority: 'low', createdAt: 1, number: 1 },
    { id: 'c-2', title: 'two', description: '', status: 'todo', priority: 'low', createdAt: 2, number: 2 },
    { id: 'c-3', title: 'three', description: '', status: 'todo', priority: 'low', createdAt: 3, number: 3 },
  ])
  const ui = await start($, w)
  const all = w.fileTasks() as unknown as Task[]
  const sentFor = (ids: string[]) => promptFor(all.filter(task => ids.includes(task.id)), 'alpha', true, all, 'alpha')
  w.place.hostSession = CHAT_A
  await $.classic.UserPromptSubmit({ prompt: sentFor(['c-1', 'c-2']) })
  expect(chatOf(w, 'c-1')?.session).toBe(CHAT_A)
  expect(chatOf(w, 'c-2')?.session).toBe(CHAT_A)
  expect(chatOf(w, 'c-3')).toBeUndefined()
  expect(typeof chatOf(w, 'c-1')?.at).toBe('number')

  turns = 3
  w.place.hostSession = CHAT_B
  await $.classic.UserPromptSubmit({ prompt: `\n${sentFor(['c-2'])}`, source: 'user' })
  expect(chatOf(w, 'c-2')?.session).toBe(CHAT_B)
  expect(chatOf(w, 'c-1')?.session).toBe(CHAT_A)
  await $.classic.UserPromptSubmit({ prompt: sentFor(['c-3']), agent_id: 'helper' })
  expect(chatOf(w, 'c-3')).toBeUndefined()

  const before = w.files[ALPHA_FILE]?.text
  w.place.hostSession = undefined
  await $.classic.UserPromptSubmit({ prompt: sentFor(['c-3']) })
  w.place.hostSession = 'local_not a valid id'
  await $.classic.UserPromptSubmit({ prompt: sentFor(['c-3']) })
  w.place.hostFails = true
  expect(await $.classic.UserPromptSubmit({ prompt: sentFor(['c-3']) })).toBeDefined()
  expect(w.files[ALPHA_FILE]?.text).toBe(before)
  await ui.unmount()
})

test('the chat name is the code and title for one task, the codes joined by - for several, cut to the title limit, and the same name the default rule and {chatName} give', () => {
  const [landing, crash, hero] = sentTasks
  expect(chatNameOf(['web-17'], 'Fix the footer links')).toBe('web-17 - Fix the footer links')
  expect(chatNameOf(['web-17', 'web-18', 'web-19'])).toBe('web-17-web-18-web-19')
  expect(chatNameOf(['web-3.1'], 'Hero copy')).toBe('web-3.1 - Hero copy')
  expect(chatNameOf(['web-3.1', 'web-4'])).toBe('web-3.1-web-4')
  const long = chatNameOf(['web-17'], 'w'.repeat(200))
  expect(long.length).toBe(CHAT_TITLE_LIMIT)
  expect(long.endsWith('...')).toBe(true)
  expect(chatNameOf(Array.from({ length: 20 }, (_, index) => `web-${index + 1}`)).length).toBe(CHAT_TITLE_LIMIT)
  expect(promptFor([hero], 'Alpha', true, sentTasks, 'alpha').endsWith('Also name this chat "alpha-17.1 - Hero copy".')).toBe(true)
  expect(defaultInstruction().endsWith(' Also name this chat "{chatName}".')).toBe(true)
  const named = promptFor([landing, crash], 'Alpha', true, sentTasks, 'alpha', DEFAULT_STATUSES, 'Call it {chatName}; keep {unknown}.')
  expect(named.endsWith('\n\nCall it alpha-17-alpha-18; keep {unknown}.')).toBe(true)
  expect(promptFor([landing], 'Alpha', true, sentTasks, 'alpha', DEFAULT_STATUSES, 'Call it {chatName}.').endsWith('\n\nCall it alpha-17 - Landing page.')).toBe(true)
  expect(chatTitleOf(promptFor([landing], 'Alpha', true, sentTasks, 'alpha'))).toBe(chatNameOf(['alpha-17'], 'Landing page'))
})
