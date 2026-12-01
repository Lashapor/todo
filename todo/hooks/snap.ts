let isSnapped = false

export const setSnapped = (value: boolean) => {
  isSnapped = value
}

export const drawsSnapped = () => isSnapped

const FRACTIONS_FROM = [2, 1, 332]

export const takesFractions = (version: string) => {
  const numbers = /^(\d+)\.(\d+)\.(\d+)/.exec(version)?.slice(1).map(Number)
  if (numbers === undefined) return false
  for (const [index, least] of FRACTIONS_FROM.entries()) {
    const own = numbers[index] ?? 0
    if (own !== least) return own > least
  }
  return true
}

export const cellsOf = (value: number) => {
  const whole = Math.floor(value)
  return { whole, rest: Number((value - whole).toFixed(3)) }
}

export const placedAt = (top: number, right: number) => {
  if (!isSnapped) return { top, right }
  const down = cellsOf(top)
  const across = cellsOf(right)
  return { top: down.whole, right: across.whole, ...(down.rest > 0 ? { paddingTop: down.rest } : {}), ...(across.rest > 0 ? { paddingRight: across.rest } : {}) }
}
