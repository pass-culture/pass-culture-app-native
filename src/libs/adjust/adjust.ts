import {
  Adjust as RNAdjust,
  AdjustConfig,
  AdjustThirdPartySharing,
  AdjustEvent,
  AdjustDeeplink,
} from 'react-native-adjust'

import { adjustActions } from 'libs/adjust/store/adjustStore'
import { Adjust as AdjustType } from 'libs/adjust/types'
import { analytics } from 'libs/analytics/provider'
import { env } from 'libs/environment/env'
import { AdjustEvents } from 'shared/adjust/adjustEvents'

let hasAlreadyBeenInitialized = false
// Last consent choice for Adjust in this launch: the delayed disable() must not run after an acceptance
let isConsentGiven = false

// This method is only for tests, to be able to test the initOrEnable method multiple times in the same test suite
export const resetHasAlreadyBeenInitializedForTests = () => {
  hasAlreadyBeenInitialized = false
  isConsentGiven = false
}

const requestAppTrackingAuthorizationIfNeeded = () => {
  const NOT_DETERMINED = 0

  RNAdjust.getAppTrackingAuthorizationStatus((status) => {
    if (status === NOT_DETERMINED) {
      RNAdjust.requestAppTrackingAuthorization((_status) => undefined)
    }
  })
}

const enableThirdPartySharing = () => {
  const adjustThirdPartySharing = new AdjustThirdPartySharing(true)
  // Google consents must be explicitly defined.
  adjustThirdPartySharing.addGranularOption('google_dma', 'eea', '1')
  adjustThirdPartySharing.addGranularOption('google_dma', 'ad_personalization', '0')
  adjustThirdPartySharing.addGranularOption('google_dma', 'ad_user_data', '1')
  RNAdjust.trackThirdPartySharing(adjustThirdPartySharing)
}

const disableThirdPartySharing = () => {
  RNAdjust.trackThirdPartySharing(new AdjustThirdPartySharing(false))
}

const initOrEnable = (calledBecauseOfNewConsents = false) => {
  if (!process.env.JEST && __DEV__) return

  isConsentGiven = true

  if (calledBecauseOfNewConsents || hasAlreadyBeenInitialized) {
    enableAndInit(calledBecauseOfNewConsents)
    return
  }

  // At launch, isEnabled reads the state saved on disk (before enable() and initSdk change it). Disabled with an
  // accepted consent means a user blocked by a previous version: if they had accepted, refused then accepted again,
  // the last consent known by the Adjust server is a refusal and it would reject the sessions. The consent is sent
  // before initSdk so that it precedes the session, and not at the next launches since the SDK is then enabled on disk
  // (except for a user forgotten for GDPR: the SDK stays disabled and keeps the consent without sending it).
  // Waiting for isEnabled delays initSdk: the callers that must not lose an event wait for isReady
  // (store/adjustStore.ts); the booking does not, it happens long after the init.
  RNAdjust.isEnabled((isEnabled) => {
    // The user may have refused before the SDK answered
    if (!isConsentGiven) return
    enableAndInit(!isEnabled)
  })
}

const enableAndInit = (shouldTrackMeasurementConsent: boolean) => {
  enableThirdPartySharing()

  // Called before initSdk too: the SDK keeps a disable() received before init and saves the disabled state on disk,
  // so without enable() a user who refused then accepted would stay disabled at every launch.
  RNAdjust.enable()

  if (shouldTrackMeasurementConsent) {
    // This method allows the user's consent to be recorded by the Adjust server, which then sets a timestamp for the consents in order to calculate data usage periods related to the GDPR.
    // The SDK doesn't need this method at each startup.
    // Therefore, this method must called each time the user accepts the consents, but not at every startup, otherwise a new consents timestamp will be created on server.
    // Called before initSdk: the SDK replays the consents saved before init then sends the session, which the server
    // rejects ("measurement consent required") if a refusal is the last consent sent.
    RNAdjust.trackMeasurementConsent(true)
  }

  if (!hasAlreadyBeenInitialized) {
    const adjustConfig = new AdjustConfig(
      env.ADJUST_APP_TOKEN,
      env.ENV === 'production'
        ? AdjustConfig.EnvironmentProduction
        : AdjustConfig.EnvironmentSandbox
    )

    // If the att status is not yet available, the SDK can buffer the data for 60 seconds before sending it to the server.
    // At the end of the 60 seconds or when the status becomes available, the data are sent with or without the IDFA depending on the status
    adjustConfig.setAttConsentWaitingInterval(60)

    // The SDK opens by default the link of the Adjust campaign that led to the install (deferred deep link).
    // We do not want it: a new user goes through the usual onboarding.
    adjustConfig.disableDeferredDeeplinkOpening()

    // // If we want log for debug. Level info by default
    // adjustConfig.setLogLevel(AdjustConfig.LogLevelVerbose)

    RNAdjust.initSdk(adjustConfig)
    hasAlreadyBeenInitialized = true

    requestAppTrackingAuthorizationIfNeeded()

    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    analytics.logCampaignTrackerEnabled()
  }

  // Set after initSdk: the SDK drops the events received before it
  adjustActions.setIsReady(true)
}

const disable = () => {
  if (!process.env.JEST && __DEV__) return

  isConsentGiven = false
  // Set at once: the events logged during the delay below would be sent without consent
  adjustActions.setIsReady(false)
  RNAdjust.isEnabled((isEnabled) => {
    // The user may have accepted before the SDK answered
    if (isEnabled && !isConsentGiven) {
      // Remove consent from Adjust server
      RNAdjust.trackMeasurementConsent(false)
      disableThirdPartySharing()

      // we use settimeout as a compromise to try to allow time for the above calls to complete while still ensuring we disable quickly
      setTimeout(() => {
        if (isConsentGiven) return
        RNAdjust.disable()
      }, 1000)
    }
  })
}

const logEvent = (event: AdjustEvents) => {
  if (!process.env.JEST && __DEV__) return

  const adjustEvent = new AdjustEvent(event)
  RNAdjust.trackEvent(adjustEvent)
}

// The SDK drops the events as soon as it is called, but disables itself only once the server answers
const gdprForgetMe = () => {
  adjustActions.setIsReady(false)
  RNAdjust.gdprForgetMe()
}

// Before Adjust is initialized, the SDK keeps the link and sends it once initialized, i.e. when the user accepts the Adjust cookies
const processDeeplink = (url: string) => {
  if (!process.env.JEST && __DEV__) return

  RNAdjust.processDeeplink(new AdjustDeeplink(url))
}

export const Adjust: AdjustType = {
  initOrEnable,
  isEnabled: RNAdjust.isEnabled,
  disable,
  gdprForgetMe,
  logEvent,
  processDeeplink,
}
