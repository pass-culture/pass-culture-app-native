import { HotUpdater } from '@hot-updater/react-native'

import * as isPreviewEnvironmentModule from 'features/preview/helpers/isPreviewEnvironment'
import { readProfileVersionLabel } from 'features/preview/readProfileVersionLabel'

jest.mock('@hot-updater/react-native', () => ({
  HotUpdater: {
    getChannel: jest.fn(() => 'PC-12345'),
  },
}))

jest.mock('features/preview/helpers/isPreviewEnvironment', () => ({
  isPreviewEnvironment: jest.fn(() => true),
}))

const mockGetChannel = HotUpdater.getChannel as jest.Mock
const mockIsPreviewEnvironment = isPreviewEnvironmentModule.isPreviewEnvironment as jest.Mock

describe('readProfileVersionLabel', () => {
  const version = 'Version\u00A01.420.0'

  beforeEach(() => {
    mockGetChannel.mockReset()
    mockGetChannel.mockReturnValue('PC-12345')
    mockIsPreviewEnvironment.mockReset()
    mockIsPreviewEnvironment.mockReturnValue(true)
  })

  it('should replace the version with the preview channel', () => {
    expect(readProfileVersionLabel(version)).toBe('PC-12345')
  })

  it('should keep the version when the channel is not a pull request', () => {
    mockGetChannel.mockReturnValueOnce('production')

    expect(readProfileVersionLabel(version)).toBe(version)
  })

  it('should keep the version outside preview', () => {
    mockIsPreviewEnvironment.mockReturnValueOnce(false)

    expect(readProfileVersionLabel(version)).toBe(version)
    expect(mockGetChannel).not.toHaveBeenCalled()
  })
})
