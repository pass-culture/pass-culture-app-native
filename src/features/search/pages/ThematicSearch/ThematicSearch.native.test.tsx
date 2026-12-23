import { UseQueryResult } from '@tanstack/react-query'
import React from 'react'

import { popTo, navigate, useIsFocused, useRoute } from '__mocks__/@react-navigation/native'
import { SearchGroupNameEnumv2 } from 'api/gen'
import { defaultDisabilitiesProperties } from 'features/accessibility/context/AccessibilityFiltersWrapper'
import { mockArtist, mockArtists } from 'features/artist/fixtures/mockArtist'
import { gtlPlaylistAlgoliaSnapshot } from 'features/gtlPlaylist/fixtures/gtlPlaylistAlgoliaSnapshot'
import * as useGTLPlaylists from 'features/gtlPlaylist/queries/useGTLPlaylistsQuery'
import { GtlPlaylistData } from 'features/gtlPlaylist/types'
import { SearchStackParamList } from 'features/navigation/navigators/SearchStackNavigator/types'
import { initialSearchState } from 'features/search/context/reducer'
import { ISearchContext } from 'features/search/context/SearchWrapper'
import { ThematicSearch } from 'features/search/pages/ThematicSearch/ThematicSearch'
import { useSearchOffersQuery } from 'features/search/queries/useSearchOffersQuery/useSearchOffersQuery'
import { useSearchVenuesQuery } from 'features/search/queries/useSearchVenuesQuery/useSearchVenuesQuery'
import { useTopArtistsPlaylistQuery } from 'features/search/queries/useTopArtistsPlaylistQuery/useTopArtistsPlaylistQuery'
import { BooksNativeCategoriesEnum, SearchState, SearchView } from 'features/search/types'
import { Adjust } from 'libs/adjust/adjust'
import { adjustActions } from 'libs/adjust/store/adjustStore'
import { analytics } from 'libs/analytics/provider'
import { CONTENTFUL_BASE_URL } from 'libs/contentful/constants'
import { homepageEntriesAPIResponse } from 'libs/contentful/fixtures/homepageEntriesAPIResponse'
import { env } from 'libs/environment/env'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { defaultLocationState, useLocation } from 'libs/location/location.store'
import { LocationMode } from 'libs/location/types'
import * as useNetInfoContextDefault from 'libs/network/NetInfoWrapper'
import { QueryKeys } from 'libs/queryKeys'
import { PLACEHOLDER_DATA } from 'libs/subcategories/placeholderData'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, render, screen, userEvent, waitFor } from 'tests/utils'

jest.mock('libs/firebase/analytics/analytics')
jest.mock('libs/adjust/adjust')

const mockUseRemoteConfigQuery = jest.fn(() => ({
  data: { displayNewSearchHeader: false },
}))
jest.mock('libs/firebase/remoteConfig/queries/useRemoteConfigQuery', () => ({
  useRemoteConfigQuery: () => mockUseRemoteConfigQuery(),
}))

jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})

const defaultResponse: UseQueryResult<GtlPlaylistData[], Error> = {
  data: gtlPlaylistAlgoliaSnapshot,
  isLoading: false,
  error: null,
  isSuccess: true,
  isError: false,
  refetch: jest.fn(),
  status: 'success',
  failureCount: 0,
  isFetched: true,
  isFetchedAfterMount: true,
  isFetching: false,
  isPending: false,
  isEnabled: false,
  isInitialLoading: false,
  isLoadingError: false,
  isPlaceholderData: false,
  isRefetchError: false,
  isStale: false,
  dataUpdatedAt: Date.now(),
  errorUpdatedAt: 0,
  errorUpdateCount: 0,
  isRefetching: false,
  failureReason: new Error(),
  isPaused: false,
  fetchStatus: 'fetching',
  promise: Promise.resolve(gtlPlaylistAlgoliaSnapshot),
}

const mockUseGtlPlaylist = jest
  .spyOn(useGTLPlaylists, 'useGTLPlaylistsQuery')
  .mockReturnValue(defaultResponse)
const mockSearchState = {
  ...initialSearchState,
}
const mockDispatch = jest.fn()
const mockShowSuggestions = jest.fn()
const mockHideSuggestions = jest.fn()
const mockIsFocusOnSuggestions = false

const defaultUseSearch = {
  searchState: mockSearchState,
  dispatch: mockDispatch,
  showSuggestions: mockShowSuggestions,
  hideSuggestions: mockHideSuggestions,
  isFocusOnSuggestions: mockIsFocusOnSuggestions,
}
const mockedUseSearch: jest.Mock<Partial<ISearchContext>> = jest.fn(() => defaultUseSearch)
jest.mock('features/search/context/SearchWrapper', () => ({
  useSearch: () => mockedUseSearch(),
}))

const defaultVenuesQueryResult = {
  data: { venues: [], venuesUserData: undefined, venueNotOpenToPublic: [] },
  isLoading: false,
} as unknown as ReturnType<typeof useSearchVenuesQuery>
const mockUseSearchVenuesQuery = jest.mocked(useSearchVenuesQuery)
jest.mock('features/search/queries/useSearchVenuesQuery/useSearchVenuesQuery', () => ({
  useSearchVenuesQuery: jest.fn(),
}))

const defaultOffersQueryResult = {
  data: 0,
  isLoading: false,
} as unknown as ReturnType<typeof useSearchOffersQuery>
const mockUseSearchOffersQuery = jest.mocked(useSearchOffersQuery)
jest.mock('features/search/queries/useSearchOffersQuery/useSearchOffersQuery', () => ({
  useSearchOffersQuery: jest.fn(),
}))

const mockData = PLACEHOLDER_DATA
jest.mock('queries/subcategories/useSubcategoriesQuery', () => ({
  useSubcategoriesQuery: () => ({
    data: mockData,
  }),
}))

jest.mock('features/search/queries/useTopArtistsPlaylistQuery/useTopArtistsPlaylistQuery')
const mockUseTopArtistsPlaylistQuery = useTopArtistsPlaylistQuery as jest.Mock

const user = userEvent.setup()

describe('<ThematicSearch/>', () => {
  jest.useFakeTimers()

  beforeEach(() => {
    setFeatureFlags()
    useLocation.setState(defaultLocationState)
    useIsFocused.mockReturnValue(true)
    mockedUseSearch.mockReturnValue(defaultUseSearch)
    mockUseSearchVenuesQuery.mockReturnValue(defaultVenuesQueryResult)
    mockUseSearchOffersQuery.mockReturnValue(defaultOffersQueryResult)
    mockUseTopArtistsPlaylistQuery.mockReturnValue({ data: { artists: [] } })
  })

  describe('book offerCategory', () => {
    beforeEach(() => {
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.LIVRES] })
      mockUseSearchVenuesQuery.mockReturnValue(defaultVenuesQueryResult)
      mockedUseSearch.mockReturnValue({
        ...defaultUseSearch,
        searchState: { ...mockSearchState, offerCategories: [SearchGroupNameEnumv2.LIVRES] },
      })
    })

    it('should render <ThematicSearch />', async () => {
      render(reactQueryProviderHOC(<ThematicSearch />))

      await screen.findByText('Romans et littérature')

      expect(screen).toMatchSnapshot()
    })

    it('should render skeleton when playlists are loading', async () => {
      mockUseGtlPlaylist.mockReturnValueOnce({
        data: [],
        isLoading: true,
      } as unknown as UseQueryResult<GtlPlaylistData[], Error>)

      render(reactQueryProviderHOC(<ThematicSearch />))

      await screen.findByText('Livres')

      expect(screen.getByTestId('ThematicSearchSkeleton')).toBeOnTheScreen()
    })

    describe('Search bar', () => {
      it('should navigate to search results with the corresponding parameters', async () => {
        const QUERY = 'Harry'
        render(reactQueryProviderHOC(<ThematicSearch />))
        const searchInput = screen.getByTestId('searchInput')
        await user.type(searchInput, QUERY, { submitEditing: true })
        await screen.findByText('Romans et littérature')

        expect(popTo).toHaveBeenCalledWith(
          'TabNavigator',
          expect.objectContaining({
            screen: 'SearchStackNavigator',
            params: expect.objectContaining({
              params: expect.objectContaining({
                offerCategories: ['LIVRES'],
                query: QUERY,
              }),
            }),
          })
        )
      })
    })

    describe('Subcategory buttons', () => {
      it('should not display the "Tout parcourir" block but still display playlists when the category feature flag is activated', async () => {
        setFeatureFlags([RemoteStoreFeatureFlags.WIP_SUBCATEGORY_BLOCKS_HIDDEN_LIVRES])
        render(reactQueryProviderHOC(<ThematicSearch />))

        expect(await screen.findByLabelText('GTL playlist')).toBeOnTheScreen()
        expect(screen.queryByText('Tout parcourir')).not.toBeOnTheScreen()
        expect(screen.queryByText('Romans et littérature')).not.toBeOnTheScreen()
        expect(screen.queryByTestId('subcategoryButtonListContainer')).not.toBeOnTheScreen()
      })

      it('should navigate to search results with correct data', async () => {
        render(reactQueryProviderHOC(<ThematicSearch />))
        const subcategoryButton = await screen.findByText('Romans et littérature')
        await user.press(subcategoryButton)

        expect(navigate).toHaveBeenCalledWith('TabNavigator', {
          screen: 'SearchStackNavigator',
          params: {
            screen: 'SearchResults',
            params: expect.objectContaining({
              offerCategories: [SearchGroupNameEnumv2.LIVRES],
              offerNativeCategories: ['ROMANS_ET_LITTERATURE'],
            }),
          },
        })
      })
    })

    describe('gtl playlists', () => {
      it('should render gtl playlists when offerCategory is `LIVRES`', async () => {
        render(reactQueryProviderHOC(<ThematicSearch />))
        await screen.findByText('Romans et littérature')

        expect(await screen.findByLabelText('GTL playlist')).toBeOnTheScreen()
      })

      it('should call useGTLPlaylists with env.ALGOLIA_OFFERS_INDEX_NAME_B if FF ENABLE_REPLICA_ALGOLIA_INDEX is on', async () => {
        setFeatureFlags([RemoteStoreFeatureFlags.ENABLE_REPLICA_ALGOLIA_INDEX])
        render(reactQueryProviderHOC(<ThematicSearch />))
        await screen.findByText('Romans et littérature')

        expect(mockUseGtlPlaylist).toHaveBeenCalledWith({
          adaptPlaylistParameters: expect.any(Function),
          queryKey: QueryKeys.THEMATIC_SEARCH_BOOKS_GTL_PLAYLISTS,
          isUserUnderage: false,
          searchIndex: env.ALGOLIA_OFFERS_INDEX_NAME_B,
          searchGroupLabel: 'Livres',
          selectedLocationMode: 'EVERYWHERE',
          transformHits: expect.any(Function),
          userLocation: null,
        })
      })
    })
  })

  describe('PerformSearch log', () => {
    beforeEach(() => {
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.LIVRES] })
    })

    it('should log PerformSearch when offers query execution ends', async () => {
      mockUseSearchOffersQuery.mockReturnValueOnce({
        ...defaultOffersQueryResult,
        isLoading: true,
      } as unknown as ReturnType<typeof useSearchOffersQuery>)
      const { rerender } = render(reactQueryProviderHOC(<ThematicSearch />))

      rerender(reactQueryProviderHOC(<ThematicSearch />))
      await screen.findByText('Livres')

      expect(analytics.logPerformSearch).toHaveBeenCalledWith(
        { ...mockSearchState, offerCategories: [SearchGroupNameEnumv2.LIVRES] },
        defaultDisabilitiesProperties,
        0,
        SearchView.Thematic
      )
    })

    it('should log PerformSearch with the number of hits returned by the offers query', async () => {
      mockUseSearchOffersQuery
        .mockReturnValueOnce({
          ...defaultOffersQueryResult,
          isLoading: true,
        } as unknown as ReturnType<typeof useSearchOffersQuery>)
        .mockReturnValueOnce({
          ...defaultOffersQueryResult,
          data: 12,
        } as unknown as ReturnType<typeof useSearchOffersQuery>)
      const { rerender } = render(reactQueryProviderHOC(<ThematicSearch />))

      rerender(reactQueryProviderHOC(<ThematicSearch />))
      await screen.findByText('Livres')

      expect(analytics.logPerformSearch).toHaveBeenCalledWith(
        { ...mockSearchState, offerCategories: [SearchGroupNameEnumv2.LIVRES] },
        defaultDisabilitiesProperties,
        12,
        SearchView.Thematic
      )
    })

    it('should log PerformSearch only one time when there is offers query execution and several re-render', async () => {
      mockUseSearchOffersQuery.mockReturnValueOnce({
        ...defaultOffersQueryResult,
        isLoading: true,
      } as unknown as ReturnType<typeof useSearchOffersQuery>)
      const { rerender } = render(reactQueryProviderHOC(<ThematicSearch />))

      rerender(reactQueryProviderHOC(<ThematicSearch />))
      rerender(reactQueryProviderHOC(<ThematicSearch />))
      await screen.findByText('Livres')

      expect(analytics.logPerformSearch).toHaveBeenCalledTimes(1)
    })

    it('should not log PerformSearch when there is no offers query execution', async () => {
      render(reactQueryProviderHOC(<ThematicSearch />))
      await screen.findByText('Livres')

      expect(analytics.logPerformSearch).not.toHaveBeenCalled()
    })
  })

  describe('gtl playlists', () => {
    it('should not render gtl playlists when offerCategory is not `LIVRES`', async () => {
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.CONCERTS_FESTIVALS] })
      render(reactQueryProviderHOC(<ThematicSearch />))
      await screen.findByText('Festivals')

      expect(screen.queryByLabelText('GTL playlist')).not.toBeOnTheScreen()
    })
  })

  describe('contentful playlists', () => {
    const originalContentfulEnvironment = env.CONTENTFUL_ENVIRONMENT
    const CONTENTFUL_HEADER_SUBTITLE =
      'Unsoustitretroplongquidépassebeaucoupbeaucoupbeaucoupbeaucoupbeaucoupbeaucoup'

    jest
      .spyOn(useNetInfoContextDefault, 'useNetInfoContext')
      .mockReturnValue({ isConnected: true } as ReturnType<
        typeof useNetInfoContextDefault.useNetInfoContext
      >)

    const mockContentfulHome = (homeId: string) =>
      mockServer.universalGet(`${CONTENTFUL_BASE_URL}/entries?sys.id=${homeId}`, {
        responseOptions: {
          data: {
            ...homepageEntriesAPIResponse,
            items: homepageEntriesAPIResponse.items.slice(1, 2),
          },
        },
      })

    beforeEach(() => {
      env.CONTENTFUL_ENVIRONMENT = 'master'
      setFeatureFlags([RemoteStoreFeatureFlags.WIP_NEW_THEMATIC_SEARCH])
    })

    afterEach(() => {
      env.CONTENTFUL_ENVIRONMENT = originalContentfulEnvironment
    })

    it.each([
      [SearchGroupNameEnumv2.SPECTACLES, '3g0blWv0UfxJC2XQ2KSkcG'],
      [SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES, '60KiOCRejS0ge5QfALB7wH'],
      [SearchGroupNameEnumv2.ARTS_LOISIRS_CREATIFS, '2oJB7P984lwH2sFjjMCcp8'],
    ])('should render the contentful home of `%s`', async (category, homeId) => {
      mockContentfulHome(homeId)
      mockOfferCategoriesParams({ offerCategories: [category] })
      render(reactQueryProviderHOC(<ThematicSearch />))

      expect(await screen.findByText(CONTENTFUL_HEADER_SUBTITLE)).toBeOnTheScreen()
    })

    it('should use the home of the current Contentful environment', async () => {
      env.CONTENTFUL_ENVIRONMENT = 'testing'
      mockContentfulHome('3S4UGnN2tfPIV1ANpdUYs6')
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.SPECTACLES] })
      render(reactQueryProviderHOC(<ThematicSearch />))

      expect(await screen.findByText(CONTENTFUL_HEADER_SUBTITLE)).toBeOnTheScreen()
    })

    it('should not run the search queries nor render the search header', async () => {
      mockUseSearchOffersQuery.mockClear()
      mockContentfulHome('3g0blWv0UfxJC2XQ2KSkcG')
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.SPECTACLES] })
      render(reactQueryProviderHOC(<ThematicSearch />))

      await screen.findByText(CONTENTFUL_HEADER_SUBTITLE)

      expect(mockUseSearchOffersQuery).not.toHaveBeenCalled()
      expect(screen.queryByTestId('searchInput')).not.toBeOnTheScreen()
    })

    it('should display the suggestions when pressing the search button', async () => {
      mockContentfulHome('3g0blWv0UfxJC2XQ2KSkcG')
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.SPECTACLES] })
      render(reactQueryProviderHOC(<ThematicSearch />))

      await user.press(await screen.findByLabelText('Rechercher dans cette catégorie'))

      expect(mockShowSuggestions).toHaveBeenCalledTimes(1)
    })

    describe('while searching', () => {
      let isFocusOnSuggestions = true

      beforeEach(() => {
        isFocusOnSuggestions = true
        mockedUseSearch.mockImplementation(() => ({ ...defaultUseSearch, isFocusOnSuggestions }))
        mockContentfulHome('3g0blWv0UfxJC2XQ2KSkcG')
        mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.SPECTACLES] })
      })

      const openSearch = async () => {
        render(reactQueryProviderHOC(<ThematicSearch />))
        await user.press(await screen.findByLabelText('Rechercher dans cette catégorie'))
      }

      it('should display the search over the thematic content, hidden from screen readers', async () => {
        await openSearch()

        expect(await screen.findByTestId('searchInput')).toBeOnTheScreen()
        expect(
          screen.getByText(CONTENTFUL_HEADER_SUBTITLE, { includeHiddenElements: true })
        ).toBeOnTheScreen()
        expect(screen.queryByText(CONTENTFUL_HEADER_SUBTITLE)).not.toBeOnTheScreen()
        expect(screen.getAllByLabelText('Revenir en arrière')).toHaveLength(1)
      })

      it('should close the search when pressing its back button', async () => {
        await openSearch()

        await user.press(await screen.findByLabelText('Revenir en arrière'))

        expect(screen.queryByTestId('searchInput')).not.toBeOnTheScreen()
        expect(mockHideSuggestions).toHaveBeenCalledTimes(1)
        expect(screen.getByText(CONTENTFUL_HEADER_SUBTITLE)).toBeOnTheScreen()
      })

      it('should close the search when the suggestions are closed', async () => {
        await openSearch()
        await screen.findByTestId('searchInput')

        isFocusOnSuggestions = false
        screen.rerender(reactQueryProviderHOC(<ThematicSearch />))

        await waitFor(() => expect(screen.queryByTestId('searchInput')).not.toBeOnTheScreen())
      })

      it('should navigate to search results filtered on the category', async () => {
        await openSearch()

        await user.type(await screen.findByTestId('searchInput'), 'Molière', {
          submitEditing: true,
        })

        expect(popTo).toHaveBeenCalledWith(
          'TabNavigator',
          expect.objectContaining({
            params: expect.objectContaining({
              params: expect.objectContaining({
                offerCategories: [SearchGroupNameEnumv2.SPECTACLES],
                query: 'Molière',
              }),
            }),
          })
        )
      })
    })

    it('should display the location badge of the thematic home', async () => {
      mockContentfulHome('3g0blWv0UfxJC2XQ2KSkcG')
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.SPECTACLES] })
      render(reactQueryProviderHOC(<ThematicSearch />))

      await screen.findByText(CONTENTFUL_HEADER_SUBTITLE)

      expect(screen.getByLabelText(/Ouvrir la modale de localisation/)).toBeOnTheScreen()
    })

    it('should not log the spectacle vivant Adjust event, reserved to the thematic home', async () => {
      adjustActions.setIsReady(true)
      mockContentfulHome('3g0blWv0UfxJC2XQ2KSkcG')
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.SPECTACLES] })
      render(reactQueryProviderHOC(<ThematicSearch />))

      await screen.findByText(CONTENTFUL_HEADER_SUBTITLE)

      expect(Adjust.logEvent).not.toHaveBeenCalled()
    })

    it('should display the search page when the contentful home is not configured for the current environment', async () => {
      env.CONTENTFUL_ENVIRONMENT = 'unknown'
      mockOfferCategoriesParams({
        offerCategories: [SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES],
      })
      render(reactQueryProviderHOC(<ThematicSearch />))

      expect(await screen.findByTestId('searchInput')).toBeOnTheScreen()
      expect(screen.queryByText(CONTENTFUL_HEADER_SUBTITLE)).not.toBeOnTheScreen()
    })

    it('should display the search page when the new thematic search FF is off', async () => {
      setFeatureFlags()
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.SPECTACLES] })
      render(reactQueryProviderHOC(<ThematicSearch />))

      expect(await screen.findByTestId('searchInput')).toBeOnTheScreen()
      expect(screen.queryByText(CONTENTFUL_HEADER_SUBTITLE)).not.toBeOnTheScreen()
    })

    it('should display the search page of a category without contentful home', async () => {
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.CINEMA] })
      render(reactQueryProviderHOC(<ThematicSearch />))

      expect(await screen.findByText('Films à l’affiche')).toBeOnTheScreen()
    })
  })

  describe('cinema playlists', () => {
    it('should render cinema playlists when offerCategory is `CINEMA`', async () => {
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.CINEMA] })
      render(reactQueryProviderHOC(<ThematicSearch />))
      await screen.findByText('Cinéma')

      expect(await screen.findByText('Films à l’affiche')).toBeOnTheScreen()
    })

    it('should not render cinema playlists when offerCategory is not `CINEMA`', async () => {
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.CONCERTS_FESTIVALS] })
      render(reactQueryProviderHOC(<ThematicSearch />))
      await screen.findByText('Festivals')

      expect(screen.queryByText('Films à l’affiche')).not.toBeOnTheScreen()
    })
  })

  describe('films playlists', () => {
    it('should render films playlists when offerCategory is `FILMS_DOCUMENTAIRES_SERIES`', async () => {
      mockOfferCategoriesParams({
        offerCategories: [SearchGroupNameEnumv2.FILMS_DOCUMENTAIRES_SERIES],
      })
      render(reactQueryProviderHOC(<ThematicSearch />))
      await screen.findByText('Films, séries et documentaires')

      expect(await screen.findByText('DVD, Blu-Ray')).toBeOnTheScreen()
    })

    it('should not render films playlists when offerCategory is not `FILMS_DOCUMENTAIRES_SERIES`', async () => {
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.CONCERTS_FESTIVALS] })
      render(reactQueryProviderHOC(<ThematicSearch />))
      await screen.findByText('Festivals')

      expect(screen.queryByText('DVD, Blu-Ray')).not.toBeOnTheScreen()
    })
  })

  describe('music playlists', () => {
    it('should render music playlists when offerCategory is `MUSIQUE`', async () => {
      mockOfferCategoriesParams({
        offerCategories: [SearchGroupNameEnumv2.MUSIQUE],
      })
      render(reactQueryProviderHOC(<ThematicSearch />))
      await screen.findByText('Musique')

      expect(await screen.findByText('Achat & location d‘instrument')).toBeOnTheScreen()
    })

    it('should not render music playlists when offerCategory is not `MUSIQUE`', async () => {
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.LIVRES] })
      render(reactQueryProviderHOC(<ThematicSearch />))
      await screen.findByText('Livres')

      expect(screen.queryByText('Achat & location d‘instrument')).not.toBeOnTheScreen()
    })
  })

  describe('When displayNewSearchHeader is enabled', () => {
    beforeAll(() => {
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.LIVRES] })
      mockUseRemoteConfigQuery.mockReturnValue({
        data: { displayNewSearchHeader: true },
      })
    })

    afterAll(() => {
      mockUseRemoteConfigQuery.mockReturnValue({
        data: { displayNewSearchHeader: false },
      })
    })

    it('should display back arrow when displayNewSearchHeader is true', async () => {
      render(reactQueryProviderHOC(<ThematicSearch />))

      await screen.findByText('Livres')

      expect(screen.getByLabelText('Revenir en arrière')).toBeOnTheScreen()
    })

    describe('When input is focused', () => {
      beforeEach(() => {
        mockedUseSearch.mockReturnValue({ ...defaultUseSearch, isFocusOnSuggestions: true })
      })

      it('should hide header', async () => {
        const { unmount } = render(reactQueryProviderHOC(<ThematicSearch />))

        await screen.findByTestId('searchInput')
        await act(async () => {})

        expect(screen.queryByText('Livres')).not.toBeOnTheScreen()

        unmount()
      })
    })
  })

  describe('route search parameters', () => {
    it.each([SearchGroupNameEnumv2.CINEMA, SearchGroupNameEnumv2.CONCERTS_FESTIVALS])(
      'should keep %s when the shared search is reset across three focus cycles',
      async (category) => {
        mockOfferCategoriesParams({ offerCategories: [category] })
        const { rerender } = render(reactQueryProviderHOC(<ThematicSearch />))
        await act(async () => {})

        expect(mockUseSearchVenuesQuery).toHaveBeenCalledWith(
          expect.objectContaining({
            parameters: { page: 0, ...initialSearchState, offerCategories: [category] },
          }),
          expect.any(Object)
        )

        for (let cycle = 0; cycle < 3; cycle++) {
          useIsFocused.mockReturnValue(false)
          mockedUseSearch.mockReturnValue({
            ...defaultUseSearch,
            searchState: {
              ...initialSearchState,
              offerCategories: [SearchGroupNameEnumv2.LIVRES],
              offerNativeCategories: [BooksNativeCategoriesEnum.ROMANS_ET_LITTERATURE],
              query: 'roman',
            },
          })
          rerender(reactQueryProviderHOC(<ThematicSearch />))
          mockedUseSearch.mockReturnValue(defaultUseSearch)
          useIsFocused.mockReturnValue(true)
          rerender(reactQueryProviderHOC(<ThematicSearch />))
          await act(async () => {})
        }

        for (const [searchFilters] of mockUseSearchVenuesQuery.mock.calls) {
          expect(searchFilters).toEqual(
            expect.objectContaining({
              parameters: { page: 0, ...initialSearchState, offerCategories: [category] },
            })
          )
        }
      }
    )

    it('should update the query when the route category changes', async () => {
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.CINEMA] })
      const { rerender } = render(reactQueryProviderHOC(<ThematicSearch />))
      await act(async () => {})

      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.CONCERTS_FESTIVALS] })
      rerender(reactQueryProviderHOC(<ThematicSearch />))
      await act(async () => {})

      expect(mockUseSearchVenuesQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({
          parameters: {
            page: 0,
            ...initialSearchState,
            offerCategories: [SearchGroupNameEnumv2.CONCERTS_FESTIVALS],
          },
        }),
        expect.any(Object)
      )
    })

    it('should preserve route filters while following the current location', async () => {
      mockThematicRouteParams({
        offerCategories: [SearchGroupNameEnumv2.CINEMA],
        query: 'cinéma',
        searchId: 'thematic-search',
        accessibilityFilter: { isAudioDisabilityCompliant: true },
        locationFilter: initialSearchState.locationFilter,
      })
      const { rerender } = render(reactQueryProviderHOC(<ThematicSearch />))
      await act(async () => {})
      const locationFilter = { locationType: LocationMode.AROUND_ME, aroundRadius: 20 } as const
      mockSharedSearchState({ ...initialSearchState, locationFilter })
      rerender(reactQueryProviderHOC(<ThematicSearch />))
      await act(async () => {})

      expect(mockUseSearchVenuesQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({
          parameters: {
            page: 0,
            ...initialSearchState,
            offerCategories: [SearchGroupNameEnumv2.CINEMA],
            query: 'cinéma',
            searchId: 'thematic-search',
            locationFilter,
          },
        }),
        expect.any(Object)
      )
    })
  })

  describe('top artists playlist', () => {
    beforeEach(() => {
      mockOfferCategoriesParams({ offerCategories: [SearchGroupNameEnumv2.LIVRES] })
      mockedUseSearch.mockReturnValue({
        ...defaultUseSearch,
        searchState: { ...mockSearchState, offerCategories: [SearchGroupNameEnumv2.LIVRES] },
      })
    })

    it('should render top artists playlist when query returns artists for an eligible category', async () => {
      mockUseTopArtistsPlaylistQuery.mockReturnValueOnce({
        data: { artists: mockArtists },
      })

      render(reactQueryProviderHOC(<ThematicSearch />))

      expect(await screen.findByLabelText('Les personnalités du moment')).toBeOnTheScreen()
      expect(screen.getByText(mockArtist.name)).toBeOnTheScreen()
    })

    it('should not render top artists playlist when query not returns artists', async () => {
      mockUseTopArtistsPlaylistQuery.mockReturnValueOnce({
        data: { artists: [] },
      })

      render(reactQueryProviderHOC(<ThematicSearch />))
      await screen.findByText('Romans et littérature')

      expect(screen.queryByText('Les personnalités du moment')).not.toBeOnTheScreen()
    })

    it('should trigger ConsultArtist log when an artist item is pressed', async () => {
      mockUseTopArtistsPlaylistQuery.mockReturnValueOnce({
        data: { artists: mockArtists },
      })

      render(reactQueryProviderHOC(<ThematicSearch />))

      await user.press(await screen.findByText(mockArtist.name))

      expect(analytics.logConsultArtist).toHaveBeenCalledWith({
        artistId: mockArtist.id,
        artistName: mockArtist.name,
        from: 'thematicsearch',
        originDetails: 'topArtistsPlaylist',
      })
    })

    it('should trigger ClickSeeAll log when see all button is pressed', async () => {
      mockUseTopArtistsPlaylistQuery.mockReturnValueOnce({
        data: { artists: mockArtists },
      })

      render(reactQueryProviderHOC(<ThematicSearch />))

      await user.press(
        await screen.findByLabelText('Voir tout pour la sélection Les personnalités du moment')
      )

      expect(analytics.logClickSeeAll).toHaveBeenCalledWith({
        type: 'artists',
        moduleName: 'Les personnalités du moment',
        from: 'thematicsearch',
      })
    })
  })
})

function mockOfferCategoriesParams(offerCategoriesParams: {
  offerCategories: SearchGroupNameEnumv2[]
}) {
  useRoute.mockImplementation(() => ({
    params: offerCategoriesParams,
    name: 'ThematicSearch',
  }))
}

function mockThematicRouteParams(params: SearchStackParamList['ThematicSearch']) {
  useRoute.mockReturnValue({ name: 'ThematicSearch', params })
}

function mockSharedSearchState(searchState: SearchState) {
  mockedUseSearch.mockReturnValue({ ...defaultUseSearch, searchState })
}
