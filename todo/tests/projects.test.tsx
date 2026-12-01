import { expect, test } from 'claude-code/testing'

import {
  addProject,
  ALPHA_FILE,
  AT,
  chipName,
  click,
  expandProjects,
  HOME,
  newTask,
  openSettings,
  pick,
  pressChip,
  projectNames,
  rowOf,
  start,
  tap,
  taskFile,
  world,
  cardKey,
} from './helpers'

test('old project keys are seeded into the registry, and picking a project shows its tasks', async ($, on) => {
  const w = world(on, '/work/alpha', { isFresh: true })
  w.db['project:/work/gamma'] = [{ id: 'g-1', title: 'gamma task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  const registry = w.db.projects as { id: string; name: string; root: string; file: string }[]
  expect(registry.map(entry => entry.root)).toEqual([null, '/work/gamma'])
  expect(registry.find(entry => entry.root === '/work/gamma')?.file).toBe(`${HOME}/ToDo/gamma.json`)
  expect(await rowOf(ui, /gamma task/)).toBeUndefined()

  await tap(ui, 'project-chip', 2, 0, 12)
  const options = ((await ui.find({ key: 'menu-project-projects' }))?.props.props as { options: { label: string }[] }).options
  const gamma = options.findIndex(option => option.label === 'gamma')
  await pick(ui, 'projects', 'project', gamma)
  expect(await rowOf(ui, /gamma task/)).toBeDefined()
  expect(await ui.find({ key: 'menu-project-projects' })).toBeUndefined()
  expect(w.db['active:/work/alpha']).toBe('/work/gamma')

  await click(ui, 'g-1', AT.select)
  await pressChip(ui, 'bulk-new')
  expect(w.opened[0]).toContain(`folder=${encodeURIComponent('/work/gamma')}`)
  await ui.unmount()
})

test('changing a project file path loads an existing file or writes a new one', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'p-1', title: 'moving task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)

  const fresh = '/data/alpha-tasks.json'
  await ui.input({ key: cardKey(w, 'path', '/work/alpha', '-0'), text: fresh })
  expect(w.fileTasks(fresh).map(task => task.title)).toEqual(['moving task'])
  expect(w.files[ALPHA_FILE]).toBeDefined()
  expect((w.db.projects as { id: string; file: string }[]).find(entry => entry.id === '/work/alpha')?.file).toBe(fresh)

  const existing = '/data/other.json'
  w.writeFile(existing, {
    version: 1,
    project: { id: 'x', name: 'x', root: null },
    tasks: [{ id: 'e-1', title: 'from the other file', description: '', status: 'ongoing', priority: 'low', createdAt: 3 }],
    collapsed: [],
  })
  await ui.input({ key: cardKey(w, 'path', '/work/alpha', '-1'), text: existing })
  await tap(ui, 'settings-icon', 1, 0, 3)
  expect(await rowOf(ui, /from the other file/)).toBeDefined()
  expect(await rowOf(ui, /moving task/)).toBeUndefined()

  await newTask(ui, 'saved to other')
  expect(w.fileTasks(existing).map(task => task.title)).toContain('saved to other')
  expect(w.fileTasks(fresh).map(task => task.title)).toEqual(['moving task'])
  await ui.unmount()
})

test('a project added by name or by file shows up in the registry and can be removed', async ($, on) => {
  const w = world(on)
  w.writeFile('/data/shared.json', {
    version: 1,
    project: { id: 'shared-1', name: 'Shared list', root: null },
    tasks: [],
    collapsed: [],
  })
  const ui = await start($, w)
  await openSettings(ui)
  await addProject(ui, 'Side Ideas')
  await addProject(ui, '', '/data/shared.json')
  const registry = w.db.projects as { id: string; name: string; root: string | null; file: string }[]
  expect(registry.find(entry => entry.name === 'Side Ideas')).toMatchObject({ root: null, file: `${HOME}/ToDo/side-ideas.json` })
  expect(registry.find(entry => entry.name === 'Shared list')).toMatchObject({ id: 'shared-1', file: '/data/shared.json' })
  expect(await ui.find({ key: cardKey(w, 'remove', '/work/alpha') })).toBeDefined()

  await expandProjects(ui)
  await tap(ui, cardKey(w, 'remove', 'shared-1'), 1, 0, 8)
  expect((w.db.projects as { name: string }[]).map(entry => entry.name)).toEqual(['Default', 'alpha', 'Side Ideas', 'Shared list'])
  await pressChip(ui, cardKey(w, 'delete-confirm', 'shared-1'))
  expect((w.db.projects as { name: string }[]).map(entry => entry.name)).toEqual(['Default', 'alpha', 'Side Ideas'])
  expect(w.files['/data/shared.json']).toBeDefined()
  await ui.unmount()
})

test('a fresh install shows the Default project, makes no project for the folder and writes no file until its first task', async ($, on) => {
  const w = world(on, '/work/alpha', { isFresh: true })
  const ui = await start($, w)
  expect(((await ui.find({ key: 'project-chip' }))?.props.props as { name: string }).name).toBe('Default')
  expect(Object.keys(w.files)).toEqual([])
  expect((w.db.projects as { id: string; root: string | null; file: string }[]).map(entry => [entry.id, entry.root, entry.file])).toEqual([['default', null, `${HOME}/ToDo/default.json`]])
  expect((w.db.projects as { isDefault?: true }[])[0]?.isDefault).toBe(true)
  await newTask(ui, 'first one')
  expect((w.db.projects as { root: string | null }[]).map(entry => entry.root)).toEqual([null])
  expect(w.fileTasks(`${HOME}/ToDo/default.json`).map(task => task.title)).toEqual(['first one'])
  expect((await rowOf(ui, /first one/))?.props.title).toBe('first one')
  await ui.unmount()
})

test('a removed folder project stays removed in the next session, its tasks kept', async ($, on) => {
  const w = world(on)
  w.db['project:/work/gamma'] = [{ id: 'g-1', title: 'gamma task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)
  await tap(ui, cardKey(w, 'remove', '/work/gamma'), 1, 0, 8)
  await pressChip(ui, cardKey(w, 'delete-confirm', '/work/gamma'))
  await ui.unmount()

  await $.session.start({ cwd: w.place.root, surface: 'desktop', isInteractive: true })
  expect((w.db.projects as { root: string | null }[]).map(entry => entry.root)).toEqual([null, '/work/alpha'])
  expect(w.db['project:/work/gamma']).toBeDefined()
})

test('the Save button stores a typed path', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'v-1', title: 'saved task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)
  await ui.input({ key: cardKey(w, 'path', '/work/alpha', '-0'), text: '~/Notes/alpha.json', kind: 'change' })
  expect((await ui.find({ key: cardKey(w, 'path', '/work/alpha', '-0') }))?.props.value).toBe(ALPHA_FILE)
  await pressChip(ui, cardKey(w, 'project-save', '/work/alpha'))
  expect((w.db.projects as { id: string; file: string }[]).find(entry => entry.id === '/work/alpha')?.file).toBe(`${HOME}/Notes/alpha.json`)
  expect(w.files[`${HOME}/Notes/alpha.json`]).toBeDefined()
  await ui.unmount()
})

test('renaming a project changes the chip, the menu, the registry and the file name only', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'r-1', title: 'keep me', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)
  await ui.input({ key: cardKey(w, 'name', '/work/alpha', '-0'), text: '   ' })
  expect((w.db.projects as { id: string; name: string }[]).find(entry => entry.id === '/work/alpha')?.name).toBe('alpha')
  await ui.input({ key: cardKey(w, 'name', '/work/alpha', '-0'), text: 'Website frontend', kind: 'change' })
  await pressChip(ui, cardKey(w, 'project-save', '/work/alpha'))
  const entry = (w.db.projects as { id: string; name: string; file: string }[]).find(one => one.id === '/work/alpha')
  expect(entry).toEqual({ id: '/work/alpha', name: 'Website frontend', root: '/work/alpha', file: ALPHA_FILE, key: 'alpha' })
  const file = JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { project: { name: string; id: string }; tasks: { title: string }[] }
  expect(file.project).toMatchObject({ id: '/work/alpha', name: 'Website frontend' })
  expect(file.tasks.map(task => task.title)).toEqual(['keep me'])
  expect(((await ui.find({ key: 'project-chip' }))?.props.props as { name: string }).name).toBe('Website frontend')
  await tap(ui, 'settings-icon', 1, 0, 3)
  await tap(ui, 'project-chip', 2, 0, 12)
  const options = ((await ui.find({ key: 'menu-project-projects' }))?.props.props as { options: { label: string }[] }).options
  expect(options.map(option => option.label)).toEqual(['Default', 'Website frontend'])
  expect(w.db['active:/work/alpha']).toBeUndefined()
  await ui.unmount()
})

test('the Default project can be renamed, and a new folder still shows it under its new name', async ($, on) => {
  const w = world(on, '/work/alpha', { isFresh: true })
  const ui = await start($, w)
  await openSettings(ui)
  await tap(ui, cardKey(w, 'project-row', 'default'), 3, 0, 30)
  await ui.input({ key: cardKey(w, 'name', 'default', '-0'), text: 'Alpha work' })
  expect((w.db.projects as { name: string }[]).map(entry => entry.name)).toEqual(['Alpha work'])
  expect(((await ui.find({ key: 'project-chip' }))?.props.props as { name: string }).name).toBe('Alpha work')
  await ui.unmount()
})

test('project names are unique ignoring case and spaces: adding or renaming to a taken name shows an inline error', async ($, on) => {
  const w = world(on)
  w.db.projects = [
    { id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE },
    { id: 'c-1', name: 'Website', root: null, file: `${HOME}/ToDo/website.json` },
  ]
  const ui = await start($, w)
  await openSettings(ui)

  await addProject(ui, '  website ')
  expect(projectNames(w)).toEqual(['Default', 'alpha', 'Website'])
  expect(await ui.find({ type: 'Text', text: /A project named "Website" already exists/ })).toBeDefined()
  await ui.input({ key: 'new-project-name-0', text: 'th', kind: 'change' })
  expect(await ui.find({ type: 'Text', text: /already exists/ })).toBeUndefined()
  await addProject(ui, 'Website two')
  expect(projectNames(w)).toEqual(['Default', 'alpha', 'Website', 'Website two'])

  await ui.input({ key: cardKey(w, 'name', '/work/alpha', '-1'), text: 'website  TWO' })
  expect(projectNames(w)).toEqual(['Default', 'alpha', 'Website', 'Website two'])
  expect(await ui.find({ type: 'Text', text: /A project named "Website two" already exists/ })).toBeDefined()

  await ui.input({ key: cardKey(w, 'name', 'c-1', '-1'), text: 'website' })
  expect(projectNames(w)).toEqual(['Default', 'alpha', 'website', 'Website two'])
  await ui.unmount()
})

test('existing duplicate project names get a number on load, their files and tasks untouched', async ($, on) => {
  const w = world(on, '/work/front')
  const frontFile = `${HOME}/ToDo/front.json`
  const front = { id: 'f-1', title: 'front task', description: '', status: 'todo', priority: 'medium', type: 'feature', createdAt: 1 }
  w.writeFile(frontFile, taskFile('Website', [front]))
  w.db.projects = [
    { id: '/work/website', name: 'website', root: '/work/website', file: `${HOME}/ToDo/website.json` },
    { id: '/work/front', name: 'Website ', root: '/work/front', file: frontFile },
  ]
  const ui = await start($, w)
  expect(projectNames(w)).toEqual(['Default', 'website', 'Website (2)'])
  expect(await chipName(ui)).toBe('Website (2)')
  expect(await rowOf(ui, /front task/)).toBeDefined()
  expect(w.fileTasks(frontFile).map(task => task.title)).toEqual(['front task'])
  expect(w.toasts.some(text => text.includes('Website (2)'))).toBe(true)
  await ui.unmount()
})

test('a session folder without a project of its own shows the Default project and creates no project, also in the next session', async ($, on) => {
  const w = world(on, '/work/website')
  w.db.projects = [{ id: '/work/front', name: 'website', root: '/work/front', file: `${HOME}/ToDo/front.json` }]
  const ui = await start($, w)
  expect(await chipName(ui)).toBe('Default')
  expect(projectNames(w)).toEqual(['Default', 'website'])
  await ui.unmount()

  const again = await start($, w)
  expect(await chipName(again)).toBe('Default')
  await tap(again, 'project-chip', 2, 0, 12)
  const options = ((await again.find({ key: 'menu-project-projects' }))?.props.props as { options: { label: string }[] }).options
  expect(options.map(option => option.label)).toEqual(['Default', 'website'])
  expect(projectNames(w)).toEqual(['Default', 'website'])
  await again.unmount()
})

test('deleting a project keeps its tasks file by default, and the second choice moves the file to the Trash', async ($, on) => {
  const w = world(on)
  const keepFile = `${HOME}/ToDo/keep.json`
  const sideFile = `${HOME}/ToDo/side.json`
  const side = { id: 's-1', title: 'side task', description: '', status: 'todo', priority: 'medium', type: 'feature', createdAt: 1 }
  w.writeFile(keepFile, taskFile('Keep', [{ ...side, id: 'k-1', title: 'keep task' }]))
  w.writeFile(sideFile, taskFile('Side', [side]))
  w.db.projects = [
    { id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE },
    { id: 'c-keep', name: 'Keep', root: null, file: keepFile },
    { id: 'c-side', name: 'Side', root: null, file: sideFile },
  ]
  w.db['project:custom:c-side'] = [side]
  w.db['active:/work/alpha'] = 'c-side'
  const ui = await start($, w)
  expect(await rowOf(ui, /side task/)).toBeDefined()
  await openSettings(ui)

  await tap(ui, cardKey(w, 'remove', 'c-keep'), 1, 0, 8)
  expect(await ui.find({ type: 'Text', text: new RegExp(`tasks are saved in ${keepFile}`) })).toBeDefined()
  await pressChip(ui, cardKey(w, 'delete-confirm', 'c-keep'))
  expect(projectNames(w)).toEqual(['Default', 'alpha', 'Side'])
  expect(w.files[keepFile]).toBeDefined()
  expect(w.opened).toEqual([])

  await tap(ui, cardKey(w, 'remove', 'c-side'), 1, 0, 8)
  await ui.press({ key: cardKey(w, 'delete-file', 'c-side') })
  expect((await ui.find({ key: cardKey(w, 'delete-file', 'c-side') }))?.props.label).toMatch(/^●/)
  await pressChip(ui, cardKey(w, 'delete-confirm', 'c-side'))
  expect(projectNames(w)).toEqual(['Default', 'alpha'])
  expect(w.files[sideFile]).toBeUndefined()
  expect(w.opened[0]).toMatch(new RegExp(`^mv ${sideFile} ${HOME}/\\.Trash/side-\\d+\\.json$`))
  expect(Object.keys(w.files).some(path => path.startsWith(`${HOME}/.Trash/side-`))).toBe(true)
  expect(w.db['project:custom:c-side']).toBeUndefined()
  expect(w.toasts.some(text => text.includes('moved its tasks file to the Trash'))).toBe(true)
  expect(await chipName(ui)).toBe('Default')
  await w.clock.advance(2000)
  expect(w.files[sideFile]).toBeUndefined()
  await ui.unmount()
})

test('the Default project has no Delete and refuses deletion, while every other project can be deleted', async ($, on) => {
  const w = world(on)
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE }]
  const ui = await start($, w)
  await openSettings(ui)
  await tap(ui, cardKey(w, 'project-row', 'default'), 3, 0, 30)
  expect(await ui.find({ key: cardKey(w, 'project-save', 'default') })).toBeDefined()
  expect(await ui.find({ key: cardKey(w, 'remove', 'default') })).toBeUndefined()
  await ui.post({ solid: 'askProjectDelete', value: 'default' }, { in: 'section-projects' })
  await ui.post({ solid: 'confirmProjectDelete', value: 'default' }, { in: 'section-projects' })
  expect(w.toasts).toContain('The Default project cannot be deleted.')
  expect(projectNames(w)).toEqual(['Default', 'alpha'])
  await tap(ui, cardKey(w, 'remove', '/work/alpha'), 1, 0, 8)
  await pressChip(ui, cardKey(w, 'delete-confirm', '/work/alpha'))
  expect(projectNames(w)).toEqual(['Default'])
  expect(await chipName(ui)).toBe('Default')
  await ui.unmount()
})

test('a tasks file shared with another project is never offered for deletion', async ($, on) => {
  const shared = world(on)
  shared.db.projects = [
    { id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE },
    { id: 'c-twin', name: 'Twin', root: null, file: ALPHA_FILE },
  ]
  const twin = await start($, shared)
  await openSettings(twin)
  await tap(twin, cardKey(shared, 'remove', 'c-twin'), 1, 0, 8)
  expect(await twin.find({ key: cardKey(shared, 'delete-file', 'c-twin') })).toBeUndefined()
  expect(await twin.find({ type: 'Text', text: /also used by "alpha", so it is always kept/ })).toBeDefined()
  await twin.unmount()
})

test('deleting a project and its tasks file when no file exists keeps the saved copy and says so', async ($, on) => {
  const w = world(on)
  const ghost = { id: 'g-1', title: 'only in the store', description: '', status: 'todo', priority: 'medium', type: 'feature', createdAt: 1 }
  w.db.projects = [
    { id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE },
    { id: 'c-ghost', name: 'Ghost', root: null, file: `${HOME}/ToDo/ghost.json` },
  ]
  w.db['project:custom:c-ghost'] = [ghost]
  const ui = await start($, w)
  await openSettings(ui)
  await tap(ui, cardKey(w, 'remove', 'c-ghost'), 1, 0, 8)
  await ui.press({ key: cardKey(w, 'delete-file', 'c-ghost') })
  await pressChip(ui, cardKey(w, 'delete-confirm', 'c-ghost'))
  expect(projectNames(w)).toEqual(['Default', 'alpha'])
  expect(w.opened).toEqual([])
  expect(w.db['project:custom:c-ghost']).toEqual([ghost])
  expect(w.toasts.some(text => text.includes('no tasks file'))).toBe(true)
  await ui.unmount()
})

type Flagged = { id: string; name: string; root: string | null; file: string; key?: string; isDefault?: true }
const DESK = { id: '/work/desk', name: 'Default', root: '/work/desk', file: `${HOME}/ToDo/default.json`, key: 'desk' }
const SIDE = { id: 'c-side', name: 'Side', root: null, file: `${HOME}/ToDo/side.json`, key: 'side' }
const flagged = (w: ReturnType<typeof world>) => w.db.projects as Flagged[]

for (const root of ['/work/desk', '/work/new-folder']) {
  test(`an existing project named Default is adopted as the Default project, unchanged, in a session in ${root}`, async ($, on) => {
    const w = world(on, root, { isFresh: true })
    w.db.projects = [SIDE, DESK]
    w.db['project:/work/desk'] = [{ id: 'd-1', title: 'desk task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
    const ui = await start($, w)
    expect(flagged(w)).toEqual([{ ...DESK, isDefault: true }, SIDE])
    expect(projectNames(w)).not.toContain('Default (2)')
    expect(Object.keys(w.files).some(path => path.endsWith('default-2.json'))).toBe(false)
    expect(await chipName(ui)).toBe('Default')
    expect(await rowOf(ui, /desk task/)).toBeDefined()
    await openSettings(ui)
    expect(await ui.find({ key: cardKey(w, 'remove', '/work/desk') })).toBeUndefined()
    expect(await ui.find({ key: cardKey(w, 'path', '/work/desk', '-0') })).toBeUndefined()
    expect(await ui.find({ key: cardKey(w, 'default-file', '/work/desk') })).toBeDefined()
    expect(await ui.find({ key: cardKey(w, 'remove', 'c-side') })).toBeDefined()
    await ui.unmount()
  })
}

test('a renamed Default project stays the Default, and a later project named Default is not adopted', async ($, on) => {
  const w = world(on, '/work/alpha', { isFresh: true })
  const ui = await start($, w)
  await openSettings(ui)
  await tap(ui, cardKey(w, 'project-row', 'default'), 3, 0, 30)
  await ui.input({ key: cardKey(w, 'key', 'default', '-0'), text: 'in', kind: 'change' })
  await ui.input({ key: cardKey(w, 'name', 'default', '-0'), text: 'Inbox', kind: 'submit' })
  expect(flagged(w)[0]).toMatchObject({ id: 'default', name: 'Inbox', key: 'in', isDefault: true })
  await addProject(ui, 'Default', '/data/default.json')
  await w.clock.advance(2100)
  expect(flagged(w).map(entry => [entry.name, entry.isDefault === true])).toEqual([
    ['Inbox', true],
    ['Default', false],
  ])
  await ui.unmount()
})

test('two flagged projects end as one Default, the first', async ($, on) => {
  const w = world(on, '/work/alpha', { isFresh: true })
  w.db.projects = [
    { id: 'c-one', name: 'One', root: null, file: `${HOME}/ToDo/one.json`, key: 'one', isDefault: true },
    { id: 'c-two', name: 'Two', root: null, file: `${HOME}/ToDo/two.json`, key: 'two', isDefault: true },
  ]
  const ui = await start($, w)
  expect(flagged(w).map(entry => [entry.id, entry.isDefault === true])).toEqual([
    ['c-one', true],
    ['c-two', false],
  ])
  expect(await chipName(ui)).toBe('One')
  await ui.unmount()
})
