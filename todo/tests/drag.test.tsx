import { expect, test } from 'claude-code/testing'

import type { Task } from '../types'
import { chooseDrop, dropLayout } from '../hooks/drag/layout'
import { DEFAULT_STATUSES } from '../hooks/statuses/list'
import { DAY_HEIGHT, GROUP_HEIGHT, HAIRLINE_HEIGHT, ROW_HEIGHT } from '../hooks/theme'

import {
  ALPHA_FILE,
  CENTER_BELOW_GRIP,
  AT,
  CHIP_X,
  click,
  COLUMNS,
  drag,
  dragFrom,
  dropBox,
  familySeed,
  fileOf,
  fourAcrossGroups,
  groupKeys,
  groupOf,
  groupTitles,
  headerOf,
  HOME,
  lineTop,
  listOrder,
  menuOf,
  noon,
  openDays,
  pressGroupChip,
  poll,
  rowOf,
  rows,
  seedInOrder,
  start,
  tap,
  threeInOneGroup,
  withStatuses,
  world,
} from './helpers'

test('dragging a row within its group reorders and saves; a press without movement opens it', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'r-1', title: 'first', description: '', status: 'todo', priority: 'high', createdAt: 3 },
    { id: 'r-2', title: 'second', description: '', status: 'todo', priority: 'medium', createdAt: 2 },
    { id: 'r-3', title: 'third', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  w.db['collapsed:/work/alpha'] = []
  const ui = await start($, w)
  expect(await groupTitles(ui, 'ToDo')).toEqual(['first', 'second', 'third'])

  await drag(ui, 'r-1', [1.2, 2.6, 4.25], false)
  expect(JSON.stringify(await ui.drawn({ in: 'row-r-1' }))).toContain('#2f6fed24')
  await ui.pointer({ type: 'up', x: 15, y: 4, fine: { x: 15.5, y: 4.475 }, button: 'left', in: 'row-r-1' })
  expect(await groupTitles(ui, 'ToDo')).toEqual(['second', 'third', 'first'])
  expect(w.fileTasks().map(task => task.id)).toEqual(['r-2', 'r-3', 'r-1'])
  expect(await ui.find({ key: 'description-r-1' })).toBeUndefined()

  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-r-2' })
  await ui.pointer({ type: 'down', x: 15, y: 0, fine: { x: 15.5, y: 0.5 }, button: 'left', in: 'row-r-2' })
  await ui.pointer({ type: 'move', x: 15, y: 0, fine: { x: 16, y: 0.825 }, button: 'left', in: 'row-r-2' })
  await ui.pointer({ type: 'up', x: 15, y: 0, fine: { x: 16, y: 0.825 }, button: 'left', in: 'row-r-2' })
  expect(await ui.find({ key: 'description-r-2' })).toBeDefined()
  expect(w.fileTasks().map(task => task.id)).toEqual(['r-2', 'r-3', 'r-1'])

  await drag(ui, 'r-3', [1.5, 30], true)
  expect(w.fileTasks().map(task => task.id)).toEqual(['r-2', 'r-3', 'r-1'])
  await ui.unmount()
})

test('dragging a row into another open group moves it there; a folded group takes a drop only on its header and stays folded', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'x-1', title: 'todo a', description: '', status: 'todo', priority: 'high', createdAt: 4 },
    { id: 'x-2', title: 'todo b', description: '', status: 'todo', priority: 'medium', createdAt: 3 },
    { id: 'x-3', title: 'busy c', description: '', status: 'ongoing', priority: 'low', createdAt: 2 },
    { id: 'x-4', title: 'done d', description: '', status: 'finished', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  await drag(ui, 'x-3', [-1, -3, -4.825])
  expect(await groupTitles(ui, 'ToDo')).toEqual(['busy c', 'todo a', 'todo b'])
  expect(w.fileTasks().find(task => task.id === 'x-3')).toMatchObject({ status: 'todo' })
  expect((await groupOf(ui, 'ongoing'))?.count).toBe(0)

  await drag(ui, 'x-2', [2, 4, 7])
  expect(w.fileTasks().find(task => task.id === 'x-2')).toMatchObject({ status: 'todo' })
  await drag(ui, 'x-2', [2, 4, 6])
  expect(w.fileTasks().find(task => task.id === 'x-2')).toMatchObject({ status: 'finished' })
  expect((await groupOf(ui, 'finished'))?.isFolded).toBe(true)
  expect(await groupTitles(ui, 'ToDo')).toEqual(['busy c', 'todo a'])
  await ui.unmount()
})

test('the two second sync does not undo a drag in progress', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 's-1', title: 'one', description: '', status: 'todo', priority: 'high', createdAt: 2 },
    { id: 's-2', title: 'two', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  w.db['collapsed:/work/alpha'] = []
  const ui = await start($, w)
  await drag(ui, 's-1', [1.2, 2.75], false)
  const outside = JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { tasks: unknown[] }
  w.writeFile(ALPHA_FILE, { ...outside, tasks: [...outside.tasks, { id: 's-3', title: 'from another chat', description: '', status: 'todo', priority: 'low', createdAt: 0 }] })
  await w.clock.advance(2000)
  expect(JSON.stringify(await ui.drawn({ in: 'row-s-1' }))).toContain('#2f6fed24')
  await ui.pointer({ type: 'up', x: 15, y: 2, fine: { x: 15.5, y: 2.975 }, button: 'left', in: 'row-s-1' })
  expect(w.fileTasks().map(task => task.id)).toEqual(['s-2', 's-1', 's-3'])
  await ui.unmount()
})

test('dragging a parent moves it with its subtasks, and a subtask reorders only among its siblings', async ($, on) => {
  const w = world(on)
  familySeed(w)
  const ui = await start($, w)
  await click(ui, 'p-1', CHIP_X)
  await drag(ui, 'p-1', [1.2, 2.6, 5.2])
  expect(await ui.find({ key: 'row-s-1' })).toBeDefined()
  expect(w.fileTasks().filter(task => task.parentId === undefined && task.status === 'todo').map(task => task.id)).toEqual(['p-2', 'p-1'])
  expect(w.fileTasks().filter(task => task.parentId === 'p-1').map(task => task.id)).toEqual(['s-2', 's-1'])

  await drag(ui, 's-2', [1.2, 2.5])
  expect(w.fileTasks().filter(task => task.parentId === 'p-1').map(task => task.id)).toEqual(['s-1', 's-2'])
  expect(w.fileTasks().find(task => task.id === 's-2')).toMatchObject({ status: 'todo', parentId: 'p-1' })
  await drag(ui, 's-2', [-1.2, -1.45])
  expect(w.fileTasks().filter(task => task.parentId === 'p-1').map(task => task.id)).toEqual(['s-2', 's-1'])
  await ui.unmount()
})

test('a drag can start on any zone of a row, and a release without movement still does that zone action', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'z-1', title: 'first', description: '', status: 'todo', priority: 'high', createdAt: 3 },
    { id: 'z-2', title: 'second', description: '', status: 'todo', priority: 'medium', createdAt: 2 },
    { id: 'z-3', title: 'third', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  w.db['collapsed:/work/alpha'] = []
  const ui = await start($, w)
  await dragFrom(ui, 'z-1', AT.priority, [1.2, 4.25])
  expect(w.fileTasks().map(task => task.id)).toEqual(['z-2', 'z-3', 'z-1'])
  expect(await menuOf(ui, 'z-1', 'priority')).toBeUndefined()
  await dragFrom(ui, 'z-1', AT.select, [-1.2, -1.6])
  expect(w.fileTasks().map(task => task.id)).toEqual(['z-2', 'z-1', 'z-3'])
  expect((await rowOf(ui, /first/))?.props.isSelected).toBe(false)

  await dragFrom(ui, 'z-1', AT.select, [0.6])
  expect((await rowOf(ui, /first/))?.props.isSelected).toBe(true)
  await dragFrom(ui, 'z-3', AT.priority, [])
  expect(await menuOf(ui, 'z-3', 'priority')).toBeDefined()
  await dragFrom(ui, 'z-2', AT.done, [0.7])
  expect(w.fileTasks().find(task => task.id === 'z-2')?.status).toBe('finished')
  await ui.unmount()
})

test('the drop comes from the pointer position at release against the layout drawn at the press', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'l-1', title: 'one', description: '', status: 'todo', priority: 'high', createdAt: 4 },
    { id: 'l-2', title: 'two', description: '', status: 'todo', priority: 'medium', createdAt: 3 },
    { id: 'l-3', title: 'three', description: '', status: 'todo', priority: 'low', createdAt: 2 },
    { id: 'l-4', title: 'four', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  w.db['collapsed:/work/alpha'] = []
  const ui = await start($, w)
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-l-1' })
  await ui.pointer({ type: 'down', x: 15, y: 0, fine: { x: 15.5, y: 0.5 }, button: 'left', in: 'row-l-1' })
  for (const y of [9, 1.2, 6, 4.25].map(one => one + 0.225)) await ui.pointer({ type: 'move', x: 15, y: Math.floor(y), fine: { x: 15.5, y }, button: 'left', in: 'row-l-1' })
  await ui.pointer({ type: 'up', x: 15, y: 4, fine: { x: 15.5, y: 4.475 }, button: 'left', in: 'row-l-1' })
  expect(w.fileTasks().map(task => task.id)).toEqual(['l-2', 'l-3', 'l-1', 'l-4'])
  await ui.unmount()
})

test('/todo debug toggles the drag log, and each drag appends one line with the trace and the decision', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'd-1', title: 'one', description: '', status: 'todo', priority: 'high', createdAt: 2 },
    { id: 'd-2', title: 'two', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  w.db['collapsed:/work/alpha'] = []
  const ui = await start($, w)
  const run = async () => $.command.run({ command: 'todo', args: 'debug', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } })
  const on1 = await run()
  expect(JSON.stringify(on1)).toContain(`${HOME}/ToDo/drag-debug.log`)
  expect(w.db.dragDebug).toBe(true)
  await dragFrom(ui, 'd-1', 15, [1.2, 2.75])
  await dragFrom(ui, 'd-1', 15, [0.9, 30])
  const lines = (w.files[`${HOME}/ToDo/drag-debug.log`]?.text ?? '').trim().split('\n').map(line => JSON.parse(line) as { decision: string; trace: { at: string }[]; offset: number })
  expect(lines.map(line => line.decision)).toEqual(['moved', 'ignored: released away from every drop position'])
  expect(lines[0]?.trace.map(point => point.at)).toEqual(['down', 'move', 'move', 'up'])
  expect(lines[0]?.offset).toBe(2.475)
  await run()
  expect(w.db.dragDebug).toBe(false)
  await dragFrom(ui, 'd-2', 15, [1.2, 2.75])
  expect((w.files[`${HOME}/ToDo/drag-debug.log`]?.text ?? '').trim().split('\n')).toHaveLength(2)
  await ui.unmount()
})

test('dragging a row into a custom group moves it there', async ($, on) => {
  const w = world(on)
  withStatuses(w, [{ id: 'todo', name: 'ToDo', color: 'blue' }, { id: 'qa', name: 'QA', color: 'teal' }, { id: 'finished', name: 'Done', color: 'green' }])
  w.db['project:/work/alpha'] = [
    { id: 'g-1', title: 'todo a', description: '', status: 'todo', priority: 'low', createdAt: 2 },
    { id: 'g-2', title: 'qa b', description: '', status: 'qa', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  await drag(ui, 'g-1', [1, 2, 2.375])
  expect(await groupTitles(ui, 'QA')).toEqual(['todo a', 'qa b'])
  expect(w.fileTasks().find(task => task.id === 'g-1')?.status).toBe('qa')
  expect((await groupOf(ui, 'todo'))?.count).toBe(0)
  await ui.unmount()
})

test('the underlay draws the line where the drop will land: inside a group, at the top of a group, in another open group, and none when nothing would change', async ($, on) => {
  const w = world(on)
  threeInOneGroup(w)
  const ui = await start($, w)
  expect(await ui.find({ key: 'underlay-box' })).toBeDefined()
  expect((await ui.find({ key: 'underlay-box' }))?.props.position).toBe('absolute')
  await poll(ui)
  expect(await lineTop(ui)).toBeNull()
  await drag(ui, 'r-1', [1.6], false)
  await poll(ui)
  expect(await lineTop(ui)).toBeNull()
  await ui.pointer({ type: 'move', x: 15, y: 2, fine: { x: 15.5, y: 2.825 }, button: 'left', in: 'row-r-1' })
  await poll(ui)
  expect(await lineTop(ui)).toBe(4.275)
  await ui.pointer({ type: 'move', x: 15, y: 4, fine: { x: 15.5, y: 4.625 }, button: 'left', in: 'row-r-1' })
  await poll(ui)
  expect(await lineTop(ui)).toBe(5.75)
  await ui.pointer({ type: 'move', x: 15, y: 1, fine: { x: 15.5, y: 1.325 }, button: 'left', in: 'row-r-1' })
  await poll(ui)
  expect(await lineTop(ui)).toBeNull()
  await ui.pointer({ type: 'up', x: 15, y: 1, fine: { x: 15.5, y: 1.325 }, button: 'left', in: 'row-r-1' })
  await poll(ui)
  expect(await lineTop(ui)).toBeNull()
  expect(w.fileTasks().map(task => task.id)).toEqual(['r-1', 'r-2', 'r-3'])
  await ui.unmount()
})

test('the line goes to the top of another group and into another open group, never into a folded one', async ($, on) => {
  const w = world(on)
  fourAcrossGroups(w)
  const ui = await start($, w)
  await drag(ui, 'x-3', [-1, -3, -4.675], false)
  await poll(ui)
  expect(await lineTop(ui)).toBe(1.3)
  await ui.pointer({ type: 'up', x: 15, y: -4, fine: { x: 15.5, y: -4.45 }, button: 'left', in: 'row-x-3' })
  expect(await groupTitles(ui, 'ToDo')).toEqual(['busy c', 'todo a', 'todo b'])

  await drag(ui, 'x-2', [2, 3.4], false)
  await poll(ui)
  expect(await lineTop(ui)).toBeNull()
  await ui.pointer({ type: 'up', x: 15, y: 3, fine: { x: 15.5, y: 3.625 }, button: 'left', in: 'row-x-2' })
  await ui.unmount()
})

test('the line lands in another open group below', async ($, on) => {
  const w = world(on)
  fourAcrossGroups(w)
  const ui = await start($, w)
  await drag(ui, 'x-1', [2, 4, 5.9], false)
  await poll(ui)
  expect(await lineTop(ui)).toBe(7.35)
  await ui.pointer({ type: 'up', x: 15, y: 5, fine: { x: 15.5, y: 6.125 }, button: 'left', in: 'row-x-1' })
  expect(await groupTitles(ui, 'In Progress')).toEqual(['busy c', 'todo a'])
  await ui.unmount()
})

test('no state is written and nothing is redrawn while a drag moves, only the underlay changes', async ($, on) => {
  const w = world(on)
  threeInOneGroup(w)
  const ui = await start($, w)
  const tree = JSON.stringify(await ui.drawn())
  const stored = JSON.stringify(w.db)
  await drag(ui, 'r-1', [1.2, 1.6, 2.6, 4.4], false)
  await poll(ui)
  await poll(ui)
  expect(JSON.stringify(w.db)).toBe(stored)
  expect(JSON.stringify(await ui.drawn())).toBe(tree)
  expect(await lineTop(ui)).toBe(5.75)
  await ui.pointer({ type: 'up', x: 15, y: 4, fine: { x: 15.5, y: 4.625 }, button: 'left', in: 'row-r-1' })
  expect(JSON.stringify(w.db)).not.toBe(stored)
  await ui.unmount()
})

test('the underlay polls slowly while idle and fast from the moment a press is seen', async ($, on) => {
  const w = world(on)
  threeInOneGroup(w)
  const ui = await start($, w)
  await lineTop(ui)
  await ui.advance(400)
  await drag(ui, 'r-1', [2.6], false)
  await ui.advance(350)
  expect(await lineTop(ui)).toBeNull()
  await ui.advance(50)
  expect(await lineTop(ui)).toBe(4.275)
  await ui.pointer({ type: 'move', x: 15, y: 4, fine: { x: 15.5, y: 4.625 }, button: 'left', in: 'row-r-1' })
  await ui.advance(50)
  expect(await lineTop(ui)).toBe(5.75)
  await ui.pointer({ type: 'up', x: 15, y: 4, fine: { x: 15.5, y: 4.625 }, button: 'left', in: 'row-r-1' })
  await ui.advance(400)
  expect(await lineTop(ui)).toBeNull()
  await ui.unmount()
})

test('an active search or an open task gives no line: the underlay is not mounted, so it never covers fields or links', async ($, on) => {
  const w = world(on)
  threeInOneGroup(w)
  const ui = await start($, w)
  expect(await ui.find({ key: 'underlay' })).toBeDefined()
  await ui.input({ key: 'search-0', text: 'i', kind: 'change' })
  expect(await ui.find({ key: 'underlay' })).toBeUndefined()
  await ui.post({ dragTarget: 'r-1', phase: 'press', offset: 0 }, { in: 'row-r-1' })
  await ui.post({ dragTarget: 'r-1', phase: 'move', offset: 2.1 }, { in: 'row-r-1' })
  await tap(ui, 'search-clear', 1, 0, 3)
  await poll(ui)
  expect(await lineTop(ui)).toBeNull()
  await click(ui, 'r-2', AT.title)
  expect(await ui.find({ key: 'underlay' })).toBeUndefined()
  await click(ui, 'r-2', AT.title)
  expect(await ui.find({ key: 'underlay' })).toBeDefined()
  await ui.unmount()
})

test('the row reports its press, each new target and its release, and /todo debug lines carry the polled targets', async ($, on) => {
  const w = world(on)
  threeInOneGroup(w)
  const ui = await start($, w)
  await $.command.run({ command: 'todo', args: 'debug', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } })
  await drag(ui, 'r-1', [], false)
  await poll(ui)
  await ui.pointer({ type: 'move', x: 15, y: 0, fine: { x: 15.5, y: 0.8 }, button: 'left', in: 'row-r-1' })
  await poll(ui)
  await ui.pointer({ type: 'move', x: 15, y: 2, fine: { x: 15.5, y: 2.825 }, button: 'left', in: 'row-r-1' })
  await poll(ui)
  await ui.pointer({ type: 'move', x: 15, y: 4, fine: { x: 15.5, y: 4.625 }, button: 'left', in: 'row-r-1' })
  await poll(ui)
  await ui.pointer({ type: 'up', x: 15, y: 4, fine: { x: 15.5, y: 4.625 }, button: 'left', in: 'row-r-1' })
  await poll(ui)
  expect(await lineTop(ui)).toBeNull()
  const last = JSON.parse((w.files[`${HOME}/ToDo/drag-debug.log`]?.text ?? '').trim().split('\n').pop() ?? '{}') as { polled: { offset: number; line: number | null }[]; decision: string }
  expect(last.decision).toBe('moved')
  expect(last.polled.map(one => [one.offset, one.line])).toEqual([[0, null], [2.325, 4.325], [4.125, 5.8]])
  expect(w.fileTasks().map(task => task.id)).toEqual(['r-2', 'r-3', 'r-1'])
  await ui.unmount()
})

test('every status group is drawn in order while the project has tasks, an empty one as its header only, and no tasks keeps the empty state', async ($, on) => {
  const w = world(on)
  threeInOneGroup(w)
  const ui = await start($, w)
  expect(await groupKeys(ui)).toEqual(['group-todo', 'group-ongoing', 'group-review', 'group-finished'])
  expect((await groupOf(ui, 'review'))?.count).toBe(0)
  expect((await groupTitles(ui, 'In Progress'))).toEqual([])
  await ui.unmount()
})

test('a drop on a group header moves the task to the top of that group, empty, open or own, and the header gets the drop-inside box', async ($, on) => {
  const w = world(on)
  threeInOneGroup(w)
  const ui = await start($, w)
  await $.command.run({ command: 'todo', args: 'debug', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } })
  await drag(ui, 'r-3', [1, 2.225], false)
  await poll(ui)
  expect(await dropBox(ui)).toEqual({ top: 6.1, height: 1.35, edge: 'suggestion' })
  expect(await lineTop(ui)).toBeNull()
  await ui.pointer({ type: 'up', x: 15, y: 2, fine: { x: 15.5, y: 2.45 }, button: 'left', in: 'row-r-3' })
  expect(w.fileTasks().find(task => task.id === 'r-3')?.status).toBe('ongoing')
  expect(await groupTitles(ui, 'In Progress')).toEqual(['third'])
  const decisions = (w.files[`${HOME}/ToDo/drag-debug.log`]?.text ?? '').trim().split('\n').map(line => (JSON.parse(line) as { decision: string }).decision)
  expect(decisions).toEqual(['header'])

  await drag(ui, 'r-2', [-1, -2.4], false)
  await poll(ui)
  expect(await dropBox(ui)).toEqual({ top: 0, height: 1.35, edge: 'suggestion' })
  await ui.pointer({ type: 'up', x: 15, y: -3, fine: { x: 15.5, y: -2.175 }, button: 'left', in: 'row-r-2' })
  expect(await groupTitles(ui, 'ToDo')).toEqual(['second', 'first'])

  await drag(ui, 'r-2', [-0.8], false)
  await poll(ui)
  expect(await dropBox(ui)).toBeNull()
  expect(await lineTop(ui)).toBeNull()
  await ui.pointer({ type: 'up', x: 15, y: -1, fine: { x: 15.5, y: -0.575 }, button: 'left', in: 'row-r-2' })
  expect(await groupTitles(ui, 'ToDo')).toEqual(['second', 'first'])
  await ui.unmount()
})

test('the nest zone is the middle band of a top-level row and its edges reorder, for neighbouring rows, with the right targets', async () => {
  const list: Task[] = [
    { id: 'a-1', title: 'alpha', description: '', status: 'todo', priority: 'low', type: 'feature', createdAt: 1 },
    { id: 'a-2', title: 'beta', description: '', status: 'todo', priority: 'low', type: 'feature', createdAt: 2 },
    { id: 'k-1', title: 'kid', description: '', status: 'ongoing', priority: 'low', type: 'feature', createdAt: 3, parentId: 'a-2' },
    { id: 'a-3', title: 'gamma', description: '', status: 'ongoing', priority: 'low', type: 'feature', createdAt: 4 },
  ]
  const choose = (dragged: string, probe: number) => chooseDrop(dropLayout(list, DEFAULT_STATUSES, [], dragged, ['a-2']), list, DEFAULT_STATUSES, dragged, probe)
  const middle = (top: number) => top + 1.45 / 2
  expect(choose('a-3', middle(1.35))).toMatchObject({ kind: 'nest', parentId: 'a-1', mark: { box: { top: 1.35, height: 1.45 } } })
  expect(choose('a-3', middle(2.85))).toMatchObject({ kind: 'nest', parentId: 'a-2', mark: { box: { top: 2.85, height: 1.45 } } })
  for (const probe of [1.35 + 1.45 - 0.35, 2.85 + 0.35]) expect(choose('a-3', probe)).toMatchObject({ kind: 'slot', isSibling: false, mark: { line: 2.825 } })
  for (const probe of [1.35 + 0.41, 1.35 + 1.04, 2.85 + 0.41, 2.85 + 1.04]) expect(choose('a-3', probe)?.kind).toBe('nest')
  for (const probe of [1.35 + 0.39, 2.85 + 1.06]) expect(choose('a-3', probe)?.kind).toBe('slot')
  expect(choose('a-2', middle(1.35))?.kind).toBe('slot')
  expect(choose('a-1', middle(1.35))?.kind).toBe('slot')
  expect(choose('a-1', middle(7.45))).toMatchObject({ kind: 'nest', parentId: 'a-3' })
  expect(choose('k-1', middle(1.35))).toMatchObject({ kind: 'nest', parentId: 'a-1', mark: { box: { top: 1.35 } } })
  expect(choose('k-1', middle(2.85))).toMatchObject({ kind: 'nest', parentId: 'a-2', mark: null })
  expect(choose('k-1', 2.65)).toMatchObject({ kind: 'slot', isSibling: false, mark: { line: 2.825 } })
  expect(choose('k-1', 5.9)).toMatchObject({ kind: 'slot', isSibling: false, mark: { line: 5.8 } })
  expect(choose('k-1', 4.2)).toMatchObject({ kind: 'slot', isSibling: true, mark: null })
  expect(choose('a-1', 6.5)).toMatchObject({ kind: 'header', status: 'ongoing', mark: { box: { top: 6.1, height: 1.35 } } })
  expect(choose('k-1', 6.5)).toMatchObject({ kind: 'header', status: 'ongoing', mark: { box: { top: 6.1 } } })
})

test('dropping a task on a row makes it that task\'s subtask with a box mark, and dropping it between rows or on a header brings it back', async ($, on) => {
  const w = world(on)
  threeInOneGroup(w)
  const ui = await start($, w)
  await $.command.run({ command: 'todo', args: 'debug', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } })
  const moveTo = (id: string, y: number) => ui.pointer({ type: 'move', x: 15, y: Math.floor(y), fine: { x: 15.5, y }, button: 'left', in: `row-${id}` })
  await drag(ui, 'r-3', [-2.5], false)
  await poll(ui)
  expect(await dropBox(ui)).toEqual({ top: 1.35, height: 1.45, edge: 'suggestion' })
  expect(await lineTop(ui)).toBeNull()
  await moveTo('r-3', -1.975 + CENTER_BELOW_GRIP)
  await poll(ui)
  expect(await dropBox(ui)).toBeNull()
  expect(await lineTop(ui)).toBe(2.775)
  await moveTo('r-3', -1.575 + CENTER_BELOW_GRIP)
  await poll(ui)
  expect(await lineTop(ui)).toBe(2.775)
  await moveTo('r-3', -1 + CENTER_BELOW_GRIP)
  await poll(ui)
  expect(await dropBox(ui)).toEqual({ top: 2.85, height: 1.45, edge: 'suggestion' })
  await moveTo('r-3', -2.5 + CENTER_BELOW_GRIP)
  await ui.pointer({ type: 'up', x: 15, y: -3, fine: { x: 15.5, y: -2.275 }, button: 'left', in: 'row-r-3' })
  expect(fileOf(w).tasks.find(task => task.id === 'r-3')).toMatchObject({ parentId: 'r-1', subNumber: 1, number: 1, status: 'todo' })
  expect(((await ui.find({ key: 'row-r-1' }))?.props.props as { subtasks: { isOpen: boolean } }).subtasks.isOpen).toBe(true)
  expect(((await ui.find({ key: 'row-r-3' }))?.props.props as { taskId: string }).taskId).toBe('alpha-3.1')

  await drag(ui, 'r-3', [1.375])
  expect(fileOf(w).tasks.find(task => task.id === 'r-3')?.parentId).toBeUndefined()
  expect(await groupTitles(ui, 'ToDo')).toEqual(['first', 'third', 'second'])
  expect(((await ui.find({ key: 'row-r-3' }))?.props.props as { taskId: string }).taskId).toBe('alpha-1')

  await drag(ui, 'r-3', [-1])
  expect(fileOf(w).tasks.find(task => task.id === 'r-3')).toMatchObject({ parentId: 'r-1', subNumber: 2 })
  await drag(ui, 'r-3', [3.425])
  expect(fileOf(w).tasks.find(task => task.id === 'r-3')).toMatchObject({ status: 'ongoing' })
  expect(fileOf(w).tasks.find(task => task.id === 'r-3')?.parentId).toBeUndefined()
  const decisions = (w.files[`${HOME}/ToDo/drag-debug.log`]?.text ?? '').trim().split('\n').map(line => (JSON.parse(line) as { decision: string }).decision)
  expect(decisions).toEqual(['nest', 'unnest', 'nest', 'header'])
  await ui.unmount()
})

const dated = (id: string, status: string, createdAt: number, extra: Record<string, unknown> = {}) =>
  ({ id, title: id, description: '', status, priority: 'low', type: 'feature', createdAt, ...extra }) as Task
const OPEN_DAYS = { folded: [], opened: ['finished@2026-03-06', 'finished@2026-03-05'] }
const at3 = (value: number | undefined) => Number((value ?? Number.NaN).toFixed(3))

test('the drop layout counts one sub-header per day bucket of a grouped status, so every row below sits that much lower', () => {
  const list = [dated('t-1', 'todo', noon(2026, 3, 6)), dated('d-1', 'finished', noon(2026, 3, 6)), dated('d-2', 'finished', noon(2026, 3, 6)), dated('d-3', 'finished', noon(2026, 3, 5)), dated('n-1', 'todo', noon(2026, 3, 1))]
  const statuses = [...DEFAULT_STATUSES.slice(0, 3), DEFAULT_STATUSES[3] ?? { id: 'finished', name: 'Done', color: 'green' as const }]
  const flat = dropLayout(list, statuses, [], 'd-1')
  const grouped = dropLayout(list, statuses, [], 'd-1', [], ['finished'], OPEN_DAYS)
  const top = (layout: typeof flat, id: string) => layout.rows.find(row => row.id === id)?.top
  const doneTop = grouped.headers.find(header => header.status === 'finished')?.top ?? 0
  expect(top(grouped, 't-1')).toBe(top(flat, 't-1'))
  expect(at3(top(grouped, 'd-1'))).toBe(at3(doneTop + GROUP_HEIGHT + DAY_HEIGHT))
  expect(at3(top(grouped, 'd-2'))).toBe(at3(doneTop + GROUP_HEIGHT + DAY_HEIGHT + ROW_HEIGHT + HAIRLINE_HEIGHT))
  expect(at3(top(grouped, 'd-3'))).toBe(at3(doneTop + GROUP_HEIGHT + 2 * DAY_HEIGHT + 2 * ROW_HEIGHT + HAIRLINE_HEIGHT))
  expect(at3(grouped.height)).toBe(at3(flat.height + 2 * DAY_HEIGHT - HAIRLINE_HEIGHT))
  expect(grouped.buckets.map(bucket => [bucket.status, bucket.ids])).toEqual([
    ['finished', ['d-1', 'd-2']],
    ['finished', ['d-3']],
  ])

  const d3 = top(grouped, 'd-3') ?? 0
  expect(chooseDrop(grouped, list, statuses, 'd-1', d3 - DAY_HEIGHT / 2)).toBeUndefined()
  expect(chooseDrop(grouped, list, statuses, 'd-1', d3 + 0.2)).toBeUndefined()
  expect(chooseDrop(grouped, list, statuses, 'd-1', d3 + ROW_HEIGHT / 2)).toMatchObject({ kind: 'nest', parentId: 'd-3' })
  const ownEnd = chooseDrop(grouped, list, statuses, 'd-1', d3 - DAY_HEIGHT - 0.1)
  expect(ownEnd).toMatchObject({ kind: 'slot', mark: { line: at3(d3 - DAY_HEIGHT) } })
  expect(ownEnd?.kind === 'slot' ? ownEnd.slot.index : -1).toBe(1)
  expect(chooseDrop(grouped, list, statuses, 't-1', d3 + 0.2)).toMatchObject({ kind: 'header', status: 'finished', mark: { box: { top: at3(doneTop), height: GROUP_HEIGHT } } })
  expect(chooseDrop(grouped, list, statuses, 't-1', d3 - DAY_HEIGHT / 2)).toMatchObject({ kind: 'header', status: 'finished' })
})

const bucketSeed = async (on: Parameters<typeof world>[0]) => {
  const w = world(on)
  await w.clock.set(noon(2026, 3, 20))
  seedInOrder(w, [
    { id: 't-1', title: 'open item', description: '', status: 'todo', priority: 'high', createdAt: noon(2026, 3, 6) },
    { id: 'd-1', title: 'alpha notes', description: '', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 6) },
    { id: 'd-2', title: 'beta notes', description: '', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 6) },
    { id: 'd-3', title: 'gamma notes', description: '', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 2), meetingDate: '2026-03-05' },
  ])
  openDays(w, OPEN_DAYS.opened)
  return w
}

const release = (ui: Awaited<ReturnType<typeof start>>, id: string, y: number) =>
  ui.pointer({ type: 'up', x: 15, y: Math.floor(y + CENTER_BELOW_GRIP), fine: { x: 15.5, y: y + CENTER_BELOW_GRIP }, button: 'left', in: `row-${id}` })

const layoutNow = (w: ReturnType<typeof world>, id: string) => dropLayout(w.fileTasks() as unknown as Task[], DEFAULT_STATUSES, [], id, [], ['finished'], OPEN_DAYS)
const rowTop = (w: ReturnType<typeof world>, dragged: string, id: string) => layoutNow(w, dragged).rows.find(row => row.id === id)?.top ?? 0
const movesTo = (w: ReturnType<typeof world>, dragged: string, probe: number) => probe - rowTop(w, dragged, dragged) - CENTER_BELOW_GRIP

test('inside a grouped status a task reorders within its own day bucket, and a release over another bucket shows nothing and changes nothing', async ($, on) => {
  const w = await bucketSeed(on)
  const ui = await start($, w)
  const d3 = rowTop(w, 'd-1', 'd-3')

  const overHeader = movesTo(w, 'd-1', d3 - DAY_HEIGHT / 2)
  await drag(ui, 'd-1', [0.9, overHeader], false)
  await poll(ui)
  expect(await lineTop(ui)).toBeNull()
  expect(await dropBox(ui)).toBeNull()
  const before = w.files[ALPHA_FILE]?.text
  await release(ui, 'd-1', overHeader)
  expect(w.files[ALPHA_FILE]?.text).toBe(before)
  await drag(ui, 'd-1', [0.9, movesTo(w, 'd-1', d3 + 0.15)])
  expect(w.files[ALPHA_FILE]?.text).toBe(before)

  await drag(ui, 'd-1', [0.9, movesTo(w, 'd-1', d3 - DAY_HEIGHT - 0.1)])
  expect(w.fileTasks().map(task => task.id)).toEqual(['t-1', 'd-2', 'd-1', 'd-3'])
  expect(await listOrder(ui)).toEqual(['row-t-1', 'day-finished-2026-03-06', 'row-d-2', 'row-d-1', 'day-finished-2026-03-05', 'row-d-3'])
  await ui.unmount()
})

test('a task from another status dropped anywhere on a grouped status gets the whole-group mark, changes only its status, and lands in its own day bucket', async ($, on) => {
  const w = await bucketSeed(on)
  const ui = await start($, w)
  const d3 = rowTop(w, 't-1', 'd-3')
  const doneTop = layoutNow(w, 't-1').headers.find(header => header.status === 'finished')?.top ?? 0

  const overHeader = movesTo(w, 't-1', d3 - DAY_HEIGHT / 2)
  await drag(ui, 't-1', [0.9, overHeader], false)
  await poll(ui)
  expect(await lineTop(ui)).toBeNull()
  expect((await dropBox(ui))?.top).toBe(at3(doneTop))
  await release(ui, 't-1', overHeader)
  const moved = w.fileTasks().find(task => task.id === 't-1') as Record<string, unknown> | undefined
  expect(moved).toMatchObject({ status: 'finished', createdAt: noon(2026, 3, 6) })
  expect(moved?.meetingDate).toBeUndefined()
  expect(await listOrder(ui)).toEqual(['day-finished-2026-03-06', 'row-t-1', 'row-d-1', 'row-d-2', 'day-finished-2026-03-05', 'row-d-3'])

  await drag(ui, 'd-3', [0.9, movesTo(w, 'd-3', rowTop(w, 'd-3', 'd-1') + ROW_HEIGHT / 2)])
  expect(w.fileTasks().find(task => task.id === 'd-3')).toMatchObject({ parentId: 'd-1', meetingDate: '2026-03-05' })
  await ui.unmount()
})

test('a folded day counts as its date line only in the drop layout, and a task from another status dropped into Done lands in its folded day with its date unchanged', async ($, on) => {
  const list = [dated('t-1', 'todo', noon(2026, 3, 6)), dated('d-1', 'finished', noon(2026, 3, 6)), dated('d-2', 'finished', noon(2026, 3, 6)), dated('d-3', 'finished', noon(2026, 3, 5))]
  const open = dropLayout(list, DEFAULT_STATUSES, [], 't-1', [], ['finished'], OPEN_DAYS)
  const shut = dropLayout(list, DEFAULT_STATUSES, [], 't-1', [], ['finished'])
  expect(at3(shut.height)).toBe(at3(open.height - 3 * ROW_HEIGHT - HAIRLINE_HEIGHT))
  expect(shut.rows.map(row => row.id)).toEqual(['t-1'])
  expect(shut.buckets.map(bucket => at3(bucket.to - bucket.from))).toEqual([DAY_HEIGHT, DAY_HEIGHT])

  const w = world(on)
  await w.clock.set(noon(2026, 3, 20))
  seedInOrder(w, [
    { id: 't-1', title: 'open item', description: '', status: 'todo', priority: 'high', createdAt: noon(2026, 3, 6) },
    { id: 'd-1', title: 'alpha notes', description: '', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 6) },
    { id: 'd-3', title: 'gamma notes', description: '', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 2), meetingDate: '2026-03-05' },
  ])
  const ui = await start($, w)
  const now = dropLayout(w.fileTasks() as unknown as Task[], DEFAULT_STATUSES, [], 't-1', [], ['finished'])
  const doneTop = now.headers.find(header => header.status === 'finished')?.top ?? 0
  const secondLine = (now.buckets[1]?.from ?? 0) + DAY_HEIGHT / 2
  const over = secondLine - (now.rows.find(row => row.id === 't-1')?.top ?? 0) - CENTER_BELOW_GRIP
  await drag(ui, 't-1', [0.9, over], false)
  await poll(ui)
  expect((await dropBox(ui))?.top).toBe(at3(doneTop))
  await ui.pointer({ type: 'up', x: 15, y: Math.floor(over + CENTER_BELOW_GRIP), fine: { x: 15.5, y: over + CENTER_BELOW_GRIP }, button: 'left', in: 'row-t-1' })
  const moved = w.fileTasks().find(task => task.id === 't-1') as Record<string, unknown> | undefined
  expect(moved).toMatchObject({ status: 'finished' })
  expect(moved?.meetingDate).toBeUndefined()
  expect(await listOrder(ui)).toEqual(['day-finished-2026-03-06', 'day-finished-2026-03-05'])
  expect(((await ui.find({ key: 'day-finished-2026-03-06' }))?.props.props as { count: number }).count).toBe(2)
  await ui.unmount()
})

test('under a group filter the drop layout holds exactly the drawn rows, and a drop next to a shown row lands next to it in the full order', async ($, on) => {
  const list = [dated('b-1', 'todo', 5, { type: 'bug' }), dated('h-1', 'todo', 4), dated('b-2', 'todo', 3, { type: 'bug' }), dated('h-2', 'todo', 2), dated('b-3', 'todo', 1, { type: 'bug' })]
  const filters = { todo: { types: ['bug' as const], priorities: [] } }
  const layout = dropLayout(list, DEFAULT_STATUSES, [], 'b-3', [], [], { folded: [], opened: [] }, filters)
  const first = GROUP_HEIGHT
  expect(layout.rows.map(row => [row.id, at3(row.top)])).toEqual([
    ['b-1', at3(first)],
    ['b-2', at3(first + ROW_HEIGHT + HAIRLINE_HEIGHT)],
    ['b-3', at3(first + 2 * (ROW_HEIGHT + HAIRLINE_HEIGHT))],
  ])

  const w = world(on)
  seedInOrder(w, list.map(task => ({ ...task })))
  const ui = await start($, w)
  await pressGroupChip(ui, 'todo', 'Bug')
  const drawn = (await rows(ui)).map(row => row.props.id).reverse().filter(id => id.startsWith('b-') || id.startsWith('h-'))
  expect(drawn).toEqual(['b-1', 'b-2', 'b-3'])
  await drag(ui, 'b-3', [-0.9, -(ROW_HEIGHT + HAIRLINE_HEIGHT) - HAIRLINE_HEIGHT / 2 - CENTER_BELOW_GRIP])
  expect(w.fileTasks().map(task => task.id)).toEqual(['b-1', 'h-1', 'b-3', 'b-2', 'h-2'])
  await drag(ui, 'b-1', [0.9, 2 * (ROW_HEIGHT + HAIRLINE_HEIGHT) - HAIRLINE_HEIGHT / 2 - CENTER_BELOW_GRIP])
  expect(w.fileTasks().map(task => task.id)).toEqual(['h-1', 'b-3', 'b-1', 'b-2', 'h-2'])

  w.writeFile(ALPHA_FILE, { ...(JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as Record<string, unknown>), tasks: [...w.fileTasks(), dated('o-1', 'ongoing', 0)] })
  await w.clock.advance(2000)
  const before = dropLayout(w.fileTasks() as unknown as Task[], DEFAULT_STATUSES, [], 'o-1', [], [], { folded: [], opened: [] }, filters)
  const ongoingTop = before.rows.find(row => row.id === 'o-1')?.top ?? 0
  await drag(ui, 'o-1', [-0.9, GROUP_HEIGHT / 2 - ongoingTop - CENTER_BELOW_GRIP])
  expect(w.fileTasks().find(task => task.id === 'o-1')?.status).toBe('todo')
  expect((await headerOf(ui, 'todo'))?.hasFilter).toBe(true)
  expect((await rows(ui)).some(row => row.props.id === 'o-1')).toBe(false)
  await ui.unmount()
})
