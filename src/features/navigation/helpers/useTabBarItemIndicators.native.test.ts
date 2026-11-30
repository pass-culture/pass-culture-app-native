import {
  PaginatedResponseFavoriteArtistResponse,
  PaginatedResponseFavoriteOfferResponseV2,
  PaginatedResponseFavoriteVenueResponse,
} from 'api/gen'
import { availableReactionsSnap } from 'features/bookings/fixtures/availableReactionSnap'
import { FavoriteType } from 'features/favorites/enum'
import { paginatedArtistFavoritesResponseSnap } from 'features/favorites/fixtures/paginatedArtistFavoritesResponseSnap'
import { paginatedOfferFavoritesResponseSnap } from 'features/favorites/fixtures/paginatedOfferFavoritesResponseSnap'
import { paginatedVenueFavoritesResponseSnap } from 'features/favorites/fixtures/paginatedVenueFavoritesResponseSnap'
import {
  favoritesTabViewsActions,
  useFavoritesTabViews,
} from 'features/favorites/store/favoritesTabViewsStore'
import { useTabBarItemIndicators } from 'features/navigation/helpers/useTabBarItemIndicators'
import { beneficiaryUser } from 'fixtures/user'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { QueryKeys } from 'libs/queryKeys'
import { storage } from 'libs/storage'
import { mockAuthContextWithUser } from 'tests/AuthContextUtils'
import { mockServer } from 'tests/mswServer'
import { queryCache, reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, renderHook, waitFor } from 'tests/utils'

jest.mock('libs/jwt/jwt')
jest.mock('libs/network/NetInfoWrapper')
jest.mock('features/auth/context/AuthContext')

const waitForQuerySuccess = (...queryKeys: QueryKeys[]) =>
  waitFor(() => {
    queryKeys.forEach((queryKey) => {
      expect(queryCache.find({ queryKey: [queryKey] })?.state.status).toBe('success')
    })
  })

describe('useTabBarItemIndicators', () => {
  beforeEach(async () => {
    mockAuthContextWithUser(beneficiaryUser, { persist: true })
    setFeatureFlags([
      RemoteStoreFeatureFlags.ENABLE_FAVORITE_CHIP,
      RemoteStoreFeatureFlags.WIP_FAVORITES_HUB,
    ])
    mockServer.getApi('/v2/reaction/available', availableReactionsSnap)
    mockServer.getApi<PaginatedResponseFavoriteOfferResponseV2>(
      '/v2/me/favorites/offers',
      paginatedOfferFavoritesResponseSnap
    )
    mockServer.getApi<PaginatedResponseFavoriteVenueResponse>(
      '/v2/me/favorites/venues',
      paginatedVenueFavoritesResponseSnap
    )
    mockServer.getApi<PaginatedResponseFavoriteArtistResponse>(
      '/v2/me/favorites/artists',
      paginatedArtistFavoritesResponseSnap
    )
    await Promise.all([
      storage.clear('unviewed_favorite_offer_ids'),
      storage.clear('unviewed_favorite_venue_ids'),
      storage.clear('unviewed_favorite_artist_ids'),
    ])
    favoritesTabViewsActions.reset()
    await storage.saveObject('unviewed_favorite_venue_ids', [480, 481])
    await favoritesTabViewsActions.initialize()
  })

  it('should return numeric badges by route without encoding the favorites chip as a number', async () => {
    const { result } = renderHook(() => useTabBarItemIndicators(), {
      wrapper: ({ children }) => reactQueryProviderHOC(children),
    })

    await waitForQuerySuccess(
      QueryKeys.AVAILABLE_REACTION,
      QueryKeys.FAVORITES_OFFER,
      QueryKeys.FAVORITES_VENUE,
      QueryKeys.FAVORITES_ARTIST
    )

    expect(result.current.badgeValues).toEqual({ Bookings: 2 })
  })

  it('should show the favorites chip when any favorite type has unviewed items', async () => {
    const { result } = renderHook(() => useTabBarItemIndicators(), {
      wrapper: ({ children }) => reactQueryProviderHOC(children),
    })

    await waitForQuerySuccess(
      QueryKeys.AVAILABLE_REACTION,
      QueryKeys.FAVORITES_OFFER,
      QueryKeys.FAVORITES_VENUE,
      QueryKeys.FAVORITES_ARTIST
    )

    expect(result.current.showFavoritesChip).toBe(true)
  })

  it('should not show the favorites chip when its feature flag is disabled', async () => {
    setFeatureFlags([RemoteStoreFeatureFlags.WIP_FAVORITES_HUB])
    const { result } = renderHook(
      () => ({
        indicators: useTabBarItemIndicators(),
        isReady: useFavoritesTabViews().isReady,
      }),
      {
        wrapper: ({ children }) => reactQueryProviderHOC(children),
      }
    )

    await waitFor(() => expect(result.current.isReady).toBe(true))
    await waitForQuerySuccess(QueryKeys.AVAILABLE_REACTION)

    expect(result.current.indicators.showFavoritesChip).toBe(false)
  })

  it('should keep the chip until all unviewed favorites are removed', async () => {
    const { result } = renderHook(() => useTabBarItemIndicators(), {
      wrapper: ({ children }) => reactQueryProviderHOC(children),
    })

    await waitForQuerySuccess(
      QueryKeys.AVAILABLE_REACTION,
      QueryKeys.FAVORITES_OFFER,
      QueryKeys.FAVORITES_VENUE,
      QueryKeys.FAVORITES_ARTIST
    )

    expect(result.current.showFavoritesChip).toBe(true)

    act(() => favoritesTabViewsActions.removeUnviewedFavorite(FavoriteType.VENUE, 480))

    expect(result.current.showFavoritesChip).toBe(true)

    act(() => favoritesTabViewsActions.removeUnviewedFavorite(FavoriteType.VENUE, 481))

    await waitFor(() => expect(result.current.showFavoritesChip).toBe(false))
  })
})
