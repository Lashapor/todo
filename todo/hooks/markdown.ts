export type Span = { text: string; bold?: true; italic?: true; code?: true; strike?: true; href?: string }
export type Block =
  | { kind: 'heading'; spans: Span[] }
  | { kind: 'bullet'; spans: Span[] }
  | { kind: 'number'; marker: string; spans: Span[] }
  | { kind: 'quote'; spans: Span[] }
  | { kind: 'code'; lines: string[] }
  | { kind: 'rule' }
  | { kind: 'blank' }
  | { kind: 'text'; spans: Span[] }

const INLINE =
  /\*\*(.+?)\*\*|~~(.+?)~~|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|(?<![\w@/.-])((?:https?:\/\/|www\.)[^\s<>()]*[^\s<>().,;:!?'"])|\*([^*\s](?:[^*]*[^*\s])?)\*|(?<![A-Za-z0-9_])_([^_\s](?:[^_]*[^_\s])?)_(?![A-Za-z0-9_])/g

export const parseInline = (text: string): Span[] => {
  const spans: Span[] = []
  let last = 0
  for (const match of text.matchAll(INLINE)) {
    const at = match.index ?? 0
    if (at > last) spans.push({ text: text.slice(last, at) })
    const [, bold, strike, code, linkText, linkTarget, bare, starItalic, lineItalic] = match
    if (bold !== undefined) spans.push(...parseInline(bold).map(span => ({ ...span, bold: true as const })))
    else if (strike !== undefined) spans.push(...parseInline(strike).map(span => ({ ...span, strike: true as const })))
    else if (code !== undefined) spans.push({ text: code, code: true })
    else if (linkText !== undefined) spans.push({ text: linkText, href: linkHref(linkTarget ?? '') })
    else if (bare !== undefined) spans.push({ text: bare, href: linkHref(bare) })
    else if (starItalic !== undefined) spans.push(...parseInline(starItalic).map(span => ({ ...span, italic: true as const })))
    else if (lineItalic !== undefined) spans.push(...parseInline(lineItalic).map(span => ({ ...span, italic: true as const })))
    last = at + match[0].length
  }
  if (last < text.length) spans.push({ text: text.slice(last) })
  return spans
}

export const parseTitle = (title: string) => {
  const heading = /^#{1,6}\s+/.exec(title)
  return { isHeading: heading !== null, spans: parseInline(heading === null ? title : title.slice(heading[0].length)) }
}

const SCHEME = /^[a-z][a-z0-9+.-]*:/i

export const linkHref = (target: string) => {
  if (/^http:\/\//i.test(target)) return `https://${target.slice('http://'.length)}`
  if (target.startsWith('#') || SCHEME.test(target)) return target
  if (target.startsWith('//')) return `https:${target}`
  return `https://${target}`
}

const FENCE = /^\s*```/
const RULE = /^\s*(?:---+|\*\*\*+|___+)\s*$/

export const parseBlocks = (text: string): Block[] => {
  const blocks: Block[] = []
  const lines = text.split('\n')
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    if (FENCE.test(line)) {
      const code: string[] = []
      index += 1
      while (index < lines.length && !FENCE.test(lines[index] ?? '')) {
        code.push(lines[index] ?? '')
        index += 1
      }
      blocks.push({ kind: 'code', lines: code })
      continue
    }
    if (line.trim() === '') {
      blocks.push({ kind: 'blank' })
      continue
    }
    if (RULE.test(line)) {
      blocks.push({ kind: 'rule' })
      continue
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line)
    if (heading !== null) {
      blocks.push({ kind: 'heading', spans: parseInline(heading[2] ?? '') })
      continue
    }
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line)
    if (bullet !== null) {
      blocks.push({ kind: 'bullet', spans: parseInline(bullet[1] ?? '') })
      continue
    }
    const numbered = /^\s*(\d+)[.)]\s+(.*)$/.exec(line)
    if (numbered !== null) {
      blocks.push({ kind: 'number', marker: `${numbered[1] ?? ''}.`, spans: parseInline(numbered[2] ?? '') })
      continue
    }
    const quote = /^\s*>\s?(.*)$/.exec(line)
    if (quote !== null) {
      blocks.push({ kind: 'quote', spans: parseInline(quote[1] ?? '') })
      continue
    }
    blocks.push({ kind: 'text', spans: parseInline(line) })
  }
  while (blocks[blocks.length - 1]?.kind === 'blank') blocks.pop()
  while (blocks[0]?.kind === 'blank') blocks.shift()
  return blocks
}
