import { expect, test } from 'claude-code/testing'

import {
  AT,
  CHOICES_WIDTH,
  choose,
  chosen,
  click,
  groupOf,
  groupTitles,
  newTask,
  openCreate,
  openDoneDay,
  pick,
  pressGroupChip,
  seedInOrder,
  PANE,
  rowOf,
  rows,
  setDescription,
  start,
  submitCreate,
  svgsIn,
  tap,
  world,
} from './helpers'
import type { DrawnNode } from './helpers'

test('the type chip of an opened task toggles its type, and the type picked in the create form is kept for the next tasks', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await newTask(ui, 'plain feature')
  const id = (await rowOf(ui, /plain feature/))?.props.id ?? ''
  expect((await rowOf(ui, /plain feature/))?.props.type).toBe('feature')
  await click(ui, id, AT.title)
  await tap(ui, `type-chip-${id}`, 2, 0, 10)
  expect((await rowOf(ui, /plain feature/))?.props.type).toBe('bug')
  expect(((await ui.find({ key: `type-chip-${id}` }))?.props.props as { taskType: string }).taskType).toBe('bug')
  expect(w.fileTasks()[0]?.type).toBe('bug')

  await choose(ui, 'type', 'bug')
  expect(await chosen(ui, 'type')).toBe('bug')
  await newTask(ui, 'first bug')
  await openCreate(ui)
  expect(await chosen(ui, 'type')).toBe('bug')
  await newTask(ui, 'second bug')
  expect((await rowOf(ui, /first bug/))?.props.type).toBe('bug')
  expect((await rowOf(ui, /second bug/))?.props.type).toBe('bug')
  expect((await groupOf(ui, 'todo'))?.types).toEqual([{ type: 'bug', count: 3 }])
  if ((await ui.find({ key: `type-chip-${id}` })) === undefined) await click(ui, id, AT.title)
  await tap(ui, `type-chip-${id}`, 2, 0, 10)
  expect((await groupOf(ui, 'todo'))?.types).toEqual([
    { type: 'epic', count: 1 },
    { type: 'bug', count: 2 },
  ])
  await ui.unmount()
})

test('Enter in the create form adds the task and closes the form, a blank title stays open with an error, and groups run ToDo, In Progress, Done', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'o-1', title: 'done one', description: '', status: 'finished', priority: 'medium', createdAt: 1 },
    { id: 'o-2', title: 'busy one', description: '', status: 'ongoing', priority: 'medium', createdAt: 2 },
  ]
  w.db['collapsed:/work/alpha'] = []
  openDoneDay(w, 1)
  const ui = await start($, w)
  expect(await ui.find({ key: 'new-0' })).toBeUndefined()
  expect(await ui.find({ key: 'create-open' })).toBeDefined()

  await newTask(ui, 'fresh\none')
  expect(await ui.find({ key: 'new-0' })).toBeUndefined()
  expect(await ui.find({ key: 'new-1' })).toBeUndefined()
  expect(await ui.find({ key: 'create-open' })).toBeDefined()

  await newTask(ui, '   ')
  expect(await ui.find({ key: 'new-1' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Add a title/ })).toBeDefined()

  expect((await ui.find({ key: 'new-1' }))?.props.submitLabel).toBeUndefined()
  expect((await ui.find({ key: 'new-1' }))?.props.rows).toBe(2)
  await ui.press({ key: 'create-cancel' })
  expect(await ui.find({ key: 'new-1' })).toBeUndefined()
  const groups = (await ui.findAll({ type: 'Client' })).map(client => client.key ?? '').filter(key => key.startsWith('group-'))
  expect(groups).toEqual(['group-finished', 'group-review', 'group-ongoing', 'group-todo'])
  expect((await groupOf(ui, 'todo'))?.label).toBe('ToDo')
  expect((await rows(ui)).map(row => row.props.title)).toEqual(['done one', 'busy one', 'fresh one'])
  expect(await ui.find({ type: 'Text', text: /done$/ })).toBeUndefined()
  expect(await ui.find({ type: 'Progress' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /^ToDo$/ })).toBeDefined()
  await ui.unmount()
})

test('the create form picks any type with its icon, the type chip cycles feature, bug, epic, and chat text says Epic', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'e-1', title: 'big thing', description: '', status: 'todo', priority: 'high', createdAt: 1 }]
  const ui = await start($, w)
  const seen: string[] = []
  for (const type of ['bug', 'epic', 'feature'] as const) {
    await choose(ui, 'type', type)
    seen.push((await chosen(ui, 'type')) ?? '')
  }
  expect(seen).toEqual(['bug', 'epic', 'feature'])
  await ui.resize({ columns: CHOICES_WIDTH, rows: 1, in: 'choose-type' })
  const alts = svgsIn((await ui.drawn({ in: 'choose-type' })) as unknown as DrawnNode).map(svg => svg.alt)
  expect(alts).toEqual(['Epic', 'Feature', 'Bug'])
  await ui.press({ key: 'create-cancel' })

  await click(ui, 'e-1', AT.title)
  const chipType = async () => ((await ui.find({ key: 'type-chip-e-1' }))?.props.props as { taskType: string }).taskType
  const chips: string[] = []
  for (let step = 0; step < 3; step += 1) {
    await tap(ui, 'type-chip-e-1', 1, 0, 8)
    chips.push(await chipType())
  }
  expect(chips).toEqual(['bug', 'epic', 'feature'])
  await tap(ui, 'type-chip-e-1', 1, 0, 8)
  await tap(ui, 'type-chip-e-1', 1, 0, 8)
  await tap(ui, 'send-here-e-1', 1, 0, 8)
  expect(w.filled[0]).toBe('Task: alpha-1 big thing\nType: Epic | Priority: High | Status: ToDo\n\nBEFORE ANYTHING ELSE, set alpha-1 to "In Progress" with todo_update, then do the work. When the work is finished and waiting for my check, set it to "Review". Never set it to "Done" unless I say it is done. Also name this chat "alpha-1 - big thing".')
  expect(w.fileTasks()[0]?.type).toBe('epic')
  await ui.unmount()
})

test('the create form saves title, markdown description, status, priority and type together', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await openCreate(ui)
  expect(await chosen(ui, 'status')).toBe('todo')
  expect(await chosen(ui, 'priority')).toBe('medium')
  await ui.input({ key: 'new-0', text: 'Ship it', kind: 'change' })
  await setDescription(ui, 'create', '**bold** and *italic*', 'create-description-0')
  await choose(ui, 'status', 'ongoing')
  await choose(ui, 'priority', 'high')
  await choose(ui, 'type', 'epic')
  await submitCreate(ui)
  expect(await ui.find({ key: 'new-0' })).toBeUndefined()
  expect(w.fileTasks()[0]).toMatchObject({ title: 'Ship it', description: '**bold** and *italic*', status: 'ongoing', priority: 'high', type: 'epic' })
  const row = await rowOf(ui, /Ship it/)
  expect(row?.props).toMatchObject({ statusText: 'In Progress', priorityText: 'High', type: 'epic' })
  await ui.unmount()
})

test('a surface without Client regions creates tasks with plain buttons', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, 'vscode')
  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  await ui.press({ key: 'create-open' })
  await ui.input({ key: 'new-0', text: 'plain task', kind: 'change' })
  await ui.press({ key: 'choose-type-bug' })
  await ui.press({ key: 'choose-priority-low' })
  await submitCreate(ui)
  expect(w.fileTasks()[0]).toMatchObject({ title: 'plain task', type: 'bug', priority: 'low', status: 'todo' })
  expect(await ui.find({ key: 'new-0' })).toBeUndefined()
  await ui.unmount()
})

test('the terminal draws the create button and the form pickers in one row each', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, 'terminal')
  expect((await ui.find({ key: 'create-open' }))?.props.height).toBe(1)
  await ui.resize({ columns: 10, rows: 1, in: 'create-open' })
  expect(JSON.stringify(await ui.drawn({ in: 'create-open' }))).toContain('[+ Create]')
  await ui.pointer({ type: 'down', x: 2, y: 0, button: 'left', in: 'create-open' })
  expect((await ui.find({ key: 'choose-status' }))?.props.height).toBe(1)
  await ui.resize({ columns: CHOICES_WIDTH, rows: 1, in: 'choose-status' })
  await ui.pointer({ type: 'down', x: 27, y: 0, button: 'left', in: 'choose-status' })
  expect(await chosen(ui, 'status')).toBe('finished')
  await ui.input({ key: 'new-0', text: 'terminal task' })
  expect(w.fileTasks()[0]).toMatchObject({ title: 'terminal task', status: 'finished' })
  await ui.unmount()
})

test('the create button text is footnote size, the form keeps the pane background, and its Create button is blue', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  expect((await ui.find({ key: 'create-open' }))?.props.width).toBeGreaterThanOrEqual(9.5)
  await ui.resize({ columns: 8, rows: 2, in: 'create-open' })
  const button = JSON.stringify(await ui.drawn({ in: 'create-open' }))
  expect(button).toContain('"size":"footnote"')
  expect(button).not.toContain('"size":"body"')
  await openCreate(ui)
  const form = await ui.find({ key: 'entry' })
  expect(form?.props.backgroundColor).toBeUndefined()
  expect(await ui.find({ key: 'create-open' })).toBeUndefined()
  await ui.resize({ columns: 8, rows: 2, in: 'create-submit' })
  const submit = (await ui.drawn({ in: 'create-submit' })) as unknown as DrawnNode
  expect(submit.props?.backgroundColor).toBe('#2f6fed')
  expect(JSON.stringify(submit)).toContain('Create')
  expect(svgsIn(submit)).toEqual([])
  await ui.input({ key: 'new-0', text: 'blue button task', kind: 'change' })
  await submitCreate(ui)
  expect(w.fileTasks()[0]?.title).toBe('blue button task')
  await ui.unmount()
})

test('the search row holds only Create and a full-width search field with the clear mark inside it', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'q-1', title: 'find me', description: '', status: 'todo', priority: 'low', createdAt: 1 }]
  const ui = await start($, w)
  const entry = await ui.find({ key: 'entry' })
  expect(JSON.stringify(entry)).toContain('create-open')
  expect(JSON.stringify(entry)).toContain('search-box')
  const box = await ui.find({ key: 'search-box' })
  expect(box?.props).toMatchObject({ flexGrow: 1, overflow: 'hidden', borderStyle: 'single', padding: 0 })
  expect((await ui.find({ key: 'search-0' }))?.props.rows).toBe(2)
  expect(await ui.find({ key: 'search-clear' })).toBeUndefined()

  await ui.input({ key: 'search-0', text: 'find', kind: 'change' })
  const withText = JSON.stringify(await ui.find({ key: 'search-box' }))
  expect(withText).toContain('search-clear')
  expect(withText).toContain('"position":"absolute"')
  expect(JSON.stringify(await ui.find({ key: 'entry' })).split('search-clear').length - 1).toBe(withText.split('search-clear').length - 1)
  await tap(ui, 'search-clear', 1, 0, 3)
  expect(await ui.find({ key: 'search-clear' })).toBeUndefined()
  expect((await ui.find({ key: 'search-1' }))?.props.value).toBe('')
  expect((await rows(ui)).length).toBe(1)
  await ui.unmount()
})

test('at 40 columns the Create form puts the statuses on two rows so no name is cut, and a pick on the second row lands', async ($, on) => {
  const w = world(on)
  await $.session.start({ cwd: w.place.root, surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, bodyColumns: 40 } })
  await openCreate(ui)
  const picker = await ui.find({ key: 'choose-status' })
  const props = picker?.props.props as { perRow: number; options: { label: string }[] }
  expect(props.perRow).toBe(2)
  expect(picker?.props.height).toBe(2.8)
  const width = picker?.props.width as number
  expect(width / props.perRow).toBeGreaterThanOrEqual('In Progress'.length * 0.82 + 3.4)
  expect(width).toBeLessThanOrEqual(40 - 1.2 - 1.6 - 8 - 1.2)
  await ui.resize({ columns: Math.floor(width), rows: 3, in: 'choose-status' })
  await ui.pointer({ type: 'down', x: 2, y: 2, fine: { x: 2.5, y: 2.2 }, button: 'left', in: 'choose-status' })
  expect(await chosen(ui, 'status')).toBe('review')
  expect(((await ui.find({ key: 'choose-priority' }))?.props.props as { perRow: number }).perRow).toBe(3)
  await ui.unmount()
})

test('creating a task that a group filter would hide clears that filter, while a status change into the group keeps it', async ($, on) => {
  const w = world(on)
  seedInOrder(w, [
    { id: 'c-1', title: 'crash', description: '', status: 'todo', priority: 'high', type: 'bug', createdAt: 3 },
    { id: 'c-2', title: 'export', description: '', status: 'todo', priority: 'low', type: 'feature', createdAt: 2 },
    { id: 'c-3', title: 'busy', description: '', status: 'ongoing', priority: 'low', type: 'feature', createdAt: 1 },
  ])
  const ui = await start($, w)
  await pressGroupChip(ui, 'todo', 'Bug')
  expect(await groupTitles(ui, 'ToDo')).toEqual(['crash'])
  await click(ui, 'c-3', AT.status)
  await pick(ui, 'c-3', 'status', 0)
  expect(w.fileTasks().find(task => task.id === 'c-3')?.status).toBe('todo')
  expect(await groupTitles(ui, 'ToDo')).toEqual(['crash'])
  expect((await groupOf(ui, 'todo'))?.count).toBe(3)

  await newTask(ui, 'brand new feature')
  expect(await groupTitles(ui, 'ToDo')).toEqual(['brand new feature', 'busy', 'crash', 'export'])
  await ui.unmount()
})
