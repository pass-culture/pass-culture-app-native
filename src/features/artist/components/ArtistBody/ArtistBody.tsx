import React, { FC, FunctionComponent } from 'react'
import { Platform } from 'react-native'
import { IOScrollView as IntersectionObserverScrollView } from 'react-native-intersection-observer'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import styled, { useTheme } from 'styled-components/native'

import { ArtistResponse } from 'api/gen'
import { ArtistHeader } from 'features/artist/components/ArtistHeader/ArtistHeader'
import { ArtistPlaylists } from 'features/artist/components/ArtistPlaylist/ArtistPlaylist'
import { ArtistSimilarArtists } from 'features/artist/components/ArtistSimilarArtists/ArtistSimilarArtists'
import { ArtistTopOffers } from 'features/artist/components/ArtistTopOffers/ArtistTopOffers'
import {
  ArtistModuleItem,
  getArtistModuleDataByIndex,
} from 'features/artist/helpers/getArtistModuleDataByIndex'
import { getDisplayableArtistPlaylists } from 'features/artist/helpers/getDisplayableArtistPlaylists'
import { FavoriteType } from 'features/favorites/enum'
import { selectArtistFavorite } from 'features/favorites/helpers/selectArtistFavorite'
import { ArtistEditorialModule } from 'features/home/components/modules/ArtistEditorialModule'
import { ArtistPlaylistModule } from 'features/home/components/modules/ArtistPlaylistModule'
import { separateTitleAndEmojis } from 'features/home/helpers/separateTitleAndEmojis'
import { useGetOffersDataQuery } from 'features/home/queries/useGetOffersDataQuery'
import {
  ArtistPlaylistModule as ArtistPlaylistModuleType,
  ArtistEditorialModule as ArtistEditorialModuleType,
} from 'features/home/types'
import { getSearchHookConfig } from 'features/navigation/navigators/SearchStackNavigator/getSearchHookConfig'
import { useGoBack } from 'features/navigation/useGoBack'
import { getShareArtist } from 'features/share/helpers/getShareArtist'
import { WebShareModal } from 'features/share/pages/WebShareModal'
import { AlgoliaOfferWithArtistAndEan } from 'libs/algolia/types'
import { analytics } from 'libs/analytics/provider'
import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { capitalize } from 'libs/formatter/capitalize'
import { ensureEndingDot } from 'libs/parsers/ensureEndingDot'
import { useAddArtistFavoriteMutation } from 'queries/favorites/useAddFavoriteMutation'
import { useArtistFavoritesQuery } from 'queries/favorites/useFavoritesQuery'
import { useRemoveArtistFavoriteMutation } from 'queries/favorites/useRemoveFavoriteMutation'
import { isValidWikipediaUrl } from 'shared/isValidUrl/isValidUrl'
import { WebMetaHeader } from 'shared/WebMetaHeader/WebMetaHeader'
import { useOpacityTransition } from 'ui/animations/helpers/useOpacityTransition'
import { ButtonQuaternaryBlack } from 'ui/components/buttons/ButtonQuaternaryBlack'
import { FavoriteButton } from 'ui/components/buttons/FavoriteButton'
import { CollapsibleText } from 'ui/components/CollapsibleText/CollapsibleText'
import { ContentHeader } from 'ui/components/headers/ContentHeader'
import { useModal } from 'ui/components/modals/useModal'
import { ExternalTouchableLink } from 'ui/components/touchableLink/ExternalTouchableLink'
import { InternalTouchableLink } from 'ui/components/touchableLink/InternalTouchableLink'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Button } from 'ui/designSystem/Button/Button'
import { showErrorSnackBar } from 'ui/designSystem/Snackbar/snackBar.store'
import { Page } from 'ui/pages/Page'
import { ExternalSiteFilled } from 'ui/svg/icons/ExternalSiteFilled'
import { Share } from 'ui/svg/icons/Share'
import { Typo } from 'ui/theme'

const isWeb = Platform.OS === 'web'

type Props = {
  artist: ArtistResponse
  artistPlaylist: AlgoliaOfferWithArtistAndEan[]
  artistTopOffers: AlgoliaOfferWithArtistAndEan[]
  onExpandBioPress: () => void
  artistPlaylistModule?: ArtistPlaylistModuleType
  artistEditorialModule?: ArtistEditorialModuleType
}

const ShareButton = ({ onPress }: { onPress: () => void }) => {
  return (
    <Button
      iconButton
      icon={Share}
      onPress={onPress}
      accessibilityLabel="Partager"
      variant="secondary"
      color="neutral"
    />
  )
}

export const ArtistBody: FunctionComponent<Props> = ({
  artist,
  artistPlaylist,
  artistTopOffers,
  artistPlaylistModule,
  artistEditorialModule,
  onExpandBioPress,
}) => {
  const { goBack } = useGoBack(...getSearchHookConfig('SearchLanding'))
  const { appBarHeight, designSystem } = useTheme()
  const { headerTransition, onScroll } = useOpacityTransition()
  const enablePlaylistByCategory = useFeatureFlag(
    RemoteStoreFeatureFlags.WIP_ARTIST_CATEGORY_PLAYLISTS
  )
  const enableFavoriteButton = useFeatureFlag(RemoteStoreFeatureFlags.WIP_FAVORITES_HUB)
  const enableNewThematicSearch = useFeatureFlag(RemoteStoreFeatureFlags.WIP_NEW_THEMATIC_SEARCH)

  const { top, bottom } = useSafeAreaInsets()
  const headerHeight = appBarHeight + top

  const modules = [artistPlaylistModule, artistEditorialModule].filter(
    (item): item is ArtistModuleItem => item !== undefined
  )
  const offersModulesData = useGetOffersDataQuery(modules)
  const offersArtistPlaylistModulesData = getArtistModuleDataByIndex(
    modules,
    offersModulesData,
    artistPlaylistModule
  )
  const offersArtistEditorialModulesData = getArtistModuleDataByIndex(
    modules,
    offersModulesData,
    artistEditorialModule
  )

  const { name, description, image } = artist
  const descriptionWithDot = ensureEndingDot(description ?? '')
  const capitalizedDescriptionWithDot = capitalize(descriptionWithDot)
  const creditAccessibilityLabel = separateTitleAndEmojis(artist.descriptionCredit ?? '')
  const {
    visible: shareArtistModalVisible,
    showModal: showShareArtistModal,
    hideModal: hideShareArtistModal,
  } = useModal(false)

  const { share: shareArtist, shareContent } = getShareArtist({
    artist,
    utmMedium: 'header',
  })

  const { mutate: addFavorite, isPending: isAddFavoriteLoading } = useAddArtistFavoriteMutation({
    type: FavoriteType.ARTIST,
    onSuccess: () => {
      void analytics.logAddItemToFavorite({
        id: artist.id,
        type: FavoriteType.ARTIST,
        from: 'artist',
      })
    },
  })

  const { mutate: removeFavorite, isPending: isRemoveFavoriteLoading } =
    useRemoveArtistFavoriteMutation({
      onSuccess: () => {
        void analytics.logRemoveItemFromFavorite({
          id: artist.id,
          type: FavoriteType.ARTIST,
          from: 'artist',
        })
      },
      onError: () => {
        showErrorSnackBar('L’artiste n’a pas été retiré de tes favoris')
      },
    })

  const { data: favorite } = useArtistFavoritesQuery({
    enabled: enableFavoriteButton,
    select: (data) => selectArtistFavorite(data, artist.id),
  })

  const pressShareArtist = () => {
    void analytics.logShare({
      type: 'Artist',
      from: 'artist',
      artistId: artist.id,
      artistName: artist.name,
    })
    void shareArtist()
    showShareArtistModal()
  }

  const hasArtistTopOffers = artistTopOffers.length > 0
  const playlistBaseIndex = hasArtistTopOffers ? 1 : 0
  const displayableArtistPlaylists = enablePlaylistByCategory
    ? getDisplayableArtistPlaylists(artistPlaylist, playlistBaseIndex, enableNewThematicSearch)
    : []
  const artistPlaylistModuleItemsCount = offersArtistPlaylistModulesData?.playlistItems.length ?? 0
  const isArtistPlaylistModuleVisible =
    artistPlaylistModuleItemsCount > 0 &&
    artistPlaylistModuleItemsCount >= (artistPlaylistModule?.displayParameters.minOffers ?? 0)

  const modulesVisibility = {
    artistTopOffers: hasArtistTopOffers,
    ...Object.fromEntries(displayableArtistPlaylists.map((playlist) => [playlist.entryId, true])),
    artistPlaylistModule: isArtistPlaylistModuleVisible,
  }

  const visibleModules = Object.entries(modulesVisibility)
    .filter(([, isVisible]) => isVisible)
    .map(([key]) => key)

  const RightElementHeader = (
    <RightElementContainer gap={3}>
      {ShareButton({ onPress: pressShareArtist })}
      {enableFavoriteButton ? (
        <FavoriteButton
          favorite={favorite}
          isRemoveFavoriteLoading={isRemoveFavoriteLoading}
          removeFavorite={removeFavorite}
          addFavorite={addFavorite}
          artistId={artist.id}
          isAddFavoriteLoading={isAddFavoriteLoading}
        />
      ) : null}
    </RightElementContainer>
  )

  return (
    <Page>
      <WebMetaHeader title={name} />
      {/* On web, header is called before Body for accessibility navigate order */}
      {isWeb ? (
        <ContentHeader
          headerTitle={name}
          onBackPress={goBack}
          headerTransition={headerTransition}
          RightElement={RightElementHeader}
        />
      ) : null}

      <ContentContainer
        scrollEventThrottle={16}
        bounces={false}
        onScroll={onScroll}
        contentContainerStyle={{
          paddingTop: headerHeight,
          paddingBottom: designSystem.size.spacing['2xl'] + bottom,
        }}>
        <ViewGap gap={6}>
          <ViewGap gap={6}>
            <ArtistHeader name={name} avatarImage={image} />
            {capitalizedDescriptionWithDot ? (
              <Description gap={1}>
                <Typo.BodyAccent>À propos</Typo.BodyAccent>
                <CollapsibleText
                  text={capitalizedDescriptionWithDot}
                  onAdditionalPress={onExpandBioPress}>
                  {artist.descriptionSource && isValidWikipediaUrl(artist.descriptionSource) ? (
                    <ViewGap gap={1}>
                      <Credit accessibilityLabel={creditAccessibilityLabel.titleText}>
                        {artist.descriptionCredit}
                      </Credit>
                      <ArtistWikipediaLink artistId={artist.id} url={artist.descriptionSource} />
                    </ViewGap>
                  ) : null}
                </CollapsibleText>
              </Description>
            ) : null}
          </ViewGap>
          {artistEditorialModule ? (
            <ArtistEditorialModule
              title={artistEditorialModule.title}
              offersModuleParameters={artistEditorialModule.offersModuleParameters}
              color={artistEditorialModule.color}
              illustration={artistEditorialModule.illustration}
              moduleId={artistEditorialModule.id}
              data={offersArtistEditorialModulesData}
            />
          ) : null}
          {hasArtistTopOffers ? (
            <ArtistTopOffers
              artistId={artist.id}
              artistName={name}
              items={artistTopOffers}
              index={visibleModules.indexOf('artistTopOffers')}
            />
          ) : null}
          <ArtistPlaylists artist={artist} playlists={displayableArtistPlaylists} />
          {artistPlaylistModule ? (
            <ArtistPlaylistModule
              displayParameters={artistPlaylistModule.displayParameters}
              offersModuleParameters={artistPlaylistModule.offersModuleParameters}
              artistId={artist.id}
              index={visibleModules.indexOf('artistPlaylistModule')}
              moduleId={artistPlaylistModule.id}
              data={offersArtistPlaylistModulesData}
              homeEntryId={undefined}
              disableArtistNavigation
              trackingOrigin="artist"
            />
          ) : null}
          <ArtistSimilarArtists artistId={artist.id} index={visibleModules.length} />
        </ViewGap>
      </ContentContainer>

      {/* On native header is called after Body to implement the BlurView for iOS */}
      {isWeb ? null : (
        <ContentHeader
          headerTitle={name}
          onBackPress={goBack}
          headerTransition={headerTransition}
          RightElement={RightElementHeader}
        />
      )}
      {shareContent ? (
        <WebShareModal
          visible={shareArtistModalVisible}
          headerTitle="Partager l’artiste"
          shareContent={shareContent}
          dismissModal={hideShareArtistModal}
        />
      ) : null}
    </Page>
  )
}

const ArtistWikipediaLink: FC<{ artistId: string; url: string }> = ({ artistId, url }) => {
  if (isWeb) {
    return (
      <ExternalTouchableLink
        as={ButtonQuaternaryBlack}
        wording="Source&nbsp;: Wikipédia"
        externalNav={{ url }}
        justifyContent="flex-start"
        inline
        icon={ExternalSiteFilled}
      />
    )
  }

  return (
    <InternalTouchableLink
      as={ButtonQuaternaryBlack}
      wording="Source&nbsp;: Wikipédia"
      navigateTo={{ screen: 'ArtistWebview', params: { id: artistId } }}
      justifyContent="flex-start"
      inline
      icon={ExternalSiteFilled}
    />
  )
}

const ContentContainer = styled(IntersectionObserverScrollView).attrs({
  scrollIndicatorInsets: { right: 1 },
})({
  overflow: 'visible',
})

const Description = styled(ViewGap)(({ theme }) => ({
  marginHorizontal: theme.contentPage.marginHorizontal,
}))

const Credit = styled(Typo.BodyAccentXs)(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.m,
  color: theme.designSystem.color.text.subtle,
}))

const RightElementContainer = styled(ViewGap)({
  flexDirection: 'row',
})
