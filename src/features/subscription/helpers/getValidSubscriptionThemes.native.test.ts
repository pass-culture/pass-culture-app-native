import { getValidSubscriptionThemes } from 'features/subscription/helpers/getValidSubscriptionThemes'
import { SubscriptionTheme, SUSBCRIPTION_THEMES } from 'features/subscription/types'

describe('getValidSubscriptionThemes', () => {
  it('should keep all known themes', () => {
    expect(getValidSubscriptionThemes([...SUSBCRIPTION_THEMES])).toEqual(SUSBCRIPTION_THEMES)
  })

  it('should ignore unknown themes', () => {
    expect(
      getValidSubscriptionThemes([SubscriptionTheme.CINEMA, 'unknown_theme', 'CINEMA', ''])
    ).toEqual([SubscriptionTheme.CINEMA])
  })

  it('should remove duplicated themes', () => {
    expect(
      getValidSubscriptionThemes([
        SubscriptionTheme.CINEMA,
        SubscriptionTheme.MUSIQUE,
        SubscriptionTheme.CINEMA,
      ])
    ).toEqual([SubscriptionTheme.CINEMA, SubscriptionTheme.MUSIQUE])
  })

  it('should return an empty list when there is no theme', () => {
    expect(getValidSubscriptionThemes()).toEqual([])
  })
})
