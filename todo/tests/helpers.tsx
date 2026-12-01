import type { On } from 'claude-code'
import { mock } from 'claude-code/testing'
import type { Engine, Mounted as MountedAny } from 'claude-code/testing'

import { parseInline } from '../hooks/markdown'
import { zonesOf } from '../hooks/parts/group'
import { localDayOf } from '../hooks/tasks/dates'
import type { GroupPart } from '../types'
import { SAVE_PAUSE_MS } from '../hooks/tasks/fields'

export const PANE = {
  plugin: 'todo',
  component: 'Pane',
  requestId: 'todo',
  props: {
    title: 'ToDo',
    isFocused: true,
    bodyColumns: 70,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 60 },
    view: {},
  },
} as const

export const HOME = '/home/me'
export const ALPHA_FILE = `${HOME}/ToDo/alpha.json`

type FakeFile = { text: string; mtime: number }

export type WorldOptions = { isFresh?: boolean; platform?: string; env?: Record<string, string | undefined> }

const hostPath = (path: string) => path.replace(/^.*\/(?=[A-Za-z]:[\\/]|\\\\)/, '')

export const world = (on: On, root = '/work/alpha', options: WorldOptions = {}) => {
  const db: Record<string, unknown> = {}
  const folder = root.split(/[\\/]/).filter(Boolean).pop() ?? root
  if (options.isFresh !== true && root !== '') db.projects = [{ id: root, name: folder, root, file: `${HOME}/ToDo/${folder.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`, key: folder.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'task' }]
  const files: Record<string, FakeFile> = {}
  const failingWrites = new Set<string>()
  const place: { root: string; hostSession?: string; hostFails?: boolean; platform?: string; env?: Record<string, string | undefined> } = { root, platform: options.platform, env: options.env }
  const filled: string[] = []
  const opened: string[] = []
  const copied: string[] = []
  const toasts: string[] = []
  let submitted = 0
  let mtime = 1
  const clock = mock.clock(on)
  on('process.run', (_, e) => {
    opened.push(e.argv.join(' '))
    const [command, from, to] = e.argv
    if (command === 'powershell.exe') {
      const target = /DeleteFile\('((?:[^']|'')*)'/.exec(e.argv[4] ?? '')?.[1]?.replace(/''/g, "'")
      if (target !== undefined) delete files[target]
    }
    if (command === 'gio' && to !== undefined) delete files[to]
    const moved = from === undefined ? undefined : files[from]
    if (command === 'mv' && from !== undefined && to !== undefined && moved !== undefined) {
      files[to] = moved
      delete files[from]
    }
    return { value: { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('ui.copy', (_, e) => {
    copied.push(e.text)
    return { value: { isCopied: true } }
  })
  on('store.get', (_, e) => ({ value: db[e.key] }))
  on('store.set', (_, e) => {
    db[e.key] = JSON.parse(JSON.stringify(e.value))
    return { value: undefined }
  })
  on('store.keys', () => ({ value: Object.keys(db) }))
  on('store.delete', (_, e) => {
    delete db[e.key]
    return { value: undefined }
  })
  on('session.info', () => ({ value: { transcriptPath: '', ...(place.platform === undefined ? {} : { platform: place.platform }) } }) as never)
  on('env.get', (_, e) => {
    if (e.name === 'CLAUDE_CODE_HOST_SESSION_ID' && place.hostFails === true) throw new Error('no environment')
    if (place.env !== undefined && e.name !== 'CLAUDE_CODE_HOST_SESSION_ID') return { value: place.env[e.name] }
    return { value: e.name === 'HOME' ? HOME : e.name === 'CLAUDE_CODE_HOST_SESSION_ID' ? place.hostSession : undefined }
  })
  on('fs.exists', (_, e) => ({ value: hostPath(e.path) in files }))
  on('fs.read', (_, e) => {
    const file = files[hostPath(e.path)]
    if (file === undefined) throw new Error('ENOENT')
    return { value: file.text }
  })
  on('fs.stat', (_, e) => {
    stats.push(hostPath(e.path))
    const file = files[hostPath(e.path)]
    if (file === undefined) throw new Error('ENOENT')
    return { value: { kind: 'file', size: file.text.length, mtimeMs: file.mtime, isLink: false } }
  })
  on('fs.write', (_, e) => {
    if (failingWrites.has(hostPath(e.path))) throw new Error('EACCES')
    mtime += 1
    files[hostPath(e.path)] = { text: e.text, mtime }
    return { value: undefined }
  })
  on('session.root', () => ({ value: place.root }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  const paneOpens: string[] = []
  const stats: string[] = []
  const openPanes = new Set<string>()
  on('ui.open', (_, e) => {
    paneOpens.push(e.id)
    openPanes.add(e.id)
    return { value: { isPlaced: true } }
  })
  on('ui.close', (_, e) => {
    openPanes.delete(e.id)
    return { value: undefined }
  })
  on('ui.panes', () => ({ value: [...openPanes].map(id => ({ id, title: 'ToDo', isShown: true, isFocused: false, isPlaced: true })) }))
  on('ui.toast', (_, e) => {
    toasts.push(e.text)
    return { value: undefined }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.read', () => ({ value: { text: '', cursor: 0 } }))
  on('prompt.fill', (_, e) => {
    filled.push(e.text)
    return { isFilled: true }
  })
  on('prompt.submit', () => {
    submitted += 1
    throw new Error('a prompt was submitted')
  })
  const fileTasks = (path = ALPHA_FILE) =>
    (JSON.parse(files[path]?.text ?? '{"tasks":[]}') as { tasks: { id: string; title: string; type?: string; description: string; status?: string; parentId?: string }[] }).tasks
  const writeFile = (path: string, value: unknown) => {
    mtime += 1
    files[path] = { text: JSON.stringify(value, null, 2), mtime }
  }
  return { paneOpens, openPanes, stats, db, files, failingWrites, place, filled, opened, copied, toasts, clock, fileTasks, writeFile, submittedCount: () => submitted }
}

type Mounted = MountedAny<'desktop', 'Pane'>
type DrawnRow = {
  kind: string
  id: string
  title: string
  taskType: string
  status: { label: string }
  priority: { label: string }
  isSelected: boolean
}

export const COLUMNS = 70
export const AT = { done: 1, title: 15, priority: 62, status: 65, select: 68 }
const OPTION_HEIGHT = 1.4
const FIRST_OPTION_TOP = 0.25
export const STATUS_INDEX = { todo: 0, ongoing: 1, review: 2, finished: 3 }
export const PRIORITY_INDEX = { high: 0, medium: 1, low: 2 }

export const rows = async (ui: Mounted) =>
  (await ui.findAll({ type: 'Client' }))
    .map(found => ({ key: found.key ?? '', drawn: found.props.props as DrawnRow }))
    .filter(found => found.drawn.kind === 'row')
    .map(found => ({
      key: found.key,
      props: {
        id: found.drawn.id,
        title: found.drawn.title,
        type: found.drawn.taskType,
        statusText: found.drawn.status.label,
        priorityText: found.drawn.priority.label,
        isSelected: found.drawn.isSelected,
      },
    }))

export const rowOf = async (ui: Mounted, title: RegExp) => (await rows(ui)).find(row => title.test(row.props.title))

const titleField = async (ui: Mounted) => (await ui.findAll({ type: 'Input' })).find(input => /^new-\d+$/.test(input.key ?? ''))

export const openCreate = async (ui: Mounted) => {
  if ((await titleField(ui)) !== undefined) return
  await ui.resize({ columns: 10, rows: 2, in: 'create-open' })
  await ui.pointer({ type: 'down', x: 2, y: 0, button: 'left', in: 'create-open' })
}

export const CHOICES_WIDTH = 33
const CHOICE_STEP = 11
const CHOICE_INDEX = { status: { todo: 0, ongoing: 1, review: 2, finished: 3 }, priority: { high: 0, medium: 1, low: 2 }, type: { epic: 0, feature: 1, bug: 2 } }

export const choose = async <F extends keyof typeof CHOICE_INDEX>(ui: Mounted, field: F, value: keyof (typeof CHOICE_INDEX)[F]) => {
  await openCreate(ui)
  const index = CHOICE_INDEX[field][value] as number
  const count = ((await ui.find({ key: `choose-${field}` }))?.props.props as { options: unknown[] }).options.length
  await ui.resize({ columns: count * CHOICE_STEP, rows: 1, in: `choose-${field}` })
  await ui.pointer({ type: 'down', x: index * CHOICE_STEP + 5, y: 0, button: 'left', in: `choose-${field}` })
}

export const chosen = async (ui: Mounted, field: string) => ((await ui.find({ key: `choose-${field}` }))?.props.props as { value: string } | undefined)?.value

export const setDescription = async (ui: Mounted, id: string, text: string, key = `description-${id}`) => {
  const field = await ui.find({ key })
  if (field?.type === 'Client') await ui.post({ editor: id, value: text }, { in: key })
  else await ui.input({ key, text, kind: 'change' })
}

export const submitCreate = async (ui: Mounted) => {
  const button = await ui.find({ key: 'create-submit' })
  if (button?.type !== 'Client') return ui.press({ key: 'create-submit' })
  await ui.resize({ columns: 8, rows: 2, in: 'create-submit' })
  await ui.pointer({ type: 'down', x: 2, y: 0, button: 'left', in: 'create-submit' })
}

export const pressChip = async (ui: Mounted, key: string) => {
  const chip = await ui.find({ key })
  if (chip?.type === 'Client') return tap(ui, key, 1, 0, 8)
  return ui.press({ key })
}

export const addProject = async (ui: Mounted, name: string, path = '') => {
  if ((await ui.find({ key: 'project-form' })) === undefined) await openProjectForm(ui)
  const inputs = await ui.findAll({ type: 'Input' })
  const nameKey = inputs.find(input => /^new-project-name-\d+$/.test(input.key ?? ''))?.key ?? ''
  const pathKey = inputs.find(input => /^new-project-path-\d+$/.test(input.key ?? ''))?.key ?? ''
  await ui.input({ key: nameKey, text: name, kind: 'change' })
  await ui.input({ key: pathKey, text: path, kind: 'change' })
  await pressChip(ui, 'project-add')
}

const SECTIONS = ['text', 'statuses', 'projects', 'more']

export const isSectionOpen = async (ui: Mounted, id: string) => {
  const header = await ui.find({ key: `section-${id}` })
  if (header?.type === 'Client') return (header.props.props as { isOpen: boolean }).isOpen
  return header?.text.includes('▾') ?? false
}

export const toggleSection = async (ui: Mounted, id: string) => {
  const header = await ui.find({ key: `section-${id}` })
  if (header?.type !== 'Client') return ui.press({ key: `section-${id}` })
  await ui.resize({ columns: 30, rows: 2, in: `section-${id}` })
  await ui.pointer({ type: 'down', x: 3, y: 0, button: 'left', in: `section-${id}` })
}

export const expandSections = async (ui: Mounted) => {
  for (const id of SECTIONS) {
    if ((await ui.find({ key: `section-${id}` })) !== undefined && !(await isSectionOpen(ui, id))) await toggleSection(ui, id)
  }
}

export const expandProjects = async (ui: Mounted) => {
  for (const row of await ui.findAll({ type: 'Client' })) {
    const key = row.key ?? ''
    if (!key.startsWith('project-row-') || key.endsWith('-default') || (row.props.props as { isOpen: boolean }).isOpen) continue
    await ui.resize({ columns: 30, rows: 2, in: key })
    await ui.pointer({ type: 'down', x: 3, y: 0, button: 'left', in: key })
  }
}

export const openSettings = async (ui: Mounted) => {
  await tap(ui, 'settings-icon', 1, 0, 3)
  await expandSections(ui)
  await expandProjects(ui)
}

export const openProjectForm = async (ui: Mounted) => {
  if ((await ui.find({ key: 'project-form-open' })) !== undefined) return pressChip(ui, 'project-form-open')
  await ui.resize({ columns: 40, rows: 2, in: 'section-projects' })
  await ui.pointer({ type: 'down', x: 38, y: 0, button: 'left', in: 'section-projects' })
}

export const newTask = async (ui: Mounted, text: string) => {
  await openCreate(ui)
  await ui.input({ key: (await titleField(ui))?.key ?? '', text })
}

export const tap = async (ui: Mounted, key: string, x = 1, y = 0, columns = COLUMNS) => {
  await ui.resize({ columns, rows: 1, in: key })
  await ui.pointer({ type: 'down', x, y, button: 'left', in: key })
  if ((await ui.find({ key })) !== undefined) await ui.pointer({ type: 'up', x, y, button: 'left', in: key })
}

export const click = (ui: Mounted, id: string, x: number) => tap(ui, `row-${id}`, x)

export const menuOf = (ui: Mounted, id: string, field: 'status' | 'priority') => ui.find({ key: `menu-${field}-${id}` })

export const pick = async (ui: Mounted, id: string, field: 'status' | 'priority' | 'project', index: number) => {
  const y = FIRST_OPTION_TOP + OPTION_HEIGHT * (index + 0.5)
  await ui.pointer({ type: 'down', x: 3, y: Math.floor(y), fine: { x: 3.5, y }, button: 'left', in: `menu-${field}-${id}` })
}

export const groupOf = async (ui: Mounted, status: string) =>
  (await ui.find({ key: `group-${status}` }))?.props.props as
    | { label: string; count: number; isFolded: boolean; types: { type: string; count: number }[] }
    | undefined

export const toggleGroup = (ui: Mounted, status: string) =>
  ui.pointer({ type: 'down', x: 5, y: 0, button: 'left', in: `group-${status}` })

export const start = async ($: Engine, w: ReturnType<typeof world>, surface: 'desktop' | 'terminal' | 'vscode' = 'desktop') => {
  await $.session.start({ cwd: w.place.root, surface, isInteractive: true })
  return $.ui.mount({ ...PANE, surface: surface as 'desktop' })
}

export const drawnText = async (ui: Mounted) => {
  const parts = [await ui.drawn()]
  for (const client of await ui.findAll({ type: 'Client' })) {
    await ui.resize({ columns: COLUMNS, rows: 1, in: client.key ?? '' })
    parts.push(await ui.drawn({ in: client.key ?? '' }))
  }
  return JSON.stringify(parts)
}

export type DrawnNode = { type: string; props?: Record<string, unknown>; children?: (DrawnNode | string)[] }

export const svgsIn = (node: DrawnNode | string): Record<string, unknown>[] =>
  typeof node === 'string'
    ? []
    : [...(node.type === 'Svg' ? [node.props ?? {}] : []), ...(node.children ?? []).flatMap(child => svgsIn(child))]

export const CENTER_BELOW_GRIP = 0.225

export const drag = async (ui: Mounted, id: string, ys: number[], release = true) => {
  await ui.resize({ columns: COLUMNS, rows: 1, in: `row-${id}` })
  await ui.pointer({ type: 'down', x: 15, y: 0, fine: { x: 15.5, y: 0.5 }, button: 'left', in: `row-${id}` })
  for (const y of ys.map(one => one + CENTER_BELOW_GRIP)) await ui.pointer({ type: 'move', x: 15, y: Math.floor(y), fine: { x: 15.5, y }, button: 'left', in: `row-${id}` })
  const last = (ys[ys.length - 1] ?? 0.275) + CENTER_BELOW_GRIP
  if (release) await ui.pointer({ type: 'up', x: 15, y: Math.floor(last), fine: { x: 15.5, y: last }, button: 'left', in: `row-${id}` })
}

export const groupTitles = async (ui: Mounted, status: string) =>
  (await rows(ui)).filter(row => row.props.statusText === status).map(row => row.props.title).reverse()

export type Entry = { id: string; name: string; root: string | null; file: string; color?: string }

export const projectNames = (w: ReturnType<typeof world>) => ((w.db.projects ?? []) as Entry[]).map(entry => entry.name)
export const chipName = async (ui: Mounted) => ((await ui.find({ key: 'project-chip' }))?.props.props as { name: string }).name
export const taskFile = (name: string, tasks: unknown[] = []) => ({ version: 2, project: { id: name, name, root: null }, tasks, collapsed: [] })

export const editorKey = (id: string) => `description-${id}`

export const press = async (ui: Mounted, id: string, key: string, mods: { meta?: true; shift?: true; ctrl?: true } = {}, field = editorKey(id)) => {
  await ui.key({ key, ...mods, in: field })
}

export const typeIn = async (ui: Mounted, id: string, text: string, field = editorKey(id)) => {
  for (const char of text) await ui.key({ key: char === '\n' ? 'return' : char, in: field })
}

export const openEditor = async (ui: Mounted, w: ReturnType<typeof world>, title: string) => {
  await newTask(ui, title)
  const id = (await rowOf(ui, new RegExp(title)))?.props.id ?? ''
  await click(ui, id, AT.title)
  await ui.press({ key: `plain-${id}` })
  await ui.resize({ columns: 60, rows: 6, in: editorKey(id) })
  const text = async () => {
    await w.clock.advance(SAVE_PAUSE_MS)
    return w.fileTasks().find(task => task.id === id)?.description
  }
  return { id, text }
}

export const paneLinks = (node: DrawnNode | string): Record<string, unknown>[] =>
  typeof node === 'string'
    ? []
    : node.type === 'Client'
      ? []
      : [...(node.type === 'Link' ? [node.props ?? {}] : []), ...(node.children ?? []).flatMap(child => paneLinks(child))]

export const textSizesIn = (node: DrawnNode | string): unknown[] =>
  typeof node === 'string' ? [] : [...(node.type === 'Text' ? [node.props?.size] : []), ...(node.children ?? []).flatMap(child => textSizesIn(child))]

export const hrefsOf = (text: string) => parseInline(text).flatMap(span => (span.href === undefined ? [] : [[span.text, span.href]]))

export const seedThree = (w: ReturnType<typeof world>) => {
  w.db['project:/work/alpha'] = [
    { id: 'c-1', title: 'alpha one', description: 'first notes', status: 'todo', priority: 'high', createdAt: 3 },
    { id: 'c-2', title: 'beta two', description: 'Mentions Gamma here', status: 'ongoing', priority: 'medium', createdAt: 2 },
    { id: 'c-3', title: 'gamma three', description: '', status: 'finished', priority: 'low', createdAt: 1 },
  ]
  w.db['collapsed:/work/alpha'] = []
}

export const isOpen = async (ui: Mounted, id: string) => (await ui.find({ key: `opened-${id}` })) !== undefined

export const CHIP_X = 57
export const familySeed = (w: ReturnType<typeof world>) => {
  w.db['project:/work/alpha'] = [
    { id: 'p-1', title: 'parent one', description: '', status: 'todo', priority: 'high', createdAt: 9 },
    { id: 's-1', title: 'child alpha', description: 'needle inside', status: 'finished', priority: 'low', type: 'bug', createdAt: 8, parentId: 'p-1' },
    { id: 's-2', title: 'child beta', description: '', status: 'todo', priority: 'medium', createdAt: 7, parentId: 'p-1' },
    { id: 'p-2', title: 'second parent', description: '', status: 'todo', priority: 'low', createdAt: 6 },
    { id: 'o-1', title: 'orphan child', description: '', status: 'ongoing', priority: 'low', createdAt: 5, parentId: 'gone' },
  ]
  w.db['collapsed:/work/alpha'] = []
}
export const rowProps = async (ui: Mounted, id: string) => (await ui.find({ key: `row-${id}` }))?.props.props as { subtasks: { done: number; total: number; isOpen: boolean } | null; indent: boolean }

type ToolOutcome = { result?: unknown; deny?: string; text?: string; isError?: true }
export const rawTool = async ($: Engine, name: string, input: Record<string, unknown> = {}) =>
  (await $.tool.call({ tool: `mcp__todo__${name}`, ...input } as never)) as ToolOutcome
export const callTool = async ($: Engine, name: string, input: Record<string, unknown> = {}): Promise<ToolOutcome> => {
  const outcome = await rawTool($, name, input)
  return typeof outcome.result === 'string' && outcome.isError !== true ? { ...outcome, result: JSON.parse(outcome.result) as unknown } : outcome
}
export const failText = (outcome: ToolOutcome) => String(outcome.deny ?? outcome.text ?? '')

export const toolWorld = async ($: Engine, on: On) => {
  const w = world(on)
  w.db['project:/work/alpha'] = [
    { id: 't-1', title: 'existing', description: '', status: 'todo', priority: 'high', createdAt: 3 },
    { id: 't-2', title: 'busy', description: '', status: 'ongoing', priority: 'medium', createdAt: 2 },
  ]
  w.db['project:/work/mobile-app'] = [{ id: 'h-1', title: 'mobile task', description: '', status: 'todo', priority: 'low', createdAt: 1 }]
  w.db['collapsed:/work/alpha'] = []
  const ui = await start($, w)
  return { w, ui }
}

export const dragFrom = async (ui: Mounted, id: string, x: number, ys: number[]) => {
  await ui.resize({ columns: COLUMNS, rows: 1, in: `row-${id}` })
  await ui.pointer({ type: 'down', x, y: 0, fine: { x: x + 0.5, y: 0.5 }, button: 'left', in: `row-${id}` })
  for (const y of ys.map(one => one + CENTER_BELOW_GRIP)) await ui.pointer({ type: 'move', x, y: Math.floor(y), fine: { x: x + 0.5, y }, button: 'left', in: `row-${id}` })
  const last = (ys[ys.length - 1] ?? 0.275) + CENTER_BELOW_GRIP
  await ui.pointer({ type: 'up', x, y: Math.floor(last), fine: { x: x + 0.5, y: last }, button: 'left', in: `row-${id}` })
}

type NumberedTask = { id: string; title: string; number?: number; parentId?: string }
export const fileOf = (w: ReturnType<typeof world>, path = ALPHA_FILE) =>
  JSON.parse(w.files[path]?.text ?? '{}') as { version: number; nextNumber: number; project: { key?: string }; tasks: NumberedTask[] }

type StoredStatus = { id: string; name: string; color: string }
export const storedStatuses = (w: ReturnType<typeof world>) => ((w.db.settings as { statuses?: StoredStatus[] } | undefined)?.statuses ?? []).map(one => [one.id, one.name, one.color])
export const groupKeys = async (ui: Mounted) => (await ui.findAll({ type: 'Client' })).map(found => found.key ?? '').filter(key => key.startsWith('group-')).reverse()
export const fieldKey = async (ui: Mounted, pattern: RegExp) => (await ui.findAll({ type: 'Input' })).find(input => pattern.test(input.key ?? ''))?.key ?? ''
export const withStatuses = (w: ReturnType<typeof world>, statuses: StoredStatus[]) => {
  w.db.settings = { title: 'small', description: 'small', status: 'small', statuses, showIds: true }
}
export const DEFAULT_LIST: StoredStatus[] = [
  { id: 'todo', name: 'ToDo', color: 'blue' },
  { id: 'ongoing', name: 'In Progress', color: 'yellow' },
  { id: 'review', name: 'Review', color: 'purple' },
  { id: 'finished', name: 'Done', color: 'green' },
]

export const RULE_START = 'BEFORE ANYTHING ELSE'

export const sentText = async ($: Engine, on: On, statuses: StoredStatus[] | undefined, ids: string[]) => {
  const w = world(on)
  if (statuses !== undefined) withStatuses(w, statuses)
  w.db['project:/work/alpha'] = [
    { id: 'c-1', title: 'one', description: 'details', status: 'todo', priority: 'low', createdAt: 1 },
    { id: 'c-2', title: 'two', description: '', status: 'todo', priority: 'low', createdAt: 2 },
  ]
  const ui = await start($, w)
  if (ids.length === 1) {
    await click(ui, 'c-1', AT.title)
    await tap(ui, 'send-here-c-1', 1, 0, 8)
  } else {
    for (const id of ids) await click(ui, id, AT.select)
    await pressChip(ui, 'bulk-here')
  }
  await ui.unmount()
  return w.filled[0] ?? ''
}

type DrawnBox = { type: string; props?: Record<string, unknown>; children?: (DrawnBox | string)[] }
export const lineTop = async (ui: Mounted) => {
  await ui.resize({ columns: COLUMNS, rows: 20, in: 'underlay' })
  const boxes = (node: DrawnBox | string): DrawnBox[] => (typeof node === 'string' ? [] : [node, ...(node.children ?? []).flatMap(boxes)])
  const line = boxes((await ui.drawn({ in: 'underlay' })) as unknown as DrawnBox).find(box => box.props?.backgroundColor === 'suggestion')
  return line === undefined ? null : line.props?.top
}
export const dropBox = async (ui: Mounted) => {
  await ui.resize({ columns: COLUMNS, rows: 20, in: 'underlay' })
  const boxes = (node: DrawnBox | string): DrawnBox[] => (typeof node === 'string' ? [] : [node, ...(node.children ?? []).flatMap(boxes)])
  const box = boxes((await ui.drawn({ in: 'underlay' })) as unknown as DrawnBox).find(one => one.props?.backgroundColor === '#2f6fed1f')
  return box === undefined ? null : { top: box.props?.top, height: box.props?.height, edge: box.props?.borderColor }
}
export const poll = (ui: Mounted) => ui.post({ underlay: 'poll' }, { in: 'underlay' })
export const threeInOneGroup = (w: ReturnType<typeof world>) => {
  w.db['project:/work/alpha'] = [
    { id: 'r-1', title: 'first', description: '', status: 'todo', priority: 'high', createdAt: 3 },
    { id: 'r-2', title: 'second', description: '', status: 'todo', priority: 'medium', createdAt: 2 },
    { id: 'r-3', title: 'third', description: '', status: 'todo', priority: 'low', createdAt: 1 },
  ]
  w.db['collapsed:/work/alpha'] = []
}
export const fourAcrossGroups = (w: ReturnType<typeof world>) => {
  w.db['project:/work/alpha'] = [
    { id: 'x-1', title: 'todo a', description: '', status: 'todo', priority: 'high', createdAt: 4 },
    { id: 'x-2', title: 'todo b', description: '', status: 'todo', priority: 'medium', createdAt: 3 },
    { id: 'x-3', title: 'busy c', description: '', status: 'ongoing', priority: 'low', createdAt: 2 },
    { id: 'x-4', title: 'done d', description: '', status: 'finished', priority: 'low', createdAt: 1 },
  ]
}

export const otherSession = (w: ReturnType<typeof world>, change: (stored: { title: string; statuses: StoredStatus[] }) => void) => {
  const stored = JSON.parse(JSON.stringify(w.db.settings)) as { title: string; statuses: StoredStatus[] }
  change(stored)
  w.db.settings = stored
}

export const noon = (year: number, month: number, date: number) => new Date(year, month - 1, date, 12).getTime()

export const DAYS_COPY = 'days:project:/work/alpha'

export const openDays = (w: ReturnType<typeof world>, keys: string[]) => {
  w.db[DAYS_COPY] = { folded: [], opened: keys }
}

export const openDoneDay = (w: ReturnType<typeof world>, createdAt = 0) => openDays(w, [`finished@${localDayOf(createdAt)}`])

export const seedInOrder = (w: ReturnType<typeof world>, tasks: Record<string, unknown>[], collapsed: string[] = []) => {
  w.db['project:/work/alpha'] = tasks
  w.db['order:project:/work/alpha'] = 5
  w.db['collapsed:/work/alpha'] = collapsed
}

type CalendarProps = { title: string; cells: { label: string; day: string; isSelected: boolean; isToday: boolean; isOutside: boolean }[] }
export const CALENDAR_COLUMNS = 28
const CALENDAR_STEP = CALENDAR_COLUMNS / 7
const CALENDAR_GRID_TOP = 2.8
const CALENDAR_CELL = 1.5

export const dateChipOf = async (ui: Mounted, id: string) => (await ui.find({ key: `date-${id}` }))?.props.props as { label: string; isOpen: boolean; isIconOnly?: boolean } | undefined
export const calendarOf = async (ui: Mounted, id: string) => (await ui.find({ key: `calendar-${id}` }))?.props.props as CalendarProps | undefined
export const toggleCalendar = (ui: Mounted, id: string) => tap(ui, `date-${id}`, 1, 0, 10)

const calendarPress = async (ui: Mounted, id: string, x: number, y: number) => {
  await ui.resize({ columns: CALENDAR_COLUMNS, rows: 12, in: `calendar-${id}` })
  await ui.pointer({ type: 'down', x: Math.floor(x), y: Math.floor(y), fine: { x, y }, button: 'left', in: `calendar-${id}` })
}

export const stepMonth = (ui: Mounted, id: string, direction: 'previous' | 'next') => calendarPress(ui, id, direction === 'previous' ? 1 : CALENDAR_COLUMNS - 1, 0.8)

export const pickDay = async (ui: Mounted, id: string, day: string) => {
  const index = ((await calendarOf(ui, id))?.cells ?? []).findIndex(cell => cell.day === day)
  if (index < 0) throw new Error(`no ${day} in the calendar`)
  await calendarPress(ui, id, (index % 7) * CALENDAR_STEP + CALENDAR_STEP / 2, CALENDAR_GRID_TOP + Math.floor(index / 7) * CALENDAR_CELL + CALENDAR_CELL / 2)
}

const keysOf = (node: DrawnNode | string): string[] =>
  typeof node === 'string' ? [] : [...(typeof node.props?.key === 'string' ? [node.props.key] : []), ...(node.children ?? []).flatMap(child => keysOf(child))]

export const listOrder = async (ui: Mounted) => keysOf((await ui.drawn()) as unknown as DrawnNode).filter(key => /^(day-|row-)/.test(key)).reverse()

export const drawnInput = async (ui: Mounted, pattern: RegExp) => {
  const found = (await ui.findAll({ type: 'Input' })).find(input => pattern.test(input.key ?? ''))
  return { key: found?.key ?? '', value: found?.props.value }
}

export const typeSteps = async (ui: Mounted, pattern: RegExp, steps: string[]) => {
  const seen: { key: string; value: unknown }[] = []
  for (const text of steps) {
    await ui.input({ key: (await drawnInput(ui, pattern)).key, text, kind: 'change' })
    seen.push(await drawnInput(ui, pattern))
  }
  return seen
}

export const headerOf = async (ui: Mounted, status: string) => (await ui.find({ key: `group-${status}` }))?.props.props as GroupPart | undefined

export const pressGroupChip = async (ui: Mounted, status: string, label: string, columns = COLUMNS) => {
  const props = await headerOf(ui, status)
  if (props === undefined) throw new Error(`no header for ${status}`)
  const index = label === 'clear' ? 100 : props.chips.findIndex(chip => chip.label === label) + 1
  const zone = zonesOf(props, columns).find(one => one.index === index)
  if (zone === undefined) throw new Error(`no ${label} in the ${status} header`)
  const x = (zone.from + zone.to) / 2
  await ui.resize({ columns, rows: 1, in: `group-${status}` })
  await ui.pointer({ type: 'down', x: Math.floor(x), y: 0, fine: { x, y: 0.6 }, button: 'left', in: `group-${status}` })
}

export const chipSummary = async (ui: Mounted, status: string) => ((await headerOf(ui, status))?.chips ?? []).map(chip => `${chip.label}${chip.count}${chip.isSelected ? '*' : ''}`)

export const showPriorityCounts = (w: ReturnType<typeof world>) => {
  w.db.settings = { ...((w.db.settings ?? {}) as Record<string, unknown>), showPriorities: true }
}

export const CHAT_A = 'local_11111111-2222-3333-4444-555555555555'
export const CHAT_B = 'local_aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
export const chatOf = (w: ReturnType<typeof world>, id: string, path = ALPHA_FILE) =>
  ((JSON.parse(w.files[path]?.text ?? '{"tasks":[]}') as { tasks: { id: string; chat?: { session: string; cli?: string; at: number } }[] }).tasks.find(task => task.id === id)?.chat)

export const cardKey = (w: { db: Record<string, unknown> }, prefix: string, id: string, suffix = '') => {
  const index = ((w.db.projects ?? []) as { id: string }[]).findIndex(entry => entry.id === id)
  return `${prefix}-${index}-${id.replace(/[^A-Za-z0-9_-]/g, '_')}${suffix}`
}
