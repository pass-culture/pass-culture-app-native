import React, { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'
import styled from 'styled-components/native'
import { v4 as uuidv4 } from 'uuid'

import { hiddenFromScreenReader } from 'shared/accessibility/helpers/hiddenFromScreenReader'
import { useMobileFontScaleToDisplay } from 'shared/accessibility/helpers/zoomHelpers'
import { FlexInputLabel } from 'ui/components/InputLabel/FlexInputLabel'
import { FieldErrorMessage } from 'ui/components/inputs/FieldErrorMessage'
import { LabelContainer } from 'ui/components/inputs/LabelContainer'
import {
  OneTimePasswordDigitInput,
  OtpInputSize,
} from 'ui/components/inputs/OneTimePasswordInput/OneTimePasswordDigitInput'
import {
  isInvalidCharacter,
  useOneTimePasswordInput,
} from 'ui/components/inputs/OneTimePasswordInput/useOneTimePasswordInput'
import { RequiredIndicator } from 'ui/components/inputs/types'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Typo } from 'ui/theme'
import { ErrorMessage } from 'ui/web/errors/ErrorMessage'

const hiddenFromScreenReaderMobile = Platform.OS === 'web' ? {} : hiddenFromScreenReader()
const FORMAT_EXAMPLE_BASE = '538299'
const INVALID_CHARACTER_MESSAGE = 'Le code ne doit contenir que des chiffres'

type Props = {
  label: string
  code: string[]
  onCodeChange: (code: string[]) => void
  numberOfInputs?: number
  errorMessage?: string
  disabled?: boolean
  requiredIndicator?: RequiredIndicator
  size?: OtpInputSize
}

export const OneTimePasswordInput = ({
  label,
  code,
  onCodeChange,
  numberOfInputs = 6,
  errorMessage,
  disabled = false,
  requiredIndicator,
  size = 'regular',
}: Props) => {
  const [inputId] = useState(() => uuidv4())
  const {
    characters,
    hasInvalidCharacter,
    focusedIndex,
    handleFocus,
    handleBlur,
    setInputRef,
    handleChangeText,
    handleKeyPress,
  } = useOneTimePasswordInput({ code, numberOfInputs, onCodeChange })

  const inputLabel = requiredIndicator === 'symbol' ? `${label}\u00A0*` : label

  const formatExample = Array.from(
    { length: numberOfInputs },
    (_, index) => FORMAT_EXAMPLE_BASE[index % FORMAT_EXAMPLE_BASE.length]
  ).join('')

  const descriptionAndRequired = (
    <React.Fragment>
      <LabelTextContainer>
        <Typo.Body>{inputLabel}</Typo.Body>
        <Description>{`Format\u00a0: ${formatExample}`}</Description>
      </LabelTextContainer>
      {requiredIndicator === 'explicit' ? (
        <StyledBodyAccentXs>Obligatoire</StyledBodyAccentXs>
      ) : null}
    </React.Fragment>
  )

  const labels = useMobileFontScaleToDisplay({
    default: descriptionAndRequired,
    at200PercentZoom: <FlexViewColumn>{descriptionAndRequired}</FlexViewColumn>,
  })

  const displayedErrorMessage = hasInvalidCharacter ? INVALID_CHARACTER_MESSAGE : errorMessage

  useEffect(
    function announceErrorMessage() {
      // On web, ErrorMessage has role="alert" which already announces the message
      if (Platform.OS === 'web' || !displayedErrorMessage) return
      // queue avoids the announcement being interrupted by a focus change on iOS
      AccessibilityInfo.announceForAccessibilityWithOptions(displayedErrorMessage, { queue: true })
    },
    [displayedErrorMessage]
  )

  return (
    <Container>
      <FlexInputLabel htmlFor={`${inputId}-0`}>
        <LabelContainer {...hiddenFromScreenReaderMobile}>{labels}</LabelContainer>
      </FlexInputLabel>
      <InputsContainer gap={2}>
        {characters.map((character, index) => (
          <OneTimePasswordDigitInput
            key={index} //NOSONAR(typescript:S6479) Inputs are fixed and never reordered
            nativeID={`${inputId}-${index}`}
            accessibilityLabel={`${label} - caractère ${index + 1} sur ${numberOfInputs}`}
            character={character}
            size={size}
            isError={!!errorMessage || isInvalidCharacter(character)}
            isDisabled={disabled}
            isFocused={focusedIndex === index}
            inputRef={(ref) => setInputRef(index, ref)}
            onChangeText={(text) => handleChangeText(index, text)}
            onKeyPress={(key) => handleKeyPress(index, key)}
            onFocus={() => handleFocus(index)}
            onBlur={handleBlur}
          />
        ))}
      </InputsContainer>
      <ErrorMessage>
        {displayedErrorMessage ? <StyledFieldErrorMessage message={displayedErrorMessage} /> : null}
      </ErrorMessage>
    </Container>
  )
}

const Container = styled.View({
  alignItems: 'flex-start',
  width: '100%',
})

const InputsContainer = styled(ViewGap)({
  flexDirection: 'row',
  flexWrap: 'wrap',
})

const StyledBodyAccentXs = styled(Typo.BodyAccentXs)(({ theme }) => ({
  color: theme.designSystem.color.text.subtle,
}))

const FlexViewColumn = styled.View({
  flexDirection: 'column',
})

const Description = styled(StyledBodyAccentXs)(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing['2xs'],
}))

const LabelTextContainer = styled.View({
  flex: 1,
  minWidth: 0,
})

const StyledFieldErrorMessage = styled(FieldErrorMessage)(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.xs,
}))
