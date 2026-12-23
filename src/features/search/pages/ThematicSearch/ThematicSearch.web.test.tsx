import userEvent from '@testing-library/user-event'
import React from 'react'

import { useIsFocused, useRoute } from '__mocks__/@react-navigation/native'
import {
  SearchGroupNameEnumv2,
  SubcategoriesResponseModelv2,
  TopArtistsPlaylistResponse,
} from 'api/gen'
import { contentfulGtlPlaylistSnap } from 'features/gtlPlaylist/fixtures/contentfulGtlPlaylistSnap'
import { MainLandmark } from 'features/navigation/navigators/MainLandmark'
import { initialSearchState } from 'features/search/context/reducer'
import * as useSearch from 'features/search/context/SearchWrapper'
import { ThematicSearch } from 'features/search/pages/ThematicSearch/ThematicSearch'
import { useSearchOffersQuery } from 'features/search/queries/useSearchOffersQuery/useSearchOffersQuery'
import { useSearchVenuesQuery } from 'features/search/queries/useSearchVenuesQuery/useSearchVenuesQuery'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { CONTENTFUL_BASE_URL } from 'libs/contentful/constants'
import { homepageEntriesAPIResponse } from 'libs/contentful/fixtures/homepageEntriesAPIResponse'
import { env } from 'libs/environment/env'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { defaultLocationState, useLocation } from 'libs/location/location.store'
import * as useNetInfoContextDefault from 'libs/network/NetInfoWrapper'
import { PLACEHOLDER_DATA } from 'libs/subcategories/placeholderData'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, checkAccessibilityFor, render, screen } from 'tests/utils/web'

jest.mock('libs/firebase/analytics/analytics')

jest.mock('ui/theme/customFocusOutline/customFocusOutline')

const mockDispatch = jest.fn()

let mockIsFocusOnSuggestions = false

jest.spyOn(useSearch, 'useSearch').mockImplementation(() => ({
  searchState: initialSearchState,
  dispatch: mockDispatch,
  resetSearch: jest.fn(),
  isFocusOnSuggestions: mockIsFocusOnSuggestions,
  showSuggestions: () => {
    mockIsFocusOnSuggestions = true
  },
  hideSuggestions: () => {
    mockIsFocusOnSuggestions = false
  },
}))
const mockUseNetInfoContext = jest.spyOn(useNetInfoContextDefault, 'useNetInfoContext') as jest.Mock

const defaultVenuesQueryResult = {
  data: { venues: [], venuesUserData: undefined, venueNotOpenToPublic: [] },
  isLoading: false,
} as unknown as ReturnType<typeof useSearchVenuesQuery>
const mockUseSearchVenuesQuery = jest.mocked(useSearchVenuesQuery)
jest.mock('features/search/queries/useSearchVenuesQuery/useSearchVenuesQuery', () => ({
  useSearchVenuesQuery: jest.fn(),
}))

const defaultOffersResponse = {
  offers: [],
  nbHits: 0,
  duplicatedOffers: [],
  offerVenues: [],
  lastPage: undefined,
  userData: null,
}
const defaultOffersQueryResult = {
  data: defaultOffersResponse,
  isLoading: false,
} as unknown as ReturnType<typeof useSearchOffersQuery>
const mockUseSearchOffersQuery = jest.mocked(useSearchOffersQuery)
jest.mock('features/search/queries/useSearchOffersQuery/useSearchOffersQuery', () => ({
  useSearchOffersQuery: jest.fn(),
}))

describe('<ThematicSearch/>', () => {
  beforeEach(() => {
    mockIsFocusOnSuggestions = false
    useIsFocused.mockReturnValue(true)
    useLocation.setState(defaultLocationState)
    mockServer.universalGet(
      `https://firebase.googleapis.com/v1alpha/projects/-/apps/${env.FIREBASE_APPID}/webConfig`,
      {}
    )
    mockServer.universalGet(
      'https://cdn.contentful.com/spaces/contentfulSpaceId/environments/environment/entries',
      contentfulGtlPlaylistSnap
    )
    mockServer.getApi<SubcategoriesResponseModelv2>('/v1/subcategories/v2', PLACEHOLDER_DATA)
    MockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.MUSIQUE] })
    mockUseSearchVenuesQuery.mockReturnValue(defaultVenuesQueryResult)
    mockUseSearchOffersQuery.mockReturnValue(defaultOffersQueryResult)
    mockServer.getApi<TopArtistsPlaylistResponse>(
      'v1/recommendation/top_artists_playlist/MUSIQUE?',
      {}
    )
  })

  it('should render', async () => {
    render(reactQueryProviderHOC(<ThematicSearch />))

    await screen.findByText('Musique')

    expect(screen).toMatchSnapshot()
  })

  it('should query the route category on direct access and after regaining focus', async () => {
    const { rerender } = render(reactQueryProviderHOC(<ThematicSearch />))
    await screen.findByText('Musique')

    mockScreenFocus(false)
    rerender(reactQueryProviderHOC(<ThematicSearch />))
    mockScreenFocus(true)
    rerender(reactQueryProviderHOC(<ThematicSearch />))
    await act(async () => {})

    for (const [searchFilters] of mockUseSearchVenuesQuery.mock.calls) {
      expect(searchFilters).toEqual(
        expect.objectContaining({
          parameters: {
            page: 0,
            ...initialSearchState,
            offerCategories: [SearchGroupNameEnumv2.MUSIQUE],
          },
        })
      )
    }
  })

  it('should dispatch action with offerCategories when params change', async () => {
    render(reactQueryProviderHOC(<ThematicSearch />))

    await screen.findByText('Musique')

    await act(async () => {})

    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'SET_OFFER_CATEGORIES',
      payload: [SearchGroupNameEnumv2.MUSIQUE],
    })
  })

  it('should not dispatch offerCategories when screen is not focused', async () => {
    useIsFocused.mockReturnValueOnce(false)

    render(reactQueryProviderHOC(<ThematicSearch />))

    await screen.findByText('Musique')

    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it('should focus the "Tout parcourir" block when leaving the suggestions with "Revenir en arrière"', async () => {
    mockIsFocusOnSuggestions = true
    const { rerender } = render(reactQueryProviderHOC(<ThematicSearch />))

    await userEvent.click(await screen.findByRole('button', { name: 'Revenir en arrière' }))
    rerender(reactQueryProviderHOC(<ThematicSearch />))

    const subcategoriesBlock = (await screen.findByText('Tout parcourir')).closest(
      '[tabindex="-1"]'
    )

    expect(subcategoriesBlock).toHaveFocus()
  })

  it('should not have basic accessibility issues', async () => {
    mockUseNetInfoContext.mockReturnValueOnce({ isConnected: true })

    const { container } = await renderThematicSearch()

    await screen.findByText('Musique')

    const results = await checkAccessibilityFor(container)

    expect(results).toHaveNoViolations()
  })

  it('should not have basic accessibility issues when offline', async () => {
    mockUseNetInfoContext.mockReturnValueOnce({ isConnected: false })

    const { container } = await renderThematicSearch()

    await screen.findByText('Musique')

    const results = await checkAccessibilityFor(container)

    expect(results).toHaveNoViolations()
  })
})

describe('<ThematicSearch /> with a Contentful home', () => {
  const originalContentfulEnvironment = env.CONTENTFUL_ENVIRONMENT

  beforeEach(() => {
    mockIsFocusOnSuggestions = false
    env.CONTENTFUL_ENVIRONMENT = 'master'
    setFeatureFlags([RemoteStoreFeatureFlags.WIP_NEW_THEMATIC_SEARCH])
    useIsFocused.mockReturnValue(true)
    // a previous test may leave an unconsumed mockReturnValueOnce (offline)
    mockUseNetInfoContext.mockReset()
    mockUseNetInfoContext.mockReturnValue({ isConnected: true })
    mockServer.universalGet(`${CONTENTFUL_BASE_URL}/entries?sys.id=3g0blWv0UfxJC2XQ2KSkcG`, {
      responseOptions: {
        data: {
          ...homepageEntriesAPIResponse,
          items: homepageEntriesAPIResponse.items.slice(1, 2),
        },
      },
    })
    mockServer.getApi<SubcategoriesResponseModelv2>('/v1/subcategories/v2', PLACEHOLDER_DATA)
    MockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.SPECTACLES] })
  })

  afterEach(() => {
    env.CONTENTFUL_ENVIRONMENT = originalContentfulEnvironment
    mockUseNetInfoContext.mockReturnValue({ isConnected: true })
  })

  it('should render a single main landmark inside the Search tab', async () => {
    render(
      reactQueryProviderHOC(
        <MainLandmark accessibilityRole={AccessibilityRole.MAIN}>
          <ThematicSearch />
        </MainLandmark>
      )
    )

    await screen.findByText(CONTENTFUL_HEADER_SUBTITLE)

    expect(screen.getAllByRole('main')).toHaveLength(1)
  })

  it('should not have basic accessibility issues inside the Search tab', async () => {
    const { container } = render(
      reactQueryProviderHOC(
        <MainLandmark accessibilityRole={AccessibilityRole.MAIN}>
          <ThematicSearch />
        </MainLandmark>
      )
    )

    await screen.findByText(CONTENTFUL_HEADER_SUBTITLE)

    const results = await checkAccessibilityFor(container)

    expect(results).toHaveNoViolations()
  })

  it('should make the page unreachable while searching and focus the search button back once closed', async () => {
    render(reactQueryProviderHOC(<ThematicSearch />))
    const searchButton = await screen.findByRole('button', {
      name: 'Rechercher dans cette catégorie',
    })

    await userEvent.click(searchButton)

    expect(await screen.findByTestId('searchInput')).toBeInTheDocument()
    expect(searchButton.closest('[inert]')).not.toBeNull()

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByTestId('searchInput')).not.toBeInTheDocument()
    expect(searchButton.closest('[inert]')).toBeNull()
    expect(searchButton).toHaveFocus()
  })

  it('should focus the search button back when tabbing out of an empty search', async () => {
    render(reactQueryProviderHOC(<ThematicSearch />))
    const searchButton = await screen.findByRole('button', {
      name: 'Rechercher dans cette catégorie',
    })
    await userEvent.click(searchButton)
    await userEvent.click(await screen.findByTestId('searchInput'))

    await userEvent.tab()

    expect(screen.queryByTestId('searchInput')).not.toBeInTheDocument()
    expect(searchButton).toHaveFocus()
  })
})

const CONTENTFUL_HEADER_SUBTITLE =
  'Unsoustitretroplongquidépassebeaucoupbeaucoupbeaucoupbeaucoupbeaucoupbeaucoup'

const renderThematicSearch = () =>
  act(() => {
    return render(reactQueryProviderHOC(<ThematicSearch />))
  })

const MockOfferCategoriesParams = (offerCategoriesParams: {
  offerCategories: SearchGroupNameEnumv2[]
}) => {
  useRoute.mockImplementation(() => ({
    params: offerCategoriesParams,
    name: 'ThematicSearch',
  }))
}

function mockScreenFocus(isFocused: boolean) {
  useIsFocused.mockReturnValue(isFocused)
}
