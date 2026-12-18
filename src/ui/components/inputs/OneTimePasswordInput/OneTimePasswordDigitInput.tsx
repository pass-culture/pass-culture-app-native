import React from 'react'
import { TextInput as RNTextInput } from 'react-native'
import styled, { DefaultTheme } from 'styled-components/native'

import { BaseTextInput } from 'ui/components/inputs/BaseTextInput'
import { TextInputContainer } from 'ui/designSystem/TextInput/TextInputContainer'

const SIZE_TO_HEIGHT = (theme: DefaultTheme) => ({
  small: theme.inputs.height.small,
  regular: theme.inputs.height.regular,
  tall: theme.inputs.height.tall,
})

export type OtpInputSize = keyof ReturnType<typeof SIZE_TO_HEIGHT>

type Props = {
  nativeID: string
  accessibilityLabel: string
  character: string
  size: OtpInputSize
  isError: boolean
  isDisabled: boolean
  isFocused: boolean
  inputRef: (ref: RNTextInput | null) => void
  onChangeText: (text: string) => void
  onKeyPress: (key: string) => boolean
  onFocus: () => void
  onBlur: () => void
}

export const OneTimePasswordDigitInput = ({
  nativeID,
  accessibilityLabel,
  character,
  size,
  isError,
  isDisabled,
  isFocused,
  inputRef,
  onChangeText,
  onKeyPress,
  onFocus,
  onBlur,
}: Props) => (
  <StyledTextInputContainer
    size={size}
    isError={isError}
    isDisabled={isDisabled}
    isFocused={isFocused}>
    <StyledBaseTextInput
      ref={inputRef}
      nativeID={nativeID}
      accessibilityLabel={accessibilityLabel}
      value={character}
      disabled={isDisabled}
      keyboardType="number-pad"
      autoComplete="one-time-code"
      selectTextOnFocus
      onChangeText={onChangeText}
      onKeyPress={(event) => {
        // The focus has moved to another input: on web, the browser would apply the key to it too
        if (onKeyPress(event.nativeEvent.key)) event.preventDefault()
      }}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  </StyledTextInputContainer>
)

const StyledTextInputContainer = styled(TextInputContainer)<{ size: OtpInputSize }>(
  ({ theme, size }) => ({
    width: SIZE_TO_HEIGHT(theme)[size],
    height: SIZE_TO_HEIGHT(theme)[size],
    justifyContent: 'center',
  })
)

const StyledBaseTextInput = styled(BaseTextInput)({
  textAlign: 'center',
})
