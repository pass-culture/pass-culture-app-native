import { useMutation } from '@tanstack/react-query'

import { api } from 'api/api'
import { isApiError } from 'api/apiHelpers'
import { useSigninSuccess } from 'features/auth/helpers/useSigninSuccess'
import { isOAuthLoginRequest, LoginRequest, SignInResponseFailure } from 'features/auth/types'
import { RootStackParamList } from 'features/navigation/navigators/RootNavigator/types'
import { LoginRoutineMethod, LoginType } from 'libs/analytics/logEventAnalytics'
import { deviceInfoStoreSelectors } from 'shared/store/deviceInfoStore'

export const useSignInMutation = ({
  params,
  doNotNavigateOnSigninSuccess,
  analyticsMethod = 'fromLogin',
  analyticsType,
  setErrorMessage,
  onFailure,
}: {
  params: RootStackParamList['LoginMethods' | 'LoginMethodsWithLastLoginInfo' | 'SignupMethods']
  doNotNavigateOnSigninSuccess?: boolean
  analyticsMethod?: LoginRoutineMethod
  analyticsType?: LoginType
  onFailure: (error: SignInResponseFailure) => void
  setErrorMessage?: (message: string) => void
}) => {
  const onSuccess = useSigninSuccess(
    params,
    analyticsMethod,
    setErrorMessage,
    analyticsType,
    doNotNavigateOnSigninSuccess
  )

  return useMutation({
    mutationFn: (body: LoginRequest) => {
      const requestBody = { ...body, deviceInfo: deviceInfoStoreSelectors.selectDeviceInfo() }
      const isOAuth = isOAuthLoginRequest(requestBody)
      if (isOAuth) {
        const { provider, ...oauthBody } = requestBody
        return api.postNativeV2OauthssoProviderAuthorize(oauthBody, provider, {
          credentials: 'omit',
        })
      }
      return api.postNativeV2Signin(requestBody, { credentials: 'omit' })
    },

    onSuccess: async (response, body) => {
      await onSuccess(response, body)
    },

    onError: (error, variables) => {
      const errorResponse: SignInResponseFailure = {}
      if (isOAuthLoginRequest(variables)) {
        errorResponse.provider = variables.provider
      }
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
