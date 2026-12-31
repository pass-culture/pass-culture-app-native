import { HotUpdater } from '@hot-updater/react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

import { env } from 'libs/environment/env'
import { PREVIEW_BACKEND_CONFIG } from 'libs/environment/previewBackendOverride/previewBackendConfig'
import {
  PREVIEW_BACKEND_ENVIRONMENTS,
  PREVIEW_BACKEND_OVERRIDE_STORAGE_KEY,
  PreviewBackendEnvironment,
} from 'libs/environment/previewBackendOverride/types'
import { clearRefreshToken } from 'libs/keychain/keychain'
import { storage } from 'libs/storage'

const REACT_QUERY_OFFLINE_CACHE_KEY = 'REACT_QUERY_OFFLINE_CACHE'

let activePreviewBackend: PreviewBackendEnvironment = 'testing'

const isPreviewBackendEnvironment = (value: string): value is PreviewBackendEnvironment =>
  (PREVIEW_BACKEND_ENVIRONMENTS as readonly string[]).includes(value)

const isPreviewBackendSwitchAvailable = (): boolean => env.ENV === 'preview'

export const getPreviewBackendEnvironment = (): PreviewBackendEnvironment => activePreviewBackend

// Must run before App is loaded so module-level env captures use the selected backend.
export const applyPreviewBackendOverride = async (): Promise<void> => {
  activePreviewBackend = 'testing'
  if (!isPreviewBackendSwitchAvailable()) return

  try {
    const storedValue = await AsyncStorage.getItem(PREVIEW_BACKEND_OVERRIDE_STORAGE_KEY)
    if (storedValue === null) return

    if (!isPreviewBackendEnvironment(storedValue)) {
      await AsyncStorage.removeItem(PREVIEW_BACKEND_OVERRIDE_STORAGE_KEY)
      return
    }

    Object.assign(env, PREVIEW_BACKEND_CONFIG[storedValue])
    activePreviewBackend = storedValue
  } catch {
    activePreviewBackend = 'testing'
  }
}

export const switchPreviewBackendEnvironment = async (
  target: PreviewBackendEnvironment
): Promise<void> => {
  if (!isPreviewBackendSwitchAvailable()) {
    throw new Error('Preview backend switch is only available on preview builds')
  }

  await AsyncStorage.setItem(PREVIEW_BACKEND_OVERRIDE_STORAGE_KEY, target)
  await storage.clear('access_token')
  await clearRefreshToken()
  await AsyncStorage.removeItem(REACT_QUERY_OFFLINE_CACHE_KEY)
  void HotUpdater.reload()
}
