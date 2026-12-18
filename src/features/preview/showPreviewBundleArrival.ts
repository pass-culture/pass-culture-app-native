import { HotUpdater } from '@hot-updater/react-native'

import { isPreviewEnvironment } from 'features/preview/helpers/isPreviewEnvironment'
import { isPreviewTicketChannel } from 'features/preview/helpers/isPreviewTicketChannel'
import { storage } from 'libs/storage'
import { showSuccessSnackBar } from 'ui/designSystem/Snackbar/snackBar.store'

const NOTICE_KEY = 'preview_bundle_notice'
const SEEN_BUNDLE_KEY = 'preview_seen_bundle_id'

const previewBundleLoadedMessage = (channel: string) => `Nouveau bundle chargé sur ${channel}`

export const markPreviewBundleReload = (channel: string) => storage.saveString(NOTICE_KEY, channel)

export const showPreviewBundleArrival = async () => {
  if (!isPreviewEnvironment()) return

  const pendingChannel = await storage.readString(NOTICE_KEY)
  if (pendingChannel) await storage.clear(NOTICE_KEY)

  const channel = selectArrivalChannel(pendingChannel, HotUpdater.getChannel())
  const bundleId = HotUpdater.getBundleId() || null
  const seenBundleId = bundleId ? await storage.readString(SEEN_BUNDLE_KEY) : null
  const fromReload = Boolean(channel && pendingChannel === channel)
  const fromNewBundle = Boolean(channel && bundleId && seenBundleId && seenBundleId !== bundleId)

  if (channel && (fromReload || fromNewBundle)) {
    showSuccessSnackBar(previewBundleLoadedMessage(channel))
  }

  if (bundleId && seenBundleId !== bundleId) {
    await storage.saveString(SEEN_BUNDLE_KEY, bundleId)
  }
}

const selectArrivalChannel = (pendingChannel: string | null, activeChannel: string) => {
  if (isPreviewTicketChannel(activeChannel)) return activeChannel
  if (isPreviewTicketChannel(pendingChannel)) return pendingChannel
  return null
}
