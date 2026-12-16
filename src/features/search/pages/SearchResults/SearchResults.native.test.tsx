// eslint-disable-next-line no-restricted-imports
import { NetInfoState } from '@react-native-community/netinfo'
import React from 'react'

import { SearchGroupNameEnumv2 } from 'api/gen'
import { initialSearchState } from 'features/search/context/reducer'
import * as useSearch from 'features/search/context/SearchWrapper'
import { ISearchContext } from 'features/search/context/SearchWrapper'
import { SearchResults as SearchResultsV2 } from 'features/search/pages/SearchResults/SearchResults'
import {
  mockedAlgoliaArtistsResponse,
  mockedAlgoliaResponse,
  mockedAlgoliaVenueResponse,
} from 'libs/algolia/fixtures/algoliaFixtures'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import * as useNetInfoContext from 'libs/network/NetInfoWrapper'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent } from 'tests/utils'

jest.mock('libs/firebase/analytics/analytics')

jest
  .spyOn(useNetInfoContext, 'useNetInfoContext')
  .mockReturnValue({ isConnected: true, isInternetReachable: true } as NetInfoState)

const mockDispatch = jest.fn()
const isFocusOnSuggestions = false
const mockSearchState = {
  searchState: initialSearchState,
  dispatch: mockDispatch,
  resetSearch: jest.fn(),
  isFocusOnSuggestions,
  showSuggestions: jest.fn(),
  hideSuggestions: jest.fn(),
}

const mockOffersResponse = {
  ...mockedAlgoliaResponse,
  nbHits: mockedAlgoliaResponse.hits.length,
  userData: null,
}
jest.mock('features/search/queries/useSearchOffersQuery/useSearchOffersQuery', () => ({
  useSearchOffersQuery: () => ({
    data: { offers: mockOffersResponse.hits },
    hasNextPage: false,
    fetchNextPage: jest.fn(),
    isFetching: false,
    refetch: jest.fn(),
    isRefetching: false,
    isLoading: false,
    isSuccess: true,
  }),
}))

const mockArtistsResponse = mockedAlgoliaArtistsResponse.hits
jest.mock('features/search/queries/useSearchArtists/useSearchArtistsQuery', () => ({
  useSearchArtistsQuery: () => ({
    data: mockArtistsResponse,
    isLoading: false,
    isFetching: false,
    isSuccess: true,
  }),
}))

const mockVenuesResponse = {
  ...mockedAlgoliaVenueResponse,
  nbHits: mockedAlgoliaVenueResponse.hits.length,
  userData: null,
}
jest.mock('features/search/queries/useSearchVenuesQuery/useSearchVenuesQuery', () => ({
  useSearchVenuesQuery: (_params: unknown, options?: { select?: (data: unknown) => unknown }) => {
    const data = {
      venuesResponse: mockVenuesResponse,
      venueNotOpenToPublic: { hits: [] },
    }

    return {
      data: options?.select ? options.select(data) : data,
      isLoading: false,
      isFetching: false,
      isSuccess: true,
    }
  },
}))

describe('Search Results V2', () => {
  it('should display search tabs when `isFocusOnSuggestions` is false', () => {
    getUseSearch()

    render(reactQueryProviderHOC(<SearchResultsV2 />))

    expect(screen.getByTestId('Offres-search-tab')).toBeOnTheScreen()
    expect(screen.getByTestId('Artistes-search-tab')).toBeOnTheScreen()
    expect(screen.getByTestId('Lieux-search-tab')).toBeOnTheScreen()
  })

  it('should not display search tabs when `isFocusOnSuggestions` is true', () => {
    getUseSearch({ ...mockSearchState, isFocusOnSuggestions: true })

    render(reactQueryProviderHOC(<SearchResultsV2 />))

    expect(screen.queryByTestId('Offres-search-filter')).not.toBeOnTheScreen()
    expect(screen.queryByTestId('Artistes-search-filter')).not.toBeOnTheScreen()
    expect(screen.queryByTestId('Lieux-search-filter')).not.toBeOnTheScreen()
  })

  it('should reset the selected search tab when the user launches a new search', async () => {
    setFeatureFlags()
    const user = userEvent.setup()
    getUseSearch({
      ...mockSearchState,
      searchState: { ...initialSearchState, searchId: 'first-search' },
    })
    render(reactQueryProviderHOC(<SearchResultsV2 />))
    await user.press(screen.getByTestId('Artistes-search-tab'))

    expect(screen.queryByTestId('searchResults')).not.toBeOnTheScreen()

    getUseSearch({
      ...mockSearchState,
      searchState: { ...initialSearchState, searchId: 'second-search' },
    })
    screen.rerender(reactQueryProviderHOC(<SearchResultsV2 />))

    expect(await screen.findByTestId('searchResults')).toBeOnTheScreen()
  })

  it('should reset the selected search tab when the user changes an advanced filter', async () => {
    setFeatureFlags()
    const user = userEvent.setup()
    const searchState = { ...initialSearchState, searchId: 'first-search' }
    getUseSearch({ ...mockSearchState, searchState })
    render(reactQueryProviderHOC(<SearchResultsV2 />))
    await user.press(screen.getByTestId('Artistes-search-tab'))

    getUseSearch({
      ...mockSearchState,
      searchState: { ...searchState, offerCategories: [SearchGroupNameEnumv2.LIVRES] },
    })
    screen.rerender(reactQueryProviderHOC(<SearchResultsV2 />))

    expect(await screen.findByTestId('searchResults')).toBeOnTheScreen()
  })

  it('should keep the selected search tab when the search state is restored with default values', async () => {
    setFeatureFlags()
    const user = userEvent.setup()
    const searchState = { ...initialSearchState, searchId: 'first-search' }
    getUseSearch({ ...mockSearchState, searchState })
    render(reactQueryProviderHOC(<SearchResultsV2 />))
    await user.press(screen.getByTestId('Artistes-search-tab'))

    getUseSearch({
      ...mockSearchState,
      searchState: { ...searchState, offerNativeCategories: undefined },
    })
    screen.rerender(reactQueryProviderHOC(<SearchResultsV2 />))

    expect(await screen.findByText('Les artistes')).toBeOnTheScreen()
    expect(screen.queryByTestId('searchResults')).not.toBeOnTheScreen()
  })
})

const getUseSearch = (searchState?: ISearchContext) =>
  jest.spyOn(useSearch, 'useSearch').mockReturnValue(searchState ?? mockSearchState)
