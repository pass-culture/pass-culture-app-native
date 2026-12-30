import { useIsFocused } from '@react-navigation/native'
import React, { useEffect, useId } from 'react'
import { View } from 'react-native'
import styled from 'styled-components/native'

import { getProfilePropConfig } from 'features/navigation/navigators/ProfileStackNavigator/getProfilePropConfig'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { env } from 'libs/environment/env'
import { accessibilityFooterActions } from 'shared/AccessibilityFooter/accessibilityFooter.store'
import { Li } from 'ui/components/Li'
import { ExternalTouchableLink } from 'ui/components/touchableLink/ExternalTouchableLink'
import { InternalTouchableLink } from 'ui/components/touchableLink/InternalTouchableLink'
import { Ul } from 'ui/components/Ul'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Button } from 'ui/designSystem/Button/Button'
import { ButtonContainerFlexStart } from 'ui/designSystem/Button/ButtonContainerFlexStart'
import { Separator } from 'ui/designSystem/Separator/Separator'
import { ExternalSiteFilled } from 'ui/svg/icons/ExternalSiteFilled'
import { LogoPassCulture } from 'ui/svg/icons/LogoPassCulture'
import { LogoFrenchRepublic } from 'ui/svg/LogoFrenchRepublic'
import { getSpacing, Spacer } from 'ui/theme'

type AccessibilityFooterProps = { withHorizontalMargin?: boolean }

export const AccessibilityFooter = ({ withHorizontalMargin = false }: AccessibilityFooterProps) => {
  const footerId = useId()
  const isFocused = useIsFocused()

  // Stacked screens stay mounted on web: only the focused screen's footer is the quick access target
  useEffect(
    function registerFooterAsQuickAccessTarget() {
      if (!isFocused) return
      accessibilityFooterActions.registerFooter(footerId)
      return () => accessibilityFooterActions.unregisterFooter(footerId)
    },
    [isFocused, footerId]
  )

  return (
    <AccessibilityFooterContainer
      nativeID={footerId}
      tabIndex={-1}
      testID="accessibility-footer-container"
      withHorizontalMargin={withHorizontalMargin}
      accessibilityRole={AccessibilityRole.FOOTER}>
      <Separator />
      <Container gap={5}>
        <LogoContainer>
          <ColoredPassCultureLogo />
        </LogoContainer>
        <LinksContainer>
          <Li>
            <ButtonContainerFlexStart>
              <InternalTouchableLink
                navigateTo={getProfilePropConfig('Accessibility')}
                as={Button}
                variant="tertiary"
                color="neutral"
                size="small"
                wording="Accessibilité&nbsp;: partiellement conforme"
              />
            </ButtonContainerFlexStart>
          </Li>
          <Li>
            <ButtonContainerFlexStart>
              <InternalTouchableLink
                navigateTo={getProfilePropConfig('SiteMapScreen')}
                as={Button}
                variant="tertiary"
                color="neutral"
                size="small"
                wording="Plan du site"
              />
            </ButtonContainerFlexStart>
          </Li>
          <Li>
            <ButtonContainerFlexStart>
              <InternalTouchableLink
                navigateTo={getProfilePropConfig('LegalNotices')}
                as={Button}
                variant="tertiary"
                color="neutral"
                size="small"
                wording="Informations légales"
              />
            </ButtonContainerFlexStart>
          </Li>
          <Li>
            <ButtonContainerFlexStart>
              <ExternalTouchableLink
                as={Button}
                variant="tertiary"
                color="neutral"
                size="small"
                wording="Conditions Générales d’Utilisation"
                externalNav={{ url: env.CGU_LINK }}
                icon={ExternalSiteFilled}
              />
            </ButtonContainerFlexStart>
          </Li>
          <Li>
            <ButtonContainerFlexStart>
              <ExternalTouchableLink
                as={Button}
                size="small"
                variant="tertiary"
                color="neutral"
                wording="Charte des données personnelles"
                externalNav={{ url: env.PRIVACY_POLICY_LINK }}
                icon={ExternalSiteFilled}
              />
            </ButtonContainerFlexStart>
          </Li>
          <Li>
            <ButtonContainerFlexStart>
              <ExternalTouchableLink
                as={Button}
                size="small"
                variant="tertiary"
                color="neutral"
                wording="Charte d’utilisation et de bonne conduite"
                externalNav={{ url: env.CODE_OF_CONDUCT_LINK }}
                icon={ExternalSiteFilled}
              />
            </ButtonContainerFlexStart>
          </Li>
        </LinksContainer>
        <LogoContainer>
          <LogoFrenchRepublic />
        </LogoContainer>
      </Container>
      <Spacer.TabBar />
    </AccessibilityFooterContainer>
  )
}

const AccessibilityFooterContainer = styled(View)<{
  withHorizontalMargin?: boolean
}>(({ theme, withHorizontalMargin }) => ({
  marginRight: withHorizontalMargin ? theme.contentPage.marginHorizontal : 0,
  marginLeft: withHorizontalMargin ? theme.contentPage.marginHorizontal : 0,
}))

const Container = styled(ViewGap)(({ theme }) => ({
  alignItems: theme.isDesktopViewport ? 'center' : undefined,
  paddingVertical: theme.designSystem.size.spacing.xl,
  flexDirection: theme.isDesktopViewport ? 'row' : 'column',
}))

const LinksContainer = styled(Ul)(({ theme }) => ({
  alignItems: theme.isDesktopViewport ? 'center' : 'flex-start',
  flexDirection: theme.isDesktopViewport ? 'row' : 'column',
  flexWrap: theme.isDesktopViewport ? 'wrap' : undefined,
  flex: theme.isDesktopViewport ? 1 : undefined,
  justifyContent: 'center',
  gap: theme.designSystem.size.spacing.xl,
  marginHorizontal: getSpacing(theme.isDesktopViewport ? 25 : 0),
}))

const ColoredPassCultureLogo = styled(LogoPassCulture).attrs({
  width: getSpacing(20),
})``

const LogoContainer = styled(View)({
  width: getSpacing(20),
})
