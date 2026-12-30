import React, { FunctionComponent, useCallback } from 'react'
import { FlatList } from 'react-native'
import styled, { useTheme } from 'styled-components/native'

import { Tab } from 'features/favorites/types'
import {
  FavoriteOfferHitPlaceholder,
  FavoriteArtistHitPlaceholder,
  FavoriteVenueHitPlaceholder,
  NumberOfResultsPlaceholder,
} from 'ui/components/placeholders/Placeholders'
import { Separator } from 'ui/designSystem/Separator/Separator'
import { TAB_BAR_COMP_HEIGHT } from 'ui/theme/constants'

const FAVORITE_LIST_PLACEHOLDER = Array.from({ length: 10 }).map((_, index) => ({
  key: index.toString(),
}))

type Props = {
  selectedTab: Tab
}

export const FavoritesResultsPlaceholder: FunctionComponent<Props> = ({ selectedTab }) => {
  const { designSystem } = useTheme()

  const renderItem = useCallback(() => {
    if (selectedTab === Tab.VENUES) return <FavoriteVenueHitPlaceholder />
    if (selectedTab === Tab.ARTISTS) return <FavoriteArtistHitPlaceholder />
    return <FavoriteOfferHitPlaceholder />
  }, [selectedTab])

  return (
    <Container testID="FavoritesResultsPlaceHolder">
      <FlatList
        data={FAVORITE_LIST_PLACEHOLDER}
        renderItem={renderItem}
        ListHeaderComponent={<NumberOfResultsPlaceholder marginTop={0} />}
        ItemSeparatorComponent={ItemSeparator}
        scrollEnabled={false}
        contentContainerStyle={contentContainerStyle(designSystem)}
      />
    </Container>
  )
}

const Container = styled.View(({ theme }) => ({
  flex: 1,
  marginTop: theme.designSystem.size.spacing.xl,
}))

const contentContainerStyle = (designSystem) => ({
  flexGrow: 1,
  paddingBottom: TAB_BAR_COMP_HEIGHT + designSystem.size.spacing.l,
})

const ItemSeparator = () => (
  <SeparatorContainer>
    <Separator />
  </SeparatorContainer>
)

const SeparatorContainer = styled.View(({ theme }) => ({
  marginHorizontal: theme.designSystem.size.spacing.xl,
  marginVertical: theme.designSystem.size.spacing.l,
}))
