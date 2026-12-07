import { loadOtaBundle, otaStore, shouldWaitForOtaBundle } from 'libs/hotUpdater/ota.store'
import { prepareHotUpdaterBundle } from 'libs/hotUpdater/prepareHotUpdaterBundle'

jest.mock('libs/hotUpdater/prepareHotUpdaterBundle', () => ({
  prepareHotUpdaterBundle: jest.fn().mockResolvedValue(undefined),
}))

describe('shouldWaitForOtaBundle()', () => {
  it('should wait only for a testing native build outside of dev', () => {
    expect(shouldWaitForOtaBundle(false, 'testing', 'ios')).toBe(true)
    expect(shouldWaitForOtaBundle(true, 'testing', 'ios')).toBe(false)
    expect(shouldWaitForOtaBundle(false, 'production', 'ios')).toBe(false)
    expect(shouldWaitForOtaBundle(false, 'testing', 'web')).toBe(false)
  })
})

describe('loadOtaBundle()', () => {
  it('should mark the app ready once the bundle is prepared', async () => {
    otaStore.actions.setIsReady(false)

    await loadOtaBundle()

    expect(prepareHotUpdaterBundle).toHaveBeenCalledTimes(1)
    expect(otaStore.selectors.selectIsReady()).toBe(true)
  })
})
