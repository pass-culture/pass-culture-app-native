import { FlashListProps, FlashListRef } from '@shopify/flash-list'
import React, { isValidElement, Ref, useEffect, useEffectEvent, useRef } from 'react'
import { NativeScrollEvent, NativeSyntheticEvent, ScrollView, View } from 'react-native'
import styled from 'styled-components/native'

import {
  ObserveItem,
  useViewableItemsObserver,
} from 'ui/components/AccessibleFlashList/useViewableItemsObserver'
import { Li } from 'ui/components/Li'
import { VerticalUl } from 'ui/components/Ul'

const DEFAULT_END_REACHED_THRESHOLD = 0.5
const SCROLL_EVENT_THROTTLE = 16

type Props<T> = FlashListProps<T> & { ref?: Ref<FlashListRef<T>> }

export const AccessibleFlashList = <T,>({
  data,
  renderItem,
  keyExtractor,
  extraData,
  ListHeaderComponent,
  ListFooterComponent,
  ListEmptyComponent,
  ItemSeparatorComponent,
  onEndReached,
  onEndReachedThreshold,
  onViewableItemsChanged,
  viewabilityConfig,
  onScroll,
  ref: _ref,
  accessibilityRole: _accessibilityRole,
  role: _role,
  maintainVisibleContentPosition: _maintainVisibleContentPosition,
  ...scrollViewProps
}: Props<T>) => {
  const observeItem = useViewableItemsObserver({ viewabilityConfig, onViewableItemsChanged })
  const isNearEndRef = useRef(false)
  const items = data ?? []

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    onScroll?.(event)
    if (!onEndReached) return

    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent
    const threshold =
      (onEndReachedThreshold ?? DEFAULT_END_REACHED_THRESHOLD) * layoutMeasurement.height
    const isNearEnd = layoutMeasurement.height + contentOffset.y >= contentSize.height - threshold
    if (isNearEnd && !isNearEndRef.current) onEndReached()
    isNearEndRef.current = isNearEnd
  }

  return (
    <StyledScrollView
      scrollEventThrottle={SCROLL_EVENT_THROTTLE}
      {...scrollViewProps}
      onScroll={handleScroll}>
      {renderListComponent(ListHeaderComponent)}
      {items.length ? (
        <VerticalUl>
          {items.map((item, index) => {
            const key = keyExtractor?.(item, index) ?? String(index)
            return (
              <AccessibleFlashListItem
                key={key}
                itemKey={key}
                item={item}
                index={index}
                trailingItem={items[index + 1]}
                extraData={extraData}
                renderItem={renderItem}
                ItemSeparatorComponent={ItemSeparatorComponent}
                observeItem={observeItem}
              />
            )
          })}
        </VerticalUl>
      ) : (
        renderListComponent(ListEmptyComponent)
      )}
      {renderListComponent(ListFooterComponent)}
    </StyledScrollView>
  )
}

type ItemProps<T> = Pick<
  FlashListProps<T>,
  'renderItem' | 'extraData' | 'ItemSeparatorComponent'
> & {
  item: T
  itemKey: string
  index: number
  trailingItem: T | undefined
  observeItem: ObserveItem<T>
}

const AccessibleFlashListItem = <T,>({
  item,
  itemKey,
  index,
  trailingItem,
  extraData,
  renderItem,
  ItemSeparatorComponent,
  observeItem,
}: ItemProps<T>) => {
  const cellRef = useRef<View>(null)
  const getViewToken = useEffectEvent(() => ({ item, key: itemKey, index }))

  useEffect(
    function observeItemViewability() {
      const cell = cellRef.current as unknown as Element | null
      if (!cell) return
      return observeItem(cell, getViewToken)
    },
    [observeItem]
  )

  return (
    <Li>
      <View ref={cellRef}>
        {renderItem?.({ item, index, target: 'Cell', extraData })}
        {ItemSeparatorComponent && trailingItem !== undefined ? (
          <ItemSeparatorComponent leadingItem={item} trailingItem={trailingItem} />
        ) : null}
      </View>
    </Li>
  )
}

const renderListComponent = (Component: FlashListProps<unknown>['ListHeaderComponent']) => {
  if (!Component) return null
  return isValidElement(Component) ? Component : <Component />
}

const StyledScrollView = styled(ScrollView)({
  flex: 1,
})
