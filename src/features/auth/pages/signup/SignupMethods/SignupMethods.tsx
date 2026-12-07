import { useRoute, useNavigation } from '@react-navigation/native'
import React, { FunctionComponent, useCallback } from 'react'
import styled from 'styled-components/native'

import { AuthenticationButton } from 'features/auth/components/AuthenticationButton/AuthenticationButton'
import { SSOButtonApple } from 'features/auth/components/SSOButton/SSOButtonApple'
import { SSOButtonGoogle } from 'features/auth/components/SSOButton/SSOButtonGoogle'
import { getSnackbarSSOErrorMessage } from 'features/auth/helpers/getSSOErrorMessage'
import { SignInResponseFailure } from 'features/auth/types'
import {
  StepperOrigin,
  UseNavigationType,
  UseRouteType,
} from 'features/navigation/navigators/RootNavigator/types'
import { analytics } from 'libs/analytics/provider'
import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { SeparatorWithText } from 'ui/components/SeparatorWithText'
import { InternalTouchableLink } from 'ui/components/touchableLink/InternalTouchableLink'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Button } from 'ui/designSystem/Button/Button'
import { showErrorSnackBar } from 'ui/designSystem/Snackbar/snackBar.store'
import { PageWithHeader } from 'ui/pages/PageWithHeader'
import { EmailFilled } from 'ui/svg/icons/EmailFilled'
import { StepperValidate } from 'ui/svg/icons/StepperValidate'
import { Typo } from 'ui/theme'
import { setTextSemantic } from 'ui/theme/typographyAttrs/setTextSemantic'

export const SignupMethods: FunctionComponent = () => {
  const { params } = useRoute<UseRouteType<'SignupMethods'>>()
  const { navigate } = useNavigation<UseNavigationType>()
  const enableAppleSSO = useFeatureFlag(RemoteStoreFeatureFlags.WIP_ENABLE_APPLE_SSO)

  const onLogLoginAnalytics = useCallback(() => {
    void analytics.logLoginClicked({ from: 'signupMethods' })
  }, [])

  const onSSOSignUpFailure = useCallback(
    (response: SignInResponseFailure) => {
      const content = response.content
      const failureCode = content && 'code' in content ? content.code : undefined
      if (failureCode === 'SSO_EMAIL_NOT_FOUND') {
        return navigate('SignupForm', {
          accountCreationToken:
            content && 'accountCreationToken' in content ? content.accountCreationToken : undefined,
          email: content && 'email' in content ? content.email : undefined,
          from: StepperOrigin.SIGNUP_METHODS,
          ssoProvider: response.provider,
        })
      }
      showErrorSnackBar(getSnackbarSSOErrorMessage({ response, context: 'signup' }))
    },
    [navigate]
  )

  return (
    <PageWithHeader
      shouldLimitWidth
      shouldDisplayBackButton
      title="Inscription"
      scrollChildren={
        <React.Fragment>
          <TitleContainer>
            <Typo.Title3 {...setTextSemantic('h2')}>Crée-toi un compte</Typo.Title3>
          </TitleContainer>
          <SeparatorWithText label="Méthode recommandée" icon={StepperValidate} color="primary" />
          <StyledViewGap gap={4}>
            <SSOButtonGoogle type="signup" onSignInFailure={onSSOSignUpFailure} />
            {enableAppleSSO ? (
              <SSOButtonApple type="signup" onSignInFailure={onSSOSignUpFailure} />
            ) : null}
            <SeparatorWithText label="ou" />
            <InternalTouchableLink
              as={Button}
              variant="secondary"
              color="neutral"
              icon={EmailFilled}
              wording="S’inscrire avec mon e-mail"
              navigateTo={{ screen: 'SignupForm', params }}
            />
          </StyledViewGap>
        </React.Fragment>
      }
      fixedBottomChildren={<SignUpButton type="login" onAdditionalPress={onLogLoginAnalytics} />}
    />
  )
}

const StyledViewGap = styled(ViewGap)(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.l,
  marginBottom: theme.designSystem.size.spacing['3xl'],
}))

const TitleContainer = styled.View(({ theme }) => ({
  marginBottom: theme.designSystem.size.spacing.xl,
}))

const SignUpButton = styled(AuthenticationButton).attrs(({ theme }) => ({
  linkColor: theme.designSystem.color.text.brandSecondary,
}))``
