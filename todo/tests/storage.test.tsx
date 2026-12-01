import { expect, test } from 'claude-code/testing'

import { FILE_VERSION, fileTextOf, parseFile } from '../hooks/storage/file-format'

import {
  ALPHA_FILE,
  AT,
  callTool,
  CHIP_X,
  CHAT_A,
  chatOf,
  click,
  dateChipOf,
  fileOf,
  groupTitles,
  HOME,
  newTask,
  noon,
  openDoneDay,
  openSettings,
  pressChip,
  rowOf,
  rows,
  start,
  submitCreate,
  tap,
  toggleGroup,
  world,
  cardKey,
} from './helpers'
import type { Entry } from './helpers'

test('another chat writing the project file shows up within two seconds', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  expect(await ui.find({ type: 'Text', text: /No tasks yet/ })).toBeDefined()

  w.writeFile(ALPHA_FILE, {
    version: 1,
    project: { id: '/work/alpha', name: 'alpha', root: '/work/alpha' },
    tasks: [{ id: 'other-1', title: 'from another chat', description: '', status: 'todo', priority: 'low', type: 'bug', createdAt: 1 }],
    collapsed: ['finished'],
  })
  await w.clock.advance(2000)
  expect((await rowOf(ui, /from another chat/))?.props.priorityText).toBe('Low')

  w.place.root = '/work/beta'
  await w.clock.advance(2000)
  expect(await ui.find({ type: 'Text', text: /No tasks yet/ })).toBeDefined()
  expect(w.files[`${HOME}/ToDo/beta.json`]).toBeUndefined()
  await ui.unmount()
})

test('a v0.2 task loads, its file is created from the store, and unchecking with no saved status goes to ToDo', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'old-1', title: 'old finished', description: 'kept', status: 'finished', priority: 'high', createdAt: 5 },
    { id: 'old-2', title: 'old ongoing', description: '', status: 'ongoing', priority: 'low', createdAt: 6 },
  ]
  openDoneDay(w, 5)
  const ui = await start($, w)
  expect(await rowOf(ui, /old ongoing/)).toBeDefined()
  expect(await rowOf(ui, /old finished/)).toBeUndefined()
  const file = JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { version: number; project: { root: string }; tasks: { id: string; type: string }[] }
  expect(file.version).toBe(5)
  expect(file.project.root).toBe('/work/alpha')
  expect(file.tasks.map(task => task.id)).toEqual(['old-1', 'old-2'])
  expect(file.tasks[0]?.type).toBe('feature')
  expect(w.files[ALPHA_FILE]?.text).toContain('\n  "version": 5')

  await toggleGroup(ui, 'finished')
  await click(ui, 'old-1', AT.done)
  expect((await rowOf(ui, /old finished/))?.props.statusText).toBe('ToDo')
  await ui.unmount()

  await $.session.start({ cwd: w.place.root, surface: 'desktop', isInteractive: true })
  expect(w.db['collapsed:/work/alpha']).toEqual([])
})

test('a file write failure falls back to the store and toasts once', async ($, on) => {
  const w = world(on)
  w.failingWrites.add(ALPHA_FILE)
  const ui = await start($, w)
  await newTask(ui, 'kept anyway')
  await newTask(ui, 'kept too')
  expect(w.files[ALPHA_FILE]).toBeUndefined()
  expect((w.db['project:/work/alpha'] as { title: string }[]).map(task => task.title)).toEqual(['kept too', 'kept anyway'])
  expect((await rows(ui)).length).toBe(2)
  expect(w.toasts.filter(text => text.includes(ALPHA_FILE)).length).toBe(1)

  w.db['project:/work/alpha'] = [{ id: 'x-1', title: 'from another chat', description: '', status: 'todo', priority: 'low', createdAt: 1 }]
  await w.clock.advance(2000)
  expect(await rowOf(ui, /from another chat/)).toBeDefined()
  await ui.unmount()
})

test('a version 1 file is migrated once to version 2 in the old order, and a new task lands on top', async ($, on) => {
  const w = world(on)
  w.writeFile(ALPHA_FILE, {
    version: 1,
    project: { id: '/work/alpha', name: 'alpha', root: '/work/alpha' },
    tasks: [
      { id: 'm-1', title: 'old low', description: '', status: 'todo', priority: 'low', createdAt: 5 },
      { id: 'm-2', title: 'old high', description: '', status: 'todo', priority: 'high', createdAt: 1 },
      { id: 'm-3', title: 'newer high', description: '', status: 'todo', priority: 'high', createdAt: 4 },
    ],
    collapsed: [],
  })
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE }]
  w.db.projectsSeeded = true
  const ui = await start($, w)
  expect(await groupTitles(ui, 'ToDo')).toEqual(['newer high', 'old high', 'old low'])
  const file = JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { version: number; tasks: { id: string }[] }
  expect(file.version).toBe(5)
  expect(file.tasks.map(task => task.id)).toEqual(['m-3', 'm-2', 'm-1'])
  await newTask(ui, 'brand new')
  expect(await groupTitles(ui, 'ToDo')).toEqual(['brand new', 'newer high', 'old high', 'old low'])
  await ui.unmount()
})

test('a version 2 file keeps its order and is saved as version 3 with the parent ids', async ($, on) => {
  const w = world(on)
  w.writeFile(ALPHA_FILE, {
    version: 2,
    project: { id: '/work/alpha', name: 'alpha', root: '/work/alpha' },
    tasks: [
      { id: 'v-1', title: 'low first', description: '', status: 'todo', priority: 'low', createdAt: 1 },
      { id: 'v-2', title: 'high second', description: '', status: 'todo', priority: 'high', createdAt: 2 },
    ],
    collapsed: [],
  })
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE }]
  w.db.projectsSeeded = true
  const ui = await start($, w)
  expect(await groupTitles(ui, 'ToDo')).toEqual(['low first', 'high second'])
  await click(ui, 'v-1', AT.title)
  await tap(ui, 'subtask-add-v-1', 1, 0, 8)
  await ui.input({ key: 'new-0', text: 'kid', kind: 'change' })
  await submitCreate(ui)
  const file = JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { version: number; tasks: { title: string; parentId?: string }[] }
  expect(file.version).toBe(5)
  expect(file.tasks.find(task => task.title === 'kid')?.parentId).toBe('v-1')
  await ui.unmount()
})

test('version 3 data in a file and in the storage copy loads with every project, task and subtask, numbered oldest first', async ($, on) => {
  const w = world(on)
  w.writeFile(ALPHA_FILE, {
    version: 3,
    project: { id: '/work/alpha', name: 'alpha', root: '/work/alpha' },
    tasks: [
      { id: 'n-3', title: 'newest', description: '', status: 'todo', priority: 'low', createdAt: 30 },
      { id: 'n-1', title: 'oldest', description: '', status: 'ongoing', priority: 'high', createdAt: 10 },
      { id: 'n-2', title: 'child', description: '', status: 'finished', priority: 'low', createdAt: 20, parentId: 'n-1' },
    ],
    collapsed: [],
  })
  w.db['project:custom:side'] = [{ id: 'k-1', title: 'store only', description: '', status: 'todo', priority: 'low', createdAt: 5 }]
  w.db.projects = [
    { id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE },
    { id: 'side', name: 'Side work', root: null, file: '' },
  ]
  w.db.projectsSeeded = true
  const ui = await start($, w)
  const listed = (await callTool($, 'todo_tasks')).result as { tasks: { title: string; readableId: string; number: number; parentId: string | null }[] }
  expect(listed.tasks.map(task => [task.title, task.readableId])).toEqual([['newest', 'alpha-2'], ['oldest', 'alpha-1'], ['child', 'alpha-1.1']])
  expect(listed.tasks.find(task => task.title === 'child')?.parentId).toBe('n-1')
  const side = (await callTool($, 'todo_tasks', { project: 'Side work' })).result as { tasks: { readableId: string }[] }
  expect(side.tasks.map(task => task.readableId)).toEqual(['side-1'])
  expect((w.db.projects as { key?: string }[]).map(entry => entry.key)).toEqual(['default', 'alpha', 'side'])
  expect(fileOf(w).version).toBe(3)

  await newTask(ui, 'fresh')
  const saved = fileOf(w)
  expect(saved.version).toBe(5)
  expect(saved.nextNumber).toBe(4)
  expect(saved.tasks.map(task => [task.title, task.number])).toEqual([['fresh', 3], ['newest', 2], ['oldest', 1], ['child', undefined]])
  expect(saved.project.key).toBe('alpha')
  await ui.unmount()
})

test('a shared number goes to the later task on load, and a deleted number is never reused', async ($, on) => {
  const w = world(on)
  w.writeFile(ALPHA_FILE, {
    version: 4,
    nextNumber: 3,
    project: { id: '/work/alpha', name: 'alpha', root: '/work/alpha', key: 'alpha' },
    tasks: [
      { id: 'a', title: 'first', description: '', status: 'todo', priority: 'low', createdAt: 1, number: 2 },
      { id: 'b', title: 'second', description: '', status: 'todo', priority: 'low', createdAt: 2, number: 2 },
    ],
    collapsed: [],
  })
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE, key: 'alpha' }]
  w.db.projectsSeeded = true
  const ui = await start($, w)
  const numbers = async () => ((await callTool($, 'todo_tasks')).result as { tasks: { title: string; number: number }[] }).tasks.map(task => [task.title, task.number])
  expect(await numbers()).toEqual([['first', 2], ['second', 3]])
  await click(ui, 'b', AT.title)
  await tap(ui, 'delete-b', 1, 0, 4)
  await pressChip(ui, 'task-delete-confirm')
  await newTask(ui, 'third')
  expect(await numbers()).toEqual([['third', 4], ['first', 2]])
  await ui.unmount()
})

test('version 4 data in a file and in the storage copy, with old and unknown statuses, loads with every project, task and subtask', async ($, on) => {
  const w = world(on)
  w.writeFile(ALPHA_FILE, {
    version: 4,
    nextNumber: 4,
    project: { id: '/work/alpha', name: 'alpha', root: '/work/alpha', key: 'alpha' },
    tasks: [
      { id: 'f-1', title: 'parent', description: '', status: 'ongoing', priority: 'high', type: 'epic', createdAt: 1, number: 1 },
      { id: 'f-2', title: 'kid', description: '', status: 'finished', priority: 'low', createdAt: 2, number: 2, parentId: 'f-1', statusBeforeFinish: 'ongoing' },
      { id: 'f-3', title: 'stranger', description: '', status: 'waiting', priority: 'medium', createdAt: 3, number: 3 },
    ],
    collapsed: ['finished'],
  })
  w.db['project:custom:side'] = [
    { id: 's-1', title: 'store parent', description: '', status: 'todo', priority: 'low', createdAt: 5, number: 1 },
    { id: 's-2', title: 'store kid', description: '', status: 'ongoing', priority: 'low', createdAt: 6, number: 2, parentId: 's-1' },
  ]
  w.db['order:project:custom:side'] = 4
  w.db.projects = [
    { id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE, key: 'alpha' },
    { id: 'side', name: 'Side work', root: null, file: '', key: 'side' },
  ]
  w.db.projectsSeeded = true
  w.db.settings = { title: 'small', description: 'small', status: 'small', colors: { todo: 'blue', ongoing: 'yellow', finished: 'green' }, showIds: true }
  const ui = await start($, w)
  const tasksOf = async (project?: string) => ((await callTool($, 'todo_tasks', project === undefined ? {} : { project })).result as { tasks: { id: string; status: string; parentId: string | null }[] }).tasks
  expect((await tasksOf()).map(task => [task.id, task.status, task.parentId])).toEqual([['f-1', 'ongoing', null], ['f-2', 'finished', 'f-1'], ['f-3', 'waiting', null]])
  expect((await tasksOf('Side work')).map(task => [task.id, task.status, task.parentId])).toEqual([['s-1', 'todo', null], ['s-2', 'ongoing', 's-1']])
  await newTask(ui, 'fresh')
  expect(w.fileTasks().map(task => [task.id, task.status])).toEqual([[expect.any(String), 'todo'], ['f-1', 'ongoing'], ['f-2', 'finished'], ['f-3', 'waiting']])
  expect((w.db.projects as { id: string }[]).map(entry => entry.id)).toEqual(['default', '/work/alpha', 'side'])
  await ui.unmount()
})

test('a version 4 file whose subtasks carry project numbers keeps every task and stored field, and the subtasks get KEY-parent.sub codes in their order', async ($, on) => {
  const w = world(on)
  const stored = [
    { id: 'p-1', title: 'parent', description: 'd', status: 'todo', priority: 'high', type: 'epic', createdAt: 1, updatedAt: 9, number: 11 },
    { id: 'k-2', title: 'second kid', description: '', status: 'finished', priority: 'low', type: 'bug', createdAt: 3, number: 13, parentId: 'p-1', statusBeforeFinish: 'review' },
    { id: 'k-1', title: 'first kid', description: '', status: 'ongoing', priority: 'medium', type: 'feature', createdAt: 2, number: 12, parentId: 'p-1' },
    { id: 'o-1', title: 'other', description: '', status: 'waiting', priority: 'low', type: 'feature', createdAt: 4, number: 14 },
  ]
  w.writeFile(ALPHA_FILE, { version: 4, nextNumber: 15, project: { id: '/work/alpha', name: 'alpha', root: '/work/alpha', key: 'alpha' }, tasks: stored, collapsed: [] })
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE, key: 'alpha' }]
  w.db.projectsSeeded = true
  const ui = await start($, w)
  const listed = (await callTool($, 'todo_tasks')).result as { tasks: { id: string; readableId: string }[] }
  expect(listed.tasks.map(task => [task.id, task.readableId])).toEqual([['p-1', 'alpha-11'], ['k-2', 'alpha-11.1'], ['k-1', 'alpha-11.2'], ['o-1', 'alpha-14']])
  expect((await callTool($, 'todo_update', { taskId: 'alpha-13', priority: 'high' })).result).toMatchObject({ task: { id: 'k-2', readableId: 'alpha-11.1' } })
  expect((await callTool($, 'todo_update', { taskId: 'alpha-13', priority: 'low' })).result).toMatchObject({ task: { id: 'k-2' } })
  await newTask(ui, 'fresh')
  const saved = JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { version: number; nextNumber: number; tasks: Record<string, unknown>[] }
  expect(saved.version).toBe(5)
  expect(saved.nextNumber).toBe(16)
  for (const old of stored) {
    const now = saved.tasks.find(task => task.id === old.id)
    const { updatedAt: _, ...kept } = old
    expect(now).toMatchObject(kept)
  }
  expect(saved.tasks.find(task => task.id === 'k-2')).toMatchObject({ number: 13, subNumber: 1 })
  expect(saved.tasks.find(task => task.id === 'k-1')).toMatchObject({ number: 12, subNumber: 2 })
  expect(saved.tasks.find(task => task.id === 'p-1')).toMatchObject({ number: 11, nextSubNumber: 3 })
  expect(saved.tasks.find(task => task.title === 'fresh')).toMatchObject({ number: 15 })
  expect(saved.tasks).toHaveLength(5)
  await ui.unmount()
})

test('a new subtask takes no project number, sub numbers count per parent and are never reused, and the row, search and ID column use the code', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'p-1', title: 'parent', description: '', status: 'todo', priority: 'high', createdAt: 1 }]
  const ui = await start($, w)
  for (const title of ['kid one', 'kid two']) await callTool($, 'todo_add', { title, parentId: 'p-1' })
  const ids = async () => ((await callTool($, 'todo_tasks')).result as { tasks: { title: string; readableId: string; number: number }[] }).tasks.map(task => [task.title, task.readableId, task.number])
  expect(await ids()).toEqual([['kid two', 'alpha-1.2', 0], ['kid one', 'alpha-1.1', 0], ['parent', 'alpha-1', 1]])
  const kidTwo = fileOf(w).tasks.find(task => task.title === 'kid two')?.id ?? ''
  await tap(ui, 'row-p-1', CHIP_X)
  await click(ui, kidTwo, AT.title)
  await tap(ui, `delete-${kidTwo}`, 1, 0, 4)
  await pressChip(ui, 'task-delete-confirm')
  await callTool($, 'todo_add', { title: 'kid three', parentId: 'alpha-1' })
  expect(await ids()).toEqual([['kid three', 'alpha-1.3', 0], ['kid one', 'alpha-1.1', 0], ['parent', 'alpha-1', 1]])
  expect(fileOf(w).nextNumber).toBe(2)
  const kidRow = (await ui.find({ key: `row-${fileOf(w).tasks.find(task => task.title === 'kid three')?.id ?? ''}` }))?.props.props as { taskId: string; idWidth: number }
  expect(kidRow.taskId).toBe('alpha-1.3')
  expect(kidRow.idWidth).toBe(((await ui.find({ key: 'row-p-1' }))?.props.props as { idWidth: number }).idWidth)
  await ui.input({ key: 'search-0', text: 'ALPHA-1.3', kind: 'change' })
  expect((await rows(ui)).map(one => one.props.title)).toEqual(['kid three', 'parent'])
  await ui.unmount()
})

test('a version 5 file and storage copy from the previous version keep every project, task and subtask when an AI instruction is saved, and the file stays version 5', async ($, on) => {
  const w = world(on)
  const tasks = [
    { id: 'p-1', title: 'parent', description: 'notes', status: 'review', priority: 'high', type: 'epic', createdAt: 3, number: 4, nextSubNumber: 3 },
    { id: 's-1', title: 'child', description: '', status: 'ongoing', priority: 'low', type: 'bug', createdAt: 2, parentId: 'p-1', subNumber: 2 },
    { id: 't-1', title: 'loose', description: '', status: 'mystery', priority: 'medium', type: 'feature', createdAt: 1, number: 7 },
  ]
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE, key: 'alpha' }]
  w.db['project:/work/alpha'] = tasks
  w.writeFile(ALPHA_FILE, { version: 5, project: { id: '/work/alpha', name: 'alpha', root: '/work/alpha', key: 'alpha' }, nextNumber: 8, tasks, collapsed: [] })
  const ui = await start($, w)
  await openSettings(ui)
  await ui.input({ key: cardKey(w, 'instruction-input', '/work/alpha', '-0'), text: 'Only {ids}', kind: 'change' })
  await w.clock.advance(700)
  const file = fileOf(w) as ReturnType<typeof fileOf> & { project: { instruction?: string } }
  expect(file.version).toBe(5)
  expect(file.nextNumber).toBe(8)
  expect(file.project.instruction).toBe('Only {ids}')
  expect(file.tasks.map(task => [task.id, task.title, task.parentId])).toEqual([
    ['p-1', 'parent', undefined],
    ['s-1', 'child', 'p-1'],
    ['t-1', 'loose', undefined],
  ])
  expect(JSON.stringify(file.tasks)).toContain('"status":"mystery"')
  expect(((w.db.projects ?? []) as Entry[]).map(entry => entry.id)).toEqual(['default', '/work/alpha'])
  await ui.unmount()
})

test('a task file written by a newer version of the plugin is never rewritten: a load, a new task and a sync leave it byte for byte', async ($, on) => {
  const w = world(on)
  w.writeFile(ALPHA_FILE, {
    version: 99,
    project: { id: '/work/alpha', name: 'alpha', root: '/work/alpha', later: 'kept' },
    nextNumber: 3,
    tasks: [{ id: 'n-1', title: 'from a newer plugin', description: '', status: 'todo', priority: 'low', createdAt: 1, number: 1, later: { kept: true } }],
    collapsed: [],
    later: 'field',
  })
  const before = w.files[ALPHA_FILE]?.text
  expect(before).toContain('"version": 99')
  const ui = await start($, w)
  await newTask(ui, 'typed in the older plugin')
  await w.clock.advance(2000)
  expect(w.files[ALPHA_FILE]?.text).toBe(before)
  await ui.unmount()
})

test('a meeting date round-trips through the file text and the reader, and the file version stays 5', () => {
  const entry = { id: 'p-web', name: 'Website', root: null, file: '/work/alpha/web.json', key: 'web' }
  const tasks = [
    { id: 'w-1', title: 'kickoff', description: '', status: 'todo', priority: 'high' as const, type: 'feature' as const, createdAt: noon(2026, 3, 4), number: 1, meetingDate: '2026-03-09' },
    { id: 'w-2', title: 'plain', description: '', status: 'todo', priority: 'low' as const, type: 'bug' as const, createdAt: noon(2026, 3, 5), number: 2 },
  ]
  const text = fileTextOf(entry, { tasks, collapsed: [], nextNumber: 3 })
  expect(FILE_VERSION).toBe(5)
  expect(text).toContain('"meetingDate": "2026-03-09"')
  const parsed = parseFile(text)
  expect(parsed?.tasks).toEqual(tasks)
  expect(parsed?.tasks[1]?.meetingDate).toBeUndefined()
})

test('a task with a malformed meeting date loads as a normal task with its creation day, and saving another change keeps every task and the stored value', async ($, on) => {
  const w = world(on)
  await w.clock.set(noon(2026, 3, 20))
  w.db.projects = [{ id: 'p-web', name: 'Website', root: '/work/alpha', file: ALPHA_FILE, key: 'web' }]
  w.writeFile(ALPHA_FILE, {
    version: 5,
    project: { id: 'p-web', name: 'Website', root: '/work/alpha', key: 'web' },
    nextNumber: 4,
    tasks: [
      { id: 'b-1', title: 'bad day', description: 'x', status: 'todo', priority: 'high', type: 'feature', createdAt: noon(2026, 3, 4), number: 1, meetingDate: '2026-02-30' },
      { id: 'b-2', title: 'odd value', description: 'y', status: 'todo', priority: 'medium', type: 'feature', createdAt: noon(2026, 3, 5), number: 2, meetingDate: 17 },
      { id: 'b-3', title: 'good day', description: 'z', status: 'todo', priority: 'low', type: 'feature', createdAt: noon(2026, 3, 6), number: 3, meetingDate: '2026-03-01' },
    ],
    collapsed: [],
  })
  const ui = await start($, w)
  expect((await rows(ui)).map(row => row.props.id).reverse()).toEqual(['b-1', 'b-2', 'b-3'])
  await click(ui, 'b-1', AT.title)
  expect((await dateChipOf(ui, 'b-1'))?.label).toBe('Mar 4, 2026')
  await click(ui, 'b-2', AT.title)
  expect((await dateChipOf(ui, 'b-2'))?.label).toBe('Mar 5, 2026')
  await click(ui, 'b-3', AT.title)
  expect((await dateChipOf(ui, 'b-3'))?.label).toBe('Mar 1, 2026')

  await click(ui, 'b-3', AT.done)
  const saved = fileOf(w).tasks as unknown as Record<string, unknown>[]
  expect(saved.map(task => task.id)).toEqual(['b-3', 'b-1', 'b-2'])
  expect(saved.map(task => task.meetingDate)).toEqual(['2026-03-01', '2026-02-30', 17])
  expect(saved.map(task => task.number)).toEqual([3, 1, 2])
  expect(fileOf(w).version).toBe(5)
  await ui.unmount()
})

test('a version 5 file without day fold lists loads unchanged, Done days start folded, and the lists are written only once a day is toggled', async ($, on) => {
  const w = world(on)
  await w.clock.set(noon(2026, 3, 20))
  w.db.projects = [{ id: 'p-web', name: 'Website', root: '/work/alpha', file: ALPHA_FILE, key: 'web' }]
  w.writeFile(ALPHA_FILE, {
    version: 5,
    project: { id: 'p-web', name: 'Website', root: '/work/alpha', key: 'web' },
    nextNumber: 3,
    tasks: [
      { id: 'f-1', title: 'review', description: '', status: 'finished', priority: 'low', type: 'feature', createdAt: noon(2026, 3, 4), number: 1 },
      { id: 'f-2', title: 'draft', description: '', status: 'todo', priority: 'low', type: 'feature', createdAt: noon(2026, 3, 5), number: 2 },
    ],
    collapsed: [],
  })
  const before = w.files[ALPHA_FILE]?.text
  const ui = await start($, w)
  expect(w.files[ALPHA_FILE]?.text).toBe(before)
  expect(parseFile(before ?? '')?.dayFolds).toEqual({ folded: [], opened: [] })
  expect(await ui.find({ key: 'row-f-1' })).toBeUndefined()
  expect(await ui.find({ key: 'day-finished-2026-03-04' })).toBeDefined()
  await click(ui, 'f-2', AT.done)
  expect(fileOf(w).version).toBe(5)
  expect(w.files[ALPHA_FILE]?.text).not.toContain('Days')
  await tap(ui, 'day-finished-2026-03-04', 5, 0)
  expect((JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { openedDays?: string[] }).openedDays).toEqual(['finished@2026-03-04'])
  expect(fileOf(w).tasks.map(task => task.id)).toEqual(['f-2', 'f-1'])
  await ui.unmount()
})

test('a chat link survives a load, a change to another task and a save, in the file and the store copy, and a malformed one loads as an unlinked task', async ($, on) => {
  const w = world(on)
  w.db.projects = [{ id: 'p-web', name: 'Website', root: '/work/alpha', file: ALPHA_FILE, key: 'web' }]
  const link = { session: CHAT_A, cli: 'cli-session-1', at: 1764000000000 }
  w.writeFile(ALPHA_FILE, {
    version: 5,
    project: { id: 'p-web', name: 'Website', root: '/work/alpha', key: 'web' },
    nextNumber: 4,
    tasks: [
      { id: 'l-1', title: 'linked', description: '', status: 'todo', priority: 'high', type: 'feature', createdAt: 3, number: 1, chat: link },
      { id: 'l-2', title: 'bad link', description: '', status: 'todo', priority: 'low', type: 'feature', createdAt: 2, number: 2, chat: { session: 'local_bad id', at: 1 } },
      { id: 'l-3', title: 'plain', description: '', status: 'todo', priority: 'low', type: 'feature', createdAt: 1, number: 3 },
    ],
    collapsed: [],
  })
  const ui = await start($, w)
  expect(((await ui.find({ key: 'row-l-1' }))?.props.props as { isLinked: boolean }).isLinked).toBe(true)
  expect(((await ui.find({ key: 'row-l-2' }))?.props.props as { isLinked: boolean }).isLinked).toBe(false)
  await click(ui, 'l-3', AT.done)
  expect(chatOf(w, 'l-1')).toEqual(link)
  expect(chatOf(w, 'l-2')).toEqual({ session: 'local_bad id', at: 1 })
  expect((w.db['project:/work/alpha'] as { id: string; chat?: unknown }[]).find(task => task.id === 'l-1')?.chat).toEqual(link)
  expect(fileOf(w).tasks.map(task => task.id)).toEqual(['l-3', 'l-1', 'l-2'])
  await ui.unmount()
})
