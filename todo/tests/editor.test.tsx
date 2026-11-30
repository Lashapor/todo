import { expect, test } from 'claude-code/testing'

import {
  ALPHA_FILE,
  AT,
  click,
  COLUMNS,
  editorKey,
  hrefsOf,
  isOpen,
  openCreate,
  openEditor,
  openSettings,
  PANE,
  paneLinks,
  press,
  start,
  submitCreate,
  svgsIn,
  tap,
  textSizesIn,
  typeIn,
  world,
} from './helpers'
import type { DrawnNode } from './helpers'

test('a markdown title and description draw with styles, and the description switches between read and edit', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    {
      id: 'md-1',
      title: '# Fix **login** with `token`',
      description: '## Steps\n- open *the* page\n1. click [here](https://x.dev)\n> careful\n```\nnpm test\n```\n---\nplain ~~old~~ text',
      status: 'todo',
      priority: 'medium',
      createdAt: 1,
    },
  ]
  const ui = await start($, w)
  await ui.resize({ columns: COLUMNS, rows: 1, in: 'row-md-1' })
  const title = JSON.stringify(await ui.drawn({ in: 'row-md-1' }))
  expect(title).not.toContain('# Fix')
  expect(title).toMatch(/"weight":"semibold"[^}]*\}[^]*login/)
  expect(title).toContain('"mono":true')

  await click(ui, 'md-1', AT.title)
  expect(await ui.find({ key: 'description-md-1' })).toBeUndefined()
  const pane = JSON.stringify(await ui.drawn())
  expect(pane).toContain('"type":"Link"')
  expect(pane).toContain('"href":"https://x.dev"')
  expect(pane).toContain('Steps')
  expect(pane).toContain('npm test')
  expect(pane).not.toContain('](')
  expect(pane).not.toContain('```')

  await tap(ui, 'edit-md-1', 1, 0, 6)
  expect(await ui.find({ key: 'description-md-1' })).toBeDefined()
  expect((await ui.find({ key: 'title-md-1' }))?.props.rows).toBe(2)
  expect((await ui.find({ key: 'description-md-1' }))?.type).toBe('Input')
  expect((await ui.find({ key: 'description-md-1' }))?.props.rows).toBe(10)
  await ui.input({ key: 'description-md-1', text: '**done**' })
  expect(await ui.find({ key: 'description-md-1' })).toBeUndefined()
  expect(await ui.find({ key: 'notes-md-1' })).toBeDefined()
  await ui.unmount()
})

test('the description field grows with its text up to 70% of the pane, then scrolls, and the read view shows the whole text', async ($, on) => {
  const w = world(on)
  const long = Array.from({ length: 100 }, (_, index) => `line ${index}`).join('\n')
  w.db['project:/work/alpha'] = [
    { id: 'l-1', title: 'long notes', description: long, status: 'todo', priority: 'medium', createdAt: 2 },
    { id: 's-1', title: 'short notes', description: '', status: 'todo', priority: 'medium', createdAt: 1 },
  ]
  const ui = await start($, w)
  const cap = Math.floor(PANE.props.scroll.bodyRows * 0.7)

  await click(ui, 's-1', AT.title)
  expect((await ui.find({ key: 'description-s-1' }))?.props.rows).toBe(2)
  await ui.input({ key: 'description-s-1', text: 'one\ntwo\nthree\nfour', kind: 'change' })
  expect((await ui.find({ key: 'description-s-1' }))?.props.rows).toBe(5)
  await click(ui, 's-1', AT.title)

  await click(ui, 'l-1', AT.title)
  const body = JSON.stringify(await ui.find({ key: 'notes-body-l-1' }))
  expect(body).toContain('line 0')
  expect(body).toContain('line 99')
  await tap(ui, 'edit-l-1', 1, 0, 6)
  expect((await ui.find({ key: 'description-l-1' }))?.props.rows).toBe(cap)
  await ui.press({ key: 'plain-l-1' })
  expect((await ui.find({ key: 'description-l-1' }))?.props.props).toMatchObject({ maxRows: cap })
  await ui.unmount()
})

test('the description editor types text and applies Cmd+B, Cmd+I, Cmd+E, Cmd+Shift+X, with undo and redo', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  const { id, text } = await openEditor(ui, w, 'styled')
  expect((await ui.find({ key: editorKey(id) }))?.type).toBe('Client')
  expect(await ui.find({ type: 'Text', text: /⌘B bold/ })).toBeDefined()

  await typeIn(ui, id, 'make it')
  expect(await text()).toBe('make it')
  await press(ui, id, 'left', { shift: true })
  await press(ui, id, 'left', { shift: true })
  await press(ui, id, 'b', { meta: true })
  expect(await text()).toBe('make **it**')
  await press(ui, id, 'b', { meta: true })
  expect(await text()).toBe('make it')
  await press(ui, id, 'a', { ctrl: true })
  await press(ui, id, 'i', { ctrl: true })
  expect(await text()).toBe('*make it*')
  await press(ui, id, 'z', { meta: true })
  expect(await text()).toBe('make it')
  await press(ui, id, 'z', { meta: true, shift: true })
  expect(await text()).toBe('*make it*')
  await press(ui, id, 'end')
  await typeIn(ui, id, ' ')
  await press(ui, id, 'e', { meta: true })
  expect(await text()).toBe('*make it* `code`')
  await press(ui, id, 'right')
  await press(ui, id, 'right')
  await press(ui, id, 'x', { meta: true, shift: true })
  expect(await text()).toBe('*make it* `code`~~text~~')
  await ui.unmount()
})

test('the description editor makes links and lists, continues lists on Enter, and ends a list on an empty item', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  const { id, text } = await openEditor(ui, w, 'lists')

  await typeIn(ui, id, 'docs')
  await press(ui, id, 'a', { meta: true })
  await press(ui, id, 'k', { meta: true })
  expect(await text()).toBe('[docs](url)')
  await typeIn(ui, id, 'https://x.dev')
  expect(await text()).toBe('[docs](https://x.dev)')

  await press(ui, id, 'a', { meta: true })
  await press(ui, id, 'backspace')
  expect(await text()).toBe('')
  await typeIn(ui, id, 'one')
  await press(ui, id, '8', { meta: true, shift: true })
  expect(await text()).toBe('- one')
  await typeIn(ui, id, '\ntwo\n')
  expect(await text()).toBe('- one\n- two\n- ')
  await press(ui, id, 'return')
  expect(await text()).toBe('- one\n- two\n')
  await press(ui, id, 'a', { meta: true })
  await press(ui, id, '7', { meta: true, shift: true })
  expect(await text()).toBe('1. one\n2. two\n')
  await press(ui, id, 'down', { meta: true })
  await typeIn(ui, id, '3. three\n')
  expect(await text()).toBe('1. one\n2. two\n3. three\n4. ')
  await press(ui, id, 'tab')
  expect(await text()).toBe('1. one\n2. two\n3. three\n  4. ')
  await press(ui, id, 'tab', { shift: true })
  expect(await text()).toBe('1. one\n2. two\n3. three\n4. ')
  await press(ui, id, 'backspace', { meta: true })
  expect(await text()).toBe('1. one\n2. two\n3. three\n')
  await ui.unmount()
})

test('Cmd+Enter leaves the editor for the rendered view, Cmd+C copies, and the toggle swaps between the editor and the native field', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  const { id, text } = await openEditor(ui, w, 'done')
  await typeIn(ui, id, 'copy me')
  await press(ui, id, 'a', { meta: true })
  await press(ui, id, 'c', { meta: true })
  expect(w.copied).toEqual(['copy me'])

  await ui.press({ key: `plain-${id}` })
  expect((await ui.find({ key: editorKey(id) }))?.type).toBe('Input')
  expect((await ui.find({ key: editorKey(id) }))?.props.value).toBe('copy me')
  await ui.input({ key: editorKey(id), text: 'pasted\ntext', kind: 'change' })
  expect(await text()).toBe('pasted\ntext')
  await ui.press({ key: `plain-${id}` })
  expect((await ui.find({ key: editorKey(id) }))?.type).toBe('Client')
  expect(((await ui.find({ key: editorKey(id) }))?.props.props as { text: string }).text).toBe('pasted\ntext')

  await ui.resize({ columns: 60, rows: 6, in: editorKey(id) })
  await press(ui, id, 'return', { meta: true })
  expect(await ui.find({ key: editorKey(id) })).toBeUndefined()
  expect(await ui.find({ key: `notes-${id}` })).toBeDefined()
  await ui.unmount()
})

test('the editor grows with its lines up to 70% of the pane and shows the caret and selection', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  const { id } = await openEditor(ui, w, 'tall')
  const height = async () => {
    await ui.resize({ columns: 60, rows: 6, in: editorKey(id) })
    return ((await ui.drawn({ in: editorKey(id) })) as unknown as DrawnNode).props?.height as number
  }
  const small = await height()
  await typeIn(ui, id, 'a\nb\nc\nd\ne\n')
  const grown = await height()
  expect(grown).toBeGreaterThan(small)
  for (let line = 0; line < 60; line += 1) await press(ui, id, 'return')
  const capped = await height()
  expect(capped).toBeLessThanOrEqual(Math.floor(PANE.props.scroll.bodyRows * 0.7) + 1)
  expect(JSON.stringify(await ui.drawn({ in: editorKey(id) }))).toContain('"backgroundColor":"#2f6fed"')
  await press(ui, id, 'up', { meta: true })
  await press(ui, id, 'right', { shift: true })
  expect(JSON.stringify(await ui.drawn({ in: editorKey(id) }))).toContain('"backgroundColor":"#2f6fed40"')
  await ui.unmount()
})

test('the create form description is a native field by default, and with shortcuts on Cmd+Enter creates the task', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await openCreate(ui)
  await ui.input({ key: 'new-0', text: 'from shortcuts', kind: 'change' })
  const field = 'create-description-0'
  expect((await ui.find({ key: field }))?.type).toBe('Input')
  await ui.press({ key: 'plain-create' })
  expect((await ui.find({ key: field }))?.type).toBe('Client')
  await ui.resize({ columns: 60, rows: 6, in: field })
  await typeIn(ui, 'create', 'urgent', field)
  await press(ui, 'create', 'a', { meta: true }, field)
  await press(ui, 'create', 'b', { meta: true }, field)
  await press(ui, 'create', 'return', { meta: true }, field)
  expect(w.fileTasks()[0]).toMatchObject({ title: 'from shortcuts', description: '**urgent**' })
  expect(await ui.find({ key: field })).toBeUndefined()
  await ui.unmount()
})

test('a click places the caret and a drag selects in the description editor', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  const { id, text } = await openEditor(ui, w, 'clicks')
  await typeIn(ui, id, 'abcdef')
  const at = (column: number) => 0.6 + column * 0.95
  await ui.pointer({ type: 'down', x: 3, y: 0, fine: { x: at(3), y: 0.8 }, button: 'left', in: editorKey(id) })
  await ui.pointer({ type: 'up', x: 3, y: 0, fine: { x: at(3), y: 0.8 }, button: 'left', in: editorKey(id) })
  await typeIn(ui, id, 'X')
  expect(await text()).toBe('abcXdef')
  await ui.pointer({ type: 'down', x: 1, y: 0, fine: { x: at(1), y: 0.8 }, button: 'left', in: editorKey(id) })
  await ui.pointer({ type: 'move', x: 4, y: 0, fine: { x: at(4), y: 0.8 }, button: 'left', in: editorKey(id) })
  await ui.pointer({ type: 'up', x: 4, y: 0, fine: { x: at(4), y: 0.8 }, button: 'left', in: editorKey(id) })
  await press(ui, id, 'b', { meta: true })
  expect(await text()).toBe('a**bcX**def')
  await ui.unmount()
})

test('links in a description are Link nodes in the pane tree, and the Description size reaches its text', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'lk-1', title: 'with links', description: 'Read [the spec](https://example.com/spec) first.\nThen https://example.com/plain please.', status: 'todo', priority: 'medium', createdAt: 1 },
  ]
  const ui = await start($, w)
  await click(ui, 'lk-1', AT.title)
  const pane = (await ui.drawn()) as unknown as DrawnNode
  expect(paneLinks(pane).map(link => link.href)).toEqual(['https://example.com/spec', 'https://example.com/plain'])
  const body = (await ui.find({ key: 'notes-body-lk-1' })) as unknown as DrawnNode
  expect(new Set(textSizesIn(body))).toEqual(new Set(['footnote']))

  await openSettings(ui)
  await tap(ui, 'size-description', 20, 0, 24)
  await tap(ui, 'settings-icon', 1, 0, 3)
  if ((await ui.find({ key: 'notes-body-lk-1' })) === undefined) await click(ui, 'lk-1', AT.title)
  const larger = (await ui.find({ key: 'notes-body-lk-1' })) as unknown as DrawnNode
  expect(new Set(textSizesIn(larger))).toEqual(new Set(['heading']))
  await ui.unmount()
})

test('only the Edit chip in the action bar switches to edit mode, and empty descriptions still work', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'ed-1', title: 'has text', description: 'some [link](https://example.com) text', status: 'todo', priority: 'medium', createdAt: 2 },
    { id: 'ed-2', title: 'no text', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  await click(ui, 'ed-1', AT.title)
  expect(JSON.stringify(await ui.find({ key: 'card-bar-ed-1' }))).toContain('"key":"edit-ed-1"')
  expect(JSON.stringify(await ui.find({ key: 'card-body-ed-1' }))).not.toContain('edit-ed-1')
  expect((await ui.findAll({ type: 'Button' })).filter(button => String(button.key).includes('ed-1'))).toEqual([])
  expect(((await ui.find({ key: 'edit-ed-1' }))?.props.props as { label: string }).label).toBe('Edit')
  await ui.resize({ columns: 8, rows: 1, in: 'edit-ed-1' })
  const chip = (await ui.drawn({ in: 'edit-ed-1' })) as unknown as DrawnNode
  expect(svgsIn(chip).map(svg => svg.alt)).toEqual(['Edit'])
  expect(await ui.find({ key: 'description-ed-1' })).toBeUndefined()
  await tap(ui, 'edit-ed-1', 1, 0, 8)
  expect(await ui.find({ key: 'description-ed-1' })).toBeDefined()
  await ui.input({ key: 'description-ed-1', text: 'changed' })
  expect(await ui.find({ key: 'description-ed-1' })).toBeUndefined()
  expect(await ui.find({ key: 'notes-body-ed-1' })).toBeDefined()

  await click(ui, 'ed-1', AT.title)
  await click(ui, 'ed-2', AT.title)
  expect(await ui.find({ key: 'description-ed-2' })).toBeDefined()
  await ui.input({ key: 'description-ed-2', text: '' })
  expect(await ui.find({ key: 'description-ed-2' })).toBeUndefined()
  const empty = (await ui.find({ key: 'notes-ed-2' })) as unknown as DrawnNode
  const [emptyTitle, emptyBody] = (empty.children ?? []) as DrawnNode[]
  expect(JSON.stringify(emptyTitle)).toContain('no text')
  expect(JSON.stringify(await ui.find({ key: 'card-bar-ed-2' }))).toContain('"key":"edit-ed-2"')
  expect(JSON.stringify(emptyBody)).toContain('Add a description')
  expect(JSON.stringify(emptyBody)).toContain('"dimColor":true')
  await ui.unmount()
})

test('link addresses are normalised when drawn, the visible text stays as typed', async ($, on) => {
  expect(hrefsOf('see http://a.dev/x now')).toEqual([['http://a.dev/x', 'https://a.dev/x']])
  expect(hrefsOf('[b](example.com/x)')).toEqual([['b', 'https://example.com/x']])
  expect(hrefsOf('[c](www.example.com)')).toEqual([['c', 'https://www.example.com']])
  expect(hrefsOf('[d](http://plain.dev)')).toEqual([['d', 'https://plain.dev']])
  expect(hrefsOf('[m](mailto:me@x.dev) [f](file:///tmp/a) [k](claude://code/new) [h](#top)')).toEqual([
    ['m', 'mailto:me@x.dev'],
    ['f', 'file:///tmp/a'],
    ['k', 'claude://code/new'],
    ['h', '#top'],
  ])
  expect(hrefsOf('go to www.example.com/page today')).toEqual([['www.example.com/page', 'https://www.example.com/page']])
  expect(hrefsOf('edit matcher.ts and index.html, not links')).toEqual([])
  expect(hrefsOf('end https://x.dev/a. then (https://x.dev/b), https://x.dev/c; https://x.dev/d: https://x.dev/e! https://x.dev/f?')).toEqual([
    ['https://x.dev/a', 'https://x.dev/a'],
    ['https://x.dev/b', 'https://x.dev/b'],
    ['https://x.dev/c', 'https://x.dev/c'],
    ['https://x.dev/d', 'https://x.dev/d'],
    ['https://x.dev/e', 'https://x.dev/e'],
    ['https://x.dev/f', 'https://x.dev/f'],
  ])

  const w = world(on)
  const description = 'old http://old.dev/page and [site](example.com)'
  w.db['project:/work/alpha'] = [{ id: 'nl-1', title: 'normalise', description, status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await click(ui, 'nl-1', AT.title)
  const pane = (await ui.drawn()) as unknown as DrawnNode
  expect(paneLinks(pane).map(link => link.href)).toEqual(['https://old.dev/page', 'https://example.com'])
  expect(JSON.stringify(pane)).toContain('http://old.dev/page')
  expect(w.fileTasks()[0]?.description ?? description).toBe(description)
  await ui.unmount()
})

const fieldProps = async (ui: Awaited<ReturnType<typeof start>>, key: string) => {
  const field = await ui.find({ key })
  return { key: field?.key, value: field?.props.value, rows: field?.props.rows }
}

test('fast typing in an opened task never changes the drawn value, a sync tick keeps it, and the text is saved after a pause and on close', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 'ft-1', title: 'quick', description: '', status: 'todo', priority: 'medium', createdAt: 2 },
    { id: 'ft-2', title: 'other', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  const ui = await start($, w)
  await click(ui, 'ft-1', AT.title)
  const key = 'description-ft-1'
  const before = await fieldProps(ui, key)
  expect(before).toMatchObject({ key, value: '' })
  const writesAt = w.files[ALPHA_FILE]?.mtime
  let typed = ''
  for (const char of 'abc def') {
    typed += char
    await ui.input({ key, text: typed, kind: 'change' })
    expect(await fieldProps(ui, key)).toEqual(before)
  }
  expect(w.files[ALPHA_FILE]?.mtime).toBe(writesAt)
  await w.clock.advance(2000)
  expect(await fieldProps(ui, key)).toEqual(before)
  expect(w.fileTasks().find(task => task.id === 'ft-1')?.description).toBe('abc def')

  for (const char of '\nmore') {
    typed += char
    await ui.input({ key, text: typed, kind: 'change' })
    expect((await fieldProps(ui, key)).value).toBe('')
  }
  expect((await fieldProps(ui, key)).rows).toBe(3)
  const file = JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { tasks: { id: string; description: string }[] }
  w.writeFile(ALPHA_FILE, { ...file, tasks: file.tasks.map(task => (task.id === 'ft-1' ? { ...task, description: 'from elsewhere' } : task)) })
  await w.clock.advance(2000)
  expect((await fieldProps(ui, key)).value).toBe('')
  typed += '!'
  await ui.input({ key, text: typed, kind: 'change' })
  await click(ui, 'ft-2', AT.title)
  expect(w.fileTasks().find(task => task.id === 'ft-1')?.description).toBe('abc def\nmore!')

  await click(ui, 'ft-1', AT.title)
  await tap(ui, 'edit-ft-1', 1, 0, 6)
  expect((await fieldProps(ui, key)).value).toBe('abc def\nmore!')
  await ui.unmount()
})

test('the title field keeps its drawn value while typing and Enter saves the last text at once', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'tt-1', title: 'start', description: 'x', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await click(ui, 'tt-1', AT.title)
  await tap(ui, 'edit-tt-1', 1, 0, 6)
  const key = 'title-tt-1'
  for (const text of ['start ', 'start n', 'start no', 'start now']) {
    await ui.input({ key, text, kind: 'change' })
    expect((await fieldProps(ui, key)).value).toBe('start')
  }
  await ui.input({ key, text: 'start now!', kind: 'submit' })
  expect(w.fileTasks()[0]?.title).toBe('start now!')
  expect(await isOpen(ui, 'tt-1')).toBe(false)
  await ui.unmount()
})

test('the create form fields keep their drawn value while typing and the task gets the last text', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await openCreate(ui)
  for (const text of ['n', 'ne', 'new', 'new one']) {
    await ui.input({ key: 'new-0', text, kind: 'change' })
    expect((await fieldProps(ui, 'new-0')).value).toBe('')
  }
  for (const text of ['d', 'de\n', 'de\ns']) {
    await ui.input({ key: 'create-description-0', text, kind: 'change' })
    expect((await fieldProps(ui, 'create-description-0')).value).toBe('')
  }
  expect((await fieldProps(ui, 'create-description-0')).rows).toBe(3)
  await w.clock.advance(2000)
  expect((await fieldProps(ui, 'new-0')).value).toBe('')
  await submitCreate(ui)
  expect(w.fileTasks()[0]).toMatchObject({ title: 'new one', description: 'de\ns' })
  await openCreate(ui)
  expect((await fieldProps(ui, 'new-1')).value).toBe('')
  await ui.unmount()
})

test('the shortcuts editor keeps its text and caret through more than eight fast keys, sync ticks and the delayed save', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  const { id, text } = await openEditor(ui, w, 'burst')
  const propsText = async () => ((await ui.find({ key: editorKey(id) }))?.props.props as { text: string }).text
  await typeIn(ui, id, 'abcdefghijkl')
  expect(await propsText()).toBe('')
  await w.clock.advance(2000)
  await typeIn(ui, id, 'mnop')
  expect(await propsText()).toBe('')
  await press(ui, id, 'left')
  await typeIn(ui, id, 'X')
  expect(await text()).toBe('abcdefghijklmnoXp')
  expect(JSON.stringify(await ui.drawn({ in: editorKey(id) }))).toContain('abcdefghijklmnoX')
  await ui.unmount()
})
