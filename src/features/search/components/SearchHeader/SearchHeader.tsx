import { useNavigation } from '@react-navigation/native'
import React, { PropsWithChildren } from 'react'
import { Platform } from 'react-native'
import styled from 'styled-components/native'

import { SearchGroupNameEnumv2 } from 'api/gen'
import { FilterButton } from 'features/search/components/Buttons/FilterButton/FilterButton'
import { SearchBox } from 'features/search/components/SearchBox/SearchBox'
import { SearchQuickAccess } from 'features/search/components/SearchQuickAccess/SearchQuickAccess'
import { SearchTitleAndWidget } from 'features/search/components/SearchTitleAndWidget/SearchTitleAndWidget'
import { initialSearchState } from 'features/search/context/reducer'
import { useSearch } from 'features/search/context/SearchWrapper'
import { useFilterCount } from 'features/search/helpers/useFilterCount/useFilterCount'
import { CreateHistoryItem } from 'features/search/types'
import Animated, { FadeIn, FadeOut } from 'libs/react-native-reanimated'
import { hiddenAccessibleStyle } from 'ui/components/HiddenAccessibleText'
import { Button } from 'ui/designSystem/Button/Button'
import { ArrowPrevious } from 'ui/svg/icons/ArrowPrevious'
import { Spacer, Typo } from 'ui/theme'

const DEFAULT_TITLE = 'Rechercher'
const SEARCH_IN_CATALOG_TITLE = 'Rechercher dans le catalogue'

type Props = {
  suggestionsId?: string
  addSearchHistory: (item: CreateHistoryItem) => void
  searchInHistory: (search: string) => void
  offerCategories?: SearchGroupNameEnumv2[]
  title?: string
  shouldDisplaySubtitle?: boolean
  withArrow?: boolean
  withFilterButton?: boolean
  shouldDisplayHeader?: boolean
  quickAccess?: { targetId: string; title: string }
  // Element focused when leaving the suggestions, defaults to the quick access target
  contentTargetId?: string
  autoFocus?: boolean
}

export const SearchHeader = ({
  suggestionsId,
  addSearchHistory,
  searchInHistory,
  shouldDisplaySubtitle = false,
  withArrow = false,
  title = DEFAULT_TITLE,
  offerCategories,
  withFilterButton = false,
  shouldDisplayHeader = true,
  quickAccess,
  contentTargetId = quickAccess?.targetId,
  autoFocus,
  children,
}: PropsWithChildren<Props>) => {
  const { goBack } = useNavigation()
  const { dispatch, searchState } = useSearch()

  const activeFiltersCount = useFilterCount(searchState)
  const hiddenTitle =
    title === DEFAULT_TITLE ? SEARCH_IN_CATALOG_TITLE : `${SEARCH_IN_CATALOG_TITLE} pour "${title}"`

  const onGoBack = () => {
    dispatch({
      type: 'SET_STATE',
      payload: { ...initialSearchState, locationFilter: searchState.locationFilter },
    })
    goBack()
  }

  return (
    <React.Fragment>
      <Spacer.TopScreen />
      <HeaderContainer>
        {shouldDisplayHeader ? (
          <RowContainer entering={FadeIn} exiting={FadeOut}>
            {withArrow ? (
              <StyledView>
                <Button
                  iconButton
                  variant="tertiary"
                  color="neutral"
                  icon={ArrowPrevious}
                  onPress={onGoBack}
                  accessibilityLabel="Revenir en arrière"
                />
              </StyledView>
            ) : null}
            <SearchTitleAndWidget shouldDisplaySubtitle={shouldDisplaySubtitle} title={title} />
          </RowContainer>
        ) : (
          // Keeps the page title for screen readers while the suggestions replace the header
          <HiddenTitle>{hiddenTitle}</HiddenTitle>
        )}
        {quickAccess ? (
          <QuickAccessContainer>
            <SearchQuickAccess targetId={quickAccess.targetId} title={quickAccess.title} />
          </QuickAccessContainer>
        ) : null}
        <Container>
          <SearchBoxContainer>
            <SearchBox
              suggestionsId={suggestionsId}
              addSearchHistory={addSearchHistory}
              searchInHistory={searchInHistory}
              offerCategories={offerCategories}
              contentTargetId={contentTargetId}
              autoFocus={autoFocus}
            />
          </SearchBoxContainer>
          {withFilterButton ? (
            <FilterButton
              activeFilters={activeFiltersCount}
              navigateTo={{ screen: 'SearchFilter' }}
            />
          ) : null}
        </Container>
        {children}
      </HeaderContainer>
    </React.Fragment>
  )
}

const HeaderContainer = styled.View(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.xl,
  zIndex: theme.zIndex.header,
  paddingHorizontal: theme.designSystem.size.spacing.xl,
}))

const StyledView = styled.View(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  width: theme.designSystem.size.spacing['3xl'],
  height: theme.designSystem.size.spacing['3xl'],
}))

const RowContainer = styled(Animated.View)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  paddingBottom: theme.designSystem.size.spacing.l,
}))

const QuickAccessContainer = styled.View(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'flex-start',
  zIndex: theme.zIndex.floatingButton,
}))

const Container = styled.View(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'flex-end',
  gap: theme.designSystem.size.spacing.s,
  width: '100%',
}))

const HiddenTitle = styled(Typo.Title1)(
  Platform.OS === 'web' ? hiddenAccessibleStyle : { display: 'none' }
)

const SearchBoxContainer = styled.View({
  flex: 1,
  flexDirection: 'row',
})
