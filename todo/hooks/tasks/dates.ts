export type DayParts = { year: number; month: number; date: number }
export type MonthParts = { year: number; month: number }

export const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
export const GRID_DAYS = 42

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const MONTH_PATTERN = /^(\d{4})-(\d{2})$/
const MONTH_KEYS = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4]

const pad = (value: number, width = 2) => String(value).padStart(width, '0')

export const isLeapYear = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0

export const daysInMonth = (year: number, month: number) => (month === 2 && isLeapYear(year) ? 29 : (MONTH_DAYS[month - 1] ?? 0))

export const dayText = ({ year, month, date }: DayParts) => `${pad(year, 4)}-${pad(month)}-${pad(date)}`

export const monthText = ({ year, month }: MonthParts) => `${pad(year, 4)}-${pad(month)}`

export const parseDay = (value: unknown): DayParts | undefined => {
  if (typeof value !== 'string') return undefined
  const found = DAY_PATTERN.exec(value)
  if (found === null) return undefined
  const [year, month, date] = [Number(found[1]), Number(found[2]), Number(found[3])]
  if (month < 1 || month > 12 || date < 1 || date > daysInMonth(year, month)) return undefined
  return { year, month, date }
}

export const isDay = (value: unknown): value is string => parseDay(value) !== undefined

export const parseMonth = (value: unknown): MonthParts | undefined => {
  if (typeof value !== 'string') return undefined
  const found = MONTH_PATTERN.exec(value)
  if (found === null) return undefined
  const [year, month] = [Number(found[1]), Number(found[2])]
  return month >= 1 && month <= 12 ? { year, month } : undefined
}

export const localDayOf = (ms: number) => {
  const at = new Date(ms)
  return dayText({ year: at.getFullYear(), month: at.getMonth() + 1, date: at.getDate() })
}

export const monthOfDay = (day: string) => day.slice(0, 7)

export const shiftMonth = (month: string, by: number) => {
  const parts = parseMonth(month)
  if (parts === undefined) return month
  const index = parts.year * 12 + (parts.month - 1) + by
  return monthText({ year: Math.floor(index / 12), month: (index % 12) + 1 })
}

export const previousMonth = (month: string) => shiftMonth(month, -1)
export const nextMonth = (month: string) => shiftMonth(month, 1)

export const firstWeekdayOf = (year: number, month: number) => {
  const shifted = month < 3 ? year - 1 : year
  const sunday = (shifted + Math.floor(shifted / 4) - Math.floor(shifted / 100) + Math.floor(shifted / 400) + (MONTH_KEYS[month - 1] ?? 0) + 1) % 7
  return (sunday + 6) % 7
}

export const monthTitle = (month: string) => {
  const parts = parseMonth(month)
  return parts === undefined ? month : `${MONTH_LONG[parts.month - 1]} ${parts.year}`
}

export const monthGrid = (month: string): DayParts[] => {
  const parts = parseMonth(month)
  if (parts === undefined) return []
  const lead = firstWeekdayOf(parts.year, parts.month)
  const before = parseMonth(previousMonth(month)) ?? parts
  const after = parseMonth(nextMonth(month)) ?? parts
  const beforeDays = daysInMonth(before.year, before.month)
  const ownDays = daysInMonth(parts.year, parts.month)
  return Array.from({ length: GRID_DAYS }, (_, index) => {
    const date = index - lead + 1
    if (date < 1) return { ...before, date: beforeDays + date }
    if (date > ownDays) return { ...after, date: date - ownDays }
    return { ...parts, date }
  })
}
