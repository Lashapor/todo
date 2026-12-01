import { PRIORITY_ORDER, TYPE_ORDER } from '../tasks/model'

const PROJECT_FIELD = { type: 'string', description: 'Project name or id from todo_projects. Leave out to use the project shown in the ToDo pane.' }
const STATUS_FIELD = { type: 'string', description: 'Status id or name, letter case and spacing ignored, from the statuses todo_tasks returns (by default ToDo, In Progress, Review, Done).' }
const WORK_RULE =
  'Whenever you work on a ToDo task, whether it was sent from the ToDo pane or the user refers to it by its ID: before anything else set it to the in-progress status (id ongoing) with todo_update; when its work is finished and waiting for the user\'s check, set it to the review status (id review); never set the done status (id finished) unless the user says the task is done. Skip a step whose status is not in the list todo_tasks returns. This applies unless the text sent with the task says otherwise: a project can send its own instruction, and that instruction wins.'

export const TOOL_SPECS = [
  {
    name: 'todo_add_project',
    description:
      'Create a new ToDo project, for example when the user asks to build a project from a list of tasks. Before creating, ask the user where to save its task file unless they already gave a location or said to use the default: call it without file to get the suggested path (nothing is created), offer that path to the user, then call again with file set to the path they chose. With file it creates the project, writes the file (or loads it when the path already holds a ToDo task file) and shows the project in the pane. Then add tasks with todo_add. It cannot delete projects.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Project name, unique among projects.' },
        file: { type: 'string', description: 'Absolute path of the project JSON task file, or of a folder to put it in (the file is then named after the project). macOS and Linux: /Users/me/Tasks/work.json or ~/Tasks. Windows: D:\\Tasks\\work.json or D:\\Tasks. Leave out to get the suggested path without creating anything.' },
        key: { type: 'string', description: 'Optional task ID prefix (letters, digits, _; at most 10). Default: the first word of the name, lowercased.' },
      },
      required: ['name'],
      additionalProperties: false,
    },
  },
  {
    name: 'todo_projects',
    description:
      "List the owner's ToDo projects: id, name, whether it is the one shown in the ToDo pane, and its task file, plus the default folder for task files and the platform. One project, Default (isDefault true), always exists and cannot be deleted; a folder without a project of its own shows it. Use it first when the owner names a project (for example \"my Website todo\") to find the exact project name or id.",
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'todo_tasks',
    description:
      `List the tasks of one ToDo project with their id, title, description, type, priority, status (id and name) and parent id (subtasks have a parentId), and the project's statuses in order (id and name). Each task has a readable ID such as web-12 (project key plus number); a subtask's is its parent's ID plus its own number, such as web-12.1; prefer the readable ID the user mentions. Use it to look up a task before changing it: the ids that todo_update and the parentId of todo_add take come from here (internal id, readable ID or number). ${WORK_RULE}`,
    inputSchema: { type: 'object', properties: { project: PROJECT_FIELD }, additionalProperties: false },
  },
  {
    name: 'todo_add',
    description:
      'Add a task to an existing ToDo project when the owner asks to add or note a task, bug, feature or epic. The project must exist first: to start a new one use todo_add_project. Optional: description (markdown), type (epic, feature, bug; default feature), priority (high, medium, low; default medium), status (id or name from todo_tasks; default the ToDo status), parentId to add it as a subtask of a top-level task (ids come from todo_tasks). Returns the new task. It cannot delete tasks or create projects.',
    inputSchema: {
      type: 'object',
      properties: {
        project: PROJECT_FIELD,
        title: { type: 'string', description: 'One-line task title.' },
        description: { type: 'string', description: 'Optional details, markdown allowed.' },
        type: { type: 'string', enum: [...TYPE_ORDER] },
        priority: { type: 'string', enum: [...PRIORITY_ORDER] },
        status: STATUS_FIELD,
        parentId: { type: 'string', description: 'Readable ID, number or internal id of a top-level task (from todo_tasks) to add this as its subtask.' },
      },
      required: ['title'],
      additionalProperties: false,
    },
  },
  {
    name: 'todo_update',
    description:
      `Change fields of one existing task when the owner asks to rename it, change its description, type, priority or status (for example mark it done). taskId is the readable ID the user mentions (for example web-12 or the subtask web-12.1, any letter case), the number (12 or #12) or the internal id, all as listed by todo_tasks. status takes a status id or name from todo_tasks. Give only the fields to change. Returns the updated task. It cannot delete tasks. ${WORK_RULE}`,
    inputSchema: {
      type: 'object',
      properties: {
        project: PROJECT_FIELD,
        taskId: { type: 'string', description: 'Readable task ID such as web-12 or web-12.1 for a subtask, the number, or the internal id, from todo_tasks.' },
        title: { type: 'string' },
        description: { type: 'string' },
        type: { type: 'string', enum: [...TYPE_ORDER] },
        priority: { type: 'string', enum: [...PRIORITY_ORDER] },
        status: STATUS_FIELD,
      },
      required: ['taskId'],
      additionalProperties: false,
    },
  },
] as const
