import React, { useMemo } from 'react'
import { Platform } from 'react-native'
import styled from 'styled-components/native'

import { ChipType } from 'features/venue/types'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { useHandleHover } from 'libs/hooks/useHandleHover'
import { getComputedAccessibilityLabel } from 'shared/accessibility/helpers/getComputedAccessibilityLabel'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { AccessibleIcon } from 'ui/svg/icons/types'
import { getSpacing, Typo } from 'ui/theme'

import { TouchableTab } from './TouchableTab'

type InfoTabProps<TabKeyType extends string> = {
  tab: TabKeyType
  tabIndex: number
  totalTabs: number
  selectedTab: TabKeyType
  onPress: () => void
  Icon?: React.FC<AccessibleIcon>
  chip?: ChipType
  panelId?: string
}

const isWeb = Platform.OS === 'web'

export const InfoTab = <TabKeyType extends string>({
  tab,
  tabIndex,
  totalTabs,
  selectedTab,
  onPress,
  Icon,
  chip,
  panelId,
}: InfoTabProps<TabKeyType>) => {
  const isSelected = selectedTab === tab
  const { isHover, ...webHoverProps } = useHandleHover()
  const hoverProps = Platform.OS === 'web' ? webHoverProps : {}

  const StyledIcon = useMemo(() => {
    return Icon
      ? styled(Icon).attrs(({ theme }) => ({
          color: isSelected
            ? theme.designSystem.color.icon.brandPrimary
            : theme.designSystem.color.icon.disabled,
          size: theme.designSystem.size.icon.s,
        }))``
      : null
  }, [Icon, isSelected])

  // In web AccessibilityRole.TAB return none for screen readers, so we use BUTTON instead
  const accessibilityRole = isWeb ? AccessibilityRole.TAB : AccessibilityRole.BUTTON

  const selectedLabel = isSelected ? 'sélectionné' : 'non sélectionné'

  // We recompute the accessibility label here to include the role in mobile
  const visibleChip = chip && (!!chip.label || !isSelected) ? chip : undefined
  const chipLabel = visibleChip?.label
  const accessibilityLabel = isWeb
    ? getComputedAccessibilityLabel(tab, visibleChip?.accessibilityLabel)
    : getComputedAccessibilityLabel(
        `Onglet ${tabIndex}/${totalTabs}`,
        tab,
        selectedLabel,
        visibleChip?.accessibilityLabel
      )

  return (
    <StyledTouchableTab
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      id={tab}
      onPress={onPress}
      selected={isSelected}
      aria-controls={panelId}
      {...hoverProps}>
      <TabTitleContainer gap={2}>
        {StyledIcon ? <StyledIcon testID="tabIcon" /> : null}
        <TabTitle isHover={isHover} isSelected={isSelected}>
          {tab}
        </TabTitle>
        {chipLabel ? (
          <ChipContainer accessibilityLabel={visibleChip.accessibilityLabel} testID="chip">
            <Counter>{chipLabel}</Counter>
          </ChipContainer>
        ) : null}
        {visibleChip && !chipLabel ? <ChipDot testID="chip" /> : null}
      </TabTitleContainer>
      <BarOfSelectedTab isSelected={isSelected} />
    </StyledTouchableTab>
  )
}

const StyledTouchableTab = styled(TouchableTab)({
  flex: 1,
  maxWidth: getSpacing(45),
})

const TabTitleContainer = styled(ViewGap)(({ theme }) => ({
  flexGrow: 1,
  justifyContent: 'center',
  alignItems: 'center',
  flexDirection: 'row',
  marginBottom: theme.designSystem.size.spacing.s,
}))

const TabTitle = styled(Typo.BodyAccent)<{ isSelected: boolean; isHover: boolean }>(
  ({ isSelected, isHover, theme }) => ({
    textAlign: 'center',
    color:
      isSelected || isHover
        ? theme.designSystem.color.text.brandPrimary
        : theme.designSystem.color.text.disabled,
  })
)

const BarOfSelectedTab = styled.View<{ isSelected: boolean }>(({ theme, isSelected }) => ({
  bottom: 0,
  height: theme.designSystem.size.spacing.xs,
  width: '100%',
  backgroundColor: isSelected ? theme.designSystem.color.background.brandPrimary : 'transparent',
  borderRadius: theme.designSystem.size.borderRadius.s,
}))

const ChipContainer = styled.View(({ theme }) => ({
  paddingHorizontal: theme.designSystem.size.spacing.xs,
  borderRadius: theme.designSystem.size.borderRadius.l,
  backgroundColor: theme.designSystem.color.background.brandPrimary,
}))

const Counter = styled(Typo.BodyAccentXs)(({ theme }) => ({
  color: theme.designSystem.color.text.lockedInverted,
}))

const ChipDot = styled.View(({ theme }) => ({
  width: theme.designSystem.size.spacing.m,
  height: theme.designSystem.size.spacing.m,
  backgroundColor: theme.designSystem.color.background.brandPrimary,
  borderRadius: theme.designSystem.size.spacing.m,
}))
