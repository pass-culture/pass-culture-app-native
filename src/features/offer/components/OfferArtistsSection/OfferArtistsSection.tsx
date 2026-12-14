import React, { FunctionComponent, useRef, useState } from 'react'
import { FlatList, Platform, View } from 'react-native'
import { styled, useTheme } from 'styled-components/native'

import { CategoryIdEnum, OfferArtist, SubcategoryIdEnum } from 'api/gen'
import { formatArtists } from 'features/artist/helpers/formatArtists'
import { getArtistRole } from 'features/artist/helpers/getArtistRole'
import { getArtistSectionTitle } from 'features/artist/helpers/getArtistSectionTitle'
import { getArtistsFilterButtons } from 'features/offer/helpers/getArtistsFilterButtons/getArtistsFilterButtons'
import { SingleFilterButton } from 'features/search/components/Buttons/SingleFilterButton/SingleFilterButton'
import { analytics } from 'libs/analytics/provider'
import { FastImage } from 'libs/resizing-image-on-demand/FastImage'
import { accessibilityRoleInternalNavigation } from 'shared/accessibility/helpers/accessibilityRoleInternalNavigation'
import { getComputedAccessibilityLabel } from 'shared/accessibility/helpers/getComputedAccessibilityLabel'
import { Avatar } from 'ui/components/Avatar/Avatar'
import { AvatarList } from 'ui/components/Avatar/AvatarList'
import { DefaultAvatar } from 'ui/components/Avatar/DefaultAvatar'
import { AbsoluteRoundedButton } from 'ui/components/buttons/AbsoluteRoundedButton'
import { InfoHeader } from 'ui/components/InfoHeader/InfoHeader'
import { SeeAllButton } from 'ui/components/SeeAllButton/SeeAllButton'
import { InternalTouchableLink } from 'ui/components/touchableLink/InternalTouchableLink'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { useHorizontalFlatListScroll } from 'ui/hooks/useHorizontalFlatListScroll'
import { RightFilled } from 'ui/svg/icons/RightFilled'
import { Typo } from 'ui/theme'
import { setTextSemantic } from 'ui/theme/typographyAttrs/setTextSemantic'

interface Props {
  artists: OfferArtist[]
  offerCategoryId: CategoryIdEnum
  offerSubcategoryId: SubcategoryIdEnum
  offerId: number
  onPlaylistItemPress: (artistId: string, artistName: string) => void
}

export const OfferArtistsSection: FunctionComponent<Props> = ({
  artists,
  offerCategoryId,
  offerSubcategoryId,
  offerId,
  onPlaylistItemPress,
}) => {
  const { designSystem } = useTheme()
  const sectionTitle = getArtistSectionTitle(offerSubcategoryId)
  const formattedArtists = formatArtists(artists, offerCategoryId)
  const filterButtons = getArtistsFilterButtons(artists, offerCategoryId)

  const [selectedFilterRoles, setSelectedFilterRoles] = useState<string[]>([])

  const filteredFormattedArtists = formattedArtists.filter((artist) => {
    if (!artist.role) return false
    return selectedFilterRoles.includes(artist.role)
  })

  const handleFilterPress = (role: string) => {
    setSelectedFilterRoles((prev) =>
      prev.includes(role) ? prev.filter((id) => id !== role) : [...prev, role]
    )
  }

  const title = artists.length === 1 ? sectionTitle.singular : sectionTitle.plural

  const onSeeAllBeforeNavigate = () => {
    void analytics.logClickSeeAll({
      type: 'artists',
      moduleName: title,
      from: 'offer',
    })
  }

  const navigateToVerticalPlaylist = {
    screen: 'VerticalPlaylistArtists' as const,
    params: { title, subtitle: undefined, offerId, originDetails: 'offer' },
  }

  const soloArtist = artists[0]

  const soloArtistContent = (rightComponent?: React.ReactNode) => (
    <InfoHeader
      title={soloArtist?.name}
      subtitle={soloArtist?.role ? getArtistRole(soloArtist.role, offerCategoryId) : undefined}
      defaultThumbnailSize={designSystem.size.image['2xs']}
      thumbnailComponent={
        <Avatar
          size={designSystem.size.image['2xs']}
          rounded={false}
          borderRadius={designSystem.size.borderRadius.pill}>
          {soloArtist?.image ? (
            <ArtistImage
              url={soloArtist.image}
              width={designSystem.size.image['2xs']}
              height={designSystem.size.image['2xs']}
              testID="ArtistImage"
            />
          ) : (
            <DefaultAvatar testID="defaultArtistAvatar" />
          )}
        </Avatar>
      }
      rightComponent={rightComponent}
    />
  )

  const soloArtistPart = () => {
    if (soloArtist?.id) {
      const role = soloArtist?.role ? getArtistRole(soloArtist.role, offerCategoryId) : undefined

      return (
        <InternalTouchableLink
          navigateTo={{ screen: 'Artist', params: { id: soloArtist.id } }}
          accessibilityLabel={getComputedAccessibilityLabel(soloArtist.name, role)}
          accessibilityRole={accessibilityRoleInternalNavigation()}
          onBeforeNavigate={() => onPlaylistItemPress(soloArtist.id ?? '', soloArtist.name)}>
          {soloArtistContent(<RightFilled size={designSystem.size.icon.s} testID="RightFilled" />)}
        </InternalTouchableLink>
      )
    }

    return soloArtistContent()
  }

  return (
    <ViewGap gap={4}>
      <SeeAllButtonContainer gap={3}>
        <TitleContainer>
          <Typo.Title4 {...setTextSemantic('h2')}>{title}</Typo.Title4>
        </TitleContainer>
        {artists.length > 1 ? (
          <View>
            <SeeAllButton
              playlistTitle={title}
              data={{
                onBeforeNavigate: onSeeAllBeforeNavigate,
                navigateToVerticalPlaylist,
                hideSearchSeeAll: true,
              }}
            />
          </View>
        ) : null}
      </SeeAllButtonContainer>

      {artists.length === 1 && soloArtist ? (
        soloArtistPart()
      ) : (
        <React.Fragment>
          {filterButtons.length > 1 ? (
            <OfferArtistsFilterButtons
              filterButtons={filterButtons}
              selectedFilterRoles={selectedFilterRoles}
              onFilterPress={handleFilterPress}
            />
          ) : null}
          <AvatarList
            data={selectedFilterRoles.length > 0 ? filteredFormattedArtists : formattedArtists}
            avatarConfig={{ size: designSystem.size.image['xs'] }}
            onItemPress={onPlaylistItemPress}
            withMargins={false}
            keyExtractor={(item) => `${item.id}-${item.role ?? ''}`}
          />
        </React.Fragment>
      )}
    </ViewGap>
  )
}

type ArtistFilterButton = ReturnType<typeof getArtistsFilterButtons>[number]

type OfferArtistsFilterButtonsProps = {
  filterButtons: ArtistFilterButton[]
  selectedFilterRoles: string[]
  onFilterPress: (role: string) => void
}

const OfferArtistsFilterButtons: FunctionComponent<OfferArtistsFilterButtonsProps> = ({
  filterButtons,
  selectedFilterRoles,
  onFilterPress,
}) => {
  const isWeb = Platform.OS === 'web'
  const listRef = useRef<FlatList<ArtistFilterButton>>(null)
  const {
    handleScrollPrevious,
    handleScrollNext,
    onScroll,
    onContentSizeChange,
    onContainerLayout,
    isEnd,
    isStart,
  } = useHorizontalFlatListScroll({ ref: listRef, isActive: isWeb })

  return (
    <View>
      {isWeb && !isStart ? (
        <AbsoluteRoundedButton
          direction="left"
          iconName="previous"
          onPress={handleScrollPrevious}
          accessibilityLabel="Faire défiler les filtres vers la gauche"
          testID="filter-buttons-left-arrow"
        />
      ) : null}
      <ButtonsList
        ref={listRef}
        data={filterButtons}
        keyExtractor={(item) => item.role}
        horizontal
        showsHorizontalScrollIndicator={false}
        testID="filterButtons"
        onLayout={onContainerLayout}
        onContentSizeChange={onContentSizeChange}
        onScroll={onScroll}
        renderItem={({ item: { role, label } }) => (
          <SingleFilterButton
            testID={role}
            label={label}
            isSelected={selectedFilterRoles.includes(role)}
            onPress={() => onFilterPress(role)}
          />
        )}
      />
      {isWeb && !isEnd ? (
        <AbsoluteRoundedButton
          direction="right"
          iconName="next"
          onPress={handleScrollNext}
          accessibilityLabel="Faire défiler les filtres vers la droite"
          testID="filter-buttons-right-arrow"
        />
      ) : null}
    </View>
  )
}

const ArtistImage = styled(FastImage)(({ theme }) => ({
  width: '100%',
  height: '100%',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: theme.designSystem.color.background.subtle,
  borderWidth: 1,
  borderColor: theme.designSystem.color.border.subtle,
}))

const ButtonsList = styled(FlatList<ArtistFilterButton>).attrs(({ theme }) => ({
  contentContainerStyle: {
    alignItems: 'center',
    columnGap: theme.designSystem.size.spacing.s,
  },
}))``

const TitleContainer = styled.View({
  flex: 1,
})

const SeeAllButtonContainer = styled(ViewGap)({
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'baseline',
})
