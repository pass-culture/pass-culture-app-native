import React from 'react'

import {
  defaultDisabilitiesProperties,
  useAccessibilityFiltersContext,
} from 'features/accessibility/context/AccessibilityFiltersWrapper'
import { usePreviousRouteName } from 'features/navigation/helpers/usePreviousRouteName'
import { initialSearchState } from 'features/search/context/reducer'
import { useSearch } from 'features/search/context/SearchWrapper'
import { OffersList } from 'features/search/pages/SearchResults/components/SearchLists/OffersList'
import { useSearchOffersQuery } from 'features/search/queries/useSearchOffersQuery/useSearchOffersQuery'
import { FetchSearchResultsArgs, SearchState, SearchView } from 'features/search/types'
import { mockedAlgoliaResponse } from 'libs/algolia/fixtures/algoliaFixtures'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { LocationMode } from 'libs/location/types'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, within } from 'tests/utils/web'

jest.mock('libs/firebase/analytics/analytics')
jest.mock('queries/subcategories/useSubcategoriesQuery')
jest.mock('features/navigation/helpers/usePreviousRouteName')

const mockSearchState: SearchState = {
  ...initialSearchState,
  query: 'cinéma',
  searchId: 'test-search-id',
}
const mockUseSearch = jest.mocked(useSearch)
jest.mock('features/search/context/SearchWrapper', () => ({
  useSearch: jest.fn(),
}))

const mockUsePreviousRouteName = jest.mocked(usePreviousRouteName)

const mockUseAccessibilityFiltersContext = jest.mocked(useAccessibilityFiltersContext)
jest.mock('features/accessibility/context/AccessibilityFiltersWrapper', () => ({
  ...jest.requireActual('features/accessibility/context/AccessibilityFiltersWrapper'),
  useAccessibilityFiltersContext: jest.fn(),
}))

const defaultOffersResponse = {
  offers: mockedAlgoliaResponse.hits,
  nbHits: mockedAlgoliaResponse.hits.length,
  duplicatedOffers: [],
  offerVenues: [],
  lastPage: undefined,
  userData: null,
}

const defaultQueryResult = {
  data: defaultOffersResponse,
  hasNextPage: false,
  fetchNextPage: jest.fn(),
  refetch: jest.fn(),
  isRefetching: false,
  isSuccess: true,
  isFetching: false,
  isLoading: false,
}

const mockUseSearchOffersQuery = jest.mocked(useSearchOffersQuery)
jest.mock('features/search/queries/useSearchOffersQuery/useSearchOffersQuery', () => ({
  useSearchOffersQuery: jest.fn(),
}))

const defaultSearchFilters: FetchSearchResultsArgs = {
  parameters: { page: 0, ...mockSearchState },
  buildLocationParameterParams: {
    userLocation: null,
    selectedLocationMode: LocationMode.EVERYWHERE,
    aroundMeRadius: 'all',
    aroundPlaceRadius: 'all',
    geolocPosition: undefined,
  },
  isUserUnderage: false,
  disabilitiesProperties: defaultDisabilitiesProperties,
}

const renderOffersList = () =>
  render(reactQueryProviderHOC(<OffersList searchFilters={defaultSearchFilters} />))

describe('<OffersList />', () => {
  beforeEach(() => {
    setFeatureFlags()
    mockUseSearch.mockReturnValue({
      searchState: mockSearchState,
      dispatch: jest.fn(),
      resetSearch: jest.fn(),
      isFocusOnSuggestions: false,
      showSuggestions: jest.fn(),
      hideSuggestions: jest.fn(),
    })
    mockUsePreviousRouteName.mockReturnValue(SearchView.Landing)
    mockUseAccessibilityFiltersContext.mockReturnValue({
      disabilities: defaultDisabilitiesProperties,
      setDisabilities: jest.fn(),
    })
    mockUseSearchOffersQuery.mockReturnValue(
      defaultQueryResult as unknown as ReturnType<typeof useSearchOffersQuery>
    )
  })

  it('should render each loaded offer as an item of the offers list', () => {
    renderOffersList()

    const offersList = screen.getByRole('list')

    expect(within(offersList).getAllByRole('listitem')).toHaveLength(
      defaultOffersResponse.offers.length
    )
  })

  it('should render the list header outside of the offers list', () => {
    renderOffersList()

    expect(screen.getByText('Les offres')).toBeInTheDocument()
    expect(within(screen.getByRole('list')).queryByText('Les offres')).not.toBeInTheDocument()
  })
})
