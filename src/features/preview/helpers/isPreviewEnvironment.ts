import { Platform } from 'react-native'

import { env } from 'libs/environment/env'

export const isPreviewEnvironment = () => env.ENV === 'preview' && Platform.OS !== 'web'
