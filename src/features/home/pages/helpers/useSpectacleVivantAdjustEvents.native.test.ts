import { useSpectacleVivantAdjustEvents } from 'features/home/pages/helpers/useSpectacleVivantAdjustEvents'
import { Adjust } from 'libs/adjust/adjust'
import { adjustActions } from 'libs/adjust/store/adjustStore'
import { env } from 'libs/environment/env'
import { AdjustEvents } from 'shared/adjust/adjustEvents'
import { act, renderHook } from 'tests/utils'

jest.mock('libs/adjust/adjust')
const AdjustMock = Adjust as jest.Mocked<typeof Adjust>

const TESTING_SPECTACLE_VIVANT_HOME_ID = '3S4UGnN2tfPIV1ANpdUYs6'
const PRODUCTION_SPECTACLE_VIVANT_HOME_ID = '3g0blWv0UfxJC2XQ2KSkcG'
const OTHER_HOME_ID = 'otherHomeId'

// libs/adjust sets it once the SDK can receive events: after the Adjust cookies consent and the SDK init
const setAdjustReady = () => adjustActions.setIsReady(true)

describe('useSpectacleVivantAdjustEvents', () => {
  beforeEach(() => {
    env.CONTENTFUL_ENVIRONMENT = 'testing'
  })

  it('should log spectacleVivant once the spectacle vivant home is loaded', () => {
    setAdjustReady()
    const { rerender } = renderHook(useSpectacleVivantAdjustEvents, { initialProps: '' })

    expect(AdjustMock.logEvent).not.toHaveBeenCalled()

    rerender(TESTING_SPECTACLE_VIVANT_HOME_ID)

    expect(AdjustMock.logEvent).toHaveBeenCalledWith(AdjustEvents.SPECTACLE_VIVANT)
  })

  it('should log spectacleVivant for the spectacle vivant home of the production Contentful environment', () => {
    env.CONTENTFUL_ENVIRONMENT = 'master'
    setAdjustReady()

    renderHook(useSpectacleVivantAdjustEvents, {
      initialProps: PRODUCTION_SPECTACLE_VIVANT_HOME_ID,
    })

    expect(AdjustMock.logEvent).toHaveBeenCalledWith(AdjustEvents.SPECTACLE_VIVANT)
  })

  it('should not log spectacleVivant for another home', () => {
    setAdjustReady()

    renderHook(useSpectacleVivantAdjustEvents, { initialProps: OTHER_HOME_ID })

    expect(AdjustMock.logEvent).not.toHaveBeenCalled()
  })

  it('should not log spectacleVivant while Adjust is not ready', () => {
    renderHook(useSpectacleVivantAdjustEvents, { initialProps: TESTING_SPECTACLE_VIVANT_HOME_ID })

    expect(AdjustMock.logEvent).not.toHaveBeenCalled()
  })

  // First launch through a campaign link: the cookies consent modal is displayed over the home. Also at a launch with
  // a consent already given: the SDK is initialized a few milliseconds after the consent is loaded.
  it('should log spectacleVivant when Adjust becomes ready while the spectacle vivant home is displayed', () => {
    renderHook(useSpectacleVivantAdjustEvents, { initialProps: TESTING_SPECTACLE_VIVANT_HOME_ID })

    act(setAdjustReady)

    expect(AdjustMock.logEvent).toHaveBeenCalledTimes(1)
    expect(AdjustMock.logEvent).toHaveBeenCalledWith(AdjustEvents.SPECTACLE_VIVANT)
  })
})
