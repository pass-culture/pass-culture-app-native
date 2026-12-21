import React from 'react'
import styled from 'styled-components/native'

import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Spacer, Typo } from 'ui/theme'

type Props = {
  title: string
  numberOfLines?: number
  subtitle?: string
  children?: React.ReactNode
  withMargins?: boolean
}

export const PageHeader = ({
  title,
  numberOfLines = 1,
  subtitle,
  withMargins = false,
  children,
}: Props) => {
  return (
    <React.Fragment>
      {withMargins ? <Spacer.TopScreen /> : null}
      <HeaderContainer withMargins={withMargins}>
        <TitleContainer gap={1}>
          <Typo.Title1 numberOfLines={numberOfLines}>{title}</Typo.Title1>
          {subtitle ? <StyledBodyAccentXs>{subtitle}</StyledBodyAccentXs> : null}
        </TitleContainer>
        {children}
      </HeaderContainer>
    </React.Fragment>
  )
}

const HeaderContainer = styled.View<{ withMargins?: boolean }>(({ theme, withMargins }) => ({
  flexDirection: 'row',
  marginTop: withMargins ? theme.designSystem.size.spacing.xl : 0,
  marginHorizontal: withMargins ? theme.contentPage.marginHorizontal : 0,
  justifyContent: 'space-between',
  zIndex: theme.zIndex.header,
}))

const TitleContainer = styled(ViewGap)({
  flexShrink: 1,
})

const StyledBodyAccentXs = styled(Typo.BodyAccentXs)(({ theme }) => ({
  color: theme.designSystem.color.text.subtle,
}))
