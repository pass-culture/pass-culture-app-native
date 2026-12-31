import { config } from 'dotenv'

import { PREVIEW_BACKEND_CONFIG } from 'libs/environment/previewBackendOverride/previewBackendConfig'
import {
  PREVIEW_SWITCHABLE_CONFIG_KEYS,
  PreviewBackendEnvironment,
} from 'libs/environment/previewBackendOverride/types'

const loadEnvFile = (filePath: string) => {
  const { parsed, error } = config({ path: filePath })
  if (error) throw error
  if (!parsed) throw new Error(`No variables found in ${filePath}`)
  return parsed
}

describe('PREVIEW_BACKEND_CONFIG', () => {
  it.each([
    ['testing', '.env.testing'],
    ['staging', '.env.staging'],
  ] as const)('should match %s switchable keys from %s', (environment, filePath) => {
    const parsedEnv = loadEnvFile(filePath)

    PREVIEW_SWITCHABLE_CONFIG_KEYS.forEach((key) => {
      expect(PREVIEW_BACKEND_CONFIG[environment as PreviewBackendEnvironment][key]).toEqual(
        parsedEnv[key]
      )
    })
  })

  it('should keep preview default backend aligned with testing', () => {
    const previewEnv = loadEnvFile('.env.preview')

    PREVIEW_SWITCHABLE_CONFIG_KEYS.forEach((key) => {
      expect(PREVIEW_BACKEND_CONFIG.testing[key]).toEqual(previewEnv[key])
    })
  })
})
