import { expect, test } from 'claude-code/testing'

import { toolReply } from '../hooks/tools/shared'

import { callTool, CHAT_A, CHAT_B, chatOf, failText, groupTitles, HOME, rawTool, rowOf, start, toolWorld, world } from './helpers'

test('todo_projects lists every project, which one is shown, and its file', async ($, on) => {
  const { ui } = await toolWorld($, on)
  const outcome = await callTool($, 'todo_projects')
  expect(outcome.result).toMatchObject({
    projects: expect.arrayContaining([
      { id: 'default', name: 'Default', key: 'default', isShown: false, file: `${HOME}/ToDo/default.json`, isDefault: true },
      { id: '/work/alpha', name: 'alpha', key: 'alpha', isShown: true, file: `${HOME}/ToDo/alpha.json`, isDefault: false },
      { id: '/work/mobile-app', name: 'mobile-app', key: 'mobileap', isShown: false, file: `${HOME}/ToDo/mobile-app.json`, isDefault: false },
    ]),
  })
  await ui.unmount()
})

test('todo_tasks lists a project by name, by id, or the shown one, and errors list the choices', async ($, on) => {
  const { ui } = await toolWorld($, on)
  expect((await callTool($, 'todo_tasks')).result).toMatchObject({ project: { name: 'alpha' }, tasks: [{ id: 't-1' }, { id: 't-2' }] })
  expect((await callTool($, 'todo_tasks', { project: 'Mobile-App' })).result).toMatchObject({ tasks: [{ id: 'h-1', title: 'mobile task', parentId: null }] })
  expect((await callTool($, 'todo_tasks', { project: '/work/mobile-app' })).result).toMatchObject({ tasks: [{ id: 'h-1' }] })
  const missing = await callTool($, 'todo_tasks', { project: 'nope' })
  expect(missing.isError === true || missing.deny !== undefined).toBe(true)
  expect(failText(missing)).toContain('No project named "nope"')
  expect(failText(missing)).toContain('"mobile-app"')
  await ui.unmount()
})

test('todo_add adds on top of its group in the named project, shows it at once, and refuses bad input', async ($, on) => {
  const { w, ui } = await toolWorld($, on)
  const added = await callTool($, 'todo_add', { title: 'from chat', type: 'bug', priority: 'high', description: '**now**' })
  expect(added.result).toMatchObject({ project: { name: 'alpha' }, task: { title: 'from chat', type: 'bug', priority: 'high', status: 'todo', parentId: null } })
  expect(await groupTitles(ui, 'ToDo')).toEqual(['from chat', 'existing'])
  expect(w.fileTasks()[0]).toMatchObject({ title: 'from chat', description: '**now**' })

  const other = await callTool($, 'todo_add', { project: 'mobile-app', title: 'mobile bug', status: 'ongoing' })
  expect(other.result).toMatchObject({ project: { name: 'mobile-app' }, task: { status: 'ongoing' } })
  expect(w.fileTasks(`${HOME}/ToDo/mobile-app.json`).map(task => task.title)).toEqual(['mobile bug', 'mobile task'])
  expect(await rowOf(ui, /mobile bug/)).toBeUndefined()

  const kid = await callTool($, 'todo_add', { title: 'child', parentId: 't-1' })
  expect(kid.result).toMatchObject({ task: { parentId: 't-1' } })
  const childId = (kid.result as { task: { id: string } }).task.id

  const before = JSON.stringify(w.fileTasks())
  expect(failText(await callTool($, 'todo_add', { title: 'x', type: 'story' }))).toContain('Choose one of: epic, feature, bug')
  expect(failText(await callTool($, 'todo_add', { title: 'x', priority: 'urgent' }))).toContain('high, medium, low')
  expect(failText(await callTool($, 'todo_add', { title: 'x', status: 'closed' }))).toContain('Choose one of: ToDo, In Progress, Review, Done')
  expect(failText(await callTool($, 'todo_add', { title: '   ' }))).toContain('title is required')
  expect(failText(await callTool($, 'todo_add', { title: 'x', parentId: 'missing' }))).toContain('Use a task ID from todo_tasks')
  expect(failText(await callTool($, 'todo_add', { title: 'x', parentId: childId }))).toContain('cannot have subtasks')
  expect(failText(await callTool($, 'todo_add', { title: 'x', project: 'unknown' }))).toContain('Projects:')
  expect(JSON.stringify(w.fileTasks())).toBe(before)
  await ui.unmount()
})

test('todo_update changes fields, a new status moves the task to the top of that group, and errors change nothing', async ($, on) => {
  const { w, ui } = await toolWorld($, on)
  const changed = await callTool($, 'todo_update', { taskId: 't-1', title: 'renamed', priority: 'low', status: 'ongoing' })
  expect(changed.result).toMatchObject({ task: { id: 't-1', title: 'renamed', priority: 'low', status: 'ongoing' } })
  expect(await groupTitles(ui, 'In Progress')).toEqual(['renamed', 'busy'])
  expect(w.fileTasks()[0]).toMatchObject({ id: 't-1', status: 'ongoing' })

  const done = await callTool($, 'todo_update', { project: 'alpha', taskId: 't-2', status: 'finished' })
  expect(done.result).toMatchObject({ task: { status: 'finished' } })

  const before = JSON.stringify(w.fileTasks())
  const unknownId = await callTool($, 'todo_update', { taskId: 'zzz', title: 'x' })
  expect(failText(unknownId)).toContain('No task "zzz"')
  expect(failText(unknownId)).toContain('alpha-2 ("renamed")')
  expect(failText(await callTool($, 'todo_update', { taskId: 't-1', status: 'closed' }))).toContain('Choose one of: ToDo, In Progress, Review, Done')
  expect(failText(await callTool($, 'todo_update', { taskId: 't-1' }))).toContain('Give at least one of')
  expect(failText(await callTool($, 'todo_update', { taskId: 't-1', title: '' }))).toContain('title cannot be empty')
  expect(failText(await callTool($, 'todo_update', { project: 'ghost', taskId: 't-1', title: 'x' }))).toContain('No project named "ghost"')
  expect(JSON.stringify(w.fileTasks())).toBe(before)
  await ui.unmount()
})

test('todo_projects also gives the default folder for task files', async ($, on) => {
  const { ui } = await toolWorld($, on)
  expect((await callTool($, 'todo_projects')).result).toMatchObject({ defaultFolder: `${HOME}/ToDo` })
  await ui.unmount()
})

test('todo_add_project without a file only suggests a path, with a file it creates, writes and shows the project', async ($, on) => {
  const { w, ui } = await toolWorld($, on)
  const ask = await callTool($, 'todo_add_project', { name: 'Website' })
  expect(ask.result).toMatchObject({ created: false, suggestedFile: `${HOME}/ToDo/website.json` })
  expect(String((ask.result as { message: string }).message)).toContain('Ask the user where to save')
  expect((w.db.projects as { name: string }[]).map(entry => entry.name)).not.toContain('Website')
  expect(w.files[`${HOME}/ToDo/website.json`]).toBeUndefined()

  const made = await callTool($, 'todo_add_project', { name: 'Website', file: '~/Plans/website.json' })
  expect(made.result).toMatchObject({ created: true, isShown: true, project: { name: 'Website', file: `${HOME}/Plans/website.json` } })
  const entry = (w.db.projects as { name: string; root: string | null; file: string }[]).find(one => one.name === 'Website')
  expect(entry).toMatchObject({ root: null, file: `${HOME}/Plans/website.json` })
  expect(JSON.parse(w.files[`${HOME}/Plans/website.json`]?.text ?? '{}')).toMatchObject({ version: 5, project: { name: 'Website' }, tasks: [] })
  expect(((await ui.find({ key: 'project-chip' }))?.props.props as { name: string }).name).toBe('Website')

  const added = await callTool($, 'todo_add', { project: 'Website', title: 'Landing page' })
  expect(added.result).toMatchObject({ project: { name: 'Website' } })
  expect(await rowOf(ui, /Landing page/)).toBeDefined()
  await ui.unmount()
})

test('todo_add_project loads an existing task file, and refuses a taken name, a foreign file or an unwritable path', async ($, on) => {
  const { w, ui } = await toolWorld($, on)
  w.writeFile('/data/mobile.json', {
    version: 3,
    project: { id: 'm-1', name: 'Old name', root: null },
    tasks: [{ id: 'mt-1', title: 'ship build', description: '', status: 'todo', priority: 'high', createdAt: 1 }],
    collapsed: [],
  })
  const loaded = await callTool($, 'todo_add_project', { name: 'Mobile app', file: '/data/mobile.json' })
  expect(loaded.result).toMatchObject({ created: true, loadedTasks: 1 })
  expect(await rowOf(ui, /ship build/)).toBeDefined()
  expect(JSON.parse(w.files['/data/mobile.json']?.text ?? '{}').tasks).toHaveLength(1)

  const before = JSON.stringify(w.db.projects)
  expect(failText(await callTool($, 'todo_add_project', { name: 'ALPHA', file: '/data/x.json' }))).toContain('already used by the project "alpha"')
  w.files['/data/notes.json'] = { text: '{"hello": true}', mtime: 1 }
  expect(failText(await callTool($, 'todo_add_project', { name: 'Notes', file: '/data/notes.json' }))).toContain('is not a ToDo task file')
  w.failingWrites.add('/locked/plan.json')
  expect(failText(await callTool($, 'todo_add_project', { name: 'Locked', file: '/locked/plan.json' }))).toContain('Could not write')
  expect(failText(await callTool($, 'todo_add_project', { name: 'Relative', file: 'plans/a.json' }))).toContain('absolute path')
  expect(failText(await callTool($, 'todo_add_project', { name: '' }))).toContain('name is required')
  expect(JSON.stringify(w.db.projects)).toBe(before)
  expect(w.files['/data/notes.json']?.text).toBe('{"hello": true}')
  await ui.unmount()
})

test('the tools take a task by readable ID in any case, by number or #number, a parent by readable ID, and a project key on create', async ($, on) => {
  const { w, ui } = await toolWorld($, on)
  expect((await callTool($, 'todo_update', { taskId: 'ALPHA-2', priority: 'low' })).result).toMatchObject({ task: { id: 't-1', readableId: 'alpha-2', number: 2 } })
  expect((await callTool($, 'todo_update', { taskId: '#1', title: 'by hash' })).result).toMatchObject({ task: { id: 't-2', title: 'by hash' } })
  expect((await callTool($, 'todo_update', { taskId: '1', title: 'by number' })).result).toMatchObject({ task: { id: 't-2', title: 'by number' } })
  const kid = await callTool($, 'todo_add', { title: 'kid', parentId: 'alpha-2' })
  expect(kid.result).toMatchObject({ task: { parentId: 't-1', readableId: 'alpha-2.1', number: 0 } })
  expect((await callTool($, 'todo_update', { taskId: 'ALPHA-2.1', title: 'kid renamed' })).result).toMatchObject({ task: { parentId: 't-1', readableId: 'alpha-2.1', title: 'kid renamed' } })
  expect((await callTool($, 'todo_tasks')).result).toMatchObject({ tasks: expect.arrayContaining([expect.objectContaining({ title: 'kid renamed', readableId: 'alpha-2.1' })]) })
  expect((await callTool($, 'todo_add', { title: 'next top' })).result).toMatchObject({ task: { readableId: 'alpha-3', number: 3 } })
  expect((await callTool($, 'todo_projects')).result).toMatchObject({ projects: expect.arrayContaining([expect.objectContaining({ name: 'alpha', key: 'alpha' })]) })
  expect(failText(await callTool($, 'todo_add_project', { name: 'Shop', file: '/data/shop.json', key: 'bad key' }))).toContain('not valid')
  expect((await callTool($, 'todo_add_project', { name: 'Shop', file: '/data/shop.json', key: 'SHOP_1' })).result).toMatchObject({ created: true })
  expect((w.db.projects as { name: string; key: string }[]).find(entry => entry.name === 'Shop')?.key).toBe('SHOP_1')
  expect((await callTool($, 'todo_add', { project: 'shop_1', title: 'first' })).result).toMatchObject({ task: { readableId: 'SHOP_1-1' } })
  await ui.unmount()
})

test('the tools take a status by id or by name in any case and spacing, list the statuses, and refuse an unknown one', async ($, on) => {
  const { w, ui } = await toolWorld($, on)
  const listed = (await callTool($, 'todo_tasks')).result as { statuses: { id: string; name: string }[]; tasks: { id: string; statusName: string }[] }
  expect(listed.statuses).toEqual([{ id: 'todo', name: 'ToDo' }, { id: 'ongoing', name: 'In Progress' }, { id: 'review', name: 'Review' }, { id: 'finished', name: 'Done' }])
  expect(listed.tasks.find(task => task.id === 't-2')?.statusName).toBe('In Progress')
  expect((await callTool($, 'todo_update', { taskId: 't-1', status: 'in   PROGRESS' })).result).toMatchObject({ task: { status: 'ongoing', statusName: 'In Progress' } })
  expect((await callTool($, 'todo_update', { taskId: 't-1', status: 'review' })).result).toMatchObject({ task: { status: 'review', statusName: 'Review' } })
  expect((await callTool($, 'todo_update', { taskId: 't-1', status: 'done' })).result).toMatchObject({ task: { status: 'finished', statusName: 'Done' } })
  expect((await callTool($, 'todo_add', { title: 'by name', status: 'Review' })).result).toMatchObject({ task: { status: 'review' } })
  const before = JSON.stringify(w.fileTasks())
  const refused = failText(await callTool($, 'todo_add', { title: 'x', status: 'qa' }))
  expect(refused).toContain('status "qa" is not valid. Choose one of: ToDo, In Progress, Review, Done.')
  expect(failText(await callTool($, 'todo_update', { taskId: 't-1', status: 'qa', title: 'changed' }))).toContain('Choose one of: ToDo, In Progress, Review, Done')
  expect(JSON.stringify(w.fileTasks())).toBe(before)
  await ui.unmount()
})

test('the tool descriptions carry the same status rule', async ($, on) => {
  const registered: { name: string; description: string }[] = []
  on('tool.register', (_, e, next) => {
    registered.push({ name: e.name, description: e.description })
    return next(e)
  })
  const w = world(on)
  const ui = await start($, w)
  for (const name of ['todo_update', 'todo_tasks']) {
    const text = registered.find(one => one.name === name)?.description ?? ''
    expect(text).toContain('before anything else set it to the in-progress status (id ongoing) with todo_update')
    expect(text).toContain('never set the done status (id finished) unless the user says the task is done')
    expect(text).toContain('unless the text sent with the task says otherwise: a project can send its own instruction, and that instruction wins')
  }
  await ui.unmount()
})

test('every tool answers a deny or a result that is JSON text, never a plain object, on success and on each refusal', async ($, on) => {
  const { w, ui } = await toolWorld($, on)
  w.writeFile('/data/foreign.json', { hello: 'world' })
  const calls: [string, Record<string, unknown>][] = [
    ['todo_projects', {}],
    ['todo_tasks', {}],
    ['todo_tasks', { project: 'mobile-app' }],
    ['todo_tasks', { project: 'nowhere' }],
    ['todo_tasks', { project: 12 }],
    ['todo_add', { title: 'shaped' }],
    ['todo_add', { title: 'kid', parentId: 't-1' }],
    ['todo_add', {}],
    ['todo_add', { title: 'x', type: 'chore' }],
    ['todo_add', { title: 'x', priority: 'urgent' }],
    ['todo_add', { title: 'x', status: 'someday' }],
    ['todo_add', { title: 'x', parentId: 'missing' }],
    ['todo_add', { title: 'x', project: 'nowhere' }],
    ['todo_update', { taskId: 't-1', title: 'renamed' }],
    ['todo_update', { taskId: 'nope', title: 'x' }],
    ['todo_update', { taskId: 't-1', priority: 'urgent' }],
    ['todo_update', { taskId: 't-1', status: 'someday' }],
    ['todo_update', { taskId: 't-1', type: 'chore' }],
    ['todo_add_project', { name: 'Shape' }],
    ['todo_add_project', { name: 'Shape', file: '/data/shape.json' }],
    ['todo_add_project', { name: 'ALPHA', file: '/data/x.json' }],
    ['todo_add_project', { name: 'Foreign', file: '/data/foreign.json' }],
    ['todo_add_project', {}],
  ]
  let answered = 0
  let denied = 0
  for (const [name, input] of calls) {
    const outcome = await rawTool($, name, input)
    if (outcome.isError === true) {
      expect(typeof failText(outcome)).toBe('string')
      expect(failText(outcome)).not.toContain('output shape')
      denied += 1
      continue
    }
    expect(typeof outcome.result).toBe('string')
    expect(typeof JSON.parse(outcome.result as string)).toBe('object')
    answered += 1
  }
  expect(answered).toBeGreaterThanOrEqual(7)
  expect(denied).toBeGreaterThanOrEqual(12)
  expect(await toolReply(Promise.reject(new Error('broken')))).toEqual({ deny: 'The ToDo tool failed: broken.' })
  expect(await toolReply(Promise.resolve({ result: { a: 1 } }))).toEqual({ result: '{\n  "a": 1\n}' })
  await ui.unmount()
})

test('todo_update links a task to this chat when it has none or moves to In Progress, leaves the link on other changes, uses the project the tool resolved, and never fails without a chat id', async ($, on) => {
  const { w, ui } = await toolWorld($, on)
  w.place.hostSession = CHAT_A
  expect((await callTool($, 'todo_update', { taskId: 't-1', title: 'existing renamed' })).result).toBeDefined()
  expect(chatOf(w, 't-1')?.session).toBe(CHAT_A)
  w.place.hostSession = CHAT_B
  await callTool($, 'todo_update', { taskId: 't-1', priority: 'low' })
  expect(chatOf(w, 't-1')?.session).toBe(CHAT_A)
  await callTool($, 'todo_update', { taskId: 't-1', status: 'In Progress' })
  expect(chatOf(w, 't-1')?.session).toBe(CHAT_B)
  await callTool($, 'todo_update', { taskId: 't-2', description: 'more' })
  expect(chatOf(w, 't-2')?.session).toBe(CHAT_B)
  await callTool($, 'todo_update', { taskId: 't-2', status: 'In Progress', title: 'busy again' })
  expect(chatOf(w, 't-2')?.session).toBe(CHAT_B)

  await callTool($, 'todo_update', { project: 'mobile-app', taskId: 'mobileap-1', title: 'mobile renamed' })
  expect(chatOf(w, 'h-1', `${HOME}/ToDo/mobile-app.json`)?.session ?? (w.db['project:/work/mobile-app'] as { chat?: { session: string } }[])[0]?.chat?.session).toBe(CHAT_B)

  w.place.hostFails = true
  expect((await callTool($, 'todo_update', { taskId: 't-1', title: 'still works' })).result).toMatchObject({ task: { title: 'still works' } })
  w.place.hostFails = false
  w.place.hostSession = undefined
  expect((await callTool($, 'todo_update', { taskId: 't-1', status: 'review' })).result).toMatchObject({ task: { status: 'review' } })
  expect(chatOf(w, 't-1')?.session).toBe(CHAT_B)
  await ui.unmount()
})
