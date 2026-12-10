import { useMutation, useQueryClient } from '@tanstack/react-query'

import { api } from 'api/api'
import { UserProfilePatchRequest } from 'api/gen'
import { UserProfile } from 'features/share/types'
import { QueryKeys } from 'libs/queryKeys'

type UserProfileResponseWithoutComputedStatus = Omit<
  UserProfile,
  | 'statusType'
  | 'creditType'
  | 'eligibilityType'
  | 'hasActivatedCredit17'
  | 'hasActivatedCredit18'
  | 'hasPreReformUnderageCredit'
>

type Options = {
  onSuccess?: (
    data: UserProfileResponseWithoutComputedStatus,
    body: UserProfilePatchRequest
  ) => void
  onError?: (error: unknown) => void
}

export const usePatchProfileMutation = ({ onError, onSuccess }: Options) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: UserProfilePatchRequest) => api.patchNativeV1Profile(body),
    onSuccess(response: UserProfileResponseWithoutComputedStatus, variables) {
      client.setQueryData(
        [QueryKeys.USER_PROFILE],
        (old: UserProfileResponseWithoutComputedStatus | undefined) => ({
          ...old,
          ...response,
        })
      )
      onSuccess?.(response, variables)
    },
    onError,
  })
}
