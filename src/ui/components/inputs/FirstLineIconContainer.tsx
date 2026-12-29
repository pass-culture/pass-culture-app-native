import styled from 'styled-components/native'

import { getScaledLineHeightPx } from 'libs/parsers/getScaledLineHeightPx'
import { TypographyKey } from 'theme/types'

// Same height as one line of text so the icon stays aligned with the first line when the text wraps
export const FirstLineIconContainer = styled.View<{ typography: TypographyKey }>(
  ({ theme, typography }) => ({
    flexShrink: 0,
    height: getScaledLineHeightPx(theme.designSystem.typography[typography].lineHeight),
    justifyContent: 'center',
  })
)
