import React from 'react'
import { Platform } from 'react-native'
import styled from 'styled-components/native'

import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { accessibleRadioProps } from 'shared/accessibilityProps/accessibleRadioProps'
import { Separator } from 'ui/components/Separator'
import { TouchableOpacity } from 'ui/components/TouchableOpacity'
import { Validate as DefaultValidate } from 'ui/svg/icons/Validate'
import { getSpacing, Typo } from 'ui/theme'
import { customFocusOutline } from 'ui/theme/customFocusOutline/customFocusOutline'

interface Props {
  onPressOption: (optionKey: string) => void
  optionKey: string
  label: string
  selected: boolean
  accessibilityLabel: string
  suggestionId?: string
  active?: boolean
}

export const AddressOption = ({
  optionKey,
  label,
  onPressOption,
  selected,
  accessibilityLabel,
  suggestionId,
  active = false,
}: Props) => {
  return (
    <Container>
      <StyledTouchableOpacity
        {...(suggestionId
          ? {
              nativeID: suggestionId,
              accessibilityRole:
                Platform.OS === 'web' ? AccessibilityRole.OPTION : AccessibilityRole.BUTTON,
              accessibilityLabel,
              accessibilityState: { selected },
              'aria-selected': selected,
              tabIndex: Platform.OS === 'web' ? (-1 as const) : undefined,
            }
          : accessibleRadioProps({ checked: selected, label: accessibilityLabel }))}
        onMouseDown={suggestionId ? (event) => event.preventDefault() : undefined}
        active={active}
        onPress={() => onPressOption(optionKey)}>
        <TextContainer>
          <StyledBody selected={selected}>{label}</StyledBody>
          <IconContainer>{selected ? <Validate /> : null}</IconContainer>
        </TextContainer>
      </StyledTouchableOpacity>
      <Separator.Horizontal />
    </Container>
  )
}

const Validate = styled(DefaultValidate).attrs(({ theme }) => ({
  color: theme.designSystem.color.icon.brandPrimary,
  color2: theme.designSystem.color.icon.inverted,
  size: theme.designSystem.size.icon.m,
}))``

const Container = styled.View(({ theme }) => ({
  paddingHorizontal: theme.designSystem.size.spacing.l,
}))

const StyledTouchableOpacity = styled(TouchableOpacity)<{
  active: boolean
  onMouseDown?: (event: React.MouseEvent) => void
}>(({ theme, active }) => ({
  flexDirection: 'column',
  justifyContent: 'flex-start',
  paddingVertical: theme.designSystem.size.spacing.m,
  ...(active ? customFocusOutline({ theme, isFocus: true }) : {}),
}))

const TextContainer = styled.View({
  alignItems: 'center',
  flexDirection: 'row',
})

const StyledBody = styled(Typo.Body)<{ selected: boolean }>(({ theme, selected }) => ({
  fontWeight: selected ? 'bold' : 'normal',
  flex: theme.isMobileViewport ? 1 : undefined,
}))

const IconContainer = styled.View(({ theme }) => ({
  width: theme.designSystem.size.icon.m,
  height: theme.designSystem.size.icon.m,
  alignItems: 'center',
  justifyContent: 'center',
  marginLeft: getSpacing(theme.isMobileViewport ? 2 : 6),
}))
