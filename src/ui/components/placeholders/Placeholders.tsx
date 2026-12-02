import React, { FC } from 'react'
import { View } from 'react-native'
import styled, { useTheme } from 'styled-components/native'

import { FavoriteActionsContainer } from 'features/favorites/components/FavoriteActions'
import { SkeletonTile } from 'ui/components/placeholders/SkeletonTile'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { getSpacing, LENGTH_XS, LENGTH_XXS } from 'ui/theme'
import { AVATAR_SMALL } from 'ui/theme/constants'

const imageWidth = getSpacing(16)
const imageHeight = getSpacing(24) // ratio 2/3

const bookingImageWidth = getSpacing(18)
const bookingImageHeight = getSpacing(28)

const BasePlaceholder = (props: {
  height: number
  width?: number
  radius?: number
  fullWidth?: boolean
}) => {
  const { designSystem } = useTheme()
  return (
    <SkeletonTile
      borderRadius={props.radius ?? designSystem.size.borderRadius.s}
      height={props.height}
      width={props.width ?? 0}
      fullWidth={props.fullWidth}
    />
  )
}

export const TextPlaceholder = ({
  width,
  height,
  marginBottom,
  fullWidth,
}: {
  width?: number
  height?: number
  marginBottom?: number
  fullWidth?: boolean
}) => {
  const { designSystem } = useTheme()
  return (
    <TextPlaceholderContainer marginBottom={marginBottom}>
      <SkeletonTile
        borderRadius={designSystem.size.borderRadius.s}
        height={height ?? designSystem.size.spacing.m}
        width={width ?? 0}
        fullWidth={fullWidth}
      />
    </TextPlaceholderContainer>
  )
}

export const HeaderSearchResultsPlaceholder: FC = () => {
  const { designSystem } = useTheme()
  return (
    <React.Fragment>
      <TitleContainer>
        <TextPlaceholder height={designSystem.size.spacing.xl} width={getSpacing(50)} />
      </TitleContainer>
      <NumberOfResultsPlaceholder />
    </React.Fragment>
  )
}

export const NumberOfResultsPlaceholder = ({ marginTop }: { marginTop?: number } = {}) => {
  const { designSystem } = useTheme()
  return (
    <Container marginTop={marginTop}>
      <SkeletonTile
        width={getSpacing(20)}
        height={designSystem.size.spacing.m}
        borderRadius={designSystem.size.borderRadius.s}
      />
    </Container>
  )
}

export const NumberOfBookingsPlaceholder = () => {
  const { designSystem } = useTheme()
  return (
    <Container>
      <SkeletonTile
        width={getSpacing(42)}
        height={designSystem.size.spacing.m}
        borderRadius={designSystem.size.borderRadius.s}
      />
    </Container>
  )
}

export const HitPlaceholder = () => {
  const { designSystem } = useTheme()
  return (
    <Row gap={4}>
      <BasePlaceholder height={imageHeight} width={imageWidth} />
      <View>
        <TextPlaceholder width={getSpacing(60)} marginBottom={3} />
        <TextPlaceholder width={getSpacing(30)} marginBottom={1} />
        <TextPlaceholder width={getSpacing(40)} marginBottom={2} />
        <TextPlaceholder width={designSystem.size.spacing['2xl']} />
      </View>
    </Row>
  )
}

export const BookingHitPlaceholder = () => {
  const { designSystem } = useTheme()
  return (
    <Row gap={4}>
      <BasePlaceholder height={bookingImageHeight} width={bookingImageWidth} />
      <View>
        <TextPlaceholder width={getSpacing(60)} marginBottom={1} />
        <TextPlaceholder width={getSpacing(30)} marginBottom={7} />
        <TextPlaceholder width={getSpacing(24)} marginBottom={3} />
        <TextPlaceholder width={designSystem.size.spacing['2xl']} marginBottom={2} />
      </View>
    </Row>
  )
}

export const FavoriteOfferHitPlaceholder = () => {
  const { designSystem } = useTheme()
  return (
    <ViewGap gap={4} testID="FavoriteOfferPlaceholder">
      <Row gap={4}>
        <BasePlaceholder height={imageHeight} width={imageWidth} />
        <View>
          <TextPlaceholder width={getSpacing(60)} marginBottom={3} />
          <TextPlaceholder width={getSpacing(30)} marginBottom={1} />
          <TextPlaceholder width={getSpacing(40)} marginBottom={2} />
          <TextPlaceholder width={designSystem.size.spacing['2xl']} />
        </View>
      </Row>
      <OfferFavoriteActionsPlaceholder />
    </ViewGap>
  )
}

const OfferFavoriteActionsPlaceholder = () => {
  const { designSystem } = useTheme()
  return (
    <FavoriteActionsContainer gap={2}>
      <BasePlaceholder
        radius={designSystem.size.borderRadius.m}
        height={designSystem.size.spacing['3xl']}
        width={getSpacing(36)}
      />
      <IconActionPlaceholder />
      <IconActionPlaceholder />
    </FavoriteActionsContainer>
  )
}

const CompactFavoriteActionsPlaceholder = () => (
  <FavoriteActionsContainer gap={2}>
    <IconActionPlaceholder />
    <IconActionPlaceholder />
  </FavoriteActionsContainer>
)

const IconActionPlaceholder = () => {
  const { designSystem } = useTheme()
  return (
    <BasePlaceholder
      radius={designSystem.size.borderRadius.m}
      height={designSystem.size.spacing['3xl']}
      width={designSystem.size.spacing['3xl']}
    />
  )
}

export const FavoriteVenueHitPlaceholder = () => {
  const { designSystem } = useTheme()
  return (
    <ViewGap gap={4} testID="FavoriteVenuePlaceholder">
      <Row gap={2}>
        <BasePlaceholder
          height={designSystem.size.image['2xs']}
          width={designSystem.size.image['2xs']}
        />
        <FavoriteArtistVenueTextPlaceholder />
      </Row>
      <CompactFavoriteActionsPlaceholder />
    </ViewGap>
  )
}

export const FavoriteArtistHitPlaceholder = () => {
  const { designSystem } = useTheme()
  return (
    <ViewGap gap={4} testID="FavoriteArtistPlaceholder">
      <Row gap={2}>
        <BasePlaceholder
          height={designSystem.size.image['2xs']}
          width={designSystem.size.image['2xs']}
          radius={designSystem.size.image['2xs'] * 0.5}
        />
        <FavoriteArtistVenueTextPlaceholder />
      </Row>
      <CompactFavoriteActionsPlaceholder />
    </ViewGap>
  )
}

const FavoriteArtistVenueTextPlaceholder = () => {
  const { designSystem, isDesktopViewport, isTabletViewport } = useTheme()
  const isDesktopOrTablet = !!isDesktopViewport || !!isTabletViewport
  const textWidth = isDesktopOrTablet ? getSpacing(74) : undefined
  const textHeight = designSystem.size.spacing['3xl']

  return (
    <FavoriteArtistVenueTextContainer isDesktopOrTablet={isDesktopOrTablet}>
      <TextPlaceholder width={textWidth} height={textHeight} fullWidth={!isDesktopOrTablet} />
    </FavoriteArtistVenueTextContainer>
  )
}

export const VenueHitPlaceholder = () => {
  return (
    <ViewGap gap={2}>
      <BasePlaceholder height={LENGTH_XXS} width={LENGTH_XS} />
      <View>
        <TextPlaceholder width={getSpacing(35)} marginBottom={1} />
        <TextPlaceholder width={getSpacing(30)} marginBottom={7} />
      </View>
    </ViewGap>
  )
}

export const ArtistHitPlaceholder = () => {
  return (
    <Row gap={4}>
      <BasePlaceholder height={AVATAR_SMALL} width={AVATAR_SMALL} radius={AVATAR_SMALL * 0.5} />
      <TextContainer>
        <TextPlaceholder width={getSpacing(35)} marginBottom={2} />
        <TextPlaceholder width={getSpacing(30)} />
      </TextContainer>
    </Row>
  )
}

const Container = styled.View<{ marginTop?: number }>(({ theme, marginTop }) => ({
  marginHorizontal: theme.designSystem.size.spacing.xl,
  marginBottom: theme.designSystem.size.spacing.xl,
  marginTop: marginTop ?? theme.designSystem.size.spacing.xs,
}))

const Row = styled(ViewGap)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  marginHorizontal: theme.designSystem.size.spacing.xl,
}))

const FavoriteArtistVenueTextContainer = styled.View<{ isDesktopOrTablet: boolean }>(
  ({ isDesktopOrTablet }) => ({
    flex: isDesktopOrTablet ? undefined : 1,
    width: isDesktopOrTablet ? getSpacing(74) : undefined,
  })
)

const TextPlaceholderContainer = styled.View<{ marginBottom?: number }>(({ marginBottom }) => ({
  marginBottom: marginBottom ? getSpacing(marginBottom) : undefined,
}))

const TitleContainer = styled.View(({ theme }) => ({
  marginHorizontal: theme.designSystem.size.spacing.xl,
  marginTop: theme.designSystem.size.spacing.xl,
  marginBottom: theme.designSystem.size.spacing.s,
}))

const TextContainer = styled.View({
  justifyContent: 'center',
})
