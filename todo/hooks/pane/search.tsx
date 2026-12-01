import { placedAt } from '../snap'
import type { EngineInterface } from 'claude-code'

import { setSearch } from '../tasks/search'
import { CREATE_HEIGHT, FIELD_RING, SEARCH_CLEAR_RIGHT, SEARCH_CLEAR_SIZE, SEARCH_CLEAR_TOP, SEARCH_CLEAR_WIDTH, SEARCH_SHIFT } from '../theme'
import type { View } from '../view'

export function searchOf($: EngineInterface, v: View) {
  const { actionSize, Box, drawnQuery, Input, isFloating, part, query, queryRound } = v

  const searchInput = (
    <Input key={`search-${queryRound}`} placeholder="Search" value={drawnQuery} {...(isFloating ? { rows: 2 } : {})} onInput={text => setSearch($, text)} onSubmit={text => setSearch($, text)} />
  )

  const searchField = isFloating ? (
    <Box
      key="search-box"
      position="relative"
      flexDirection="column"
      flexGrow={1}
      flexShrink={1}
      minWidth={0}
      height={CREATE_HEIGHT}
      borderStyle="single"
      borderColor={FIELD_RING}
      padding={0}
      overflow="hidden"
    >
      <Box key="search-clip" flexDirection="column" marginTop={SEARCH_SHIFT.down} marginLeft={SEARCH_SHIFT.across} marginRight={SEARCH_SHIFT.across}>
        {searchInput}
      </Box>
      {query !== '' && (
        <Box key="search-clear-box" position="absolute" {...placedAt(SEARCH_CLEAR_TOP, SEARCH_CLEAR_RIGHT)}>
          {part(
            'search-clear',
            { kind: 'action', action: 'clearSearch', value: '', label: 'Clear search', tone: 'plain', size: actionSize, height: SEARCH_CLEAR_SIZE, isCompact: false },
            SEARCH_CLEAR_SIZE,
            SEARCH_CLEAR_WIDTH,
          )}
        </Box>
      )}
    </Box>
  ) : (
    <Box key="search-box" flexDirection="row" alignItems="center">
      {searchInput}
    </Box>
  )

  return { searchField }
}

export type Search = ReturnType<typeof searchOf>
