import { SubscriptionTheme, SUSBCRIPTION_THEMES } from 'features/subscription/types'

const knownThemes: string[] = SUSBCRIPTION_THEMES

const isSubscriptionTheme = (theme: string): theme is SubscriptionTheme =>
  knownThemes.includes(theme)

export const getValidSubscriptionThemes = (themes: string[] = []): SubscriptionTheme[] => [
  ...new Set(themes.filter(isSubscriptionTheme)),
]
