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

const NETWORK_ERROR_MESSAGE = 'Erreur réseau. Tu peux réessayer une fois la connexion réétablie'
const TOO_MANY_REQUESTS_MESSAGE = 'Nombre de tentatives dépassé. Réessaye dans 1 minute'
const UNEXPECTED_ERROR_MESSAGE = 'Un problème est survenu, réessaie plus tard.'

export const useOneTimePassword = (
  params: RootStackParamList['LoginWithOneTimePassword'],
  setErrorMessage?: (message: string) => void
) => {
  const { replace } = useNavigation<UseNavigationType>()
  const { goBack } = useGoBack('Login')

  const [mfaToken, setMfaToken] = useState(params?.mfaToken || ' ')
  const [canRequestOtpChallengeAt, setCanRequestOtpChallengeAt] = useState<number>()
  const [remainingAttempts, setRemainingAttempts] = useState<number>()
  const [otpLength, setOtpLength] = useState<number>(6)

  const { mutate: requestOtpChallenge, isPending: isOtpChallengePending } =
    useOtpChallengeMutation()

  const { mutate: sendOtpResponse, isPending: isSendOtpResponsePending } = useOtpResponseMutation()

  const isPending = isSendOtpResponsePending || isOtpChallengePending

  const onSignInSuccess = useSigninSuccess(params, 'fromLogin', setErrorMessage)

  const handleOtpError = useCallback(
    (error: unknown) => {
      if (!isApiError(error)) {
        setErrorMessage?.(NETWORK_ERROR_MESSAGE)
        return
      }
      if (error.statusCode === 401 || error.statusCode === 422) {
        goBack()
        return
      }
      if (error.statusCode === 403 && error.content?.banExpiration) {
        replace('OneTimePasswordLimit', {
          banExpirationTimestamp: error.content.banExpiration,
        })
        return
      }
      if (error.statusCode === 429) {
        setErrorMessage?.(TOO_MANY_REQUESTS_MESSAGE)
        return
      }
      setErrorMessage?.(UNEXPECTED_ERROR_MESSAGE)
    },
    [goBack, replace, setErrorMessage]
  )

  const handleRequestOtpChallenge = useCallback(
    (handleNewChallengeSent?: () => void) => {
      if (isPending) return

      requestOtpChallenge(
        { mfaToken },
        {
          onSuccess(data) {
            setMfaToken(data.mfaToken)
            setCanRequestOtpChallengeAt(data.nextEmailAt)
            setRemainingAttempts(data.retryLeft)
            setOtpLength(data.charCount)
            if (data.newEmailSent) {
              handleNewChallengeSent?.()
            }
          },
          onError: handleOtpError,
        }
      )
    },
    [handleOtpError, isPending, mfaToken, requestOtpChallenge]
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
              setCanRequestOtpChallengeAt(data.nextEmailAt)
              setRemainingAttempts(data.retryLeft)
              setOtpLength(data.charCount)
              handleInvalidResponse()
            }
          },
          onError: handleOtpError,
        }
      )
    },
    [handleOtpError, isPending, mfaToken, onSignInSuccess, sendOtpResponse]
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
