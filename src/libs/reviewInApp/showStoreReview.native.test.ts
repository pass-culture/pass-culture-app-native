import InAppReview from 'react-native-in-app-review'

import { eventMonitoring } from 'libs/monitoring/services'
import { clearHistory, readHistory } from 'libs/reviewInApp/reviewHistory'
import { showStoreReview } from 'libs/reviewInApp/showStoreReview'

jest.mock('react-native-in-app-review')
const mockRequestInAppReview = InAppReview.RequestInAppReview as jest.Mock

const captureExceptionSpy = jest.spyOn(eventMonitoring, 'captureException')

const NOW = 1_700_000_000_000

describe('showStoreReview', () => {
  beforeEach(async () => {
    jest.useFakeTimers({ now: NOW })
    await clearHistory()
    captureExceptionSpy.mockClear()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should record the prompt in history when the store review is shown', async () => {
    mockRequestInAppReview.mockResolvedValueOnce(true)

    await showStoreReview('booking_success')

    expect(await readHistory(NOW)).toEqual([NOW])
    expect(captureExceptionSpy).not.toHaveBeenCalled()
  })

  it('should report the error to Sentry and still record history when the native call fails', async () => {
    const error = new Error('OS refused')
    mockRequestInAppReview.mockRejectedValueOnce(error)

    await showStoreReview('booking_success')

    expect(captureExceptionSpy).toHaveBeenCalledWith(error, {
      extra: { source: 'booking_success', trigger: 'in_app_review' },
    })
    expect(await readHistory(NOW)).toEqual([NOW])
  })

  it('should neither record history nor report to Sentry when iOS has no active scene', async () => {
    mockRequestInAppReview.mockRejectedValueOnce(
      Object.assign(new Error("SCENE_DOESN'T_EXIST"), { code: '25' })
    )

    await showStoreReview('booking_success')

    expect(await readHistory(NOW)).toEqual([])
    expect(captureExceptionSpy).not.toHaveBeenCalled()
  })
})
