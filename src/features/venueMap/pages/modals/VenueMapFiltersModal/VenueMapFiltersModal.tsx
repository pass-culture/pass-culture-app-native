import React, { FunctionComponent, PropsWithChildren } from 'react'
import { Platform, ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import styled from 'styled-components/native'

import { FilterPageButtons } from 'features/search/components/FilterPageButtons/FilterPageButtons'
import { SearchCustomModalHeader } from 'features/search/components/SearchCustomModalHeader'
import { FilterBehaviour } from 'features/search/enums'
import { venuesFilterActions } from 'features/venueMap/store/venuesFilterStore'

type Props = PropsWithChildren<{
  titleId: string
  title: string
  shouldDisplayBackButton: boolean
  shouldDisplayCloseButton: boolean
  handleOnClose: VoidFunction
  handleGoBack?: VoidFunction
}>

export const VenueMapFiltersModal: FunctionComponent<Props> = ({
  titleId,
  title,
  shouldDisplayBackButton,
  shouldDisplayCloseButton,
  handleOnClose,
  handleGoBack,
  children,
}) => {
  const { reset } = venuesFilterActions
  const { top, bottom } = useSafeAreaInsets()
  // On Android, the modal is displayed full screen behind the system bars (edge-to-edge)
  const isAndroid = Platform.OS === 'android'

  return (
    <React.Fragment>
      <HeaderContainer testID="venueMapFiltersHeader" topInset={isAndroid ? top : 0}>
        <SearchCustomModalHeader
          titleId={titleId}
          title={title}
          onGoBack={handleGoBack ?? handleOnClose}
          onClose={handleOnClose}
          shouldDisplayBackButton={shouldDisplayBackButton}
          shouldDisplayCloseButton={shouldDisplayCloseButton}
        />
      </HeaderContainer>
      <StyledScrollView>{children}</StyledScrollView>
      <ButtonsContainer testID="venueMapFiltersButtons" bottomInset={isAndroid ? bottom : 0}>
        <FilterPageButtons
          onResetPress={reset}
          onSearchPress={handleOnClose}
          filterBehaviour={FilterBehaviour.SEARCH}
        />
      </ButtonsContainer>
    </React.Fragment>
  )
}

const HeaderContainer = styled.View<{ topInset: number }>(({ topInset }) => ({
  flexDirection: 'row',
  width: '100%',
  paddingTop: topInset,
}))

const StyledScrollView = styled(ScrollView)(({ theme }) => ({
  width: '100%',
  flex: 1,
  paddingHorizontal: theme.modal.spacing.MD,
}))

const ButtonsContainer = styled.View<{ bottomInset: number }>(({ theme, bottomInset }) => ({
  paddingBottom:
    (Platform.OS === 'ios' ? theme.modal.spacing.MD : theme.modal.spacing.SM) + bottomInset,
}))
