import { LaunchArguments } from 'react-native-launch-arguments'

import { env } from 'libs/environment/env'
import { LaunchArgumentsFeatureFlags } from 'libs/firebase/firestore/featureFlags/types'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'

const readLaunchArgumentsFeatureFlags = (): LaunchArgumentsFeatureFlags => {
  try {
    return (
      LaunchArguments.value<{ featureFlags?: LaunchArgumentsFeatureFlags }>().featureFlags ?? {}
    )
  } catch {
    return {}
  }
}

export const getLaunchArgumentsFeatureFlags = (
  featureFlag: RemoteStoreFeatureFlags
): boolean | undefined => {
  if (env.ENV === 'production') return undefined
  const forcedValue = readLaunchArgumentsFeatureFlags()[featureFlag]
  return typeof forcedValue === 'boolean' ? forcedValue : undefined
}
