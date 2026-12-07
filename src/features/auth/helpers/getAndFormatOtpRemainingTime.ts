import { plural } from 'libs/plural'

const ONE_MINUTE = 60

export const formatOtpRemainingTime = (remainingSeconds: number): string => {
  if (remainingSeconds < ONE_MINUTE) {
    return plural(remainingSeconds, { singular: '# seconde', plural: '# secondes' })
  }

  const remainingMinutes = Math.ceil(remainingSeconds / ONE_MINUTE)
  if (remainingMinutes >= 60) return '1 heure'
  return plural(remainingMinutes, { singular: '# minute', plural: '# minutes' })
}

export const getAndFormatOtpRemainingTime = (endTimestampInSeconds: number): string => {
  const nowInSeconds = Date.now() / 1000
  const remainingSeconds = Math.max(0, Math.ceil(endTimestampInSeconds - nowInSeconds))

  return formatOtpRemainingTime(remainingSeconds)
}
