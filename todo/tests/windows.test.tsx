import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { openCommand } from '../hooks/chat/send'
import { canonicalRoot, isAbsolutePath, joinPath, pathFromInput, samePath, sameRoot } from '../hooks/storage/paths'
import { recycleCommand } from '../hooks/storage/trash'
import { keyToken } from '../hooks/util'
import {
  addProject,
  callTool,
  cardKey,
  chipName,
  newTask,
  openSettings,
  pressChip,
  projectNames,
  rowOf,
  start,
  tap,
  taskFile,
  world,
} from './helpers'
import type { Entry } from './helpers'

const ROOT = 'C:\\work\\alpha'
const USER = 'C:\\Users\\me'
const USER_TODO = `${USER}\\ToDo`
const ALPHA_ON_WINDOWS = `${USER_TODO}\\alpha.json`
const WINDOWS_ENV = { USERPROFILE: USER, OS: 'Windows_NT' }
const TASK = { description: '', status: 'todo', priority: 'medium', type: 'feature' }

type Stored = Entry & { key?: string }

const windowsWorld = (on: On, root = ROOT, env: Record<string, string | undefined> = WINDOWS_ENV) => world(on, root, { isFresh: true, platform: 'windows', env })

const alphaOnWindows = (file = ALPHA_ON_WINDOWS): Stored => ({ id: ROOT, name: 'alpha', root: ROOT, file, key: 'alpha' })

const entryOf = (w: ReturnType<typeof world>, id: string) => (w.db.projects as Stored[]).find(entry => entry.id === id)

const typeCard = async (ui: Awaited<ReturnType<typeof start>>, w: ReturnType<typeof world>, id: string, values: { name: string; key: string; path: string }) => {
  await ui.input({ key: cardKey(w, 'name', id, '-0'), text: values.name, kind: 'change' })
  await ui.input({ key: cardKey(w, 'key', id, '-0'), text: values.key, kind: 'change' })
  await ui.input({ key: cardKey(w, 'path', id, '-0'), text: values.path, kind: 'change' })
  await ui.input({ key: cardKey(w, 'path', id, '-0'), text: values.path, kind: 'submit' })
}

test('typed paths become real Windows paths: quotes, home, Git Bash drives, forward slashes, doubled and trailing separators', () => {
  expect(pathFromInput('  "D:\\data\\tasks-db"  ', USER, 'windows')).toBe('D:\\data\\tasks-db')
  expect(pathFromInput('~\\ToDo\\web.json', USER, 'windows')).toBe(`${USER_TODO}\\web.json`)
  expect(pathFromInput('~/ToDo/web.json', USER, 'windows')).toBe(`${USER_TODO}\\web.json`)
  expect(pathFromInput('/d/data/x', USER, 'windows')).toBe('D:\\data\\x')
  expect(pathFromInput('/d/data/x', '/home/me', 'linux')).toBe('/d/data/x')
  expect(pathFromInput('d:/data//tasks-db\\', USER, 'windows')).toBe('D:\\data\\tasks-db')
  expect(pathFromInput('\\\\server\\share\\tasks\\', USER, 'windows')).toBe('\\\\server\\share\\tasks')
  expect(pathFromInput('~/Plans/web.json', '/home/me', 'macos')).toBe('/home/me/Plans/web.json')
  expect(isAbsolutePath('D:\\Tasks', 'windows')).toBe(true)
  expect(isAbsolutePath('D:/Tasks', 'windows')).toBe(true)
  expect(isAbsolutePath('\\\\server\\share\\tasks', 'windows')).toBe(true)
  expect(isAbsolutePath('/work/alpha', 'windows')).toBe(false)
  expect(isAbsolutePath('D:Tasks', 'windows')).toBe(false)
  expect(isAbsolutePath('/work/alpha', 'macos')).toBe(true)
  expect(isAbsolutePath('work/alpha', 'macos')).toBe(false)
  expect(joinPath(USER, 'ToDo', 'web.json')).toBe(`${USER_TODO}\\web.json`)
  expect(joinPath('/home/me/', 'ToDo', 'web.json')).toBe('/home/me/ToDo/web.json')
})

test('the same file and the same folder match however they are spelled, case only for drives and shares', () => {
  expect(samePath('C:\\Users\\me\\ToDo\\a.json', 'c:/users/me/todo/A.json')).toBe(true)
  expect(samePath('\\\\Server\\Share\\a.json', '//server/share/a.json')).toBe(true)
  expect(samePath('/work/Alpha.json', '/work/alpha.json')).toBe(false)
  expect(samePath('', '')).toBe(false)
  for (const spelled of ['c:\\work\\alpha', 'C:/work/alpha', 'C:\\work\\alpha\\', 'C:\\Work\\Alpha']) expect(sameRoot(ROOT, spelled)).toBe(true)
  expect(sameRoot('/work/alpha', '/work/alpha/')).toBe(true)
  expect(sameRoot('/work/alpha', '/work/Alpha')).toBe(false)
  expect(sameRoot(null, null)).toBe(true)
  expect(sameRoot(null, ROOT)).toBe(false)
  expect(canonicalRoot('c:/work/alpha/')).toBe(ROOT)
  expect(canonicalRoot('/work/alpha')).toBe('/work/alpha')
})

test('links open with open on macOS, rundll32 on Windows and xdg-open on Linux, always as one argument', () => {
  const href = 'claude://code/new?folder=C%3A%5Cwork&q=a b'
  expect(openCommand('macos', href)).toEqual(['open', href])
  expect(openCommand('windows', href)).toEqual(['rundll32', 'url.dll,FileProtocolHandler', href])
  expect(openCommand('linux', href)).toEqual(['xdg-open', href])
  expect(openCommand('wsl', href)).toEqual(['xdg-open', href])
  expect(openCommand('unknown', href)).toEqual(['open', href])
})

test('a file goes to the Recycle Bin through PowerShell with its single quotes doubled', () => {
  const command = recycleCommand("D:\\data\\it's.json")
  expect(command.slice(0, 4)).toEqual(['powershell.exe', '-NoProfile', '-NonInteractive', '-Command'])
  expect(command[4]).toContain("DeleteFile('D:\\data\\it''s.json', 'OnlyErrorDialogs', 'SendToRecycleBin')")
  expect(command).toHaveLength(5)
})

test('element keys use a safe token of the project id, never the raw id', () => {
  expect(keyToken('C:\\work\\it\'s alpha', 2)).toBe('2-C__work_it_s_alpha')
  expect(keyToken('/work/alpha')).toBe('_work_alpha')
})

test('the home folder on Windows comes from USERPROFILE, then HOMEDRIVE and HOMEPATH, then a drive shaped HOME, and the platform falls back to OS', async ($, on) => {
  const cases: [string | undefined, Record<string, string | undefined>, string | null][] = [
    ['windows', { USERPROFILE: 'C:\\Users\\me\\' }, `${USER_TODO}`],
    ['windows', { HOMEDRIVE: 'C:', HOMEPATH: '\\Users\\me' }, `${USER_TODO}`],
    ['windows', { HOME: 'c:/Users/me' }, `${USER_TODO}`],
    ['windows', { HOME: '/c/Users/me' }, null],
    [undefined, { OS: 'Windows_NT', USERPROFILE: USER }, `${USER_TODO}`],
    ['macos', { HOME: '/home/me/' }, '/home/me/ToDo'],
    ['linux', { USERPROFILE: '/home/me' }, '/home/me/ToDo'],
  ]
  const w = world(on, '/work/alpha', { platform: 'macos', env: {} })
  await start($, w)
  for (const [platform, env, folder] of cases) {
    w.place.platform = platform
    w.place.env = env
    const listed = await callTool($, 'todo_projects')
    expect((listed.result as { defaultFolder: string | null }).defaultFolder).toBe(folder)
  }
})

test('the owner case: Windows, no HOME, a folder typed as the file, Enter in File saves name, prefix and the file and keeps the tasks', async ($, on) => {
  const w = windowsWorld(on)
  w.db.projects = [alphaOnWindows()]
  w.writeFile(ALPHA_ON_WINDOWS, taskFile('alpha', [{ ...TASK, id: 'alpha-1', title: 'kept task', createdAt: 1 }]))
  const ui = await start($, w)
  expect(await chipName(ui)).toBe('alpha')
  expect(await rowOf(ui, /kept task/)).toBeDefined()
  await openSettings(ui)
  await typeCard(ui, w, ROOT, { name: 'Website', key: 'web', path: 'D:\\data\\tasks-db' })
  const saved = entryOf(w, ROOT)
  expect(saved).toMatchObject({ id: ROOT, root: ROOT, name: 'Website', key: 'web', file: 'D:\\data\\tasks-db\\website.json' })
  expect(w.fileTasks('D:\\data\\tasks-db\\website.json').map(task => task.title)).toEqual(['kept task'])
  expect(w.toasts).toContain('Tasks now saved to D:\\data\\tasks-db\\website.json')
  await tap(ui, 'settings-icon', 1, 0, 3)
  expect(await chipName(ui)).toBe('Website')
  expect(await rowOf(ui, /kept task/)).toBeDefined()
  await ui.unmount()
})

test('Enter in File on macOS saves name, prefix and a typed folder like Save does', async ($, on) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [{ ...TASK, id: 'a-1', title: 'mac task', createdAt: 1 }]
  const ui = await start($, w)
  await openSettings(ui)
  await typeCard(ui, w, '/work/alpha', { name: 'Website', key: 'web', path: '/data/tasks' })
  expect(entryOf(w, '/work/alpha')).toMatchObject({ name: 'Website', key: 'web', file: '/data/tasks/website.json' })
  expect(w.fileTasks('/data/tasks/website.json').map(task => task.title)).toEqual(['mac task'])
  expect(w.toasts).toContain('Tasks now saved to /data/tasks/website.json')
  await ui.unmount()
})

test('Enter on a refused path on macOS still saves name and prefix and shows the refusal', async ($, on) => {
  const mac = world(on)
  const macUi = await start($, mac)
  await openSettings(macUi)
  const macFile = entryOf(mac, '/work/alpha')?.file
  await typeCard(macUi, mac, '/work/alpha', { name: 'Website', key: 'web', path: 'tasks/web.json' })
  expect(entryOf(mac, '/work/alpha')).toMatchObject({ name: 'Website', key: 'web', file: macFile })
  expect(mac.toasts).toContain('Use a full path, starting with / or ~/')
  await macUi.unmount()
})

test('Enter on a relative path on Windows saves name and prefix and asks for a full drive path', async ($, on) => {
  const w = windowsWorld(on)
  w.db.projects = [alphaOnWindows()]
  const ui = await start($, w)
  await openSettings(ui)
  await typeCard(ui, w, ROOT, { name: 'Website', key: 'web', path: 'tasks' })
  expect(entryOf(w, ROOT)).toMatchObject({ name: 'Website', key: 'web', file: ALPHA_ON_WINDOWS })
  expect(w.toasts).toContain('Use a full path, like D:\\Tasks or D:\\Tasks\\work.json')
  await ui.unmount()
})

for (const spelled of ['c:\\work\\alpha', 'C:/work/alpha', 'C:\\work\\alpha\\']) {
  test(`the folder respelled as ${spelled} shows the same project and adds none`, async ($, on) => {
    const w = windowsWorld(on, spelled)
    w.db.projects = [alphaOnWindows()]
    w.db[`project:${ROOT}`] = [{ ...TASK, id: 'alpha-1', title: 'same task', createdAt: 1 }]
    const ui = await start($, w)
    expect(await chipName(ui)).toBe('alpha')
    expect(projectNames(w)).toEqual(['Default', 'alpha'])
    expect(await rowOf(ui, /same task/)).toBeDefined()
    await ui.unmount()
  })
}

test('the project picked in a respelled folder is remembered under the stored spelling', async ($, on) => {
  const w = windowsWorld(on, 'c:/work/alpha/')
  w.db.projects = [alphaOnWindows(), { id: 'c-side', name: 'Side', root: null, file: `${USER_TODO}\\side.json`, key: 'side' }]
  w.db[`active:${ROOT}`] = 'c-side'
  const ui = await start($, w)
  expect(await chipName(ui)).toBe('Side')
  await ui.unmount()
})

test('a new folder on Windows shows the Default project and creates no project for the folder', async ($, on) => {
  const w = windowsWorld(on, 'D:\\other\\beta')
  w.db.projects = [alphaOnWindows()]
  const ui = await start($, w)
  expect(await chipName(ui)).toBe('Default')
  expect(projectNames(w)).toEqual(['Default', 'alpha'])
  expect(entryOf(w, 'default')).toMatchObject({ root: null, file: `${USER_TODO}\\default.json` })
  await newTask(ui, 'first one')
  expect(w.fileTasks(`${USER_TODO}\\default.json`).map(task => task.title)).toEqual(['first one'])
  expect(projectNames(w)).toEqual(['Default', 'alpha'])
  await ui.unmount()
})

test('a fresh install on Windows shows the Default project and its empty list', async ($, on) => {
  const w = windowsWorld(on)
  const ui = await start($, w)
  expect(await chipName(ui)).toBe('Default')
  expect(projectNames(w)).toEqual(['Default'])
  expect(await ui.find({ type: 'Text', text: 'No tasks yet' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Press \+ Create to add your first task/ })).toBeDefined()
  await ui.unmount()
})

test('an existing macOS registry keeps its project for the folder and gains Default first', async ($, on) => {
  const w = world(on)
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: '/home/me/ToDo/alpha.json', key: 'alpha' }]
  w.db['active:/work/alpha'] = '/work/alpha'
  const ui = await start($, w)
  expect(await chipName(ui)).toBe('alpha')
  expect((w.db.projects as Stored[]).map(entry => entry.id)).toEqual(['default', '/work/alpha'])
  expect(w.db['active:/work/alpha']).toBe('/work/alpha')
  await ui.unmount()
})

test('the Default project comes back when an older chat removes it, and a dangling active project falls back to Default', async ($, on) => {
  const w = world(on)
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: '/home/me/ToDo/alpha.json', key: 'alpha' }]
  const ui = await start($, w)
  w.db.projects = (w.db.projects as Stored[]).filter(entry => entry.id === '/work/alpha')
  await w.clock.advance(2100)
  expect((w.db.projects as Stored[]).map(entry => entry.id)).toEqual(['default', '/work/alpha'])
  expect(await chipName(ui)).toBe('alpha')

  w.db.projects = (w.db.projects as Stored[]).filter(entry => entry.id === 'default')
  await w.clock.advance(2100)
  expect(await chipName(ui)).toBe('Default')
  await newTask(ui, 'never lost')
  expect(w.fileTasks('/home/me/ToDo/default.json').map(task => task.title)).toEqual(['never lost'])
  await ui.unmount()
})

test('the Default project cannot be deleted on Windows and its file is shown read only', async ($, on) => {
  const w = windowsWorld(on)
  w.db.projects = [alphaOnWindows()]
  const ui = await start($, w)
  await openSettings(ui)
  await tap(ui, cardKey(w, 'project-row', 'default'), 3, 0, 30)
  expect(await ui.find({ key: cardKey(w, 'remove', 'default') })).toBeUndefined()
  expect(await ui.find({ key: cardKey(w, 'path', 'default', '-0') })).toBeUndefined()
  expect(JSON.stringify(await ui.find({ key: cardKey(w, 'default-file', 'default') }))).toContain(JSON.stringify(`${USER_TODO}\\default.json`).slice(1, -1))
  expect(await ui.find({ key: cardKey(w, 'remove', ROOT) })).toBeDefined()
  const deleted = await callTool($, 'todo_projects')
  expect((deleted.result as { projects: { name: string; isDefault: boolean }[] }).projects.map(one => [one.name, one.isDefault])).toEqual([
    ['Default', true],
    ['alpha', false],
  ])
  await ui.unmount()
})

test('a project named after its own root gets the folder name back, its default prefix follows, its id and root stay', async ($, on) => {
  const w = windowsWorld(on)
  w.db.projects = [
    { id: ROOT, name: ROOT, root: ROOT, file: ALPHA_ON_WINDOWS, key: 'cworkalp' },
    { id: 'D:\\code\\beta', name: 'D:\\code\\beta', root: 'D:\\code\\beta', file: `${USER_TODO}\\beta.json`, key: 'bee' },
  ]
  const ui = await start($, w)
  expect(entryOf(w, ROOT)).toMatchObject({ id: ROOT, root: ROOT, name: 'alpha', key: 'alpha' })
  expect(entryOf(w, 'D:\\code\\beta')).toMatchObject({ id: 'D:\\code\\beta', root: 'D:\\code\\beta', name: 'beta', key: 'bee' })
  await ui.unmount()
})

test('a project with no file gets its default file once the home folder is known, and its saved tasks are written there', async ($, on) => {
  const w = windowsWorld(on, ROOT, { OS: 'Windows_NT' })
  w.db.projects = [alphaOnWindows('')]
  w.db[`project:${ROOT}`] = [{ ...TASK, id: 'alpha-1', title: 'only in the copy', createdAt: 1 }]
  const ui = await start($, w)
  expect(entryOf(w, ROOT)?.file).toBe('')
  expect(await rowOf(ui, /only in the copy/)).toBeDefined()
  await ui.unmount()

  w.place.env = WINDOWS_ENV
  const later = await start($, w)
  expect(entryOf(w, ROOT)?.file).toBe(ALPHA_ON_WINDOWS)
  expect(entryOf(w, 'default')?.file).toBe(`${USER_TODO}\\default.json`)
  expect(await rowOf(later, /only in the copy/)).toBeDefined()
  await w.clock.advance(2100)
  expect(w.fileTasks(ALPHA_ON_WINDOWS).map(task => task.title)).toEqual(['only in the copy'])
  expect(w.db[`project:${ROOT}`]).toBeDefined()
  await later.unmount()
})

test('pointing a copy only project at an existing task file is refused so its saved tasks are not lost', async ($, on) => {
  const w = windowsWorld(on, ROOT, { OS: 'Windows_NT' })
  w.db.projects = [alphaOnWindows('')]
  w.db[`project:${ROOT}`] = [{ ...TASK, id: 'alpha-1', title: 'only in the copy', createdAt: 1 }]
  w.writeFile('D:\\data\\other.json', taskFile('Other', [{ ...TASK, id: 'o-1', title: 'other task', createdAt: 1 }]))
  const ui = await start($, w)
  await openSettings(ui)
  await ui.input({ key: cardKey(w, 'path', ROOT, '-0'), text: 'D:\\data\\other.json', kind: 'change' })
  await pressChip(ui, cardKey(w, 'project-save', ROOT))
  expect(w.toasts.some(text => text.includes('already holds a task file') && text.includes('only in its saved copy'))).toBe(true)
  expect(entryOf(w, ROOT)?.file).toBe('')
  expect(w.db[`project:${ROOT}`]).toHaveLength(1)
  expect(w.fileTasks('D:\\data\\other.json').map(task => task.title)).toEqual(['other task'])
  await ui.unmount()
})

test('Add project on Windows takes a folder, names the file after the project and numbers it when taken', async ($, on) => {
  const w = windowsWorld(on)
  w.db.projects = [alphaOnWindows(), { id: 'c-web', name: 'Web', root: null, file: 'D:\\data\\tasks-db\\website.json', key: 'web' }]
  const ui = await start($, w)
  await openSettings(ui)
  await addProject(ui, 'Website', 'D:/data/tasks-db/')
  expect((w.db.projects as Stored[]).find(entry => entry.name === 'Website')?.file).toBe('D:\\data\\tasks-db\\website-2.json')
  expect(w.toasts.some(text => text.includes('D:\\data\\tasks-db\\website-2.json'))).toBe(true)
  await ui.unmount()
})

test('the Add project form rejects a relative path on Windows with the drive example', async ($, on) => {
  const w = windowsWorld(on)
  w.db.projects = [alphaOnWindows()]
  const ui = await start($, w)
  await openSettings(ui)
  await addProject(ui, 'Website', 'tasks\\web.json')
  expect(await ui.find({ type: 'Text', text: /Use a full path, like D:\\Tasks/ })).toBeDefined()
  expect(projectNames(w)).toEqual(['Default', 'alpha'])
  await ui.unmount()
})

test('todo_add_project on Windows accepts a folder and a Git Bash path, refuses a relative one and reports the default folder', async ($, on) => {
  const w = windowsWorld(on)
  w.db.projects = [alphaOnWindows()]
  const ui = await start($, w)
  const listed = await callTool($, 'todo_projects')
  expect(listed.result).toMatchObject({ defaultFolder: USER_TODO, platform: 'windows' })
  const made = await callTool($, 'todo_add_project', { name: 'Website', file: '/d/data/tasks-db' })
  expect(made.result).toMatchObject({ created: true, project: { name: 'Website', file: 'D:\\data\\tasks-db\\website.json' } })
  const refused = await callTool($, 'todo_add_project', { name: 'Notes', file: 'notes.json' })
  expect(JSON.stringify(refused)).toContain('Use a full path, like D:\\\\Tasks')
  expect(projectNames(w)).toEqual(['Default', 'alpha', 'Website'])
  await ui.unmount()
})

test('deleting a project file on Windows sends it to the Recycle Bin and says so', async ($, on) => {
  const w = windowsWorld(on)
  const sideFile = "D:\\data\\it's side.json"
  w.db.projects = [alphaOnWindows(), { id: 'c-side', name: 'Side', root: null, file: sideFile, key: 'side' }]
  w.writeFile(sideFile, taskFile('Side', [{ ...TASK, id: 's-1', title: 'side task', createdAt: 1 }]))
  const ui = await start($, w)
  await openSettings(ui)
  await tap(ui, cardKey(w, 'remove', 'c-side'), 1, 0, 8)
  await ui.press({ key: cardKey(w, 'delete-file', 'c-side') })
  await pressChip(ui, cardKey(w, 'delete-confirm', 'c-side'))
  expect(w.opened[0]).toContain("DeleteFile('D:\\data\\it''s side.json', 'OnlyErrorDialogs', 'SendToRecycleBin')")
  expect(w.opened[0]?.startsWith('powershell.exe -NoProfile -NonInteractive -Command ')).toBe(true)
  expect(w.files[sideFile]).toBeUndefined()
  expect(w.toasts.some(text => text.includes('Recycle Bin'))).toBe(true)
  expect(projectNames(w)).toEqual(['Default', 'alpha'])
  await ui.unmount()
})

test('a project id with backslashes, quotes and spaces still draws a working card with safe keys', async ($, on) => {
  const w = windowsWorld(on)
  const odd = "C:\\work\\it's alpha"
  w.db.projects = [alphaOnWindows(), { id: odd, name: 'Odd', root: odd, file: `${USER_TODO}\\odd.json`, key: 'odd' }]
  const ui = await start($, w)
  await openSettings(ui)
  const keys = (await ui.findAll({})).map(found => found.key ?? '').filter(key => key.includes('work'))
  expect(keys.length).toBeGreaterThan(0)
  for (const key of keys) expect(key).toMatch(/^[A-Za-z0-9_-]+$/)
  await ui.input({ key: cardKey(w, 'name', odd, '-0'), text: 'Odd one', kind: 'submit' })
  expect(entryOf(w, odd)).toMatchObject({ id: odd, name: 'Odd one' })
  await ui.unmount()
})

test('healing a project with no file never points it at a task file that already exists, so its saved tasks stay', async ($, on) => {
  const w = windowsWorld(on)
  w.db.projects = [alphaOnWindows('')]
  w.db[`project:${ROOT}`] = [{ ...TASK, id: 'alpha-1', title: 'only in the copy', createdAt: 1 }]
  w.writeFile(ALPHA_ON_WINDOWS, taskFile('alpha', [{ ...TASK, id: 'x-1', title: 'someone else', createdAt: 1 }]))
  w.writeFile(`${USER_TODO}\\default.json`, taskFile('Default', [{ ...TASK, id: 'd-1', title: 'default on disk', createdAt: 1 }]))
  const ui = await start($, w)
  expect(await rowOf(ui, /only in the copy/)).toBeDefined()
  await newTask(ui, 'one more')
  expect(entryOf(w, ROOT)?.file).toBe(`${USER_TODO}\\alpha-2.json`)
  expect(w.fileTasks(`${USER_TODO}\\alpha-2.json`).map(task => task.title).sort()).toEqual(['one more', 'only in the copy'])
  expect(entryOf(w, 'default')?.file).toBe(`${USER_TODO}\\default.json`)
  expect(w.fileTasks(ALPHA_ON_WINDOWS).map(task => task.title)).toEqual(['someone else'])
  await ui.unmount()
})

test('Enter in the Task ID prefix field saves the whole card too', async ($, on) => {
  const w = windowsWorld(on)
  w.db.projects = [alphaOnWindows()]
  const ui = await start($, w)
  await openSettings(ui)
  await ui.input({ key: cardKey(w, 'name', ROOT, '-0'), text: 'Website', kind: 'change' })
  await ui.input({ key: cardKey(w, 'path', ROOT, '-0'), text: '"D:\\data\\tasks-db\\"', kind: 'change' })
  await ui.input({ key: cardKey(w, 'key', ROOT, '-0'), text: 'web', kind: 'submit' })
  expect(entryOf(w, ROOT)).toMatchObject({ name: 'Website', key: 'web', file: 'D:\\data\\tasks-db\\website.json' })
  await ui.unmount()
})

test('the Add project form on Windows hints the real ToDo folder and refuses a file another project uses under another spelling', async ($, on) => {
  const w = windowsWorld(on)
  w.db.projects = [alphaOnWindows()]
  const ui = await start($, w)
  await openSettings(ui)
  await addProject(ui, 'Website', 'c:/users/me/todo/ALPHA.json')
  expect((await ui.find({ key: 'new-project-path-0' }))?.props.placeholder).toBe(`${USER_TODO}\\website.json`)
  expect(await ui.find({ type: 'Text', text: '"alpha" already uses this file.' })).toBeDefined()
  expect(projectNames(w)).toEqual(['Default', 'alpha'])
  await ui.unmount()
})

test('a project shown in a respelled folder is remembered under the stored spelling of the root', async ($, on) => {
  const w = windowsWorld(on, 'c:/work/alpha/')
  w.db.projects = [alphaOnWindows()]
  const ui = await start($, w)
  await callTool($, 'todo_add_project', { name: 'Website', file: 'D:\\data\\website.json' })
  const made = (w.db.projects as Stored[]).find(entry => entry.name === 'Website')
  expect(w.db[`active:${ROOT}`]).toBe(made?.id)
  expect(w.db['active:c:/work/alpha/']).toBeUndefined()
  await ui.unmount()
})

test('a remembered project stored under the raw spelling of a folder is still found', async ($, on) => {
  const w = windowsWorld(on, 'c:/work/alpha/')
  w.db.projects = [alphaOnWindows(), { id: 'c-side', name: 'Side', root: null, file: `${USER_TODO}\\side.json`, key: 'side' }]
  w.db['active:c:/work/alpha/'] = 'c-side'
  const ui = await start($, w)
  expect(await chipName(ui)).toBe('Side')
  await ui.unmount()
})

test('deleting a project file on Linux uses gio trash with the file as one argument', async ($, on) => {
  const w = world(on, '/work/alpha', { platform: 'linux' })
  const sideFile = '/home/me/ToDo/side.json'
  w.db.projects = [{ id: '/work/alpha', name: 'alpha', root: '/work/alpha', file: '/home/me/ToDo/alpha.json', key: 'alpha' }, { id: 'c-side', name: 'Side', root: null, file: sideFile, key: 'side' }]
  w.writeFile(sideFile, taskFile('Side', [{ ...TASK, id: 's-1', title: 'side task', createdAt: 1 }]))
  const ui = await start($, w)
  await openSettings(ui)
  await tap(ui, cardKey(w, 'remove', 'c-side'), 1, 0, 8)
  await ui.press({ key: cardKey(w, 'delete-file', 'c-side') })
  await pressChip(ui, cardKey(w, 'delete-confirm', 'c-side'))
  expect(w.opened[0]).toBe(`gio trash ${sideFile}`)
  expect(w.files[sideFile]).toBeUndefined()
  expect(w.toasts.some(text => text.includes('Trash'))).toBe(true)
  await ui.unmount()
})

const sideEntry = (file: string): Stored => ({ id: 'c-side', name: 'Side', root: null, file, key: 'side' })

const deleteSideWithFile = async (ui: Awaited<ReturnType<typeof start>>, w: ReturnType<typeof world>) => {
  await openSettings(ui)
  await tap(ui, cardKey(w, 'remove', 'c-side'), 1, 0, 8)
  await ui.press({ key: cardKey(w, 'delete-file', 'c-side') })
  await pressChip(ui, cardKey(w, 'delete-confirm', 'c-side'))
}

test('after the Recycle Bin or gio trash the saved copy of the tasks is kept, only macOS drops it', async ($, on) => {
  const w = windowsWorld(on)
  const sideFile = 'D:\\data\\side.json'
  const side = [{ ...TASK, id: 's-1', title: 'side task', createdAt: 1 }]
  w.db.projects = [alphaOnWindows(), sideEntry(sideFile)]
  w.db['project:custom:c-side'] = side
  w.writeFile(sideFile, taskFile('Side', side))
  const ui = await start($, w)
  await deleteSideWithFile(ui, w)
  expect(w.files[sideFile]).toBeUndefined()
  expect(projectNames(w)).toEqual(['Default', 'alpha'])
  expect(w.db['project:custom:c-side']).toEqual(side)
  await ui.unmount()
})

test('on Linux the saved copy is kept after gio trash too', async ($, on) => {
  const w = world(on, '/work/alpha', { platform: 'linux' })
  const sideFile = '/home/me/ToDo/side.json'
  const side = [{ ...TASK, id: 's-1', title: 'side task', createdAt: 1 }]
  w.db.projects = [...(w.db.projects as Stored[]), sideEntry(sideFile)]
  w.db['project:custom:c-side'] = side
  w.writeFile(sideFile, taskFile('Side', side))
  const ui = await start($, w)
  await deleteSideWithFile(ui, w)
  expect(w.files[sideFile]).toBeUndefined()
  expect(w.db['project:custom:c-side']).toEqual(side)
  await ui.unmount()
})

test('a task file on a network share is never sent to the Recycle Bin: nothing runs and the file stays', async ($, on) => {
  const w = windowsWorld(on)
  const sideFile = '\\\\server\\share\\side.json'
  const side = [{ ...TASK, id: 's-1', title: 'side task', createdAt: 1 }]
  w.db.projects = [alphaOnWindows(), sideEntry(sideFile)]
  w.db['project:custom:c-side'] = side
  w.writeFile(sideFile, taskFile('Side', side))
  const ui = await start($, w)
  await deleteSideWithFile(ui, w)
  expect(w.opened).toEqual([])
  expect(w.fileTasks(sideFile).map(task => task.title)).toEqual(['side task'])
  expect(w.db['project:custom:c-side']).toEqual(side)
  await ui.unmount()
})
