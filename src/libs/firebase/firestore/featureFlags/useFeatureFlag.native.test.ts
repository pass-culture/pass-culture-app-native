import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { remoteConfigResponseFixture } from 'libs/firebase/remoteConfig/fixtures/remoteConfigResponse.fixture'
import * as useRemoteConfigQuery from 'libs/firebase/remoteConfig/queries/useRemoteConfigQuery'
import { DEFAULT_REMOTE_CONFIG } from 'libs/firebase/remoteConfig/remoteConfig.constants'
import { getDoc } from 'libs/firebase/shims/firestore'
import { eventMonitoring } from 'libs/monitoring/services'
import { getAppBuildVersion } from 'libs/packageJson'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { renderHook, waitFor } from 'tests/utils'

const buildVersion = getAppBuildVersion()

jest.mock('libs/monitoring/services')
jest.mock('@react-native-firebase/firestore')

const mockFeatureFlagsDocument = (featureFlagConfig: Record<string, unknown>) => {
  const mockGet = jest.fn(() => featureFlagConfig)
  jest
    .mocked(getDoc)
    .mockResolvedValueOnce({ get: mockGet } as unknown as Awaited<ReturnType<typeof getDoc>>)
  return mockGet
}

const featureFlag = RemoteStoreFeatureFlags.WIP_DISABLE_STORE_REVIEW
const useRemoteConfigSpy = jest
  .spyOn(useRemoteConfigQuery, 'useRemoteConfigQuery')
  .mockReturnValue(remoteConfigResponseFixture)

describe('useFeatureFlag', () => {
  it('should deactivate FF when no build number is given', async () => {
    const firestoreData = {}
    const mockGet = mockFeatureFlagsDocument(firestoreData)

    const { result } = renderUseFeatureFlag(featureFlag)

    await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

    expect(result.current).toBeFalsy()
  })

  describe('minimalBuildNumber', () => {
    it.each`
      firebaseFeatureFlag | minimalBuildNumber  | expected
      ${false}            | ${buildVersion + 1} | ${'disabled when build number is below firestore minimalBuildNumber'}
      ${true}             | ${buildVersion}     | ${'enabled when build number is equal to firestore minimalBuildNumber'}
      ${true}             | ${buildVersion - 1} | ${'enabled when build number is greater than firestore minimalBuildNumber'}
    `(
      `should be $expected`,
      async ({
        firebaseFeatureFlag,
        minimalBuildNumber,
      }: {
        firebaseFeatureFlag: boolean
        minimalBuildNumber: number
      }) => {
        const firestoreData = { minimalBuildNumber }
        const mockGet = mockFeatureFlagsDocument(firestoreData)

        const { result } = renderUseFeatureFlag(featureFlag)

        await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

        expect(result.current).toBe(firebaseFeatureFlag)
      }
    )
  })

  describe('maximalBuildNumber', () => {
    it('should activate FF when version is below maximalBuildNumber', async () => {
      const firestoreData = { maximalBuildNumber: buildVersion + 1 }
      const mockGet = mockFeatureFlagsDocument(firestoreData)

      const { result } = renderUseFeatureFlag(featureFlag)

      await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

      expect(result.current).toBeTruthy()
    })

    it('should activate FF when version is equal to maximalBuildNumber', async () => {
      const firestoreData = { maximalBuildNumber: buildVersion }
      const mockGet = mockFeatureFlagsDocument(firestoreData)

      const { result } = renderUseFeatureFlag(featureFlag)

      await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

      expect(result.current).toBeTruthy()
    })

    it('should deactivate FF when version is greater than maximalBuildNumber', async () => {
      const firestoreData = { maximalBuildNumber: buildVersion - 1 }
      const mockGet = mockFeatureFlagsDocument(firestoreData)

      const { result } = renderUseFeatureFlag(featureFlag)

      await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

      expect(result.current).toBeFalsy()
    })
  })

  describe('maximal and minimal build numbers', () => {
    it('should activate FF when version is between minimalBuildNumber and maximalBuildNumber', async () => {
      const firestoreData = {
        minimalBuildNumber: buildVersion - 1,
        maximalBuildNumber: buildVersion + 1,
      }
      const mockGet = mockFeatureFlagsDocument(firestoreData)

      const { result } = renderUseFeatureFlag(featureFlag)

      await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

      expect(result.current).toBeTruthy()
    })

    it('should activate FF when minimalBuildNumber and maximalBuildNumber are equal to current version', async () => {
      const firestoreData = {
        minimalBuildNumber: buildVersion,
        maximalBuildNumber: buildVersion,
      }
      const mockGet = mockFeatureFlagsDocument(firestoreData)

      const { result } = renderUseFeatureFlag(featureFlag)

      await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

      expect(result.current).toBeTruthy()
    })

    it('should deactivate FF when minimalBuildNumber and maximalBuildNumber are equal and below current version', async () => {
      const firestoreData = {
        minimalBuildNumber: buildVersion - 1,
        maximalBuildNumber: buildVersion - 1,
      }
      const mockGet = mockFeatureFlagsDocument(firestoreData)

      const { result } = renderUseFeatureFlag(featureFlag)

      await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

      expect(result.current).toBeFalsy()
    })

    it('should deactivate FF when minimalBuildNumber and maximalBuildNumber are equal and greater than current version', async () => {
      const firestoreData = {
        minimalBuildNumber: buildVersion + 1,
        maximalBuildNumber: buildVersion + 1,
      }
      const mockGet = mockFeatureFlagsDocument(firestoreData)

      const { result } = renderUseFeatureFlag(featureFlag)

      await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

      expect(result.current).toBeFalsy()
    })

    it('should deactivate FF when minimalBuildNumber is greater than maximalBuildNumber', async () => {
      const firestoreData = {
        minimalBuildNumber: buildVersion + 1,
        maximalBuildNumber: buildVersion,
      }
      const mockGet = mockFeatureFlagsDocument(firestoreData)

      const { result } = renderUseFeatureFlag(featureFlag)

      await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

      expect(result.current).toBeFalsy()
    })

    describe('When shouldLogInfo remote config is false', () => {
      beforeAll(() => {
        useRemoteConfigSpy.mockReturnValue({
          ...remoteConfigResponseFixture,
          data: {
            ...DEFAULT_REMOTE_CONFIG,
            shouldLogInfo: false,
          },
        })
      })

      it('should not log to sentry when minimalBuildNumber is greater than maximalBuildNumber', async () => {
        const firestoreData = {
          minimalBuildNumber: buildVersion + 1,
          maximalBuildNumber: buildVersion,
        }
        const mockGet = mockFeatureFlagsDocument(firestoreData)

        renderUseFeatureFlag(featureFlag)

        await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

        expect(eventMonitoring.captureException).toHaveBeenCalledTimes(0)
      })
    })

    describe('When shouldLogInfo remote config is true', () => {
      beforeAll(() => {
        useRemoteConfigSpy.mockReturnValue({
          ...remoteConfigResponseFixture,
          data: {
            ...DEFAULT_REMOTE_CONFIG,
            shouldLogInfo: true,
          },
        })
      })

      afterAll(() => {
        useRemoteConfigSpy.mockReturnValue(remoteConfigResponseFixture)
      })

      it('should log to sentry when minimalBuildNumber is greater than maximalBuildNumber', async () => {
        const firestoreData = {
          minimalBuildNumber: buildVersion + 1,
          maximalBuildNumber: buildVersion,
        }
        const mockGet = mockFeatureFlagsDocument(firestoreData)

        renderUseFeatureFlag(featureFlag)

        await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

        expect(eventMonitoring.captureException).toHaveBeenCalledWith(
          `Minimal build number is greater than maximal build number for feature flag ${featureFlag}`,
          { level: 'info', extra: firestoreData }
        )
      })
    })
  })
})

const renderUseFeatureFlag = (featureFlag: RemoteStoreFeatureFlags) =>
  renderHook(() => useFeatureFlag(featureFlag), {
    wrapper: ({ children }) => reactQueryProviderHOC(children),
  })
