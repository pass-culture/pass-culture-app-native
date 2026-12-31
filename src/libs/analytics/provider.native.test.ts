import {
  analyticsDebuggerActions,
  analyticsDebuggerSelectors,
} from 'features/analyticsDebugger/store/analyticsDebuggerStore'
import { resetDedupCache } from 'libs/analytics/eventDeduplication'
import { SENSITIVE_SCREEN_NAMES, analytics } from 'libs/analytics/provider'
import { LocationType } from 'libs/analytics/types'
import { firebaseAnalytics } from 'libs/firebase/analytics/analytics'
import { AnalyticsEvent } from 'libs/firebase/analytics/events'
import { locationActions } from 'libs/location/location.store'
import { LocationMode } from 'libs/location/types'
import { act } from 'tests/utils'

const EVENT_PARAMS = { param: 1 }
const SCREEN_NAME = 'Home'

jest.unmock('libs/analytics/provider')

jest.mock('libs/firebase/analytics/analytics')

describe('analyticsProvider - logEvent', () => {
  afterEach(() => {
    locationActions.setLocationMode(LocationMode.EVERYWHERE)
    resetDedupCache()
  })

  describe('with firebase', () => {
    it.each`
      locationType              | locationMode
      ${'UserGeolocation'}      | ${LocationMode.AROUND_ME}
      ${'UserSpecificLocation'} | ${LocationMode.AROUND_PLACE}
      ${'undefined'}            | ${LocationMode.EVERYWHERE}
    `(
      'should log firebase event with locationType=$locationType and locationMode=$locationMode',
      async ({
        locationType,
        locationMode,
      }: {
        locationType: LocationType
        locationMode: LocationMode
      }) => {
        locationActions.setLocationMode(locationMode)

        await analytics.logEvent({ firebase: AnalyticsEvent.CONSULT_OFFER }, EVENT_PARAMS)

        expect(firebaseAnalytics.logEvent).toHaveBeenCalledWith(AnalyticsEvent.CONSULT_OFFER, {
          ...EVENT_PARAMS,
          locationType,
        })
      }
    )

    it('should log screen view when logScreenView is called', async () => {
      await analytics.logScreenView(SCREEN_NAME)
      await act(() => {})

      expect(firebaseAnalytics.logScreenView).toHaveBeenCalledWith(SCREEN_NAME, 'undefined')
    })

    it.each(SENSITIVE_SCREEN_NAMES)(
      'should not log screen view when logScreenView is called with screen %s',
      async (sensitive_screen_name) => {
        await analytics.logScreenView(sensitive_screen_name)
        await act(() => {})

        expect(firebaseAnalytics.logScreenView).not.toHaveBeenCalled()
      }
    )
  })

  describe('logConnexionFunnel', () => {
    it('should log the step name, rank, attempt and status', async () => {
      await analytics.logConnexionFunnel({ step: '2fa_code_entry', attempt: 2, status: 'error' })

      expect(firebaseAnalytics.logEvent).toHaveBeenCalledWith(AnalyticsEvent.CONNEXION_FUNNEL, {
        step_name: '2fa_code_entry',
        step_rank: 2,
        step_attempt: 2,
        status: 'error',
        locationType: 'undefined',
      })
    })

    it('should log the suspension step without status', async () => {
      await analytics.logConnexionFunnel({ step: 'suspension', attempt: 1 })

      expect(firebaseAnalytics.logEvent).toHaveBeenCalledWith(AnalyticsEvent.CONNEXION_FUNNEL, {
        step_name: 'suspension',
        step_rank: 3,
        step_attempt: 1,
        locationType: 'undefined',
      })
    })
  })

  describe('deduplication', () => {
    it('should not send the same event twice within the dedup window', async () => {
      await analytics.logEvent({ firebase: AnalyticsEvent.CONSULT_OFFER }, EVENT_PARAMS)
      await analytics.logEvent({ firebase: AnalyticsEvent.CONSULT_OFFER }, EVENT_PARAMS)

      expect(firebaseAnalytics.logEvent).toHaveBeenCalledTimes(1)
    })

    it('should send events with different params', async () => {
      await analytics.logEvent({ firebase: AnalyticsEvent.CONSULT_OFFER }, { param: 1 })
      await analytics.logEvent({ firebase: AnalyticsEvent.CONSULT_OFFER }, { param: 2 })

      expect(firebaseAnalytics.logEvent).toHaveBeenCalledTimes(2)
    })

    it('should not send the same screen view twice within the dedup window', async () => {
      await analytics.logScreenView(SCREEN_NAME)
      await analytics.logScreenView(SCREEN_NAME)

      expect(firebaseAnalytics.logScreenView).toHaveBeenCalledTimes(1)
    })

    it('should send different screen views', async () => {
      await analytics.logScreenView('Home')
      await analytics.logScreenView('Offer')

      expect(firebaseAnalytics.logScreenView).toHaveBeenCalledTimes(2)
    })
  })

  describe('analytics debugger capture', () => {
    beforeEach(() => {
      analyticsDebuggerActions.setCaptureEnabled(true)
    })

    afterEach(() => {
      analyticsDebuggerActions.clearEvents()
      analyticsDebuggerActions.setCaptureEnabled(false)
    })

    it('should capture logged events with their name and params', async () => {
      await analytics.logEvent({ firebase: AnalyticsEvent.CONSULT_OFFER }, EVENT_PARAMS)

      expect(analyticsDebuggerSelectors.selectEvents()).toEqual([
        expect.objectContaining({ name: AnalyticsEvent.CONSULT_OFFER, params: EVENT_PARAMS }),
      ])
    })

    it('should not capture deduplicated events', async () => {
      await analytics.logEvent({ firebase: AnalyticsEvent.CONSULT_OFFER }, EVENT_PARAMS)
      await analytics.logEvent({ firebase: AnalyticsEvent.CONSULT_OFFER }, EVENT_PARAMS)

      expect(analyticsDebuggerSelectors.selectEvents()).toHaveLength(1)
    })

    it('should not capture events when capture is disabled', async () => {
      analyticsDebuggerActions.setCaptureEnabled(false)

      await analytics.logEvent({ firebase: AnalyticsEvent.CONSULT_OFFER }, EVENT_PARAMS)

      expect(analyticsDebuggerSelectors.selectEvents()).toEqual([])
    })

    it('should not capture screen views', async () => {
      await analytics.logScreenView(SCREEN_NAME)

      expect(analyticsDebuggerSelectors.selectEvents()).toEqual([])
    })
  })
})
