import { useMutation } from '@tanstack/react-query'

import { api } from 'api/api'
import { OtpChallengeRequestV3 } from 'api/gen/api'

export const useOtpChallengeMutation = () => {
  return useMutation({
    mutationFn: (body: OtpChallengeRequestV3) => api.postNativeV3OtpChallenge(body),
  })
}
