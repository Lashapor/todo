# ToDo for Claude Code

A ToDo pane that sits beside the chat in Claude Code. Keep projects, tasks and subtasks there, grouped by status, and let Claude read and update them through the plugin's own tools: add a bug from a chat, build a project from a list, or move a task to In Progress when work on it starts.

## Preview

These are renders of the pane's own layout from sample data, not captures of the app.

| Light | Dark |
| --- | --- |
| ![Preview: the task list in light mode](docs/images/list-light.png) | ![Preview: the task list in dark mode](docs/images/list-dark.png) |
| ![Preview: an opened task in light mode](docs/images/task-light.png) | ![Preview: an opened task in dark mode](docs/images/task-dark.png) |

![Preview: the Settings panel](docs/images/settings-light.png)

## Features

- Projects, each with its own JSON task file and a task ID prefix (key)
- Short task IDs such as `web-12`, unique within a project and never reused; a subtask's code follows its parent, such as `web-12.1`
- Types (Epic, Feature, Bug) and priorities (High, Medium, Low)
- Editable statuses with colors; the default list is ToDo, In Progress, Review, Done
- Subtasks, one level deep, with a done/total count on the parent; drag a task onto another to make it a subtask, and out again to undo it
- A meeting date on every task, picked from a small calendar in the opened task; it starts as the day the task was created
- Group a status's tasks by meeting date, newest day first (Done is grouped by default), with each day foldable
- Live search by ID, title and description
- Drag to reorder or to move a task to another status, onto any group header (empty or folded groups too), with a line or a box that shows where it will land
- Markdown descriptions with links, saved shortly after you stop typing
- Send one or several tasks to a new chat or to the current prompt
- Text sizes for titles, descriptions and statuses
- Tools that let Claude list, add and update tasks and create projects
- Claude is told to move a task to In Progress before it starts, and to Review when the work is ready for your check

## Install

```
claude plugin marketplace add Lashapor/todo
claude plugin install todo@claude-mods
```

Then, in a running Claude Code session, type `/reload-plugins` and `/todo` to open the pane. The pane also opens by itself when a session starts.

To get a newer version later: `claude plugin marketplace update claude-mods`, then `/reload-plugins`.

## Or just ask Claude

Once the plugin is installed, you can ask for things in plain words in any chat, for example:

- "Add a bug to my Website todo: the mobile menu does not close after a tap."
- "Build a ToDo project from this list: ..."
- "Mark web-12 as done."
- "How do I change where my tasks are saved?"

An agent working in a clone of this repository reads [AGENTS.md](AGENTS.md) and can walk you through setup step by step.

## Using the pane

**Projects.** The chip at the top right shows the project in view; click it to pick another. To add one, open Settings (the sliders icon), then `+ Add project` next to Projects: give it a name, a task ID prefix (letters, digits and `_`, up to 10; it defaults to the first word of the name) and, if you like, a file location. In Settings each project can be renamed, recolored, given another prefix or another task file, or deleted (you choose whether its task file is kept).

**Tasks and subtasks.** `+ Create` opens a form with a title, a markdown description, status, priority and type. Open a top-level task and press `+ Subtask` under its description to add a subtask with the same form. A parent shows a `done/total` chip; click it to show or hide its subtasks. A subtask's ID is its parent's ID plus its own number, such as `web-12.1`; numbers count per parent and are never reused.

**Type, priority and status.** On a row, click the priority icon or the status square to pick from a menu. The checkbox that appears over the type icon when you hover marks a task done; unchecking puts it back in the status it had. In an opened task, the type chip switches between Feature, Bug and Epic.

**Editing the statuses.** In Settings, under Statuses, each status has its name (type a new one, then Save or Enter), its color swatches and a Remove button (ToDo and Done can be renamed and recolored but not removed). "Add status" adds one just before the done status. Removing a status changes no task: tasks that still have it show in the first group and keep their status until you change it.

**Search.** Type in the field next to Create to filter every group by task ID, title and description. The x inside the field clears it.

**Dragging.** Grab a row anywhere and move it. The row is tinted while it moves, and the pane shows what the release will do:

- A blue line between two rows: the task lands there, in that group, which changes its status if the group is another one.
- A soft blue box over a group header: the task goes to the top of that group. Every status group is shown while the project has tasks, empty ones as their header only, so you can drop into any of them; a folded group stays folded.
- A soft blue box over a task: the task becomes that task's last subtask and keeps its own status. Aim at the middle of the row; near its top or bottom edge you get the line instead. A task that has subtasks of its own cannot become a subtask.

A subtask moves among its siblings (the line is indented), onto another task to move to it, or out between top-level rows or onto a header to become a top-level task again, taking that group's status. Nothing shows when the release would change nothing or there is nowhere to drop. Dragging is off while a task is open or a search is active. A parent moves with its subtasks.

**Opening and editing a task.** Click a title to open the task; click anywhere else in the pane to close it. The opened task is drawn as one card: its row on top, a bar with the type, New, This, the meeting date, Edit and Delete on one line, then the full title and the description as formatted markdown, each in its own thin frame, and at the bottom its subtasks and `+ Subtask`. `Edit` in that bar switches to the text fields. What you type is saved a moment after you stop typing, and when you press Enter or close the task. The opened task's ID shows in its row.

**Meeting date.** Every task and subtask has a meeting date, a calendar day without a time. Until you pick one it is the day the task was created. Press the date in an opened task's bar (in a narrow pane it is a calendar icon) and a small calendar opens inside the card, on the month of the meeting date: the arrows change the month, a press on a day saves it and closes the calendar, and pressing the date again closes it without a change. Today has a thin outline, the meeting date is filled. Picking a date never changes the task's ID or its creation time.

**Grouping by meeting date.** A grouped status splits its tasks into days, newest day first, each under a small date line with a chevron and the number of tasks that day; inside a day the tasks keep their order. Press a date line to fold or unfold that day. Done's days start folded and the days of other statuses start open; whatever you fold or open is remembered per project, in its task file. While you search, every day with a match is shown open and nothing you fold is changed. A subtask stays under its parent whatever its own date. In Settings, under Statuses, "Group by meeting date" has an On/Off switch per status and All and None; Done is grouped until you change it. Dragging never changes a meeting date: in a grouped status you can reorder a task within its own day, a release over another day does nothing, and a task dropped onto a grouped status from another status changes only its status and shows up under its own day.

**Markdown.** Headings, bullet and numbered lists, quotes, code, bold, italic, strike-through and links work. Links open in your browser; an address without `https://` gets it added. "Markdown shortcuts" under the field switches to an editor with keyboard shortcuts such as Cmd+B for bold and Cmd+K for a link.

**Sending to a chat.** An opened task has two buttons: `New` starts a new chat with the task filled in, and `This` adds it to your current prompt. Neither sends anything. A parent's text lists its subtasks, and the text ends with one line asking Claude to move the task to In Progress first and to Review when it is ready for your check. To change that line for one project, edit its **AI instruction** in Settings (the (i) beside it explains it): `{ids}` becomes the codes of the tasks sent and `{inProgress}`, `{review}` and `{done}` the names of those statuses; an empty instruction adds nothing, and "Reset to default" brings back the standard line. Under it, **New chats open in** picks where `New` opens a chat for that project: the local folder (as before), a cloud environment (by its id) or an SSH host (host, optional port and folder). **Sidebar section** (experimental) names one of your sidebar sections: a new chat started from one of the project's tasks is filed there when the app lets the plugin do it, and otherwise Claude is asked to file it. `/todo debug` logs which way it went in `chat-debug.log` next to the task files. When that text is the first message of a new chat, the chat is named after the task: `web-12-Landing page` for one task (its ID, a hyphen and its title), `web-12,web-13` for several (their IDs only). A chat that already has messages is never renamed, and a message that only mentions a task further down leaves the name alone.

**Selecting several tasks.** The box at the right end of each row selects it. A bar appears with Select all, Clear, `New`, `This` and Delete for all selected tasks. Deleting always asks first.

**Settings.** Text size for titles, descriptions and statuses; Statuses, with Group by meeting date; Projects; More, which holds Show task IDs (on by default).

## Where your tasks live

Each project keeps its tasks in one JSON file in a folder you choose; the default is `~/ToDo`, one file per project. You can point a project at any other file in Settings. A backup copy of every project also sits in the plugin's own Claude Code storage. Plugin updates never delete your projects or tasks.

## Light and dark

The pane follows the app's light or dark theme.

## In a terminal

The pane also runs in Claude Code in a terminal. There it is drawn as a simpler text list: one line per task with text marks instead of icons, and an opened task shows its fields for editing rather than formatted markdown. Dragging is not available there; use the status menu instead.

`/todo` opens the pane at any terminal width: beside a fullscreen transcript from 110 columns, otherwise above the prompt. When the pane opens by itself at the start of a session, it is only placed in a terminal at least 144 columns wide (110 if you opened it before); below that it waits until you type `/todo` or widen the window.

## Feedback and contributing

Bug reports and ideas are welcome through [GitHub Issues](https://github.com/Lashapor/todo/issues), and pull requests too. Before changing code, read [AGENTS.md](AGENTS.md) (layout, checks and the rules that keep your data safe across updates) and [docs/desktop-drawing-rules.md](docs/desktop-drawing-rules.md) (how the desktop app really draws the pane).

## License

MIT, see [LICENSE](LICENSE).
