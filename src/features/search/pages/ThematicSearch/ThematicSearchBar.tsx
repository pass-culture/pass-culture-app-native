import React, { FC, PropsWithChildren, useCallback, useId } from 'react'
import { Configure, InstantSearch } from 'react-instantsearch-core'
import AlgoliaSearchInsights from 'search-insights'
import styled from 'styled-components/native'

import { SearchGroupNameEnumv2 } from 'api/gen'
import { SearchHeader } from 'features/search/components/SearchHeader/SearchHeader'
import { SearchSuggestions } from 'features/search/components/SearchSuggestions/SearchSuggestions'
import { SearchSuggestionsAnnouncer } from 'features/search/components/SearchSuggestionsStatus/SearchSuggestionsAnnouncer'
import { useSearch } from 'features/search/context/SearchWrapper'
import { getSearchClient } from 'features/search/helpers/getSearchClient'
import { useSearchHistory } from 'features/search/helpers/useSearchHistory/useSearchHistory'
import { FACETS_FILTERS_ENUM } from 'libs/algolia/enums/facetsEnums'
import { env } from 'libs/environment/env'

const suggestionsIndex = env.ALGOLIA_SUGGESTIONS_INDEX_NAME

type Props = {
  offerCategories: SearchGroupNameEnumv2[]
  title: string
  contentTargetId?: string
  autoFocus?: boolean
}
export const ThematicSearchBar: FC<PropsWithChildren<Props>> = ({
  children,
  offerCategories,
  title,
  contentTargetId,
  autoFocus,
}) => {
  const suggestionsId = useId()
  const { isFocusOnSuggestions } = useSearch()

  const { setQueryHistory, queryHistory, addToHistory, removeFromHistory, filteredHistory } =
    useSearchHistory()

  const setQueryHistoryMemoized = useCallback(
    (query: string) => setQueryHistory(query),
    [setQueryHistory]
  )
  const facetFilters =
    offerCategories.length > 0
      ? [
          `${env.ALGOLIA_OFFERS_INDEX_NAME}.facets.analytics.${FACETS_FILTERS_ENUM.OFFER_SEARCH_GROUPS}.value:${String(offerCategories[0])}`,
        ]
      : []

  return (
    <InstantSearch
      searchClient={getSearchClient}
      indexName={suggestionsIndex}
      future={{ preserveSharedStateOnUnmount: true }}
      insights={{ insightsClient: AlgoliaSearchInsights }}>
      <Configure facetFilters={[facetFilters]} clickAnalytics analytics hitsPerPage={5} />
      <SearchHeaderContainer>
        <SearchHeader
          suggestionsId={suggestionsId}
          title={title}
          withArrow
          shouldDisplayHeader={!isFocusOnSuggestions}
          addSearchHistory={addToHistory}
          searchInHistory={setQueryHistoryMemoized}
          offerCategories={offerCategories}
          contentTargetId={contentTargetId}
          autoFocus={autoFocus}
        />
      </SearchHeaderContainer>
      {isFocusOnSuggestions ? (
        <SearchSuggestions
          suggestionsId={suggestionsId}
          queryHistory={queryHistory}
          addToHistory={addToHistory}
          removeFromHistory={removeFromHistory}
          filteredHistory={filteredHistory}
          shouldNavigateToSearchResults
          offerCategories={offerCategories}
        />
      ) : (
        <React.Fragment>{children}</React.Fragment>
      )}
      <SearchSuggestionsAnnouncer
        id={suggestionsId}
        query={queryHistory}
        visible={isFocusOnSuggestions}
      />
    </InstantSearch>
  )
}

const SearchHeaderContainer = styled.View(({ theme }) => ({
  marginBottom: theme.designSystem.size.spacing.s,
}))
