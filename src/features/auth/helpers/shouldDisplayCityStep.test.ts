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

  it('should return false for undefined birthdate', () => {
    expect(shouldDisplayCityStep(undefined)).toBe(false)
  })

  it('should return false for empty string birthdate', () => {
    expect(shouldDisplayCityStep('')).toBe(false)
  })

  it('should return false for invalid birthdate', () => {
    expect(shouldDisplayCityStep('invalid-date')).toBe(false)
  })

  it('should return true for user exactly 19 years old (past birthday)', () => {
    const birthdate = new Date()
    birthdate.setFullYear(birthdate.getFullYear() - 19)
    birthdate.setMonth(birthdate.getMonth() - 1)

    expect(shouldDisplayCityStep(birthdate.toISOString().split('T')[0])).toBe(true)
  })

  it('should return false for user exactly 19 years old (future birthday)', () => {
    const birthdate = new Date()
    birthdate.setFullYear(birthdate.getFullYear() - 19)
    birthdate.setMonth(birthdate.getMonth() + 1)

    expect(shouldDisplayCityStep(birthdate.toISOString().split('T')[0])).toBe(false)
  })
})
