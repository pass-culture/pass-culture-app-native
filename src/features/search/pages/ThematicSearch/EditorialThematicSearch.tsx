import React, { FunctionComponent } from 'react'

import { SearchGroupNameEnumv2 } from 'api/gen'
import { useGetHomepageById } from 'features/home/api/useHomepageData'
import { ThematicContent } from 'features/home/components/ThematicContent'
import { ScreenOrigin } from 'features/location/enums'
import { getSearchHookConfig } from 'features/navigation/navigators/SearchStackNavigator/getSearchHookConfig'
import { useGoBack } from 'features/navigation/useGoBack'
import { useSearch } from 'features/search/context/SearchWrapper'
import { ThematicSearchBar } from 'features/search/pages/ThematicSearch/ThematicSearchBar'
import { ScreenPerformance } from 'performance/ScreenPerformance'
import { Page } from 'ui/pages/Page'

type Props = {
  homeId: string
  offerCategories: SearchGroupNameEnumv2[]
  title: string
}

export const EditorialThematicSearch: FunctionComponent<Props> = ({
  homeId,
  offerCategories,
  title,
}) => {
  const { goBack } = useGoBack(...getSearchHookConfig('SearchLanding'))
  const homepage = useGetHomepageById(homeId)
  const { isFocusOnSuggestions, showSuggestions } = useSearch()

  // The search bar is only displayed while typing: its own back arrow brings back the thematic content
  if (isFocusOnSuggestions) {
    return (
      <Page>
        <ThematicSearchBar offerCategories={offerCategories} title={title} autoFocus />
      </Page>
    )
  }

  return (
    <ThematicContent
      homepage={homepage}
      onBackPress={goBack}
      onSearchPress={showSuggestions}
      locationScreenOrigin={ScreenOrigin.SEARCH}
      trackingOrigin="search"
      screenPerformance={ScreenPerformance.THEMATIC_SEARCH}
      // the Search tab already renders the main landmark
      isInsideMainLandmark
    />
  )
}
