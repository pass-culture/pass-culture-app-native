import React, { FunctionComponent, Ref } from 'react'
import { Animated, Platform, View } from 'react-native'
import styled, { useTheme } from 'styled-components/native'

import {
  MOBILE_HEADER_HEIGHT as ANIMATED_CATEGORY_HEADER_PLACEHOLDER_HEIGHT,
  AnimatedCategoryThematicHomeHeader,
} from 'features/home/components/headers/AnimatedCategoryThematicHomeHeader'
import {
  MOBILE_HEADER_HEIGHT as ANIMATED_HIGHLIGHT_HEADER_PLACEHOLDER_HEIGHT,
  AnimatedHighlightThematicHomeHeader,
} from 'features/home/components/headers/AnimatedHighlightThematicHomeHeader'
import { CategoryThematicHomeHeader } from 'features/home/components/headers/CategoryThematicHomeHeader'
import { DefaultThematicHomeHeader } from 'features/home/components/headers/DefaultThematicHomeHeader'
import { Introduction } from 'features/home/components/headers/highlightThematic/Introduction'
import { HighlightThematicHomeHeader } from 'features/home/components/headers/HighlightThematicHomeHeader'
import { ThematicHomeHeader } from 'features/home/components/headers/ThematicHomeHeader'
import { GenericHome } from 'features/home/pages/GenericHome'
import { Homepage, ThematicHeader, ThematicHeaderType } from 'features/home/types'
import { LocationWidgetBadge } from 'features/location/components/LocationWidgetBadge'
import { ScreenOrigin } from 'features/location/enums'
import { useUserLocation } from 'libs/location/location.store'
import { ScreenPerformance } from 'performance/ScreenPerformance'
import { useMobileFontScaleToDisplay } from 'shared/accessibility/helpers/zoomHelpers'
import { useOpacityTransition } from 'ui/animations/helpers/useOpacityTransition'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Page } from 'ui/pages/Page'
import { getSpacing, Typo } from 'ui/theme'

type Props = {
  homepage: Homepage
  onBackPress: VoidFunction
  onSearchPress?: VoidFunction
  searchButtonRef?: Ref<View>
  locationScreenOrigin: ScreenOrigin
  trackingOrigin: 'home' | 'search'
  screenPerformance?: ScreenPerformance
  isInsideMainLandmark?: boolean
  videoModuleId?: string
}

export const ThematicContent: FunctionComponent<Props> = ({
  homepage: { id: homeId, modules, thematicHeader },
  onBackPress,
  onSearchPress,
  searchButtonRef,
  locationScreenOrigin,
  trackingOrigin,
  screenPerformance,
  isInsideMainLandmark,
  videoModuleId,
}) => {
  const userLocation = useUserLocation()

  const { onScroll, headerTransition, gradientTranslation, viewTranslation, imageAnimatedHeight } =
    useOpacityTransition({
      headerHeight:
        thematicHeader?.type === ThematicHeaderType.Highlight
          ? getSpacing(ANIMATED_HIGHLIGHT_HEADER_PLACEHOLDER_HEIGHT)
          : getSpacing(ANIMATED_CATEGORY_HEADER_PLACEHOLDER_HEIGHT),
    })

  const getFooterPlaceholderHeight = () => {
    if (thematicHeader?.type === ThematicHeaderType.Category) return 0
    return userLocation ? getSpacing(150) : getSpacing(200)
  }

  const Footer = useMobileFontScaleToDisplay({
    default: undefined,
    at200PercentZoom: <FooterPlaceholder height={getFooterPlaceholderHeight()} />,
  })

  return (
    <Page>
      <GenericHome
        modules={modules}
        homeId={homeId}
        thematicHeader={thematicHeader}
        Header={
          <ListHeader
            homeId={homeId}
            thematicHeader={thematicHeader}
            locationScreenOrigin={locationScreenOrigin}
          />
        }
        shouldDisplayScrollToTop
        onScroll={onScroll}
        videoModuleId={videoModuleId}
        footer={Footer}
        trackingOrigin={trackingOrigin}
        screenPerformance={screenPerformance}
        isInsideMainLandmark={isInsideMainLandmark}
      />

      {/* ThematicHomeHeader is called after Body to implement the BlurView for iOS */}
      <ThematicHomeHeader
        thematicHeader={thematicHeader}
        headerTransition={headerTransition}
        homeId={homeId}
        onBackPress={onBackPress}
        onSearchPress={onSearchPress}
        searchButtonRef={searchButtonRef}
      />
      {/* Animated header is called only for iOS */}
      {Platform.OS === 'ios' ? (
        <React.Fragment>
          {thematicHeader?.type === ThematicHeaderType.Highlight ? (
            <AnimatedHeader style={{ transform: [{ translateY: viewTranslation }] }}>
              <AnimatedHighlightThematicHomeHeader
                {...thematicHeader}
                gradientTranslation={gradientTranslation}
                imageAnimatedHeight={imageAnimatedHeight}
              />
            </AnimatedHeader>
          ) : null}

          {thematicHeader?.type === ThematicHeaderType.Category ? (
            <AnimatedHeader style={{ transform: [{ translateY: viewTranslation }] }}>
              <AnimatedCategoryThematicHomeHeader
                {...thematicHeader}
                homeId={homeId}
                gradientTranslation={gradientTranslation}
                imageAnimatedHeight={imageAnimatedHeight}
              />
            </AnimatedHeader>
          ) : null}
        </React.Fragment>
      ) : null}
    </Page>
  )
}

const SubHeader: FunctionComponent<{ homeId: string; thematicHeader?: ThematicHeader }> = ({
  homeId,
  thematicHeader,
}) => {
  const { designSystem } = useTheme()
  const marginTopHeader = designSystem.size.spacing.xl

  const titles = useMobileFontScaleToDisplay({
    at200PercentZoom: (
      <TitlesContainer gap={designSystem.size.spacing.xs}>
        {thematicHeader?.subtitle ? <Typo.Title4>{thematicHeader.subtitle}</Typo.Title4> : null}
        <Typo.Title1>{thematicHeader?.title}</Typo.Title1>
      </TitlesContainer>
    ),
    default: undefined,
  })

  if (thematicHeader?.type === ThematicHeaderType.Highlight) {
    if (Platform.OS === 'ios') {
      return (
        <IntroductionContainer marginTopHeader={marginTopHeader}>
          {titles}
          {thematicHeader.introductionTitle && thematicHeader.introductionParagraph ? (
            <Introduction
              title={thematicHeader.introductionTitle}
              paragraph={thematicHeader.introductionParagraph}
            />
          ) : null}
        </IntroductionContainer>
      )
    }
    return <HighlightThematicHomeHeader {...thematicHeader} />
  }

  if (thematicHeader?.type === ThematicHeaderType.Category) {
    if (Platform.OS === 'ios') {
      return (
        <React.Fragment>
          <Placeholder marginTopHeader={marginTopHeader} />
          {titles}
        </React.Fragment>
      )
    }

    return (
      <CategoryThematicHomeHeader
        title={thematicHeader.title}
        titleParts={thematicHeader.titleParts}
        subtitle={thematicHeader.subtitle}
        color={thematicHeader.color}
        imageUrl={thematicHeader.imageUrl}
        illustrationName={thematicHeader.illustrationName}
        homeId={homeId}
      />
    )
  }

  return (
    <SubHeaderContainer>
      <DefaultThematicHomeHeader
        headerTitle={thematicHeader?.title}
        headerSubtitle={thematicHeader?.subtitle}
      />
    </SubHeaderContainer>
  )
}

const ListHeader: FunctionComponent<{
  homeId: string
  thematicHeader?: ThematicHeader
  locationScreenOrigin: ScreenOrigin
}> = ({ homeId, thematicHeader, locationScreenOrigin }) => (
  <React.Fragment>
    <SubHeader homeId={homeId} thematicHeader={thematicHeader} />
    <LocationWidgetContainer>
      <LocationWidgetBadge screenOrigin={locationScreenOrigin} />
    </LocationWidgetContainer>
  </React.Fragment>
)

const LocationWidgetContainer = styled.View(({ theme }) => ({
  flexDirection: 'row',
  marginHorizontal: theme.designSystem.size.spacing.xl,
  marginBottom: theme.designSystem.size.spacing.xl,
}))

const FooterPlaceholder = styled.View<{ height: number }>(({ height }) => ({
  height,
}))

const AnimatedHeaderContainer = styled.View({
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
})

const AnimatedHeader = Animated.createAnimatedComponent(AnimatedHeaderContainer)

const TitlesContainer = styled(ViewGap)(({ theme }) => ({
  paddingHorizontal: theme.designSystem.size.spacing.xl,
}))

const SubHeaderContainer = styled.View({
  flexGrow: 1,
  flexShrink: 0,
})

const IntroductionContainer = styled.View<{ marginTopHeader: number }>(({ marginTopHeader }) => ({
  marginTop: getSpacing(ANIMATED_HIGHLIGHT_HEADER_PLACEHOLDER_HEIGHT) + marginTopHeader,
}))

const Placeholder = styled.View<{ marginTopHeader: number }>(({ marginTopHeader }) => ({
  height: getSpacing(ANIMATED_CATEGORY_HEADER_PLACEHOLDER_HEIGHT) + marginTopHeader,
}))
