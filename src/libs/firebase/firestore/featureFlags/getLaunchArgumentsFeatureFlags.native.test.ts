import { LaunchArguments } from 'react-native-launch-arguments'

import { env } from 'libs/environment/env'
import { getLaunchArgumentsFeatureFlags } from 'libs/firebase/firestore/featureFlags/getLaunchArgumentsFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'

jest.mock('libs/environment/env')
jest.mock('react-native-launch-arguments')

const mockLaunchArgumentsValue = jest.mocked(LaunchArguments.value)

const featureFlag = RemoteStoreFeatureFlags.ENABLE_CHATBOT

describe('getLaunchArgumentsFeatureFlags', () => {
  beforeEach(() => {
    env.ENV = 'testing'
  })

  it.each([true, false])(
    'should return %s when feature flag is forced to this value',
    (forcedValue) => {
      mockLaunchArgumentsValue.mockReturnValueOnce({ featureFlags: { [featureFlag]: forcedValue } })

      expect(getLaunchArgumentsFeatureFlags(featureFlag)).toBe(forcedValue)
    }
  )

  it('should return undefined when feature flag is not given in launch arguments', () => {
    mockLaunchArgumentsValue.mockReturnValueOnce({
      featureFlags: { [RemoteStoreFeatureFlags.WIP_NEW_VISION_UI]: true },
    })

    expect(getLaunchArgumentsFeatureFlags(featureFlag)).toBeUndefined()
  })

  it('should return undefined when no feature flag is given in launch arguments', () => {
    mockLaunchArgumentsValue.mockReturnValueOnce({})

    expect(getLaunchArgumentsFeatureFlags(featureFlag)).toBeUndefined()
  })

  it('should return undefined when feature flag is forced with a non boolean value', () => {
    mockLaunchArgumentsValue.mockReturnValueOnce({ featureFlags: { [featureFlag]: 'false' } })

    expect(getLaunchArgumentsFeatureFlags(featureFlag)).toBeUndefined()
  })

  it('should return undefined when launch arguments native module is not available', () => {
    mockLaunchArgumentsValue.mockImplementationOnce(() => {
      throw new Error('native module not linked')
    })

    expect(getLaunchArgumentsFeatureFlags(featureFlag)).toBeUndefined()
  })

  it('should ignore launch arguments in production', () => {
    env.ENV = 'production'
    mockLaunchArgumentsValue.mockReturnValueOnce({ featureFlags: { [featureFlag]: true } })

    expect(getLaunchArgumentsFeatureFlags(featureFlag)).toBeUndefined()
  })
})
