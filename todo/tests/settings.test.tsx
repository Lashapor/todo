import { expect, test } from 'claude-code/testing'

import {
  AT,
  click,
  COLUMNS,
  DEFAULT_LIST,
  fieldKey,
  groupOf,
  isSectionOpen,
  listOrder,
  menuOf,
  noon,
  openDays,
  openDoneDay,
  openProjectForm,
  openSettings,
  otherSession,
  chipSummary,
  groupTitles,
  headerOf,
  pressChip,
  pressGroupChip,
  seedInOrder,
  start,
  storedStatuses,
  svgsIn,
  tap,
  toggleSection,
  withStatuses,
  world,
  cardKey,
} from './helpers'
import type { DrawnNode } from './helpers'

test('text size settings change the drawn sizes', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 's-1', title: 'size me', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  const sizes = async () => {
    await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-s-1' })
    return JSON.stringify(await ui.drawn({ in: 'row-s-1' }))
  }
  const row = (await ui.find({ key: 'row-s-1' }))?.props.props as { titleSize: string; statusSize: string }
  expect(row).toMatchObject({ titleSize: 'footnote' })
  expect(await sizes()).not.toContain('"size":"heading"')
  expect(await sizes()).not.toContain('"size":"body"')

  await openSettings(ui)
  expect(await ui.find({ key: 'size-title' })).toBeDefined()
  expect(await ui.find({ key: 'row-s-1' })).toBeUndefined()
  await tap(ui, 'size-title', 20, 0, 24)
  await tap(ui, 'size-status', 20, 0, 24)
  expect(w.db.settings).toMatchObject({ title: 'large', description: 'small', status: 'large' })
  await tap(ui, 'settings-icon', 1, 0, 3)

  const drawn = await sizes()
  expect(drawn).toContain('"size":"heading"')
  await click(ui, 's-1', AT.status)
  expect((await ui.find({ key: 'menu-status-s-1' }))?.props.props).toMatchObject({ statusSize: 'body' })
  await ui.unmount()
})

test('status colors default to blue, yellow and green, and a picked color repaints chips and group tints', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'q-1', title: 'todo one', description: '', status: 'todo', priority: 'medium', createdAt: 3 },
    { id: 'q-2', title: 'busy one', description: '', status: 'ongoing', priority: 'medium', createdAt: 2 },
    { id: 'q-3', title: 'done one', description: '', status: 'finished', priority: 'medium', createdAt: 1 },
  ]
  w.db['collapsed:/work/alpha'] = []
  openDoneDay(w, 1)
  const ui = await start($, w)
  const chip = async (id: string) => ((await ui.find({ key: `row-${id}` }))?.props.props as { status: { ink: string; fill: string; edge: string } }).status
  const groupFill = async (status: string) => ((await ui.find({ key: `group-${status}` }))?.props.props as { fill: string }).fill
  expect((await chip('q-1')).ink).toBe('suggestion')
  expect((await chip('q-2')).ink).toBe('warning')
  expect(await chip('q-3')).toEqual({ label: 'Done', ink: 'success', fill: '#1f9d551f', edge: '#1f9d5566', base: '#1f9d55' })
  expect(await groupFill('finished')).toBe('#1f9d5512')
  const blueTint = await groupFill('todo')

  await openSettings(ui)
  await tap(ui, 'color-todo', 13, 0, 21)
  expect(w.db.settings).toMatchObject({ colors: { todo: 'red', ongoing: 'yellow', finished: 'green' } })
  await tap(ui, 'settings-icon', 1, 0, 3)
  expect((await chip('q-1')).ink).toBe('error')
  expect(await groupFill('todo')).not.toBe(blueTint)
  expect(await groupFill('todo')).toBe('#dc3c3d12')
  await click(ui, 'q-1', AT.status)
  const options = ((await menuOf(ui, 'q-1', 'status'))?.props.props as { options: { chip: { ink: string } }[] }).options
  expect(options[0]?.chip.ink).toBe('error')
  await ui.unmount()
})

test('an unknown stored color name falls back to the default', async ($, on) => {
  const w = world(on)
  w.db.settings = { title: 'medium', description: 'medium', status: 'medium', colors: { todo: 'chartreuse', ongoing: 'teal' } }
  w.db['project:/work/alpha'] = [
    { id: 'u-1', title: 'todo one', description: '', status: 'todo', priority: 'medium', createdAt: 2 },
    { id: 'u-2', title: 'busy one', description: '', status: 'ongoing', priority: 'medium', createdAt: 1 },
  ]
  const ui = await start($, w)
  const ink = async (id: string) => ((await ui.find({ key: `row-${id}` }))?.props.props as { status: { ink: string } }).status.ink
  expect(await ink('u-1')).toBe('suggestion')
  expect(await ink('u-2')).toBe('#14998b')
  await ui.unmount()
})

test('text sizes default to small', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'd-1', title: 'small one', description: 'a note', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  expect((await ui.find({ key: 'row-d-1' }))?.props.props).toMatchObject({ titleSize: 'footnote' })
  await click(ui, 'd-1', AT.title)
  expect(JSON.stringify(await ui.find({ key: 'notes-body-d-1' }))).toContain('"size":"footnote"')
  await ui.unmount()
})

test('settings sections start minimized and each expands and collapses on its own', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await tap(ui, 'settings-icon', 1, 0, 3)
  expect(await ui.find({ key: 'settings-done' })).toBeUndefined()
  expect(await isSectionOpen(ui, 'text')).toBe(false)
  await ui.resize({ columns: 30, rows: 2, in: 'section-text' })
  const header = (await ui.drawn({ in: 'section-text' })) as unknown as DrawnNode
  expect(svgsIn(header).map(svg => svg.alt)).toEqual(['Expand'])
  expect(String(svgsIn(header)[0]?.source)).toContain('width="12" height="12" viewBox="0 0 12 12"')
  expect(await ui.find({ type: 'Client', key: 'size-title' })).toBeUndefined()
  expect(await ui.find({ type: 'Client', key: 'color-todo' })).toBeUndefined()
  expect(((await ui.find({ key: 'section-projects' }))?.props.props as { actionLabel: string | null }).actionLabel).toBe('Add project')
  expect(await ui.find({ key: cardKey(w, 'project-row', '/work/alpha') })).toBeUndefined()

  await toggleSection(ui, 'statuses')
  expect(await isSectionOpen(ui, 'statuses')).toBe(true)
  expect(await ui.find({ type: 'Client', key: 'color-todo' })).toBeDefined()
  expect(await ui.find({ type: 'Client', key: 'size-title' })).toBeUndefined()

  await toggleSection(ui, 'projects')
  expect(await ui.find({ key: cardKey(w, 'project-row', '/work/alpha') })).toBeDefined()
  expect(await ui.find({ key: cardKey(w, 'name', '/work/alpha', '-0') })).toBeUndefined()
  await toggleSection(ui, 'projects')
  expect(await ui.find({ key: cardKey(w, 'project-row', '/work/alpha') })).toBeUndefined()

  await openProjectForm(ui)
  expect(await ui.find({ key: 'project-form' })).toBeDefined()
  expect(await ui.find({ key: cardKey(w, 'project-row', '/work/alpha') })).toBeUndefined()
  await ui.unmount()
})

test('section headers are full tinted rows with a small chevron', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await tap(ui, 'settings-icon', 1, 0, 3)
  await ui.resize({ columns: 40, rows: 2, in: 'section-statuses' })
  const header = (await ui.drawn({ in: 'section-statuses' })) as unknown as DrawnNode
  expect(header.props?.backgroundColor).toBe('#7f848e1f')
  expect(String(svgsIn(header)[0]?.source)).toContain('width="12" height="12" viewBox="0 0 12 12"')
  expect((await ui.find({ key: 'section-statuses' }))?.props.width).toBe('100%')
  await ui.unmount()
})

test('a text size changed here keeps a status renamed by another session, and a sync shows the new name', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'v-1', title: 'in review', description: '', status: 'review', priority: 'low', createdAt: 1 }]
  const ui = await start($, w)
  otherSession(w, stored => {
    stored.statuses = stored.statuses.map(one => (one.id === 'review' ? { ...one, name: 'Checking' } : one))
  })
  await openSettings(ui)
  await ui.post({ setting: 'title', step: 'large' }, { in: 'size-title' })
  expect(w.db.settings).toMatchObject({ title: 'large' })
  expect(storedStatuses(w)[2]).toEqual(['review', 'Checking', 'purple'])
  await tap(ui, 'settings-icon', 1, 0, 3)
  await w.clock.advance(2000)
  expect((await groupOf(ui, 'review'))?.label).toBe('Checking')
  await ui.unmount()
})

test('a status renamed here keeps a text size changed by another session', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  otherSession(w, stored => {
    stored.title = 'large'
  })
  await openSettings(ui)
  await ui.input({ key: await fieldKey(ui, /^status-name-review-\d+$/), text: 'Checking' })
  expect(w.db.settings).toMatchObject({ title: 'large' })
  expect(storedStatuses(w)[2]).toEqual(['review', 'Checking', 'purple'])
  await ui.unmount()
})

test('Show task IDs sits in the More section, after Projects', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await tap(ui, 'settings-icon', 1, 0, 3)
  expect(((await ui.find({ key: 'section-more' }))?.props.props as { title: string }).title).toBe('More')
  expect(await isSectionOpen(ui, 'more')).toBe(false)
  await toggleSection(ui, 'text')
  expect(await ui.find({ type: 'Client', key: 'size-title' })).toBeDefined()
  expect(await ui.find({ key: 'show-ids' })).toBeUndefined()

  await toggleSection(ui, 'more')
  expect(await ui.find({ key: 'show-ids' })).toBeDefined()
  const drawn = JSON.stringify(await ui.drawn())
  expect(drawn.indexOf('section-more')).toBeGreaterThan(drawn.indexOf('section-projects'))
  await toggleSection(ui, 'more')
  expect(await ui.find({ key: 'show-ids' })).toBeUndefined()
})

const groupedNow = (w: ReturnType<typeof world>) => (w.db.settings as { groupByDate?: string[] } | undefined)?.groupByDate
const switchLabel = async (ui: Awaited<ReturnType<typeof start>>, status: string) => ((await ui.find({ key: `date-group-${status}` }))?.props.props as { label: string } | undefined)?.label

test('Done is grouped by meeting date by default, and turning it off saves an empty list that stays empty after another settings change and a reload', async ($, on) => {
  const w = world(on)
  await w.clock.set(noon(2026, 3, 20))
  seedInOrder(w, [{ id: 'd-1', title: 'shipped', description: '', status: 'finished', priority: 'low', createdAt: noon(2026, 3, 4) }])
  openDays(w, ['finished@2026-03-04'])
  const ui = await start($, w)
  expect(await listOrder(ui)).toEqual(['day-finished-2026-03-04', 'row-d-1'])
  await openSettings(ui)
  expect(await ui.find({ type: 'Text', text: 'Group by meeting date' })).toBeDefined()
  expect(await Promise.all(['todo', 'ongoing', 'review', 'finished'].map(status => switchLabel(ui, status)))).toEqual(['Off', 'Off', 'Off', 'On'])
  expect(groupedNow(w)).toBeUndefined()

  await pressChip(ui, 'date-group-finished')
  expect(groupedNow(w)).toEqual([])
  expect(await switchLabel(ui, 'finished')).toBe('Off')
  await ui.post({ setting: 'title', step: 'large' }, { in: 'size-title' })
  expect(groupedNow(w)).toEqual([])
  await tap(ui, 'settings-icon', 1, 0, 3)
  await ui.unmount()

  const again = await start($, w)
  expect(groupedNow(w)).toEqual([])
  expect(await listOrder(again)).toEqual(['row-d-1'])
  await openSettings(again)
  expect(await switchLabel(again, 'finished')).toBe('Off')
  await again.unmount()
})

test('All and None group every status or none, and a single status can be grouped on its own', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await openSettings(ui)
  await pressChip(ui, 'date-group-review')
  expect(groupedNow(w)).toEqual(['review', 'finished'])
  await pressChip(ui, 'date-group-all')
  expect(groupedNow(w)).toEqual(['todo', 'ongoing', 'review', 'finished'])
  expect(await Promise.all(['todo', 'ongoing', 'review', 'finished'].map(status => switchLabel(ui, status)))).toEqual(['On', 'On', 'On', 'On'])
  await pressChip(ui, 'date-group-none')
  expect(groupedNow(w)).toEqual([])
  await pressChip(ui, 'date-group-ongoing')
  expect(groupedNow(w)).toEqual(['ongoing'])
  expect(await Promise.all(['todo', 'ongoing', 'review', 'finished'].map(status => switchLabel(ui, status)))).toEqual(['Off', 'On', 'Off', 'Off'])
  await ui.unmount()
})

test('removing a status drops it from the grouped list, and a new status starts ungrouped', async ($, on) => {
  const w = world(on)
  withStatuses(w, [...DEFAULT_LIST.slice(0, 3), { id: 'qa', name: 'QA', color: 'teal' }, DEFAULT_LIST[3] ?? { id: 'finished', name: 'Done', color: 'green' }])
  const ui = await start($, w)
  await openSettings(ui)
  await pressChip(ui, 'date-group-all')
  expect(groupedNow(w)).toEqual(['todo', 'ongoing', 'review', 'qa', 'finished'])
  await pressChip(ui, 'status-remove-qa')
  await pressChip(ui, 'status-remove-confirm-qa')
  expect(groupedNow(w)).toEqual(['todo', 'ongoing', 'review', 'finished'])
  expect(await ui.find({ key: 'date-group-qa' })).toBeUndefined()

  await ui.input({ key: await fieldKey(ui, /^status-name-new-\d+$/), text: 'Blocked' })
  expect(storedStatuses(w).map(one => one[0])).toContain('blocked')
  expect(groupedNow(w)).toEqual(['todo', 'ongoing', 'review', 'finished'])
  expect(await switchLabel(ui, 'blocked')).toBe('Off')
  await ui.unmount()
})

test('priority counts are hidden by default, Show priority counts in More turns them on and back off, a hidden priority selection stops filtering and returns with them, and the switch survives a reload', async ($, on) => {
  const w = world(on)
  seedInOrder(w, [
    { id: 'p-1', title: 'crash on save', description: '', status: 'todo', priority: 'high', type: 'bug', createdAt: 3 },
    { id: 'p-2', title: 'pricing copy', description: '', status: 'todo', priority: 'low', type: 'feature', createdAt: 2 },
  ])
  const ui = await start($, w)
  expect(await chipSummary(ui, 'todo')).toEqual(['Feature1', 'Bug1'])
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'group-todo' })
  const header = (await ui.drawn({ in: 'group-todo' })) as unknown as DrawnNode
  const cluster = ((header.children ?? [])[2] as DrawnNode | undefined)?.children ?? []
  expect(cluster.filter(child => typeof child !== 'string' && child.props?.width === 0.12)).toHaveLength(0)
  expect(svgsIn(header).map(svg => svg.alt)).toEqual(['Open', 'Feature', 'Bug'])

  await openSettings(ui)
  expect(await ui.find({ type: 'Text', text: 'Show priority counts' })).toBeDefined()
  expect(((await ui.find({ key: 'show-priorities' }))?.props.props as { label: string }).label).toBe('Off')
  await pressChip(ui, 'show-priorities')
  expect((w.db.settings as { showPriorities?: boolean }).showPriorities).toBe(true)
  await tap(ui, 'settings-icon', 1, 0, 3)
  expect(await chipSummary(ui, 'todo')).toEqual(['Feature1', 'Bug1', 'High1', 'Low1'])
  await pressGroupChip(ui, 'todo', 'High')
  expect(await groupTitles(ui, 'ToDo')).toEqual(['crash on save'])

  await tap(ui, 'settings-icon', 1, 0, 3)
  await pressChip(ui, 'show-priorities')
  await tap(ui, 'settings-icon', 1, 0, 3)
  expect(await groupTitles(ui, 'ToDo')).toEqual(['crash on save', 'pricing copy'])
  expect((await headerOf(ui, 'todo'))?.hasFilter).toBe(false)
  expect(await chipSummary(ui, 'todo')).toEqual(['Feature1', 'Bug1'])

  await tap(ui, 'settings-icon', 1, 0, 3)
  await pressChip(ui, 'show-priorities')
  await tap(ui, 'settings-icon', 1, 0, 3)
  expect(await chipSummary(ui, 'todo')).toEqual(['Feature1', 'Bug1', 'High1*', 'Low1'])
  expect(await groupTitles(ui, 'ToDo')).toEqual(['crash on save'])
  await ui.unmount()

  const again = await start($, w)
  expect((w.db.settings as { showPriorities?: boolean }).showPriorities).toBe(true)
  expect(await chipSummary(again, 'todo')).toEqual(['Feature1', 'Bug1', 'High1*', 'Low1'])
  await again.unmount()
})
