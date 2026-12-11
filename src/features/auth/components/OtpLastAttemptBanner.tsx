import React from 'react'
import styled from 'styled-components/native'

import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Banner } from 'ui/designSystem/Banner/Banner'
import { BannerType } from 'ui/designSystem/Banner/enums'
import { WarningFilled } from 'ui/svg/icons/WarningFilled'

export const OtpLastAttemptBanner = () => {
  return (
    <BannerContainer gap={4}>
      <Banner
        Icon={WarningFilled}
        type={BannerType.ALERT}
        label="Attention, il ne te reste qu’un essai."
        description="Si tu saisis un nouveau code incorrect, ton compte sera temporairement suspendu"
      />
    </BannerContainer>
  )
}

const BannerContainer = styled(ViewGap)(({ theme }) => ({
  marginVertical: theme.designSystem.size.spacing.l,
}))
