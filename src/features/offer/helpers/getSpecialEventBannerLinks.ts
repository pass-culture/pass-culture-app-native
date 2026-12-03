import type { BannerLink } from 'ui/designSystem/Banner/Banner'

export const getSpecialEventBannerLinks = (onBeforeNavigate?: VoidFunction): BannerLink[] => [
  {
    wording: 'Qu’est-ce qu’une séance spéciale\u00a0?',
    navigateTo: {
      screen: 'SpecialEventFAQWebview',
    },
    onBeforeNavigate,
  },
]
