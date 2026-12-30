import React from 'react'
import { Platform, View, useColorScheme as useSystemColorScheme } from 'react-native'
import styled, { useTheme } from 'styled-components/native'

import { getTabHookConfig } from 'features/navigation/TabBar/getTabHookConfig'
import { useGoBack } from 'features/navigation/useGoBack'
import { FilterSwitchWithLabel } from 'features/search/components/FilterSwitchWithLabel/FilterSwitchWithLabel'
import { analytics } from 'libs/analytics/provider'
import {
  colorSchemeActions,
  ColorScheme,
  getResolvedColorScheme,
  useStoredColorScheme,
} from 'libs/styled/useColorScheme'
import { useOrientationLocked } from 'shared/hook/useOrientationLocked'
import { Separator } from 'ui/components/Separator'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { RadioButtonGroup } from 'ui/designSystem/RadioButtonGroup/RadioButtonGroup'
import { RadioButtonGroupOption } from 'ui/designSystem/RadioButtonGroup/types'
import { useDebounce } from 'ui/hooks/useDebounce'
import { PageWithHeader } from 'ui/pages/PageWithHeader'
import { DarkThemeIllustration } from 'ui/svg/icons/darkTheme/DarkThemeIllustration'
import { DefaultThemeIllustration } from 'ui/svg/icons/darkTheme/DefaultThemeIllustration'
import { SystemThemeIllustration } from 'ui/svg/icons/darkTheme/SystemThemeIllustration'
import { Spacer } from 'ui/theme'

const isWeb = Platform.OS === 'web'
const DEBOUNCE_TOGGLE_DELAY_MS = 5000

export const Appearance = () => {
  const { goBack } = useGoBack(...getTabHookConfig('Profile'))

  const [isOrientationLocked, toggleIsOrientationLocked] = useOrientationLocked()

  const debouncedLogChangeOrientationToggle = useDebounce(
    analytics.logChangeOrientationToggle,
    DEBOUNCE_TOGGLE_DELAY_MS
  )

  const selectedTheme = useStoredColorScheme()
  const systemScheme = useSystemColorScheme()
  const { colorScheme: appliedColorScheme } = useTheme()
  const radioGroupLabel = 'Thème'

  const themeOptions: Array<
    RadioButtonGroupOption & { value: ColorScheme; label: string; description: string }
  > = [
    {
      key: 'light',
      value: ColorScheme.LIGHT,
      label: 'Mode clair',
      description: 'Affichage classique',
      asset: { variant: 'icon', iconElement: <DefaultThemeIllustration /> },
    },
    {
      key: 'dark',
      value: ColorScheme.DARK,
      label: 'Mode sombre',
      description: 'Réduit la fatigue visuelle',
      asset: { variant: 'icon', iconElement: <DarkThemeIllustration /> },
    },
    {
      key: 'system',
      value: ColorScheme.SYSTEM,
      label: 'Réglages appareil',
      description: 'Automatique selon les réglages de ton appareil',
      asset: { variant: 'icon', iconElement: <SystemThemeIllustration /> },
    },
  ]

  const handleSelectTheme = (themeKey: string) => {
    const next = themeOptions.find((option) => option.key === themeKey)
    if (!next) return
    if (next.value === selectedTheme) return

    colorSchemeActions.setColorScheme({ colorScheme: next.value })
    const themeSetting = getResolvedColorScheme(next.value, systemScheme)

    const systemTheme = systemScheme === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT

    void analytics.logUpdateAppTheme({ themeSetting, systemTheme, platform: Platform.OS })
  }

  const handleGroupChange = (themeKey: string) => handleSelectTheme(themeKey)

  return (
    <PageWithHeader
      title="Apparence"
      onGoBack={goBack}
      scrollChildren={
        <ViewGap gap={6}>
          {isWeb ? null : (
            <FilterSwitchWithLabel
              label="Permettre l’orientation"
              subtitle="L’affichage en mode paysage peut être moins optimal"
              isActive={!isOrientationLocked}
              toggle={() => {
                void toggleIsOrientationLocked()
                void debouncedLogChangeOrientationToggle(!isOrientationLocked)
              }}
            />
          )}
          {isWeb ? null : <GreySeparator />}
          {/* Exposes the applied theme to E2E tests, which cannot read colors */}
          <View testID={`appearance-applied-theme-${appliedColorScheme}`}>
            <RadioButtonGroup
              label={radioGroupLabel}
              options={themeOptions}
              value={selectedTheme}
              onChange={handleGroupChange}
              variant="detailed"
              display="vertical"
              labelVariant="title2"
            />
          </View>
          <Spacer.BottomScreen />
        </ViewGap>
      }
    />
  )
}

const GreySeparator = styled(Separator.Horizontal)(({ theme }) => ({
  backgroundColor: theme.designSystem.separator.color.subtle,
}))
