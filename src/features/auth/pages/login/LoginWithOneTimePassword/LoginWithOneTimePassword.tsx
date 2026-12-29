import { useRoute } from '@react-navigation/native'
import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components/native'

import { OtpLastAttemptBanner } from 'features/auth/components/OtpLastAttemptBanner'
import { OtpNewCodeSentBanner } from 'features/auth/components/OtpNewCodeSentBanner'
import { RemainingCodeAttempts } from 'features/auth/components/RemainingCodeAttempts'
import { ResendCodeRemainingSec } from 'features/auth/components/ResendCodeRemainingSec'
import { getOtpRemainingSecond } from 'features/auth/helpers/getAndFormatOtpRemainingTime'
import { useOneTimePasswordCode } from 'features/auth/helpers/useOneTimePasswordCode'
import { useOneTimePassword } from 'features/auth/pages/login/LoginWithOneTimePassword/helpers/useOneTimePassword'
import { UseRouteType } from 'features/navigation/navigators/RootNavigator/types'
import { analytics } from 'libs/analytics/provider'
import { Form } from 'ui/components/Form'
import { OneTimePasswordInput } from 'ui/components/inputs/OneTimePasswordInput/OneTimePasswordInput'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Button } from 'ui/designSystem/Button/Button'
import { PageWithHeader } from 'ui/pages/PageWithHeader'
import { Typo } from 'ui/theme'
import { setTextSemantic } from 'ui/theme/typographyAttrs/setTextSemantic'

export const LoginWithOneTimePassword = () => {
  const { params } = useRoute<UseRouteType<'LoginWithOneTimePassword'>>()

  const hasRequestedFirstOtp = useRef(false)
  const [resendEmailRemainingSec, setResendEmailRemainingSec] = useState(0)
  const [displayNewCodeBanner, setDisplayNewCodeBanner] = useState(false)
  const [displayRemainingAttempts, setDisplayRemainingAttempts] = useState(false)
  const [codeError, setCodeError] = useState<string>()

  const {
    canRequestOtpChallengeAt,
    otpLength,
    remainingAttempts,
    isPending,
    handleRequestOtpChallenge,
    handleSendOtpResponse,
  } = useOneTimePassword(params, setCodeError)

  const { code, isCodeComplete, setCode } = useOneTimePasswordCode({
    numberOfInputs: otpLength,
  })

  useEffect(
    function requestFirstChallenge() {
      if (hasRequestedFirstOtp.current) return
      hasRequestedFirstOtp.current = true
      handleRequestOtpChallenge()
    },
    [handleRequestOtpChallenge]
  )

  useEffect(
    function updateResendEmailRemainingSec() {
      if (!canRequestOtpChallengeAt) return

      const initialRemainingSeconds = getOtpRemainingSecond(canRequestOtpChallengeAt)
      // Ok to have one additionnal render here for init when canRequestOtpChallengeAt change to keep code simple
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResendEmailRemainingSec(initialRemainingSeconds)
      if (initialRemainingSeconds === 0) return

      const interval = setInterval(() => {
        const remainingSeconds = getOtpRemainingSecond(canRequestOtpChallengeAt)
        setResendEmailRemainingSec(remainingSeconds)
        if (remainingSeconds === 0) clearInterval(interval)
      }, 1000)

      return () => clearInterval(interval)
    },
    [canRequestOtpChallengeAt]
  )

  const handleCodeChange = (nextCode: string[]) => {
    setCode(nextCode)
    setCodeError(undefined)
  }

  const handleContinue = () => {
    if (!isCodeComplete || isPending || !hasRequestedFirstOtp.current) return

    setCodeError(undefined)
    handleSendOtpResponse(code.join(''), () => {
      setDisplayRemainingAttempts(true)
      setCodeError('Le code renseigné est incorrect')
    })
  }

  const handleResendEmailWithBannerReset = () => {
    if (isPending || !hasRequestedFirstOtp.current) return

    void analytics.logResendOneTimePasswordEmail()
    setDisplayNewCodeBanner(false)
    setCodeError(undefined)
    handleRequestOtpChallenge(() => {
      setDisplayNewCodeBanner(true)
    })
  }

  const isLastAttempt = remainingAttempts === 1
  const hasInformation = displayNewCodeBanner || resendEmailRemainingSec > 0 || isLastAttempt

  return (
    <PageWithHeader
      shouldLimitWidth
      title="Connexion"
      scrollChildren={
        <React.Fragment>
          <TitleContainer>
            <Typo.Title3 {...setTextSemantic('h2')}>Consulte ta boîte mail</Typo.Title3>
          </TitleContainer>
          <Form.MaxWidth>
            <OneTimePasswordInput
              label="Saisis le code de vérification que tu as reçu à ton adresse e-mail"
              code={code}
              onCodeChange={handleCodeChange}
              numberOfInputs={otpLength}
              errorMessage={codeError}
            />
            {hasInformation ? (
              <InformationContainer gap={4}>
                {displayNewCodeBanner ? <OtpNewCodeSentBanner /> : null}
                {resendEmailRemainingSec > 0 ? (
                  <ResendCodeRemainingSec resendRemainingSec={resendEmailRemainingSec} />
                ) : null}
                {isLastAttempt ? <OtpLastAttemptBanner /> : null}
              </InformationContainer>
            ) : null}
            <ButtonContainer gap={4}>
              {displayRemainingAttempts && !!remainingAttempts && remainingAttempts > 1 ? (
                <RemainingCodeAttempts remainingAttempts={remainingAttempts} />
              ) : null}
              <Button
                variant="primary"
                color="brand"
                wording="Continuer"
                disabled={!isCodeComplete || isPending}
                onPress={handleContinue}
              />
              <Button
                variant="tertiary"
                color="neutral"
                wording="Renvoyer l’email"
                disabled={!!resendEmailRemainingSec || isPending}
                onPress={handleResendEmailWithBannerReset}
              />
            </ButtonContainer>
          </Form.MaxWidth>
        </React.Fragment>
      }
    />
  )
}

const TitleContainer = styled.View(({ theme }) => ({
  marginBottom: theme.designSystem.size.spacing.xl,
}))

const InformationContainer = styled(ViewGap)(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.l,
}))

const ButtonContainer = styled(ViewGap)(({ theme }) => ({
  width: '100%',
  maxWidth: theme.buttons.maxWidth,
  marginTop: theme.designSystem.size.spacing.l,
  marginBottom: theme.designSystem.size.spacing.l,
}))
