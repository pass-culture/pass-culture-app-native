import React, { FunctionComponent } from 'react'
import { Animated } from 'react-native'

import { SubscribeButtonWithModals } from 'features/home/components/SubscribeButtonWithModals'
import { ThematicHeader, ThematicHeaderType } from 'features/home/types'
import { ContentHeader } from 'ui/components/headers/ContentHeader'

type Props = {
  thematicHeader?: ThematicHeader
  headerTransition: Animated.AnimatedInterpolation<string | number>
  homeId: string
  onBackPress: VoidFunction
}

export const ThematicHomeHeader: FunctionComponent<Props> = ({
  thematicHeader,
  headerTransition,
  homeId,
  onBackPress,
}) => {
  return (
    <ContentHeader
      headerTitle={thematicHeader?.title}
      headerTransition={headerTransition}
      onBackPress={onBackPress}
      RightElement={
        thematicHeader?.type === ThematicHeaderType.Category ? (
          <SubscribeButtonWithModals homeId={homeId} size="small" />
        ) : null
      }
    />
  )
}
