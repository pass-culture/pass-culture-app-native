import React, { memo, MouseEvent, useId } from 'react'
import styled, { useTheme } from 'styled-components/native'

import { useAuthContext } from 'features/auth/context/AuthContext'
import { useTabBarItemIndicators } from 'features/navigation/helpers/useTabBarItemIndicators'
import { homeNavigationConfig } from 'features/navigation/TabBar/helpers'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { useMediaQuery } from 'libs/react-responsive/useMediaQuery'
import { useFooterId } from 'shared/AccessibilityFooter/accessibilityFooter.store'
import { InternalTouchableLink } from 'ui/components/touchableLink/InternalTouchableLink'
import { LogoPassCulture } from 'ui/svg/icons/LogoPassCulture'
import { LogoFrenchRepublic } from 'ui/svg/LogoFrenchRepublic'
import { getSpacing } from 'ui/theme'
import { QuickAccess } from 'ui/web/link/QuickAccess'

import { Nav } from './Nav'

export const Header = memo(function Header({ mainId }: { mainId: string }) {
  const { contentPage, breakpoints, appContentWidth, navTopHeight } = useTheme()
  const { badgeValues, showFavoritesChip } = useTabBarItemIndicators()

  const { user } = useAuthContext()
  const marginHorizontal = user ? contentPage.marginHorizontal * 2 : 0
  const breakpoint = user ? breakpoints.lg : breakpoints.md
  const minWidth = breakpoint + marginHorizontal
  const isDesktopOffset = useMediaQuery({ minWidth })

  const navId = useId()
  const footerId = useFooterId()

  const skipTo = (targetId: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    document.getElementById(targetId)?.focus()
  }

  return (
    <HeaderContainer accessibilityRole={AccessibilityRole.BANNER}>
      <QuickAccess
        href={`#${mainId}`}
        title="Aller au contenu principal"
        onClick={skipTo(mainId)}
      />
      <QuickAccess href={`#${navId}`} title="Aller au menu" onClick={skipTo(navId)} />
      {footerId ? (
        <QuickAccess
          href={`#${footerId}`}
          title="Aller au pied de page"
          onClick={skipTo(footerId)}
        />
      ) : null}
      {isDesktopOffset ? (
        <LeftContainer>
          <LogoContainer
            navigateTo={{
              screen: homeNavigationConfig[0],
              params: homeNavigationConfig[1],
              fromRef: true,
              withPush: true,
            }}>
            <LogoPassCulture />
          </LogoContainer>
        </LeftContainer>
      ) : null}
      <CenterContainer>
        <Nav
          nativeID={navId}
          tabIndex={-1}
          maxWidth={appContentWidth}
          height={navTopHeight}
          badgeValues={badgeValues}
          showFavoritesChip={showFavoritesChip}
        />
      </CenterContainer>
      {isDesktopOffset ? (
        <RightContainer>
          <LogoFrenchRepublic />
        </RightContainer>
      ) : null}
    </HeaderContainer>
  )
})

const HeaderContainer = styled.View(({ theme }) => {
  return {
    display: 'flex',
    flexDirection: 'row',
    backgroundColor: theme.designSystem.color.background.default,
    height: theme.navTopHeight,
    justifyContent: 'space-between',
    zIndex: theme.zIndex.header,
  }
})

const CenterContainer = styled.View({
  flex: 1,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
})

const SideContainer = styled.View({
  width: getSpacing(30),
  flexDirection: 'row',
  alignItems: 'center',
})

const LogoContainer = styled(InternalTouchableLink)({
  justifyContent: 'center',
  height: '100%',
  width: '100%',
})

const LeftContainer = styled(SideContainer)(({ theme }) => ({
  marginLeft: theme.contentPage.marginHorizontal,
  justifyContent: 'flex-start',
}))

const RightContainer = styled(SideContainer)(({ theme }) => ({
  marginRight: theme.contentPage.marginHorizontal,
  justifyContent: 'flex-end',
}))
