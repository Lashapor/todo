export const singleLine = (text: string) => text.replace(/\s*\n\s*/g, ' ')

export const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
export const round2 = (value: number) => Number(value.toFixed(2))
export const round3 = (value: number) => Number(value.toFixed(3))

export const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

export const keyToken = (id: string, index?: number) => `${index === undefined ? '' : `${index}-`}${id.replace(/[^A-Za-z0-9_-]/g, '_')}`

export const toggleId = (ids: readonly string[], id: string) => (ids.includes(id) ? ids.filter(one => one !== id) : [...ids, id])
