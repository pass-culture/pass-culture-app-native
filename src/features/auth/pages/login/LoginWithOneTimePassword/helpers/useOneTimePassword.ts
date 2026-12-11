import { useNavigation } from '@react-navigation/native'
import { useCallback, useState } from 'react'

import { isApiError } from 'api/apiHelpers'
import { useSigninSuccess } from 'features/auth/helpers/useSigninSuccess'
import { useOtpChallengeMutation } from 'features/auth/queries/useOtpChallengeMutation'
import { useOtpResponseMutation } from 'features/auth/queries/useOtpResponseMutation'
import {
  RootStackParamList,
  UseNavigationType,
} from 'features/navigation/navigators/RootNavigator/types'
import { useGoBack } from 'features/navigation/useGoBack'

export const useOneTimePassword = (
  params: RootStackParamList['LoginWithOneTimePassword'],
  setErrorMessage?: (message: string) => void
) => {
  const { replace } = useNavigation<UseNavigationType>()
  const { goBack } = useGoBack('Login')

  const [mfaToken, setMfaToken] = useState(params?.mfaToken || ' ')
  const [canRequestOtpChallengeAt, setCanRequestOtpChallengeAtt] = useState<number>()
  const [remainingAttempts, setRemainingAttempts] = useState<number>()
  const [otpLength, setOtpLength] = useState<number>(6)

  const { mutate: requestOtpChallenge, isPending: isOtpChallengePending } =
    useOtpChallengeMutation()

  const { mutate: sendOtpResponse, isPending: isSendOtpResponsePending } = useOtpResponseMutation()

  const isPending = isSendOtpResponsePending || isOtpChallengePending

  const onSignInSuccess = useSigninSuccess(params, 'fromLogin', setErrorMessage)

  const handleRequestOtpChallenge = useCallback(
    (handleNewChallengeSent?: () => void) => {
      if (isPending) return

      requestOtpChallenge(
        { mfaToken },
        {
          onSuccess(data) {
            setMfaToken(data.mfaToken)
            setCanRequestOtpChallengeAtt(data.nextEmailAt)
            setRemainingAttempts(data.retryLeft)
            setOtpLength(data.charCount)
            if (data.newEmailSent) {
              handleNewChallengeSent?.()
            }
          },
          onError(error) {
            if (isApiError(error)) {
              if (error.statusCode === 401 || error.statusCode === 422) {
                goBack()
                return
              }
              if (error.statusCode === 403 && error.content.banExpiration) {
                replace('OneTimePasswordLimit', {
                  banExpirationTimestamp: error.content.banExpiration,
                })
                return
              }
            }
          },
        }
      )
    },
    [goBack, isPending, mfaToken, replace, requestOtpChallenge]
  )

  const handleSendOtpResponse = useCallback(
    (response: string, handleInvalidResponse: () => void) => {
      if (isPending) return

      sendOtpResponse(
        { mfaToken, response },
        {
          async onSuccess(data) {
            if (data.sessionTokens) {
              await onSignInSuccess(data.sessionTokens)
            } else {
              if (data.mfaToken) setMfaToken(data.mfaToken) // mfaToken is present in this else
              setCanRequestOtpChallengeAtt(data.nextEmailAt)
              setRemainingAttempts(data.retryLeft)
              setOtpLength(data.charCount)
              handleInvalidResponse()
            }
          },
          onError(error) {
            if (isApiError(error)) {
              if (error.statusCode === 401 || error.statusCode === 422) {
                goBack()
                return
              }
              if (error.statusCode === 403 && error.content.banExpiration) {
                replace('OneTimePasswordLimit', {
                  banExpirationTimestamp: error.content.banExpiration,
                })
                return
              }
            }
          },
        }
      )
    },
    [goBack, isPending, mfaToken, onSignInSuccess, replace, sendOtpResponse]
  )

  return {
    canRequestOtpChallengeAt,
    otpLength,
    remainingAttempts,
    isPending,
    handleRequestOtpChallenge,
    handleSendOtpResponse,
  }
}
