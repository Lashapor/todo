import { expect, test } from 'claude-code/testing'

import {
  ALPHA_FILE,
  AT,
  CHIP_X,
  click,
  COLUMNS,
  DAYS_COPY,
  DEFAULT_LIST,
  expandSections,
  fieldKey,
  isOpen,
  listOrder,
  menuOf,
  newTask,
  noon,
  openCreate,
  openDays,
  openDoneDay,
  pressGroupChip,
  openSettings,
  rowOf,
  rows,
  seedInOrder,
  showPriorityCounts,
  seedThree,
  setDescription,
  start,
  svgsIn,
  tap,
  toggleGroup,
  typeIn,
  withStatuses,
  world,
} from './helpers'
import type { DrawnNode } from './helpers'

test('a click anywhere on the title area opens and closes the row', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)

  await newTask(ui, 'update hr role styling')
  const row = await rowOf(ui, /update hr role styling/)
  expect(row?.props.statusText).toBe('ToDo')
  expect(row?.props.priorityText).toBe('Medium')
  const id = row?.props.id ?? ''

  await click(ui, id, AT.title)
  expect(await ui.find({ key: `description-${id}` })).toBeDefined()
  await ui.input({ key: `title-${id}`, text: 'update the hr role styling', kind: 'change' })
  await setDescription(ui, id, 'match the new tokens')
  await click(ui, id, AT.title)
  expect(await ui.find({ key: `description-${id}` })).toBeUndefined()

  const stored = w.db['project:/work/alpha'] as { title: string; description: string }[]
  expect(stored[0]?.title).toBe('update the hr role styling')
  expect(stored[0]?.description).toBe('match the new tokens')
  expect(w.fileTasks()[0]?.description).toBe('match the new tokens')
  await ui.unmount()
})

test('a floating menu leaves the row height and the in-flow children unchanged', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'f-1', title: 'top task', description: '', status: 'todo', priority: 'high', createdAt: 2 },
    { id: 'f-2', title: 'next task', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  const inFlow = async (key: string) =>
    ((await ui.find({ key }))?.children ?? []).filter(child => typeof child !== 'string' && (child as { props?: { position?: string } }).props?.position !== 'absolute').length
  const before = { height: (await ui.find({ key: 'row-f-1' }))?.props.height, row: await inFlow('task-f-1'), group: await inFlow('group-box-todo') }

  await click(ui, 'f-1', AT.status)
  const box = await ui.find({ key: 'menu-box-status-f-1' })
  expect(box?.props.position).toBe('absolute')
  expect(box?.props.top).toBeGreaterThan(1)
  expect({ height: (await ui.find({ key: 'row-f-1' }))?.props.height, row: await inFlow('task-f-1'), group: await inFlow('group-box-todo') }).toEqual(before)
  expect((await ui.find({ key: 'group-box-todo' }))?.props.flexDirection).toBe('column-reverse')
  await ui.unmount()
})

test('the terminal draws every part, settings and the project menu included', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'k-1', title: '**bold** task', description: 'some *notes*', status: 'todo', priority: 'medium', type: 'bug', createdAt: 1 },
  ]
  const ui = await start($, w, 'terminal')
  const drawAll = async () => {
    await ui.drawn()
    for (const client of await ui.findAll({ type: 'Client' })) {
      await ui.resize({ columns: 40, rows: 1, in: client.key ?? '' })
      expect(await ui.drawn({ in: client.key ?? '' })).toBeDefined()
    }
  }
  await tap(ui, 'row-k-1', 10, 0, 40)
  expect(await ui.find({ key: 'description-k-1' })).toBeDefined()
  await drawAll()
  await ui.pointer({ type: 'down', x: 1, y: 0, button: 'left', in: 'project-chip' })
  expect(await ui.find({ key: 'menu-project-projects' })).toBeDefined()
  await drawAll()
  await ui.pointer({ type: 'down', x: 1, y: 0, button: 'left', in: 'settings-icon' })
  await expandSections(ui)
  expect(await ui.find({ key: 'size-title' })).toBeDefined()
  await drawAll()
  await ui.unmount()
})

test('no button carries a hidden name that Desktop would draw instead of its text', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'd-1', title: 'desktop task', description: 'has text', status: 'ongoing', priority: 'high', createdAt: 1 },
  ]
  const ui = await start($, w)
  await click(ui, 'd-1', AT.title)
  await click(ui, 'd-1', AT.status)
  await click(ui, 'd-1', AT.select)
  const squash = (text: string) => text.replace(/\s+/g, ' ').trim()
  const buttons = await ui.findAll({ type: 'Button' })
  const hiddenNames = buttons.filter(
    button => button.children.length > 0 && button.props.label !== undefined && squash(String(button.props.label)) !== squash(button.text),
  )
  expect(hiddenNames.map(button => button.key)).toEqual([])
  expect(buttons.length).toBeGreaterThan(0)
  await ui.unmount()
})

test('a surface without Client regions gets plain button rows', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'm-1', title: 'mobile task', description: '', status: 'todo', priority: 'medium', createdAt: 1 },
  ]
  const ui = await start($, w, 'vscode')
  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  await ui.press({ key: 'open-m-1' })
  await ui.press({ key: 'type-m-1' })
  await ui.press({ key: 'check-m-1' })
  expect((await ui.find({ key: 'group-finished' }))?.text).toMatch(/Done\s+1/)
  await ui.press({ key: 'settings-open' })
  await expandSections(ui)
  await ui.press({ key: 'size-title-large' })
  expect(w.db.settings).toMatchObject({ title: 'large' })
  await ui.press({ key: 'project-open' })
  expect(await ui.find({ key: 'project-projects-/work/alpha' })).toBeDefined()
  await ui.unmount()
})

test('the terminal draws one-cell rows with no frames, and its click zones still land', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'c-1', title: 'terminal task', description: '', status: 'todo', priority: 'medium', createdAt: 1 },
  ]
  const ui = await start($, w, 'terminal')
  const row = await ui.find({ key: 'row-c-1' })
  expect(row?.props.height).toBe(1)
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-c-1' })
  const drawn = JSON.stringify(await ui.drawn({ in: 'row-c-1' }))
  expect(drawn).not.toContain('borderStyle')
  expect(drawn).toContain('"height":1')
  expect(drawn).toContain(`"width":${COLUMNS}`)

  await ui.pointer({ type: 'down', x: 62, y: 0, button: 'left', in: 'row-c-1' })
  expect(await ui.find({ key: 'menu-priority-c-1' })).toBeDefined()
  await ui.pointer({ type: 'down', x: 65, y: 0, button: 'left', in: 'row-c-1' })
  expect((await ui.find({ key: 'menu-status-c-1' }))?.props.height).toBe(6)
  await ui.pointer({ type: 'down', x: 3, y: 2, button: 'left', in: 'menu-status-c-1' })
  expect(JSON.stringify((await ui.find({ key: 'row-c-1' }))?.props.props)).toContain('"label":"In Progress"')
  expect(JSON.stringify(await ui.drawn({ in: 'row-c-1' }))).not.toContain('"Svg"')
  await ui.pointer({ type: 'down', x: 1, y: 0, button: 'left', in: 'row-c-1' })
  expect(await ui.find({ key: 'row-c-1' })).toBeUndefined()
  expect((await ui.find({ key: 'group-finished' }))?.props.props).toMatchObject({ count: 1, isFolded: true })
  await ui.unmount()
})

test('fast pointer moves across rows never leave a row highlighted', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'p-1', title: 'one', description: '', status: 'todo', priority: 'high', createdAt: 3 },
    { id: 'p-2', title: 'two', description: '', status: 'todo', priority: 'medium', createdAt: 2 },
    { id: 'p-3', title: 'three', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  for (const id of ['p-1', 'p-2', 'p-3']) await ui.resize({ columns: COLUMNS, rows: 1, in: `row-${id}` })
  const isHighlighted = async (id: string) => svgsIn((await ui.drawn({ in: `row-${id}` })) as unknown as DrawnNode).some(svg => svg.alt === 'Not checked')

  await Promise.all([
    ui.pointer({ type: 'enter', x: 20, y: 0, in: 'row-p-1' }),
    ui.pointer({ type: 'leave', x: 20, y: 0, in: 'row-p-1' }),
  ])
  expect(await isHighlighted('p-1')).toBe(false)

  await Promise.all([
    ui.pointer({ type: 'enter', x: 20, y: 0, in: 'row-p-1' }),
    ui.pointer({ type: 'leave', x: 20, y: 0, in: 'row-p-1' }),
    ui.pointer({ type: 'enter', x: 20, y: 0, in: 'row-p-2' }),
    ui.pointer({ type: 'leave', x: 20, y: 0, in: 'row-p-2' }),
    ui.pointer({ type: 'enter', x: 20, y: 0, in: 'row-p-3' }),
  ])
  expect([await isHighlighted('p-1'), await isHighlighted('p-2'), await isHighlighted('p-3')]).toEqual([false, false, true])

  await ui.pointer({ type: 'enter', x: 2, y: 0, in: 'group-todo' })
  await ui.pointer({ type: 'leave', x: 2, y: 0, in: 'group-todo' })
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'group-todo' })
  const fill = JSON.stringify(await ui.drawn({ in: 'group-todo' }))
  expect(fill).not.toContain(((await ui.find({ key: 'group-todo' }))?.props.props as { hoverFill: string }).hoverFill)
  await ui.unmount()
})

test('other rows fade while a task is open, opening another closes the first, and a hovered faded row comes back', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'f-1', title: 'open one', description: '', status: 'todo', priority: 'high', createdAt: 3 },
    { id: 'f-2', title: 'other one', description: '', status: 'todo', priority: 'medium', createdAt: 2 },
    { id: 'f-3', title: 'third one', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  for (const id of ['f-1', 'f-2', 'f-3']) await ui.resize({ columns: COLUMNS, rows: 1, in: `row-${id}` })
  const isFaded = async (id: string) => {
    const icons = svgsIn((await ui.drawn({ in: `row-${id}` })) as unknown as DrawnNode)
    return icons.some(svg => ['Feature', 'Bug', 'Epic', 'Not checked'].includes(String(svg.alt)) && String(svg.source).includes('opacity="0.4"'))
  }
  expect([await isFaded('f-1'), await isFaded('f-2'), await isFaded('f-3')]).toEqual([false, false, false])
  await click(ui, 'f-1', AT.title)
  expect([await isFaded('f-1'), await isFaded('f-2'), await isFaded('f-3')]).toEqual([false, true, true])
  await ui.pointer({ type: 'enter', x: 20, y: 0, in: 'row-f-2' })
  expect(await isFaded('f-2')).toBe(false)
  await ui.pointer({ type: 'leave', x: 20, y: 0, in: 'row-f-2' })
  await click(ui, 'f-3', AT.title)
  expect([await isFaded('f-1'), await isFaded('f-2'), await isFaded('f-3')]).toEqual([true, true, false])
  await click(ui, 'f-3', AT.title)
  expect([await isFaded('f-1'), await isFaded('f-2'), await isFaded('f-3')]).toEqual([false, false, false])
  await ui.unmount()
})

test('a count of 16 is one non-wrapping Text', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = Array.from({ length: 16 }, (_, index) => ({
    id: `n-${index}`, title: `task ${index}`, description: '', status: 'ongoing', priority: 'low', type: 'bug', createdAt: index,
  }))
  showPriorityCounts(w)
  const ui = await start($, w)
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'group-ongoing' })
  const found: Record<string, unknown>[] = []
  const walk = (node: DrawnNode | string) => {
    if (typeof node === 'string') return
    if (node.type === 'Text' && (node.children ?? []).join('') === '16') found.push(node.props ?? {})
    for (const child of node.children ?? []) walk(child)
  }
  walk((await ui.drawn({ in: 'group-ongoing' })) as unknown as DrawnNode)
  expect(found.length).toBe(2)
  expect(found.map(text => text.wrap)).toEqual(['truncate-end', 'truncate-end'])
  await ui.unmount()
})

test('a project with 150 open tasks still draws every row', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = Array.from({ length: 150 }, (_, index) => ({
    id: `l-${index}`, title: `long list ${index}`, description: '', status: 'todo', priority: 'low', createdAt: index,
  }))
  const ui = await start($, w)
  expect((await rows(ui)).length).toBe(150)
  expect(await ui.find({ key: 'group-todo' })).toBeDefined()
  await ui.unmount()
})

test('after the person closes the pane (engine record drops it), syncs neither reopen nor touch it, and /todo opens it again', async ($, on) => {
  const w = world(on)
  const reads = w.stats
  w.db['project:/work/alpha'] = [{ id: 'x-1', title: 'kept', description: '', status: 'todo', priority: 'low', createdAt: 1 }]
  await $.session.start({ cwd: w.place.root, surface: 'desktop', isInteractive: true })
  expect(w.paneOpens).toEqual(['todo'])

  await w.clock.advance(2000)
  w.openPanes.delete('todo')
  reads.length = 0
  for (let tick = 0; tick < 4; tick += 1) await w.clock.advance(2000)
  expect(w.paneOpens).toEqual(['todo'])
  expect(reads).toEqual([])

  await $.session.start({ cwd: w.place.root, surface: 'desktop', isInteractive: true })
  expect(w.paneOpens).toEqual(['todo'])

  await $.command.run({ command: 'todo', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } })
  expect(w.paneOpens).toEqual(['todo', 'todo'])
  reads.length = 0
  await w.clock.advance(2000)
  expect(reads.length).toBeGreaterThan(0)
})

test('a click outside the opened task closes it, from every kind of target', async ($, on) => {
  const w = world(on)
  seedThree(w)
  const ui = await start($, w)
  const reopen = async () => {
    if (!(await isOpen(ui, 'c-1'))) await click(ui, 'c-1', AT.title)
    expect(await isOpen(ui, 'c-1')).toBe(true)
  }

  await reopen()
  await tap(ui, 'send-here-c-1', 1, 0, 8)
  expect(await isOpen(ui, 'c-1')).toBe(true)
  await tap(ui, 'edit-c-1', 1, 0, 8)
  expect(await isOpen(ui, 'c-1')).toBe(true)
  await ui.press({ key: 'plain-c-1' })
  expect(await isOpen(ui, 'c-1')).toBe(true)

  await click(ui, 'c-2', AT.priority)
  expect(await isOpen(ui, 'c-1')).toBe(false)
  expect(await menuOf(ui, 'c-2', 'priority')).toBeDefined()
  await click(ui, 'c-2', AT.priority)

  await reopen()
  await click(ui, 'c-2', AT.title)
  expect(await isOpen(ui, 'c-1')).toBe(false)
  expect(await isOpen(ui, 'c-2')).toBe(true)
  await click(ui, 'c-2', AT.title)

  await reopen()
  await ui.pointer({ type: 'down', x: 5, y: 0, button: 'left', in: 'group-ongoing' })
  expect(await isOpen(ui, 'c-1')).toBe(false)

  await reopen()
  await tap(ui, 'project-chip', 2, 0, 12)
  expect(await isOpen(ui, 'c-1')).toBe(false)
  await tap(ui, 'project-chip', 2, 0, 12)

  await reopen()
  await openCreate(ui)
  expect(await isOpen(ui, 'c-1')).toBe(false)
  await ui.press({ key: 'create-cancel' }).catch(() => undefined)

  await reopen()
  await ui.input({ key: 'search-0', text: 'a', kind: 'change' })
  expect(await isOpen(ui, 'c-1')).toBe(false)
  await tap(ui, 'search-clear', 1, 0, 3)

  await reopen()
  expect(await ui.find({ key: 'filler' })).toBeDefined()
  await ui.resize({ columns: 60, rows: 5, in: 'filler' })
  await ui.pointer({ type: 'down', x: 10, y: 2, button: 'left', in: 'filler' })
  expect(await isOpen(ui, 'c-1')).toBe(false)
  expect(await ui.find({ key: 'filler' })).toBeUndefined()

  await reopen()
  await tap(ui, 'settings-icon', 1, 0, 3)
  expect(await isOpen(ui, 'c-1')).toBe(false)
  await ui.unmount()
})

test('closing the opened task keeps what was typed in the native field and in the shortcuts editor', async ($, on) => {
  const w = world(on)
  seedThree(w)
  openDoneDay(w, 1)
  const ui = await start($, w)
  await click(ui, 'c-3', AT.title)
  expect(await ui.find({ key: 'description-c-3' })).toBeDefined()
  await ui.input({ key: 'description-c-3', text: 'typed natively', kind: 'change' })
  await ui.input({ key: 'title-c-3', text: 'gamma renamed', kind: 'change' })
  await click(ui, 'c-1', AT.priority)
  expect(w.fileTasks().find(task => task.id === 'c-3')).toMatchObject({ title: 'gamma renamed', description: 'typed natively' })
  await click(ui, 'c-1', AT.priority)

  await click(ui, 'c-2', AT.title)
  await tap(ui, 'edit-c-2', 1, 0, 8)
  await ui.press({ key: 'plain-c-2' })
  await ui.resize({ columns: 60, rows: 6, in: 'description-c-2' })
  await ui.key({ key: 'End', meta: true, in: 'description-c-2' }).catch(() => undefined)
  await typeIn(ui, 'c-2', '!')
  await ui.pointer({ type: 'down', x: 5, y: 0, button: 'left', in: 'group-todo' })
  expect(w.fileTasks().find(task => task.id === 'c-2')?.description).toContain('!')
  await ui.unmount()
})

test('the project chip sizes itself to the whole name and cuts only past 24 characters', async ($, on) => {
  const w = world(on, '/work/website')
  const ui = await start($, w)
  const chip = async () => {
    const found = await ui.find({ key: 'project-chip' })
    return { name: (found?.props.props as { name: string }).name, width: found?.props.width as number }
  }
  const short = await chip()
  expect(short.name).toBe('website')
  await openSettings(ui)
  await ui.input({ key: await fieldKey(ui, /^name-\d+-_work_website-\d+$/), text: 'Quarterly marketing site redesign' })
  await tap(ui, 'settings-icon', 1, 0, 3)
  const long = await chip()
  expect(long.name).toBe('Quarterly marketing sit…')
  expect(long.name.length).toBe(24)
  expect(long.width).toBeGreaterThan(short.width)
  await ui.unmount()
})

test('a status grouped by meeting date splits its rows into day buckets, newest first, each under one quiet sub-header, with subtasks kept under their parent', async ($, on) => {
  const w = world(on)
  await w.clock.set(noon(2026, 3, 20))
  seedInOrder(w, [
    { id: 't-1', title: 'open item', description: '', status: 'todo', priority: 'high', createdAt: noon(2026, 3, 6) },
    { id: 'd-1', title: 'alpha notes', description: '', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 6) },
    { id: 'd-2', title: 'beta notes', description: '', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 2), meetingDate: '2026-03-05' },
    { id: 'd-3', title: 'gamma notes', description: '', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 6) },
    { id: 'd-4', title: 'delta notes', description: '', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 4) },
    { id: 'k-1', title: 'kid item', description: '', status: 'todo', priority: 'low', createdAt: noon(2026, 3, 9), meetingDate: '2026-03-06', parentId: 'd-4' },
  ])
  openDays(w, ['finished@2026-03-06', 'finished@2026-03-05', 'finished@2026-03-04'])
  const ui = await start($, w)
  await click(ui, 'd-4', CHIP_X)
  expect(await listOrder(ui)).toEqual([
    'row-t-1',
    'day-finished-2026-03-06',
    'row-d-1',
    'row-d-3',
    'day-finished-2026-03-05',
    'row-d-2',
    'day-finished-2026-03-04',
    'row-d-4',
    'row-k-1',
  ])
  expect((await ui.find({ key: 'day-finished-2026-03-05' }))?.props.props).toMatchObject({ kind: 'day', label: 'Mar 5, 2026', count: 1, isFolded: false })
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'day-finished-2026-03-05' })
  const header = JSON.stringify(await ui.drawn({ in: 'day-finished-2026-03-05' }))
  expect(header).toContain('Mar 5, 2026')
  expect(header).toContain('"color":"inactive"')
  expect((await listOrder(ui)).some(key => key.startsWith('day-todo-'))).toBe(false)

  await ui.input({ key: 'search-0', text: 'beta', kind: 'change' })
  expect(await listOrder(ui)).toEqual(['day-finished-2026-03-05', 'row-d-2'])
  await tap(ui, 'search-clear', 1, 0, 3)
  await toggleGroup(ui, 'finished')
  expect(await listOrder(ui)).toEqual(['row-t-1'])
  await ui.unmount()
})

const dayProps = async (ui: Awaited<ReturnType<typeof start>>, key: string) => (await ui.find({ key }))?.props.props as { count: number; isFolded: boolean } | undefined
const foldSeed = async (on: Parameters<typeof world>[0]) => {
  const w = world(on)
  await w.clock.set(noon(2026, 3, 20))
  withStatuses(w, DEFAULT_LIST)
  w.db.settings = { ...(w.db.settings as Record<string, unknown>), groupByDate: ['todo', 'finished'] }
  seedInOrder(w, [
    { id: 't-1', title: 'plan sprint', description: '', status: 'todo', priority: 'high', createdAt: noon(2026, 3, 6) },
    { id: 't-2', title: 'write notes', description: 'x', status: 'todo', priority: 'low', createdAt: noon(2026, 3, 5) },
    { id: 'd-1', title: 'kickoff', description: '', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 6) },
    { id: 'd-2', title: 'audit', description: 'y', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 4) },
    { id: 'k-1', title: 'audit follow up', description: '', status: 'todo', priority: 'low', createdAt: noon(2026, 3, 9), parentId: 'd-2' },
  ])
  return w
}
const FOLD_START = ['day-todo-2026-03-06', 'row-t-1', 'day-todo-2026-03-05', 'row-t-2', 'day-finished-2026-03-06', 'day-finished-2026-03-04']
const FOLD_TOGGLED = ['day-todo-2026-03-06', 'row-t-1', 'day-todo-2026-03-05', 'day-finished-2026-03-06', 'day-finished-2026-03-04', 'row-d-2', 'row-k-1']

test('Done day buckets start folded and other grouped buckets open; a press on a date line toggles it, and explicit states survive a reload from the file and from the store copy', async ($, on) => {
  const w = await foldSeed(on)
  const ui = await start($, w)
  expect(await listOrder(ui)).toEqual(FOLD_START)
  expect(await dayProps(ui, 'day-finished-2026-03-04')).toMatchObject({ count: 1, isFolded: true })
  expect(await dayProps(ui, 'day-todo-2026-03-05')).toMatchObject({ count: 1, isFolded: false })
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'day-finished-2026-03-04' })
  expect(JSON.stringify(await ui.drawn({ in: 'day-finished-2026-03-04' }))).toContain('"alt":"Folded"')

  await tap(ui, 'day-finished-2026-03-04', 5, 0)
  await tap(ui, 'day-todo-2026-03-05', 5, 0)
  await click(ui, 'd-2', CHIP_X)
  expect(await listOrder(ui)).toEqual(FOLD_TOGGLED)
  const file = JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { foldedDays?: string[]; openedDays?: string[] }
  expect([file.foldedDays, file.openedDays]).toEqual([['todo@2026-03-05'], ['finished@2026-03-04']])
  expect(w.db[DAYS_COPY]).toEqual({ folded: ['todo@2026-03-05'], opened: ['finished@2026-03-04'] })
  await ui.unmount()

  const fromFile = await start($, w)
  expect(await listOrder(fromFile)).toEqual(FOLD_TOGGLED)
  await fromFile.unmount()

  delete w.files[ALPHA_FILE]
  const fromCopy = await start($, w)
  expect(await listOrder(fromCopy)).toEqual(FOLD_TOGGLED)
  expect((JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { openedDays?: string[] }).openedDays).toEqual(['finished@2026-03-04'])

  await tap(fromCopy, 'day-finished-2026-03-04', 5, 0)
  expect(await listOrder(fromCopy)).toEqual(FOLD_START.filter(key => key !== 'row-t-2'))
  expect(await fromCopy.find({ key: 'row-k-1' })).toBeUndefined()
  await fromCopy.unmount()
})

test('the fold state is per project: another project starts from the defaults', async ($, on) => {
  const w = await foldSeed(on)
  w.db['project:/work/beta'] = [{ id: 'b-1', title: 'beta done', description: '', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 4) }]
  w.db['collapsed:/work/beta'] = []
  const ui = await start($, w)
  await tap(ui, 'day-finished-2026-03-04', 5, 0)
  expect(await ui.find({ key: 'row-d-2' })).toBeDefined()
  w.place.root = '/work/beta'
  await w.clock.advance(2000)
  expect(await listOrder(ui)).toEqual(['day-finished-2026-03-04'])
  expect(w.db['days:project:/work/beta']).toBeUndefined()
  await ui.unmount()
})

test('a search shows matches inside a folded day and leaves the stored fold state alone', async ($, on) => {
  const w = await foldSeed(on)
  const ui = await start($, w)
  await tap(ui, 'day-todo-2026-03-05', 5, 0)
  const before = w.files[ALPHA_FILE]?.text
  await ui.input({ key: 'search-0', text: 'audit', kind: 'change' })
  expect(await listOrder(ui)).toEqual(['day-finished-2026-03-04', 'row-d-2', 'row-k-1'])
  expect(await dayProps(ui, 'day-finished-2026-03-04')).toMatchObject({ isFolded: false })
  await ui.input({ key: 'search-0', text: 'notes', kind: 'change' })
  expect(await listOrder(ui)).toEqual(['day-todo-2026-03-05', 'row-t-2'])
  await tap(ui, 'search-clear', 1, 0, 3)
  expect(await listOrder(ui)).toEqual(['day-todo-2026-03-06', 'row-t-1', 'day-todo-2026-03-05', 'day-finished-2026-03-06', 'day-finished-2026-03-04'])
  expect(w.files[ALPHA_FILE]?.text).toBe(before)
  await ui.unmount()
})

test('folding a day closes an opened task inside it, and a folded status group draws no date lines', async ($, on) => {
  const w = await foldSeed(on)
  const ui = await start($, w)
  await click(ui, 't-2', AT.title)
  expect(await isOpen(ui, 't-2')).toBe(true)
  await ui.post({ dayFold: 'todo', day: '2026-03-05' }, { in: 'day-todo-2026-03-05' })
  expect(await isOpen(ui, 't-2')).toBe(false)
  expect(await ui.find({ key: 'row-t-2' })).toBeUndefined()
  await toggleGroup(ui, 'todo')
  expect((await listOrder(ui)).some(key => key.startsWith('day-todo-'))).toBe(false)
  await toggleGroup(ui, 'todo')
  expect(await listOrder(ui)).toEqual(FOLD_START.filter(key => key !== 'row-t-2'))
  await ui.unmount()
})

test('stale day keys of a removed status or an emptied day are dropped on the next fold write', async ($, on) => {
  const w = await foldSeed(on)
  w.db[DAYS_COPY] = { folded: ['todo@2026-02-02', 'todo@2026-03-06'], opened: ['gone@2026-03-04', 'finished@2026-01-01', 'finished@2026-03-06'] }
  const ui = await start($, w)
  expect(await listOrder(ui)).toEqual(['day-todo-2026-03-06', 'day-todo-2026-03-05', 'row-t-2', 'day-finished-2026-03-06', 'row-d-1', 'day-finished-2026-03-04'])
  await tap(ui, 'day-finished-2026-03-04', 5, 0)
  expect(w.db[DAYS_COPY]).toEqual({ folded: ['todo@2026-03-06'], opened: ['finished@2026-03-06', 'finished@2026-03-04'] })
  await ui.unmount()
})

const searchInput = async (ui: Awaited<ReturnType<typeof start>>) => {
  const found = (await ui.findAll({ type: 'Input' })).find(input => /^search-\d+$/.test(input.key ?? ''))
  return { key: found?.key ?? '', value: found?.props.value }
}
const shownTitles = async (ui: Awaited<ReturnType<typeof start>>) => (await rows(ui)).map(row => row.props.title).reverse()

test('typing in search keeps the field key and its drawn value fixed while the list filters on every keystroke', async ($, on) => {
  const w = world(on)
  seedThree(w)
  const ui = await start($, w)
  const first = await searchInput(ui)
  const drawn: { key: string; value: unknown }[] = []
  for (const text of ['o', 'on', 'one']) {
    await ui.input({ key: first.key, text, kind: 'change' })
    drawn.push(await searchInput(ui))
  }
  expect(drawn).toEqual([first, first, first])
  expect(await shownTitles(ui)).toEqual(['alpha one'])
  await ui.input({ key: first.key, text: 'one' })
  expect(await searchInput(ui)).toEqual(first)
  expect(await shownTitles(ui)).toEqual(['alpha one'])
  await ui.unmount()
})

test('after typing, coming back from Settings or reopening the pane with /todo draws the search field with the full text, and clear search empties it under a new key', async ($, on) => {
  const w = world(on)
  seedThree(w)
  const ui = await start($, w)
  const first = await searchInput(ui)
  await ui.input({ key: first.key, text: 'b', kind: 'change' })
  await ui.input({ key: first.key, text: 'be', kind: 'change' })
  await tap(ui, 'settings-icon', 1, 0, 3)
  await tap(ui, 'settings-icon', 1, 0, 3)
  const back = await searchInput(ui)
  expect(back.value).toBe('be')
  expect(back.key).not.toBe(first.key)
  expect(await shownTitles(ui)).toEqual(['beta two'])

  await ui.input({ key: back.key, text: 'bet', kind: 'change' })
  await $.command.run({ command: 'todo', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } })
  const reopened = await searchInput(ui)
  expect(reopened.value).toBe('bet')
  expect(await shownTitles(ui)).toEqual(['beta two'])

  await tap(ui, 'search-clear', 1, 0, 3)
  const cleared = await searchInput(ui)
  expect(cleared.value).toBe('')
  expect(cleared.key).not.toBe(reopened.key)
  expect(await shownTitles(ui)).toEqual(['alpha one', 'beta two'])
  await ui.unmount()
})

test('a filter on a status grouped by date draws its days open with the shown rows counted, skips days with no shown row, and leaves the stored folds alone', async ($, on) => {
  const w = world(on)
  await w.clock.set(noon(2026, 3, 20))
  seedInOrder(w, [
    { id: 'd-1', title: 'kickoff', description: '', status: 'finished', priority: 'high', type: 'bug', createdAt: noon(2026, 3, 6) },
    { id: 'd-2', title: 'notes', description: '', status: 'finished', priority: 'low', type: 'feature', createdAt: noon(2026, 3, 6) },
    { id: 'd-3', title: 'audit', description: '', status: 'finished', priority: 'low', type: 'feature', createdAt: noon(2026, 3, 4) },
  ])
  showPriorityCounts(w)
  const ui = await start($, w)
  expect(await listOrder(ui)).toEqual(['day-finished-2026-03-06', 'day-finished-2026-03-04'])
  const before = w.files[ALPHA_FILE]?.text
  await pressGroupChip(ui, 'finished', 'Bug')
  expect(await listOrder(ui)).toEqual(['day-finished-2026-03-06', 'row-d-1'])
  expect((await ui.find({ key: 'day-finished-2026-03-06' }))?.props.props).toMatchObject({ count: 1, isFolded: false })
  await pressGroupChip(ui, 'finished', 'Bug')
  await pressGroupChip(ui, 'finished', 'Low')
  expect(await listOrder(ui)).toEqual(['day-finished-2026-03-06', 'row-d-2', 'day-finished-2026-03-04', 'row-d-3'])
  await pressGroupChip(ui, 'finished', 'clear')
  expect(await listOrder(ui)).toEqual(['day-finished-2026-03-06', 'day-finished-2026-03-04'])
  expect(w.files[ALPHA_FILE]?.text).toBe(before)
  expect(w.db[DAYS_COPY]).toBeUndefined()
  await ui.unmount()
})
