import type { EngineInterface } from 'claude-code'

import { closeCalendar, closeMenu, readCalendar, readTasks, updateCalendar } from '../state'
import { isDay, monthOfDay, shiftMonth } from './dates'
import { meetingDayOf } from './model'
import { patchTask } from './mutate'

export async function toggleCalendar($: EngineInterface, id: string) {
  if ((await readCalendar($))?.taskId === id) return closeCalendar($)
  const task = (await readTasks($)).find(one => one.id === id)
  if (task === undefined) return undefined
  await closeMenu($)
  return updateCalendar($, () => ({ taskId: id, month: monthOfDay(meetingDayOf(task)) }))
}

export async function stepCalendar($: EngineInterface, id: string, by: number) {
  const current = await readCalendar($)
  if (current === null || current.taskId !== id) return undefined
  return updateCalendar($, () => ({ taskId: id, month: shiftMonth(current.month, by) }))
}

export async function pickMeetingDay($: EngineInterface, id: string, day: string) {
  if (!isDay(day)) return
  await closeCalendar($)
  await patchTask($, id, () => ({ meetingDate: day }))
}
