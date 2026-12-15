import React from 'react'
import styled from 'styled-components/native'

import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Banner } from 'ui/designSystem/Banner/Banner'
import { BannerType } from 'ui/designSystem/Banner/enums'

export const OtpNewCodeSentBanner = () => {
  return (
    <BannerContainer gap={4}>
      <Banner type={BannerType.DEFAULT} label="Un nouveau code t’a été envoyé." />
    </BannerContainer>
  )
}

const BannerContainer = styled(ViewGap)(({ theme }) => ({
  marginVertical: theme.designSystem.size.spacing.l,
}))
