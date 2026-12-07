import { FlashListRef } from '@shopify/flash-list'
import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useEffect,
  useState,
} from 'react'
import { View, ViewStyle } from 'react-native'
import { useTheme } from 'styled-components'

import { MovieCalendar } from 'features/offer/components/MovieCalendar/MovieCalendar'
import { useDaysSelector } from 'features/offer/helpers/useDaysSelector/useDaysSelector'
import { Anchor } from 'ui/components/anchor/Anchor'
import { AnchorNames } from 'ui/components/anchor/anchor-name'
import { useScrollToAnchor } from 'ui/components/anchor/AnchorContext'
import { useLayout } from 'ui/hooks/useLayout'

import { handleMovieCalendarScroll } from './helpers/handleMovieCalendarScroll'

type MovieCalendarContextType = {
  selectedDate: Date
  goToDate: (date: Date) => void
  displayCalendar: (shouldDisplayCalendar: boolean) => void
  displayDates: (dates: Date[]) => void
  disableDates: (dates: Date[]) => void
  dates: Date[]
  displaySpecialEventBanner: (shouldDisplaySpecialEventBanner: boolean) => void
}

const MovieCalendarContext = createContext<MovieCalendarContextType | undefined>(undefined)

export const MovieCalendarProvider: React.FC<{
  children: React.ReactNode
  containerStyle?: ViewStyle
  initialDates?: Date[]
  specialEventBannerTitle?: string
  specialEventBannerOnBeforeNavigate?: VoidFunction
}> = ({
  containerStyle,
  children,
  initialDates = [],
  specialEventBannerTitle,
  specialEventBannerOnBeforeNavigate,
}) => {
  const { dates, selectedDate, setSelectedDate, setDates } = useDaysSelector(initialDates)
  const [disabledDates, setDisabledDates] = useState<Date[]>([])
  const flatListRef = useRef<FlashListRef<Date> | null>(null)
  const { width: flatListWidth, onLayout: onFlatListLayout } = useLayout()
  const { width: itemWidth, onLayout: onItemLayout } = useLayout()
  const scrollToAnchor = useScrollToAnchor()
  const [isVisible, setIsVisible] = useState<boolean>(true)
  const [shouldDisplaySpecialEventBanner, setShouldDisplaySpecialEventBanner] =
    useState<boolean>(false)
  const { designSystem } = useTheme()
  const MOVIE_CALENDAR_PADDING = designSystem.size.spacing.xl
  const layoutRef = useRef({ flatListWidth, itemWidth })

  useEffect(() => {
    layoutRef.current = { flatListWidth, itemWidth }
  }, [flatListWidth, itemWidth])

  useEffect(() => {
    const currentIndex = dates.findIndex(
      (date) => (date as Date).toDateString() === selectedDate.toDateString()
    )

    const { offset } = handleMovieCalendarScroll(
      currentIndex,
      layoutRef.current.flatListWidth,
      layoutRef.current.itemWidth,
      MOVIE_CALENDAR_PADDING
    )

    flatListRef.current?.scrollToOffset({
      animated: true,
      offset,
    })
  }, [selectedDate, dates, MOVIE_CALENDAR_PADDING])

  useEffect(() => {
    if (flatListRef?.current) {
      flatListRef.current?.scrollToOffset({ offset: 0 })
    }
  }, [flatListRef])

  const goToDate = useCallback(
    (date: Date) => {
      scrollToAnchor('movie-calendar')
      setSelectedDate(date)
    },
    [scrollToAnchor, setSelectedDate]
  )

  const displayDates = useCallback(
    (dates: Date[]) => {
      setDates(dates)
    },
    [setDates]
  )

  const value = useMemo(
    () => ({
      dates,
      selectedDate,
      goToDate,
      displayCalendar: setIsVisible,
      displayDates,
      disableDates: setDisabledDates,
      displaySpecialEventBanner: setShouldDisplaySpecialEventBanner,
    }),
    [dates, selectedDate, goToDate, displayDates]
  )

  return (
    <MovieCalendarContext.Provider value={value}>
      {isVisible ? (
        <View style={containerStyle}>
          <Anchor name={AnchorNames.MOVIE_CALENDAR}>
            <MovieCalendar
              dates={dates}
              selectedDate={selectedDate}
              disabledDates={disabledDates}
              onTabChange={setSelectedDate}
              listRef={flatListRef}
              listWidth={flatListWidth}
              onFlatListLayout={onFlatListLayout}
              itemWidth={itemWidth}
              onItemLayout={onItemLayout}
              shouldDisplaySpecialEventBanner={shouldDisplaySpecialEventBanner}
              specialEventBannerTitle={specialEventBannerTitle}
              specialEventBannerOnBeforeNavigate={specialEventBannerOnBeforeNavigate}
            />
          </Anchor>
        </View>
      ) : null}
      {children}
    </MovieCalendarContext.Provider>
  )
}

export const useMovieCalendar = (): MovieCalendarContextType => {
  const context = useContext(MovieCalendarContext)
  if (context === undefined) {
    throw new Error('useMovieCalendar must be used within a MovieCalendarProvider')
  }
  return context
}

export const useDisableCalendarDates = (dates: Date[]) => {
  const context = useContext(MovieCalendarContext)
  if (context === undefined) {
    throw new Error('useDisableCalendarDates must be used within a MovieCalendarProvider')
  }

  useEffect(() => {
    context.disableDates(dates)
  }, [context, dates])
}

export const useDisplayCalendar = (shouldDisplayCalendar: boolean) => {
  const context = useContext(MovieCalendarContext)
  if (context === undefined) {
    throw new Error('useDisplayCalendar must be used within a MovieCalendarProvider')
  }

  useEffect(() => {
    context.displayCalendar(shouldDisplayCalendar)
  }, [context, shouldDisplayCalendar])
}

export const useDisplaySpecialEventBanner = (shouldDisplaySpecialEventBanner: boolean) => {
  const context = useContext(MovieCalendarContext)
  if (context === undefined) {
    throw new Error('useDisplaySpecialEventBanner must be used within a MovieCalendarProvider')
  }

  useEffect(() => {
    context.displaySpecialEventBanner(shouldDisplaySpecialEventBanner)
  }, [context, shouldDisplaySpecialEventBanner])
}
