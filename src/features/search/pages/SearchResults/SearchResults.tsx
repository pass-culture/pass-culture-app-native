import { useFocusEffect, useRoute } from '@react-navigation/native'
import React, { FC, useCallback, useEffect, useId, useState, useLayoutEffect, useRef } from 'react'
import { Configure, InstantSearch } from 'react-instantsearch-core'
import AlgoliaSearchInsights from 'search-insights'
import styled from 'styled-components/native'
import { v4 as uuidv4 } from 'uuid'

import { useAccessibilityFiltersContext } from 'features/accessibility/context/AccessibilityFiltersWrapper'
import { UseRouteType } from 'features/navigation/navigators/RootNavigator/types'
import { useIsUserUnderage } from 'features/profile/helpers/useIsUserUnderage'
import { SearchHeader } from 'features/search/components/SearchHeader/SearchHeader'
import { SearchSuggestions } from 'features/search/components/SearchSuggestions/SearchSuggestions'
import { SearchSuggestionsAnnouncer } from 'features/search/components/SearchSuggestionsStatus/SearchSuggestionsAnnouncer'
import { useSearch } from 'features/search/context/SearchWrapper'
import { getSearchClient } from 'features/search/helpers/getSearchClient'
import { syncSearchStateFromRouteParams } from 'features/search/helpers/syncSearchStateFromRouteParams'
import { useSearchHistory } from 'features/search/helpers/useSearchHistory/useSearchHistory'
import { AllSearchResultsList } from 'features/search/pages/SearchResults/components/SearchLists/AllSearchResultsList'
import { ArtistsList } from 'features/search/pages/SearchResults/components/SearchLists/ArtistsList'
import { OffersList } from 'features/search/pages/SearchResults/components/SearchLists/OffersList'
import { VenuesList } from 'features/search/pages/SearchResults/components/SearchLists/VenuesList'
import { SearchTabs } from 'features/search/pages/SearchResults/components/SearchTabs/SearchTabs'
import { getSearchQueryKey, hasActiveSearchFilters } from 'features/search/queries/helpers'
import { SearchFilter } from 'features/search/queries/useSearchOffersQuery/types'
import { env } from 'libs/environment/env'
import { useRemoteConfigQuery } from 'libs/firebase/remoteConfig/queries/useRemoteConfigQuery'
import {
  useLocationConfiguration,
  useLocationMode,
  usePlace,
  useUserLocation,
} from 'libs/location/location.store'
import { LocationMode } from 'libs/location/types'
import { useNetInfoContext } from 'libs/network/NetInfoWrapper'
import { OfflinePage } from 'libs/network/OfflinePage'
import { useMobileFontScaleToDisplay } from 'shared/accessibility/helpers/zoomHelpers'
import { useIsLandscape } from 'shared/useIsLandscape/useIsLandscape'
import { Page } from 'ui/pages/Page'

const searchIdGenerated = uuidv4()
const suggestionsIndex = env.ALGOLIA_SUGGESTIONS_INDEX_NAME

// On web, undefined params are dropped from the URL and restored with their default value
const omitEmptyValues = (_key: string, value: unknown) =>
  value === null || value === false || (Array.isArray(value) && value.length === 0)
    ? undefined
    : value

export const SearchResults: FC = () => {
  const { params } = useRoute<UseRouteType<'SearchResults'>>()
  const { isFocusOnSuggestions, searchState, dispatch } = useSearch()
  const paramsRef = useRef(params)

  const syncParamsRef = () => {
    paramsRef.current = params
  }
  useLayoutEffect(syncParamsRef, [params])

  useFocusEffect(
    useCallback(() => {
      syncSearchStateFromRouteParams(paramsRef.current, dispatch)
    }, [dispatch])
  )
  const suggestionsId = useId()
  const netInfo = useNetInfoContext()
  const { setQueryHistory, queryHistory, addToHistory, removeFromHistory, filteredHistory } =
    useSearchHistory()
  const isZoomedAt200 = useMobileFontScaleToDisplay({ default: false, at200PercentZoom: true })
  const isLandscape = useIsLandscape()
  const setQueryHistoryMemoized = useCallback(
    (query: string) => setQueryHistory(query),
    [setQueryHistory]
  )

  const [searchTabSelection, setSearchTabSelection] = useState<{
    tab: SearchFilter
    searchKey: string
  }>()

  const userLocation = useUserLocation()
  const selectedLocationMode = useLocationMode()
  const { radius: aroundPlaceRadius } = useLocationConfiguration(LocationMode.AROUND_PLACE)
  const place = usePlace()
  const { radius: aroundMeRadius, geolocation: geolocPosition } = useLocationConfiguration(
    LocationMode.AROUND_ME
  )
  const { disabilities } = useAccessibilityFiltersContext()
  const isUserUnderage = useIsUserUnderage()
  const {
    data: { aroundPrecision },
  } = useRemoteConfigQuery()

  const searchFilters = {
    parameters: { page: 0, ...searchState },
    buildLocationParameterParams: {
      userLocation,
      selectedLocationMode,
      aroundPlaceRadius,
      aroundMeRadius,
      geolocPosition,
    },
    aroundPrecision,
    disabilitiesProperties: disabilities,
    isUserUnderage,
  }

  const hasSelectedSearchFilters = hasActiveSearchFilters(searchFilters)

  // The quick filter tab is reset when the search or an advanced filter changes
  const searchKey = JSON.stringify(
    [
      searchState.searchId,
      getSearchQueryKey(searchFilters.parameters),
      selectedLocationMode,
      aroundMeRadius,
      aroundPlaceRadius,
      place,
      disabilities,
    ],
    omitEmptyValues
  )
  const selectedSearchTab: SearchFilter | undefined =
    searchTabSelection?.searchKey === searchKey ? searchTabSelection.tab : undefined

  const handleTabPress = (tab: SearchFilter) =>
    setSearchTabSelection(tab === selectedSearchTab ? undefined : { tab, searchKey })

  const setSearchIdIfMissing = () => {
    // searchId generation when search results is the app entry point (deeplinks generator)
    if (!searchState.searchId) {
      dispatch({ type: 'SET_SEARCH_ID', payload: searchIdGenerated })
    }
  }
  useEffect(setSearchIdIfMissing, [searchState.searchId, dispatch])

  if (!netInfo.isConnected) {
    return <OfflinePage />
  }

  const searchHeader = (
    <Container>
      <SearchHeader
        suggestionsId={suggestionsId}
        addSearchHistory={addToHistory}
        searchInHistory={setQueryHistoryMemoized}
        withFilterButton={!isFocusOnSuggestions}
        withArrow
        shouldDisplayHeader={!isFocusOnSuggestions}>
        {isFocusOnSuggestions || hasSelectedSearchFilters ? null : (
          <SearchTabs
            searchFilters={searchFilters}
            onTabPress={handleTabPress}
            selectedSearchTab={selectedSearchTab}
          />
        )}
      </SearchHeader>
    </Container>
  )

  return (
    <Page>
      <InstantSearch
        searchClient={getSearchClient}
        indexName={suggestionsIndex}
        insights={{ insightsClient: AlgoliaSearchInsights }}>
        <Configure hitsPerPage={5} clickAnalytics analytics />
        {isFocusOnSuggestions ? (
          <React.Fragment>
            {isZoomedAt200 || isLandscape ? null : searchHeader}
            <SearchSuggestions
              suggestionsId={suggestionsId}
              queryHistory={queryHistory}
              addToHistory={addToHistory}
              removeFromHistory={removeFromHistory}
              filteredHistory={filteredHistory}
              header={isZoomedAt200 || isLandscape ? searchHeader : undefined}
            />
          </React.Fragment>
        ) : (
          <React.Fragment>
            {isZoomedAt200 || isLandscape ? null : searchHeader}
            {(() => {
              switch (selectedSearchTab) {
                case 'Offres':
                  return <OffersList searchFilters={searchFilters} />
                case 'Lieux':
                  return <VenuesList searchFilters={searchFilters} />
                case 'Artistes':
                  return <ArtistsList searchFilters={searchFilters} />
                default:
                  return (
                    <AllSearchResultsList
                      header={isZoomedAt200 || isLandscape ? searchHeader : undefined}
                      searchFilters={searchFilters}
                    />
                  )
              }
            })()}
          </React.Fragment>
        )}
        <SearchSuggestionsAnnouncer
          id={suggestionsId}
          query={queryHistory}
          visible={isFocusOnSuggestions}
        />
      </InstantSearch>
    </Page>
  )
}

const Container = styled.View(({ theme }) => ({
  marginBottom: theme.designSystem.size.spacing.l,
}))
