import { HotUpdater } from '@hot-updater/react-native'

import { isPreviewEnvironment } from 'features/preview/helpers/isPreviewEnvironment'
import { loadPreviewChannel } from 'features/preview/loadPreviewChannel'
import { getPreviewInstall } from 'features/preview/previewInstallStorage'

export const initPreviewChannel = async () => {
  if (!isPreviewEnvironment()) return

  const previewInstall = await getPreviewInstall()
  if (!previewInstall) return

  const { channel, fingerprint } = previewInstall
  if (HotUpdater.getFingerprintHash() !== fingerprint) return
  // HotUpdater.wrap already checks the active channel at launch
  if (HotUpdater.getChannel() === channel) return

  await loadPreviewChannel(channel)
}
