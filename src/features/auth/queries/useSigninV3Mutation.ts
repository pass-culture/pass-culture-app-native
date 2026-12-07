import { useNavigation } from '@react-navigation/native'
import { useMutation } from '@tanstack/react-query'

import { api } from 'api/api'
import { isApiError } from 'api/apiHelpers'
import { SigninRequestV3 } from 'api/gen'
import { SignInResponseFailure } from 'features/auth/types'
import {
  RootStackParamList,
  UseNavigationType,
} from 'features/navigation/navigators/RootNavigator/types'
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

  return useMutation({
    mutationFn: (body: Omit<SigninRequestV3, 'deviceInfo'>) => {
      const requestBody = { ...body, deviceInfo: deviceInfoStoreSelectors.selectDeviceInfo() }
      return api.postNativeV3Signin(requestBody)
    },

    onSuccess: (response) => {
      const firstMfa = response.availableMfas[0]
      if (!firstMfa) throw new Error('No MFA available')

      navigate('LoginWithOneTimePassword', {
        ...params,
        mfaToken: firstMfa.mfaToken,
      })
    },

    onError: (error) => {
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
