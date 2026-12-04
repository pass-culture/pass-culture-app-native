import type { DefinedUseQueryResult } from '@tanstack/react-query'
import React from 'react'

import { defaultDisabilitiesProperties } from 'features/accessibility/context/AccessibilityFiltersWrapper'
import { initialSearchState } from 'features/search/context/reducer'
import { SearchWrapper } from 'features/search/context/SearchWrapper'
import { ArtistsPlaylist } from 'features/search/pages/SearchResults/v2/components/SearchPlaylists/ArtistsPlaylist'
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
jest.mock('features/search/queries/useSearchArtists/useSearchArtistsQuery')

const mockUseSearchArtistsQuery = jest.mocked(useSearchArtistsQuery)
const mockLogClickOnArtist = jest.mocked(logClickOnArtist)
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

describe('<ArtistsPlaylist />', () => {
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
          <ArtistsPlaylist searchId="search-id" searchFilters={searchFilters} />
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
