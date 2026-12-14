import { IdentityCheckMethod } from 'api/gen'
import { UserEligibilityType } from 'features/auth/helpers/getEligibilityType'

import { shouldUseSimplifiedActivation18 } from './shouldUseSimplifiedActivation18'

describe('shouldUseSimplifiedActivation18', () => {
  it.each([IdentityCheckMethod.ubble, IdentityCheckMethod.dms, IdentityCheckMethod.educonnect])(
    'should accept a previously credited user identified with %s',
    (method) => {
      expect(
        shouldUseSimplifiedActivation18({
          enableSimplifiedActivation18: true,
          userDomainsCreditInitial: 150,
          userEligibilityType: UserEligibilityType.ELIGIBLE_CREDIT_V3_18,
          underageOkIdentityCheckMethod: method,
        })
      ).toBe(true)
    }
  )

  it('should preserve the standard journey when the flag is disabled', () => {
    expect(
      shouldUseSimplifiedActivation18({
        enableSimplifiedActivation18: false,
        userDomainsCreditInitial: 150,
        userEligibilityType: UserEligibilityType.ELIGIBLE_CREDIT_V3_18,
        underageOkIdentityCheckMethod: IdentityCheckMethod.ubble,
      })
    ).toBe(false)
  })

  it('should reject users who are not eligible for the eighteen credit', () => {
    expect(
      shouldUseSimplifiedActivation18({
        enableSimplifiedActivation18: true,
        userDomainsCreditInitial: 0,
        userEligibilityType: UserEligibilityType.NOT_ELIGIBLE,
        underageOkIdentityCheckMethod: IdentityCheckMethod.ubble,
      })
    ).toBe(false)
  })

  it.each([undefined, null])('should reject a missing 17 identity check method: %s', (method) => {
    expect(
      shouldUseSimplifiedActivation18({
        enableSimplifiedActivation18: true,
        userDomainsCreditInitial: 150,
        userEligibilityType: UserEligibilityType.ELIGIBLE_CREDIT_V3_18,
        underageOkIdentityCheckMethod: method,
      })
    ).toBe(false)
  })
})
