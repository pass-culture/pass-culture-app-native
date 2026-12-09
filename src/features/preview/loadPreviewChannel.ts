import { HotUpdater } from '@hot-updater/react-native'

import { PreviewDebugInfo, readPreviewDebugInfo } from 'features/preview/helpers/previewDebugInfo'
import { markPreviewBundleReload } from 'features/preview/showPreviewBundleArrival'

const CHECK_TIMEOUT_MS = 20_000

export type PreviewChannelLoadResult =
  | { status: 'reloaded' }
  | { status: 'up_to_date'; debug: PreviewDebugInfo }
  | { status: 'download_failed'; message: string; debug: PreviewDebugInfo }
  | { status: 'error'; message: string; debug: PreviewDebugInfo }

export const loadPreviewChannel = async (channel: string): Promise<PreviewChannelLoadResult> => {
  try {
    if (HotUpdater.isChannelSwitched() && HotUpdater.getChannel() !== channel) {
      const reset = await HotUpdater.resetChannel()
      if (!reset) {
        return {
          status: 'error',
          message: `Impossible de quitter le channel ${HotUpdater.getChannel()}`,
          debug: readPreviewDebugInfo(channel),
        }
      }
    }

    const checkError: { message: string | null } = { message: null }
    const updateInfo = await HotUpdater.checkForUpdate({
      channel,
      updateStrategy: 'fingerprint',
      requestTimeout: CHECK_TIMEOUT_MS,
      onError: (error) => {
        checkError.message = error.message
      },
    })

    if (checkError.message) {
      return { status: 'error', message: checkError.message, debug: readPreviewDebugInfo(channel) }
    }

    // null covers three library cases: UP_TO_DATE, no bundle, and a ROLLBACK
    // ignored on the first runtime channel switch.
    if (!updateInfo) {
      return { status: 'up_to_date', debug: readPreviewDebugInfo(channel) }
    }

    const updated = await updateInfo.updateBundle()
    if (!updated) {
      return {
        status: 'download_failed',
        message: 'Téléchargement du bundle impossible',
        debug: readPreviewDebugInfo(channel),
      }
    }

    await markPreviewBundleReload(channel)
    await HotUpdater.reload()
    return { status: 'reloaded' }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { status: 'error', message, debug: readPreviewDebugInfo(channel) }
  }
}
