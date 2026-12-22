import React from 'react'
import { v4 as uuidv4 } from 'uuid'

import { initialSearchState } from 'features/search/context/reducer'
import { mockAlgoliaVenues } from 'features/search/fixtures/mockAlgoliaVenues'
import { convertAlgoliaVenue2AlgoliaVenueOfferListItem } from 'features/search/helpers/searchList/getReconciledVenues'
import { VenuePlaylist } from 'features/search/pages/SearchResults/components/SearchPlaylists/VenuesPlaylist'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { PLACEHOLDER_DATA } from 'libs/subcategories/placeholderData'
import { render, screen } from 'tests/utils/web'

const searchId = uuidv4()
const mockUseSearch = jest.fn(() => ({
  searchState: { ...initialSearchState, searchId },
}))
jest.mock('features/search/context/SearchWrapper', () => ({
  useSearch: () => mockUseSearch(),
}))

jest.mock('@shopify/flash-list', () => {
  return {
    ...jest.requireActual('@shopify/flash-list'),
    FlashList: jest.requireActual('react-native').FlatList,
  }
})

jest.mock('react-native-safe-area-context', () => ({
  ...(jest.requireActual('react-native-safe-area-context') as Record<string, unknown>),
  useSafeAreaInsets: () => ({ bottom: 16, right: 16, left: 16, top: 16 }),
}))

const mockData = PLACEHOLDER_DATA
jest.mock('queries/subcategories/useSubcategoriesQuery', () => ({
  useSubcategoriesQuery: () => ({
    data: mockData,
  }),
}))

describe('<VenuePlaylist />', () => {
  describe('When wipVenueMap feature flag activated', () => {
    beforeEach(() => {
      jest.spyOn(console, 'warn').mockImplementation()
      setFeatureFlags([RemoteStoreFeatureFlags.WIP_VENUE_MAP])
    })

    it('should not display Voir sur la carte button when current view is ThematicSearch', () => {
      render(
        <VenuePlaylist
          venuePlaylistTitle="Test Playlist"
          venues={mockAlgoliaVenues.map(convertAlgoliaVenue2AlgoliaVenueOfferListItem)}
          currentView="ThematicSearch"
        />
      )

      expect(screen.queryByText('Voir sur la carte')).toBeNull()
    })
  })

  it('should render the playlist title as a level 2 heading', () => {
    render(
      <VenuePlaylist
        venuePlaylistTitle="Les cinémas"
        venues={mockAlgoliaVenues.map(convertAlgoliaVenue2AlgoliaVenueOfferListItem)}
        currentView="ThematicSearch"
      />
    )

    expect(screen.getByRole('heading', { level: 2, name: 'Les cinémas' })).toBeInTheDocument()
  })
})
