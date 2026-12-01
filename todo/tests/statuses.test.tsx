import { expect, test } from 'claude-code/testing'

import {
  ALPHA_FILE,
  AT,
  callTool,
  CHIP_X,
  click,
  DEFAULT_LIST,
  drawnInput,
  fieldKey,
  groupKeys,
  groupOf,
  groupTitles,
  menuOf,
  newTask,
  openCreate,
  openSettings,
  otherSession,
  pick,
  pressChip,
  rowOf,
  rowProps,
  start,
  STATUS_INDEX,
  storedStatuses,
  tap,
  typeSteps,
  withStatuses,
  world,
} from './helpers'

test('a fresh install gets ToDo, In Progress, Review and Done, stored once, and every group follows that order', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = DEFAULT_LIST.map((one, index) => ({ id: `d-${index}`, title: `in ${one.id}`, description: '', status: one.id, priority: 'low', createdAt: index }))
  w.db['collapsed:/work/alpha'] = []
  const ui = await start($, w)
  expect(storedStatuses(w)).toEqual([['todo', 'ToDo', 'blue'], ['ongoing', 'In Progress', 'yellow'], ['review', 'Review', 'purple'], ['finished', 'Done', 'green']])
  expect(await groupKeys(ui)).toEqual(['group-todo', 'group-ongoing', 'group-review', 'group-finished'])
  expect((await groupOf(ui, 'review'))?.label).toBe('Review')
  const widths = new Set((await ui.findAll({ type: 'Client' })).filter(one => (one.key ?? '').startsWith('group-')).map(one => (one.props.props as { labelWidth: number }).labelWidth))
  expect(widths.size).toBe(1)
  await click(ui, 'd-0', AT.status)
  const options = ((await menuOf(ui, 'd-0', 'status'))?.props.props as { options: { value: string }[] }).options
  expect(options.map(one => one.value)).toEqual(['todo', 'ongoing', 'review', 'finished'])
  await pick(ui, 'd-0', 'status', STATUS_INDEX.review)
  expect(w.fileTasks().find(task => task.id === 'd-0')?.status).toBe('review')
  await openCreate(ui)
  expect(((await ui.find({ key: 'choose-status' }))?.props.props as { options: { label: string }[] }).options.map(one => one.label)).toEqual(['ToDo', 'In Progress', 'Review', 'Done'])
  await ui.unmount()
})

test('an existing install keeps its colors, gets the new names and Review, and no task file is written', async ($, on) => {
  const w = world(on)
  w.db.settings = { title: 'medium', description: 'small', status: 'small', colors: { todo: 'red', ongoing: 'teal', finished: 'gray' }, showIds: true }
  w.writeFile(ALPHA_FILE, {
    version: 4,
    nextNumber: 3,
    project: { id: '/work/alpha', name: 'alpha', root: '/work/alpha', key: 'alpha' },
    tasks: [
      { id: 'o-1', title: 'busy', description: '', status: 'ongoing', priority: 'low', createdAt: 1, number: 1 },
      { id: 'o-2', title: 'done', description: '', status: 'finished', priority: 'low', createdAt: 2, number: 2, statusBeforeFinish: 'ongoing' },
    ],
    collapsed: [],
  })
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE, key: 'alpha' }]
  w.db.projectsSeeded = true
  const before = { ...w.files[ALPHA_FILE] }
  const ui = await start($, w)
  expect(storedStatuses(w)).toEqual([['todo', 'ToDo', 'red'], ['ongoing', 'In Progress', 'teal'], ['review', 'Review', 'purple'], ['finished', 'Done', 'gray']])
  expect(w.db.settings).toMatchObject({ title: 'medium', colors: { todo: 'red', ongoing: 'teal', review: 'purple', finished: 'gray' } })
  expect((await rowOf(ui, /busy/))?.props.statusText).toBe('In Progress')
  expect((await groupOf(ui, 'finished'))?.label).toBe('Done')
  await w.clock.advance(4000)
  expect(w.files[ALPHA_FILE]).toEqual(before)
  await ui.unmount()
})

test('Settings adds a status before Done with a free color, renames one, and removes one after a confirmation that counts its tasks', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'v-1', title: 'in review', description: '', status: 'review', priority: 'low', createdAt: 2 },
    { id: 'v-2', title: 'also review', description: '', status: 'review', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  await openSettings(ui)
  await ui.input({ key: await fieldKey(ui, /^status-name-new-\d+$/), text: '  QA  check ' })
  expect(storedStatuses(w).map(one => one[0])).toEqual(['todo', 'ongoing', 'review', 'qa-check', 'finished'])
  expect(storedStatuses(w)[3]).toEqual(['qa-check', 'QA check', 'gray'])
  await ui.input({ key: await fieldKey(ui, /^status-name-new-\d+$/), text: 'review' })
  expect(storedStatuses(w).length).toBe(5)
  expect(await ui.find({ type: 'Text', text: /already exists/ })).toBeDefined()
  await ui.input({ key: await fieldKey(ui, /^status-name-new-\d+$/), text: '   ' })
  expect(storedStatuses(w).length).toBe(5)

  const reviewField = await fieldKey(ui, /^status-name-review-\d+$/)
  await ui.input({ key: reviewField, text: 'Checking', kind: 'change' })
  expect(await ui.find({ key: 'status-save-review' })).toBeDefined()
  await pressChip(ui, 'status-save-review')
  expect(storedStatuses(w)[2]).toEqual(['review', 'Checking', 'purple'])
  await ui.input({ key: await fieldKey(ui, /^status-name-review-\d+$/), text: '' })
  expect(storedStatuses(w)[2]?.[1]).toBe('Checking')

  await tap(ui, 'color-qa-check', 13, 0, 21)
  expect(storedStatuses(w)[3]?.[2]).toBe('red')

  await pressChip(ui, 'status-remove-review')
  expect(await ui.find({ type: 'Text', text: /^2 tasks in "alpha" use it\. No task is changed or deleted/ })).toBeDefined()
  await pressChip(ui, 'status-remove-confirm-review')
  expect(storedStatuses(w).map(one => one[0])).toEqual(['todo', 'ongoing', 'qa-check', 'finished'])
  expect(w.fileTasks().map(task => task.status)).toEqual(['review', 'review'])
  await ui.unmount()
})

test('ToDo and Done can be renamed and recolored but never removed', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await openSettings(ui)
  expect(await ui.find({ key: 'status-remove-todo' })).toBeUndefined()
  expect(await ui.find({ key: 'status-remove-finished' })).toBeUndefined()
  expect(await ui.find({ key: 'status-remove-ongoing' })).toBeDefined()
  await ui.post({ solid: 'askStatusRemove', value: 'finished' }, { in: 'section-statuses' })
  await ui.post({ solid: 'confirmStatusRemove', value: 'finished' }, { in: 'section-statuses' })
  await ui.post({ solid: 'askStatusRemove', value: 'todo' }, { in: 'section-statuses' })
  await ui.post({ solid: 'confirmStatusRemove', value: 'todo' }, { in: 'section-statuses' })
  expect(storedStatuses(w).map(one => one[0])).toEqual(['todo', 'ongoing', 'review', 'finished'])
  await ui.input({ key: await fieldKey(ui, /^status-name-todo-\d+$/), text: 'Backlog' })
  await tap(ui, 'color-finished', 16, 0, 21)
  expect(storedStatuses(w)[0]).toEqual(['todo', 'Backlog', 'blue'])
  expect(storedStatuses(w)[3]).toEqual(['finished', 'Done', 'purple'])
  await ui.unmount()
})

test('a task whose status is not in the list shows in the first group, behaves as it, and keeps its stored value when saved', async ($, on) => {
  const w = world(on)
  w.writeFile(ALPHA_FILE, {
    version: 4,
    nextNumber: 3,
    project: { id: '/work/alpha', name: 'alpha', root: '/work/alpha', key: 'alpha' },
    tasks: [
      { id: 'u-1', title: 'from elsewhere', description: '', status: 'blocked', priority: 'low', createdAt: 1, number: 1 },
      { id: 'u-2', title: 'plain', description: '', status: 'todo', priority: 'low', createdAt: 2, number: 2 },
    ],
    collapsed: [],
  })
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE, key: 'alpha' }]
  w.db.projectsSeeded = true
  const ui = await start($, w)
  expect(await groupTitles(ui, 'ToDo')).toEqual(['from elsewhere', 'plain'])
  expect((await groupOf(ui, 'todo'))?.count).toBe(2)
  await newTask(ui, 'fresh')
  expect(w.fileTasks().find(task => task.id === 'u-1')?.status).toBe('blocked')
  expect((await callTool($, 'todo_tasks')).result).toMatchObject({ tasks: expect.arrayContaining([expect.objectContaining({ id: 'u-1', status: 'blocked', statusName: 'ToDo' })]) })
  await click(ui, 'u-1', AT.status)
  await pick(ui, 'u-1', 'status', STATUS_INDEX.ongoing)
  expect(w.fileTasks().find(task => task.id === 'u-1')?.status).toBe('ongoing')
  await ui.unmount()
})

test('done behaviour follows the finished status under any name', async ($, on) => {
  const w = world(on)
  withStatuses(w, [{ id: 'todo', name: 'Open', color: 'blue' }, { id: 'finished', name: 'Shipped', color: 'teal' }])
  w.db['project:/work/alpha'] = [
    { id: 'p-1', title: 'parent', description: '', status: 'todo', priority: 'low', createdAt: 1 },
    { id: 'k-1', title: 'kid', description: '', status: 'todo', priority: 'low', createdAt: 2, parentId: 'p-1' },
  ]
  const ui = await start($, w)
  expect((await rowProps(ui, 'p-1')).subtasks).toMatchObject({ done: 0, total: 1 })
  await click(ui, 'p-1', CHIP_X)
  await click(ui, 'k-1', AT.done)
  expect((await rowProps(ui, 'p-1')).subtasks).toMatchObject({ done: 1, total: 1 })
  expect(((await ui.find({ key: 'row-k-1' }))?.props.props as { isFinished: boolean; status: { label: string } })).toMatchObject({ isFinished: true, status: { label: 'Shipped' } })
  await click(ui, 'p-1', AT.done)
  expect(await groupOf(ui, 'finished')).toMatchObject({ label: 'Shipped', isFolded: true })
  expect(w.fileTasks().find(task => task.id === 'p-1')).toMatchObject({ status: 'finished', statusBeforeFinish: 'todo' })
  await ui.unmount()
})

test('a status added by another session reaches the tools at once and the pane after a sync tick', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'a-1', title: 'one', description: '', status: 'todo', priority: 'low', createdAt: 1 }]
  const ui = await start($, w)
  otherSession(w, stored => {
    stored.statuses = [...stored.statuses.slice(0, 3), { id: 'qa', name: 'QA', color: 'teal' }, ...stored.statuses.slice(3)]
  })
  expect((await callTool($, 'todo_update', { taskId: 'a-1', status: 'qa' })).result).toMatchObject({ task: { status: 'qa', statusName: 'QA' } })
  await w.clock.advance(2000)
  expect((await groupOf(ui, 'qa'))?.label).toBe('QA')
  await click(ui, 'a-1', AT.status)
  expect(((await menuOf(ui, 'a-1', 'status'))?.props.props as { options: { value: string }[] }).options.map(one => one.value)).toEqual(['todo', 'ongoing', 'review', 'qa', 'finished'])
  await ui.unmount()
})

test('typing fast in a status name keeps its key and drawn value while the typed text is what Save stores, and Add status is empty again after adding', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await openSettings(ui)
  const before = await drawnInput(ui, /^status-name-review-\d+$/)
  expect(before.value).toBe('Review')
  expect(await typeSteps(ui, /^status-name-review-\d+$/, ['Re', 'Rev', 'Revi'])).toEqual([before, before, before])
  await pressChip(ui, 'status-save-review')
  expect(storedStatuses(w)[2]?.[1]).toBe('Revi')
  const renamed = await drawnInput(ui, /^status-name-review-\d+$/)
  expect(renamed.value).toBe('Revi')
  expect(renamed.key).not.toBe(before.key)

  const empty = await drawnInput(ui, /^status-name-new-\d+$/)
  expect(await typeSteps(ui, /^status-name-new-\d+$/, ['Q', 'QA', 'QA c'])).toEqual([empty, empty, empty])
  await pressChip(ui, 'status-add')
  expect(storedStatuses(w).map(one => one[1])).toContain('QA c')
  const after = await drawnInput(ui, /^status-name-new-\d+$/)
  expect(after.value).toBe('')
  expect(after.key).not.toBe(empty.key)
  await ui.unmount()
})
