import { HotUpdater } from '@hot-updater/react-native'

import { env } from 'libs/environment/env'
import { prepareHotUpdaterBundle } from 'libs/hotUpdater/prepareHotUpdaterBundle'
import { eventMonitoring } from 'libs/monitoring/services'

jest.mock('@hot-updater/react-native', () => ({
  HotUpdater: {
    init: jest.fn(),
    checkForUpdate: jest.fn(),
    reload: jest.fn(),
  },
}))

jest.mock('libs/monitoring/services')

const mockCheckForUpdate = jest.mocked(HotUpdater.checkForUpdate)

const givenUpdate = ({
  shouldForceUpdate,
  updateBundle,
}: {
  shouldForceUpdate: boolean
  updateBundle: jest.Mock
}) => {
  mockCheckForUpdate.mockResolvedValueOnce({ shouldForceUpdate, updateBundle } as never)
}

const deferredDownload = () => {
  let finishDownload!: (downloaded: boolean) => void
  const updateBundle = jest.fn(
    () =>
      new Promise<boolean>((resolve) => {
        finishDownload = resolve
      })
  )
  return { updateBundle, finishDownload: () => finishDownload(true) }
}

describe('prepareHotUpdaterBundle()', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCheckForUpdate.mockResolvedValue(null)
  })

  it('should resolve when there is no update', async () => {
    await prepareHotUpdaterBundle()

    expect(HotUpdater.init).toHaveBeenCalledWith({
      baseURL: `${env.HOT_UPDATER_FUNCTION_URL}/api/check-update`,
    })
    expect(HotUpdater.reload).not.toHaveBeenCalled()
  })

  it('should wait until the bundle download finishes', async () => {
    const { updateBundle, finishDownload } = deferredDownload()
    givenUpdate({ shouldForceUpdate: false, updateBundle })

    let settled = false
    const pending = prepareHotUpdaterBundle().then(() => {
      settled = true
    })
    await Promise.resolve()

    expect(updateBundle).toHaveBeenCalledTimes(1)
    expect(settled).toBe(false)

    finishDownload()
    await pending

    expect(settled).toBe(true)
    expect(HotUpdater.reload).not.toHaveBeenCalled()
  })

  it('should reload when the downloaded update is forced', async () => {
    const updateBundle = jest.fn().mockResolvedValue(true)
    givenUpdate({ shouldForceUpdate: true, updateBundle })

    await prepareHotUpdaterBundle()

    expect(updateBundle).toHaveBeenCalledTimes(1)
    expect(HotUpdater.reload).toHaveBeenCalledTimes(1)
  })

  it('should resolve when the check fails', async () => {
    const error = new Error('network')
    mockCheckForUpdate.mockRejectedValueOnce(error)

    await prepareHotUpdaterBundle()

    expect(eventMonitoring.captureException).toHaveBeenCalledWith(error)
  })
})
