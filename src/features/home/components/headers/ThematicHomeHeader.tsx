import React, { FunctionComponent, Ref } from 'react'
import { Animated, View } from 'react-native'
import styled from 'styled-components/native'

import { SubscribeButtonWithModals } from 'features/home/components/SubscribeButtonWithModals'
import { ThematicHeader, ThematicHeaderType } from 'features/home/types'
import { ContentHeader } from 'ui/components/headers/ContentHeader'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Button } from 'ui/designSystem/Button/Button'
import { Search } from 'ui/svg/icons/Search'

type Props = {
  thematicHeader?: ThematicHeader
  headerTransition: Animated.AnimatedInterpolation<string | number>
  homeId: string
  onBackPress: VoidFunction
  onSearchPress?: VoidFunction
  searchButtonRef?: Ref<View>
}

export const ThematicHomeHeader: FunctionComponent<Props> = ({
  thematicHeader,
  headerTransition,
  homeId,
  onBackPress,
  onSearchPress,
  searchButtonRef,
}) => {
  const subscribeButton =
    thematicHeader?.type === ThematicHeaderType.Category ? (
      <SubscribeButtonWithModals homeId={homeId} />
    ) : null

  return (
    <ContentHeader
      headerTitle={thematicHeader?.title}
      headerTransition={headerTransition}
      onBackPress={onBackPress}
      RightElement={
        onSearchPress ? (
          <RightElementContainer gap={2}>
            <View ref={searchButtonRef} collapsable={false}>
              <Button
                iconButton
                icon={Search}
                onPress={onSearchPress}
                accessibilityLabel="Rechercher dans cette catégorie"
                variant="secondary"
                color="neutral"
              />
            </View>
            {subscribeButton}
          </RightElementContainer>
        ) : (
          subscribeButton
        )
      }
    />
  )
}

const RightElementContainer = styled(ViewGap)({
  flexDirection: 'row',
  alignItems: 'center',
})
