export type Status = string
export type StatusDef = { id: Status; name: string; color: ColorName }
export type Priority = 'low' | 'medium' | 'high'
export type TaskType = 'epic' | 'feature' | 'bug'
export type TextStep = 'small' | 'medium' | 'large'
export type TextSize = 'caption' | 'footnote' | 'body' | 'heading' | 'title'
export type Task = {
  id: string
  title: string
  description: string
  status: Status
  priority: Priority
  type: TaskType
  createdAt: number
  statusBeforeFinish?: Status
  updatedAt?: number
  parentId?: string
  number?: number
  subNumber?: number
  nextSubNumber?: number
  meetingDate?: string
  chat?: ChatLink
}
export type ChatLink = { session: string; cli?: string; at: number }
export type ChatPlace = 'local' | 'cloud' | 'ssh'
export type NewChatSetting = { where: ChatPlace; environment?: string; sshHost?: string; sshPort?: string; sshFolder?: string; section?: string }
export type Project = { id: string; name: string; root: string | null; file: string; color?: ColorName; key?: string; instruction?: string; newChat?: NewChatSetting; isDefault?: true }
export type InstructionDraft = { drawn: string; text: string; round: number }
export type ShownFields = { round: number; values: Record<string, string> }
export type PendingDelete = { id: string; withFile: boolean } | null
export type PendingTaskDelete = { ids: string[]; from: 'bulk' | 'task' } | null
export type CreateDraft = { title: string; description: string; status: Status; priority: Priority; type: TaskType; parentId?: string }
export type TextField = 'title' | 'description'
export type FieldDraft = { target: string; field: TextField; drawn: string; text: string; saved: string; round: number }
export type SubtaskCount = { done: number; total: number; isOpen: boolean }
export type ChoiceField = 'status' | 'priority' | 'type'
export type ColorName = 'gray' | 'blue' | 'yellow' | 'green' | 'red' | 'purple' | 'teal' | 'orange' | 'pink' | 'indigo' | 'lime' | 'cyan' | 'brown'
export type Tone = { ink: string; fill: string; edge: string; base: string }
export type Settings = { title: TextStep; description: TextStep; status: TextStep; colors: Record<Status, ColorName>; statuses: StatusDef[]; showIds: boolean; groupByDate?: Status[]; showPriorities?: boolean }
export type SettingField = 'title' | 'description' | 'status'
export type View = 'list' | 'settings'
export type Menu = { kind: 'priority' | 'status'; taskId: string } | { kind: 'project' } | null
export type RowTarget = 'done' | 'select' | 'toggle' | 'priority' | 'status' | 'subtasks' | 'chat'
export type MenuField = 'priority' | 'status' | 'project'
export type Chip = Tone & { label: string }
export type Level = { label: string; name: Priority }
export type TypeCount = { type: TaskType; count: number }
export type RowPart = {
  kind: 'row'
  id: string
  title: string
  hasNotes: boolean
  status: Chip
  priority: Level
  taskType: TaskType
  titleSize: TextSize
  isTracing: boolean
  taskId: string
  idWidth: number
  isLinked: boolean
  isFaded: boolean
  indent: boolean
  subtasks: SubtaskCount | null
  canDrag: boolean
  isFinished: boolean
  isSelected: boolean
  isSelecting: boolean
  isOpen: boolean
  isCompact: boolean
}
export type GroupFilter = { types: TaskType[]; priorities: Priority[] }
export type FilterKind = 'type' | 'priority'
export type FilterChip = { kind: FilterKind; value: string; label: string; count: number; isSelected: boolean }
export type GroupFilterMessage = { groupFilter: Status; kind: FilterKind | 'clear'; value: string }
export type GroupPart = {
  kind: 'group'
  status: Status
  label: string
  labelWidth: number
  count: number
  types: TypeCount[]
  chips: FilterChip[]
  ownLabelWidth: number
  hasFilter: boolean
  fill: string
  hoverFill: string
  isFolded: boolean
  isCompact: boolean
}
export type MenuOption = { value: string; chip: Chip | null; level: Level | null; label: string | null; fill: string | null; hoverFill: string | null }
export type MenuPart = {
  kind: 'menu'
  id: string
  field: MenuField
  options: MenuOption[]
  current: string
  statusSize: TextSize
  isCompact: boolean
}
export type NewTypePart = { kind: 'newType'; taskType: TaskType; isCompact: boolean }
export type SettingsIconPart = { kind: 'settingsIcon'; isActive: boolean; height: number; isCompact: boolean }
export type ProjectChipPart = { kind: 'projectChip'; name: string; fill: string; hoverFill: string; isOpen: boolean; height: number; isCompact: boolean }
export type SegmentsPart = { kind: 'segments'; field: SettingField; value: TextStep; height: number; isCompact: boolean }
export type Swatch = Tone & { name: ColorName }
export type SwatchesPart = { kind: 'swatches'; status: Status; projectId?: string; value: ColorName; options: Swatch[]; height: number; isCompact: boolean }
export type ActionName =
  | 'delete'
  | 'remove'
  | 'edit'
  | 'deleteSelected'
  | 'clearSearch'
  | 'addSubtask'
  | 'toggleIds'
  | 'instructionInfo'
  | 'resetInstruction'
  | 'chatPlace'
  | 'groupByDate'
  | 'groupAllByDate'
  | 'togglePriorities'
  | 'openChat'
export type ActionPart = { kind: 'action'; action: ActionName; value: string; label: string; tone: 'danger' | 'neutral' | 'plain'; size: TextSize; height: number; isCompact: boolean; isIconOnly?: boolean }
export type TypeChipPart = { kind: 'typeChip'; id: string; taskType: TaskType; size: TextSize; height: number; isCompact: boolean; isIconOnly?: boolean }
export type ChatWhere = 'new' | 'here'
export type ChatPart = { kind: 'chat'; id: string; where: ChatWhere; label: string; size: TextSize; height: number; isCompact: boolean; isIconOnly?: boolean }
export type CreateAction = 'open' | 'submit'
export type CreatePart = { kind: 'create'; action: CreateAction; label: string; height: number; isCompact: boolean }
export type SectionPart = { kind: 'section'; id: string; title: string; isOpen: boolean; actionLabel: string | null; height: number; isCompact: boolean }
export type ProjectRowPart = { kind: 'projectRow'; id: string; name: string; fill: string; hoverFill: string; isOpen: boolean; isActive: boolean; height: number; isCompact: boolean }
export type ProjectToggleMessage = { projectToggle: string }
export type SectionMessage = { section: string }
export type SolidAction =
  | 'confirmTaskDelete'
  | 'saveProject'
  | 'askProjectDelete'
  | 'confirmProjectDelete'
  | 'openProjectForm'
  | 'addProject'
  | 'saveStatus'
  | 'askStatusRemove'
  | 'confirmStatusRemove'
  | 'addStatus'
export type SolidTone = 'blue' | 'red' | 'softBlue' | 'softRed'
export type SolidPart = { kind: 'solid'; action: SolidAction; value: string; tone: SolidTone; hasPlus: boolean; label: string; height: number; isCompact: boolean }
export type ProjectForm = { name: string; path: string; key?: string }
export type ChoiceOption = { value: string; label: string; chip: Chip | null; level: Level | null; taskType: TaskType | null }
export type ChoicesPart = { kind: 'choices'; field: ChoiceField; options: ChoiceOption[]; value: string; perRow: number; rowGap: number; height: number; isCompact: boolean }
export type EditorPart = { kind: 'editor'; id: string; text: string; size: TextSize; maxRows: number; placeholder: string; isCompact: boolean }
export type FillerPart = { kind: 'filler' }
export type DropBox = { top: number; height: number }
export type DropMark = { line: number; indent?: boolean; box?: undefined } | { box: DropBox; line?: undefined; indent?: undefined }
export type DayFolds = { folded: string[]; opened: string[] }
export type DayPart = { kind: 'day'; status: Status; day: string; label: string; count: number; isFolded: boolean; height: number; isCompact: boolean }
export type DayFoldMessage = { dayFold: Status; day: string }
export type CalendarView = { taskId: string; month: string } | null
export type DatePart = { kind: 'date'; id: string; label: string; isOpen: boolean; size: TextSize; height: number; isCompact: boolean; isIconOnly?: boolean }
export type CalendarCell = { label: string; day: string; isSelected: boolean; isToday: boolean; isOutside: boolean }
export type CalendarPart = { kind: 'calendar'; id: string; title: string; weekdays: string[]; cells: CalendarCell[] }
export type CalendarStep = 'toggle' | 'previous' | 'next'
export type CalendarStepMessage = { calendar: string; step: CalendarStep }
export type CalendarDayMessage = { calendar: string; day: string }
export type UnderlayPart = { kind: 'underlay'; line: number | null; lineIndent: boolean; box: DropBox | null; isPressed: boolean; isSnapped?: boolean }
export type ListPart =
  | FillerPart
  | UnderlayPart
  | EditorPart
  | RowPart
  | GroupPart
  | MenuPart
  | NewTypePart
  | SettingsIconPart
  | ProjectChipPart
  | SegmentsPart
  | ActionPart
  | SwatchesPart
  | TypeChipPart
  | ChatPart
  | CreatePart
  | SolidPart
  | SectionPart
  | ProjectRowPart
  | ChoicesPart
  | DatePart
  | CalendarPart
  | DayPart
export type RowMessage = { id: string; target: RowTarget }
export type GroupMessage = { group: Status }
export type PickMessage = { id: string; field: MenuField; pick: string }
export type NewTypeMessage = { newType: 'toggle' }
export type SettingsMessage = { settings: 'toggle' }
export type ProjectMenuMessage = { projectMenu: 'toggle' }
export type SegmentMessage = { setting: SettingField; step: TextStep }
export type ActionMessage = { action: ActionName; value: string }
export type NotesMessage = { edit: string }
export type ColorMessage = { color: Status; name: string }
export type ProjectColorMessage = { projectColor: string; name: string }
export type TypeChipMessage = { toggleType: string }
export type ChatMessage = { chat: ChatWhere; id: string }
export type CreateMessage = { create: CreateAction }
export type ChoiceMessage = { choose: ChoiceField; value: string }
export type EditorMessage = { editor: string; value: string }
export type EditorDoneMessage = { editorDone: string }
export type CopyMessage = { copyText: string }
export type SolidMessage = { solid: SolidAction; value: string }
export type DragPhase = 'drop' | 'cancel'
export type TracePoint = { at: string; t: number; x: number; y: number; buttons: string }
export type DragMessage = { drag: string; phase: DragPhase; offset: number; trace: TracePoint[]; grip?: number }
export type DragTargetMessage = { dragTarget: string; phase: 'press' | 'move'; offset: number; grip?: number }
export type UnderlayMessage = { underlay: 'poll' }
export type ListMessage =
  | DragMessage
  | DragTargetMessage
  | UnderlayMessage
  | RowMessage
  | GroupMessage
  | PickMessage
  | NewTypeMessage
  | SettingsMessage
  | ProjectMenuMessage
  | SegmentMessage
  | ActionMessage
  | NotesMessage
  | ColorMessage
  | ProjectColorMessage
  | TypeChipMessage
  | ChatMessage
  | CreateMessage
  | ChoiceMessage
  | EditorMessage
  | EditorDoneMessage
  | CopyMessage
  | SolidMessage
  | SectionMessage
  | ProjectToggleMessage
  | CalendarStepMessage
  | CalendarDayMessage
  | DayFoldMessage
  | GroupFilterMessage

declare module 'claude-code' {
  interface McpToolInputs {
    mcp__todo__todo_projects: Record<string, never>
    mcp__todo__todo_add_project: { name: string; file?: string; key?: string }
    mcp__todo__todo_tasks: { project?: string }
    mcp__todo__todo_add: { project?: string; title: string; description?: string; type?: TaskType; priority?: Priority; status?: string; parentId?: string }
    mcp__todo__todo_update: { project?: string; taskId: string | number; title?: string; description?: string; type?: TaskType; priority?: Priority; status?: string }
  }
  interface PluginState {
    todo: {
      tasks: Shaped<Task[]>
      openIds: Shaped<string[]>
      editingIds: Shaped<string[]>
      selectedIds: Shaped<string[]>
      menu: Shaped<Menu>
      collapsed: Shaped<Status[]>
      sessionRoot: Shaped<string>
      projects: Shaped<Project[]>
      activeId: Shaped<string>
      draftProject: Shaped<Project | null>
      view: Shaped<View>
      settings: Shaped<Settings>
      pathDrafts: Shaped<Record<string, string>>
      newType: Shaped<TaskType>
      entryRound: Shaped<number>
      fieldRound: Shaped<number>
      createDraft: Shaped<CreateDraft | null>
      pendingDelete: Shaped<PendingDelete>
      projectErrors: Shaped<Record<string, string>>
      shortcutIds: Shaped<string[]>
      paneClosed: Shaped<boolean>
      dragTracing: Shaped<boolean>
      searchText: Shaped<string>
      expandedIds: Shaped<string[]>
      searchRound: Shaped<number>
      paneSeen: Shaped<boolean>
      pendingTaskDelete: Shaped<PendingTaskDelete>
      projectForm: Shaped<ProjectForm | null>
      openSections: Shaped<string[]>
      openProjectIds: Shaped<string[]>
      pendingStatusRemove: Shaped<string | null>
      fieldDrafts: Shaped<Record<string, FieldDraft>>
      instructionDrafts: Shaped<Record<string, InstructionDraft>>
      openInfoIds: Shaped<string[]>
      calendar: Shaped<CalendarView>
      dayFolds: Shaped<DayFolds>
      searchDrawn: Shaped<string>
      shownFields: Shaped<ShownFields>
      groupFilters: Shaped<Record<string, Record<Status, GroupFilter>>>
    }
  }
}
