import * as getAllFeatureFlagsAPI from 'libs/firebase/firestore/featureFlags/getAllFeatureFlags'
import * as getLaunchArgumentsFeatureFlagsAPI from 'libs/firebase/firestore/featureFlags/getLaunchArgumentsFeatureFlags'
import { useFeatureFlagOptionsQuery } from 'libs/firebase/firestore/featureFlags/queries/useFeatureFlagOptionsQuery'
import { FeatureFlagConfig, FeatureFlagDocument } from 'libs/firebase/firestore/featureFlags/types'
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

describe('useFeatureFlagOptionsQuery', () => {
  it('should deactivate FF when no build number is given', async () => {
    const firestoreData = {}
    const mockGet = mockFeatureFlagsDocument(firestoreData)

    const { result } = renderUseFeatureFlag(featureFlag)

    await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

    expect(result.current.isFeatureFlagActive).toBeFalsy()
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

        expect(result.current.isFeatureFlagActive).toBe(firebaseFeatureFlag)
      }
    )
  })

  describe('maximalBuildNumber', () => {
    it('should activate FF when version is below maximalBuildNumber', async () => {
      const firestoreData = { maximalBuildNumber: buildVersion + 1 }
      const mockGet = mockFeatureFlagsDocument(firestoreData)

      const { result } = renderUseFeatureFlag(featureFlag)

      await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

      expect(result.current.isFeatureFlagActive).toBeTruthy()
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

      expect(result.current.isFeatureFlagActive).toBeFalsy()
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

      expect(result.current.isFeatureFlagActive).toBeTruthy()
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

      expect(result.current.isFeatureFlagActive).toBeFalsy()
    })

    it('should deactivate FF when minimalBuildNumber and maximalBuildNumber are equal and greater than current version', async () => {
      const firestoreData = {
        minimalBuildNumber: buildVersion + 1,
        maximalBuildNumber: buildVersion + 1,
      }
      const mockGet = mockFeatureFlagsDocument(firestoreData)

      const { result } = renderUseFeatureFlag(featureFlag)

      await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

      expect(result.current.isFeatureFlagActive).toBeFalsy()
    })

    it('should deactivate FF when minimalBuildNumber is greater than maximalBuildNumber', async () => {
      const firestoreData = {
        minimalBuildNumber: buildVersion + 1,
        maximalBuildNumber: buildVersion,
      }
      const mockGet = mockFeatureFlagsDocument(firestoreData)

      const { result } = renderUseFeatureFlag(featureFlag)

      await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

      expect(result.current.isFeatureFlagActive).toBeFalsy()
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

  describe('other data', () => {
    it('should include owner squad and options when included', async () => {
      const firestoreData = {
        minimalBuildNumber: buildVersion + 1,
        maximalBuildNumber: buildVersion,
        owner: 'activation',
        options: {
          option1: 'value1',
        },
      }
      const mockGet = mockFeatureFlagsDocument(firestoreData)

      const { result } = renderUseFeatureFlag(featureFlag)

      await waitFor(() => expect(mockGet).toHaveBeenCalledWith(featureFlag))

      expect(result.current.options).toEqual({ option1: 'value1' })
      expect(result.current.owner).toEqual('activation')
    })
  })
})

describe('useFeatureFlagOptionsQuery with launch arguments', () => {
  const mockFirestoreFeatureFlag = (featureFlagConfig: FeatureFlagConfig | null) =>
    jest
      .spyOn(getAllFeatureFlagsAPI, 'getAllFeatureFlags')
      .mockResolvedValue(
        featureFlagConfig
          ? ({ get: () => featureFlagConfig } as unknown as FeatureFlagDocument)
          : null
      )

  const mockForcedFeatureFlag = (forcedValue: boolean | undefined) =>
    jest
      .spyOn(getLaunchArgumentsFeatureFlagsAPI, 'getLaunchArgumentsFeatureFlags')
      .mockReturnValue(forcedValue)

  const enabledInFirestore = { minimalBuildNumber: 1 }
  const disabledInFirestore = {}

  it('should activate FF when forced to true by launch arguments', async () => {
    mockFirestoreFeatureFlag(disabledInFirestore)
    mockForcedFeatureFlag(true)

    const { result } = renderUseFeatureFlag(featureFlag)

    await waitFor(() => expect(getAllFeatureFlagsAPI.getAllFeatureFlags).toHaveBeenCalledTimes(1))

    expect(result.current.isFeatureFlagActive).toBe(true)
  })

  it('should deactivate FF and keep firestore owner and options when forced to false by launch arguments', async () => {
    mockFirestoreFeatureFlag({
      ...enabledInFirestore,
      owner: 'activation',
      options: { option1: 'value1' },
    })
    mockForcedFeatureFlag(false)

    const { result } = renderUseFeatureFlag(featureFlag)

    await waitFor(() => expect(result.current.owner).toBe('activation'))

    expect(result.current).toEqual({
      isFeatureFlagActive: false,
      owner: 'activation',
      options: { option1: 'value1' },
    })
  })

  it('should activate FF forced to true when firestore is not available', async () => {
    mockFirestoreFeatureFlag(null)
    mockForcedFeatureFlag(true)

    const { result } = renderUseFeatureFlag(featureFlag)

    await waitFor(() => expect(getAllFeatureFlagsAPI.getAllFeatureFlags).toHaveBeenCalledTimes(1))

    expect(result.current.isFeatureFlagActive).toBe(true)
  })

  it('should use firestore value when FF is not forced by launch arguments', async () => {
    mockFirestoreFeatureFlag(enabledInFirestore)
    mockForcedFeatureFlag(undefined)

    const { result } = renderUseFeatureFlag(featureFlag)

    await waitFor(() => expect(result.current.isFeatureFlagActive).toBe(true))
  })
})

const renderUseFeatureFlag = (featureFlag: RemoteStoreFeatureFlags) =>
  renderHook(() => useFeatureFlagOptionsQuery(featureFlag), {
    wrapper: ({ children }) => reactQueryProviderHOC(children),
  })
