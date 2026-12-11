import { UserRole } from 'api/gen'

export type ActivatedCredits = {
  hasActivatedCredit17: boolean
  hasActivatedCredit18: boolean
}

// The backend gives UNDERAGE_BENEFICIARY when an underage credit is activated (credit 17, or credit 15-17 before the
// 2025 reform) and replaces it with BENEFICIARY when a credit 18 is activated (pass-culture-main,
// core/users/eligibility_api.py add_eligibility_role and core/users/models.py add_beneficiary_role). Neither role is
// removed when the credit expires. Moving a credit 15-17 to the credit 17 keeps the role, so it is not an activation.
export const getActivatedCredits = (roles: UserRole[]): ActivatedCredits => ({
  hasActivatedCredit17: roles.includes(UserRole.UNDERAGE_BENEFICIARY),
  hasActivatedCredit18: roles.includes(UserRole.BENEFICIARY),
})
