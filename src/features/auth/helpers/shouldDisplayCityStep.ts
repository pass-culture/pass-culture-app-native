import { dateDiffInFullYears } from 'libs/dates'

const MINIMUM_AGE_FOR_CITY_STEP = 19

export const shouldDisplayCityStep = (birthdate: string | undefined): boolean => {
  if (!birthdate) {
    return false
  }

  try {
    const birthdateDate = new Date(birthdate)
    const age = dateDiffInFullYears(birthdateDate, new Date())
    return age >= MINIMUM_AGE_FOR_CITY_STEP
  } catch {
    return false
  }
}
