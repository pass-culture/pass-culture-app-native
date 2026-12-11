import { useMutation } from '@tanstack/react-query'

import { api } from 'api/api'
import { OtpRequestV3 } from 'api/gen/api'

export const useOtpResponseMutation = () => {

  return useMutation({
    mutationFn: (body: OtpRequestV3) => api.postNativeV3OtpResponse(body),
  })
}
