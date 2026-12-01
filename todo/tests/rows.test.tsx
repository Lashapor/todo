import { expect, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { groupFitOf, isClearShown, zonesOf } from '../hooks/parts/group'
import type { GroupPart } from '../types'

import {
  ALPHA_FILE,
  AT,
  calendarOf,
  CHAT_A,
  callTool,
  chipSummary,
  CHIP_X,
  CHOICES_WIDTH,
  choose,
  chosen,
  click,
  COLUMNS,
  dateChipOf,
  drawnText,
  groupOf,
  groupTitles,
  headerOf,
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
  pressGroupChip,
  PRIORITY_INDEX,
  rowOf,
  rowProps,
  rows,
  seedInOrder,
  showPriorityCounts,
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
  showPriorityCounts(w)
  const ui = await start($, w)
  const widths = async (status: string) => {
    await ui.resize({ columns: COLUMNS, rows: 1, in: `group-${status}` })
    const header = (await ui.drawn({ in: `group-${status}` })) as unknown as DrawnNode
    return (header.children ?? []).map(child => (typeof child === 'string' ? undefined : child.props?.width))
  }
  const todo = (await widths('todo')).slice(0, 2)
  expect(todo.every(width => typeof width === 'number')).toBe(true)
  expect((await widths('ongoing')).slice(0, 2)).toEqual(todo)
  expect((await widths('finished')).slice(0, 2)).toEqual(todo)
  const todoHeader = (await ui.drawn({ in: 'group-todo' })) as unknown as DrawnNode
  expect(svgsIn((todoHeader.children ?? [])[2] ?? '').map(svg => svg.alt)).toEqual(['Bug', 'High'])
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
    { id: 'h-3', title: 'c', description: '', status: 'todo', priority: 'medium', createdAt: 2 },
    { id: 'h-4', title: 'd', description: '', status: 'ongoing', priority: 'high', type: 'epic', createdAt: 1 },
  ]
  showPriorityCounts(w)
  const ui = await start($, w)
  const header = async (status: string) => {
    await ui.resize({ columns: COLUMNS, rows: 1, in: `group-${status}` })
    return (await ui.drawn({ in: `group-${status}` })) as unknown as DrawnNode
  }
  const todo = await header('todo')
  expect(svgsIn(todo).map(svg => svg.alt).slice(1)).toEqual(['Epic', 'Feature', 'Bug', 'High', 'Medium'])
  const ongoing = await header('ongoing')
  const columns = (node: DrawnNode) => (node.children ?? []).map(child => (typeof child === 'string' ? '' : svgsIn(child).map(svg => svg.alt).join('')))
  expect(columns(ongoing)).toEqual(['Open', '', 'EpicHigh'])
  expect(columns(todo)).toEqual(['Open', '', 'EpicFeatureBugHighMedium'])
  expect(JSON.stringify(todo)).not.toMatch(/"3"/)
  const widths = (node: DrawnNode) => (node.children ?? []).map(child => (typeof child === 'string' ? undefined : child.props?.width))
  expect(widths(ongoing).slice(0, 2)).toEqual(widths(todo).slice(0, 2))
  const chipWidths = (node: DrawnNode) => (((node.children ?? [])[2] as DrawnNode | undefined)?.children ?? []).map(child => (typeof child === 'string' ? undefined : child.props?.width))
  expect(new Set(chipWidths(todo).filter(width => width !== 0.12)).size).toBe(1)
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

const filterSeed = (on: Parameters<typeof world>[0]) => {
  const w = world(on)
  seedInOrder(w, [
    { id: 'f-1', title: 'crash on save', description: 'x', status: 'todo', priority: 'high', type: 'bug', createdAt: 9 },
    { id: 'f-2', title: 'typo in footer', description: 'x', status: 'todo', priority: 'low', type: 'bug', createdAt: 8 },
    { id: 'f-3', title: 'export to csv', description: 'x', status: 'todo', priority: 'high', type: 'feature', createdAt: 7 },
    { id: 'f-4', title: 'new onboarding', description: 'x', status: 'todo', priority: 'medium', type: 'epic', createdAt: 6 },
    { id: 'f-5', title: 'dark logo', description: 'x', status: 'todo', priority: 'low', type: 'feature', createdAt: 5 },
    { id: 'f-6', title: 'busy thing', description: 'x', status: 'ongoing', priority: 'medium', type: 'feature', createdAt: 4 },
  ])
  showPriorityCounts(w)
  return w
}
const todoTitles = (ui: Awaited<ReturnType<typeof start>>) => groupTitles(ui, 'ToDo')

test('a status header counts types then priorities high, medium, low, and draws only the values its tasks have', async ($, on) => {
  const w = filterSeed(on)
  const ui = await start($, w)
  expect(await chipSummary(ui, 'todo')).toEqual(['Epic1', 'Feature2', 'Bug2', 'High2', 'Medium1', 'Low2'])
  expect(await chipSummary(ui, 'ongoing')).toEqual(['Feature1', 'Medium1'])
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'group-ongoing' })
  expect(svgsIn((await ui.drawn({ in: 'group-ongoing' })) as unknown as DrawnNode).map(svg => svg.alt)).toEqual(['Open', 'Feature', 'Medium'])
  await ui.unmount()
})

test('header chips filter the group: same kinds add up, kinds narrow each other, numbers stay totals, the x clears, and chips never fold the group', async ($, on) => {
  const w = filterSeed(on)
  const ui = await start($, w)
  expect((await headerOf(ui, 'todo'))?.hasFilter).toBe(false)
  await pressGroupChip(ui, 'todo', 'Bug')
  expect(await todoTitles(ui)).toEqual(['crash on save', 'typo in footer'])
  expect(await chipSummary(ui, 'todo')).toEqual(['Epic1', 'Feature2', 'Bug2*', 'High2', 'Medium1', 'Low2'])
  expect((await headerOf(ui, 'todo'))?.hasFilter).toBe(true)
  expect((await groupOf(ui, 'todo'))?.isFolded).toBe(false)
  await pressGroupChip(ui, 'todo', 'Bug')
  expect(await todoTitles(ui)).toHaveLength(5)
  expect((await headerOf(ui, 'todo'))?.hasFilter).toBe(false)

  await pressGroupChip(ui, 'todo', 'Bug')
  await pressGroupChip(ui, 'todo', 'Feature')
  expect(await todoTitles(ui)).toEqual(['crash on save', 'typo in footer', 'export to csv', 'dark logo'])
  await pressGroupChip(ui, 'todo', 'High')
  expect(await todoTitles(ui)).toEqual(['crash on save', 'export to csv'])
  expect(await chipSummary(ui, 'todo')).toEqual(['Epic1', 'Feature2*', 'Bug2*', 'High2*', 'Medium1', 'Low2'])
  expect(await chipSummary(ui, 'ongoing')).toEqual(['Feature1', 'Medium1'])
  await pressGroupChip(ui, 'todo', 'clear')
  expect(await todoTitles(ui)).toHaveLength(5)
  expect((await headerOf(ui, 'todo'))?.hasFilter).toBe(false)
  expect(zonesOf((await headerOf(ui, 'todo')) as GroupPart, COLUMNS).some(zone => zone.index === 100)).toBe(false)

  await toggleGroup(ui, 'todo')
  expect((await groupOf(ui, 'todo'))?.isFolded).toBe(true)
  await pressGroupChip(ui, 'todo', 'Low')
  expect((await groupOf(ui, 'todo'))?.isFolded).toBe(false)
  expect(await todoTitles(ui)).toEqual(['typo in footer', 'dark logo'])
  await ui.unmount()
})

test('a selected value no task has any more is dropped, and a filter that hides an opened task closes it', async ($, on) => {
  const w = filterSeed(on)
  const ui = await start($, w)
  await click(ui, 'f-2', AT.title)
  expect(await ui.find({ key: 'opened-f-2' })).toBeDefined()
  await pressGroupChip(ui, 'todo', 'High')
  expect(await ui.find({ key: 'opened-f-2' })).toBeUndefined()
  await pressGroupChip(ui, 'todo', 'High')
  await pressGroupChip(ui, 'todo', 'Epic')
  expect(await todoTitles(ui)).toEqual(['new onboarding'])
  await callTool($, 'todo_update', { taskId: 'f-4', type: 'bug' })
  expect((await headerOf(ui, 'todo'))?.hasFilter).toBe(false)
  expect(await todoTitles(ui)).toHaveLength(5)
  await ui.unmount()
})

test('an opened task that stops matching its group filter from inside its own card is closed, so no hidden card blocks the list', async ($, on) => {
  const w = filterSeed(on)
  const ui = await start($, w)
  await pressGroupChip(ui, 'todo', 'Bug')
  await click(ui, 'f-1', AT.title)
  expect(await ui.find({ key: 'opened-f-1' })).toBeDefined()
  await tap(ui, 'type-chip-f-1', 1, 0, 10)
  expect(w.fileTasks().find(task => task.id === 'f-1')?.type).toBe('epic')
  expect(await ui.find({ key: 'opened-f-1' })).toBeUndefined()
  expect(await todoTitles(ui)).toEqual(['typo in footer'])
  expect((await rowProps(ui, 'f-2') as unknown as { canDrag: boolean }).canDrag).toBe(true)
  await ui.unmount()
})

for (const columns of [58, 50, 40]) {
  test(`a header with six chips and a selection stays one line at ${columns} columns with every chip present`, async ($, on) => {
    const w = filterSeed(on)
    const ui = await start($, w)
    await pressGroupChip(ui, 'todo', 'Bug')
    const width = columns - 1.2
    await ui.resize({ columns: Math.floor(width), rows: 1, in: 'group-todo' })
    const header = (await ui.drawn({ in: 'group-todo' })) as unknown as DrawnNode
    const parts = (header.children ?? []).filter((child): child is DrawnNode => typeof child !== 'string')
    const cluster = parts[2]
    const chips = (cluster?.children ?? []).filter((child): child is DrawnNode => typeof child !== 'string')
    expect(chips.filter(chip => chip.props?.width !== 0.12)).toHaveLength(6)
    const gap = Number(cluster?.props?.columnGap ?? 0)
    const clusterWidth = chips.reduce((sum, chip) => sum + Number(chip.props?.width), 0) + (chips.length - 1) * gap
    const hasClear = isClearShown((await headerOf(ui, 'todo')) as GroupPart, Math.floor(width))
    const used = 0.24 + 0.6 + 0.38 + Number(parts[0]?.props?.width) + Number(parts[1]?.props?.width) + clusterWidth + 2 * 0.8 + (hasClear ? 0.8 + 1.92 : 0)
    expect(used).toBeLessThanOrEqual(Math.floor(width))
    expect(svgsIn(header).map(svg => svg.alt)).toEqual(['Open', 'Epic', 'Feature', 'Bug', 'High', 'Medium', 'Low', ...(hasClear ? ['Clear filter'] : [])])
    await ui.unmount()
  })
}

const chipZones = (props: GroupPart, columns: number) => zonesOf(props, columns).filter(zone => zone.index !== 100)

for (const wantsClear of [false, true]) {
  test(`a chip press never moves the chips${wantsClear ? ', and the x shows where it fits' : ' at a width where the x does not fit, and a second press on the same spot unselects'}`, async ($, on) => {
    const w = filterSeed(on)
    const ui = await start($, w)
    const plain = (await headerOf(ui, 'todo')) as GroupPart
    const selected = { ...plain, hasFilter: true }
    const columns = Array.from({ length: 41 }, (_, index) => 70 - index).find(one => isClearShown(selected, one) === wantsClear && groupFitOf(selected, one).level < 2) ?? 0
    expect(columns).toBeGreaterThan(0)
    const before = chipZones(plain, columns)
    const bug = before[plain.chips.findIndex(chip => chip.label === 'Bug')]
    const x = ((bug?.from ?? 0) + (bug?.to ?? 0)) / 2
    const press = () => ui.pointer({ type: 'down', x: Math.floor(x), y: 0, fine: { x, y: 0.6 }, button: 'left', in: 'group-todo' })
    await ui.resize({ columns, rows: 1, in: 'group-todo' })
    await press()
    const after = (await headerOf(ui, 'todo')) as GroupPart
    expect(after.hasFilter).toBe(true)
    expect(chipZones(after, columns)).toEqual(before)
    expect(groupFitOf(after, columns)).toEqual(groupFitOf(plain, columns))
    expect(zonesOf(after, columns).some(zone => zone.index === 100)).toBe(wantsClear)
    await ui.resize({ columns, rows: 1, in: 'group-todo' })
    expect(svgsIn((await ui.drawn({ in: 'group-todo' })) as unknown as DrawnNode).some(svg => svg.alt === 'Clear filter')).toBe(wantsClear)
    await press()
    expect((await headerOf(ui, 'todo'))?.hasFilter).toBe(false)
    expect((await groupOf(ui, 'todo'))?.isFolded).toBe(false)
    await ui.unmount()
  })
}

const linkWorld = (on: Parameters<typeof world>[0]) => {
  const w = world(on)
  seedInOrder(w, [
    { id: 'k-1', title: 'linked parent', description: 'x', status: 'todo', priority: 'high', createdAt: 3, chat: { session: CHAT_A, at: 5 } },
    { id: 'k-2', title: 'linked kid', description: '', status: 'todo', priority: 'low', createdAt: 4, parentId: 'k-1', chat: { session: CHAT_A, at: 6 } },
    { id: 'k-3', title: 'not linked', description: 'y', status: 'todo', priority: 'low', createdAt: 2 },
    { id: 'k-4', title: 'broken link', description: 'z', status: 'todo', priority: 'low', createdAt: 1, chat: { session: 'local_no/slash', at: 7 } },
  ])
  return w
}
const ID_X = 4

test('a linked ID is drawn as a link and its press opens the chat without touching the card; an unlinked ID behaves as before; a drag from the ID still drags', async ($, on) => {
  const w = linkWorld(on)
  const ui = await start($, w)
  expect(((await ui.find({ key: 'row-k-1' }))?.props.props as { isLinked: boolean }).isLinked).toBe(true)
  expect(((await ui.find({ key: 'row-k-4' }))?.props.props as { isLinked: boolean }).isLinked).toBe(false)
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-k-1' })
  expect(JSON.stringify(await ui.drawn({ in: 'row-k-1' }))).toContain('"color":"suggestion"')
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-k-3' })
  expect(JSON.stringify(await ui.drawn({ in: 'row-k-3' }))).not.toContain('"color":"suggestion"')

  await click(ui, 'k-1', ID_X)
  expect(w.opened).toContain(`open claude://claude.ai/epitaxy/${CHAT_A}`)
  expect(await ui.find({ key: 'opened-k-1' })).toBeUndefined()
  await click(ui, 'k-1', CHIP_X)
  expect(((await ui.find({ key: 'row-k-2' }))?.props.props as { isLinked: boolean }).isLinked).toBe(true)
  const before = w.opened.length
  await click(ui, 'k-3', ID_X)
  expect(await ui.find({ key: 'opened-k-3' })).toBeDefined()
  await click(ui, 'k-3', ID_X)
  await click(ui, 'k-4', ID_X)
  expect(await ui.find({ key: 'opened-k-4' })).toBeDefined()
  await click(ui, 'k-4', ID_X)
  expect(w.opened.length).toBe(before)

  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-k-1' })
  await ui.pointer({ type: 'down', x: ID_X, y: 0, fine: { x: ID_X + 0.5, y: 0.5 }, button: 'left', in: 'row-k-1' })
  await ui.pointer({ type: 'move', x: ID_X, y: 1, fine: { x: ID_X + 0.5, y: 1.4 }, button: 'left', in: 'row-k-1' })
  await ui.pointer({ type: 'move', x: ID_X, y: 5, fine: { x: ID_X + 0.5, y: 5.9 }, button: 'left', in: 'row-k-1' })
  await ui.pointer({ type: 'up', x: ID_X, y: 5, fine: { x: ID_X + 0.5, y: 5.9 }, button: 'left', in: 'row-k-1' })
  expect(w.fileTasks().filter(task => task.parentId === undefined).map(task => task.id)).toEqual(['k-3', 'k-4', 'k-1'])
  expect(w.opened.length).toBe(before)
  await ui.unmount()
})

for (const columns of [58, 52, 40]) {
  test(`the Chat button sits in the action bar only for a linked task, opens the chat, and the bar stays on one line at ${columns} columns`, async ($, on) => {
    const w = linkWorld(on)
    const ui = await mountAt($, w, columns)
    await click(ui, 'k-1', AT.title)
    const bar = (await ui.find({ key: 'card-bar-k-1' })) as unknown as DrawnNode
    const clients = (bar.children ?? []).flatMap(child => (typeof child === 'string' ? [] : child.type === 'Client' ? [child] : (child.children ?? []).filter((inner): inner is DrawnNode => typeof inner !== 'string' && inner.type === 'Client')))
    expect(clients.map(child => child.props?.key)).toEqual(['type-chip-k-1', 'send-new-k-1', 'send-here-k-1', 'go-chat-k-1', 'date-k-1', 'edit-k-1', 'delete-k-1'])
    const widths = clients.reduce((sum, child) => sum + Number(child.props?.width), 0) + clients.length * 0.6
    expect(widths).toBeLessThanOrEqual(columns - 1.2 - 0.24 - 1.6 + 0.84)
    expect(bar.props?.flexWrap).toBeUndefined()
    await tap(ui, 'go-chat-k-1', 1, 0, 8)
    expect(w.opened).toContain(`open claude://claude.ai/epitaxy/${CHAT_A}`)
    await click(ui, 'k-1', AT.title)
    await click(ui, 'k-3', AT.title)
    expect(await ui.find({ key: 'go-chat-k-3' })).toBeUndefined()
    await click(ui, 'k-3', AT.title)
    await click(ui, 'k-4', AT.title)
    expect(await ui.find({ key: 'go-chat-k-4' })).toBeUndefined()
    await ui.unmount()
  })
}
