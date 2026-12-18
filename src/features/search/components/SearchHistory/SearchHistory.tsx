import React, { useEffect, useId, useRef } from 'react'
import { Platform } from 'react-native'
import styled from 'styled-components/native'

import { SearchHistoryItem } from 'features/search/components/SearchHistoryItem/SearchHistoryItem'
import {
  SearchSuggestionsGroup,
  SearchSuggestionsGroupItem,
} from 'features/search/components/SearchSuggestionsListbox/SearchSuggestionsGroup'
import { addHighlightedAttribute } from 'features/search/helpers/addHighlightedAttribute/addHighlightedAttribute'
import { TABBABLE_SELECTOR } from 'features/search/helpers/useSearchSuggestionsCombobox'
import { Highlighted, HistoryItem } from 'features/search/types'
import { styledButton } from 'ui/components/buttons/styledButton'
import { Touchable } from 'ui/components/touchable/Touchable'
import { Close as DefaultClose } from 'ui/svg/icons/Close'

type Props = {
  history: HistoryItem[]
  queryHistory: string
  removeItem: (item: HistoryItem) => void
  onPress: (item: Highlighted<HistoryItem>) => void
  onHistoryEmptied?: () => void
}

export function SearchHistory({
  history,
  queryHistory,
  removeItem,
  onPress,
  onHistoryEmptied,
}: Props) {
  const isEmptyQuery = queryHistory === ''
  const itemIdPrefix = useId()
  const getItemId = (item: HistoryItem) => `${itemIdPrefix}-${item.createdAt}`
  const removedItem = useRef<{ item: HistoryItem; index: number } | null>(null)

  // The focused remove button disappears with its item: keep the focus in the history (or on
  // the search box once it is empty) instead of losing it
  useEffect(
    function keepFocusAfterRemoval() {
      if (Platform.OS !== 'web' || !removedItem.current) return
      // A typed query filters the history: an item missing from it has not been removed (the
      // removal may have failed), so the pending removal is dropped instead of moving the focus
      if (!isEmptyQuery) {
        removedItem.current = null
        return
      }
      const { item, index } = removedItem.current
      if (history.some(({ createdAt }) => createdAt === item.createdAt)) return
      removedItem.current = null

      const nextItem = history[Math.min(index, history.length - 1)]
      if (!nextItem) {
        onHistoryEmptied?.()
        return
      }
      const tabbableElements = document
        .getElementById(`${itemIdPrefix}-${nextItem.createdAt}`)
        ?.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)
      tabbableElements?.[tabbableElements.length - 1]?.focus()
    },
    [history, isEmptyQuery, itemIdPrefix, onHistoryEmptied]
  )

  const onRemove = (item: HistoryItem, index: number) => {
    removedItem.current = { item, index }
    removeItem(item)
  }

  return history.length > 0 ? (
    <SearchSuggestionsGroup title="Historique de recherche">
      {history.map((item, index) => (
        <Container
          key={item.createdAt}
          nativeID={getItemId(item)}
          testID="searchHistoryItem"
          isEmptyQuery={isEmptyQuery}>
          <SearchHistoryItem
            item={addHighlightedAttribute({ item, query: queryHistory })}
            queryHistory={queryHistory}
            onPress={onPress}
          />
          {isEmptyQuery ? (
            <RemoveButton
              accessibilityLabel={`Supprimer ${item.label} de l’historique`}
              onPress={() => onRemove(item, index)}>
              <Close />
            </RemoveButton>
          ) : null}
        </Container>
      ))}
    </SearchSuggestionsGroup>
  ) : null
}

const Container = styled(SearchSuggestionsGroupItem)<{ isEmptyQuery: boolean }>(
  ({ isEmptyQuery, theme }) => ({
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: isEmptyQuery
      ? theme.designSystem.size.spacing.xl
      : theme.designSystem.size.spacing.l,
  })
)

const RemoveButton = styledButton(Touchable)(({ theme }) => ({
  maxWidth: theme.designSystem.size.spacing['3xl'],
  justifyContent: 'center',
  alignItems: 'center',
}))

const Close = styled(DefaultClose).attrs(({ theme }) => ({
  size: theme.icons.sizes.smaller,
}))``
