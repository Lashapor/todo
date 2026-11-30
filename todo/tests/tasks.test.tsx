import { expect, test } from 'claude-code/testing'

import { dayText, daysInMonth, firstWeekdayOf, isDay, localDayOf, monthGrid, monthTitle, nextMonth, parseDay, previousMonth } from '../hooks/tasks/dates'
import { dayBuckets, formatDate, meetingDayOf } from '../hooks/tasks/model'
import type { Task } from '../types'

import {
  ALPHA_FILE,
  AT,
  calendarOf,
  CHIP_X,
  click,
  dateChipOf,
  familySeed,
  groupOf,
  noon,
  pickDay,
  pressChip,
  rowOf,
  rowProps,
  rows,
  seedInOrder,
  seedThree,
  start,
  submitCreate,
  tap,
  toggleCalendar,
  toggleGroup,
  world,
} from './helpers'
import type { DrawnNode } from './helpers'

test('folding a group closes the opened tasks in it', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'z-1', title: 'open me', description: 'text', status: 'todo', priority: 'high', createdAt: 2 },
    { id: 'z-2', title: 'other', description: '', status: 'ongoing', priority: 'low', createdAt: 1 },
  ]
  w.db['collapsed:/work/alpha'] = []
  const ui = await start($, w)
  await click(ui, 'z-1', AT.title)
  expect(await ui.find({ key: 'opened-z-1' })).toBeDefined()
  await toggleGroup(ui, 'todo')
  await toggleGroup(ui, 'todo')
  expect(await ui.find({ key: 'row-z-1' })).toBeDefined()
  expect(await ui.find({ key: 'opened-z-1' })).toBeUndefined()
  expect(await ui.find({ key: 'opened-z-2' })).toBeUndefined()
  await ui.unmount()
})

test('deleting selected tasks asks first, Cancel keeps them, and Delete removes them all', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'x-1', title: 'gone one', description: '', status: 'todo', priority: 'medium', createdAt: 3 },
    { id: 'x-2', title: 'gone two', description: '', status: 'ongoing', priority: 'medium', createdAt: 2 },
    { id: 'x-3', title: 'stays', description: '', status: 'todo', priority: 'medium', createdAt: 1 },
  ]
  const ui = await start($, w)
  await click(ui, 'x-1', AT.select)
  await click(ui, 'x-2', AT.select)
  await tap(ui, 'bulk-delete', 1, 0, 4)
  expect(await ui.find({ type: 'Text', text: /Delete 2 selected tasks\?/ })).toBeDefined()
  expect(((await ui.find({ key: 'task-delete-confirm' }))?.props.props as { label: string }).label).toBe('Delete 2 tasks')
  expect((await rows(ui)).length).toBe(3)

  await ui.press({ key: 'task-delete-cancel' })
  expect(await ui.find({ key: 'task-delete-confirm' })).toBeUndefined()
  expect((await rows(ui)).length).toBe(3)

  await tap(ui, 'bulk-delete', 1, 0, 4)
  await pressChip(ui, 'task-delete-confirm')
  expect((await rows(ui)).map(row => row.props.title)).toEqual(['stays'])
  expect(w.fileTasks().map(task => task.title)).toEqual(['stays'])
  expect(await ui.find({ key: 'bulk-delete' })).toBeUndefined()
  expect(w.toasts).toContain('2 tasks deleted')
  await ui.unmount()
})

test('deleting one task asks first and Cancel keeps it', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'one-1', title: 'keep me maybe', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await click(ui, 'one-1', AT.title)
  await tap(ui, 'delete-one-1', 1, 0, 4)
  expect(await ui.find({ type: 'Text', text: /Delete "keep me maybe"\?/ })).toBeDefined()
  expect(((await ui.find({ key: 'task-delete-confirm' }))?.props.props as { label: string }).label).toBe('Delete task')
  await ui.press({ key: 'task-delete-cancel' })
  expect(await rowOf(ui, /keep me maybe/)).toBeDefined()
  expect(w.fileTasks().map(task => task.title)).toEqual(['keep me maybe'])
  await ui.unmount()
})

test('a surface without Client regions deletes selected tasks after the same confirmation', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'v-1', title: 'plain pick', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w, 'vscode')
  await ui.press({ key: 'select-v-1' })
  await ui.press({ key: 'bulk-delete' })
  expect(await ui.find({ key: 'open-v-1' })).toBeDefined()
  await pressChip(ui, 'task-delete-confirm')
  expect(await ui.find({ key: 'open-v-1' })).toBeUndefined()
  await ui.unmount()
})

test('the delete confirm button is drawn red like the delete icon', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'red-1', title: 'red check', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await click(ui, 'red-1', AT.title)
  await tap(ui, 'delete-red-1', 1, 0, 4)
  expect((await ui.find({ key: 'task-delete-confirm' }))?.type).toBe('Client')
  await ui.resize({ columns: 14, rows: 2, in: 'task-delete-confirm' })
  const drawn = (await ui.drawn({ in: 'task-delete-confirm' })) as unknown as DrawnNode
  expect(drawn.props?.backgroundColor).toBe('#e2584a')
  expect(JSON.stringify(drawn)).toContain('Delete task')
  expect(JSON.stringify(drawn)).toContain('"color":"#ffffff"')
  await ui.unmount()
})

test('search filters every group live by title and description, ignores folding, and can be cleared', async ($, on) => {
  const w = world(on)
  seedThree(w)
  w.db['collapsed:/work/alpha'] = ['finished']
  const ui = await start($, w)
  expect(await rowOf(ui, /gamma three/)).toBeUndefined()

  await ui.input({ key: 'search-0', text: 'GAMMA', kind: 'change' })
  expect((await rows(ui)).map(row => row.props.title).sort()).toEqual(['beta two', 'gamma three'])
  expect(await ui.find({ key: 'group-todo' })).toBeUndefined()
  expect((await groupOf(ui, 'ongoing'))?.count).toBe(1)
  expect((await groupOf(ui, 'finished'))).toMatchObject({ count: 1, isFolded: false })
  expect(((await ui.find({ key: 'row-c-2' }))?.props.props as { canDrag: boolean }).canDrag).toBe(false)
  expect(await ui.find({ key: 'search-clear' })).toBeDefined()

  await ui.input({ key: 'search-0', text: 'nothing like this', kind: 'change' })
  expect(await rows(ui)).toEqual([])
  expect(await ui.find({ type: 'Text', text: /No tasks match/ })).toBeDefined()

  await tap(ui, 'search-clear', 1, 0, 3)
  expect(await ui.find({ key: 'search-clear' })).toBeUndefined()
  expect((await ui.find({ key: 'search-1' }))?.props.value).toBe('')
  expect((await rows(ui)).length).toBe(2)
  expect(((await ui.find({ key: 'row-c-2' }))?.props.props as { canDrag: boolean }).canDrag).toBe(true)
  expect(w.db.searchText).toBeUndefined()
  await ui.unmount()
})

test('a parent shows a done/total chip, its subtasks are hidden until the chip is clicked, and orphans show as tasks', async ($, on) => {
  const w = world(on)
  familySeed(w)
  const ui = await start($, w)
  expect((await rowProps(ui, 'p-1')).subtasks).toEqual({ done: 1, total: 2, isOpen: false })
  expect((await rowProps(ui, 'p-2')).subtasks).toBeNull()
  expect(await ui.find({ key: 'row-s-1' })).toBeUndefined()
  expect(await ui.find({ key: 'row-o-1' })).toBeDefined()
  expect((await groupOf(ui, 'todo'))?.count).toBe(2)
  expect((await groupOf(ui, 'finished'))?.count).toBe(0)

  await click(ui, 'p-1', CHIP_X)
  expect((await rowProps(ui, 'p-1')).subtasks?.isOpen).toBe(true)
  expect((await rowProps(ui, 's-1')).indent).toBe(true)
  expect((await rowProps(ui, 's-2')).indent).toBe(true)
  expect(await ui.find({ key: 'description-p-1' })).toBeUndefined()
  const order = (await rows(ui)).map(row => row.props.id).reverse()
  expect(order.slice(0, 4)).toEqual(['p-1', 's-2', 's-1', 'p-2'])

  await click(ui, 's-2', AT.done)
  expect(w.fileTasks().find(task => task.id === 's-2')?.status).toBe('finished')
  expect(await ui.find({ key: 'row-s-2' })).toBeDefined()
  await click(ui, 'p-1', AT.done)
  expect(w.fileTasks().filter(task => task.parentId === 'p-1').map(task => task.status)).toEqual(['finished', 'finished'])
  expect(w.fileTasks().find(task => task.id === 'p-1')?.status).toBe('finished')

  await click(ui, 'p-2', CHIP_X)
  expect(await ui.find({ key: 'description-p-2' })).toBeDefined()
  await ui.unmount()
})

test('the + Subtask chip opens the create form for that parent, and a subtask cannot have subtasks', async ($, on) => {
  const w = world(on)
  familySeed(w)
  const ui = await start($, w)
  await click(ui, 'p-2', AT.title)
  await tap(ui, 'subtask-add-p-2', 1, 0, 8)
  expect(await ui.find({ type: 'Text', text: 'Subtask of: second parent' })).toBeDefined()
  await ui.input({ key: 'new-0', text: 'new child', kind: 'change' })
  await submitCreate(ui)
  const created = w.fileTasks().find(task => task.title === 'new child')
  expect(created?.parentId).toBe('p-2')
  expect((await rowProps(ui, 'p-2')).subtasks).toMatchObject({ done: 0, total: 1 })

  await click(ui, 'p-1', CHIP_X)
  await click(ui, 's-2', AT.title)
  expect(await ui.find({ key: 'subtask-add-s-2' })).toBeUndefined()
  expect(await ui.find({ key: 'type-chip-s-2' })).toBeDefined()
  await ui.unmount()
})

test('deleting a parent deletes its subtasks and the confirmation says how many', async ($, on) => {
  const w = world(on)
  familySeed(w)
  const ui = await start($, w)
  await click(ui, 'p-1', AT.title)
  await tap(ui, 'delete-p-1', 1, 0, 4)
  expect(await ui.find({ type: 'Text', text: 'Delete "parent one" and 2 subtasks?' })).toBeDefined()
  await pressChip(ui, 'task-delete-confirm')
  expect(w.fileTasks().map(task => task.id)).toEqual(['p-2', 'o-1'])
  await ui.unmount()
})

test('search shows a matching subtask under its parent, expanded', async ($, on) => {
  const w = world(on)
  familySeed(w)
  const ui = await start($, w)
  await ui.input({ key: 'search-0', text: 'needle', kind: 'change' })
  expect((await rows(ui)).map(row => row.props.id).sort()).toEqual(['p-1', 's-1'])
  expect((await rowProps(ui, 'p-1')).subtasks?.isOpen).toBe(true)
  expect((await groupOf(ui, 'todo'))?.count).toBe(1)
  await ui.unmount()
})

test('the + Subtask chip sits under the description in read and edit mode, not in the actions row', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'u-1', title: 'parent', description: 'some notes', status: 'todo', priority: 'low', createdAt: 2 },
    { id: 'u-2', title: 'empty', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  const order = async (id: string, body: string) => {
    const text = JSON.stringify(await ui.find({ key: `opened-${id}` }))
    return { chat: text.indexOf(`send-new-${id}`), body: text.indexOf(body), chip: text.indexOf(`subtask-add-${id}`) }
  }
  await click(ui, 'u-1', AT.title)
  const read = await order('u-1', 'notes-body-u-1')
  expect(read.chip).toBeGreaterThan(read.body)
  expect(read.body).toBeGreaterThan(read.chat)
  await tap(ui, 'edit-u-1', 1, 0, 8)
  const edit = await order('u-1', '"key":"description-u-1"')
  expect(edit.chip).toBeGreaterThan(edit.body)
  expect(edit.body).toBeGreaterThan(edit.chat)

  await click(ui, 'u-2', AT.title)
  const empty = await order('u-2', '"key":"description-u-2"')
  expect(empty.chip).toBeGreaterThan(empty.body)
  await ui.unmount()
})

test('the date module counts month lengths with leap years, starts weeks on Monday, steps months across a year end, and parses and formats days', () => {
  expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(month => daysInMonth(2026, month))).toEqual([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])
  expect([daysInMonth(2024, 2), daysInMonth(2000, 2), daysInMonth(1900, 2), daysInMonth(2023, 2)]).toEqual([29, 29, 28, 28])
  expect([firstWeekdayOf(2024, 1), firstWeekdayOf(2025, 3), firstWeekdayOf(2026, 2), firstWeekdayOf(2026, 11)]).toEqual([0, 5, 6, 6])
  for (let month = 1; month <= 12; month += 1) expect(firstWeekdayOf(2027, month)).toBe((new Date(2027, month - 1, 1, 12).getDay() + 6) % 7)
  expect([previousMonth('2026-01'), nextMonth('2025-12'), nextMonth('2026-11'), previousMonth('2026-03')]).toEqual(['2025-12', '2026-01', '2026-12', '2026-02'])
  expect(parseDay('2024-02-29')).toEqual({ year: 2024, month: 2, date: 29 })
  expect([parseDay('2023-02-29'), parseDay('2026-02-30'), parseDay('2026-13-01'), parseDay('2026-1-5'), parseDay('2026-03-04T10:00'), parseDay(20260304), parseDay(undefined)]).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined])
  expect([isDay('2026-03-04'), isDay('2026-00-04')]).toEqual([true, false])
  expect(dayText({ year: 2026, month: 3, date: 4 })).toBe('2026-03-04')
  expect(localDayOf(noon(2026, 3, 4))).toBe('2026-03-04')
  expect([formatDate('2026-03-04'), formatDate(noon(2026, 12, 31))]).toEqual(['Mar 4, 2026', 'Dec 31, 2026'])
  expect(monthTitle('2026-11')).toBe('November 2026')
  const grid = monthGrid('2026-11')
  expect(grid).toHaveLength(42)
  expect([grid[0], grid[6], grid[35], grid[41]].map(parts => (parts === undefined ? '' : dayText(parts)))).toEqual(['2026-10-26', '2026-11-01', '2026-11-30', '2026-12-06'])
})

test('the meeting day is the stored date when it is a valid day, else the creation day, and buckets run newest day first in the given order', () => {
  const task = (id: string, createdAt: number, meetingDate?: unknown) => ({ id, title: id, description: '', status: 'finished', priority: 'low', type: 'feature', createdAt, ...(meetingDate === undefined ? {} : { meetingDate }) }) as Task
  expect(meetingDayOf(task('a', noon(2026, 3, 4)))).toBe('2026-03-04')
  expect(meetingDayOf(task('b', noon(2026, 3, 4), '2026-03-09'))).toBe('2026-03-09')
  expect(meetingDayOf(task('c', noon(2026, 3, 4), '2026-02-30'))).toBe('2026-03-04')
  expect(meetingDayOf(task('d', noon(2026, 3, 4), 17))).toBe('2026-03-04')
  const buckets = dayBuckets([task('one', noon(2026, 3, 4)), task('two', noon(2026, 3, 1), '2026-03-06'), task('three', noon(2026, 3, 6)), task('four', noon(2026, 3, 5), '2026-03-04')])
  expect(buckets.map(bucket => [bucket.day, bucket.tasks.map(one => one.id)])).toEqual([
    ['2026-03-06', ['two', 'three']],
    ['2026-03-04', ['one', 'four']],
  ])
})

test('a task shows its creation day as the meeting date until a day is picked, which is stored as YYYY-MM-DD and leaves createdAt, id and number alone, also after a reload', async ($, on) => {
  const w = world(on)
  await w.clock.set(noon(2026, 3, 20))
  const createdAt = noon(2026, 3, 4)
  seedInOrder(w, [{ id: 'm-1', title: 'weekly sync', description: 'agenda', status: 'todo', priority: 'high', createdAt }])
  const ui = await start($, w)
  await click(ui, 'm-1', AT.title)
  expect((await dateChipOf(ui, 'm-1'))?.label).toBe('Mar 4, 2026')
  const before = JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { tasks: Record<string, unknown>[] }
  expect(before.tasks[0]?.meetingDate).toBeUndefined()

  await toggleCalendar(ui, 'm-1')
  await pickDay(ui, 'm-1', '2026-03-12')
  const saved = (JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { tasks: Record<string, unknown>[] }).tasks[0]
  expect(saved).toMatchObject({ id: 'm-1', createdAt, number: 1, meetingDate: '2026-03-12' })
  expect(saved?.updatedAt).toBe(noon(2026, 3, 20))
  expect((w.db['project:/work/alpha'] as Record<string, unknown>[])[0]?.meetingDate).toBe('2026-03-12')
  expect((await dateChipOf(ui, 'm-1'))?.label).toBe('Mar 12, 2026')
  expect(await calendarOf(ui, 'm-1')).toBeUndefined()
  await ui.unmount()

  const again = await start($, w)
  await click(again, 'm-1', AT.title)
  expect((await dateChipOf(again, 'm-1'))?.label).toBe('Mar 12, 2026')
  expect((await rowOf(again, /weekly sync/))?.props.id).toBe('m-1')
  await again.unmount()
})

test('a subtask has its own meeting date and the same picker in its opened card', async ($, on) => {
  const w = world(on)
  await w.clock.set(noon(2026, 3, 20))
  seedInOrder(w, [
    { id: 'p-1', title: 'planning', description: 'x', status: 'todo', priority: 'high', createdAt: noon(2026, 3, 2) },
    { id: 'k-1', title: 'follow up', description: 'y', status: 'todo', priority: 'low', createdAt: noon(2026, 3, 3), parentId: 'p-1' },
  ])
  const ui = await start($, w)
  await click(ui, 'p-1', CHIP_X)
  await click(ui, 'k-1', AT.title)
  expect((await dateChipOf(ui, 'k-1'))?.label).toBe('Mar 3, 2026')
  await toggleCalendar(ui, 'k-1')
  await pickDay(ui, 'k-1', '2026-03-18')
  expect(w.fileTasks().find(task => task.id === 'k-1')).toMatchObject({ parentId: 'p-1', meetingDate: '2026-03-18' })
  expect((w.fileTasks().find(task => task.id === 'p-1') as Record<string, unknown> | undefined)?.meetingDate).toBeUndefined()
  await ui.unmount()
})
