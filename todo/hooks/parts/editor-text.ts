import type { Snap } from './state'

const LINE_MARK = /^(\s*)([-*+] |\d+[.)] |> ?|#{1,6} )/

export type VisualLine = { start: number; end: number }
type LineKind = 'bullet' | 'number' | 'quote' | 'heading'

export const spanOf = (s: Snap): [number, number] => [Math.min(s.cursor, s.anchor), Math.max(s.cursor, s.anchor)]
const lineStartOf = (text: string, at: number) => text.lastIndexOf('\n', at - 1) + 1
const lineEndOf = (text: string, at: number) => {
  const end = text.indexOf('\n', at)
  return end < 0 ? text.length : end
}
export const caretAt = (text: string, at: number): Snap => ({ text, cursor: at, anchor: at })

export const put = (s: Snap, insert: string, select?: [number, number]): Snap => {
  const [from, to] = spanOf(s)
  const text = `${s.text.slice(0, from)}${insert}${s.text.slice(to)}`
  return select === undefined ? caretAt(text, from + insert.length) : { text, anchor: from + select[0], cursor: from + select[1] }
}

export const wrapWith = (s: Snap, before: string, after: string, placeholder: string): Snap => {
  const [from, to] = spanOf(s)
  const inner = s.text.slice(from, to)
  const isMarker = (at: number) => before.length === 1 && s.text[at] === before
  const outsideWrapped =
    s.text.slice(from - before.length, from) === before &&
    s.text.slice(to, to + after.length) === after &&
    !isMarker(from - before.length - 1) &&
    !isMarker(to + after.length)
  if (outsideWrapped) {
    const text = `${s.text.slice(0, from - before.length)}${inner}${s.text.slice(to + after.length)}`
    return { text, anchor: from - before.length, cursor: to - before.length }
  }
  if (inner.length >= before.length + after.length && inner.startsWith(before) && inner.endsWith(after) && inner.length > 0) {
    const bare = inner.slice(before.length, inner.length - after.length)
    return put(s, bare, [0, bare.length])
  }
  const body = inner === '' ? placeholder : inner
  return put(s, `${before}${body}${after}`, [before.length, before.length + body.length])
}

export const codeOf = (s: Snap): Snap => {
  const [from, to] = spanOf(s)
  const inner = s.text.slice(from, to)
  if (!inner.includes('\n')) return wrapWith(s, '`', '`', 'code')
  const lead = from === lineStartOf(s.text, from) ? '' : '\n'
  const block = `${lead}\`\`\`\n${inner}\n\`\`\`\n`
  return put(s, block, [lead.length + 4, lead.length + 4 + inner.length])
}

export const linkOf = (s: Snap): Snap => {
  const [from, to] = spanOf(s)
  const inner = s.text.slice(from, to)
  if (/^https?:\/\/\S+$/.test(inner)) return put(s, `[link text](${inner})`, [1, 10])
  const label = inner === '' ? 'link text' : inner
  return put(s, `[${label}](url)`, [label.length + 3, label.length + 6])
}

const hasMark = (line: string, kind: LineKind) => {
  if (kind === 'bullet') return /^\s*[-*+] /.test(line)
  if (kind === 'number') return /^\s*\d+[.)] /.test(line)
  if (kind === 'quote') return /^\s*>/.test(line)
  return /^#{1,6} /.test(line)
}

const markOf = (kind: LineKind, index: number) => (kind === 'bullet' ? '- ' : kind === 'number' ? `${index + 1}. ` : kind === 'quote' ? '> ' : '## ')

const blockOf = (s: Snap) => {
  const [from, to] = spanOf(s)
  const start = lineStartOf(s.text, from)
  const last = to > from && s.text[to - 1] === '\n' ? to - 1 : to
  return { start, end: lineEndOf(s.text, last), isCollapsed: from === to }
}

const replaceBlock = (s: Snap, lines: string[], next: string[]): Snap => {
  const { start, end, isCollapsed } = blockOf(s)
  const block = next.join('\n')
  const text = `${s.text.slice(0, start)}${block}${s.text.slice(end)}`
  if (!isCollapsed || lines.length > 1) return { text, anchor: start, cursor: start + block.length }
  const shift = (next[0] ?? '').length - (lines[0] ?? '').length
  return caretAt(text, Math.max(start, s.cursor + shift))
}

export const toggleLines = (s: Snap, kind: LineKind): Snap => {
  const { start, end } = blockOf(s)
  const lines = s.text.slice(start, end).split('\n')
  const isAll = lines.every(line => hasMark(line, kind))
  const strip = (line: string) => line.replace(LINE_MARK, '$1')
  const next = lines.map((line, index) => {
    const bare = strip(line)
    if (isAll) return bare
    const indent = /^\s*/.exec(bare)?.[0] ?? ''
    return `${indent}${markOf(kind, index)}${bare.slice(indent.length)}`
  })
  return replaceBlock(s, lines, next)
}

export const shiftLines = (s: Snap, isOut: boolean): Snap => {
  const { start, end, isCollapsed } = blockOf(s)
  const lines = s.text.slice(start, end).split('\n')
  if (!isOut && isCollapsed && !LINE_MARK.test(lines[0] ?? '')) return put(s, '  ')
  const next = lines.map(line => (isOut ? line.replace(/^ {1,2}/, '') : `  ${line}`))
  return replaceBlock(s, lines, next)
}

export const newline = (s: Snap): Snap => {
  const [from] = spanOf(s)
  const start = lineStartOf(s.text, from)
  const before = s.text.slice(start, from)
  const match = /^(\s*)([-*+] |(\d+)([.)]) |> )/.exec(before)
  if (match === null) return put(s, '\n')
  const rest = s.text.slice(from, lineEndOf(s.text, from))
  if (before.length === match[0].length && rest.trim() === '') return caretAt(`${s.text.slice(0, start)}${s.text.slice(from)}`, start)
  const mark = match[3] !== undefined ? `${Number(match[3]) + 1}${match[4] ?? '.'} ` : (match[2] ?? '')
  return put(s, `\n${match[1] ?? ''}${mark}`)
}

export const erase = (s: Snap, isForward: boolean, isLine: boolean): Snap => {
  const [from, to] = spanOf(s)
  if (from !== to) return put(s, '')
  if (isLine) {
    const start = lineStartOf(s.text, from)
    const cut = start === from && from > 0 ? from - 1 : start
    return isForward ? { ...s, anchor: lineEndOf(s.text, from) } : put({ ...s, anchor: cut }, '')
  }
  if (isForward) return from >= s.text.length ? s : put({ ...s, anchor: from + 1 }, '')
  return from === 0 ? s : put({ ...s, anchor: from - 1 }, '')
}

export const layoutLines = (text: string, width: number): VisualLine[] => {
  const lines: VisualLine[] = []
  let at = 0
  for (const hard of text.split('\n')) {
    let start = at
    const stop = at + hard.length
    while (stop - start > width) {
      const space = text.slice(start, start + width + 1).lastIndexOf(' ')
      const cut = space > 0 ? start + space + 1 : start + width
      lines.push({ start, end: cut })
      start = cut
    }
    lines.push({ start, end: stop })
    at = stop + 1
  }
  return lines
}

export const rowAt = (lines: readonly VisualLine[], offset: number) => {
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const next = lines[index + 1]
    if (line === undefined) continue
    if (offset < line.end || (offset === line.end && (next === undefined || next.start !== line.end))) return index
  }
  return Math.max(0, lines.length - 1)
}

export const offsetIn = (lines: readonly VisualLine[], row: number, column: number) => {
  const line = lines[Math.max(0, Math.min(lines.length - 1, row))]
  if (line === undefined) return 0
  const isSoft = lines[row + 1]?.start === line.end && line.end > line.start
  return Math.min(line.start + Math.max(0, column), isSoft ? line.end - 1 : line.end)
}
