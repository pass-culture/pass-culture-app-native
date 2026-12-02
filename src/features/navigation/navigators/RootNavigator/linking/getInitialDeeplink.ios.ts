import { Linking } from 'react-native'

import { BatchPush } from 'libs/react-native-batch'

let batchInitialDeeplink: Promise<string | null> | null = null

/*
  On iOS, the deeplink of the Batch push notification that opened the app is not returned by
  Linking.getInitialURL(), and Batch returns it only on the first call. The promise is shared so
  that the navigation and the search filters read the same URL.
*/
export const getInitialDeeplink = async (): Promise<string | null> => {
  const initialURL = await Linking.getInitialURL()
  if (initialURL) return initialURL

  if (!batchInitialDeeplink) {
    batchInitialDeeplink = BatchPush.getInitialURL()
  }

  return batchInitialDeeplink
}
