import React from 'react'
import styled from 'styled-components/native'

import { plural } from 'libs/plural'
import { Typo } from 'ui/theme'
import { SPACE } from 'ui/theme/constants'

type RemainingCodeAttemptsProps = {
  remainingAttempts: number
}

export const RemainingCodeAttempts = ({ remainingAttempts }: RemainingCodeAttemptsProps) => {
  const remainingAttemptsText = plural(remainingAttempts, {
    singular: '# essai',
    plural: '# essais',
  })

  return (
    <Container>
      {/* On Android, a text with a nested text is not measured again when the nested text changes, so its
      last word is cut: the key remounts it to measure it like on the first render */}
      <Typo.BodyXs key={remainingAttempts}>
        Attention, il te reste{SPACE}
        <Typo.BodyAccentXs>{remainingAttemptsText}</Typo.BodyAccentXs>
      </Typo.BodyXs>
    </Container>
  )
}

const Container = styled.View({ alignItems: 'center' })
