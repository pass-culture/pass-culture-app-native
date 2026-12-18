import { HotUpdater } from '@hot-updater/react-native'

import * as isPreviewEnvironmentModule from 'features/preview/helpers/isPreviewEnvironment'
import { initPreviewChannel } from 'features/preview/initPreviewChannel'
import * as loadPreviewChannelModule from 'features/preview/loadPreviewChannel'
import { clearPreviewInstall, savePreviewInstall } from 'features/preview/previewInstallStorage'

jest.mock('@hot-updater/react-native', () => ({
  HotUpdater: {
    getChannel: jest.fn(() => 'production'),
    getFingerprintHash: jest.fn(),
  },
}))

jest.mock('features/preview/loadPreviewChannel', () => ({
  loadPreviewChannel: jest.fn(),
}))

jest.mock('features/preview/helpers/isPreviewEnvironment', () => ({
  isPreviewEnvironment: jest.fn(() => true),
}))

const mockIsPreviewEnvironment = isPreviewEnvironmentModule.isPreviewEnvironment as jest.Mock
const mockGetChannel = HotUpdater.getChannel as jest.Mock
const mockGetFingerprintHash = HotUpdater.getFingerprintHash as jest.Mock
const mockLoadPreviewChannel = loadPreviewChannelModule.loadPreviewChannel as jest.Mock

describe('initPreviewChannel', () => {
  beforeEach(async () => {
    await clearPreviewInstall()
    mockGetFingerprintHash.mockReset()
    mockLoadPreviewChannel.mockReset()
  })

  it('should do nothing when nothing is persisted', async () => {
    await initPreviewChannel()

    expect(mockLoadPreviewChannel).not.toHaveBeenCalled()
  })

  it('should do nothing when fingerprint does not match', async () => {
    await savePreviewInstall({
      channel: 'PC-1234',
      fingerprint: 'expected',
    })
    mockGetFingerprintHash.mockReturnValueOnce('other')

    await initPreviewChannel()

    expect(mockLoadPreviewChannel).not.toHaveBeenCalled()
  })

  it('should do nothing when the channel is already active', async () => {
    await savePreviewInstall({ channel: 'PC-1234', fingerprint: 'expected' })
    mockGetFingerprintHash.mockReturnValueOnce('expected')
    mockGetChannel.mockReturnValueOnce('PC-1234')

    await initPreviewChannel()

    expect(mockLoadPreviewChannel).not.toHaveBeenCalled()
  })

  it('should do nothing outside preview', async () => {
    await savePreviewInstall({ channel: 'PC-1234', fingerprint: 'expected' })
    mockIsPreviewEnvironment.mockReturnValueOnce(false)
    mockGetFingerprintHash.mockReturnValueOnce('expected')

    await initPreviewChannel()

    expect(mockLoadPreviewChannel).not.toHaveBeenCalled()
  })

  it('should load channel when fingerprint matches', async () => {
    await savePreviewInstall({
      channel: 'PC-1234',
      fingerprint: 'expected',
    })
    mockGetFingerprintHash.mockReturnValueOnce('expected')

    await initPreviewChannel()

    expect(mockLoadPreviewChannel).toHaveBeenCalledWith('PC-1234')
  })
})
