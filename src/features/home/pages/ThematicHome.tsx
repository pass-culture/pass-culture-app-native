import { useNavigation, useRoute } from '@react-navigation/native'
import React, { FunctionComponent, useEffect } from 'react'

import { useGetHomepageById } from 'features/home/api/useHomepageData'
import { ThematicContent } from 'features/home/components/ThematicContent'
import { useSpectacleVivantAdjustEvents } from 'features/home/pages/helpers/useSpectacleVivantAdjustEvents'
import { ScreenOrigin } from 'features/location/enums'
import { UseNavigationType, UseRouteType } from 'features/navigation/navigators/RootNavigator/types'
import { homeNavigationConfig } from 'features/navigation/TabBar/helpers'
import { useGoBack } from 'features/navigation/useGoBack'
import { analytics } from 'libs/analytics/provider'
import { LocationMode } from 'libs/location/types'
import { locationActions } from 'libs/locationV2/location.store'
import { ScreenPerformance } from 'performance/ScreenPerformance'
import { useMeasureScreenPerformanceWhenVisible } from 'performance/useMeasureScreenPerformanceWhenVisible'

export const ThematicHome: FunctionComponent = () => {
  const {
    params: {
      from,
      latitude,
      longitude,
      videoModuleId,
      homeId: requestHomeId,
      moduleId,
      moduleListId,
      moduleItemId,
    },
  } = useRoute<UseRouteType<'ThematicHome'>>()
  const { goBack } = useGoBack(...homeNavigationConfig)
  const isFromDeeplink = from === 'deeplink'
  const { navigate } = useNavigation<UseNavigationType>()
  useMeasureScreenPerformanceWhenVisible(ScreenPerformance.THEMATIC_HOME)

  // if homepage fails to be fetched, `homeId` should not be `requestHomeId`, it would mislead tracker's data
  const homepage = useGetHomepageById(requestHomeId)
  const { id: homeId } = homepage
  useSpectacleVivantAdjustEvents(homeId)
  const { setLocationMode: setSelectedLocationMode, setPlace } = locationActions

  useEffect(
    function logConsultThematicHome() {
      if (!homeId) {
        return
      }
      void analytics.logConsultThematicHome({
        homeEntryId: homeId,
        from,
        moduleId,
        moduleListId,
        moduleItemId,
      })
    },
    [from, homeId, moduleId, moduleItemId, moduleListId]
  )

  const hasLocationUrlParams = !!(latitude && longitude)

  useEffect(
    function applyLocationFromUrlParams() {
      if (hasLocationUrlParams) {
        setSelectedLocationMode(LocationMode.AROUND_PLACE)
        setPlace({
          label: 'Géolocalisation',
          geolocation: {
            latitude,
            longitude,
          },
          info: '',
        })
      }
    },
    [hasLocationUrlParams, latitude, longitude, setPlace, setSelectedLocationMode]
  )

  const handleBackPress = () => {
    if (isFromDeeplink) {
      navigate(...homeNavigationConfig)
    } else {
      goBack()
    }
  }

  return (
    <ThematicContent
      homepage={homepage}
      onBackPress={handleBackPress}
      locationScreenOrigin={ScreenOrigin.THEMATIC_HOME}
      trackingOrigin="home"
      videoModuleId={videoModuleId}
    />
  )
}
