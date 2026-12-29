import React, { FC, useEffect } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'
import styled, { useTheme } from 'styled-components/native'

import { ErrorPlain } from 'ui/svg/icons/ErrorPlain'
import { ErrorMessage } from 'ui/web/errors/ErrorMessage'

import { InputRule } from './rules/InputRule'

interface Props {
  errorMessage?: string | null
  visible: boolean
  numberOfSpacesTop?: number
  centered?: boolean
  accessibilityElementsHidden?: boolean
}

export const InputError: FC<Props> = ({
  errorMessage: messageId,
  visible,
  numberOfSpacesTop,
  centered,
  accessibilityElementsHidden = true,
}) => {
  const theme = useTheme()

  // On web, ErrorMessage has role="alert" which already announces the message
  const shouldAnnounce =
    Platform.OS !== 'web' && visible && !!messageId && !accessibilityElementsHidden
  useEffect(
    function announceErrorMessage() {
      if (!shouldAnnounce || !messageId) return
      // queue avoids the announcement being interrupted by a focus change on iOS
      AccessibilityInfo.announceForAccessibilityWithOptions(messageId, { queue: true })
    },
    [shouldAnnounce, messageId]
  )

  return (
    <ErrorMessage>
      {visible && messageId ? (
        <Container
          numberOfSpacesTop={numberOfSpacesTop ?? theme.designSystem.size.spacing['2xs']}
          accessibilityElementsHidden={accessibilityElementsHidden}
          importantForAccessibility={accessibilityElementsHidden ? 'no' : 'auto'}>
          <InputRule
            title={messageId}
            type="Error"
            icon={ErrorPlain}
            testIdSuffix="warn"
            iconSize={theme.designSystem.size.icon.s}
            centered={centered}
          />
        </Container>
      ) : null}
    </ErrorMessage>
  )
}

const Container = styled.View<{ numberOfSpacesTop: number }>(({ numberOfSpacesTop }) => ({
  marginTop: numberOfSpacesTop,
  width: '100%',
}))
