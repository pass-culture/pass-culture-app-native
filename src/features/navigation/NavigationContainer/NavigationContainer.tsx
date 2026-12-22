import { useLogger } from '@react-navigation/devtools'
import {
  DefaultTheme,
  DocumentTitleOptions,
  NavigationContainer,
  NavigationState,
  Route,
  Theme,
} from '@react-navigation/native'
import React, { useEffect, useState } from 'react'
import { Platform, StatusBar } from 'react-native'
import { DefaultTheme as NativeDefaultThemeType, useTheme } from 'styled-components/native'

import { RootNavigator } from 'features/navigation/navigators/RootNavigator'
import { linking } from 'features/navigation/navigators/RootNavigator/linking/linking'
import { initPreviewChannel } from 'features/preview/initPreviewChannel'
import { usePreviewBundleArrival } from 'features/preview/usePreviewBundleArrival'
import { useSplashScreenContext } from 'libs/splashscreen/splashscreen'
import { storage } from 'libs/storage'
import { useColorScheme } from 'libs/styled/useColorScheme'
import { LoadingPage } from 'ui/pages/LoadingPage'

import { author } from '../../../../package.json'
import { navigationRef } from '../navigationRef'
import { onNavigationStateChange } from '../services'

const getNavThemeConfig = (theme: NativeDefaultThemeType) =>
  ({
    colors: { background: theme.designSystem.color.background.default },
    fonts: DefaultTheme.fonts,
  }) as Theme
const SECONDARY_TITLE = author?.name || 'pass Culture'
const DOCUMENT_TITLE_OPTIONS: DocumentTitleOptions = {
  formatter(options, _route) {
    if (options?.title) {
      return `${String(options.title)} | ${SECONDARY_TITLE}`
    }
    return SECONDARY_TITLE
  },
}

export const AppNavigationContainer = () => {
  const colorScheme = useColorScheme()
  const { hideSplashScreen } = useSplashScreenContext()
  const theme = useTheme()

  usePreviewBundleArrival()
  useLogger(navigationRef)

  const [isNavReady, setIsNavReady] = useState(false)
  const [initialNavigationState, setInitialNavigationState] = useState<NavigationState>()
  const [currentRoute, setCurrentRoute] = useState<Route<string> | undefined>()

  useEffect(() => {
    async function boot() {
      try {
        const savedState = await readNavStateOnReload()
        if (savedState) setInitialNavigationState(savedState)
        await initPreviewChannel()
      } finally {
        setIsNavReady(true)
      }
    }
    void boot()
  }, [])

  useEffect(() => {
    if (isNavReady) {
      hideSplashScreen?.()
    }
  }, [isNavReady, hideSplashScreen])

  const handleStateChange = (state: NavigationState | undefined) => {
    onNavigationStateChange(state)
    const route = state?.routes[state.routes.length - 1]
    setCurrentRoute(route as Route<string> | undefined)
  }

  if (!isNavReady) {
    return <LoadingPage />
  }

  return (
    <NavigationContainer
      linking={linking}
      initialState={initialNavigationState}
      onStateChange={handleStateChange}
      fallback={<LoadingPage />}
      ref={navigationRef}
      documentTitle={DOCUMENT_TITLE_OPTIONS}
      theme={getNavThemeConfig(theme)}>
      <StatusBar
        barStyle={colorScheme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={
          colorScheme === 'dark'
            ? theme.designSystem.color.background.lockedInverted
            : theme.designSystem.color.background.locked
        }
      />
      <RootNavigator currentRoute={currentRoute} />
    </NavigationContainer>
  )
}

async function readNavStateOnReload() {
  if (!hasWindowReloaded()) return null // Only web can detect a window reload
  return storage.readObject<NavigationState>('react_navigation_persistence')
}

function hasWindowReloaded() {
  if (Platform.OS !== 'web') return false

  const performance = globalThis?.performance

  if (performance?.getEntriesByType) {
    const perfEntries = performance.getEntriesByType('navigation')
    // @ts-expect-error PerformanceEntry.type does exist
    const perfEntryType = perfEntries.length > 0 ? perfEntries[0].type : null
    if (perfEntryType === 'reload') {
      return true
    }
  }

  // Deprecated version for older browsers
  // See doc : https://developer.mozilla.org/en-US/docs/Web/API/PerformanceNavigation/type
  if (performance?.navigation?.type) {
    return performance.navigation.type === 1
  }

  return false
}
