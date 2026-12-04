import React, { useRef } from 'react'
import { FlatList, FlatListProps, ListRenderItemInfo, Platform, View } from 'react-native'
import styled from 'styled-components/native'

import { FadeLeft, FadeRight } from 'features/offer/components/MovieCalendar/MovieCalendar'
import { AbsoluteRoundedButton } from 'ui/components/buttons/AbsoluteRoundedButton'
import { useHorizontalFlatListScroll } from 'ui/hooks/useHorizontalFlatListScroll'
import { useLayout } from 'ui/hooks/useLayout'

type ArrowFlatListProps<T> = FlatListProps<T> & {
  displayFadeBackground?: boolean
}

export const ArrowFlatList = <T,>({
  renderItem,
  displayFadeBackground = true,
  ...props
}: ArrowFlatListProps<T>) => {
  const listRef = useRef<FlatList<T>>(null)
  const isWeb = Platform.OS === 'web'
  const { onLayout: onFlatListLayout } = useLayout()
  const { onLayout: onItemLayout } = useLayout()

  const {
    handleScrollPrevious,
    handleScrollNext,
    onScroll,
    onContentSizeChange,
    onContainerLayout,
    isEnd,
    isStart,
  } = useHorizontalFlatListScroll({
    ref: listRef,
    isActive: isWeb,
  })

  const renderItemWrapper = (renderItemProps: ListRenderItemInfo<T>) => (
    <View onLayout={onItemLayout}>{renderItem?.({ ...renderItemProps })}</View>
  )

  return (
    <View onLayout={onContainerLayout}>
      {isWeb && !isStart ? (
        <ArrowWrapper>
          {displayFadeBackground ? <FadeLeft /> : null}
          <AbsoluteRoundedButton
            direction="left"
            iconName="previous"
            onPress={handleScrollPrevious}
            accessibilityLabel="Faire défiler la liste vers la gauche"
            testID="flat-list-left-arrow"
          />
        </ArrowWrapper>
      ) : null}
      <FlatList
        onLayout={(event) => {
          props.onLayout?.(event)
          onFlatListLayout(event)
        }}
        ref={listRef}
        onScroll={onScroll}
        renderItem={renderItemWrapper}
        onContentSizeChange={onContentSizeChange}
        {...props}
      />
      {isWeb && !isEnd ? (
        <ArrowWrapper>
          {displayFadeBackground ? <FadeRight /> : null}
          <AbsoluteRoundedButton
            direction="right"
            iconName="next"
            onPress={handleScrollNext}
            accessibilityLabel="Faire défiler la liste vers la droite"
            testID="flat-list-right-arrow"
          />
        </ArrowWrapper>
      ) : null}
    </View>
  )
}

const ArrowWrapper = styled.View.attrs({
  pointerEvents: 'box-none',
})({
  zIndex: 2,
  height: '100%',
  position: 'absolute',
  width: '100%',
  justifyContent: 'center',
})
