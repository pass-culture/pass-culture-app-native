import { getScreenFromDeeplink } from 'features/deeplinks/helpers'
import { getScreenPath } from 'features/navigation/navigators/RootNavigator/linking/getScreenPath'
import { WEBAPP_V2_URL } from 'libs/environment/useWebAppUrl'

jest.mock('libs/firebase/analytics/analytics')

jest.mock('libs/environment/env', () => {
  const { env } = jest.requireActual('libs/environment/fixtures')
  return { env: { ...env, ENV: 'preview' } }
})

describe('getScreenFromDeeplink() in preview', () => {
  it('should return PreviewInstallModal with platform and downloadUrl', () => {
    const downloadUrl =
      'https://appdistribution.firebase.google.com/testerapps/1:120827407785:android:fake/releases/abc'
    const path = getScreenPath('PreviewInstallModal', {
      platform: 'android',
      downloadUrl,
    })
    const { screen, params } = getScreenFromDeeplink(getFullUrl(path))

    expect(screen).toEqual('PreviewInstallModal')
    expect(params).toEqual({
      platform: 'android',
      downloadUrl,
    })
  })

  it('should return PreviewInstallModal with channel and fingerprint', () => {
    const downloadUrl =
      'https://appdistribution.firebase.google.com/testerapps/1:120827407785:android:fake/releases/abc'
    const path = getScreenPath('PreviewInstallModal', {
      platform: 'android',
      downloadUrl,
      channel: 'PC-1234',
      fingerprint: 'abcFingerprintHash',
    })
    const { screen, params } = getScreenFromDeeplink(getFullUrl(path))

    expect(screen).toEqual('PreviewInstallModal')
    expect(params).toEqual({
      platform: 'android',
      downloadUrl,
      channel: 'PC-1234',
      fingerprint: 'abcFingerprintHash',
    })
  })

  it('should return PreviewInstallModal from custom scheme path', () => {
    const downloadUrl = 'https://appdistribution.firebase.google.com/testerapps/fake'
    const path = getScreenPath('PreviewInstallModal', {
      platform: 'ios',
      downloadUrl,
    })
    const { screen, params } = getScreenFromDeeplink(
      `passculturetesting://${path.replace(/^\//, '')}`
    )

    expect(screen).toEqual('PreviewInstallModal')
    expect(params).toEqual({
      platform: 'ios',
      downloadUrl,
    })
  })
})

function getFullUrl(path: string, webappUrl = WEBAPP_V2_URL) {
  return webappUrl + path
}
