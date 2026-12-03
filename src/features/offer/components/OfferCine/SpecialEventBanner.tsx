import React, { FunctionComponent } from 'react'

import { env } from 'libs/environment/env'
import { Banner } from 'ui/designSystem/Banner/Banner'
import { BannerType } from 'ui/designSystem/Banner/enums'
import { InfoPlain } from 'ui/svg/icons/InfoPlain'

export type SpecialEventBannerProps = {
  title: string
  onBeforeNavigate?: () => void
}

export const SpecialEventBanner: FunctionComponent<SpecialEventBannerProps> = ({
  title,
  onBeforeNavigate,
}) => {
  const links = [
    {
      externalNav: { url: env.FAQ_LINK_SPECIAL_EVENT },
      wording: 'Qu’est-ce qu’une séance spéciale\u00a0?',
      onBeforeNavigate,
    },
  ]

  return <Banner type={BannerType.DEFAULT} label={title} links={links} Icon={InfoPlain} />
}
