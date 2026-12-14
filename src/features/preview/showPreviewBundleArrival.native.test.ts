import { HotUpdater } from '@hot-updater/react-native'

import * as isPreviewEnvironmentModule from 'features/preview/helpers/isPreviewEnvironment'
import {
  markPreviewBundleReload,
  showPreviewBundleArrival,
} from 'features/preview/showPreviewBundleArrival'
import { storage } from 'libs/storage'
import { snackBarActions } from 'ui/designSystem/Snackbar/snackBar.store'

jest.mock('@hot-updater/react-native', () => ({
  HotUpdater: {
    getBundleId: jest.fn(() => 'bundle-1'),
    getChannel: jest.fn(() => 'PC-1234'),
  },
}))

jest.mock('features/preview/helpers/isPreviewEnvironment', () => ({
  isPreviewEnvironment: jest.fn(() => true),
}))

const mockGetBundleId = HotUpdater.getBundleId as jest.Mock
const mockGetChannel = HotUpdater.getChannel as jest.Mock
const mockIsPreviewEnvironment = isPreviewEnvironmentModule.isPreviewEnvironment as jest.Mock
const mockOpenSnackBar = jest.spyOn(snackBarActions, 'open').mockImplementation(() => undefined)

describe('showPreviewBundleArrival', () => {
  beforeEach(async () => {
    await storage.clear('preview_bundle_notice')
    await storage.clear('preview_seen_bundle_id')
    mockGetBundleId.mockReset()
    mockGetBundleId.mockReturnValue('bundle-1')
    mockGetChannel.mockReset()
    mockGetChannel.mockReturnValue('PC-1234')
    mockIsPreviewEnvironment.mockReset()
    mockIsPreviewEnvironment.mockReturnValue(true)
    mockOpenSnackBar.mockClear()
  })

  it('should stay quiet the first time a bundle is seen', async () => {
    await showPreviewBundleArrival()

    expect(mockOpenSnackBar).not.toHaveBeenCalled()
    expect(await storage.readString('preview_seen_bundle_id')).toBe('bundle-1')
  })

  it('should announce the channel when a new bundle is running', async () => {
    await storage.saveString('preview_seen_bundle_id', 'bundle-0')

    await showPreviewBundleArrival()

    expect(mockOpenSnackBar).toHaveBeenCalledWith('Nouveau bundle chargé sur PC-1234', 'success')
    expect(await storage.readString('preview_seen_bundle_id')).toBe('bundle-1')
  })

  it('should announce the channel persisted before reload', async () => {
    mockGetChannel.mockReturnValueOnce('production')
    await markPreviewBundleReload('PC-1234')

    await showPreviewBundleArrival()

    expect(mockOpenSnackBar).toHaveBeenCalledWith('Nouveau bundle chargé sur PC-1234', 'success')
    expect(await storage.readString('preview_bundle_notice')).toBeNull()
  })

  it('should not announce again when the same bundle is still running', async () => {
    await storage.saveString('preview_seen_bundle_id', 'bundle-1')

    await showPreviewBundleArrival()

    expect(mockOpenSnackBar).not.toHaveBeenCalled()
  })

  it('should do nothing outside the preview environment', async () => {
    mockIsPreviewEnvironment.mockReturnValueOnce(false)
    await storage.saveString('preview_seen_bundle_id', 'bundle-0')

    await showPreviewBundleArrival()

    expect(mockOpenSnackBar).not.toHaveBeenCalled()
  })
})
