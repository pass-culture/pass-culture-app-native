import { HotUpdater } from '@hot-updater/react-native'

import { env } from 'libs/environment/env'
import { eventMonitoring } from 'libs/monitoring/services'

export const prepareHotUpdaterBundle = async () => {
  try {
    HotUpdater.init({
      baseURL: `${env.HOT_UPDATER_FUNCTION_URL}/api/check-update`,
    })

    const update = await HotUpdater.checkForUpdate({
      updateStrategy: 'appVersion',
    })
    if (!update) return

    const downloaded = await update.updateBundle()
    if (downloaded && update.shouldForceUpdate) await HotUpdater.reload()
  } catch (error) {
    eventMonitoring.captureException(error)
  }
}
