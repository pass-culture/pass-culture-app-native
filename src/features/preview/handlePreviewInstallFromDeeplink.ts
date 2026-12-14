import { HotUpdater } from '@hot-updater/react-native'

import { isPreviewEnvironment } from 'features/preview/helpers/isPreviewEnvironment'
import { loadPreviewChannel, PreviewChannelLoadResult } from 'features/preview/loadPreviewChannel'
import { savePreviewInstall } from 'features/preview/previewInstallStorage'

type PreviewInstallDeeplinkParams = {
  channel?: string
  fingerprint?: string
}

export type PreviewInstallResult = { status: 'mismatch' } | PreviewChannelLoadResult

/**
 * Deeplink / QR flow: persist install metadata, then either signal a binary
 * mismatch (App Distribution CTA) or load the Hot Updater channel.
 */
export const handlePreviewInstallFromDeeplink = async ({
  channel,
  fingerprint,
}: PreviewInstallDeeplinkParams): Promise<PreviewInstallResult> => {
  if (!isPreviewEnvironment()) return { status: 'mismatch' }
  if (!channel || !fingerprint) return { status: 'mismatch' }

  await savePreviewInstall({ channel, fingerprint })

  if (HotUpdater.getFingerprintHash() !== fingerprint) return { status: 'mismatch' }

  return loadPreviewChannel(channel)
}
