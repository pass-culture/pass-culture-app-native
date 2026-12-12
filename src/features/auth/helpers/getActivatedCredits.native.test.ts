import { UserRole } from 'api/gen'
import { getActivatedCredits } from 'features/auth/helpers/getActivatedCredits'

describe('getActivatedCredits', () => {
  it.each`
    roles                                             | hasActivatedCredit17 | hasActivatedCredit18
    ${[UserRole.UNDERAGE_BENEFICIARY]}                | ${true}              | ${false}
    ${[UserRole.BENEFICIARY]}                         | ${false}             | ${true}
    ${[UserRole.FREE_BENEFICIARY]}                    | ${false}             | ${false}
    ${[UserRole.UNDERAGE_BENEFICIARY, UserRole.TEST]} | ${true}              | ${false}
    ${[]}                                             | ${false}             | ${false}
  `(
    'should return credit 17: $hasActivatedCredit17 and credit 18: $hasActivatedCredit18 for roles $roles',
    ({
      roles,
      ...activatedCredits
    }: {
      roles: UserRole[]
      hasActivatedCredit17: boolean
      hasActivatedCredit18: boolean
    }) => {
      expect(getActivatedCredits(roles)).toEqual(activatedCredits)
    }
  )
})
