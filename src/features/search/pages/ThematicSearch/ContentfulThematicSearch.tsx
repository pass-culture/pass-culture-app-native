import React, { FunctionComponent } from 'react'

import { useGetHomepageById } from 'features/home/api/useHomepageData'
import { ThematicContent } from 'features/home/components/ThematicContent'
import { ScreenOrigin } from 'features/location/enums'
import { getSearchHookConfig } from 'features/navigation/navigators/SearchStackNavigator/getSearchHookConfig'
import { useGoBack } from 'features/navigation/useGoBack'
import { ScreenPerformance } from 'performance/ScreenPerformance'

type Props = {
  homeId: string
}

export const ContentfulThematicSearch: FunctionComponent<Props> = ({ homeId }) => {
  const { goBack } = useGoBack(...getSearchHookConfig('SearchLanding'))
  const homepage = useGetHomepageById(homeId)

  return (
    <ThematicContent
      homepage={homepage}
      onBackPress={goBack}
      locationScreenOrigin={ScreenOrigin.SEARCH}
      trackingOrigin="search"
      screenPerformance={ScreenPerformance.THEMATIC_SEARCH}
      // the Search tab already renders the main landmark
      isInsideMainLandmark
    />
  )
}
