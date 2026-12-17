import { HotUpdater } from '@hot-updater/react-native'

export type PreviewDebugInfo = {
  requestedChannel: string
  activeChannel: string
  fingerprint: string | null
  bundleId: string | null
}

export type PreviewInstallReport = {
  debug: PreviewDebugInfo
  message?: string
}

export const readPreviewDebugInfo = (requestedChannel: string): PreviewDebugInfo => ({
  requestedChannel,
  activeChannel: HotUpdater.getChannel(),
  fingerprint: HotUpdater.getFingerprintHash(),
  bundleId: HotUpdater.getBundleId() || null,
})

export const hasImportantPreviewDebugInfo = (debug: PreviewDebugInfo) =>
  debug.activeChannel === debug.requestedChannel &&
  debug.activeChannel.length > 0 &&
  Boolean(debug.fingerprint) &&
  Boolean(debug.bundleId)
