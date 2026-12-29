import React from 'react'

import { Banner } from 'ui/designSystem/Banner/Banner'
import { BannerType } from 'ui/designSystem/Banner/enums'

export const OtpNewCodeSentBanner = () => {
  return <Banner type={BannerType.DEFAULT} label="Un nouveau code t’a été envoyé." />
}
