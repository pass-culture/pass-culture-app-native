import LinearGradient from 'react-native-linear-gradient'
import styled from 'styled-components/native'

import { getSpacing } from 'ui/theme'

const FadeComponent = styled(LinearGradient)(
  ({ theme }) => `
  position: absolute;
  top: 0;
  bottom: ${theme.designSystem.size.spacing.xs}px;
  width: ${getSpacing(20)}px;
  pointer-events: none;
`
)

export const FadeLeft = styled(FadeComponent).attrs<{ colors?: string[] }>(({ theme }) => ({
  colors: [
    theme.designSystem.color.background.gradientMaximum,
    theme.designSystem.color.background.gradientMinimum,
  ],
  start: { x: 0.2, y: 0.5 },
  end: { x: 1, y: 0.5 },
}))`
  left: -1px;
`

export const FadeRight = styled(FadeComponent).attrs<{ colors?: string[] }>(({ theme }) => ({
  colors: [
    theme.designSystem.color.background.gradientMinimum,
    theme.designSystem.color.background.gradientMaximum,
  ],
  start: { x: 0, y: 0.5 },
  end: { x: 0.8, y: 0.5 },
}))`
  right: -1px;
`
