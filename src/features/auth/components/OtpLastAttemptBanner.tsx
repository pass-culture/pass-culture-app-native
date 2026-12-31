import React from 'react'

import { Banner } from 'ui/designSystem/Banner/Banner'
import { BannerType } from 'ui/designSystem/Banner/enums'
import { WarningFilled } from 'ui/svg/icons/WarningFilled'

export const OtpLastAttemptBanner = () => {
  return (
    <Banner
      Icon={WarningFilled}
      type={BannerType.ALERT}
      label="Attention, il ne te reste qu’un essai."
      description="Si tu saisis un nouveau code incorrect, ton compte sera temporairement suspendu"
    />
  )
}
