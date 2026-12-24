import { shouldDisplayCityStep } from 'features/auth/helpers/shouldDisplayCityStep'

describe('shouldDisplayCityStep', () => {
  it('should return true for users 19 years or older', () => {
    const birthdate = new Date()
    birthdate.setFullYear(birthdate.getFullYear() - 20)

    expect(shouldDisplayCityStep(birthdate.toISOString().split('T')[0])).toBe(true)
  })

  it('should return false for users under 19 years old', () => {
    const birthdate = new Date()
    birthdate.setFullYear(birthdate.getFullYear() - 18)

    expect(shouldDisplayCityStep(birthdate.toISOString().split('T')[0])).toBe(false)
  })

  it('should return true for user exactly 19 years old', () => {
    const birthdate = new Date()
    birthdate.setFullYear(birthdate.getFullYear() - 19)
    birthdate.setMonth(birthdate.getMonth())

    expect(shouldDisplayCityStep(birthdate.toISOString().split('T')[0])).toBe(true)
  })

  it.each([undefined, ' ', 'invalid'])('should return an false for %p', (birthdate) => {
    expect(shouldDisplayCityStep(birthdate)).toEqual(false)
  })
})
