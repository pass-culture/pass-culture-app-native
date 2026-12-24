import React, { useId, useMemo, useRef, useState } from 'react'
import { Control, useController, UseFormHandleSubmit } from 'react-hook-form'
import {
  View,
  FlatList,
  LayoutChangeEvent,
  ListRenderItem,
  Platform,
  ViewStyle,
} from 'react-native'
import styled, { useTheme } from 'styled-components/native'

import { ActivityIdEnum, ActivityResponseModel } from 'api/gen'
import { useActivityTypes } from 'features/identityCheck/queries/useActivityTypesQuery'
import { useOnViewableItemsChanged } from 'features/subscription/helpers/useOnViewableItemsChanged'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { AnimatedViewRefType } from 'libs/react-native-animatable'
import { Gradient } from 'ui/components/Gradient'
import { RadioSelector } from 'ui/components/radioSelector/RadioSelector'
import { Spinner } from 'ui/components/Spinner'
import { Button } from 'ui/designSystem/Button/Button'
import { useRadioButtonGroupNavigation } from 'ui/hooks/useRadioButtonGroupNavigation'
import { Page } from 'ui/pages/Page'
import { Spacer, Typo } from 'ui/theme'
import { setTextSemantic } from 'ui/theme/typographyAttrs/setTextSemantic'

const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 100 }

export type StatusForm = {
  selectedStatus: ActivityIdEnum
}

interface Props {
  handleSubmit: UseFormHandleSubmit<StatusForm>
  isLoading: boolean
  isChangeStatus: boolean
  submitStatus: (formValues: StatusForm) => void
  titleID: string
  control: Control<StatusForm>
  headerHeight: number
  formIsValid: boolean
}

export function StatusFlatList({
  handleSubmit,
  isLoading,
  isChangeStatus,
  submitStatus,
  titleID,
  control,
  headerHeight,
  formIsValid,
}: Props) {
  const { activities } = useActivityTypes()
  const { field } = useController({ control, name: 'selectedStatus' })
  const containerRef = useRef<View>(null)
  const listRef = useRef<FlatList<ActivityResponseModel>>(null)
  const id = useId()
  const options = useMemo(
    () => activities?.map((activity) => ({ key: activity.id, label: activity.label })) ?? [],
    [activities]
  )
  const { getRadioProps, onScrollToIndexFailed } = useRadioButtonGroupNavigation({
    containerRef,
    listRef,
    options,
    value: field.value,
    disabled: false,
    onChange: field.onChange,
    id,
  })

  const gradientRef = useRef<AnimatedViewRefType>(null)

  const { onViewableItemsChanged } = useOnViewableItemsChanged(gradientRef, activities ?? [])

  const [bottomViewHeight, setBottomViewHeight] = useState(0)

  function onBottomViewLayout(event: LayoutChangeEvent) {
    const { height } = event.nativeEvent.layout
    setBottomViewHeight(height)
  }
  const theme = useTheme()

  const flatListStyles: ViewStyle = useMemo(
    () => ({
      paddingHorizontal: theme.contentPage.marginHorizontal,
      paddingVertical: theme.contentPage.marginVertical,
      maxWidth: theme.contentPage.maxWidth,
      width: '100%',
      alignSelf: 'center',
    }),
    [theme]
  )

  const renderItem: ListRenderItem<ActivityResponseModel> = ({ item }) => (
    <ControllerWrapper>
      <RadioSelector
        {...getRadioProps(item.id)}
        radioGroupLabel="Statut"
        accessibilityLabel={item.label}
        label={item.label}
        checked={item.id === field.value}
        description={item.description}
        onPress={() => field.onChange(item.id)}
      />
    </ControllerWrapper>
  )

  return (
    <Page>
      {activities ? (
        <FlatListContainer
          ref={containerRef}
          accessible={false}
          accessibilityRole={AccessibilityRole.RADIOGROUP}
          accessibilityLabelledBy={Platform.OS === 'web' ? titleID : undefined}
          accessibilityLabel={Platform.OS === 'web' ? undefined : 'Sélectionne ton statut'}>
          <FlatList
            ref={listRef}
            onScrollToIndexFailed={onScrollToIndexFailed}
            scrollIndicatorInsets={{ right: 1 }} // Corrects scrollbar in the middle
            contentContainerStyle={flatListStyles}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={VIEWABILITY_CONFIG}
            data={activities}
            keyExtractor={(item) => item.label}
            ListHeaderComponent={
              <React.Fragment>
                <HeaderHeightSpacer headerHeight={headerHeight} />
                <Container>
                  <Typo.Title3 id={titleID} {...setTextSemantic('h2')}>
                    Sélectionne ton statut
                  </Typo.Title3>
                </Container>
              </React.Fragment>
            }
            renderItem={renderItem}
          />
        </FlatListContainer>
      ) : (
        <SpinnerView headerHeight={headerHeight}>
          <Spinner testID="spinner" />
        </SpinnerView>
      )}
      <Gradient ref={gradientRef} bottomViewHeight={bottomViewHeight} />
      <BottomView onLayout={onBottomViewLayout}>
        <Button
          type="submit"
          fullWidth
          onPress={handleSubmit(submitStatus)}
          wording={isChangeStatus ? 'Valider mes informations' : 'Continuer'}
          accessibilityLabel={
            isChangeStatus
              ? 'Valider mes informations et continuer'
              : 'Continuer vers l’étape suivante'
          }
          isLoading={isLoading}
          disabled={!formIsValid}
        />
        <Spacer.BottomScreen />
      </BottomView>
    </Page>
  )
}

const Container = styled.View(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.s,
  marginBottom: theme.designSystem.size.spacing['2xl'],
}))

const FlatListContainer = styled(View)({
  flex: 1,
})

const BottomView = styled(View)(({ theme }) => ({
  alignItems: 'center',
  paddingBottom: theme.designSystem.size.spacing.xl,
  paddingTop: theme.designSystem.size.spacing.m,
  backgroundColor: theme.designSystem.color.background.default,
  paddingHorizontal: theme.designSystem.size.spacing.xl,
}))

const HeaderHeightSpacer = styled(View).attrs<{ headerHeight: number }>({})<{
  headerHeight: number
}>(({ headerHeight }) => ({
  paddingTop: headerHeight,
}))

const SpinnerView = styled(View).attrs<{ headerHeight: number }>({})<{
  headerHeight: number
}>(({ headerHeight }) => ({
  flex: 1,
  paddingTop: headerHeight,
  justifyContent: 'center',
}))

const ControllerWrapper = styled.View(({ theme }) => ({
  marginBottom: theme.designSystem.size.spacing.m,
}))
