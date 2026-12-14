import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs'
import { useScrollToTop } from '@react-navigation/native'
import React, {
  FunctionComponent,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native'
import {
  IOFlatList as IntersectionObserverFlatlist,
  IOFlatListController,
} from 'react-native-intersection-observer'
import styled, { useTheme } from 'styled-components/native'

import { useAuthContext } from 'features/auth/context/AuthContext'
import { useGetVenuesData } from 'features/home/api/useGetVenuesData'
import { useShowSkeleton } from 'features/home/api/useShowSkeleton'
import { HomeBodyPlaceholder } from 'features/home/components/HomeBodyPlaceholder'
import { HomeModule } from 'features/home/components/modules/HomeModule'
import { enrichModulesWithData } from 'features/home/helpers/enrichModulesWithData'
import { useOnScroll } from 'features/home/pages/helpers/useOnScroll'
import { useGetOffersDataQuery } from 'features/home/queries/useGetOffersDataQuery'
import {
  HomepageModule,
  isArtistPlaylistModule,
  isOffersModule,
  isVenuesModule,
  ThematicHeader,
} from 'features/home/types'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { isCloseToBottom } from 'libs/analytics'
import { analytics } from 'libs/analytics/provider'
import useFunctionOnce from 'libs/hooks/useFunctionOnce'
import { useNetInfoContext } from 'libs/network/NetInfoWrapper'
import { OfflinePage } from 'libs/network/OfflinePage'
import { BatchEvent, BatchEventAttributes, BatchProfile } from 'libs/react-native-batch'
import { ScreenPerformance } from 'performance/ScreenPerformance'
import { useMarkScreenInteractive } from 'performance/useMarkScreenInteractive'
import { useMeasureScreenPerformanceWhenVisible } from 'performance/useMeasureScreenPerformanceWhenVisible'
import { AccessibilityFooter } from 'shared/AccessibilityFooter/AccessibilityFooter'
import { useIsLandscape } from 'shared/useIsLandscape/useIsLandscape'
import { ScrollToTopButton } from 'ui/components/ScrollToTopButton'
import { Spinner } from 'ui/components/Spinner'
import { Page } from 'ui/pages/Page'
import { Spacer } from 'ui/theme'
import { useCustomSafeInsets } from 'ui/theme/useCustomSafeInsets'

import { createInMemoryScreenSeenCountTriggerStorage } from '../api/inMemoryScreenSeenTriggerStorage'
import { getScreenSeenCount, ScreenSeenCount } from '../helpers/getScreenSeenCount'

export type GenericHomeScrollHandler = (event: NativeSyntheticEvent<NativeScrollEvent>) => void

type GenericHomeBaseProps = {
  Header: React.JSX.Element
  HomeBanner?: React.JSX.Element
  modules: HomepageModule[]
  thematicHeader?: ThematicHeader
  shouldDisplayScrollToTop?: boolean
  onScroll?: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => void
  videoModuleId?: string
  statusBar?: React.JSX.Element
  footer?: React.JSX.Element
  screenPerformance?: ScreenPerformance
  trackingOrigin: 'home' | 'search'
  homeId: string
  // Set when the screen is already rendered inside a main landmark (e.g. the Search tab):
  // GenericHome then renders neither its own main nor the web accessibility footer, which must stay out of main
  isInsideMainLandmark?: boolean
}

export type GenericHomeProps = GenericHomeBaseProps &
  (
    | { scrollMode?: 'self'; parentScrollHandlerRef?: never }
    | {
        scrollMode: 'parent'
        parentScrollHandlerRef: React.RefObject<GenericHomeScrollHandler | undefined>
      }
  )

const keyExtractor = (item: HomepageModule, index: number) => item.id + index

const renderModule = (
  { item, index }: { item: HomepageModule; index: number },
  homeId: string,
  videoModuleId?: string,
  trackingOrigin: 'home' | 'search' = 'home'
) => {
  return (
    <HomeModule
      item={item}
      index={index}
      homeEntryId={homeId}
      trackingOrigin={trackingOrigin}
      data={
        isOffersModule(item) || isArtistPlaylistModule(item) || isVenuesModule(item)
          ? item.data
          : undefined
      }
      videoModuleId={videoModuleId}
    />
  )
}

const FooterComponent = ({
  hasShownAll,
  isLandscape,
  footer,
  isEmbedded,
}: {
  hasShownAll: boolean
  isLandscape: boolean
  footer?: React.JSX.Element
  isEmbedded?: boolean
}) => {
  if (hasShownAll && Platform.OS === 'web' && !isEmbedded) {
    return (
      <StyledFooter>
        <AccessibilityFooter withHorizontalMargin />
        <Spacer.TabBar />
      </StyledFooter>
    )
  }
  if (!hasShownAll) {
    return (
      <FooterContainer>
        <Spinner testID="spinner" />
        <HomeBottomSpacer />
      </FooterContainer>
    )
  }
  return (
    <SpacerTabBarContainer isLandscape={isLandscape}>
      {footer}
      <HomeBottomSpacer />
    </SpacerTabBarContainer>
  )
}

const HomeBottomSpacer = () => {
  const { bottom, tabBarHeight } = useCustomSafeInsets()
  const { showTabBar } = useTheme()
  // Homes outside the tab navigator (ThematicHome) have no tab bar to keep clear of, only the system bar
  const isInTabNavigator = useContext(BottomTabBarHeightContext) !== undefined
  const tabBarSpace = showTabBar ? tabBarHeight : 0

  return <BottomSpace testID="homeBottomSpacer" height={isInTabNavigator ? tabBarSpace : bottom} />
}

const BottomSpace = styled.View<{ height: number }>(({ height }) => ({ height }))

const StyledFooter = styled.View(({ theme }) => ({
  paddingTop: theme.designSystem.size.spacing.s,
  paddingBottom: theme.designSystem.size.spacing['3xl'],
}))

const SpacerTabBarContainer = styled.View<{ isLandscape: boolean }>(({ isLandscape, theme }) => ({
  marginBottom: isLandscape
    ? theme.designSystem.size.spacing['3xl']
    : theme.designSystem.size.spacing.xl,
}))

const buildModulesHandlingVideoCarouselPosition = (
  modules: HomepageModule[],
  thematicHeader?: ThematicHeader
) => {
  if (thematicHeader) return modules
  return modules
}

const MODULES_TIMEOUT_VALUE_IN_MS = 3000

const OnlineHome: FunctionComponent<GenericHomeProps> = React.memo(function OnlineHome({
  Header,
  HomeBanner,
  modules,
  thematicHeader,
  shouldDisplayScrollToTop,
  onScroll: givenOnScroll,
  videoModuleId,
  statusBar,
  footer,
  screenPerformance = ScreenPerformance.HOME,
  trackingOrigin = 'home',
  homeId,
  isInsideMainLandmark = false,
  scrollMode = 'self',
  parentScrollHandlerRef,
}) {
  const isHome = trackingOrigin === 'home'
  const mainRole = isInsideMainLandmark ? undefined : AccessibilityRole.MAIN
  useMeasureScreenPerformanceWhenVisible(screenPerformance)
  useMarkScreenInteractive()
  const offersModulesData = useGetOffersDataQuery([
    ...modules.filter(isOffersModule),
    ...modules.filter(isArtistPlaylistModule),
  ])
  const { venuesModulesData } = useGetVenuesData(modules.filter(isVenuesModule))
  const logHasSeenAllModules = useFunctionOnce(
    () => void analytics.logAllModulesSeen(modules.length)
  )

  const trackEventHasSeenAllModules = useFunctionOnce(() => {
    if (!isHome) return

    const attributes = new BatchEventAttributes()
    attributes.put('home_id', homeId)
    attributes.put(
      'home_type',
      thematicHeader ? `thematicHome - ${thematicHeader.type}` : 'mainHome'
    )
    void BatchProfile.trackEvent(BatchEvent.hasSeenAllTheHomepage, attributes)
  })

  const showSkeleton = useShowSkeleton()
  const initialNumToRender = Platform.OS === 'web' ? 30 : 10
  const maxToRenderPerBatch = 6
  const [maxIndex, setMaxIndex] = useState(initialNumToRender)
  const [isLoading, setIsLoading] = useState(false)
  const { height: screenHeight } = useWindowDimensions()
  const modulesIntervalId = useRef<number>(null)
  const { zIndex } = useTheme()
  const isLandscape = useIsLandscape()
  const flatListHeaderStyle = { zIndex: zIndex.header }

  const enrichedModules = useMemo(
    () => enrichModulesWithData(modules, offersModulesData, venuesModulesData).slice(0, maxIndex),
    [modules, offersModulesData, venuesModulesData, maxIndex]
  )

  const scrollRef = useRef<IOFlatListController>(null)
  useScrollToTop(scrollRef as React.RefObject<IOFlatListController>)

  const scrollListenerToThrottle = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      // Load more modules when we are one screen away from the end
      const { nativeEvent } = event
      if (isCloseToBottom({ ...nativeEvent, padding: screenHeight })) {
        if (maxIndex < modules.length) {
          setIsLoading(true)
          setMaxIndex(maxIndex + maxToRenderPerBatch)
        }
      }
      if (
        isHome &&
        scrollMode === 'self' &&
        isCloseToBottom(nativeEvent) &&
        enrichedModules.length === modules.length
      ) {
        trackEventHasSeenAllModules()
        logHasSeenAllModules()
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [modules.length, enrichedModules.length, scrollMode, trackingOrigin]
  )
  const { height } = useWindowDimensions()
  const { isLoggedIn } = useAuthContext()
  const { current: triggerStorage } = useRef(createInMemoryScreenSeenCountTriggerStorage())

  const triggerHasSeenEnoughHomeContent = (screenSeenCount: ScreenSeenCount) => {
    if (!isHome) return

    const attributes = new BatchEventAttributes()
    attributes.put('screen_seen_count', screenSeenCount)
    attributes.put('home_id', homeId)
    attributes.put(
      'home_type',
      thematicHeader ? `thematicHome - ${thematicHeader.type}` : 'mainHome'
    )
    void BatchProfile.trackEvent(BatchEvent.hasSeenEnoughHomeContent, attributes)
  }

  const { checkTrigger } = getScreenSeenCount({
    isLoggedIn,
    screenHeight: height,
    onTrigger: triggerHasSeenEnoughHomeContent,
    triggerStorage,
  })

  const scrollListener = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (givenOnScroll) givenOnScroll(event)
      if (scrollMode === 'self' && isHome) {
        void checkTrigger(event.nativeEvent.contentOffset.y)
      }
    },
    [givenOnScroll, checkTrigger, scrollMode, isHome]
  )

  const { onScroll, scrollButtonTransition } = useOnScroll(scrollListenerToThrottle, scrollListener)

  useEffect(
    function registerParentScrollHandler() {
      if (scrollMode !== 'parent' || !parentScrollHandlerRef) return
      parentScrollHandlerRef.current = onScroll

      return () => {
        if (parentScrollHandlerRef.current === onScroll) {
          parentScrollHandlerRef.current = undefined
        }
      }
    },
    [onScroll, parentScrollHandlerRef, scrollMode]
  )

  const onContentSizeChange = () => setIsLoading(false)

  useEffect(
    function scheduleLoadingMoreModules() {
      // We use this to load more modules, in case the content size doesn't change after the load triggered by onEndReached (i.e. no new modules were shown).
      modulesIntervalId.current = setInterval(() => {
        if (maxIndex < modules.length && isLoading) {
          setMaxIndex(maxIndex + maxToRenderPerBatch)
        } else {
          setIsLoading(false)
        }
      }, MODULES_TIMEOUT_VALUE_IN_MS)

      return () => {
        if (modulesIntervalId.current) {
          clearInterval(modulesIntervalId.current)
          modulesIntervalId.current = null
        }
      }
    },
    [modules.length, isLoading, maxIndex]
  )

  const renderItem = useCallback(
    ({ item, index }: { item: HomepageModule; index: number }) =>
      renderModule({ item, index }, homeId, videoModuleId, trackingOrigin),
    [homeId, trackingOrigin, videoModuleId]
  )

  const modulesToDisplayHandlingVideoCarousel: HomepageModule[] =
    buildModulesHandlingVideoCarouselPosition(enrichedModules, thematicHeader)

  const ListHeader = useMemo(
    () => (
      <View testID="listHeader">
        {Header}
        <PageContent>{HomeBanner}</PageContent>
      </View>
    ),
    [Header, HomeBanner]
  )

  if (scrollMode === 'parent') {
    return (
      <EmbeddedContainer testID="parentScrollHomeContent">
        {showSkeleton ? (
          <View>
            {Header}
            <HomeBodyPlaceholder />
            <Spacer.TabBar />
          </View>
        ) : (
          <View accessibilityRole={mainRole} onLayout={onContentSizeChange}>
            {ListHeader}
            {modulesToDisplayHandlingVideoCarousel.map((item, index) => (
              <View key={keyExtractor(item, index)} testID="parentScrollHomeModule">
                {renderItem({ item, index })}
              </View>
            ))}
            <FooterComponent
              hasShownAll={enrichedModules.length >= modules.length}
              isLandscape={isLandscape}
              footer={footer}
              isEmbedded
            />
          </View>
        )}
        {statusBar ?? null}
      </EmbeddedContainer>
    )
  }

  const renderMainContent = () => (
    <MainContainer accessibilityRole={mainRole}>
      <FlatListContainer
        ref={scrollRef}
        testID="homeBodyScrollView"
        onScroll={onScroll}
        data={modulesToDisplayHandlingVideoCarousel}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        windowSize={5}
        maxToRenderPerBatch={maxToRenderPerBatch}
        ListHeaderComponent={ListHeader}
        ListHeaderComponentStyle={flatListHeaderStyle}
        initialNumToRender={initialNumToRender}
        updateCellsBatchingPeriod={200}
        removeClippedSubviews={false}
        onContentSizeChange={onContentSizeChange}
        scrollEventThrottle={16}
        bounces
      />
    </MainContainer>
  )

  return (
    <Container>
      {showSkeleton ? (
        <ScrollView testID="homeScrollView" bounces={false} scrollEnabled={false}>
          {Header}
          <HomeBodyPlaceholder />
          <Spacer.TabBar />
        </ScrollView>
      ) : null}
      <HomeBodyLoadingContainer hide={showSkeleton}>
        {Platform.OS === 'web' ? (
          <ScrollView
            testID="homeMainScrollView"
            onScroll={onScroll}
            scrollEventThrottle={16}
            bounces>
            {renderMainContent()}
            <FooterComponent
              hasShownAll={enrichedModules.length >= modules.length}
              isLandscape={isLandscape}
              footer={footer}
              isEmbedded={isInsideMainLandmark}
            />
          </ScrollView>
        ) : (
          <FlatListContainer
            accessibilityRole={mainRole}
            ref={scrollRef}
            testID="homeBodyScrollView"
            onScroll={onScroll}
            data={modulesToDisplayHandlingVideoCarousel}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            windowSize={5}
            maxToRenderPerBatch={maxToRenderPerBatch}
            ListFooterComponent={
              <FooterComponent
                hasShownAll={enrichedModules.length >= modules.length}
                isLandscape={isLandscape}
                footer={footer}
              />
            }
            ListHeaderComponent={ListHeader}
            ListHeaderComponentStyle={flatListHeaderStyle}
            initialNumToRender={initialNumToRender}
            updateCellsBatchingPeriod={200}
            removeClippedSubviews={false}
            onContentSizeChange={onContentSizeChange}
            scrollEventThrottle={16}
            bounces
          />
        )}

        {shouldDisplayScrollToTop ? (
          <ScrollToTopContainer>
            <ScrollToTopButton
              transition={scrollButtonTransition}
              onPress={() => {
                scrollRef.current?.scrollToOffset({ offset: 0 })
              }}
            />
            <Spacer.BottomScreen />
          </ScrollToTopContainer>
        ) : null}
      </HomeBodyLoadingContainer>
      {statusBar ?? null}
    </Container>
  )
})

export const GenericHome: FunctionComponent<GenericHomeProps> = (props) => {
  const netInfo = useNetInfoContext()

  if (netInfo.isConnected) {
    return <OnlineHome {...props} />
  }
  return <OfflinePage />
}

const MainContainer = styled.View({
  width: '100%',
})

const HomeBodyLoadingContainer = styled.View<{ hide: boolean }>(({ hide }) => ({
  height: hide ? 0 : '100%',
  flex: 1,
}))

const Container = styled(Page)({
  flexBasis: 1,
  flexGrow: 1,
  flexShrink: 0,
})

const EmbeddedContainer = styled.View({
  width: '100%',
})

const FooterContainer = styled.View(({ theme }) => ({
  paddingTop: theme.designSystem.size.spacing.s,
  paddingBottom: theme.designSystem.size.spacing['3xl'],
}))

const ScrollToTopContainer = styled.View(({ theme }) => ({
  position: 'absolute',
  right: theme.designSystem.size.spacing.xl,
  bottom: theme.designSystem.size.spacing.xl,
  zIndex: theme.zIndex.floatingButton,
}))

// @ts-expect-error - type incompatibility with React 19
const FlatListContainer = styled(IntersectionObserverFlatlist<HomepageModule>)({
  overflow: 'visible',
})

const PageContent = styled.View(({ theme }) => ({
  marginHorizontal: theme.designSystem.size.spacing.xl,
}))
