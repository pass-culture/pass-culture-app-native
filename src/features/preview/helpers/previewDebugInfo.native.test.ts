import {
  hasImportantPreviewDebugInfo,
  PreviewDebugInfo,
} from 'features/preview/helpers/previewDebugInfo'

const readyDebug: PreviewDebugInfo = {
  requestedChannel: 'PC-1234',
  activeChannel: 'PC-1234',
  fingerprint: 'fp-device',
  bundleId: 'bundle-1',
}

describe('hasImportantPreviewDebugInfo', () => {
  it('should be true when channel, fingerprint and bundle are present', () => {
    expect(hasImportantPreviewDebugInfo(readyDebug)).toBe(true)
  })

  it('should be false when the active channel is not the requested one', () => {
    expect(hasImportantPreviewDebugInfo({ ...readyDebug, activeChannel: 'production' })).toBe(false)
  })

  it('should be false when fingerprint or bundle is missing', () => {
    expect(hasImportantPreviewDebugInfo({ ...readyDebug, fingerprint: null })).toBe(false)
    expect(hasImportantPreviewDebugInfo({ ...readyDebug, bundleId: null })).toBe(false)
  })
})
