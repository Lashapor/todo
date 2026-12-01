import { expect, test } from 'claude-code/testing'

import {
  addProject,
  ALPHA_FILE,
  callTool,
  chipName,
  drawnInput,
  expandSections,
  HOME,
  otherSession,
  newTask,
  openProjectForm,
  openSettings,
  pick,
  pressChip,
  projectNames,
  start,
  tap,
  taskFile,
  typeSteps,
  world,
  cardKey,
} from './helpers'
import type { DrawnNode, Entry } from './helpers'

test('a project card has its name on top with a soft blue Save and a soft red Delete, and Save stores name and file together', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'c-1', title: 'card task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)
  expect((await ui.find({ type: 'Client', key: 'size-title' }))?.props.height).toBe(1.1)
  expect(((await ui.find({ key: 'section-text' }))?.props.props as { title: string }).title).toBe('Text size')
  for (const [key, color] of [[cardKey(w, 'project-save', '/work/alpha'), '#2f6fed1f'], [cardKey(w, 'remove', '/work/alpha'), '#e2584a1f']] as const) {
    expect((await ui.find({ key }))?.type).toBe('Client')
    await ui.resize({ columns: 10, rows: 2, in: key })
    expect(((await ui.drawn({ in: key })) as unknown as DrawnNode).props?.backgroundColor).toBe(color)
  }
  const card = JSON.stringify(await ui.find({ key: cardKey(w, 'project', '/work/alpha') }))
  expect(card.indexOf(cardKey(w, 'project-save', '/work/alpha'))).toBeLessThan(card.indexOf(cardKey(w, 'name', '/work/alpha', '-0')))
  expect(card.indexOf(cardKey(w, 'remove', '/work/alpha'))).toBeLessThan(card.indexOf(cardKey(w, 'path', '/work/alpha', '-0')))

  await ui.input({ key: cardKey(w, 'name', '/work/alpha', '-0'), text: 'Alpha site', kind: 'change' })
  await ui.input({ key: cardKey(w, 'path', '/work/alpha', '-0'), text: '/data/alpha-site.json', kind: 'change' })
  await pressChip(ui, cardKey(w, 'project-save', '/work/alpha'))
  expect(projectNames(w)).toEqual(['Default', 'Alpha site'])
  expect((w.db.projects as Entry[]).find(entry => entry.id === '/work/alpha')?.file).toBe('/data/alpha-site.json')
  expect(w.fileTasks('/data/alpha-site.json').map(task => task.title)).toEqual(['card task'])
  await ui.unmount()
})

test('Add project opens a form with a name and a file location, defaults the file, and loads an existing task file', async ($, on) => {
  const w = world(on)
  w.writeFile('/data/notes.txt', { note: 'not a task file' })
  w.writeFile('/data/old.json', taskFile('Old list', [{ id: 'o-9', title: 'old task', description: '', status: 'todo', priority: 'medium', type: 'feature', createdAt: 1 }]))
  const ui = await start($, w)
  await openSettings(ui)
  await ui.resize({ columns: 40, rows: 2, in: 'section-projects' })
  const header = JSON.stringify(await ui.drawn({ in: 'section-projects' }))
  expect(header).toContain('Add project')
  expect(header).toContain('"backgroundColor":"#2f6fed1f"')
  expect(header).toContain('"color":"#2f6fed"')

  await openProjectForm(ui)
  expect(((await ui.find({ key: 'section-projects' }))?.props.props as { actionLabel: string | null }).actionLabel).toBeNull()
  await ui.input({ key: 'new-project-name-0', text: 'Side Ideas', kind: 'change' })
  expect((await ui.find({ key: 'new-project-path-0' }))?.props.placeholder).toBe('~/ToDo/side-ideas.json')
  await ui.input({ key: 'new-project-path-0', text: '/data/notes.txt', kind: 'change' })
  await pressChip(ui, 'project-add')
  expect(await ui.find({ type: 'Text', text: /has to end in \.json/ })).toBeDefined()
  expect(projectNames(w)).toEqual(['Default', 'alpha'])

  await ui.input({ key: 'new-project-path-0', text: '', kind: 'change' })
  await pressChip(ui, 'project-add')
  expect((w.db.projects as Entry[]).find(entry => entry.name === 'Side Ideas')?.file).toBe(`${HOME}/ToDo/side-ideas.json`)
  expect(await ui.find({ key: 'project-form' })).toBeUndefined()

  await addProject(ui, '', '/data/old.json')
  expect((w.db.projects as Entry[]).find(entry => entry.file === '/data/old.json')?.name).toBe('Old list')
  await addProject(ui, 'Copy', '/data/old.json')
  expect(await ui.find({ type: 'Text', text: /"Old list" already uses this file/ })).toBeDefined()
  await ui.press({ key: 'project-form-cancel' })
  expect(await ui.find({ key: 'project-form' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /already uses this file/ })).toBeUndefined()
  await ui.unmount()
})

test('project name and file fields take the full width with their label above', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await openSettings(ui)
  const field = await ui.find({ key: 'field-Name' })
  expect(field?.props).toMatchObject({ flexDirection: 'column', alignItems: 'stretch', width: '100%' })
  const holder = JSON.stringify(field)
  expect(holder).toMatch(/"flexDirection":"row","width":"100%"\},"children":\[\{"type":"Box","props":\{"flexGrow":1/)
  expect(holder).toContain(cardKey(w, 'name', '/work/alpha', '-0'))
  for (const key of [cardKey(w, 'name', '/work/alpha', '-0'), cardKey(w, 'path', '/work/alpha', '-0')]) expect((await ui.find({ key }))?.props.rows).toBe(2)
  await openProjectForm(ui)
  for (const key of ['new-project-name-0', 'new-project-path-0']) expect((await ui.find({ key }))?.props.rows).toBe(2)

  const list = await ui.find({ key: 'project-list' })
  expect(list?.props).toMatchObject({ flexDirection: 'row', paddingLeft: 0.9 })
  expect(JSON.stringify(list)).toContain(cardKey(w, 'project-row', '/work/alpha'))
  await ui.unmount()
})

test('a project is deleted only after its confirmation, and pressing Delete again keeps the confirmation open', async ($, on) => {
  const w = world(on)
  w.db.projects = [
    { id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE },
    { id: 'c-two', name: 'Two', root: null, file: `${HOME}/ToDo/two.json` },
  ]
  const ui = await start($, w)
  await openSettings(ui)
  await tap(ui, cardKey(w, 'remove', 'c-two'), 1, 0, 8)
  await tap(ui, cardKey(w, 'remove', 'c-two'), 1, 0, 8)
  expect(await ui.find({ type: 'Text', text: /Delete project "Two"\?/ })).toBeDefined()
  expect(projectNames(w)).toEqual(['Default', 'alpha', 'Two'])
  await ui.press({ key: cardKey(w, 'delete-cancel', 'c-two') })
  expect(projectNames(w)).toEqual(['Default', 'alpha', 'Two'])
  await tap(ui, cardKey(w, 'remove', 'c-two'), 1, 0, 8)
  await pressChip(ui, cardKey(w, 'delete-confirm', 'c-two'))
  expect(projectNames(w)).toEqual(['Default', 'alpha'])
  await ui.unmount()
})

test('each project picks a light color that tints its chip and its row in the project dropdown', async ($, on) => {
  const w = world(on)
  w.db.projects = [
    { id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE },
    { id: 'c-blue', name: 'Blue one', root: null, file: `${HOME}/ToDo/blue.json` },
  ]
  const ui = await start($, w)
  expect(((await ui.find({ key: 'project-chip' }))?.props.props as { fill: string }).fill).toBe('#7f848e29')
  await openSettings(ui)
  await ui.resize({ columns: 21, rows: 1, in: cardKey(w, 'project-color', 'c-blue') })
  await ui.pointer({ type: 'down', x: 4, y: 0, button: 'left', in: cardKey(w, 'project-color', 'c-blue') })
  expect((w.db.projects as Entry[]).find(entry => entry.id === 'c-blue')).toMatchObject({ color: 'blue' })
  await ui.resize({ columns: 21, rows: 1, in: cardKey(w, 'project-color', '/work/alpha') })
  await ui.pointer({ type: 'down', x: 7, y: 0, button: 'left', in: cardKey(w, 'project-color', '/work/alpha') })
  expect((w.db.projects as Entry[]).find(entry => entry.id === '/work/alpha')).toMatchObject({ color: 'yellow' })
  expect(((await ui.find({ key: 'project-chip' }))?.props.props as { fill: string }).fill).toBe('#e0a10029')
  await tap(ui, 'settings-icon', 1, 0, 3)

  await tap(ui, 'project-chip', 2, 0, 12)
  const options = ((await ui.find({ key: 'menu-project-projects' }))?.props.props as { options: { label: string; fill: string }[] }).options
  expect(options.map(option => [option.label, option.fill])).toEqual([
    ['Default', '#7f848e29'],
    ['alpha', '#e0a10029'],
    ['Blue one', '#2f6fed29'],
  ])
  await ui.resize({ columns: 26, rows: 4, in: 'menu-project-projects' })
  expect(JSON.stringify(await ui.drawn({ in: 'menu-project-projects' }))).toContain('#2f6fed29')
  await ui.unmount()
})

test('existing projects are minimized color rows that expand on click into color, name and file, in that order', async ($, on) => {
  const w = world(on)
  w.db.projects = [
    { id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE, color: 'pink' },
    { id: 'c-two', name: 'Two', root: null, file: `${HOME}/ToDo/two.json` },
  ]
  const ui = await start($, w)
  await tap(ui, 'settings-icon', 1, 0, 3)
  await expandSections(ui)
  const row = (await ui.find({ key: cardKey(w, 'project-row', '/work/alpha') }))?.props.props as { fill: string; isOpen: boolean; isActive: boolean }
  expect(row).toMatchObject({ fill: '#d6409f29', isOpen: false, isActive: true })
  expect(await ui.find({ key: cardKey(w, 'name', '/work/alpha', '-0') })).toBeUndefined()
  expect(await ui.find({ key: cardKey(w, 'project-save', '/work/alpha') })).toBeUndefined()

  await ui.resize({ columns: 30, rows: 2, in: cardKey(w, 'project-row', '/work/alpha') })
  await ui.pointer({ type: 'down', x: 3, y: 0, button: 'left', in: cardKey(w, 'project-row', '/work/alpha') })
  expect(await ui.find({ key: cardKey(w, 'project-save', '/work/alpha') })).toBeDefined()
  expect(await ui.find({ key: cardKey(w, 'name', 'c-two', '-0') })).toBeUndefined()
  const body = JSON.stringify(await ui.find({ key: cardKey(w, 'project-body', '/work/alpha') }))
  expect(body.indexOf(cardKey(w, 'project-color', '/work/alpha'))).toBeLessThan(body.indexOf(cardKey(w, 'name', '/work/alpha', '-0')))
  expect(body.indexOf(cardKey(w, 'name', '/work/alpha', '-0'))).toBeLessThan(body.indexOf(cardKey(w, 'path', '/work/alpha', '-0')))
  const swatches = (await ui.find({ key: cardKey(w, 'project-color', '/work/alpha') }))?.props.props as { options: { name: string }[] }
  expect(swatches.options.map(option => option.name)).toEqual(['gray', 'blue', 'yellow', 'green', 'red', 'purple', 'teal', 'orange', 'pink', 'indigo', 'lime', 'cyan', 'brown'])
  await ui.resize({ columns: 39, rows: 1, in: cardKey(w, 'project-color', '/work/alpha') })
  await ui.pointer({ type: 'down', x: 37, y: 0, button: 'left', in: cardKey(w, 'project-color', '/work/alpha') })
  expect((w.db.projects as Entry[]).find(entry => entry.id === '/work/alpha')?.color).toBe('brown')
  const colors = (await ui.find({ type: 'Client', key: 'color-todo' }))?.props.props as { options: { name: string }[] }
  expect(colors.options.length).toBe(7)
  await ui.unmount()
})

test('the project dropdown fills its top and bottom padding with the first and last project colors, and clicks still land', async ($, on) => {
  const w = world(on)
  w.db.projects = [
    { id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE, color: 'green' },
    { id: 'c-two', name: 'Two', root: null, file: `${HOME}/ToDo/two.json`, color: 'yellow' },
  ]
  const ui = await start($, w)
  await tap(ui, 'project-chip', 2, 0, 12)
  await ui.resize({ columns: 26, rows: 4, in: 'menu-project-projects' })
  const menu = (await ui.drawn({ in: 'menu-project-projects' })) as unknown as DrawnNode
  const kids = (menu.children ?? []).filter((child): child is DrawnNode => typeof child !== 'string')
  expect(menu.props?.paddingY).toBe(0)
  expect(kids[0]?.props?.backgroundColor).toBe('#7f848e29')
  expect(kids[kids.length - 1]?.props?.backgroundColor).toBe('#e0a10029')
  await pick(ui, 'projects', 'project', 2)
  expect(await chipName(ui)).toBe('Two')
  await ui.unmount()
})

test('the prefix comes from the name by default, an emptied or invalid prefix falls back, and the add form prefills and saves it', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'p-1', title: 'one', description: '', status: 'todo', priority: 'low', createdAt: 1 }]
  const ui = await start($, w)
  await newTask(ui, 'two')
  await openSettings(ui)
  await ui.input({ key: cardKey(w, 'key', '/work/alpha', '-0'), text: 'web', kind: 'change' })
  await pressChip(ui, cardKey(w, 'project-save', '/work/alpha'))
  expect((w.db.projects as { id: string; key: string }[]).find(entry => entry.id === '/work/alpha')?.key).toBe('web')
  expect((await callTool($, 'todo_tasks', { project: 'WEB' })).result).toMatchObject({ tasks: [{ readableId: 'web-2' }, { readableId: 'web-1' }] })
  const keyField = (await ui.findAll({ type: 'Input' })).find(input => /^key-\d+-_work_alpha-\d+$/.test(input.key ?? ''))?.key ?? ''
  await ui.input({ key: keyField, text: '  ', kind: 'change' })
  await pressChip(ui, cardKey(w, 'project-save', '/work/alpha'))
  expect((w.db.projects as { id: string; key: string }[]).find(entry => entry.id === '/work/alpha')?.key).toBe('alpha')
  const again = (await ui.findAll({ type: 'Input' })).find(input => /^key-\d+-_work_alpha-\d+$/.test(input.key ?? ''))?.key ?? ''
  await ui.input({ key: again, text: 'bad-key!', kind: 'change' })
  await pressChip(ui, cardKey(w, 'project-save', '/work/alpha'))
  expect((w.db.projects as { id: string; key: string }[]).find(entry => entry.id === '/work/alpha')?.key).toBe('alpha')

  await openProjectForm(ui)
  const field = async (pattern: RegExp) => (await ui.findAll({ type: 'Input' })).find(input => pattern.test(input.key ?? ''))
  await ui.input({ key: (await field(/^new-project-name-\d+$/))?.key ?? '', text: 'Mobile App', kind: 'change' })
  expect((await field(/^new-project-key-\d+$/))?.props.value).toBe('mobile')
  await ui.input({ key: (await field(/^new-project-key-\d+$/))?.key ?? '', text: 'app', kind: 'change' })
  await pressChip(ui, 'project-add')
  expect((w.db.projects as { name: string; key: string }[]).find(entry => entry.name === 'Mobile App')?.key).toBe('app')
  await ui.unmount()
})

const INSTRUCTION_KEY = 'instruction-input-1-_work_alpha-0'
const instructionValue = async (ui: Awaited<ReturnType<typeof start>>, key = INSTRUCTION_KEY) => (await ui.find({ key }))?.props.value as string | undefined
const storedInstruction = (w: ReturnType<typeof world>) => ((w.db.projects ?? []) as (Entry & { instruction?: string })[]).find(entry => entry.id === '/work/alpha')?.instruction
const DEFAULT_RULE = 'BEFORE ANYTHING ELSE, set {ids} to "{inProgress}" with todo_update, then do the work. When the work on a task is finished and waiting for my check, set it to "{review}". Never set a task to "{done}" unless I say that task is done. Also name this chat "{chatName}".'

const typeInstructionText = async (ui: Awaited<ReturnType<typeof start>>, w: ReturnType<typeof world>, text: string) => {
  await ui.input({ key: INSTRUCTION_KEY, text, kind: 'change' })
  await w.clock.advance(700)
}

test('the AI instruction field shows the default rule with placeholders, and the (i) shows and hides its explanation under the label', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'c-1', title: 'card task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)
  expect(await ui.find({ type: 'Text', text: 'AI instruction' })).toBeDefined()
  expect(await instructionValue(ui)).toBe(DEFAULT_RULE)
  expect(await ui.find({ key: cardKey(w, 'instruction-reset', '/work/alpha') })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /Added to the end/ })).toBeUndefined()
  const card = JSON.stringify(await ui.find({ key: cardKey(w, 'project', '/work/alpha') }))
  expect(card.indexOf(cardKey(w, 'path', '/work/alpha', '-0'))).toBeLessThan(card.indexOf(INSTRUCTION_KEY))
  expect(card.indexOf(cardKey(w, 'instruction-info', '/work/alpha'))).toBeLessThan(card.indexOf(INSTRUCTION_KEY))

  await tap(ui, cardKey(w, 'instruction-info', '/work/alpha'), 1, 0, 3)
  const help = (await ui.find({ type: 'Text', text: /Added to the end/ }))?.text ?? ''
  expect(help).toContain('Added to the end of every task sent to a chat from this project')
  expect(help).toContain('{ids} becomes the codes of the tasks sent')
  expect(help).toContain('Leave it empty to add nothing')
  const opened = JSON.stringify(await ui.find({ key: cardKey(w, 'project', '/work/alpha') }))
  expect(opened.lastIndexOf('Added to the end')).toBeLessThan(opened.indexOf(INSTRUCTION_KEY))
  expect(opened.indexOf(cardKey(w, 'instruction-info', '/work/alpha'))).toBeLessThan(opened.lastIndexOf('Added to the end'))
  await tap(ui, cardKey(w, 'instruction-info', '/work/alpha'), 1, 0, 3)
  expect(await ui.find({ type: 'Text', text: /Added to the end/ })).toBeUndefined()
  await ui.unmount()
})

test('typing fast in the AI instruction keeps the drawn value fixed and saves the text after a pause, with the project and in its task file', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'c-1', title: 'card task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)
  for (const text of ['W', 'Wo', 'Wor', 'Work on {ids}']) {
    await ui.input({ key: INSTRUCTION_KEY, text, kind: 'change' })
    await w.clock.advance(100)
    expect(await instructionValue(ui)).toBe(DEFAULT_RULE)
  }
  expect(storedInstruction(w)).toBeUndefined()
  await w.clock.advance(700)
  expect(storedInstruction(w)).toBe('Work on {ids}')
  expect(await instructionValue(ui)).toBe(DEFAULT_RULE)
  expect((JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { project: { instruction?: string } }).project.instruction).toBe('Work on {ids}')
  expect(await ui.find({ key: cardKey(w, 'instruction-reset', '/work/alpha') })).toBeDefined()
  await ui.unmount()
})

test('the AI instruction survives a reload and another session writing the settings, and Reset brings back the default', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'c-1', title: 'card task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const first = await start($, w)
  await openSettings(first)
  await typeInstructionText(first, w, 'Keep {ids} small')
  await tap(first, 'settings-icon', 1, 0, 3)
  await first.unmount()

  const ui = await start($, w)
  otherSession(w, stored => {
    stored.title = 'large'
  })
  await w.clock.advance(2100)
  if ((await ui.find({ key: INSTRUCTION_KEY })) === undefined) await openSettings(ui)
  expect(storedInstruction(w)).toBe('Keep {ids} small')
  expect(await instructionValue(ui)).toBe('Keep {ids} small')

  await tap(ui, cardKey(w, 'instruction-reset', '/work/alpha'), 1, 0, 16)
  expect(storedInstruction(w)).toBeUndefined()
  expect('instruction' in ((w.db.projects as Entry[])[0] ?? {})).toBe(false)
  expect(await instructionValue(ui, cardKey(w, 'instruction-input', '/work/alpha', '-1'))).toBe(DEFAULT_RULE)
  expect(await ui.find({ key: cardKey(w, 'instruction-reset', '/work/alpha') })).toBeUndefined()
  expect((JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { project: Record<string, unknown> }).project.instruction).toBeUndefined()
  await ui.unmount()
})

test('a project added from a task file takes the AI instruction stored in it', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  w.writeFile('/data/beta.json', { ...taskFile('Beta'), version: 5, project: { id: 'beta-id', name: 'Beta', root: null, key: 'beta', instruction: 'Only {ids}' } })
  await openSettings(ui)
  await addProject(ui, '', '/data/beta.json')
  const beta = ((w.db.projects ?? []) as (Entry & { instruction?: string })[]).find(entry => entry.file === '/data/beta.json')
  expect(beta?.instruction).toBe('Only {ids}')
  await ui.unmount()
})


test('collapsing and reopening a project card shows the saved AI instruction, not the text drawn before', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'c-1', title: 'card task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)
  await typeInstructionText(ui, w, 'Short {ids}')
  expect(await instructionValue(ui)).toBe(DEFAULT_RULE)
  await tap(ui, cardKey(w, 'project-row', '/work/alpha'), 3, 0, 30)
  expect(await ui.find({ key: INSTRUCTION_KEY })).toBeUndefined()
  await tap(ui, cardKey(w, 'project-row', '/work/alpha'), 3, 0, 30)
  expect(await instructionValue(ui)).toBe('Short {ids}')
  await ui.unmount()
})

test('a surface without Clients always shows the AI instruction explanation', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'c-1', title: 'card task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w, 'vscode')
  await ui.press({ key: 'settings-open' })
  await expandSections(ui)
  await ui.press({ key: cardKey(w, 'project-row', '/work/alpha') })
  expect(await ui.find({ type: 'Text', text: /Added to the end of every task/ })).toBeDefined()
  expect(await ui.find({ key: INSTRUCTION_KEY })).toBeDefined()
  await ui.unmount()
})

test('typing fast in a project card name or the new project form keeps each field drawn as it was, the prefix follows the name until it is typed in, and the form is empty after submit and after cancel', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'v-1', title: 'saved task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)
  const card = await drawnInput(ui, /^name-\d+-_work_alpha-\d+$/)
  expect(card.value).toBe('alpha')
  expect(await typeSteps(ui, /^name-\d+-_work_alpha-\d+$/, ['We', 'Web', 'Website'])).toEqual([card, card, card])
  await pressChip(ui, cardKey(w, 'project-save', '/work/alpha'))
  expect(projectNames(w)).toEqual(['Default', 'Website'])
  expect((await drawnInput(ui, /^name-\d+-_work_alpha-\d+$/)).value).toBe('Website')

  await openProjectForm(ui)
  const name = await drawnInput(ui, /^new-project-name-\d+$/)
  expect(await typeSteps(ui, /^new-project-name-\d+$/, ['Do', 'Docs', 'Docs site'])).toEqual([name, name, name])
  expect((await drawnInput(ui, /^new-project-key-\d+$/)).value).toBe('docs')
  const prefix = await drawnInput(ui, /^new-project-key-\d+$/)
  expect(await typeSteps(ui, /^new-project-key-\d+$/, ['d', 'dc'])).toEqual([prefix, prefix])
  await ui.input({ key: name.key, text: 'Manual site', kind: 'change' })
  expect((await drawnInput(ui, /^new-project-key-\d+$/)).value).toBe('docs')
  await pressChip(ui, 'project-add')
  expect(((w.db.projects ?? []) as { name: string; key?: string }[]).find(entry => entry.name === 'Manual site')?.key).toBe('dc')
  expect(await ui.find({ key: 'project-form' })).toBeUndefined()

  await openProjectForm(ui)
  expect((await drawnInput(ui, /^new-project-name-\d+$/)).value).toBe('')
  expect((await drawnInput(ui, /^new-project-key-\d+$/)).value).toBe('task')
  await typeSteps(ui, /^new-project-name-\d+$/, ['Thr', 'Throw'])
  await ui.press({ key: 'project-form-cancel' })
  expect(await ui.find({ key: 'project-form' })).toBeUndefined()
  await openProjectForm(ui)
  expect((await drawnInput(ui, /^new-project-name-\d+$/)).value).toBe('')
  expect((await drawnInput(ui, /^new-project-path-\d+$/)).value).toBe('')
  await ui.unmount()
})
