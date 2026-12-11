import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs'
import React, { ComponentProps } from 'react'
import { ScrollView } from 'react-native'

import { useRoute } from '__mocks__/@react-navigation/native'
import { SubcategoriesResponseModelv2 } from 'api/gen'
import * as showSkeletonAPI from 'features/home/api/useShowSkeleton'
import {
  formattedVenuesModule,
  highlightHeaderFixture,
} from 'features/home/fixtures/homepage.fixture'
import { GenericHome, type GenericHomeScrollHandler } from 'features/home/pages/GenericHome'
import { analytics } from 'libs/analytics/provider'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import * as useNetInfoContextDefault from 'libs/network/NetInfoWrapper'
import { BatchProfile } from 'libs/react-native-batch'
import { subcategoriesDataTest } from 'libs/subcategories/fixtures/subcategoriesResponse'
// Removed: old tracking system import
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, fireEvent, render, screen, waitFor } from 'tests/utils'
import { theme } from 'theme'
import { Typo } from 'ui/theme'

// Mocked bottom inset is 16, and useCustomSafeInsets keeps half of it on iOS (default test platform)
const SAFE_AREA_IOS_BOTTOM_INSET = 8
const useShowSkeletonSpy = jest.spyOn(showSkeletonAPI, 'useShowSkeleton').mockReturnValue(false)

const mockUseNetInfoContext = jest.spyOn(useNetInfoContextDefault, 'useNetInfoContext') as jest.Mock

useRoute.mockReturnValue({ name: 'Home' })

jest.mock('features/auth/context/AuthContext', () => ({
  useAuthContext: jest.fn(() => ({ isLoggedIn: true })),
}))

const defaultModules = [formattedVenuesModule]
const homeId = 'fake-id'
const Header = <Typo.Title1>Header</Typo.Title1>

jest.mock('libs/firebase/analytics/analytics')

jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})

jest.useFakeTimers()

describe('GenericHome', () => {
  mockUseNetInfoContext.mockReturnValue({ isConnected: true })

  beforeEach(() => {
    setFeatureFlags()
    mockServer.getApi<SubcategoriesResponseModelv2>('/v1/subcategories/v2', subcategoriesDataTest)
  })

  describe('bottom spacing', () => {
    it('should keep the end of the list above the tab bar when the home is in the tab navigator', async () => {
      renderGenericHome({})
      await act(async () => {})

      expect(screen.getByTestId('homeBottomSpacer')).toHaveStyle({
        height: theme.tabBar.height + SAFE_AREA_IOS_BOTTOM_INSET,
      })
    })

    it('should only keep the end of the list above the system bar when the home is outside the tab navigator', async () => {
      renderGenericHome({}, { isInTabNavigator: false })
      await act(async () => {})

      expect(screen.getByTestId('homeBottomSpacer')).toHaveStyle({
        height: SAFE_AREA_IOS_BOTTOM_INSET,
      })
    })
  })

  describe('With not displayed skeleton by default', () => {
    it('should display skeleton', async () => {
      useShowSkeletonSpy.mockReturnValueOnce(true)
      renderGenericHome({})
      await act(async () => {})

      expect(screen).toMatchSnapshot()
    })

    it('should display real content', async () => {
      renderGenericHome({})
      await act(async () => {})

      await waitFor(() => {
        expect(screen).toMatchSnapshot()
      })
    })

    it('should display offline page when not connected', async () => {
      mockUseNetInfoContext.mockReturnValueOnce({ isConnected: false })
      renderGenericHome({})

      expect(await screen.findByText('Oups, pas de réseau !')).toBeOnTheScreen()
    })

    it('should use the parent scroll container in parent scroll mode', async () => {
      const parentScrollHandlerRef: React.RefObject<GenericHomeScrollHandler | undefined> = {
        current: undefined,
      }
      const modules = Array.from({ length: 11 }, (_, index) => ({
        ...formattedVenuesModule,
        id: `module-${index}`,
      }))

      render(
        reactQueryProviderHOC(
          <ScrollView
            testID="parentScrollView"
            onScroll={(event) => parentScrollHandlerRef.current?.(event)}>
            <GenericHome
              modules={modules}
              Header={Header}
              homeId={homeId}
              scrollMode="parent"
              parentScrollHandlerRef={parentScrollHandlerRef}
              trackingOrigin="home"
            />
          </ScrollView>
        )
      )
      await act(async () => {})

      expect(screen.queryByTestId('homeBodyScrollView')).not.toBeOnTheScreen()
      expect(screen.getAllByTestId('parentScrollHomeModule')).toHaveLength(10)

      fireEvent.scroll(screen.getByTestId('parentScrollView'), {
        nativeEvent: {
          layoutMeasurement: { height: 1000 },
          contentOffset: { y: 900 },
          contentSize: { height: 1600 },
        },
        persist: jest.fn(),
      })
      await act(async () => {
        jest.advanceTimersByTime(100)
      })

      await waitFor(() => {
        expect(screen.getAllByTestId('parentScrollHomeModule')).toHaveLength(11)
      })

      expect(analytics.logAllModulesSeen).not.toHaveBeenCalled()
      expect(BatchProfile.trackEvent).not.toHaveBeenCalled()
    })
  })
})

describe('GenericHome page - Analytics', () => {
  const scrollEventMiddle = {
    nativeEvent: {
      layoutMeasurement: { height: 1000 },
      contentOffset: { y: 400 }, // how far did we scroll
      contentSize: { height: 1600 },
    },
    persist: jest.fn(),
  }
  const scrollEventBottom = {
    nativeEvent: {
      layoutMeasurement: { height: 1000 },
      contentOffset: { y: 900 },
      contentSize: { height: 1600 },
    },
    persist: jest.fn(),
  }

  beforeEach(() => {
    setFeatureFlags()
    mockServer.getApi<SubcategoriesResponseModelv2>('/v1/subcategories/v2', subcategoriesDataTest)
  })

  it('should trigger logEvent "AllModulesSeen" when reaching the end', async () => {
    renderGenericHome({})
    const scrollView = screen.getByTestId('homeBodyScrollView')

    scrollView.props.onScroll(scrollEventMiddle)

    expect(analytics.logAllModulesSeen).not.toHaveBeenCalled()

    scrollView.props.onScroll(scrollEventBottom)

    await waitFor(() => {
      expect(analytics.logAllModulesSeen).toHaveBeenCalledWith(1)
    })
  })

  it('should trigger batch logEvent "has_seen_all_the_homepage" when reaching the end on a Home', async () => {
    renderGenericHome({})
    const scrollView = screen.getByTestId('homeBodyScrollView')

    scrollView.props.onScroll(scrollEventMiddle)

    expect(BatchProfile.trackEvent).not.toHaveBeenCalled()

    scrollView.props.onScroll(scrollEventBottom)

    await waitFor(() => {
      expect(BatchProfile.trackEvent).toHaveBeenCalledWith('has_seen_all_the_homepage', {
        home_id: 'fake-id',
        home_type: 'mainHome',
      })
    })
  })

  it('should trigger batch logEvent "has_seen_all_the_homepage" when reaching the end on Thematic Home', async () => {
    renderGenericHome({ thematicHeader: highlightHeaderFixture.thematicHeader })
    const scrollView = screen.getByTestId('homeBodyScrollView')

    scrollView.props.onScroll(scrollEventMiddle)

    expect(BatchProfile.trackEvent).not.toHaveBeenCalled()

    scrollView.props.onScroll(scrollEventBottom)

    await waitFor(() => {
      expect(BatchProfile.trackEvent).toHaveBeenCalledWith('has_seen_all_the_homepage', {
        home_id: 'fake-id',
        home_type: 'thematicHome - Highlight',
      })
    })
  })

  it('should not trigger Home completion events when tracking origin is not home', async () => {
    renderGenericHome({
      trackingOrigin: 'search',
    })
    const scrollView = await screen.findByTestId('homeBodyScrollView')

    await act(async () => {
      scrollView.props.onScroll(scrollEventBottom)
      jest.advanceTimersByTime(100)
    })

    expect(analytics.logAllModulesSeen).not.toHaveBeenCalled()
    expect(BatchProfile.trackEvent).not.toHaveBeenCalled()
  })

  it('should trigger logEvent "AllModulesSeen" only once', async () => {
    renderGenericHome({})
    const scrollView = await screen.findByTestId('homeBodyScrollView')

    // 1st scroll to bottom => trigger
    scrollView.props.onScroll(scrollEventBottom)
    await waitFor(() => {
      expect(analytics.logAllModulesSeen).toHaveBeenCalledWith(1)
    })

    jest.clearAllMocks()

    // 2nd scroll to bottom => NOT trigger
    scrollView.props.onScroll(scrollEventMiddle)
    scrollView.props.onScroll(scrollEventBottom)

    expect(analytics.logAllModulesSeen).not.toHaveBeenCalled()
  })

  it('should display spinner when end is reached', async () => {
    // To simulate progressive loading we need at least 11 modules
    const modules = [
      formattedVenuesModule,
      { ...formattedVenuesModule, id: Math.random().toString() },
      { ...formattedVenuesModule, id: Math.random().toString() },
      { ...formattedVenuesModule, id: Math.random().toString() },
      { ...formattedVenuesModule, id: Math.random().toString() },
      { ...formattedVenuesModule, id: Math.random().toString() },
      { ...formattedVenuesModule, id: Math.random().toString() },
      { ...formattedVenuesModule, id: Math.random().toString() },
      { ...formattedVenuesModule, id: Math.random().toString() },
      { ...formattedVenuesModule, id: Math.random().toString() },
      { ...formattedVenuesModule, id: Math.random().toString() },
    ]
    renderGenericHome({ modules })

    await act(async () => {})

    await act(async () => {
      const scrollView = screen.queryByTestId('homeBodyScrollView')
      scrollView?.props.onScroll(scrollEventBottom)
    })

    expect(screen.getByTestId('spinner')).toBeOnTheScreen()
  })
})

function renderGenericHome(
  {
    modules = defaultModules,
    thematicHeader,
    trackingOrigin = 'home',
  }: Partial<ComponentProps<typeof GenericHome>>,
  { isInTabNavigator = true }: { isInTabNavigator?: boolean } = {}
) {
  return render(
    reactQueryProviderHOC(
      // The bottom tab navigator provides its height, undefined outside of it (like ThematicHome)
      <BottomTabBarHeightContext.Provider
        value={isInTabNavigator ? theme.tabBar.height : undefined}>
        <GenericHome
          modules={modules}
          Header={Header}
          thematicHeader={thematicHeader}
          trackingOrigin={trackingOrigin}
          homeId={homeId}
        />
      </BottomTabBarHeightContext.Provider>
    )
  )
}
