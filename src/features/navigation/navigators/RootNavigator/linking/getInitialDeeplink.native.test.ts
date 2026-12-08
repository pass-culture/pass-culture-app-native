import { Linking } from 'react-native'

import { BatchPush } from 'libs/react-native-batch'

import { getInitialDeeplink } from './getInitialDeeplink'

const PUSH_DEEPLINK = 'passculture:///recherche/resultats?query=%22cinema%22'

describe('getInitialDeeplink', () => {
  it('should return the url that opened the app', async () => {
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValueOnce('passculture:///offre/777')

    const url = await getInitialDeeplink()

    expect(url).toBe('passculture:///offre/777')
  })

  it('should return the Batch push deeplink to every caller when Batch returns it only once', async () => {
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValueOnce(null).mockResolvedValueOnce(null)
    jest
      .mocked(BatchPush.getInitialURL)
      .mockResolvedValueOnce(PUSH_DEEPLINK)
      .mockResolvedValueOnce(null)

    const urls = await Promise.all([getInitialDeeplink(), getInitialDeeplink()])

    expect(urls).toEqual([PUSH_DEEPLINK, PUSH_DEEPLINK])
  })
})
