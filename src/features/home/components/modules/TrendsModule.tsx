import { useNavigation } from '@react-navigation/native'
import React, { useEffect } from 'react'
import { Platform, useWindowDimensions } from 'react-native'
import styled, { useTheme } from 'styled-components/native'

import { Trend } from 'features/home/components/Trend'
import { TrendBlock, TrendNavigationProps } from 'features/home/types'
import { Referrals, UseNavigationType } from 'features/navigation/navigators/RootNavigator/types'
import { useShouldDisplayVenueMap } from 'features/venueMap/hook/useShouldDisplayVenueMap'
import { removeSelectedVenue } from 'features/venueMap/store/venueMapStore'
import { SearchId } from 'libs/analytics/helpers/logViewItem'
import { analytics } from 'libs/analytics/provider'
import { ContentTypes } from 'libs/contentful/types'
import { LocationMode } from 'libs/location/types'

type Trends = {
  index: number
  moduleId: string
  homeEntryId: string | undefined
  items: TrendBlock[]
  trackingOrigin?: Referrals
  trackingOriginId?: SearchId
}

const isWeb = Platform.OS === 'web'

export const TrendsModule = ({
  index,
  moduleId,
  homeEntryId,
  items,
  trackingOrigin = 'home',
  trackingOriginId,
}: Trends) => {
  const { width } = useWindowDimensions()
  const { selectedLocationMode } = useShouldDisplayVenueMap()
  const { designSystem } = useTheme()
  const { navigate } = useNavigation<UseNavigationType>()

  const isSmallScreen = width < 375
  const shouldOpenMapDirectly = selectedLocationMode !== LocationMode.EVERYWHERE && !isWeb

  useEffect(
    function logModuleDisplayedOnHomepage() {
      if (trackingOrigin === 'home' && homeEntryId) {
        void analytics.logModuleDisplayedOnHomepage({
          moduleId,
          moduleType: ContentTypes.TRENDS,
          index,
          homeEntryId,
        })
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const handleLogTrendsBlockClicked = (props: TrendBlock) => {
    const entryId = trackingOrigin === 'home' ? homeEntryId : trackingOriginId
    if (!entryId) return

    return analytics.logTrendsBlockClicked({
      moduleListID: moduleId,
      entryId,
      moduleId: props.id,
      toEntryId: props.homeEntryId ?? '',
      ...(trackingOrigin === 'home' ? {} : { from: trackingOrigin }),
    })
  }

  const getNavigationProps = (props: TrendBlock): TrendNavigationProps => {
    if (props.type === ContentTypes.VENUE_MAP_BLOCK && !isWeb) {
      return {
        navigateTo: { screen: 'VenueMap' },
        enableNavigate: shouldOpenMapDirectly,
        onBeforeNavigate: () => {
          removeSelectedVenue()
          void handleLogTrendsBlockClicked(props)
          if (shouldOpenMapDirectly) {
            void analytics.logViewMap({ from: 'trend_block', mapType: 'VenueMap' })
            return
          }
          navigate('VenueMapLocationModal', { openedFrom: 'trend_block' })
        },
      }
    }

    return {
      navigateTo: {
        screen: 'ThematicHome',
        params: { homeId: props.homeEntryId, moduleId: props.id, from: 'trend_block' },
      },
      onBeforeNavigate: () => {
        void handleLogTrendsBlockClicked(props)
      },
    }
  }

  const renderTrends = (
    items: TrendBlock[],
    moduleId: string,
    getNavigationProps: (props: TrendBlock) => TrendNavigationProps
  ) =>
    items.map((props) => (
      <Trend key={props.title} moduleId={moduleId} {...props} {...getNavigationProps(props)} />
    ))

  return (
    <React.Fragment>
      {items.length <= 4 ? (
        <Container isSmallScreen={isSmallScreen} testID="static-trends-module">
          {renderTrends(items, moduleId, getNavigationProps)}
        </Container>
      ) : (
        <ScrollContainer
          horizontal
          isSmallScreen={isSmallScreen}
          contentContainerStyle={{ paddingLeft: designSystem.size.spacing.l }}
          testID="scrollable-trends-module">
          {renderTrends(items, moduleId, getNavigationProps)}
        </ScrollContainer>
      )}
    </React.Fragment>
  )
}

const ScrollContainer = styled.ScrollView<{ isSmallScreen: boolean }>(
  ({ isSmallScreen, theme }) => {
    const mobileGap = isSmallScreen
      ? theme.designSystem.size.spacing.xs
      : theme.designSystem.size.spacing.s
    return {
      flexDirection: 'row',
      gap: theme.isDesktopViewport ? theme.designSystem.size.spacing.l : mobileGap,
      paddingBottom: theme.home.spaceBetweenModules,
    }
  }
)

const Container = styled.View<{ isSmallScreen: boolean }>(({ isSmallScreen, theme }) => {
  const mobileGap = isSmallScreen
    ? theme.designSystem.size.spacing.xs
    : theme.designSystem.size.spacing.s
  return {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.isDesktopViewport ? theme.designSystem.size.spacing.l : mobileGap,
    paddingBottom: theme.home.spaceBetweenModules,
  }
})
