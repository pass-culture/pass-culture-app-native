import { DepositType, UserRole } from 'api/gen'
import { getActivatedCredits } from 'features/auth/helpers/getActivatedCredits'

describe('getActivatedCredits', () => {
  it.each`
    depositType                | roles                              | hasActivatedCredit17 | hasActivatedCredit18 | hasPreReformUnderageCredit
    ${DepositType.GRANT_17_18} | ${[UserRole.UNDERAGE_BENEFICIARY]} | ${true}              | ${false}             | ${false}
    ${DepositType.GRANT_17_18} | ${[UserRole.BENEFICIARY]}          | ${false}             | ${true}              | ${false}
    ${DepositType.GRANT_FREE}  | ${[UserRole.FREE_BENEFICIARY]}     | ${false}             | ${false}             | ${false}
    ${DepositType.GRANT_15_17} | ${[UserRole.UNDERAGE_BENEFICIARY]} | ${false}             | ${false}             | ${true}
    ${DepositType.GRANT_18}    | ${[UserRole.BENEFICIARY]}          | ${false}             | ${false}             | ${false}
    ${undefined}               | ${[]}                              | ${false}             | ${false}             | ${false}
  `(
    'should return credit 17: $hasActivatedCredit17, credit 18: $hasActivatedCredit18, pre-reform: $hasPreReformUnderageCredit for a $depositType deposit and roles $roles',
    ({
      depositType,
      roles,
      ...activatedCredits
    }: {
      depositType?: DepositType
      roles: UserRole[]
      hasActivatedCredit17: boolean
      hasActivatedCredit18: boolean
      hasPreReformUnderageCredit: boolean
    }) => {
      expect(getActivatedCredits({ depositType, roles })).toEqual(activatedCredits)
    }
  )
})
