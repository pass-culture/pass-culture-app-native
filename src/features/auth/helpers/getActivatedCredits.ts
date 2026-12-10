import { DepositType, UserProfileResponse, UserRole } from 'api/gen'

export type ActivatedCredits = {
  hasActivatedCredit17: boolean
  hasActivatedCredit18: boolean
  // Credit 15-17 granted before the reform: the backend moves it to a GRANT_17_18 deposit at 17 by itself
  // (core/finance/deposit_api.py recredit_users), which is not an activation by the young person
  hasPreReformUnderageCredit: boolean
}

// The credits 17 and 18 of the 2025 reform share one GRANT_17_18 deposit. The backend gives the UNDERAGE_BENEFICIARY
// role with the credit 17 and replaces it with BENEFICIARY with the credit 18 (pass-culture-main,
// core/users/eligibility_api.py add_eligibility_role and core/finance/deposit_api.py). Neither role is removed when the
// credit expires or the account is suspended. Once the credit 18 is received, the credit 17 can no longer be read.
export const getActivatedCredits = ({
  depositType,
  roles,
}: Pick<UserProfileResponse, 'depositType' | 'roles'>): ActivatedCredits => {
  const hasCredit17And18Deposit = depositType === DepositType.GRANT_17_18
  return {
    hasActivatedCredit17: hasCredit17And18Deposit && roles.includes(UserRole.UNDERAGE_BENEFICIARY),
    hasActivatedCredit18: hasCredit17And18Deposit && roles.includes(UserRole.BENEFICIARY),
    hasPreReformUnderageCredit: depositType === DepositType.GRANT_15_17,
  }
}
