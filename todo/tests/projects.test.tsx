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
} from './helpers'

test('old project keys are seeded into the registry, and picking a project shows its tasks', async ($, on) => {
  const w = world(on)
  w.db['project:/work/gamma'] = [{ id: 'g-1', title: 'gamma task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  const registry = w.db.projects as { id: string; name: string; root: string; file: string }[]
  expect(registry.map(entry => entry.root)).toEqual(['/work/gamma'])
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
  await ui.input({ key: 'path-/work/alpha-0', text: fresh })
  expect(w.fileTasks(fresh).map(task => task.title)).toEqual(['moving task'])
  expect(w.files[ALPHA_FILE]).toBeDefined()
  expect((w.db.projects as { file: string }[])[0]?.file).toBe(fresh)

  const existing = '/data/other.json'
  w.writeFile(existing, {
    version: 1,
    project: { id: 'x', name: 'x', root: null },
    tasks: [{ id: 'e-1', title: 'from the other file', description: '', status: 'ongoing', priority: 'low', createdAt: 3 }],
    collapsed: [],
  })
  await ui.input({ key: 'path-/work/alpha-1', text: existing })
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
  expect(await ui.find({ key: 'remove-/work/alpha' })).toBeDefined()

  await expandProjects(ui)
  await tap(ui, 'remove-shared-1', 1, 0, 8)
  expect((w.db.projects as { name: string }[]).map(entry => entry.name)).toEqual(['Side Ideas', 'Shared list'])
  await pressChip(ui, 'delete-confirm-shared-1')
  expect((w.db.projects as { name: string }[]).map(entry => entry.name)).toEqual(['Side Ideas'])
  expect(w.files['/data/shared.json']).toBeDefined()
  await ui.unmount()
})

test('a fresh folder writes no file and no registry entry until its first task', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  expect(await ui.find({ key: 'project-chip' })).toBeDefined()
  expect(((await ui.find({ key: 'project-chip' }))?.props.props as { name: string }).name).toBe('alpha')
  expect(Object.keys(w.files)).toEqual([])
  expect(w.db.projects ?? []).toEqual([])
  await openSettings(ui)
  expect(await ui.find({ key: 'path-/work/alpha-0' })).toBeDefined()
  expect(Object.keys(w.files)).toEqual([])
  await tap(ui, 'settings-icon', 1, 0, 3)

  await newTask(ui, 'first one')
  expect((w.db.projects as { root: string }[]).map(entry => entry.root)).toEqual(['/work/alpha'])
  expect(w.fileTasks().map(task => task.title)).toEqual(['first one'])
  await ui.unmount()
})

test('a removed folder project stays removed in the next session, its tasks kept', async ($, on) => {
  const w = world(on)
  w.db['project:/work/gamma'] = [{ id: 'g-1', title: 'gamma task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)
  await tap(ui, 'remove-/work/gamma', 1, 0, 8)
  await pressChip(ui, 'delete-confirm-/work/gamma')
  await ui.unmount()

  await $.session.start({ cwd: w.place.root, surface: 'desktop', isInteractive: true })
  expect((w.db.projects as { root: string }[]).map(entry => entry.root)).toEqual([])
  expect(w.db['project:/work/gamma']).toBeDefined()
})

test('the Save button stores a typed path', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'v-1', title: 'saved task', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)
  await ui.input({ key: 'path-/work/alpha-0', text: '~/Notes/alpha.json', kind: 'change' })
  expect((await ui.find({ key: 'path-/work/alpha-0' }))?.props.value).toBe('~/Notes/alpha.json')
  await pressChip(ui, 'project-save-/work/alpha')
  expect((w.db.projects as { file: string }[])[0]?.file).toBe(`${HOME}/Notes/alpha.json`)
  expect(w.files[`${HOME}/Notes/alpha.json`]).toBeDefined()
  await ui.unmount()
})

test('renaming a project changes the chip, the menu, the registry and the file name only', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ id: 'r-1', title: 'keep me', description: '', status: 'todo', priority: 'medium', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)
  await ui.input({ key: 'name-/work/alpha-0', text: '   ' })
  expect((w.db.projects as { name: string }[])[0]?.name).toBe('alpha')
  await ui.input({ key: 'name-/work/alpha-0', text: 'Website frontend', kind: 'change' })
  await pressChip(ui, 'project-save-/work/alpha')
  const entry = (w.db.projects as { id: string; name: string; file: string }[])[0]
  expect(entry).toEqual({ id: '/work/alpha', name: 'Website frontend', root: '/work/alpha', file: ALPHA_FILE, key: 'alpha' })
  const file = JSON.parse(w.files[ALPHA_FILE]?.text ?? '{}') as { project: { name: string; id: string }; tasks: { title: string }[] }
  expect(file.project).toMatchObject({ id: '/work/alpha', name: 'Website frontend' })
  expect(file.tasks.map(task => task.title)).toEqual(['keep me'])
  expect(((await ui.find({ key: 'project-chip' }))?.props.props as { name: string }).name).toBe('Website frontend')
  await tap(ui, 'settings-icon', 1, 0, 3)
  await tap(ui, 'project-chip', 2, 0, 12)
  const options = ((await ui.find({ key: 'menu-project-projects' }))?.props.props as { options: { label: string }[] }).options
  expect(options.map(option => option.label)).toEqual(['Website frontend'])
  expect(w.db['active:/work/alpha']).toBeUndefined()
  await ui.unmount()
})

test('renaming an unregistered session folder registers it without a file', async ($, on) => {
  const w = world(on)
  const ui = await start($, w)
  await openSettings(ui)
  await ui.input({ key: 'name-/work/alpha-0', text: 'Alpha work' })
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
  expect(projectNames(w)).toEqual(['alpha', 'Website'])
  expect(await ui.find({ type: 'Text', text: /A project named "Website" already exists/ })).toBeDefined()
  await ui.input({ key: 'new-project-name-0', text: 'th', kind: 'change' })
  expect(await ui.find({ type: 'Text', text: /already exists/ })).toBeUndefined()
  await addProject(ui, 'Website two')
  expect(projectNames(w)).toEqual(['alpha', 'Website', 'Website two'])

  await ui.input({ key: 'name-/work/alpha-1', text: 'website  TWO' })
  expect(projectNames(w)).toEqual(['alpha', 'Website', 'Website two'])
  expect(await ui.find({ type: 'Text', text: /A project named "Website two" already exists/ })).toBeDefined()

  await ui.input({ key: 'name-c-1-1', text: 'website' })
  expect(projectNames(w)).toEqual(['alpha', 'website', 'Website two'])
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
  expect(projectNames(w)).toEqual(['website', 'Website (2)'])
  expect(await chipName(ui)).toBe('Website (2)')
  expect(await rowOf(ui, /front task/)).toBeDefined()
  expect(w.fileTasks(frontFile).map(task => task.title)).toEqual(['front task'])
  expect(w.toasts.some(text => text.includes('Website (2)'))).toBe(true)
  await ui.unmount()
})

test('the duplicate name bug: a session folder named like an existing project shows a numbered draft that can be deleted for good', async ($, on) => {
  const w = world(on, '/work/website')
  w.db.projects = [{ id: '/work/front', name: 'website', root: '/work/front', file: `${HOME}/ToDo/front.json` }]
  const ui = await start($, w)
  expect(await chipName(ui)).toBe('website (2)')
  await openSettings(ui)
  await tap(ui, 'remove-/work/website', 1, 0, 8)
  expect((await ui.find({ key: 'delete-keep-/work/website' }))?.props.label).toMatch(/^●\s+Delete project only \(keep tasks file\)$/)
  expect((await ui.find({ key: 'delete-file-/work/website' }))?.props.label).toMatch(/^○\s+Delete project and its tasks file$/)
  await pressChip(ui, 'delete-confirm-/work/website')
  expect(await ui.find({ key: 'remove-/work/website' })).toBeUndefined()
  expect(await ui.find({ key: 'remove-/work/front' })).toBeDefined()
  expect(await chipName(ui)).toBe('website')
  expect(projectNames(w)).toEqual(['website'])
  await ui.unmount()

  const again = await start($, w)
  expect(await chipName(again)).toBe('website')
  await tap(again, 'project-chip', 2, 0, 12)
  const options = ((await again.find({ key: 'menu-project-projects' }))?.props.props as { options: { label: string }[] }).options
  expect(options.map(option => option.label)).toEqual(['website'])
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

  await tap(ui, 'remove-c-keep', 1, 0, 8)
  expect(await ui.find({ type: 'Text', text: new RegExp(`tasks are saved in ${keepFile}`) })).toBeDefined()
  await pressChip(ui, 'delete-confirm-c-keep')
  expect(projectNames(w)).toEqual(['alpha', 'Side'])
  expect(w.files[keepFile]).toBeDefined()
  expect(w.opened).toEqual([])

  await tap(ui, 'remove-c-side', 1, 0, 8)
  await ui.press({ key: 'delete-file-c-side' })
  expect((await ui.find({ key: 'delete-file-c-side' }))?.props.label).toMatch(/^●/)
  await pressChip(ui, 'delete-confirm-c-side')
  expect(projectNames(w)).toEqual(['alpha'])
  expect(w.files[sideFile]).toBeUndefined()
  expect(w.opened[0]).toMatch(new RegExp(`^mv ${sideFile} ${HOME}/\\.Trash/side-\\d+\\.json$`))
  expect(Object.keys(w.files).some(path => path.startsWith(`${HOME}/.Trash/side-`))).toBe(true)
  expect(w.db['project:custom:c-side']).toBeUndefined()
  expect(w.toasts.some(text => text.includes('moved its tasks file to the Trash'))).toBe(true)
  expect(await chipName(ui)).toBe('alpha')
  await w.clock.advance(2000)
  expect(w.files[sideFile]).toBeUndefined()
  await ui.unmount()
})

test('the only project cannot be deleted', async ($, on) => {
  const w = world(on)
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: ALPHA_FILE }]
  const ui = await start($, w)
  await openSettings(ui)
  await tap(ui, 'remove-/work/alpha', 1, 0, 8)
  expect(await ui.find({ type: 'Text', text: /only project/ })).toBeDefined()
  expect(await ui.find({ key: 'delete-confirm-/work/alpha' })).toBeUndefined()
  await ui.press({ key: 'delete-cancel-/work/alpha' })
  expect(await ui.find({ key: 'delete-cancel-/work/alpha' })).toBeUndefined()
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
  await tap(twin, 'remove-c-twin', 1, 0, 8)
  expect(await twin.find({ key: 'delete-file-c-twin' })).toBeUndefined()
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
  await tap(ui, 'remove-c-ghost', 1, 0, 8)
  await ui.press({ key: 'delete-file-c-ghost' })
  await pressChip(ui, 'delete-confirm-c-ghost')
  expect(projectNames(w)).toEqual(['alpha'])
  expect(w.opened).toEqual([])
  expect(w.db['project:custom:c-ghost']).toEqual([ghost])
  expect(w.toasts.some(text => text.includes('no tasks file'))).toBe(true)
  await ui.unmount()
})
