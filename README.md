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

What the plugin does today, by area. The guide picture below shows where each control sits.

### Projects and task files

- Several projects, each with its own JSON task file, a name, a color and a task ID prefix (key) such as `web`.
- Pick the project in view from the chip at the top right. A fixed Default project is always there and cannot be deleted (if you already had a project named Default, that one becomes it, with its folder and file unchanged): a fresh install and a session folder without a project of its own show Default, and no project is made for that folder.
- Works on macOS and Windows. Linux follows the macOS rules but is not tested. A task file can sit on any drive and in any folder: type a full path (`D:\Tasks\work.json`, `/data/work.json`, `~/Plans/work.json`) or only a folder (`D:\Tasks`), and the file in that folder is named after the project.
- Enter in a project card's Name, Task ID prefix or File field saves the whole card, like Save.
- Add a project by name or from an existing task file; rename it, recolor it, give it another prefix or another file, or delete it (you choose whether its file is kept).

### Tasks

- Each task has a title, a markdown description, a type (Epic, Feature, Bug), a priority (High, Medium, Low) and a status.
- Short task IDs such as `web-12`, unique in a project and never reused; a subtask's ID follows its parent, such as `web-12.1`.
- Subtasks one level deep, with a `done/total` count on the parent that shows or hides them.
- Statuses come from one list you edit in Settings (ToDo, In Progress, Review and Done by default), each with a color.

### The list

- One group per status, in status order; press a group header to fold or unfold it (Done starts folded).
- Live search by task ID, title and description; folded groups open while you search.
- The select box on each row picks tasks for the bar of bulk actions: Select all, Clear, New, This and Delete.
- Drag a row to reorder it within its group, between rows of another group to change its status, or onto a group header to put it on top of that group.
- Drag a row onto the middle of another task to make it a subtask, and out again to make it a task of its own.

### The opened task

- Click a title to open the task as a card: its row, the action bar, the full title and the description as formatted markdown, then its subtasks and `+ Subtask`.
- The action bar holds the type chip, New, This, Chat (when a chat is linked), the meeting date, Edit and Delete, on one line at every width.
- Edit switches to the text fields; what you type is saved a moment after you stop.

### Meeting date and the calendar

- Every task and subtask has a meeting date, a day without a time; until you pick one it is the day the task was created.
- Press the date in the action bar (a calendar icon in a narrow pane) to open a small calendar inside the card; a press on a day saves it.

### Grouping by meeting date

- A status can be split into days by meeting date, newest day first, each under a date line with the number of tasks that day.
- Press a date line to fold or unfold that day; Done is grouped by default and its days start folded. Folds are remembered per project.
- Choose the grouped statuses in Settings > Statuses > Group by meeting date (a switch per status, plus All and None).

### Header counts as filters

- Each group header counts its tasks by type; press a count to show only those tasks in that group, press it again to drop it.
- Priority counts (high, medium, low) can be turned on in Settings > More and filter the same way.
- A small x at the right of the header clears the group's filter when there is room for it.

### Chats

- `New` starts a new chat with the task filled in, `This` adds it to your current prompt; neither sends anything.
- The chat gets a name from the tasks: `web-12 - Landing page` for one task, `web-12-web-13` for several. The pane names a new chat with it, and the text sent asks Claude to use the same name.
- A task remembers the desktop chat that took it up: its ID turns blue, and pressing the ID or the Chat button in the opened task goes back to that chat.
- Each project has an AI instruction, the line added to every task sent; the default asks Claude to move the task to In Progress first and to Review when it is ready for your check, and to name the chat. Placeholders: `{ids}`, `{inProgress}`, `{review}`, `{done}` and `{chatName}`.
- Each project chooses where `New` opens a chat (the local folder, a cloud environment or an SSH host) and can name a sidebar section to file new chats into (experimental).

### Tools Claude gets

- `todo_projects`: every project, its key and task file, and the default folder.
- `todo_add_project`: create a project, or load one from an existing task file.
- `todo_tasks`: one project's tasks with their IDs, plus the list of statuses.
- `todo_add`: add a task or subtask.
- `todo_update`: change a task's title, description, type, priority or status.

Nothing can be deleted through the tools.

### Settings

- Text size for titles, descriptions and statuses.
- Statuses: rename, recolor, add and remove, and Group by meeting date.
- Projects: name, color, task ID prefix, task file, AI instruction, where new chats open and the sidebar section.
- More: Show task IDs (on by default) and Show priority counts (off by default).

### Your data

- Tasks live in one JSON file per project, by default in `~/ToDo`, with a backup copy in the plugin's own Claude Code storage.
- Plugin updates never delete your projects or tasks; only you delete them, in the pane, after a confirmation.

## What does what

| Light | Dark |
| --- | --- |
| ![Guide: the parts of a group header, a task row, a day line and the opened task bar, numbered, in light mode](docs/images/guide-light.png) | ![Guide: the same parts in dark mode](docs/images/guide-dark.png) |

**Group header**

1. Fold arrow: press the header to fold or unfold the group.
2. Status name.
3. Type counts: press one to show only those tasks in the group.
4. Priority counts (optional, Settings > More): press one to filter by priority.
5. Clear x: removes the group's filter.

**Task row**

6. Type icon: Epic, Feature or Bug; on hover it is the done checkbox.
7. Task ID: blue when a chat is linked; press it to open that chat.
8. Title: press it to open the task.
9. Notes mark: the task has a description.
10. Subtask count: done/total; press it to show or hide the subtasks.
11. Priority: press it to change the priority.
12. Status square: press it to change the status.
13. Select box: selects the task for sending or deleting several at once.

**Day line**

14. Fold arrow: press the line to fold or unfold that day.
15. Meeting date of the tasks under it.
16. Number of tasks that day.

**Opened task bar**

17. Type chip: switches between Feature, Bug and Epic.
18. New: starts a new chat with the task filled in.
19. This: adds the task to the current prompt.
20. Chat: opens the chat that took the task up (only when linked).
21. Meeting date: opens the calendar (a calendar icon when the bar is short of room).
22. Edit: switches to the text fields.
23. Delete: deletes the task after asking.

The project chip at the top right shows the project in view and opens the project list; the Default project is always in it.

## Install

```
claude plugin marketplace add Lashapor/todo
claude plugin install todo@claude-mods
```

Then, in a running Claude Code session, type `/reload-plugins` and `/todo` to open the pane. The pane also opens by itself when a session starts. It works on macOS and Windows; Linux follows the macOS rules but is not tested.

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

**Header filters.** A status header shows how many of its tasks have each type and, when "Show priority counts" is on in Settings > More (it is off by default), after a thin line each priority (high, medium, low); while it is off, a priority picked earlier does not filter and comes back when you turn it on again; a value no task has is left out. Press a count to show only those tasks in that group; press it again to drop it. Several of the same kind add up (bugs or features), and types and priorities narrow each other (bugs that are high). The numbers stay the group's totals, a small x at the right clears the group's filter when there is room for it (in a narrow pane, press the selected counts again), and pressing a count on a folded group opens it. The filter lasts for the session, per group and project, and is never saved in the task file. A filtered group shows its days open, and a task you create that its filter would hide clears that filter so you can see it. In a narrow pane the counts move closer together and then show as icons only.

**Search.** Type in the field next to Create to filter every group by task ID, title and description. The x inside the field clears it.

**Dragging.** Grab a row anywhere and move it. The row is tinted while it moves, and the pane shows what the release will do:

- A blue line between two rows: the task lands there, in that group, which changes its status if the group is another one.
- A soft blue box over a group header: the task goes to the top of that group. Every status group is shown while the project has tasks, empty ones as their header only, so you can drop into any of them; a folded group stays folded.
- A soft blue box over a task: the task becomes that task's last subtask and keeps its own status. Aim at the middle of the row; near its top or bottom edge you get the line instead. A task that has subtasks of its own cannot become a subtask.

A subtask moves among its siblings (the line is indented), onto another task to move to it, or out between top-level rows or onto a header to become a top-level task again, taking that group's status. Nothing shows when the release would change nothing or there is nowhere to drop. Dragging is off while a task is open or a search is active. A parent moves with its subtasks.

**Opening and editing a task.** Click a title to open the task; click anywhere else in the pane to close it. The opened task is drawn as one card: its row on top, a bar with the type, New, This, Chat (when a chat is linked), the meeting date, Edit and Delete on one line, then the full title and the description as formatted markdown, each in its own thin frame, and at the bottom its subtasks and `+ Subtask`. `Edit` in that bar switches to the text fields. What you type is saved a moment after you stop typing, and when you press Enter or close the task. The opened task's ID shows in its row.

**Meeting date.** Every task and subtask has a meeting date, a calendar day without a time. Until you pick one it is the day the task was created. Press the date in an opened task's bar (in a narrow pane it is a calendar icon) and a small calendar opens inside the card, on the month of the meeting date: the arrows change the month, a press on a day saves it and closes the calendar, and pressing the date again closes it without a change. Today has a thin outline, the meeting date is filled. Picking a date never changes the task's ID or its creation time.

**Grouping by meeting date.** A grouped status splits its tasks into days, newest day first, each under a small date line with a chevron and the number of tasks that day; inside a day the tasks keep their order. Press a date line to fold or unfold that day. Done's days start folded and the days of other statuses start open; whatever you fold or open is remembered per project, in its task file. While you search, every day with a match is shown open and nothing you fold is changed. A subtask stays under its parent whatever its own date. In Settings, under Statuses, "Group by meeting date" has an On/Off switch per status and All and None; Done is grouped until you change it. Dragging never changes a meeting date: in a grouped status you can reorder a task within its own day, a release over another day does nothing, and a task dropped onto a grouped status from another status changes only its status and shows up under its own day.

**Markdown.** Headings, bullet and numbered lists, quotes, code, bold, italic, strike-through and links work. Links open in your browser; an address without `https://` gets it added. "Markdown shortcuts" under the field switches to an editor with keyboard shortcuts such as Cmd+B for bold and Cmd+K for a link.

**Back to the chat.** When you send tasks from the pane into a chat of the desktop app (`New` or `This`), or Claude updates a task with its tools there, the task remembers that chat. Its ID in the list turns blue: press it to go to that chat. The opened task also gets a `Chat` button next to `New` and `This`, which is how you get there when task IDs are hidden. Sending the task to another chat moves the link there, and so does Claude starting work on it in another chat. Chats outside the desktop app (a terminal, a cloud or SSH session) leave no link. If the chat was archived or deleted, the app opens its Code home instead.

**Sending to a chat.** An opened task has two send buttons: `New` starts a new chat with the task filled in, and `This` adds it to your current prompt. Neither sends anything. A parent's text lists its subtasks, and the text ends with one line asking Claude to move the task to In Progress first and to Review when it is ready for your check, and to name the chat. To change that line for one project, edit its **AI instruction** in Settings (the (i) beside it explains it): `{ids}` becomes the codes of the tasks sent, `{inProgress}`, `{review}` and `{done}` the names of those statuses, and `{chatName}` the name for the chat; an empty instruction adds nothing, and "Reset to default" brings back the standard line. Under it, **New chats open in** picks where `New` opens a chat for that project: the local folder (as before), a cloud environment (by its id) or an SSH host (host, optional port and folder). **Sidebar section** (experimental) names one of your sidebar sections: a new chat started from one of the project's tasks is filed there when the app lets the plugin do it, and otherwise Claude is asked to file it. `/todo debug` logs which way it went in `chat-debug.log` next to the task files. When that text is the first message of a new chat, the chat is named after the task: `web-12 - Landing page` for one task (its ID, a spaced hyphen and its title), `web-12-web-13` for several (their IDs joined by hyphens). The text sent asks Claude for the same name. A chat that already has messages is never renamed, and a message that only mentions a task further down leaves the name alone.

**Selecting several tasks.** The box at the right end of each row selects it. A bar appears with Select all, Clear, `New`, `This` and Delete for all selected tasks. Deleting always asks first.

**Settings.** Text size for titles, descriptions and statuses; Statuses, with Group by meeting date; Projects; More, which holds Show task IDs (on by default) and Show priority counts (off by default).

## Where your tasks live

Each project keeps its tasks in one JSON file in a folder you choose; the default is the `ToDo` folder in your home folder, one file per project: `~/ToDo` on macOS (and Linux, untested), `C:\Users\<you>\ToDo` on Windows. You can point a project at any other file or folder, on any drive, in Settings. The Default project keeps its file where it is, normally in that `ToDo` folder. A backup copy of every project also sits in the plugin's own Claude Code storage. Plugin updates never delete your projects or tasks.

## Light and dark

The pane follows the app's light or dark theme.

## In a terminal

The pane also runs in Claude Code in a terminal. There it is drawn as a simpler text list: one line per task with text marks instead of icons, and an opened task shows its fields for editing rather than formatted markdown. Dragging is not available there; use the status menu instead.

`/todo` opens the pane at any terminal width: beside a fullscreen transcript from 110 columns, otherwise above the prompt. When the pane opens by itself at the start of a session, it is only placed in a terminal at least 144 columns wide (110 if you opened it before); below that it waits until you type `/todo` or widen the window.

## Feedback and contributing

Bug reports and ideas are welcome through [GitHub Issues](https://github.com/Lashapor/todo/issues), and pull requests too. Before changing code, read [AGENTS.md](AGENTS.md) (layout, checks and the rules that keep your data safe across updates) and [docs/desktop-drawing-rules.md](docs/desktop-drawing-rules.md) (how the desktop app really draws the pane).

## License

MIT, see [LICENSE](LICENSE).
