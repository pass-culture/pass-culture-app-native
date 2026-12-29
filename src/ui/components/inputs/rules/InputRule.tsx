import React, { FunctionComponent } from 'react'
import { Platform } from 'react-native'
import styled, { useTheme } from 'styled-components/native'

import { ColorsType, TextColorKey } from 'theme/types'
import { FirstLineIconContainer } from 'ui/components/inputs/FirstLineIconContainer'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { AccessibleIcon } from 'ui/svg/icons/types'
import { Typo } from 'ui/theme'

type InputRuleType = 'Valid' | 'Error' | 'Neutral'

type Props = {
  title: string
  icon: FunctionComponent<AccessibleIcon>
  iconSize: number
  type: InputRuleType
  testIdSuffix?: string
  noFullWidth?: boolean
  centered?: boolean
  accessibilityLabel?: string
}

export const InputRule: FunctionComponent<Props> = ({
  title,
  icon,
  iconSize,
  type,
  testIdSuffix,
  noFullWidth = false,
  centered = false,
  accessibilityLabel,
}: Props) => {
  const { designSystem } = useTheme()

  const colorMapping: Record<InputRuleType, { text: TextColorKey; icon: ColorsType }> = {
    Valid: { text: 'success', icon: designSystem.color.icon.success },
    Error: { text: 'error', icon: designSystem.color.icon.error },
    Neutral: { text: 'default', icon: designSystem.color.icon.default },
  }

  const { text: color, icon: colorIcon } = colorMapping[type]

  const Icon = styled(icon).attrs<{ testID: string }>({ color: colorIcon, size: iconSize })``
  const iconTestID = `rule-icon-${testIdSuffix ?? ''}`

  if (centered) {
    // The icon is inside the text so it stays right before the first word when the centered text wraps.
    // On mobile, the explicit label makes screen readers read only the message, once, without the inline icon.
    const centeredAccessibilityLabel =
      Platform.OS === 'web' ? accessibilityLabel : (accessibilityLabel ?? title)
    return (
      <CenteredCaption color={color} accessibilityLabel={centeredAccessibilityLabel}>
        <InlineIconContainer>
          <Icon testID={iconTestID} />
        </InlineIconContainer>
        <Typo.BodyAccentXs color={color} accessibilityLevel="span">
          {`\u00a0${title}`}
        </Typo.BodyAccentXs>
      </CenteredCaption>
    )
  }

  return (
    <StyledView noFullWidth={noFullWidth} gap={1}>
      <StyledCaption color={color} accessibilityLabel={accessibilityLabel}>
        {title}
      </StyledCaption>
      <FirstLineIconContainer typography="bodyAccentXs">
        <Icon testID={iconTestID} />
      </FirstLineIconContainer>
    </StyledView>
  )
}

const StyledView = styled(ViewGap)<{ noFullWidth?: boolean }>(({ noFullWidth, theme }) => ({
  flexDirection: 'row-reverse', // For accessibility purposes, we switch the title and the icon in the DOM so the VoiceOver restitution makes sense.
  maxWidth: theme.forms.maxWidth,
  alignItems: 'flex-start',
  justifyContent: 'flex-end',
  ...(noFullWidth ? {} : { width: '100%' }),
}))

const StyledCaption = styled(Typo.BodyAccentXs)(({ theme }) => ({
  paddingLeft: theme.designSystem.size.spacing.xs,
  flexShrink: 1,
}))

const CenteredCaption = styled(Typo.BodyAccentXs)(({ theme }) => ({
  maxWidth: theme.forms.maxWidth,
  width: '100%',
  textAlign: 'center',
}))

const InlineIconContainer = styled.Text({
  verticalAlign: 'middle',
})
