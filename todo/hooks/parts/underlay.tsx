import type { UnderlayMessage, UnderlayPart } from '../../types'

import { round3 } from './pointer'
import type { Surface } from './state'
import { DROP_BOX, DROP_LINE, DROP_LINE_INDENT, IDLE_POLL_TICKS, NOT_HOVERED, POLL_TICK_MS } from './theme'

export const Underlay = (props: UnderlayPart, surface: Surface) => {
  const { Box } = surface.elements
  if (surface.state === undefined) {
    let ticks = 0
    surface.every(POLL_TICK_MS, () => {
      ticks += 1
      if (surface.state?.isPolling !== true && ticks % IDLE_POLL_TICKS !== 0) return
      const message: UnderlayMessage = { underlay: 'poll' }
      surface.post(message)
    })
    surface.setState({ hovered: NOT_HOVERED, isPolling: props.isPressed })
  } else if ((surface.state.isPolling === true) !== props.isPressed) {
    surface.setState({ ...surface.state, isPolling: props.isPressed })
  }
  const isSnapped = props.isSnapped === true
  const spanAt = (top: number) => {
    const whole = Math.floor(top)
    return { top: whole, left: 0, right: 0, flexDirection: 'row' as const, ...(top > whole ? { paddingTop: round3(top - whole) } : {}) }
  }
  return (
    <Box flexGrow={1} flexDirection="column" position="relative">
      {props.line !== null && !isSnapped && (
        <Box
          position="absolute"
          top={round3(Math.max(0, props.line - DROP_LINE.height / 2))}
          left={DROP_LINE.inset + (props.lineIndent ? DROP_LINE_INDENT : 0)}
          right={DROP_LINE.inset}
          height={DROP_LINE.height}
          backgroundColor={DROP_LINE.ink}
        />
      )}
      {props.line !== null && isSnapped && (
        <Box position="absolute" {...spanAt(round3(Math.max(0, props.line - DROP_LINE.height / 2)))} paddingLeft={DROP_LINE.inset + (props.lineIndent ? DROP_LINE_INDENT : 0)} paddingRight={DROP_LINE.inset}>
          <Box flexGrow={1} height={DROP_LINE.height} backgroundColor={DROP_LINE.ink} />
        </Box>
      )}
      {props.box !== null && isSnapped && (
        <Box position="absolute" {...spanAt(round3(props.box.top))}>
          <Box flexGrow={1} height={round3(props.box.height)} backgroundColor={DROP_BOX.fill} borderStyle="single" borderColor={DROP_BOX.edge} padding={0} />
        </Box>
      )}
      {props.box !== null && !isSnapped && (
        <Box
          position="absolute"
          top={round3(props.box.top)}
          left={0}
          right={0}
          height={round3(props.box.height)}
          backgroundColor={DROP_BOX.fill}
          borderStyle="single"
          borderColor={DROP_BOX.edge}
          padding={0}
        />
      )}
    </Box>
  )
}
