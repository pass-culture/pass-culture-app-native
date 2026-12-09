import { useFocusEffect, useIsFocused } from '@react-navigation/native'
import React, { FunctionComponent, memo, useCallback, useEffect, useMemo, useState } from 'react'
import { ListRenderItem } from 'react-native'
import styled from 'styled-components/native'

import {
  FavoriteArtistResponse,
  FavoriteOfferResponse,
  FavoriteOfferResponseV2,
  FavoriteVenueResponse,
} from 'api/gen'
import { useAuthContext } from 'features/auth/context/AuthContext'
import { BookingOfferModal } from 'features/bookOffer/pages/BookingOfferModal'
import { FavoriteArtist } from 'features/favorites/components/FavoriteArtist'
import { FavoriteOffer } from 'features/favorites/components/FavoriteOffer'
import { FavoritesList } from 'features/favorites/components/FavoritesList'
import { FavoritesResultsPlaceholder } from 'features/favorites/components/FavoritesResultsPlaceholder'
import { FavoriteVenue } from 'features/favorites/components/FavoriteVenue'
import { NotConnectedFavorites } from 'features/favorites/components/NotConnectedFavorites'
import { SortButton } from 'features/favorites/components/SortButton'
import { FAVORITE_TYPE_BY_TAB } from 'features/favorites/constants'
import { useFavoritesState } from 'features/favorites/context/FavoritesWrapper'
import { FavoriteType } from 'features/favorites/enum'
import { applySortBy } from 'features/favorites/helpers/applySortBy'
import { useFavoritesTabViews } from 'features/favorites/store/favoritesTabViewsStore'
import { Tab } from 'features/favorites/types'
import { TabLayout } from 'features/venue/components/TabLayout/TabLayout'
import { analytics } from 'libs/analytics/provider'
import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { useIsFalseWithDelay } from 'libs/hooks/useIsFalseWithDelay'
import { LocationMode } from 'libs/location/types'
import { useLocationConfiguration } from 'libs/locationV2/location.store'
import {
  useArtistFavoritesQuery,
  useOfferFavoritesQuery,
  useVenueFavoritesQuery,
} from 'queries/favorites/useFavoritesQuery'
import { getAvailableCredit } from 'shared/user/getAvailableCredit'
import { FavoriteOfferHitPlaceholder } from 'ui/components/placeholders/Placeholders'

const ANIMATION_DURATION = 700

const UnmemoizedFavoritesResults: FunctionComponent = () => {
  const [offerToBook, setOfferToBook] = useState<FavoriteOfferResponse | null>(null)
  const { sortBy } = useFavoritesState()
  const { geolocation: position } = useLocationConfiguration(LocationMode.AROUND_ME)
  const enableFavoriteChip = useFeatureFlag(RemoteStoreFeatureFlags.ENABLE_FAVORITE_CHIP)
  const enableFavoritesHub = useFeatureFlag(RemoteStoreFeatureFlags.WIP_FAVORITES_HUB)
  const { isLoggedIn, user } = useAuthContext()
  const isFocused = useIsFocused()
  const { isReady, unviewedFavorites, markFavoritesViewed } = useFavoritesTabViews()
  const {
    data: offerFavorites,
    isLoading: isLoadingOfferFavorites,
    isFetching: isFetchingOfferFavorites,
    refetch: refetchOfferFavorites,
  } = useOfferFavoritesQuery()
  const {
    data: artistFavorites,
    isLoading: isLoadingArtistFavorites,
    isFetching: isFetchingArtistFavorites,
    refetch: refetchArtistFavorites,
  } = useArtistFavoritesQuery({ enabled: enableFavoritesHub })
  const {
    data: venueFavorites,
    isLoading: isLoadingVenueFavorites,
    isFetching: isFetchingVenueFavorites,
    refetch: refetchVenueFavorites,
  } = useVenueFavoritesQuery({ enabled: enableFavoritesHub })

  const showOffersSkeleton = useIsFalseWithDelay(isLoadingOfferFavorites, ANIMATION_DURATION)
  const isOffersRefreshing = useIsFalseWithDelay(isFetchingOfferFavorites, ANIMATION_DURATION)
  const showVenuesSkeleton = useIsFalseWithDelay(isLoadingVenueFavorites, ANIMATION_DURATION)
  const isVenuesRefreshing = useIsFalseWithDelay(isFetchingVenueFavorites, ANIMATION_DURATION)
  const showArtistsSkeleton = useIsFalseWithDelay(isLoadingArtistFavorites, ANIMATION_DURATION)
  const isArtistsRefreshing = useIsFalseWithDelay(isFetchingArtistFavorites, ANIMATION_DURATION)

  const [selectedTab, setSelectedTab] = useState<Tab>(Tab.OFFERS)
  const sortedFavorites = useMemo(
    () => applySortBy(offerFavorites?.favorites ?? [], sortBy, position),
    [offerFavorites?.favorites, sortBy, position]
  )

  const credit = getAvailableCredit(user)

  useFocusEffect(
    useCallback(
      function logConsultFavoritesOnFocus() {
        if (isLoggedIn) {
          void analytics.logConsultFavorites({ tab: FAVORITE_TYPE_BY_TAB[selectedTab] })
        }
      },
      [isLoggedIn, selectedTab]
    )
  )

  const favoritesByTab = useMemo(
    () => ({
      [Tab.OFFERS]: { type: FavoriteType.OFFER, favorites: offerFavorites?.favorites },
      [Tab.VENUES]: { type: FavoriteType.VENUE, favorites: venueFavorites?.favorites },
      [Tab.ARTISTS]: { type: FavoriteType.ARTIST, favorites: artistFavorites?.favorites },
    }),
    [offerFavorites?.favorites, venueFavorites?.favorites, artistFavorites?.favorites]
  )

  useEffect(
    function markActiveFavoritesViewed() {
      if (!isFocused || !isReady) return
      const activeFavorites = favoritesByTab[selectedTab]
      if (!activeFavorites.favorites) return
      markFavoritesViewed(activeFavorites.type)
    },
    [isFocused, isReady, selectedTab, favoritesByTab, markFavoritesViewed]
  )

  const onInAppBooking = useCallback((offer: FavoriteOfferResponse) => {
    void analytics.logClickBookOffer({ offerId: offer.id, from: 'favorites' })
    setOfferToBook(offer)
  }, [])

  const renderOffer = useCallback<ListRenderItem<FavoriteOfferResponseV2>>(
    ({ item }) => {
      if (!user || !credit) return <FavoriteOfferHitPlaceholder />
      return <FavoriteOffer favorite={item} user={user} onInAppBooking={onInAppBooking} />
    },
    [user, credit, onInAppBooking]
  )

  const renderVenue = useCallback<ListRenderItem<FavoriteVenueResponse>>(
    ({ item }) => <FavoriteVenue favorite={item} />,
    []
  )

  const renderArtist = useCallback<ListRenderItem<FavoriteArtistResponse>>(
    ({ item }) => <FavoriteArtist favorite={item} />,
    []
  )

  const handleOnTabChange = useCallback(
    (tab: Tab) => {
      if (tab === selectedTab) return
      setSelectedTab(tab)
    },
    [selectedTab]
  )

  const renderTabPanel = (isLoading: boolean, content: React.ReactElement, tab: Tab) => {
    if (!isLoggedIn) return <NotConnectedFavorites />
    if (isLoading) return <FavoritesResultsPlaceholder selectedTab={tab} />
    return content
  }

  const tabPanels = {
    [Tab.OFFERS]: renderTabPanel(
      showOffersSkeleton,
      <FavoritesList
        favorites={sortedFavorites}
        renderItem={renderOffer}
        sortBy={sortBy}
        isRefreshing={isOffersRefreshing}
        onRefresh={refetchOfferFavorites}
        selectedTab={selectedTab}
        enableFavoritesHub={enableFavoritesHub}
      />,
      Tab.OFFERS
    ),
    [Tab.VENUES]: renderTabPanel(
      showVenuesSkeleton,
      <FavoritesList
        favorites={venueFavorites?.favorites}
        renderItem={renderVenue}
        isRefreshing={isVenuesRefreshing}
        onRefresh={refetchVenueFavorites}
        selectedTab={selectedTab}
        enableFavoritesHub={enableFavoritesHub}
      />,
      Tab.VENUES
    ),
    [Tab.ARTISTS]: renderTabPanel(
      showArtistsSkeleton,
      <FavoritesList
        favorites={artistFavorites?.favorites}
        renderItem={renderArtist}
        isRefreshing={isArtistsRefreshing}
        onRefresh={refetchArtistFavorites}
        selectedTab={selectedTab}
        enableFavoritesHub={enableFavoritesHub}
      />,
      Tab.ARTISTS
    ),
  }

  const tabs = [
    {
      key: Tab.OFFERS,
      chip:
        enableFavoriteChip &&
        isReady &&
        offerFavorites?.favorites.some(({ id }) =>
          unviewedFavorites[FavoriteType.OFFER].includes(id)
        )
          ? { accessibilityLabel: 'nouveau' }
          : undefined,
    },
    {
      key: Tab.VENUES,
      chip:
        enableFavoriteChip &&
        isReady &&
        enableFavoritesHub &&
        venueFavorites?.favorites.some(({ id }) =>
          unviewedFavorites[FavoriteType.VENUE].includes(id)
        )
          ? { accessibilityLabel: 'nouveau' }
          : undefined,
    },
    {
      key: Tab.ARTISTS,
      chip:
        enableFavoriteChip &&
        isReady &&
        enableFavoritesHub &&
        artistFavorites?.favorites.some(({ id }) =>
          unviewedFavorites[FavoriteType.ARTIST].includes(id)
        )
          ? { accessibilityLabel: 'nouveau' }
          : undefined,
    },
  ]
  const showSortButton =
    isLoggedIn && sortedFavorites.length > 0 && selectedTab === Tab.OFFERS && !showOffersSkeleton

  return (
    <React.Fragment>
      {offerToBook ? (
        <BookingOfferModal
          visible
          dismissModal={() => setOfferToBook(null)}
          offerId={offerToBook.id}
          shouldLogClickBookOffer={false}
        />
      ) : null}
      {showSortButton ? <SortButton /> : null}

      <Container enableFavoritesHub={enableFavoritesHub}>
        {enableFavoritesHub ? (
          <TabLayout
            accessibilityLabel="Types de favoris"
            tabPanels={tabPanels}
            tabs={tabs}
            defaultTab={selectedTab}
            onTabChange={handleOnTabChange}
          />
        ) : (
          tabPanels[Tab.OFFERS]
        )}
      </Container>
    </React.Fragment>
  )
}

export const FavoritesResults = memo(UnmemoizedFavoritesResults)

const Container = styled.View<{ enableFavoritesHub?: boolean }>(
  ({ theme, enableFavoritesHub }) => ({
    flex: 1,
    marginTop: enableFavoritesHub ? theme.designSystem.size.spacing.xl : undefined,
  })
)
