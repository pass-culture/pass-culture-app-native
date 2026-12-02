import React from 'react'
import styled from 'styled-components/native'

import { getProfilePropConfig } from 'features/navigation/navigators/ProfileStackNavigator/getProfilePropConfig'
import { ProfileNavigateParams } from 'features/navigation/navigators/RootNavigator/types'
import { EditButton } from 'features/profile/components/Buttons/EditButton/EditButton'
import { Separator } from 'ui/components/Separator'
import { Typo } from 'ui/theme'

type EditableFieldProps = {
  label: string
  value?: string | null
  navigateTo?: ProfileNavigateParams[0]
  navigateParams?: ProfileNavigateParams[1]
  withPush?: boolean
  onBeforeNavigate?: () => void
}

export function EditableField({
  label,
  value,
  navigateTo,
  navigateParams,
  withPush,
  onBeforeNavigate,
}: EditableFieldProps) {
  const displayValue = value?.trim()
  const isCompleted = !!displayValue
  const showButton = !!navigateTo
  const buttonWording = isCompleted ? 'Modifier' : 'Compléter'
  const buttonAccessibilityLabel = `${buttonWording} ${label}`

  if (!displayValue && !navigateTo) return null

  return (
    <React.Fragment>
      <StyledBodyAccentXs>{label}</StyledBodyAccentXs>
      <EditContainer>
        <ValueContainer>
          {isCompleted ? (
            <EditText numberOfLines={3}>{displayValue}</EditText>
          ) : (
            <NoEditText>Non complété</NoEditText>
          )}
        </ValueContainer>
        {showButton ? (
          <ButtonContainer>
            <EditButton
              navigateTo={{ ...getProfilePropConfig(navigateTo, navigateParams), withPush }}
              onPress={onBeforeNavigate}
              wording={buttonWording}
              accessibilityLabel={buttonAccessibilityLabel}
            />
          </ButtonContainer>
        ) : null}
      </EditContainer>
      <StyledSeparator />
    </React.Fragment>
  )
}

const StyledBodyAccentXs = styled(Typo.BodyAccentXs)(({ theme }) => ({
  color: theme.designSystem.color.text.subtle,
}))

const EditContainer = styled.View(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.s,
  flexDirection: 'row',
  alignItems: 'flex-start',
}))

const ValueContainer = styled.View({
  flex: 1,
  minWidth: 0,
})

const ButtonContainer = styled.View(({ theme }) => ({
  flexShrink: 0,
  marginLeft: theme.designSystem.size.spacing.s,
}))

const EditText = styled(Typo.Body)({
  flexShrink: 1,
})

const NoEditText = styled(Typo.BodyItalic)(({ theme }) => ({
  color: theme.designSystem.color.text.subtle,
}))

const StyledSeparator = styled(Separator.Horizontal)(({ theme }) => ({
  marginVertical: theme.designSystem.size.spacing.l,
}))
