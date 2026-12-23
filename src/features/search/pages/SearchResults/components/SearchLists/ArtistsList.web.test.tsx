import type { DefinedUseQueryResult } from '@tanstack/react-query'
import React from 'react'

import { defaultDisabilitiesProperties } from 'features/accessibility/context/AccessibilityFiltersWrapper'
import { initialSearchState } from 'features/search/context/reducer'
import { SearchWrapper } from 'features/search/context/SearchWrapper'
import { ArtistsList } from 'features/search/pages/SearchResults/components/SearchLists/ArtistsList'
import { selectSearchArtistsWithQueryID } from 'features/search/queries/useSearchArtists/selectors/selectSearchArtistsWithQueryID'
import { useSearchArtistsQuery } from 'features/search/queries/useSearchArtists/useSearchArtistsQuery'
import { FetchSearchResultsArgs } from 'features/search/types'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { LocationMode } from 'libs/location/types'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, within } from 'tests/utils/web'

jest.mock('libs/firebase/analytics/analytics')
jest.mock('libs/algolia/fetchAlgolia/clients')
jest.mock('features/search/queries/useSearchArtists/useSearchArtistsQuery')
const mockUseSearchArtistsQuery = jest.mocked(useSearchArtistsQuery)

type SearchArtistsData = ReturnType<typeof selectSearchArtistsWithQueryID>

const artists = [
  { id: 'artist-1', name: 'Artist One', image: 'image.jpg', description: '' },
  { id: 'artist-2', name: 'Artist Two', image: 'image.jpg', description: '' },
]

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

const renderArtistsList = () =>
  render(
    reactQueryProviderHOC(
      <SearchWrapper>
        <ArtistsList searchFilters={searchFilters} />
      </SearchWrapper>
    )
  )

describe('<ArtistsList />', () => {
  beforeEach(() => {
    setFeatureFlags()
    mockUseSearchArtistsQuery.mockReturnValue({
      data: { artists, queryID: 'artists-query-id' },
    } as DefinedUseQueryResult<SearchArtistsData, Error>)
  })

  it('should render each artist as an item of the artists list', () => {
    renderArtistsList()

    const artistsList = screen.getByRole('list')

    expect(within(artistsList).getAllByRole('listitem')).toHaveLength(artists.length)
  })

  it('should render the list header outside of the artists list', () => {
    renderArtistsList()

    expect(screen.getByText('Les artistes')).toBeInTheDocument()
    expect(within(screen.getByRole('list')).queryByText('Les artistes')).not.toBeInTheDocument()
  })
})
