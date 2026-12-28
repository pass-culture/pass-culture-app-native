import { SubscribedTheme } from 'api/gen'

export const SubscriptionTheme = {
  CINEMA: SubscribedTheme.cinema,
  LECTURE: SubscribedTheme.lecture,
  MUSIQUE: SubscribedTheme.musique,
  SPECTACLES: SubscribedTheme.spectacles,
  ACTIVITES: SubscribedTheme.activites_creatives,
  VISITES: SubscribedTheme.visites,
} as const
export type SubscriptionTheme = (typeof SubscriptionTheme)[keyof typeof SubscriptionTheme]

export const SUSBCRIPTION_THEMES = Object.values(SubscriptionTheme)
export const TOTAL_NUMBER_OF_THEME = SUSBCRIPTION_THEMES.length

export type SubscriptionAnalyticsParams =
  | {
      type: 'in' | 'out'
      from: 'venue'
      venueId: string
    }
  | {
      type: 'in' | 'out'
      from: 'thematicHome'
      entryId: string
    }
  | {
      type: 'update'
      from: 'profile' | 'home'
    }
