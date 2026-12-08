import { WEBAPP_V2_URL } from 'libs/environment/useWebAppUrl'

import { getInitialDeeplink } from './getInitialDeeplink'

export async function getInitialURL(): Promise<string> {
  const url = await getInitialDeeplink()
  if (url) {
    return url
  }
  return WEBAPP_V2_URL
}
