import type { DefinedUseQueryResult } from '@tanstack/react-query'
import React from 'react'

import { defaultDisabilitiesProperties } from 'features/accessibility/context/AccessibilityFiltersWrapper'
import { initialSearchState } from 'features/search/context/reducer'
import { SearchWrapper } from 'features/search/context/SearchWrapper'
import { ArtistsList } from 'features/search/pages/SearchResults/v2/components/SearchLists/ArtistsList'
import { selectSearchArtistsWithQueryID } from 'features/search/queries/useSearchArtists/selectors/selectSearchArtistsWithQueryID'
import { useSearchArtistsQuery } from 'features/search/queries/useSearchArtists/useSearchArtistsQuery'
import { FetchSearchResultsArgs } from 'features/search/types'
import { logClickOnArtist } from 'libs/algolia/analytics/logClickOnArtist'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { LocationMode } from 'libs/location/types'
import { defaultLocationState, useLocationV2 } from 'libs/locationV2/location.store'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent } from 'tests/utils'

jest.mock('libs/firebase/analytics/analytics')
jest.mock('libs/algolia/analytics/logClickOnArtist')
jest.mock('libs/algolia/fetchAlgolia/clients')
jest.mock('features/search/queries/useSearchArtists/useSearchArtistsQuery')
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}))
jest.mock('@shopify/flash-list', () => ({
  ...jest.requireActual('@shopify/flash-list'),
  FlashList: jest.requireActual('react-native').FlatList,
}))
const mockLogClickOnArtist = jest.mocked(logClickOnArtist)
const mockUseSearchArtistsQuery = jest.mocked(useSearchArtistsQuery)
const user = userEvent.setup()

type SearchArtistsData = ReturnType<typeof selectSearchArtistsWithQueryID>

const searchFilters: FetchSearchResultsArgs = {
  parameters: { page: 0, ...initialSearchState },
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

describe('<ArtistsList />', () => {
  beforeEach(() => {
    setFeatureFlags()
    useLocationV2.setState(defaultLocationState)
    mockUseSearchArtistsQuery.mockReturnValue({
      data: {
        artists: [
          { id: 'artist-before', name: 'Artist Before', image: 'image.jpg', description: '' },
          {
            id: 'ffff111b-43d0-4510-819f-387a30d4e29a',
            name: 'Susan Buck Morss',
            image: 'image.jpg',
            description: '',
          },
        ],
        queryID: 'artists-query-id',
      },
    } as DefinedUseQueryResult<SearchArtistsData, Error>)
  })

  it('should call logClickOnArtist with the clicked artist position and queryID', async () => {
    render(
      reactQueryProviderHOC(
        <SearchWrapper>
          <ArtistsList searchFilters={searchFilters} />
        </SearchWrapper>
      )
    )

    await user.press(await screen.findByLabelText('Susan Buck Morss'))

    expect(mockLogClickOnArtist).toHaveBeenCalledWith({
      objectID: 'ffff111b-43d0-4510-819f-387a30d4e29a',
      position: 1,
      queryID: 'artists-query-id',
    })
  })
})
