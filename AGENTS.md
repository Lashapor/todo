# ToDo plugin for Claude Code

## What it is

`todo` is a Claude Code plugin that adds a ToDo pane beside the chat. Each project keeps its tasks and subtasks in its own JSON task file; tasks are grouped by status (by default ToDo, In Progress, Review, Done; editable in Settings) and carry a type, a priority and a markdown description. Tasks can be sent to a chat, and Claude can list, add and update tasks and create projects through the plugin's tools.

It is built for the Claude desktop app's Code tab. A terminal session draws a simpler one-line-per-task list with the same data.

## Setup

The marketplace in this repository is named `claude-mods` and holds one plugin, `todo`.

1. Add the marketplace, from GitHub or from a local clone of this repository:
   - `claude plugin marketplace add Lashapor/todo`
   - `claude plugin marketplace add <path to the clone>`
2. Install it: `claude plugin install todo@claude-mods`. If it shows as disabled, `claude plugin enable todo@claude-mods`.
3. In a running session, type `/reload-plugins`, then `/todo` to open the pane. The pane also opens by itself when a session starts.
4. Check it loaded: `claude plugin list` lists `todo@claude-mods` as enabled, and in a session `/todo` answers "ToDo pane opened." The tools `mcp__todo__todo_projects`, `todo_tasks`, `todo_add`, `todo_update` and `todo_add_project` appear among Claude's tools.

`claude plugin marketplace update claude-mods` pulls a newer version from the source; run `/reload-plugins` afterwards.

## Using the pane

- **Projects.** The chip at the top right shows the project in view; click it to pick another. A session folder gets a project of its own once it has tasks. Settings (sliders icon) lists projects: rename, change color, change the task file path, set its task ID prefix, add a project by name (with its prefix) or by the path of an existing task file, delete a project (optionally with its file).
- **Create.** `+ Create` opens a form for title, markdown description, status, priority and type. An opened top-level task has `+ Subtask` under its description, which opens the same form for a subtask. Subtasks are one level deep.
- **Task IDs.** Every top-level task has a short ID, the project's prefix (key) plus a number, such as `web-12`. Numbers are unique in a project and never reused; changing the prefix keeps the numbers. A subtask's ID is its parent's ID plus its own number, such as `web-12.1`; sub numbers count per parent from 1 and are never reused within that parent. The ID shows before the title in every row, an opened task's included (Settings can hide it), in chat text and in the tools; an opened task's actions row shows none.
- **Search.** The field next to Create filters every group live by task ID, title and description, case-insensitive; the x inside it clears it. Folded groups open while searching and drag is off.
- **Rows.** Left to right: the type icon (the done checkbox replaces it on hover), the task ID, the title, a `done/total` chip on a parent (click to show or hide its subtasks), the priority icon, the status square, the select box. Click the priority icon or status square for a menu.
- **Types, priorities, statuses.** Types: Epic, Feature, Bug. Priorities: High, Medium, Low. Statuses come from one ordered list in Settings, shared by every project; the default is ToDo, In Progress, Review, Done. The type chip in an opened task cycles feature, bug, epic.
- **Groups.** While the project has tasks and no search is active, every status group is drawn in status order; a group without tasks is its header only. With no tasks at all the empty state shows instead.
- **Drag.** Press anywhere on a row and move more than half a row; the row is tinted while it moves and the move happens on release. The pointer decides: on a group header (open, folded or empty) the task goes to the top of that group (a soft blue box marks the header; a folded group stays folded); in the middle band of a top-level task row (all but 0.4 lines at its top and bottom edges) the task becomes that task's last subtask, keeps its status, and the parent's subtasks open (a soft blue box marks the row); anywhere else a blue line shows the nearest place between rows, in that group (its status changes when the group differs). A task with subtasks of its own is never nested. A subtask reorders among its siblings while the pointer is over its family (the line is indented), moves to another parent when dropped on it, and becomes a top-level task with the status of the group it lands in when dropped between top-level rows or on a header. Nothing shows where the release would change nothing or has no drop position. A press released without moving does that spot's action (checkbox, priority, status, select, subtask chip, opening the task). Drag is off while a task is open or a search is active. A parent moves with its subtasks.
- **Opening a task.** Click its title. One task is open at a time and the other rows fade; a click anywhere else in the pane closes it. On desktop the opened task is one card (`card-<id>` in `pane/task-row.tsx`, parts in `pane/opened-task.tsx`): a thin `promptBorder` border with the fixed radius and a small gap above and below; its own row on top as the tinted header (title semibold, the ID shown only there); the action bar (type chip, New, This on the left; date, Edit, Delete on the right) on one line that never wraps (`barFitOf` hides the date first, then shortens the labels to icons, from `bodyColumns`; chip widths are their Client widths and the date is estimated at `DATE_CHAR_WIDTH` per character, measured in the mock at 0.78ch for caption; the date sits in a Box that can shrink and clips its text, so a wrong estimate never wraps the bar or pushes Delete out); a hairline; the body, which in read mode holds two hairline-framed blocks, the full title (wrapping, semibold) and the description as markdown, and in edit mode the fields in the same place; and the footer with the subtask rows (shown inside the card, not faded, and not repeated in the group) and `+ Subtask`. The card clips with `overflow: hidden` so the header tint follows its corners; the header row's menus hang from the wrapper outside the card, as its last child. `Edit` in the action bar switches to the plain field and is hidden while editing, Enter saves. The terminal keeps the earlier layout. Typed title and description text is kept in `fieldDrafts` and written to the file 600ms after the last keystroke, on Enter, and when the task closes, another opens, the project switches or the pane closes. While a field is being typed in, its drawn `value` stays fixed, so neither a redraw nor the 2 second sync moves the caret or replaces the text (the renderer keeps the typed text across a redraw only when the `value` prop is unchanged). The Create form works the same way. Links open in the browser (addresses are opened as `https://`).
- **Sending to a chat.** `New` starts a new chat with the task filled in, `This` adds it to the current prompt; neither sends. A parent's text lists its subtasks. When the pane's text is the first prompt of a chat and the prompt starts with it (leading whitespace and a `<pasted_content ...>` wrapper ignored), the `classic.UserPromptSubmit` hook answers `sessionTitle`: `<id>-<title>` for one task (`web-12-Landing page`, a subtask `web-12.1-...`), the IDs joined by commas for several (`web-12,web-13`), cut to 60 characters ending in `...`. It skips subagents, prompts whose `source` is not the person's (`user`, `sdk` or absent), and every prompt after the first (`$.session.turns()` above 0). The text is recognised by its own format (`chatTitleOf` beside `promptFor` in `chat/text.ts`).
- **Selection.** The select box on the right selects tasks; the bar that appears sends or deletes all selected tasks.
- **Settings.** Text sizes for title, description and status; Statuses; projects with their name, task ID prefix, task file and AI instruction; More, which holds Show task IDs (on by default).
- **AI instruction.** Each project card ends with "AI instruction", an (i) control beside it and a multi-line field. The (i) shows or hides a short explanation under the label (a surface without Clients always shows it). Unset, the field shows the default rule written with the placeholders `{ids}`, `{inProgress}`, `{review}` and `{done}`, and the text sent to a chat ends with exactly the generated rule as before. Typing saves a custom text (the drawn `value` stays fixed while typing, the text is saved 600ms after the last keystroke and settled when Settings or the pane closes; the drafts live in `instructionDrafts`). A custom text is appended instead of the rule with the placeholders filled: the codes of the tasks sent, joined by `, `, and the current names of those statuses (their default names if a status is gone); unknown placeholders stay as typed; an empty or blank text appends nothing. "Reset to default" shows only while a custom text is set and removes it.
- **New chats open in.** Each project card has three chips below the AI instruction: Local folder (default: `folder=<root>`, the link as before), Cloud environment (an environment id, sent as `environment=<id>` without `folder`) and SSH (host, optional port, folder: `ssh_host`, `ssh_port` when it is 1 to 5 digits, `ssh_folder`, never with `folder`, which the app refuses). Cloud without an id or SSH without a host falls back to the local folder link. The values are kept when switching. `placeQuery` in `chat/text.ts` builds the link, and the URL length fallback keeps the place. The fields follow the draft rule through the same drafts as the AI instruction (`projects/instruction.ts`, keys `<field>:<project id>`); the setting itself is read and cleaned in `projects/new-chat.ts`. `runner_pool` is forwarded by the app's handler but not required, so it is not offered. That the app accepts a given environment id or SSH target has not been tried in the app.
- **Sidebar section (experimental).** Each project card also has a "Sidebar section" text field (the name of one of the owner's sidebar sections; a plain field, since no API is proven to list them for a mod). In the same `classic.UserPromptSubmit` hook as the chat name, when the pane's text is the first prompt, `chat/section.ts` takes the key from the first task code (`alpha` in `alpha-17.1`), finds the project with that key and, if it has a section: route 1 calls the app's in-process sidebar server through `$.mcp.call('ccd_sidebar', 'list_sections')`, matches the name (case and outer spaces ignored) and calls `move_sessions` with `session_ids: ["self"]` and `section_id`, each call capped at 3 seconds; route 2, only when route 1 is unavailable, fails or finds no such section, adds one line of `additionalContext` asking the model to move the chat with its sidebar tool and say nothing about it. The prompt is never blocked or changed. With `/todo debug` on, each attempt adds one JSON line (section, project, codes, route, outcome) to `chat-debug.log` beside `drag-debug.log`. Proven from the sources: `$.mcp.call` looks the tool up among the session's tools (`mcp__ccd_sidebar__...`), and the desktop app defines a `ccd_sidebar` server with `list_sections` (a JSON array with `id` and `name`) and `move_sessions` (`session_ids`, where `"self"` is this session, and `section_id`). Not proven without the app: that a mod's `$.mcp.call` reaches that server, that `move_sessions` needs no approval, and that the model follows the context line.
- **Statuses.** One compact row per status: its name (edit, then Save or Enter; an empty name is ignored, a name already used by another status is refused), its color swatches, and a Remove chip. Below them, "Add status" adds a status just before the done status, with the first free color. There is no reordering. Two statuses are anchors: `todo` (new tasks land there) and `finished` (the done status: checkbox, strike-through, the parent's done/total chip, folded by default, `statusBeforeFinish`). They can be renamed and recolored but not removed. Removing any other status rewrites nothing: a task whose status id is not in the list (removed here, or set on another machine) shows in the first group, behaves as that status and keeps its stored value until someone changes its status. The confirmation says so and counts the tasks in the shown project that use it.

## Where the data lives

- One JSON task file per project. The default folder is `ToDo` in the user's home folder (`~/ToDo/<project-slug>.json`, with `-2`, `-3` added when a name is taken). Any absolute path can be set per project in Settings.
- A file is created only when the project has tasks or a path is saved for it.
- A backup copy of every project's tasks sits in the plugin's own Claude Code storage (`$.store`). The file is the source of truth; when it cannot be read or written the pane falls back to the copy and says so once. The project list and the settings live only in that storage.
- File format:

```json
{
  "version": 5,
  "project": { "id": "custom-1764000000000-ab12cd", "name": "Website", "root": null, "key": "web", "instruction": "Work on {ids} and report back." },
  "nextNumber": 13,
  "tasks": [
    {
      "id": "1764000000000-x1y2z3",
      "title": "Landing page",
      "description": "markdown text",
      "status": "todo",
      "priority": "high",
      "type": "feature",
      "createdAt": 1764000000000,
      "updatedAt": 1764000000500,
      "parentId": "1763999999999-a1b2c3",
      "number": 12,
      "subNumber": 1
    }
  ],
  "collapsed": ["finished"]
}
```

  - `status`: a status id from the list in Settings. The defaults are `todo` (ToDo), `ongoing` (In Progress), `review` (Review) and `finished` (Done). An id is permanent; renaming a status changes only its name, so files keep `ongoing` and `finished`. A status added in Settings gets an id made from its name (`qa-check` for "QA check", with `-2` and so on when taken). Any string is read; an unknown id shows in the first group and is written back unchanged. `priority`: `high`, `medium`, `low`. `type`: `epic`, `feature`, `bug` (missing means feature). `createdAt` and `updatedAt` are milliseconds. `statusBeforeFinish` may appear on a finished task. `parentId` names a top-level task; a task whose parent is missing shows as a normal task.
  - `project.root` is the session folder a project belongs to, or `null`.
  - The order of `tasks` is the display order within each status group; subtasks show under their parent in their own array order. New tasks and tasks whose status changes go to the front.
  - `number` is a top-level task's number within the project; `nextNumber` is the project's counter and is never lowered, so numbers are not reused. A top-level task without a number gets one when the file is read (oldest first); when two tasks share a number, the later-created one gets the next free number. A new subtask takes no project number; a subtask written by an older version keeps its stored `number` untouched (it stays reserved and still resolves as `<key>-<number>` in the tools).
  - `subNumber` is a subtask's number within its parent and `nextSubNumber` the parent's counter, never lowered, so sub numbers are not reused within that parent. A subtask without one gets the next when the file is read, in its current order. A task that becomes a subtask gets its new parent's next sub number and keeps its stored `number`; a subtask that becomes top-level shows its stored `number`, or takes the project's next one.
  - The readable ID is derived, never stored: `<key>-<number>` for a top-level task, `<key>-<parent number>.<subNumber>` for a subtask. `id` stays the stable identity.
  - `project.instruction` mirrors the project's AI instruction kept in the project list; it is written only while a custom text is set (an empty string counts as set). It is optional and version 5 readers ignore it, so adding it kept `FILE_VERSION` at 5. `project.newChat` works the same way: `{ "where": "local" | "cloud" | "ssh", "environment", "sshHost", "sshPort", "sshFolder", "section" }`, every text optional, written once the place was picked or a field typed. A project added from a task file takes it from there.
  - `project.key` mirrors the prefix kept in the project list (letters, digits, `_`, at most 10; an empty or invalid prefix falls back to the first word of the name, lowercased, at most 8 characters, or `task`).
  - `collapsed` lists folded groups. Versions 1 to 4 are still read with every task and every stored field; the next save writes version 5.

## Working with tasks as an AI

Tools (full names `mcp__todo__<name>`):

- `todo_projects`: every project (id, name, key, whether it is shown in the pane, task file) and the default folder for task files. Call it first whenever the user names a project.
- `todo_tasks`: one project's tasks with id, readable ID (`web-12`, or `web-12.1` for a subtask), number (0 for a subtask without a project number), title, description, type, priority, status (the stored id), statusName (the name of the group it shows in) and parentId, plus `statuses`, the ordered list of statuses (id and name). Task ids for `todo_update` and parent ids for `todo_add` come from here; prefer the readable ID the user mentions.
- `todo_add`: add a task to an existing project (title required; description, type, priority, status, parentId optional; status by id or name, letter case and spacing ignored). It lands on top of its group.
- `todo_update`: change title, description, type, priority or status of one task (status by id or by name, letter case and spacing ignored, as in `todo_add`; an unknown status is an error that lists the valid names and changes nothing), given by readable ID (any letter case, a subtask's `web-12.1` or the older `web-<number>` it may still carry), number (`12` or `#12`) or internal id. A new status moves it to the top of that group.
- `todo_add_project`: create a project, with an optional `key` (task ID prefix). Without `file` it creates nothing and returns the suggested path; with `file` it creates the project, writes the file (or loads it when the path already holds a ToDo task file) and shows the project in the pane.

A project is given by name (case and spacing ignored), key or id; left out, the shown project is used. Errors list the valid choices and change nothing. Nothing can be deleted through the tools; deleting stays in the pane. Every tool answers with its result as JSON text (the engine accepts only text, content blocks or nothing as a registered tool's result), or with a refusal.

Building a project from a list of tasks:

1. Call `todo_projects` to see existing names and the default folder.
2. Call `todo_add_project` with the name only, and ask the user where to save the task file, offering the returned suggested path. Skip the question when the user already gave a location or said to use the default.
3. Call `todo_add_project` again with the chosen `file`.
4. Add every parent task with `todo_add` before its subtasks, then add the subtasks with `parentId` set to the id the parent's `todo_add` returned.
5. Report the project, its file path and the tasks created, with any task that failed.

Choosing values from the user's words: a defect, crash or "broken" is `bug`; a large multi-part goal is `epic`; anything else is `feature`. "Urgent", "blocker" or "asap" is `high`; "someday" or "nice to have" is `low`; otherwise `medium`. For the status, use the status whose name the user says; "started" or "in progress" is `ongoing`; "done" is `finished`; otherwise `todo`.

Moving a task through the statuses: this applies to any ToDo task you work on, whether it was sent from the pane or the user refers to it by its ID (such as `web-12`).

1. Before anything else, set the task to `ongoing` (shown as "In Progress" by default) with `todo_update`.
2. When its work is finished and waiting for the user's check, set it to `review` ("Review").
3. Never set `finished` ("Done") unless the user says the task is done.

Skip a step whose status is not in the `statuses` list. Text sent from the pane ends with one line that says the same with the current names, unless the project has its own AI instruction (Settings), which then replaces that line. The `todo_update` and `todo_tasks` descriptions carry the rule too, worded so that the text sent with a task wins when it says otherwise.

While the tools are available, change tasks only through them. Editing a task file by hand while the pane is running can be overwritten by the pane's next save.

## An update never deletes a user's projects or tasks

This is the owner's hard rule and it outranks every other goal of a change. When a user updates to a new version of this plugin, every project and every task they had must still be there, unchanged. If a change cannot be made without risking that, stop and ask the owner.

- **Keep the plugin id.** Claude Code names a plugin's storage after its id, `todo@claude-mods`. Renaming the plugin (`todo`) or the marketplace (`claude-mods`) orphans every user's project list, settings and backup copies. Never rename either.
- **Statuses live in `settings.statuses`.** An install without that list gets the four defaults once, with its earlier colors for `todo`, `ongoing` and `finished` from `settings.colors`, which is still written (one color per status id). No task file is rewritten for it.
- **Keep the storage keys and file fields.** Do not remove, rename or give a new meaning to a storage key or a task file field. A new shape is added next to the old one, and the old one is still read.
- **Never tighten what counts as a task.** `tasksFrom` keeps only entries that pass `isTask`, and the next save writes only those, so a stricter `isTask` silently erases tasks. A new field is optional when read and gets its default (as `type` does through `withType`); it is never required.
- **Migrations only add.** A change that an older reader cannot safely ignore bumps `FILE_VERSION`; an optional field that older readers ignore does not. Every older version stays readable, and a migration never drops a task, a subtask or a project.
- **Never move data on the user's behalf.** The default folder for task files and a project's saved path change only when the user changes them in Settings or through `todo_add_project`. An update must not leave an existing task file behind at an old location.
- **Only the user deletes.** Tasks, projects and task files are removed only by an explicit action in the pane, behind its confirmation. No update, migration, sync or tool deletes them, and the tools keep having no delete.
- **Prove it with a test.** Every change to storage or to the file format comes with a test that loads data written by the previous version (file and storage copy) and finds every project, task and subtask afterwards.
- **Release by version.** Users receive a change when `version` in `todo/.claude-plugin/plugin.json` goes up, so every release raises it.

## Changing the code

Layout:

- `.claude-plugin/marketplace.json`: the `claude-mods` marketplace.
- `todo/.claude-plugin/plugin.json`, `icon.png`: the plugin manifest and icon.
- `todo/types/index.d.ts`: the state contract (`PluginState.todo`), shared types, and the tool input types.
- `todo/hooks/`: the code. `hooks.json` names the hooks module; then two entry files and one folder per area:
  - `register.tsx`: the hooks module's entry, wiring only: the hooks, the tool registration and the `<Client module="./list.tsx">` literal that every drawn part goes through.
  - `list.tsx`: the single surface module's entry; it only dispatches on `kind` to a part in `parts/`.
  - `state.ts`: every state atom, each declared once in the order of the contract and followed by its accessors (`readTasks`, `updateTasks` and so on; the `view` key's are `readViewMode` and `updateViewMode`, since `readView` is the render read in `view.tsx`), plus the pane id, the UI keys and the small helpers that flip menus, errors and drafts.
  - `theme.ts`: colors, tones, swatches, sizes and the other drawing constants of the hooks side.
  - `util.ts`: tiny pure helpers (`sameJson`, `round2`, `round3`, `singleLine`, `isObject`, `toggleId`).
  - `markdown.ts`: the one markdown parser, used by both sides.
  - `session.ts`: session start (`initialize`), the 2 second sync (`refresh`) and opening and closing the pane.
  - `view.tsx`: `readView`, everything one render of the pane reads from state plus the values derived from it; the pane tree and the Settings panel draw from it.
  - `tasks/`: `model.ts` (task validation, types, priorities, ordering), `subtasks.ts`, `ids.ts` (readable IDs, project and sub numbering), `fields.ts` (typed title and description text: drafts, the delayed save, settling on close), `shown.ts` (putting tasks on screen), `mutate.ts` (`mutateProject`, `mutateTasks`, `patchTask`, `mutateEntry`), `actions.ts` (what the rows do), `create.ts` (the Create form), `search.ts`.
  - `projects/`: `keys.ts` (names, keys, slugs), `registry.ts` (the project list and the active project), `active.ts` (switching), `edit.ts` (rename, path, key, color), `instruction.ts` (the project text fields: AI instruction and the new-chat fields, typing, saving, Reset, the (i), the place chips), `new-chat.ts` (the per-project new-chat setting: reading and cleaning), `form.ts` (Add project), `delete.ts`.
  - `statuses/`: `list.ts` (the defaults, anchors and lookups) and `edit.ts` (add, rename, recolor, remove).
  - `settings/`: `model.ts` (text sizes, show IDs, the stored statuses and how stored settings are read), `store.ts` (`storedSettings`, `writeSettings` merge-on-write, `statusesNow`), and the Settings panel tree: `panel-controls.tsx`, `status-rows.tsx`, `project-cards.tsx`, `panel.tsx`.
  - `storage/`: `file-format.ts` (`FILE_VERSION`, parsing and writing a task file), `files.ts` (reading and writing task files), `copy.ts` (the storage copy), `project-data.ts` (`loadProjectData`, `saveProjectData`, polling), `paths.ts`, `serially.ts`, `trash.ts`. The only place that touches `$.fs` for task files and the task keys of `$.store`.
  - `tools/`: `specs.ts` (names, schemas, descriptions), `projects.ts` and `tasks.ts` (the handlers), `shared.ts`.
  - `chat/`: `text.ts` (the text sent to a chat, the status rule, and `chatTitleOf`, which reads a chat name back from that text), `send.ts` (New, This, the selection), `title.ts` (`firstPromptTasks`, the codes and chat name for the first prompt) and `section.ts` (filing the new chat into the project's sidebar section).
  - `drag/`: `layout.ts` (the drop layout), `drop.ts` (`onDrag`, the move), `live.ts` (`liveDrag` and the underlay's answers), `debug-log.ts` (`/todo debug`: `drag-debug.log` and `chat-debug.log`).
  - `pane/`: the pane tree. `tree.tsx` (`renderPane`) builds it from `header.tsx`, `search.tsx`, `create-form.tsx`, `groups.tsx`, `task-row.tsx`, `menus.tsx`, `opened-task.tsx`, `task-controls.tsx`, `task-fields.tsx`, `notes.tsx` and `bulk-bar.tsx`; `messages.ts` and `message-guards.ts` handle what the Clients post.
  - `parts/`: the surface side, one file per drawn part (`row.tsx`, `group.tsx`, `menu.tsx`, `project-chip.tsx`, `editor.tsx` and the rest) plus `state.ts`, `theme.ts`, `icons.ts`, `faces.tsx` (icons and text faces), `pointer.ts` (hover and press tracking) and `editor-text.ts` (the editor's text edits).
- `todo/tests/`: one `<area>.test.tsx` per area (`tasks`, `projects`, `project-cards`, `statuses`, `settings`, `storage`, `tools`, `chat`, `drag`, `pane`, `rows`, `create`, `editor`), with every shared helper in `helpers.tsx`.
- `tools/desktop-mock/`: the headless renderer for visual checks.
- `docs/desktop-drawing-rules.md`: how the desktop app really draws elements. Read it before changing anything visual.

Dependencies point one way: `register.tsx` uses `session.ts`, `pane/`, `tools/`, `drag/` and `state.ts`; `pane/` uses `view.tsx` and `tasks/`, `projects/`, `statuses/`, `settings/`, `chat/` and `drag/`; `tools/` uses `tasks/`, `projects/`, `statuses/`, `settings/` and `storage/`; those areas use `storage/`, `state.ts`, `theme.ts` and `util.ts`. Nothing imports from `pane/` except `register.tsx`. `state.ts` imports only `claude-code` and types, so every file can import its accessors. `storage/` imports only the pure model files `tasks/model.ts`, `tasks/ids.ts`, `projects/keys.ts` and `projects/new-chat.ts`. `session.ts` holds `initialize` and `refresh`. `drag/debug-log.ts` is the only code outside `storage/` that calls `$.fs`, to read and write its own log. The surface side (`list.tsx`, `parts/`) imports only `parts/`, `markdown.ts` and `types/`. The Settings panel files import only the `View` type from `view.tsx`. There are no circular imports and no barrel `index.ts` files.

Where to change what:

- Adding a state value: its key and type in `PluginState.todo` in `types/index.d.ts`, then in `state.ts`, at the same place in that order, one `atom(...)` declaration with a `shape` tag and the `read<Key>` / `update<Key>` accessors the code calls. Other files import the accessors; none declares an atom. Changing a value's shape or initial is one edit to that declaration (bump its `shape` tag).
- Adding a task field: the type in `types/index.d.ts`, its default when read in `tasks/model.ts` (as `withType` does for `type`; a new field is always optional, see the never-delete section), the opened task in `pane/opened-task.tsx` and `pane/task-fields.tsx`, the row's props in `pane/task-row.tsx` and the drawing in `parts/row.tsx`, the tools in `tools/specs.ts` and `tools/tasks.ts`, and the chat text in `chat/text.ts`.
- Adding a setting: the type in `types/index.d.ts` (`Settings`), its default and reading in `settings/model.ts` (`DEFAULT_SETTINGS`, `settingsFrom`), its write through `writeSettings` in `settings/store.ts`, and its row in the Settings panel (`settings/panel-controls.tsx`, `settings/panel.tsx`).
- Changing how a status behaves: `statuses/list.ts` for the defaults, anchors and lookups, `statuses/edit.ts` for adding, renaming and removing, and `chat/text.ts` (`workRule`, `defaultInstruction`, the placeholders) for the rule sent to a chat.
- Adding or changing an AI tool: the name, schema and description in `tools/specs.ts`, the handler in `tools/tasks.ts` or `tools/projects.ts`, and its `tool.run` hook in `register.tsx`.
- Adding a drawn part: its props type as a new `kind` in the `ListPart` union in `types/index.d.ts`, the part in a new file in `parts/`, one line in `list.tsx`, and the `part(...)` call in the pane file that shows it.
- Changing the file format: `storage/file-format.ts` (bump `FILE_VERSION` for a change an older reader cannot safely ignore, not for an optional field it ignores; keep every older version readable) and `storage/copy.ts` for the storage copy, following "An update never deletes a user's projects or tasks" above, with a test in `tests/storage.test.tsx`.
- Changing the text sent to a chat: `chat/text.ts` (`promptFor`, `workRule`, and `chatTitleOf`, which must keep recognising the format `promptFor` writes; a test feeds one to the other); the buttons that send it are in `chat/send.ts`; the chat name is answered in `register.tsx` through `chat/title.ts`.

Drag diagnostics: in a session, `/todo debug` turns logging on or off (stored) and answers with the log's path, `drag-debug.log` in the default task-file folder. While it is on, each drag adds one JSON line with the press, the moves that changed the row-relative position (capped), the release, the buttons reported, the offset, the targets the drop line was polled at (`polled`: offset, line position and box top, capped) and the decision taken (`moved`, `header`, `nest`, `unnest` or why it was ignored). Nothing shows in the pane.

How the drop line is drawn: while a button is held in the pane the app does not redraw the pane's tree, so the hooks module cannot draw the line. Instead:

- The `underlay` part is one Client in an absolutely positioned Box that is the first child of the groups container, so every header and row Client paints over it. It registers no pointer listener, and it is mounted only while drag is possible (no task open, no search), since an absolute Box would cover an opened task's fields and links.
- The dragged row posts a `dragTarget` message (with `grip`, where in the row it was pressed, so the hooks module knows the pointer's position) at the press and whenever its offset moves to a new eighth of a line once it is dragging; the release posts the drop as before. The hooks module keeps the drag in the module variable `liveDrag`, never in state, so no render is requested. The layout (`dropLayout`, the same one the drop uses) is taken at the press.
- The underlay polls with `surface.every` and a posted `{ underlay: 'poll' }`: every 400ms while idle, every 50ms once an answer says a press is active. The `ui.message` hook answers `{ props }` for that instance with the line's offset from the top of the list in lines (or none) or a box (a header or a row that would take the task inside), and the underlay draws a 2px `suggestion` line there with a small inset (indented for a subtask among its siblings), or a soft blue box with a `suggestion` outline over that header or row.
- The move itself is still applied once, on release, by `onDrag`.

Checks, from the repository root:

```
npx -y -p typescript tsc -p todo
claude plugin test todo
claude plugin validate todo
```

`todo/.claude-plugin/types/` is written by the engine when the plugin loads and is not in git; tsc needs it, so load the plugin once (or copy the folder from an installed copy) before the first check.

Rules that keep it working:

- One surface module: every Client part is a `kind` in the `ListPart` union dispatched by `list.tsx` to its file in `parts/`, and `module="./list.tsx"` stays one string literal in `register.tsx`, which hands the `part` factory to `renderPane`.
- State is declared in `types/index.d.ts` under `PluginState.todo` and created once in `state.ts` with `atom(...)` and a `shape` tag; change the tag when a value's shape changes.
- The engine reads the hooks module's source before it runs it, across its files, and refuses to load a module that breaks these (the error names the line):
  - `read`, `update` and the other state functions take an atom that is a const of the same file. An imported atom is refused, and so is an exported one. So every state value is declared exactly once, as a non-exported const in `state.ts`, and reached everywhere else through the accessor function declarations beside it (`readTasks($)`, `updateTasks($, change)`). An atom is never exported or imported, and no other file calls `atom(...)`: `grep -rnE "= atom\(" todo/hooks` lists only `state.ts`, one line per key. Adding a state value means its type in the contract in `types/index.d.ts`, one declaration and its accessors in `state.ts`.
  - A function that is handed `$` and called from another file is a `function` declaration (`export async function initialize($: EngineInterface, ...)`); past an import the engine follows `$` only into function declarations, and an arrow const there fails the load. The hooks side writes every top-level function that takes `$` this way.
  - `$` is never bound, stored in an object, returned or destructured; it is always passed on as a plain argument. The pane builders therefore take `$` as their first parameter beside the `View` from `readView`.
  - A hook matcher reads a const of `register.tsx` itself, which is why `register.tsx` declares its own `PANE` next to the one in `state.ts` (an imported `PANE` makes `claude plugin validate` show `requestId=?`).
- Settings are shared by every open session: each write goes through `writeSettings`, which reads the stored settings and changes only its own field, and the 2 second sync shows settings changed elsewhere. Tools read the stored statuses directly. The project registry is read from storage before each change in the same way.
- A hooks module names a session through the classic hook result: `on('classic.UserPromptSubmit')` returning `{ ...(await next(e)), sessionTitle }`. The engine applies it after the prompt hooks as a custom title set by `hook` (it skips a title equal to the current one, and renames whatever was there, so the first-prompt gate is the mod's). `prompt.submit` has no title field. The `claude://code/new` link takes no title: its parameters are `q` (or `prompt`), `folder`, `file`, `source`, `ssh_host`, `ssh_port`, `ssh_folder`, `environment` and `runner_pool`.
- Every read and write of task data goes through the storage layer: `loadProjectData` and `saveProjectData` in `storage/project-data.ts`, and the two mutation paths built on them, `mutateProject` (the pane) and `mutateEntry` (the tools), in `tasks/mutate.ts`. The pane, the sync and the tools all use it.
- A change to the file that an older reader cannot safely ignore bumps `FILE_VERSION` (an optional field that older readers ignore does not), and every older version stays readable (see "An update never deletes a user's projects or tasks").
- Every behaviour change gets a test in the matching `todo/tests/<area>.test.tsx` (helpers go in `helpers.tsx`), and all three checks pass.
- Code carries no comments; names carry the meaning.

The mock: write a temporary test that prints `DUMP:<scene>:<columns>:<json>` lines (see `docs/desktop-drawing-rules.md`), save them as `dump58-<scene>.json` and `dump40-<scene>.json` next to copies of the three mock files, run `python shot.py <dir> <dir>/mock.png` with Playwright installed, look at the image, and delete the temporary test.
