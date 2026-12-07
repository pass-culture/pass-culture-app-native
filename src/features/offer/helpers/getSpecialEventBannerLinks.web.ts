import { env } from 'libs/environment/env'
import type { BannerLink } from 'ui/designSystem/Banner/Banner'

export const getSpecialEventBannerLinks = (onBeforeNavigate?: VoidFunction): BannerLink[] => [
  {
    externalNav: { url: env.FAQ_LINK_SPECIAL_EVENT },
    wording: 'Qu’est-ce qu’une séance spéciale\u00a0?',
    onBeforeNavigate,
  },
]
