import { SubscriptionTheme, SUSBCRIPTION_THEMES } from 'features/subscription/types'

const isSubscriptionTheme = (theme: string): theme is SubscriptionTheme =>
  SUSBCRIPTION_THEMES.some((subscriptionTheme) => subscriptionTheme === theme)

export const getValidSubscriptionThemes = (themes: string[] = []): SubscriptionTheme[] => [
  ...new Set(themes.filter(isSubscriptionTheme)),
]
