import React, { FunctionComponent } from 'react'
import { ViewProps } from 'react-native'
import styled, { DefaultTheme } from 'styled-components/native'

import { FirstLineIconContainer } from 'ui/components/inputs/FirstLineIconContainer'
import { ErrorFilled } from 'ui/svg/icons/ErrorFilled'
import { Typo } from 'ui/theme'

type Props = ViewProps & {
  message: string
  typography?: 'bodyAccentS' | 'bodyXs'
}

export const FieldErrorMessage: FunctionComponent<Props> = ({
  message,
  typography = 'bodyAccentS',
  ...viewProps
}) => {
  const ErrorText = ErrorTextByTypography[typography]

  return (
    <Container {...viewProps}>
      <FirstLineIconContainer typography={typography}>
        <ErrorIcon />
      </FirstLineIconContainer>
      <ErrorText>{message}</ErrorText>
    </Container>
  )
}

const Container = styled.View({
  flexDirection: 'row',
  alignItems: 'flex-start',
})

const errorTextStyle = ({ theme }: { theme: DefaultTheme }) => ({
  flexShrink: 1,
  color: theme.designSystem.color.text.error,
  marginLeft: theme.designSystem.size.spacing.xs,
})

const ErrorTextByTypography = {
  bodyAccentS: styled(Typo.BodyAccentS)(errorTextStyle),
  bodyXs: styled(Typo.BodyXs)(errorTextStyle),
}

const ErrorIcon = styled(ErrorFilled).attrs(({ theme }) => ({
  color: theme.designSystem.color.icon.error,
  size: theme.designSystem.size.icon.s,
}))``
