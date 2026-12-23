import { FlashListRef } from '@shopify/flash-list'
import React, { FC } from 'react'
import styled, { useTheme } from 'styled-components/native'

import { SEARCH_LIST_VIEWABILITY_CONFIG } from 'features/search/constants'
import { useSearch } from 'features/search/context/SearchWrapper'
import { ListHeaderComponent } from 'features/search/pages/SearchResults/components/SearchLists/components/ListHeaderComponent'
import { ANIMATION_DURATION } from 'features/search/pages/SearchResults/components/SearchLists/searchLists.constants'
import { SearchArtistItemWrapper } from 'features/search/pages/SearchResults/components/SearchListsItems/SearchArtistItemWrapper'
import { ArtistsListSkeleton } from 'features/search/pages/SearchResults/components/SearchSkeletons/ArtistsListSkeleton'
import { selectSearchArtistsWithQueryID } from 'features/search/queries/useSearchArtists/selectors/selectSearchArtistsWithQueryID'
import { useSearchArtistsQuery } from 'features/search/queries/useSearchArtists/useSearchArtistsQuery'
import { FetchSearchResultsArgs } from 'features/search/types'
import { Artist } from 'features/venue/types'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { asArtistId, asSearchId } from 'libs/analytics/helpers/logViewItem'
import { analytics } from 'libs/analytics/provider'
import { useIsFalseWithDelay } from 'libs/hooks/useIsFalseWithDelay'
import { ObservedPlaylist } from 'shared/ObservedPlaylist/ObservedPlaylist'
import { AccessibleFlashList } from 'ui/components/AccessibleFlashList/AccessibleFlashList'
import { Separator } from 'ui/designSystem/Separator/Separator'

export const ArtistsList: FC<{ searchFilters: FetchSearchResultsArgs }> = ({ searchFilters }) => {
  const {
    data: { artists: artistsResponse = [], queryID } = { artists: [], queryID: undefined },
    isLoading,
  } = useSearchArtistsQuery(searchFilters, {
    select: selectSearchArtistsWithQueryID,
  })
  const {
    searchState: { searchId },
  } = useSearch()

  const { designSystem, tabBar } = useTheme()

  const showSkeleton = useIsFalseWithDelay(isLoading, ANIMATION_DURATION)
  if (showSkeleton) return <ArtistsListSkeleton />

  return (
    <Container>
      <ObservedPlaylist<FlashListRef<Artist>>
        fill
        onItemViewed={({ index, item }) => {
          if (!searchId) return
          void analytics.logViewItem({
            origin: 'search',
            playlistIndex: 0,
            index,
            type: 'artist',
            id: asArtistId(item.id),
            playlistId: 'searchResultsArtistPlaylist',
            originId: asSearchId(searchId),
          })
        }}>
        {({ listRef, handleViewableItemsChanged }) => (
          <AccessibleFlashList
            ref={listRef}
            key="artists_search_results"
            accessibilityRole={AccessibilityRole.LIST}
            data={artistsResponse}
            keyExtractor={(item: Artist) => item.id}
            ListHeaderComponent={
              <ListHeaderComponent title="Les artistes" nbItems={artistsResponse.length} />
            }
            ItemSeparatorComponent={ItemSeparator}
            renderItem={({ item, index }) => (
              <SearchArtistItemWrapper item={item} position={index} queryID={queryID} />
            )}
            onViewableItemsChanged={handleViewableItemsChanged}
            viewabilityConfig={SEARCH_LIST_VIEWABILITY_CONFIG}
            contentContainerStyle={{
              paddingBottom: tabBar.height + designSystem.size.spacing['3xl'],
              paddingHorizontal: designSystem.size.spacing.xl,
            }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          />
        )}
      </ObservedPlaylist>
    </Container>
  )
}

const Container = styled.View({
  flex: 1,
})

const ItemSeparator = () => (
  <SeparatorContainer>
    <Separator />
  </SeparatorContainer>
)

const SeparatorContainer = styled.View(({ theme }) => ({
  marginVertical: theme.designSystem.size.spacing.l,
}))
