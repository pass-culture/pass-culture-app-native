import { SubscriptionStepperResponseV3 } from 'api/gen'
import { UserEligibilityType } from 'features/auth/helpers/getEligibilityType'

type Params = {
  enableSimplifiedActivation18: boolean
  userDomainsCreditInitial?: number
  userEligibilityType?: UserEligibilityType
  underageOkIdentityCheckMethod: SubscriptionStepperResponseV3['underageOkIdentityCheckMethod']
}

export const shouldUseSimplifiedActivation18 = ({
  enableSimplifiedActivation18,
  userDomainsCreditInitial,
  userEligibilityType,
  underageOkIdentityCheckMethod,
}: Params): boolean =>
  enableSimplifiedActivation18 &&
  userEligibilityType === UserEligibilityType.ELIGIBLE_CREDIT_V3_18 &&
  (userDomainsCreditInitial ?? 0) > 0 &&
  (underageOkIdentityCheckMethod === 'ubble' ||
    underageOkIdentityCheckMethod === 'dms' ||
    underageOkIdentityCheckMethod === 'educonnect')
