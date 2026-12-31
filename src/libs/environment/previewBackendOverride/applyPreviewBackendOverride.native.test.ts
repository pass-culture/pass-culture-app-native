import AsyncStorage from '@react-native-async-storage/async-storage'

import { env } from 'libs/environment/env'
import {
  applyPreviewBackendOverride,
  getPreviewBackendEnvironment,
} from 'libs/environment/previewBackendOverride/applyPreviewBackendOverride'
import { PREVIEW_BACKEND_CONFIG } from 'libs/environment/previewBackendOverride/previewBackendConfig'
import {
  PREVIEW_BACKEND_OVERRIDE_STORAGE_KEY,
  PREVIEW_SWITCHABLE_CONFIG_KEYS,
} from 'libs/environment/previewBackendOverride/types'

describe('applyPreviewBackendOverride', () => {
  const originalEnv = env.ENV
  const originalSwitchableConfig = Object.fromEntries(
    PREVIEW_SWITCHABLE_CONFIG_KEYS.map((key) => [key, env[key]])
  )

  beforeEach(async () => {
    env.ENV = 'preview'
    Object.assign(env, PREVIEW_BACKEND_CONFIG.testing)
    await AsyncStorage.clear()
  })

  afterEach(() => {
    env.ENV = originalEnv
    Object.assign(env, originalSwitchableConfig)
  })

  it('should keep testing backend when nothing is stored', async () => {
    await applyPreviewBackendOverride()

    expect(getPreviewBackendEnvironment()).toEqual('testing')
    expect(env.API_BASE_URL).toEqual(PREVIEW_BACKEND_CONFIG.testing.API_BASE_URL)
    expect(env.ENV).toEqual('preview')
  })

  it('should apply staging backend on preview builds', async () => {
    await AsyncStorage.setItem(PREVIEW_BACKEND_OVERRIDE_STORAGE_KEY, 'staging')

    await applyPreviewBackendOverride()

    expect(getPreviewBackendEnvironment()).toEqual('staging')
    expect(env.API_BASE_URL).toEqual(PREVIEW_BACKEND_CONFIG.staging.API_BASE_URL)
    expect(env.ALGOLIA_OFFERS_INDEX_NAME).toEqual(
      PREVIEW_BACKEND_CONFIG.staging.ALGOLIA_OFFERS_INDEX_NAME
    )
    expect(env.ENV).toEqual('preview')
  })

  it('should ignore stored override outside preview builds', async () => {
    env.ENV = 'testing'
    await AsyncStorage.setItem(PREVIEW_BACKEND_OVERRIDE_STORAGE_KEY, 'staging')

    await applyPreviewBackendOverride()

    expect(getPreviewBackendEnvironment()).toEqual('testing')
    expect(env.API_BASE_URL).toEqual(PREVIEW_BACKEND_CONFIG.testing.API_BASE_URL)
  })

  it('should purge invalid stored values', async () => {
    await AsyncStorage.setItem(PREVIEW_BACKEND_OVERRIDE_STORAGE_KEY, 'production')

    await applyPreviewBackendOverride()

    expect(getPreviewBackendEnvironment()).toEqual('testing')
    expect(await AsyncStorage.getItem(PREVIEW_BACKEND_OVERRIDE_STORAGE_KEY)).toBeNull()
  })
})
