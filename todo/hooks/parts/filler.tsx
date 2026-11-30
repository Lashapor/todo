import type { FillerPart } from '../../types'

import { isLeftDown } from './pointer'
import type { Surface } from './state'

export const Filler = (_props: FillerPart, surface: Surface) => {
  const { Box } = surface.elements
  surface.onPointer(event => {
    if (isLeftDown(event)) surface.post({ closeOpened: true })
  })
  return <Box flexGrow={1} flexDirection="column" />
}
