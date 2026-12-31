import { AppRegistry } from 'react-native'

import { name as appName } from './app.json'
import { PreviewBackendOverrideRoot } from './src/PreviewBackendOverrideRoot'

AppRegistry.registerComponent(appName, () => PreviewBackendOverrideRoot)
