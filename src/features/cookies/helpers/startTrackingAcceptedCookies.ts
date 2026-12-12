import { forgetSeenWithoutCreditMarkers } from 'features/auth/helpers/useAdjustBeneficiaryEvent'
import { CookieNameEnum } from 'features/cookies/enums'
import { removeGeneratedStorageKey } from 'features/cookies/helpers/removeGeneratedStorageKey'
import { Cookies } from 'features/cookies/types'
import { Adjust } from 'libs/adjust/adjust'
import { firebaseAnalytics } from 'libs/firebase/analytics/analytics'
import { Batch, BatchPush } from 'libs/react-native-batch'
import { logAppThemeStatus } from 'libs/styled/logAppThemeStatus'

const cookiesNameEnumUTM =
  CookieNameEnum.TRAFFIC_CAMPAIGN &&
  CookieNameEnum.TRAFFIC_MEDIUM &&
  CookieNameEnum.TRAFFIC_SOURCE &&
  CookieNameEnum.CAMPAIGN_DATE

export const generateUTMKeys = [
  'traffic_campaign',
  'traffic_gen',
  'traffic_medium',
  'traffic_source',
  'campaign_date',
]

let hasLoggedAppThemeStatus = false

// This method is only for tests, to be able to test the AppThemeStatus log multiple times in the same test suite
export const resetHasLoggedAppThemeStatusForTests = () => {
  hasLoggedAppThemeStatus = false
}

export const startTrackingAcceptedCookies = (
  acceptedCookies: Cookies,
  calledBecauseOfNewConsents: boolean,
  refusedCookies: Cookies = []
) => {
  const acceptedGoogleAnalytics = acceptedCookies.includes(CookieNameEnum.GOOGLE_ANALYTICS)
  if (acceptedGoogleAnalytics) void firebaseAnalytics.enableCollection()
  else void firebaseAnalytics.disableCollection()

  if (acceptedGoogleAnalytics && !hasLoggedAppThemeStatus) {
    hasLoggedAppThemeStatus = true
    void logAppThemeStatus().then((success) => {
      if (!success) hasLoggedAppThemeStatus = false
    })
  }

  const acceptedAdjust = acceptedCookies.includes(CookieNameEnum.ADJUST)
  if (acceptedAdjust) {
    Adjust.initOrEnable(calledBecauseOfNewConsents)
  } else {
    Adjust.disable()
  }
  // Only a refusal forgets them: Adjust is neither accepted nor refused after the video button of an offer
  if (refusedCookies.includes(CookieNameEnum.ADJUST)) void forgetSeenWithoutCreditMarkers()

  const acceptedAlgoliaInsights = acceptedCookies.includes(CookieNameEnum.ALGOLIA_INSIGHTS)
  if (!acceptedAlgoliaInsights) void removeGeneratedStorageKey('algoliasearch-client-js')

  const acceptedUTMCampaign = acceptedCookies.includes(cookiesNameEnumUTM)
  if (!acceptedUTMCampaign) {
    generateUTMKeys.forEach((key) => removeGeneratedStorageKey(key))
  }

  const acceptedBatch = acceptedCookies.includes(CookieNameEnum.BATCH)
  if (acceptedBatch) {
    void Batch.optIn()
    if (calledBecauseOfNewConsents) {
      BatchPush.requestNotificationAuthorization() // For iOS and Android 13
    }
  } else {
    void Batch.optOut()
  }
}
