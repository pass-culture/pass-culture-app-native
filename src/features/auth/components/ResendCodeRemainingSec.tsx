import React from 'react'
import styled from 'styled-components/native'

import { formatOtpRemainingTime } from 'features/auth/helpers/getAndFormatOtpRemainingTime'
import { Typo } from 'ui/theme'
import { SPACE } from 'ui/theme/constants'

export const ResendCodeRemainingSec = ({
  resendRemainingSec = 0,
}: {
  resendRemainingSec: number
}) => {
  return (
    <Container>
      <Typo.BodyXs>
        Tu pourras effectuer une nouvelle demande dans{SPACE}
        <Typo.BodyAccentXs>{formatOtpRemainingTime(resendRemainingSec)}</Typo.BodyAccentXs>
      </Typo.BodyXs>
    </Container>
  )
}

const Container = styled.View({ alignItems: 'center' })
