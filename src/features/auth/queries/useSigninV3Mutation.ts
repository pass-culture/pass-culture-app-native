import { useNavigation } from '@react-navigation/native'
import { useMutation } from '@tanstack/react-query'
import { useRef } from 'react'

import { api } from 'api/api'
import { isApiError } from 'api/apiHelpers'
import { SigninRequestV3 } from 'api/gen'
import { SignInResponseFailure } from 'features/auth/types'
import {
  RootStackParamList,
  UseNavigationType,
} from 'features/navigation/navigators/RootNavigator/types'
import { analytics } from 'libs/analytics/provider'
import { deviceInfoStoreSelectors } from 'shared/store/deviceInfoStore'

export const useSignInV3Mutation = ({
  params,
  onFailure,
}: {
  params: Omit<RootStackParamList['LoginWithOneTimePassword'], 'mfaToken'>
  doNotNavigateOnSigninSuccess?: boolean
  onFailure: (error: SignInResponseFailure) => void
}) => {
  const { navigate } = useNavigation<UseNavigationType>()
  const attempt = useRef(0)

  const logConnexionStep = (status: 'error' | 'success') => {
    attempt.current += 1
    void analytics.logConnexionFunnel({ step: 'connexion', attempt: attempt.current, status })
  }

  return useMutation({
    mutationFn: (body: Omit<SigninRequestV3, 'deviceInfo'>) => {
      const requestBody = { ...body, deviceInfo: deviceInfoStoreSelectors.selectDeviceInfo() }
      return api.postNativeV3Signin(requestBody)
    },

    onSuccess: (response) => {
      const firstMfa = response.availableMfas[0]
      if (!firstMfa) throw new Error('No MFA available')

      logConnexionStep('success')

      navigate('LoginWithOneTimePassword', {
        ...params,
        mfaToken: firstMfa.mfaToken,
      })
    },

    onError: (error) => {
      logConnexionStep('error')
      const errorResponse: SignInResponseFailure = {}

      if (isApiError(error)) {
        errorResponse.statusCode = error.statusCode
        errorResponse.content = error.content
      } else {
        errorResponse.content = { code: 'NETWORK_REQUEST_FAILED', general: [] }
      }
      onFailure(errorResponse)
    },
  })
}
