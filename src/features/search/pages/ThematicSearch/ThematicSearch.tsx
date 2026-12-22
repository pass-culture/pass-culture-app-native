import { useIsFocused, useRoute } from '@react-navigation/native'
import React, { ReactNode, useEffect, useId, useMemo, useState } from 'react'
import { Platform } from 'react-native'
import { IOScrollView as IntersectionObserverScrollView } from 'react-native-intersection-observer'
import styled from 'styled-components/native'
import { v4 as uuidv4 } from 'uuid'

import { SearchGroupNameEnumv2 } from 'api/gen'
import { useAccessibilityFiltersContext } from 'features/accessibility/context/AccessibilityFiltersWrapper'
import { UseRouteType } from 'features/navigation/navigators/RootNavigator/types'
import { ThematicSearchCategories } from 'features/navigation/navigators/SearchStackNavigator/types'
import { useIsUserUnderage } from 'features/profile/helpers/useIsUserUnderage'
import {
  SEARCH_SUBCATEGORIES_ANCHOR_ID,
  HIDE_SUBCATEGORY_BLOCK_FEATURE_FLAGS,
  TOP_ARTISTS_PLAYLIST_SEARCH_GROUP,
} from 'features/search/constants'
import { initialSearchState } from 'features/search/context/reducer'
import { useSearch } from 'features/search/context/SearchWrapper'
import { getSearchVenuePlaylistTitle } from 'features/search/helpers/getSearchVenuePlaylistTitle/getSearchVenuePlaylistTitle'
import { convertAlgoliaVenue2AlgoliaVenueOfferListItem } from 'features/search/helpers/searchList/getReconciledVenues'
import { usePrevious } from 'features/search/helpers/usePrevious'
import { VenuePlaylist } from 'features/search/pages/SearchResults/components/SearchPlaylists/VenuesPlaylist'
import { BookPlaylists } from 'features/search/pages/ThematicSearch/Book/BookPlaylists'
import { CinemaPlaylists } from 'features/search/pages/ThematicSearch/Cinema/CinemaPlaylists'
import { ConcertsAndFestivalsPlaylists } from 'features/search/pages/ThematicSearch/ConcertsAndFestivals/ConcertsAndFestivalsPlaylists'
import { EditorialThematicSearch } from 'features/search/pages/ThematicSearch/EditorialThematicSearch'
import { FilmsPlaylists } from 'features/search/pages/ThematicSearch/Films/FilmsPlaylists'
import { MusicPlaylists } from 'features/search/pages/ThematicSearch/Music/MusicPlaylists'
import { ThematicSearchBar } from 'features/search/pages/ThematicSearch/ThematicSearchBar'
import { selectSearchOffersNbHits } from 'features/search/queries/useSearchOffersQuery/selectors/selectSearchOffersNbHits'
import { useSearchOffersQuery } from 'features/search/queries/useSearchOffersQuery/useSearchOffersQuery'
import { selectSearchVenues } from 'features/search/queries/useSearchVenuesQuery/selectors/selectSearchVenues'
import { useSearchVenuesQuery } from 'features/search/queries/useSearchVenuesQuery/useSearchVenuesQuery'
import { useTopArtistsPlaylistQuery } from 'features/search/queries/useTopArtistsPlaylistQuery/useTopArtistsPlaylistQuery'
import { SearchState, SearchView } from 'features/search/types'
import { getShouldDisplayGtlPlaylist } from 'features/venue/pages/Venue/getShouldDisplayGtlPlaylist'
import {
  asVenueId,
  THEMATIC_SEARCH_ORIGIN_ID_BY_CATEGORY,
} from 'libs/analytics/helpers/logViewItem'
import { analytics } from 'libs/analytics/provider'
import { getContentfulHomeId } from 'libs/contentful/contentfulHomeIdByCategory'
import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { useRemoteConfigQuery } from 'libs/firebase/remoteConfig/queries/useRemoteConfigQuery'
import {
  useLocationConfiguration,
  useLocationMode,
  useUserLocation,
} from 'libs/location/location.store'
import { LocationMode } from 'libs/location/types'
import { PLACEHOLDER_DATA } from 'libs/subcategories/placeholderData'
import { useMobileFontScaleToDisplay } from 'shared/accessibility/helpers/zoomHelpers'
import { ObservedPlaylist } from 'shared/ObservedPlaylist/ObservedPlaylist'
import { useIsLandscape } from 'shared/useIsLandscape/useIsLandscape'
import { SubcategoryButtonListWrapper } from 'ui/components/buttons/SubcategoryButton/SubcategoryButtonListWrapper'
import { HorizontalArtistsPlaylist } from 'ui/components/HorizontalArtistsPlaylist'
import { Page } from 'ui/pages/Page'
import { Spacer } from 'ui/theme'
import { AVATAR_MEDIUM } from 'ui/theme/constants'

const titles = PLACEHOLDER_DATA.searchGroups.reduce((previousValue, currentValue) => {
  return { ...previousValue, [currentValue.name]: currentValue.value }
}, {}) as Record<SearchGroupNameEnumv2, string>

const ARTIST_PLAYLIST_TITLE = 'Les personnalités du moment'

export const ThematicSearch: React.FC = () => {
  const { params } = useRoute<UseRouteType<'ThematicSearch'>>()
  const enableNewThematicSearch = useFeatureFlag(RemoteStoreFeatureFlags.WIP_NEW_THEMATIC_SEARCH)
  const contentfulHomeId = enableNewThematicSearch
    ? getContentfulHomeId(params?.offerCategories?.[0])
    : undefined

  const offerCategories = params?.offerCategories ?? []
  const offerCategory = offerCategories[0]

  return contentfulHomeId ? (
    <EditorialThematicSearch
      homeId={contentfulHomeId}
      offerCategories={offerCategories}
      title={offerCategory ? titles[offerCategory] : ''}
    />
  ) : (
    <AlgoliaThematicSearch />
  )
}

const AlgoliaThematicSearch: React.FC = () => {
  const { params, name: currentView } = useRoute<UseRouteType<'ThematicSearch'>>()
  // Unique per screen: thematic searches can be stacked and stay mounted
  const subcategoriesAnchorId = `${SEARCH_SUBCATEGORIES_ANCHOR_ID}${useId()}`

  const isWeb = Platform.OS === 'web'
  const { disabilities } = useAccessibilityFiltersContext()
  const userLocation = useUserLocation()
  const selectedLocationMode = useLocationMode()
  const { radius: aroundPlaceRadius } = useLocationConfiguration(LocationMode.AROUND_PLACE)
  const { radius: aroundMeRadius, geolocation: geolocPosition } = useLocationConfiguration(
    LocationMode.AROUND_ME
  )
  const isUserUnderage = useIsUserUnderage()
  const [fallbackSearchId] = useState(() => uuidv4())
  const currentSearchId = params?.searchId ?? fallbackSearchId
  const isLandscape = useIsLandscape()
  const { searchState, dispatch } = useSearch()
  const thematicSearchState = useMemo<SearchState>(() => {
    const { accessibilityFilter: _accessibilityFilter, ...searchParams } = params ?? {}
    return {
      ...initialSearchState,
      ...searchParams,
      locationFilter: searchState.locationFilter,
    }
  }, [params, searchState.locationFilter])

  const {
    data: { aroundPrecision },
  } = useRemoteConfigQuery()

  const queryParameters = {
    parameters: { page: 0, ...thematicSearchState },
    buildLocationParameterParams: {
      userLocation,
      selectedLocationMode,
      aroundPlaceRadius,
      aroundMeRadius,
      geolocPosition,
    },
    aroundPrecision,
    disabilitiesProperties: disabilities,
    isUserUnderage,
  }

  const { data: venuesData } = useSearchVenuesQuery(queryParameters, { select: selectSearchVenues })
  const venues = venuesData?.venues ?? []
  const venuesUserData = venuesData?.venuesUserData

  const { data: nbHits = 0, isLoading } = useSearchOffersQuery(queryParameters, {
    select: selectSearchOffersNbHits,
  })

  const isFocused = useIsFocused()

  // Execute log only on search fetch completion (same pattern as SearchResultsContent)
  const previousIsLoading = usePrevious(isLoading)
  useEffect(
    function logSearchOnceLoaded() {
      if (previousIsLoading && !isLoading) {
        void analytics.logPerformSearch(
          thematicSearchState,
          disabilities,
          nbHits,
          SearchView.Thematic
        )
      }
    },
    [disabilities, isLoading, nbHits, previousIsLoading, thematicSearchState]
  )

  const shouldDisplayVenuesPlaylist = !thematicSearchState.venue && !!venues?.length

  const isLocated = useMemo(
    () => selectedLocationMode !== LocationMode.EVERYWHERE,
    [selectedLocationMode]
  )

  useEffect(
    function syncOfferCategoriesWithRouteOnWeb() {
      if (isFocused && params?.offerCategories && isWeb) {
        dispatch({
          type: 'SET_OFFER_CATEGORIES',
          payload: params.offerCategories,
        })
      }
    },
    [dispatch, isFocused, isWeb, params?.offerCategories]
  )

  const offerCategories = (params?.offerCategories ?? []) as ThematicSearchCategories[]
  const offerCategory = offerCategories[0]
  const isZoomedAt200 = useMobileFontScaleToDisplay({ default: false, at200PercentZoom: true })

  const shouldDisplayAccessibilityContent = Object.values(disabilities).filter(Boolean).length > 0

  const venuePlaylistTitle = getSearchVenuePlaylistTitle(
    shouldDisplayAccessibilityContent,
    venuesUserData?.[0]?.venue_playlist_title,
    isLocated
  )

  const searchGroupName = TOP_ARTISTS_PLAYLIST_SEARCH_GROUP.includes(
    offerCategory as SearchGroupNameEnumv2
  )
    ? offerCategory
    : undefined
  const { data, isLoading: isTopArtistLoading } = useTopArtistsPlaylistQuery({ searchGroupName })

  const handleArtistPlaylistItemPress = (id: string, name: string) => {
    void analytics.logConsultArtist({
      artistId: id,
      artistName: name,
      from: 'thematicsearch',
      originDetails: 'topArtistsPlaylist',
    })
  }

  const onBeforeNavigateArtistPlaylistItem = () => {
    void analytics.logClickSeeAll({
      type: 'artists',
      moduleName: ARTIST_PLAYLIST_TITLE,
      from: 'thematicsearch',
    })
  }

  const playlistsComponent: Partial<Record<SearchGroupNameEnumv2, ReactNode>> = {
    [SearchGroupNameEnumv2.LIVRES]: (
      <BookPlaylists
        shouldDisplayVenuesPlaylist={shouldDisplayVenuesPlaylist}
        searchId={currentSearchId}
      />
    ),
    [SearchGroupNameEnumv2.CINEMA]: (
      <CinemaPlaylists
        shouldDisplayVenuesPlaylist={shouldDisplayVenuesPlaylist}
        searchId={currentSearchId}
      />
    ),
    [SearchGroupNameEnumv2.FILMS_DOCUMENTAIRES_SERIES]: (
      <FilmsPlaylists
        shouldDisplayVenuesPlaylist={shouldDisplayVenuesPlaylist}
        searchId={currentSearchId}
      />
    ),
    [SearchGroupNameEnumv2.MUSIQUE]: (
      <MusicPlaylists
        shouldDisplayVenuesPlaylist={shouldDisplayVenuesPlaylist}
        searchId={currentSearchId}
      />
    ),
    [SearchGroupNameEnumv2.CONCERTS_FESTIVALS]: (
      <ConcertsAndFestivalsPlaylists
        shouldDisplayVenuesPlaylist={shouldDisplayVenuesPlaylist}
        searchId={currentSearchId}
      />
    ),
  }

  const searchGroupWithGtlPlaylist =
    offerCategory && getShouldDisplayGtlPlaylist({ searchGroup: offerCategory })
      ? offerCategory
      : undefined

  const content = offerCategory ? (
    <React.Fragment>
      <ThematicSearchSubcategoryBlock
        offerCategory={offerCategory}
        subcategoriesAnchorId={subcategoriesAnchorId}
      />

      <StyledHorizontalArtistsPlaylist
        artists={data?.artists || []}
        onItemPress={handleArtistPlaylistItemPress}
        title="Les personnalités du moment"
        isLoading={isTopArtistLoading}
        seeAllData={{
          onBeforeNavigate: onBeforeNavigateArtistPlaylistItem,
          navigateToVerticalPlaylist: {
            screen: 'VerticalPlaylistArtists',
            params: {
              title: ARTIST_PLAYLIST_TITLE,
              subtitle: undefined,
              originDetails: 'topArtistsPlaylist',
              searchGroupName: offerCategory,
            },
          },
          hideSearchSeeAll: true,
        }}
        itemConfig={{ size: AVATAR_MEDIUM, rounded: true }}
      />

      {shouldDisplayVenuesPlaylist ? (
        <ObservedPlaylist
          onItemViewed={({ index, item }) => {
            if (!isFocused) return
            void analytics.logViewItem({
              origin: 'search',
              playlistIndex: 0,
              index,
              type: 'venue',
              id: asVenueId(item.objectID),
              playlistId: 'thematicSearchPlaylist',
              originId: THEMATIC_SEARCH_ORIGIN_ID_BY_CATEGORY[offerCategory],
            })
          }}>
          {({ listRef, handleViewableItemsChanged }) => (
            <VenuePlaylist
              venuePlaylistTitle={venuePlaylistTitle}
              venues={venues.map(convertAlgoliaVenue2AlgoliaVenueOfferListItem)}
              isLocated={isLocated}
              currentView={currentView}
              offerCategory={offerCategory}
              shouldDisplaySeparator={false}
              searchGroup={searchGroupWithGtlPlaylist}
              playlistRef={listRef}
              onViewableItemsChanged={handleViewableItemsChanged}
            />
          )}
        </ObservedPlaylist>
      ) : null}

      {playlistsComponent[offerCategory]}
      <Spacer.TabBar />
    </React.Fragment>
  ) : null

  const title = offerCategory ? titles[offerCategory] : ''
  const contentTargetId = offerCategory ? subcategoriesAnchorId : undefined

  const thematicSearch =
    isZoomedAt200 || isLandscape ? (
      <Page>
        <IntersectionObserverScrollView>
          <ThematicSearchBar
            offerCategories={offerCategories}
            title={title}
            contentTargetId={contentTargetId}>
            {content}
          </ThematicSearchBar>
        </IntersectionObserverScrollView>
      </Page>
    ) : (
      <Page>
        <ThematicSearchBar
          offerCategories={offerCategories}
          title={title}
          contentTargetId={contentTargetId}>
          <IntersectionObserverScrollView>{content}</IntersectionObserverScrollView>
        </ThematicSearchBar>
      </Page>
    )

  return thematicSearch
}

const ThematicSearchSubcategoryBlock = ({
  offerCategory,
  subcategoriesAnchorId,
}: {
  offerCategory: ThematicSearchCategories
  subcategoriesAnchorId: string
}) => {
  const isSubcategoryBlockHidden = useFeatureFlag(
    HIDE_SUBCATEGORY_BLOCK_FEATURE_FLAGS[offerCategory]
  )

  if (isSubcategoryBlockHidden) return null

  return (
    <SubcategoryButtonListContainer nativeID={subcategoriesAnchorId} tabIndex={-1}>
      <SubcategoryButtonListWrapper offerCategory={offerCategory} title="Tout parcourir" />
    </SubcategoryButtonListContainer>
  )
}

const SubcategoryButtonListContainer = styled.View(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.xl,
}))

const StyledHorizontalArtistsPlaylist = styled(HorizontalArtistsPlaylist)(({ theme }) => ({
  marginBottom: theme.designSystem.size.spacing.xl,
}))
