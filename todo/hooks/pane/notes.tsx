import { parseBlocks, parseTitle } from '../markdown'
import type { Block, Span } from '../markdown'

import type { Task, TextSize } from '../../types'

import { TEXT_SIZE } from '../settings/model'
import { BLANK_HEIGHT, BULLET, CODE_FILL, DIVIDER, FRAME_EDGE, FRAME_PAD_X, FRAME_PAD_Y, HAIRLINE_HEIGHT, LINK_INK, QUOTE_EDGE, STEP_UP } from '../theme'
import type { View } from '../view'

export function notesOf(v: View) {
  const { Box, Link, sizes, Text } = v

  const descriptionSize = TEXT_SIZE.description[sizes.description]

  const spanNode = (span: Span, key: string, size: TextSize) =>
    span.href !== undefined ? (
      <Link key={key} href={span.href}>
        <Text size={size} color={LINK_INK} underline>
          {span.text}
        </Text>
      </Link>
    ) : (
      <Text
        key={key}
        size={size}
        {...(span.bold === true ? { weight: 'semibold' as const } : {})}
        {...(span.italic === true ? { italic: true } : {})}
        {...(span.strike === true ? { strikethrough: true } : {})}
        {...(span.code === true ? { mono: true, backgroundColor: CODE_FILL } : {})}
      >
        {span.text}
      </Text>
    )

  const paragraph = (spans: readonly Span[], key: string, size: TextSize, extra: { weight?: 'semibold'; dimColor?: true } = {}) => (
    <Text key={key} size={size} {...extra}>
      {spans.map((span, index) => spanNode(span, `${key}-${index}`, size))}
    </Text>
  )

  const blockNode = (block: Block, key: string) => {
    const size = descriptionSize
    if (block.kind === 'blank') return <Box key={key} height={BLANK_HEIGHT} flexShrink={0} />
    if (block.kind === 'rule') return <Box key={key} height={HAIRLINE_HEIGHT} flexShrink={0} marginY={0.6} backgroundColor={DIVIDER} />
    if (block.kind === 'heading') return paragraph(block.spans, key, STEP_UP[size], { weight: 'semibold' })
    if (block.kind === 'code') {
      return (
        <Box key={key} flexDirection="column" backgroundColor={CODE_FILL} paddingX={0.8} paddingY={0.5}>
          {(block.lines.length === 0 ? [''] : block.lines).map((line, index) => (
            <Text key={`${key}-${index}`} size={size} mono>
              {line === '' ? ' ' : line}
            </Text>
          ))}
        </Box>
      )
    }
    if (block.kind === 'quote') {
      return (
        <Box key={key} flexDirection="row" gap="xs">
          <Box width={0.24} flexShrink={0} backgroundColor={QUOTE_EDGE} />
          <Box flexGrow={1} flexShrink={1} minWidth={0}>
            {paragraph(block.spans, `${key}-text`, size, { dimColor: true })}
          </Box>
        </Box>
      )
    }
    if (block.kind === 'bullet' || block.kind === 'number') {
      return (
        <Box key={key} flexDirection="row">
          <Box width={block.kind === 'bullet' ? 1.6 : 2.6} flexShrink={0}>
            <Text size={size} dimColor>
              {block.kind === 'bullet' ? BULLET : block.marker}
            </Text>
          </Box>
          <Box flexGrow={1} flexShrink={1} minWidth={0}>
            {paragraph(block.spans, `${key}-text`, size)}
          </Box>
        </Box>
      )
    }
    return paragraph(block.spans, key, size)
  }

  const frame = { borderStyle: 'single' as const, borderColor: FRAME_EDGE, padding: 0, paddingX: FRAME_PAD_X, paddingY: FRAME_PAD_Y }

  const titleView = (task: Task) => {
    const title = parseTitle(task.title)
    const size = TEXT_SIZE.title[sizes.title]
    return (
      <Box key={`title-view-${task.id}`} flexDirection="column" {...frame}>
        {paragraph(title.spans, `title-view-${task.id}-text`, title.isHeading ? STEP_UP[size] : size, { weight: 'semibold' })}
      </Box>
    )
  }

  const notesView = (task: Task) => {
    const blocks = parseBlocks(task.description)
    return (
      <Box key={`notes-body-${task.id}`} flexDirection="column" {...frame}>
        {blocks.length === 0 ? (
          <Text size={descriptionSize} dimColor>
            Add a description
          </Text>
        ) : (
          blocks.map((block, index) => blockNode(block, `notes-${task.id}-${index}`))
        )}
      </Box>
    )
  }

  return { notesView, titleView }
}

export type Notes = ReturnType<typeof notesOf>
