import type { EngineInterface, Register, RenderInput } from 'claude-code'

import type { ListPart } from '../types'

import { linkSentTasks } from './chat/link'
import { fileIntoSection } from './chat/section'
import { firstPromptTasks } from './chat/title'
import { toggleDragDebug } from './drag/debug-log'
import { trackDrag, underlayAnswer } from './drag/live'
import { isDragTargetMessage, isUnderlayPoll } from './pane/message-guards'
import { closeOutside, onListMessage } from './pane/messages'
import { renderPane } from './pane/tree'
import { initialize, markPaneClosed, openPane, refresh, settleFields, SYNC_MS } from './session'
import { drawsSnapped, setSnapped, takesFractions } from './snap'
import { PANE_TITLE, readPaneClosed, updatePaneClosed } from './state'
import { toolAddProject, toolProjects } from './tools/projects'
import { toolInput, toolReply } from './tools/shared'
import { TOOL_SPECS } from './tools/specs'
import { toolAdd, toolTasks, toolUpdate } from './tools/tasks'

const PANE = 'todo'

const drawPane = async ($: EngineInterface, e: RenderInput<'Pane'>) => {
  const elements = $.ui.resolve(e)
  const drawsClients = e.surface === 'desktop' || e.surface === 'terminal'
  const Client = drawsClients && 'Client' in elements ? elements.Client : undefined
  const part = (key: string, props: ListPart, height?: number, width: number | string = '100%') =>
    Client === undefined ? undefined : (
      <Client key={key} {...(height === undefined ? {} : { height })} module="./list.tsx" props={props} width={width} />
    )

  return renderPane($, e, elements, Client !== undefined, part)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const engine = await $.session.version().catch(() => undefined)
    setSnapped(engine !== undefined && !takesFractions(engine.base ?? engine.version))
    await initialize($, await $.session.root())
    await $.command.register({ name: 'todo', description: "Open this project's ToDo list" })
    for (const spec of TOOL_SPECS) await $.tool.register(spec).catch(() => undefined)
    $.clock.every(SYNC_MS, () => void refresh($))
    if (!(await readPaneClosed($))) void openPane($)

    return next(e)
  })

  on('tool.run', { tool: 'mcp__todo__todo_projects' }, async $ => toolReply(toolProjects($)))
  on('tool.run', { tool: 'mcp__todo__todo_add_project' }, async ($, e) => toolReply(toolAddProject($, toolInput(e))))
  on('tool.run', { tool: 'mcp__todo__todo_tasks' }, async ($, e) => toolReply(toolTasks($, toolInput(e))))
  on('tool.run', { tool: 'mcp__todo__todo_add' }, async ($, e) => toolReply(toolAdd($, toolInput(e))))
  on('tool.run', { tool: 'mcp__todo__todo_update' }, async ($, e) => toolReply(toolUpdate($, toolInput(e))))

  on('classic.UserPromptSubmit', async ($, e, next) => {
    await linkSentTasks($, e.prompt, e.agent_id, e.source).catch(() => undefined)
    const sent = await firstPromptTasks($, e.prompt, e.agent_id, e.source).catch(() => undefined)
    const context = sent === undefined ? undefined : await fileIntoSection($, sent.codes).catch(() => undefined)
    const result = await next(e)
    if (result.block !== undefined || sent === undefined) return result

    return { ...result, sessionTitle: sent.title, ...(context === undefined ? {} : { additionalContext: [...(result.additionalContext ?? []), context] }) }
  })

  on('ui.close', async ($, e, next) => {
    if (e.id === PANE && e.origin.kind === 'person') await markPaneClosed($).catch(() => undefined)

    return next(e)
  })

  on('command.run', { command: 'todo' }, async ($, e) => {
    if (e.args.trim().toLowerCase() === 'debug') return { text: await toggleDragDebug($) }
    await settleFields($)
    await updatePaneClosed($, () => false)
    await $.ui.close({ id: PANE })
    const opened = await $.ui.open({ id: PANE, title: PANE_TITLE, focus: true })

    return { text: opened.isPlaced ? 'ToDo pane opened.' : `The ToDo pane could not open here: ${opened.reason}` }
  })

  on('ui.press', async ($, e, next) => {
    if (e.requestId === PANE) await closeOutside($, e.element)

    return next(e)
  })

  on('ui.input', async ($, e, next) => {
    if (e.requestId === PANE) await closeOutside($, e.element)

    return next(e)
  })

  on('ui.message', async ($, e, next) => {
    if (e.requestId === PANE && isUnderlayPoll(e.data)) return { props: await underlayAnswer($) }
    if (e.requestId === PANE && isDragTargetMessage(e.data)) {
      await trackDrag($, e.data)
      return next(e)
    }
    if (e.requestId === PANE) await closeOutside($, e.element)
    if (e.requestId === PANE) await onListMessage($, e.data, e.surface)

    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, drawPane).catch(($, e) => {
    if (drawsSnapped()) throw new Error('the ToDo pane could not be drawn')
    setSnapped(true)

    return drawPane($, e)
  })
}
