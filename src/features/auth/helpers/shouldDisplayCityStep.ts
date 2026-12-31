import { dateDiffInFullYears } from 'libs/dates'

const OVER_AGE_FOR_A_BENEFICIARY_ACCOUNT = 19

export const shouldDisplayCityStep = (birthdate?: string): boolean => {
  if (!birthdate) {
    return false
  }
  const birthdateDate = new Date(birthdate)
  const age = dateDiffInFullYears(birthdateDate, new Date())
  return age >= OVER_AGE_FOR_A_BENEFICIARY_ACCOUNT
}
