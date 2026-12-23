import React from 'react'
import styled, { useTheme } from 'styled-components/native'

import { SearchLocationWidgetDesktop } from 'features/location/components/SearchLocationWidgetDesktop'
import { VerticalSeparator } from 'ui/components/VerticalSeparator'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'

export const SearchLocationWidgetDesktopView = () => {
  const { designSystem } = useTheme()
  return (
    <StyledViewGap gap={4}>
      <VerticalSeparator height={designSystem.size.spacing.xl} />
      <SearchLocationWidgetDesktop />
    </StyledViewGap>
  )
}

const StyledViewGap = styled(ViewGap)(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing['2xs'],
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'flex-start',
  maxWidth: '25%',
  marginLeft: theme.designSystem.size.spacing.xl,
}))
