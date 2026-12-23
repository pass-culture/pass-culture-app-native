import React from 'react'
import { PixelRatio, Platform } from 'react-native'
import styled from 'styled-components/native'

import { BlackGradient } from 'features/home/components/BlackGradient'
import { MarketingBlockProps } from 'features/home/components/modules/marketing/types'
import { accessibilityRoleInternalNavigation } from 'shared/accessibility/helpers/accessibilityRoleInternalNavigation'
import { InternalTouchableLink } from 'ui/components/touchableLink/InternalTouchableLink'
import { All } from 'ui/svg/icons/venueAndCategories/All'
import { getSpacing } from 'ui/theme'
import { RATIO_MARKETING_BLOCK } from 'ui/theme/grid'

export const MarketingBlockContent = ({
  navigateTo,
  onBeforeNavigate,
  AttachedCardComponent,
  backgroundImageUrl,
  accessibilityLabel,
  withGradient,
  gradientHeight,
}: MarketingBlockProps) => {
  return (
    <StyledTouchableLink
      navigateTo={navigateTo}
      onBeforeNavigate={onBeforeNavigate}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRoleInternalNavigation()}>
      <BackgroundImageContainer>
        {backgroundImageUrl ? (
          <ImageBackground source={{ uri: backgroundImageUrl }}>
            {withGradient ? (
              <BlackGradient height={gradientHeight} testID="black-gradient" />
            ) : null}
          </ImageBackground>
        ) : (
          <ImagePlaceholder>
            {withGradient ? (
              <BlackGradient height={gradientHeight} testID="black-gradient" />
            ) : null}
            <StyledAll />
          </ImagePlaceholder>
        )}
        <AttachedOfferCardContainer>{AttachedCardComponent}</AttachedOfferCardContainer>
      </BackgroundImageContainer>
    </StyledTouchableLink>
  )
}

// The block is full width and its parent clips overflow: the focus outline is drawn inside the link
// and the block content is placed below it, so that the outline is not covered (web only)
const StyledTouchableLink = styled(InternalTouchableLink)(({ theme }) => ({
  outlineOffset: -theme.outline.width,
  outlineColor: '-webkit-focus-ring-color',
}))

const BackgroundImageContainer = styled.View(({ theme }) => ({
  maxHeight: getSpacing(118.75),
  height: PixelRatio.roundToNearestPixel(theme.appContentWidth * RATIO_MARKETING_BLOCK),
  backgroundColor: theme.designSystem.color.background.subtle,
  overflow: 'hidden',
  zIndex: Platform.OS === 'web' ? -1 : undefined,
}))

const ImageBackground = styled.ImageBackground({
  height: '100%',
  width: '100%',
  overflow: 'hidden',
})

const ImagePlaceholder = styled.View({
  height: '100%',
  width: '100%',
  alignItems: 'center',
  justifyContent: 'center',
})

const StyledAll = styled(All).attrs(({ theme }) => ({
  size: theme.illustrations.sizes.small,
  color: theme.designSystem.color.icon.subtle,
}))``

const AttachedOfferCardContainer = styled.View(({ theme }) => ({
  padding: theme.designSystem.size.spacing.xl,
  position: 'absolute',
  width: '100%',
  bottom: 0,
}))
