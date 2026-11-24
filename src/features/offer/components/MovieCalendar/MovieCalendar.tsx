import { FlashList, FlashListRef } from '@shopify/flash-list'
import { differenceInCalendarDays } from 'date-fns'
import React, { Ref, useCallback } from 'react'
import { LayoutChangeEvent, Platform, View } from 'react-native'
import styled, { useTheme } from 'styled-components/native'

import { MovieCalendarBottomBar } from 'features/offer/components/MovieCalendar/components/MovieCalendarBottomBar'
import { MovieCalendarDay } from 'features/offer/components/MovieCalendar/components/MovieCalendarDay'
import { getSpecialEventBannerLinks } from 'features/offer/helpers/getSpecialEventBannerLinks'
import { AbsoluteRoundedButton } from 'ui/components/buttons/AbsoluteRoundedButton'
import { FadeLeft, FadeRight } from 'ui/components/FadeComponent'
import { Banner } from 'ui/designSystem/Banner/Banner'
import { BannerType } from 'ui/designSystem/Banner/enums'
import { useHorizontalFlatListScroll } from 'ui/hooks/useHorizontalFlatListScroll'
import { InfoPlain } from 'ui/svg/icons/InfoPlain'

import { handleMovieCalendarScroll } from '../MoviesScreeningCalendar/helpers/handleMovieCalendarScroll'

type Props = {
  dates: Date[]
  selectedDate: Date | undefined
  onTabChange: (date: Date) => void
  listRef: Ref<FlashListRef<Date>> | null
  disabledDates?: Date[]
  listWidth?: number
  onFlatListLayout?: (event: LayoutChangeEvent) => void
  itemWidth?: number
  onItemLayout?: (event: LayoutChangeEvent) => void
  shouldDisplaySpecialEventBanner?: boolean
  specialEventBannerTitle?: string
  specialEventBannerOnBeforeNavigate?: VoidFunction
}

export const MovieCalendar: React.FC<Props> = ({
  dates,
  selectedDate,
  onTabChange,
  listRef,
  listWidth,
  onFlatListLayout,
  itemWidth,
  onItemLayout,
  disabledDates,
  shouldDisplaySpecialEventBanner,
  specialEventBannerTitle,
  specialEventBannerOnBeforeNavigate,
}) => {
  const isWeb = Platform.OS === 'web'
  const { designSystem } = useTheme()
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
  const MOVIE_CALENDAR_PADDING = designSystem.size.spacing.xl

  const scrollToMiddleElement = useCallback(
    (currentIndex: number) => {
      if (!listWidth || !itemWidth) return
      const { offset } = handleMovieCalendarScroll(
        currentIndex,
        listWidth,
        itemWidth,
        MOVIE_CALENDAR_PADDING
      )

      if (listRef && 'current' in listRef) {
        listRef.current?.scrollToOffset({
          animated: true,
          offset,
        })
      }
    },
    [listWidth, itemWidth, MOVIE_CALENDAR_PADDING, listRef]
  )

  const onInternalTabChange = useCallback(
    (date: Date) => {
      const currentIndex = differenceInCalendarDays(date, new Date())
      onTabChange(date)
      scrollToMiddleElement(currentIndex)
    },
    [onTabChange, scrollToMiddleElement]
  )

  return (
    <React.Fragment>
      {shouldDisplaySpecialEventBanner && specialEventBannerTitle ? (
        <SpecialEventBannerContainer>
          <Banner
            type={BannerType.DEFAULT}
            label={specialEventBannerTitle}
            links={getSpecialEventBannerLinks(specialEventBannerOnBeforeNavigate)}
            Icon={InfoPlain}
          />
        </SpecialEventBannerContainer>
      ) : null}
      <View onLayout={onContainerLayout}>
        <MovieCalendarBottomBar />
        {isWeb && !isStart ? (
          <AbsoluteRoundedButton
            direction="left"
            iconName="previous"
            onPress={handleScrollPrevious}
            accessibilityLabel="Faire défiler le calendrier vers la gauche"
            testID="movie-calendar-left-arrow"
          />
        ) : null}
        <View>
          <FlashList
            onLayout={onFlatListLayout}
            ref={listRef}
            data={dates}
            horizontal
            contentContainerStyle={{ paddingHorizontal: MOVIE_CALENDAR_PADDING }}
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            onContentSizeChange={onContentSizeChange}
            testID="movie-calendar-flat-list"
            renderItem={({ item: date }) => (
              <MovieCalendarDay
                onLayout={onItemLayout}
                date={date}
                selectedDate={selectedDate}
                onTabChange={onInternalTabChange}
                disabled={disabledDates?.map((d) => d.getTime()).includes(date.getTime())}
              />
            )}
          />
          {isWeb ? (
            <React.Fragment>
              <FadeLeft /> <FadeRight />
            </React.Fragment>
          ) : null}
        </View>
        {isWeb && !isEnd ? (
          <AbsoluteRoundedButton
            direction="right"
            iconName="next"
            onPress={handleScrollNext}
            accessibilityLabel="Faire défiler le calendrier vers la droite"
            testID="movie-calendar-right-arrow"
          />
        ) : null}
      </View>
    </React.Fragment>
  )
}

const SpecialEventBannerContainer = styled.View(({ theme }) => ({
  marginHorizontal: theme.contentPage.marginHorizontal,
  marginBottom: theme.designSystem.size.spacing.l,
}))
