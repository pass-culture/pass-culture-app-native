import React, { useCallback, useEffect } from 'react'

import { useAuthContext } from 'features/auth/context/AuthContext'
import { useHomeRecommendedOffers } from 'features/home/api/useHomeRecommendedOffers'
import {
  getHomeOrSearchViewItemOrigin,
  SearchId,
} from 'features/home/helpers/getHomeOrSearchViewItemOrigin'
import { homePlaylistsActions, useHomePlaylistRank } from 'features/home/store/homePlaylists.store'
import { HomepageModuleType, RecommendedOffersParameters } from 'features/home/types'
import { getSearchPropConfig } from 'features/navigation/navigators/SearchStackNavigator/getSearchPropConfig'
import { OfferTileWrapper } from 'features/offer/components/OfferTile/OfferTileWrapper'
import { PlaylistType } from 'features/offer/enums'
import { asHomeEntryId, asOfferId } from 'libs/analytics/helpers/logViewItem'
import { analytics } from 'libs/analytics/provider'
import { getPlaylistItemDimensionsFromLayout } from 'libs/contentful/getPlaylistItemDimensionsFromLayout'
import { ContentTypes, DisplayParametersFields } from 'libs/contentful/types'
import useFunctionOnce from 'libs/hooks/useFunctionOnce'
import { useUserLocation } from 'libs/locationV2/location.store'
import { ObservedPlaylist } from 'shared/ObservedPlaylist/ObservedPlaylist'
import { Offer } from 'shared/offer/types'
import { VerticalPlaylist } from 'shared/verticalPlaylist/enums'
import { PassPlaylist } from 'ui/components/PassPlaylist'
import { CustomListRenderItem } from 'ui/components/Playlist'

type RecommendationModuleProps = {
  moduleId: string
  displayParameters: DisplayParametersFields
  index: number
  recommendationParameters?: RecommendedOffersParameters
  homeEntryId: string | undefined
  trackingOrigin?: 'home' | 'search'
  trackingOriginId?: SearchId
}

const keyExtractor = (item: Offer) => item.objectID

export const RecommendationModule = (props: RecommendationModuleProps) => {
  const {
    displayParameters,
    index,
    recommendationParameters,
    moduleId,
    homeEntryId,
    trackingOrigin = 'home',
    trackingOriginId,
  } = props
  const position = useUserLocation()
  const { user: profile } = useAuthContext()
  const { offers, recommendationApiParams } = useHomeRecommendedOffers(
    position,
    moduleId,
    recommendationParameters,
    profile?.id
  )
  const nbOffers = offers.length
  const shouldModuleBeDisplayed = nbOffers > displayParameters.minOffers

  const playlistIndex = useHomePlaylistRank(homeEntryId, index)

  useEffect(
    function registerDisplayedPlaylist() {
      if (homeEntryId) {
        homePlaylistsActions.setIsDisplayed(homeEntryId, index, shouldModuleBeDisplayed)
      }
    },
    [homeEntryId, index, shouldModuleBeDisplayed]
  )

  const moduleName = displayParameters.title
  const playlistType = recommendationParameters?.isQPI ? PlaylistType.QPI_PLAYLIST : undefined
  const logHasSeenAllTilesOnce = useFunctionOnce(() =>
    analytics.logAllTilesSeen({ moduleName, numberOfTiles: nbOffers, ...recommendationApiParams })
  )

  const searchParams = { hitsPerPage: 20 }
  const searchTabConfig = getSearchPropConfig('SearchResults', searchParams)
  const onBeforeNavigate = () =>
    analytics.logClickSeeAll({ type: 'offers', moduleName, moduleId, from: trackingOrigin })

  useEffect(
    function logModuleDisplayedOnHomepage() {
      if (shouldModuleBeDisplayed && trackingOrigin === 'home') {
        void analytics.logModuleDisplayedOnHomepage({
          call_id: recommendationApiParams?.callId,
          moduleId,
          moduleType: ContentTypes.RECOMMENDATION,
          index,
          homeEntryId,
          offers: offers.map((offer) => offer.objectID),
        })
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shouldModuleBeDisplayed, trackingOrigin]
  )

  const renderItem: CustomListRenderItem<Offer> = useCallback(
    ({ item, width, height }) => (
      <OfferTileWrapper
        item={item}
        width={width}
        height={height}
        moduleId={moduleId}
        moduleName={moduleName}
        homeEntryId={homeEntryId}
        apiRecoParams={recommendationApiParams}
        playlistType={playlistType}
        analyticsFrom={trackingOrigin}
      />
    ),
    [moduleId, moduleName, homeEntryId, recommendationApiParams, playlistType, trackingOrigin]
  )

  const { itemWidth, itemHeight } = getPlaylistItemDimensionsFromLayout(displayParameters.layout)

  if (!shouldModuleBeDisplayed) return null

  const navigateToVerticalPlaylist = {
    screen: 'VerticalPlaylistOffers' as const,
    params: {
      type: VerticalPlaylist.RecommendationOffers,
      module: {
        id: moduleId,
        type: HomepageModuleType.RecommendedOffersModule,
        displayParameters,
        recommendationParameters,
      },
    },
  }

  return (
    <ObservedPlaylist
      onItemViewed={({ index: itemIndex, item }) => {
        const viewItemOrigin = getHomeOrSearchViewItemOrigin(
          trackingOrigin,
          homeEntryId,
          trackingOriginId
        )
        if (!viewItemOrigin) return
        void analytics.logViewItem({
          ...viewItemOrigin,
          playlistIndex,
          index: itemIndex,
          type: 'offer',
          id: asOfferId(item.objectID),
          playlistId: asHomeEntryId(moduleId),
          callId: recommendationApiParams?.callId ?? undefined,
        })
      }}>
      {({ listRef, handleViewableItemsChanged }) => (
        <PassPlaylist
          testID="recommendationModuleList"
          title={displayParameters.title}
          subtitle={displayParameters.subtitle}
          data={offers}
          itemHeight={itemHeight}
          itemWidth={itemWidth}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          onEndReached={logHasSeenAllTilesOnce}
          playlistRef={listRef}
          onViewableItemsChanged={handleViewableItemsChanged}
          withMargin
          seeAllButton={{
            onBeforeNavigate,
            navigateToVerticalPlaylist,
            navigateToSearchPlaylist: searchTabConfig,
          }}
        />
      )}
    </ObservedPlaylist>
  )
}
