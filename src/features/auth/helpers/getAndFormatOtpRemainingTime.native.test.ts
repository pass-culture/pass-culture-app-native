import {
  formatOtpRemainingTime,
  getAndFormatOtpRemainingTime,
  getOtpRemainingSecond,
} from 'features/auth/helpers/getAndFormatOtpRemainingTime'

const NOW_IN_SECONDS = 1_700_000_000

describe('getOtpRemainingSecond', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW_IN_SECONDS * 1000)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it.each<[number, number]>([
    [NOW_IN_SECONDS - 10, 0],
    [NOW_IN_SECONDS, 0],
    [NOW_IN_SECONDS + 1, 1],
    [NOW_IN_SECONDS + 3600, 3600],
  ])('returns remaining seconds until end timestamp %s: %i', (endTimestamp, expected) => {
    expect(getOtpRemainingSecond(endTimestamp)).toBe(expected)
  })

  it('rounds up partial seconds', () => {
    jest.spyOn(Date, 'now').mockReturnValueOnce(NOW_IN_SECONDS * 1000 + 500)

    expect(getOtpRemainingSecond(NOW_IN_SECONDS + 1)).toBe(1)
  })
})

describe('formatOtpRemainingTime', () => {
  it.each<[number, string]>([
    [0, '0 seconde'],
    [1, '1 seconde'],
    [59, '59 secondes'],
    [60, '1 minute'],
    [120, '2 minutes'],
    [3600, '1 heure'],
  ])('formats %i seconds as %s', (remainingSeconds, expected) => {
    expect(formatOtpRemainingTime(remainingSeconds)).toBe(expected)
  })
})

describe('getAndFormatOtpRemainingTime', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW_IN_SECONDS * 1000)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it.each<[number, string]>([
    [NOW_IN_SECONDS - 1, '0 seconde'],
    [NOW_IN_SECONDS, '0 seconde'],
    [NOW_IN_SECONDS + 1, '1 seconde'],
    [NOW_IN_SECONDS + 5, '5 secondes'],
    [NOW_IN_SECONDS + 60, '1 minute'],
    [NOW_IN_SECONDS + 120, '2 minutes'],
    [NOW_IN_SECONDS + 3600, '1 heure'],
  ])('formats end timestamp %s as %s', (endTimestampInSeconds, expected) => {
    expect(getAndFormatOtpRemainingTime(endTimestampInSeconds)).toBe(expected)
  })
})
