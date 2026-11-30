import { expect, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import {
  ALPHA_FILE,
  AT,
  calendarOf,
  CHIP_X,
  CHOICES_WIDTH,
  choose,
  chosen,
  click,
  COLUMNS,
  dateChipOf,
  drawnText,
  groupOf,
  menuOf,
  newTask,
  noon,
  openCreate,
  openDoneDay,
  openSettings,
  PANE,
  pick,
  pickDay,
  pressChip,
  PRIORITY_INDEX,
  rowOf,
  rowProps,
  rows,
  seedInOrder,
  start,
  STATUS_INDEX,
  stepMonth,
  svgsIn,
  tap,
  toggleCalendar,
  toggleGroup,
  world,
} from './helpers'
import type { DrawnNode } from './helpers'

test('the left checkbox finishes a task and unchecking restores its earlier status', async ($, on) => {
  const w = world(on)
  openDoneDay(w)
  const ui = await start($, w)
  await newTask(ui, 'ship it')
  const id = (await rowOf(ui, /ship it/))?.props.id ?? ''

  await click(ui, id, AT.status)
  await pick(ui, id, 'status', STATUS_INDEX.ongoing)
  expect((await rowOf(ui, /ship it/))?.props.statusText).toBe('In Progress')
  expect(await menuOf(ui, id, 'status')).toBeUndefined()

  await click(ui, id, AT.done)
  expect(await rowOf(ui, /ship it/)).toBeUndefined()
  expect(await groupOf(ui, 'finished')).toMatchObject({ label: 'Done', count: 1, isFolded: true })

  await toggleGroup(ui, 'finished')
  expect((await rowOf(ui, /ship it/))?.props.statusText).toBe('Done')
  await click(ui, id, AT.done)
  expect((await rowOf(ui, /ship it/))?.props.statusText).toBe('In Progress')
  await ui.unmount()
})

test('priority and status open as dropdowns, one at a time', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await newTask(ui, 'write docs')
  const id = (await rowOf(ui, /write docs/))?.props.id ?? ''

  await click(ui, id, AT.priority)
  expect(await menuOf(ui, id, 'priority')).toBeDefined()
  await click(ui, id, AT.status)
  expect(await menuOf(ui, id, 'priority')).toBeUndefined()
  expect(await menuOf(ui, id, 'status')).toBeDefined()
  await click(ui, id, AT.status)
  expect(await menuOf(ui, id, 'status')).toBeUndefined()
  await click(ui, id, AT.priority)
  await pick(ui, id, 'priority', PRIORITY_INDEX.high)
  expect((await rowOf(ui, /write docs/))?.props.priorityText).toBe('High')
  expect(await menuOf(ui, id, 'priority')).toBeUndefined()
  expect(await ui.find({ key: `description-${id}` })).toBeUndefined()
  await ui.unmount()
})

test('a hovered row shows the checkbox in the type icon slot, the title stays put, and icons are vector', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'h-1', title: 'hover me', description: 'with **notes**', status: 'todo', priority: 'medium', createdAt: 1 },
  ]
  const ui = await start($, w)
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-h-1' })
  const drawnRow = async () => (await ui.drawn({ in: 'row-h-1' })) as unknown as DrawnNode
  const slots = async () => {
    const row = await drawnRow()
    const [lead, title] = (row.children ?? []) as DrawnNode[]
    return { lead: svgsIn(lead ?? '').map(svg => svg.alt), leadWidth: lead?.props?.width, titleIndex: (row.children ?? []).indexOf(title ?? '') }
  }

  const resting = await slots()
  expect(resting.lead).toEqual(['Feature'])
  expect(svgsIn(await drawnRow()).map(svg => svg.alt)).toEqual(['Feature', 'Medium', 'ToDo'])
  expect(String(svgsIn(await drawnRow())[0]?.source)).toContain('<svg')
  await ui.pointer({ type: 'enter', x: 20, y: 0, in: 'row-h-1' })
  const hovered = await slots()
  expect(hovered.lead).toEqual(['Not checked'])
  expect(hovered.leadWidth).toBe(resting.leadWidth)
  expect(hovered.titleIndex).toBe(resting.titleIndex)
  expect(svgsIn(await drawnRow()).map(svg => svg.alt)).toEqual(['Not checked', 'Medium', 'ToDo', 'Not checked'])
  await ui.pointer({ type: 'leave', x: 20, y: 0, in: 'row-h-1' })
  expect((await slots()).lead).toEqual(['Feature'])

  await click(ui, 'h-1', AT.status)
  const listView = await drawnText(ui)
  await click(ui, 'h-1', AT.title)
  await openSettings(ui)
  const settingsView = await drawnText(ui)
  expect(listView + settingsView).not.toMatch(/[⌄⬜✅☑⚪↵]|\p{Extended_Pictographic}/u)
  await ui.unmount()
})

test('the opened task puts its actions row first in read and edit mode, and the type icons are Jira line icons', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'o-1', title: 'open me', description: 'some text', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  const order = async (later: string) => {
    const text = JSON.stringify(await ui.find({ key: 'opened-o-1' }))
    return { chip: text.indexOf('type-chip-o-1'), send: text.indexOf('send-new-o-1'), body: text.indexOf(later) }
  }
  await click(ui, 'o-1', AT.title)
  const read = await order('notes-body-o-1')
  expect(read.chip).toBeGreaterThan(-1)
  expect(read.chip < read.send && read.send < read.body).toBe(true)
  await tap(ui, 'edit-o-1', 1, 0, 6)
  const edit = await order('title-o-1')
  expect(edit.body).toBeGreaterThan(-1)
  expect(edit.chip < edit.send && edit.send < edit.body).toBe(true)

  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-o-1' })
  const feature = String(svgsIn((await ui.drawn({ in: 'row-o-1' })) as unknown as DrawnNode).find(svg => svg.alt === 'Feature')?.source)
  expect(feature).toContain('fill="none" stroke="#4688ec"')
  expect(feature).toContain('rx="3"')
  await click(ui, 'o-1', AT.title)
  await newTask(ui, 'a bug')
  const bugId = (await rowOf(ui, /a bug/))?.props.id ?? ''
  await ui.resize({ columns: COLUMNS, rows: 1, in: `row-${bugId}` })
  await choose(ui, 'type', 'bug')
  expect(await chosen(ui, 'type')).toBe('bug')
  await newTask(ui, 'real bug')
  const realId = (await rowOf(ui, /real bug/))?.props.id ?? ''
  await ui.resize({ columns: COLUMNS, rows: 1, in: `row-${realId}` })
  const bug = String(svgsIn((await ui.drawn({ in: `row-${realId}` })) as unknown as DrawnNode).find(svg => svg.alt === 'Bug')?.source)
  expect(bug).toContain('fill="none" stroke="#e2584a"')
  expect(bug).toContain('<ellipse')
  await ui.unmount()
})

test('rows draw priority and status as icons only, the menus keep icon and text', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'i-1', title: 'high one', description: '', status: 'ongoing', priority: 'high', createdAt: 3 },
    { id: 'i-2', title: 'mid one', description: '', status: 'ongoing', priority: 'medium', createdAt: 2 },
    { id: 'i-3', title: 'low one', description: '', status: 'ongoing', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  const texts = (node: DrawnNode | string): string[] =>
    typeof node === 'string' ? [node] : (node.children ?? []).flatMap(child => texts(child))
  for (const id of ['i-1', 'i-2', 'i-3']) await ui.resize({ columns: 40, rows: 1, in: `row-${id}` })
  const drawn = async (id: string) => (await ui.drawn({ in: `row-${id}` })) as unknown as DrawnNode
  for (const id of ['i-1', 'i-2', 'i-3']) {
    const words = texts(await drawn(id)).join(' ')
    expect(words).not.toMatch(/High|Medium|Low|In Progress/)
  }
  const sources = async (id: string) => svgsIn(await drawn(id)).map(svg => String(svg.source))
  expect((await sources('i-1')).find(source => source.includes('#e2584a') && source.includes('M3.5 10.5L8 6l4.5 4.5'))).toBeDefined()
  expect((await sources('i-2')).find(source => source.includes('#e8a33d') && source.includes('h9'))).toBeDefined()
  expect((await sources('i-3')).find(source => source.includes('#4688ec') && source.includes('M3.5 5.5L8 10'))).toBeDefined()
  expect((await sources('i-1')).find(source => source.includes('width="14" height="14" rx="3"') && source.includes('#e0a100'))).toBeDefined()

  await click(ui, 'i-1', AT.priority)
  await ui.resize({ columns: 14, rows: 5, in: 'menu-priority-i-1' })
  const priorityMenu = (await ui.drawn({ in: 'menu-priority-i-1' })) as unknown as DrawnNode
  expect(texts(priorityMenu).join(' ')).toMatch(/High.*Medium.*Low/)
  expect(svgsIn(priorityMenu).filter(svg => ['High', 'Medium', 'Low'].includes(String(svg.alt))).length).toBe(3)
  await click(ui, 'i-1', AT.status)
  await ui.resize({ columns: 18, rows: 6, in: 'menu-status-i-1' })
  expect(texts((await ui.drawn({ in: 'menu-status-i-1' })) as unknown as DrawnNode).join(' ')).toMatch(/ToDo.*In Progress.*Review.*Done/)
  await ui.unmount()
})

test('group headers keep the name column fixed and pack the shown counts right after it, only-bug headers start with the bug count', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'g-1', title: 'a', description: '', status: 'todo', priority: 'high', type: 'bug', createdAt: 3 },
    { id: 'g-2', title: 'b', description: '', status: 'ongoing', priority: 'medium', createdAt: 2 },
    { id: 'g-3', title: 'c', description: '', status: 'finished', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  const widths = async (status: string) => {
    await ui.resize({ columns: COLUMNS, rows: 1, in: `group-${status}` })
    const header = (await ui.drawn({ in: `group-${status}` })) as unknown as DrawnNode
    return (header.children ?? []).map(child => (typeof child === 'string' ? undefined : child.props?.width))
  }
  const todo = await widths('todo')
  expect(todo.length).toBe(3)
  expect(todo.every(width => typeof width === 'number')).toBe(true)
  expect(await widths('ongoing')).toEqual(todo)
  expect(await widths('finished')).toEqual(todo)
  const todoHeader = (await ui.drawn({ in: 'group-todo' })) as unknown as DrawnNode
  expect(svgsIn((todoHeader.children ?? [])[2] ?? '').map(svg => svg.alt)).toEqual(['Bug'])
  await ui.unmount()
})

test('the status square is the same size as the type icon', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'q-1', title: 'square', description: '', status: 'ongoing', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-q-1' })
  const svgs = svgsIn((await ui.drawn({ in: 'row-q-1' })) as unknown as DrawnNode)
  const status = svgs.find(svg => svg.alt === 'In Progress')
  const type = svgs.find(svg => svg.alt === 'Feature')
  expect(status?.width).toBe(type?.width)
  expect(status?.height).toBe(type?.height)
  expect(String(status?.source)).toContain('rx="3"')
  await ui.unmount()
})

test('group headers show epic, feature and bug counts in that order, no total, in aligned columns', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'h-1', title: 'a', description: '', status: 'todo', priority: 'high', type: 'bug', createdAt: 4 },
    { id: 'h-2', title: 'b', description: '', status: 'todo', priority: 'high', type: 'epic', createdAt: 3 },
    { id: 'h-3', title: 'c', description: '', status: 'todo', priority: 'high', createdAt: 2 },
    { id: 'h-4', title: 'd', description: '', status: 'ongoing', priority: 'high', type: 'epic', createdAt: 1 },
  ]
  const ui = await start($, w)
  const header = async (status: string) => {
    await ui.resize({ columns: COLUMNS, rows: 1, in: `group-${status}` })
    return (await ui.drawn({ in: `group-${status}` })) as unknown as DrawnNode
  }
  const todo = await header('todo')
  expect(svgsIn(todo).map(svg => svg.alt).slice(1)).toEqual(['Epic', 'Feature', 'Bug'])
  const ongoing = await header('ongoing')
  const columns = (node: DrawnNode) => (node.children ?? []).map(child => (typeof child === 'string' ? '' : svgsIn(child).map(svg => svg.alt).join('')))
  expect(columns(ongoing)).toEqual(['Open', '', 'Epic'])
  expect(columns(todo)).toEqual(['Open', '', 'Epic', 'Feature', 'Bug'])
  expect(JSON.stringify(todo)).not.toMatch(/"3"/)
  const widths = (node: DrawnNode) => (node.children ?? []).map(child => (typeof child === 'string' ? undefined : child.props?.width))
  expect(widths(ongoing)).toEqual(widths(todo).slice(0, 3))
  expect(new Set(widths(todo).slice(2)).size).toBe(1)
  await ui.unmount()
})

test('the actions row is drawn by Clients one text size under the title, and New and This keep their actions', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'k-1', title: 'act on me', description: 'notes', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await click(ui, 'k-1', AT.title)
  const keys = ['type-chip-k-1', 'send-new-k-1', 'send-here-k-1', 'delete-k-1']
  const sizes = async () => Promise.all(keys.map(async key => ((await ui.find({ key }))?.props.props as { size: string }).size))
  for (const key of keys) expect((await ui.find({ key }))?.type).toBe('Client')
  expect(await sizes()).toEqual(['caption', 'caption', 'caption', 'caption'])

  const texts = (node: DrawnNode | string): string[] => (typeof node === 'string' ? [node] : (node.children ?? []).flatMap(child => texts(child)))
  for (const [key, word] of [['send-new-k-1', 'New'], ['send-here-k-1', 'This']] as const) {
    await ui.resize({ columns: 8, rows: 1, in: key })
    const drawn = (await ui.drawn({ in: key })) as unknown as DrawnNode
    expect(texts(drawn).join('').trim()).toBe(word)
    expect(svgsIn(drawn).map(svg => svg.alt)).toEqual(['AI', 'Chat'])
  }
  await tap(ui, 'send-new-k-1', 1, 0, 8)
  expect(w.opened[0]).toContain('act%20on%20me')
  await tap(ui, 'send-here-k-1', 1, 0, 8)
  expect(w.filled[0]).toMatch(/^Task: alpha-1 act on me/)
  expect(w.submittedCount()).toBe(0)

  for (const [step, size] of [['medium', 'footnote'], ['large', 'body']] as const) {
    await openSettings(ui)
    await tap(ui, 'size-title', step === 'medium' ? 12 : 20, 0, 24)
    await tap(ui, 'settings-icon', 1, 0, 3)
    if ((await ui.find({ key: 'type-chip-k-1' })) === undefined) await click(ui, 'k-1', AT.title)
    expect(await sizes()).toEqual([size, size, size, size])
  }
  await ui.unmount()
})

test('the delete chip is an icon with no text and still deletes, and the create button is blue with a plus icon', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'd-9', title: 'remove me', description: '', status: 'todo', priority: 'high', createdAt: 1 }]
  const ui = await start($, w)
  const entry = await ui.find({ key: 'entry' })
  expect(JSON.stringify(entry?.props)).not.toContain('paddingTop')
  expect((await ui.find({ key: 'create-open' }))?.props.height).toBe(1.35)
  await ui.resize({ columns: 8, rows: 2, in: 'create-open' })
  const button = (await ui.drawn({ in: 'create-open' })) as unknown as DrawnNode
  expect(button.props?.backgroundColor).toBe('#2f6fed')
  expect(JSON.stringify(button)).toContain('Create')
  expect(svgsIn(button).map(svg => svg.alt)).toEqual(['Add'])
  await click(ui, 'd-9', AT.title)
  await ui.resize({ columns: 4, rows: 1, in: 'delete-d-9' })
  const drawn = (await ui.drawn({ in: 'delete-d-9' })) as unknown as DrawnNode
  const texts = (node: DrawnNode | string): string[] => (typeof node === 'string' ? [node] : (node.children ?? []).flatMap(child => texts(child)))
  expect(texts(drawn).join('').trim()).toBe('')
  expect(String(svgsIn(drawn)[0]?.source)).toContain('width="16" height="16" viewBox="0 0 16 16"')
  await tap(ui, 'delete-d-9', 1, 0, 4)
  expect(await rowOf(ui, /remove me/)).toBeDefined()
  await pressChip(ui, 'task-delete-confirm')
  expect(await rowOf(ui, /remove me/)).toBeUndefined()
  expect(w.fileTasks()).toEqual([])
  await ui.unmount()
})

test('every icon is drawn at its own viewBox size', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'v-1', title: 'icons', description: 'x', status: 'todo', priority: 'high', type: 'epic', createdAt: 1 }]
  const ui = await start($, w)
  await click(ui, 'v-1', AT.title)
  const sources: string[] = []
  for (const client of await ui.findAll({ type: 'Client' })) {
    await ui.resize({ columns: 20, rows: 1, in: client.key ?? '' })
    sources.push(...svgsIn((await ui.drawn({ in: client.key ?? '' })) as unknown as DrawnNode).map(svg => String(svg.source)))
  }
  expect(sources.length).toBeGreaterThan(5)
  for (const source of sources) {
    const match = /width="(\d+)" height="(\d+)" viewBox="0 0 (\d+) (\d+)"/.exec(source)
    expect(match?.[1]).toBe(match?.[3])
    expect(match?.[2]).toBe(match?.[4])
  }
  await ui.unmount()
})

test('the status square on a row is drawn faint, the create form picker keeps the stronger square', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'q-1', title: 'quiet square', description: '', status: 'ongoing', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-q-1' })
  const square = String(svgsIn((await ui.drawn({ in: 'row-q-1' })) as unknown as DrawnNode).find(svg => svg.alt === 'In Progress')?.source)
  expect(square).toContain('fill-opacity="0.08"')
  expect(square).toContain('stroke-opacity="0.4"')
  await openCreate(ui)
  await ui.resize({ columns: CHOICES_WIDTH, rows: 1, in: 'choose-status' })
  const picker = String(svgsIn((await ui.drawn({ in: 'choose-status' })) as unknown as DrawnNode).find(svg => svg.alt === 'ToDo')?.source)
  expect(picker).toContain('fill-opacity="0.22"')
  await ui.unmount()
})

test('rows show the task ID in an aligned column by default, the switch hides it, and search and the opened task still use it', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = Array.from({ length: 11 }, (_, index) => ({ id: `r-${index}`, title: `row ${index}`, description: '', status: 'todo', priority: 'low', createdAt: index }))
  const ui = await start($, w)
  const row = async (id: string) => (await ui.find({ key: `row-${id}` }))?.props.props as { taskId: string; idWidth: number }
  expect((await row('r-0')).taskId).toBe('alpha-1')
  expect((await row('r-10')).taskId).toBe('alpha-11')
  expect((await row('r-0')).idWidth).toBe((await row('r-10')).idWidth)
  expect((await row('r-0')).idWidth).toBeGreaterThan(0)
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-r-0' })
  expect(JSON.stringify(await ui.drawn({ in: 'row-r-0' }))).toContain('alpha-1')

  await ui.input({ key: 'search-0', text: 'ALPHA-11', kind: 'change' })
  expect((await rows(ui)).map(one => one.props.title)).toEqual(['row 10'])
  await tap(ui, 'search-clear', 1, 0, 3)

  await openSettings(ui)
  await tap(ui, 'show-ids', 1, 0, 5)
  expect(w.db.settings).toMatchObject({ showIds: false })
  await tap(ui, 'settings-icon', 1, 0, 3)
  expect((await row('r-0')).idWidth).toBe(0)
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-r-0' })
  expect(JSON.stringify(await ui.drawn({ in: 'row-r-0' }))).not.toContain('alpha-1"')
  await click(ui, 'r-0', AT.title)
  expect(JSON.stringify(await ui.find({ key: 'opened-r-0' }))).not.toContain('alpha-1"')
  await ui.unmount()
})

test('an opened task keeps its ID in its row, its top bar shows none on any surface, and the chat text still has it', async ($, on) => {
  const seed = (w: ReturnType<typeof world>) => {
    w.db['project:/work/alpha'] = [
      { id: 'p-1', title: 'parent', description: 'notes', status: 'todo', priority: 'high', createdAt: 1 },
      { id: 'o-1', title: 'other', description: '', status: 'todo', priority: 'low', createdAt: 3 },
    ]
  }
  const w = world(on)
  seed(w)
  const ui = await start($, w)
  const taskId = async (id: string) => ((await ui.find({ key: `row-${id}` }))?.props.props as { taskId: string }).taskId
  const parentId = await taskId('p-1')
  expect(parentId).toMatch(/^alpha-/)
  await click(ui, 'p-1', AT.title)
  expect(await taskId('p-1')).toBe(parentId)
  expect(await taskId('o-1')).toMatch(/^alpha-/)
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-p-1' })
  expect(JSON.stringify(await ui.drawn({ in: 'row-p-1' }))).toContain(parentId)
  expect(JSON.stringify(await ui.find({ key: 'opened-p-1' }))).not.toContain(`${parentId}"`)
  await tap(ui, 'send-here-p-1', 1, 0, 8)
  expect(w.filled[0]).toContain(`Task: ${parentId} parent`)
  await ui.unmount()
})

for (const surface of ['terminal', 'vscode'] as const) {
  test(`the opened task top bar shows no ID on the ${surface} surface`, async ($, on) => {
    const w = world(on)
    w.db['project:/work/alpha'] = [{ id: 'p-1', title: 'parent', description: 'notes', status: 'todo', priority: 'high', createdAt: 1 }]
    const ui = await start($, w, surface)
    const row = await ui.find({ key: 'row-p-1' })
    if (row?.type === 'Client') await click(ui, 'p-1', AT.title)
    else await ui.press({ key: 'open-p-1' })
    const opened = JSON.stringify(await ui.find({ key: 'opened-p-1' }))
    expect(opened).toContain('notes')
    expect(opened).not.toContain('alpha-1"')
    await ui.unmount()
  })
}

const CARD_TITLE = 'Rework the landing page hero so the headline, the call to action and the product shot line up on every width'
const cardWorld = (on: Parameters<typeof world>[0]) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'k-1', title: CARD_TITLE, description: 'Ship the hero with a [spec](https://example.com).', status: 'ongoing', priority: 'high', createdAt: 1 },
    { id: 'k-2', title: 'first kid', description: '', status: 'todo', priority: 'low', createdAt: 2, parentId: 'k-1' },
    { id: 'k-3', title: 'second kid', description: '', status: 'todo', priority: 'low', createdAt: 3, parentId: 'k-1' },
  ]
  w.db['collapsed:/work/alpha'] = []
  return w
}
const mountAt = async ($: Engine, w: ReturnType<typeof world>, columns: number) => {
  await $.session.start({ cwd: w.place.root, surface: 'desktop', isInteractive: true })
  return $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns: columns }, surface: 'desktop' })
}
const keysIn = (node: DrawnNode | string): string[] =>
  typeof node === 'string' ? [] : [...(typeof node.props?.key === 'string' ? [node.props.key] : []), ...(node.children ?? []).flatMap(child => keysIn(child))]

test('an opened task is one bordered card: its row on top, then the action bar, a hairline, the title and description blocks, and the subtasks inside', async ($, on) => {
  const w = cardWorld(on)
  const ui = await mountAt($, w, 58)
  await click(ui, 'k-1', CHIP_X)
  await click(ui, 'k-1', AT.title)
  const card = (await ui.find({ key: 'card-k-1' })) as unknown as DrawnNode
  expect(card.props?.borderStyle).toBe('single')
  expect(card.props?.padding).toBe(0)
  expect(card.props?.overflow).toBe('hidden')
  const keys = keysIn(card)
  const order = ['row-k-1', 'opened-k-1', 'card-bar-k-1', 'card-line-k-1', 'card-body-k-1', 'title-view-k-1', 'notes-body-k-1', 'card-footer-k-1', 'subtask-add-k-1']
  expect(order.map(key => keys.indexOf(key)).every((at, index, all) => at >= 0 && (index === 0 || at > (all[index - 1] ?? 0)))).toBe(true)
  expect(keys).toContain('row-k-2')
  expect(keys).toContain('row-k-3')
  expect((await ui.findAll({ type: 'Client' })).filter(found => found.key === 'row-k-2')).toHaveLength(1)
  expect((await rowProps(ui, 'k-2') as unknown as { isFaded: boolean }).isFaded).toBe(false)
  const bar = JSON.stringify(await ui.find({ key: 'card-bar-k-1' }))
  expect(bar).toContain('"key":"edit-k-1"')
  expect(bar).not.toContain('alpha-1')
  await ui.unmount()
})

for (const columns of [58, 40]) {
  test(`read mode shows the full title and the description inside the card at ${columns} columns, and edit mode puts the fields in the same place`, async ($, on) => {
    const w = cardWorld(on)
    const ui = await mountAt($, w, columns)
    await click(ui, 'k-1', AT.title)
    const body = JSON.stringify(await ui.find({ key: 'card-body-k-1' }))
    expect(body).toContain(CARD_TITLE)
    expect(body).toContain('"weight":"semibold"')
    expect(body).toContain('https://example.com')
    expect(JSON.stringify(await ui.find({ key: 'title-view-k-1' }))).toContain('"borderStyle":"single"')
    expect(JSON.stringify(await ui.find({ key: 'notes-body-k-1' }))).toContain('"borderStyle":"single"')
    await tap(ui, 'edit-k-1', 1, 0, 6)
    const edit = keysIn((await ui.find({ key: 'card-body-k-1' })) as unknown as DrawnNode)
    expect(edit).toContain('title-k-1')
    expect(edit).toContain('description-k-1')
    expect(JSON.stringify(await ui.find({ key: 'card-bar-k-1' }))).not.toContain('"key":"edit-k-1"')
    await ui.unmount()
  })
}

for (const [columns, isIconOnly, hasDate] of [[58, false, true], [52, false, false], [40, true, false]] as const) {
  test(`the action bar stays on one line with Delete at ${columns} columns: the date turns into a calendar icon first, then the labels`, async ($, on) => {
    const w = cardWorld(on)
    const ui = await mountAt($, w, columns)
    await click(ui, 'k-1', AT.title)
    const bar = (await ui.find({ key: 'card-bar-k-1' })) as unknown as DrawnNode
    expect(bar.props?.flexWrap).toBeUndefined()
    expect(bar.props?.flexDirection).toBe('row')
    const clients = (bar.children ?? []).flatMap(child => (typeof child === 'string' ? [] : child.type === 'Client' ? [child] : (child.children ?? []).filter((inner): inner is DrawnNode => typeof inner !== 'string' && inner.type === 'Client')))
    expect(clients.map(child => child.props?.key)).toEqual(['type-chip-k-1', 'send-new-k-1', 'send-here-k-1', 'date-k-1', 'edit-k-1', 'delete-k-1'])
    const widths = clients.reduce((sum, child) => sum + Number(child.props?.width), 0) + clients.length * 0.6
    expect(widths).toBeLessThanOrEqual(columns - 1.2 - 0.24 - 1.6)
    expect(JSON.stringify(bar).includes('"isIconOnly":true')).toBe(!hasDate)
    const date = (await ui.find({ key: 'date-k-1' }))?.props.props as { label: string; isIconOnly: boolean }
    expect(date.label).toBe('Jan 1, 1970')
    expect(date.isIconOnly).toBe(!hasDate)
    expect((await ui.find({ key: 'edit-k-1' }))?.props.props).toMatchObject({ isIconOnly })
    const dateBox = (bar.children ?? []).find((child): child is DrawnNode => typeof child !== 'string' && child.props?.key === 'card-date-k-1')
    expect([dateBox?.props?.flexShrink, dateBox?.props?.minWidth, dateBox?.props?.overflow]).toEqual([1, 0, 'hidden'])
    await ui.unmount()
  })
}

test('a twelve character meeting date still shows as text at 58 columns, with Delete kept on the one line', async ($, on) => {
  const w = world(on)
  seedInOrder(w, [{ id: 'k-1', title: 'Weekly sync with design', description: 'agenda', status: 'ongoing', priority: 'high', createdAt: noon(2026, 11, 20), meetingDate: '2026-11-24' }])
  const ui = await mountAt($, w, 58)
  await click(ui, 'k-1', AT.title)
  expect(await dateChipOf(ui, 'k-1')).toMatchObject({ label: 'Nov 24, 2026', isIconOnly: false })
  const bar = (await ui.find({ key: 'card-bar-k-1' })) as unknown as DrawnNode
  expect(bar.props?.flexWrap).toBeUndefined()
  expect(keysIn(bar)).toContain('delete-k-1')
  await ui.unmount()
})

test('a wide pane keeps the date in the action bar', async ($, on) => {
  const w = cardWorld(on)
  const wide = await mountAt($, w, 90)
  await click(wide, 'k-1', AT.title)
  expect(JSON.stringify(await wide.find({ key: 'card-bar-k-1' }))).toContain('1970')
  await wide.unmount()
})

test('the header row menus hang outside the clipped card, last in the tree, so nothing in the card paints over them', async ($, on) => {
  const w = cardWorld(on)
  const ui = await mountAt($, w, 58)
  await click(ui, 'k-1', CHIP_X)
  await click(ui, 'k-1', AT.title)
  await click(ui, 'k-1', AT.status)
  const wrapper = (await ui.find({ key: 'task-k-1' })) as unknown as DrawnNode
  const children = (wrapper.children ?? []) as DrawnNode[]
  expect(children.map(child => child.props?.key)).toEqual(['card-k-1', 'menu-box-status-k-1'])
  expect(children[1]?.props?.position).toBe('absolute')
  expect(keysIn(children[0] as DrawnNode)).not.toContain('menu-status-k-1')
  expect(await ui.find({ key: 'menu-status-k-1' })).toBeDefined()
  await ui.unmount()
})

const meetingWorld = async (on: Parameters<typeof world>[0]) => {
  const w = world(on)
  await w.clock.set(noon(2026, 3, 20))
  seedInOrder(w, [
    { id: 'm-1', title: 'weekly sync', description: 'agenda', status: 'ongoing', priority: 'high', createdAt: noon(2026, 3, 4) },
    { id: 'm-2', title: 'retro', description: 'notes', status: 'ongoing', priority: 'low', createdAt: noon(2026, 2, 10) },
  ])
  return w
}

test('the date opens an inline calendar under the bar on the month of the meeting date, the arrows only change the month, and a day press saves and closes', async ($, on) => {
  const w = await meetingWorld(on)
  const ui = await mountAt($, w, 58)
  await click(ui, 'm-1', AT.title)
  expect(await calendarOf(ui, 'm-1')).toBeUndefined()
  await toggleCalendar(ui, 'm-1')
  expect((await dateChipOf(ui, 'm-1'))?.isOpen).toBe(true)
  const shown = await calendarOf(ui, 'm-1')
  expect(shown?.title).toBe('March 2026')
  expect(shown?.cells).toHaveLength(42)
  expect(shown?.cells.filter(cell => cell.isSelected).map(cell => cell.day)).toEqual(['2026-03-04'])
  expect(shown?.cells.filter(cell => cell.isToday).map(cell => cell.day)).toEqual(['2026-03-20'])
  expect(shown?.cells[0]).toMatchObject({ day: '2026-02-23', isOutside: true })
  const card = keysIn((await ui.find({ key: 'card-m-1' })) as unknown as DrawnNode)
  const order = ['card-bar-m-1', 'card-calendar-line-m-1', 'card-calendar-m-1', 'calendar-m-1', 'card-line-m-1', 'card-body-m-1']
  expect(order.map(key => card.indexOf(key)).every((at, index, all) => at >= 0 && (index === 0 || at > (all[index - 1] ?? 0)))).toBe(true)

  const fileBefore = w.files[ALPHA_FILE]?.text
  await stepMonth(ui, 'm-1', 'next')
  expect((await calendarOf(ui, 'm-1'))?.title).toBe('April 2026')
  await stepMonth(ui, 'm-1', 'previous')
  await stepMonth(ui, 'm-1', 'previous')
  expect((await calendarOf(ui, 'm-1'))?.title).toBe('February 2026')
  expect(w.files[ALPHA_FILE]?.text).toBe(fileBefore)

  await pickDay(ui, 'm-1', '2026-02-26')
  expect(await calendarOf(ui, 'm-1')).toBeUndefined()
  expect((await dateChipOf(ui, 'm-1'))?.label).toBe('Feb 26, 2026')
  expect(w.fileTasks().find(task => task.id === 'm-1')).toMatchObject({ meetingDate: '2026-02-26' })
  await toggleCalendar(ui, 'm-1')
  expect((await calendarOf(ui, 'm-1'))?.title).toBe('February 2026')
  await toggleCalendar(ui, 'm-1')
  expect(await calendarOf(ui, 'm-1')).toBeUndefined()
  await ui.unmount()
})

test('at a narrow pane the date is a calendar icon that still opens the calendar, which fits inside the card', async ($, on) => {
  const w = await meetingWorld(on)
  const ui = await mountAt($, w, 40)
  await click(ui, 'm-1', AT.title)
  expect(await dateChipOf(ui, 'm-1')).toMatchObject({ isIconOnly: true, label: 'Mar 4, 2026' })
  await toggleCalendar(ui, 'm-1')
  expect((await calendarOf(ui, 'm-1'))?.title).toBe('March 2026')
  expect(Number((await ui.find({ key: 'calendar-m-1' }))?.props.width)).toBeLessThanOrEqual(40 - 1.2 - 0.24 - 1.6)
  await ui.unmount()
})

test('a press elsewhere, opening another task, closing the task and switching to Settings close the calendar', async ($, on) => {
  const w = await meetingWorld(on)
  const ui = await mountAt($, w, 58)
  await click(ui, 'm-1', AT.title)
  await toggleCalendar(ui, 'm-1')
  await tap(ui, 'edit-m-1', 1, 0, 6)
  expect(await calendarOf(ui, 'm-1')).toBeUndefined()
  expect(await ui.find({ key: 'opened-m-1' })).toBeDefined()

  await toggleCalendar(ui, 'm-1')
  await click(ui, 'm-2', AT.title)
  expect(await calendarOf(ui, 'm-1')).toBeUndefined()
  await click(ui, 'm-1', AT.title)
  expect(await calendarOf(ui, 'm-1')).toBeUndefined()

  await toggleCalendar(ui, 'm-1')
  await click(ui, 'm-1', AT.title)
  await click(ui, 'm-1', AT.title)
  expect(await calendarOf(ui, 'm-1')).toBeUndefined()

  await toggleCalendar(ui, 'm-1')
  await tap(ui, 'settings-icon', 1, 0, 3)
  await tap(ui, 'settings-icon', 1, 0, 3)
  expect(await calendarOf(ui, 'm-1')).toBeUndefined()
  expect(w.fileTasks().every(task => (task as Record<string, unknown>).meetingDate === undefined)).toBe(true)
  await ui.unmount()
})
