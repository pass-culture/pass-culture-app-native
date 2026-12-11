import React from 'react'

import { ThematicContent } from 'features/home/components/ThematicContent'
import { adaptedHomepage } from 'features/home/fixtures/homepage.fixture'
import { ScreenOrigin } from 'features/location/enums'
import { Adjust } from 'libs/adjust/adjust'
import { adjustActions } from 'libs/adjust/store/adjustStore'
import { env } from 'libs/environment/env'
import * as useNetInfoContextDefault from 'libs/network/NetInfoWrapper'
import { AdjustEvents } from 'shared/adjust/adjustEvents'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen } from 'tests/utils'

jest.mock('libs/firebase/analytics/analytics')
jest.mock('libs/adjust/adjust')

jest.mock('features/home/api/useShowSkeleton', () => ({
  useShowSkeleton: jest.fn(() => false),
}))

jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})

jest
  .spyOn(useNetInfoContextDefault, 'useNetInfoContext')
  .mockReturnValue({ isConnected: true } as ReturnType<
    typeof useNetInfoContextDefault.useNetInfoContext
  >)

const SPECTACLE_VIVANT_HOME_ID = '3g0blWv0UfxJC2XQ2KSkcG'

describe('<ThematicContent />', () => {
  const originalContentfulEnvironment = env.CONTENTFUL_ENVIRONMENT

  beforeEach(() => {
    env.CONTENTFUL_ENVIRONMENT = 'master'
    adjustActions.setIsReady(true)
  })

  afterEach(() => {
    env.CONTENTFUL_ENVIRONMENT = originalContentfulEnvironment
  })

  it.each([
    ['home', ScreenOrigin.THEMATIC_HOME],
    ['search', ScreenOrigin.SEARCH],
  ] as const)(
    'should log the spectacle vivant Adjust event when opened from %s',
    async (trackingOrigin, locationScreenOrigin) => {
      renderThematicContent({
        id: SPECTACLE_VIVANT_HOME_ID,
        trackingOrigin,
        locationScreenOrigin,
      })

      await screen.findByTestId('homeBodyScrollView')

      expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.SPECTACLE_VIVANT)
    }
  )

  it('should not log the spectacle vivant Adjust event for another home', async () => {
    renderThematicContent({
      id: 'otherHomeId',
      trackingOrigin: 'search',
      locationScreenOrigin: ScreenOrigin.SEARCH,
    })

    await screen.findByTestId('homeBodyScrollView')

    expect(Adjust.logEvent).not.toHaveBeenCalled()
  })
})

const renderThematicContent = ({
  id,
  trackingOrigin,
  locationScreenOrigin,
}: {
  id: string
  trackingOrigin: 'home' | 'search'
  locationScreenOrigin: ScreenOrigin
}) =>
  render(
    reactQueryProviderHOC(
      <ThematicContent
        homepage={{ ...adaptedHomepage, id, modules: [] }}
        onBackPress={jest.fn()}
        locationScreenOrigin={locationScreenOrigin}
        trackingOrigin={trackingOrigin}
      />
    )
  )
