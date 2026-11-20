import { CookieNameEnum } from 'features/cookies/enums'
import {
  selectHasAcceptedCookie,
  useCookiesConsentStore,
} from 'features/cookies/store/cookiesConsentStore'
import { Adjust } from 'libs/adjust/adjust'
import { adjustSelectors, onceAdjustReady } from 'libs/adjust/store/adjustStore'
import { storage } from 'libs/storage'
import { AdjustEvents, AdjustEventsStorage } from 'shared/adjust/adjustEvents'

export const logAdjustRegistrationEvents = (userAge?: number) => {
  if (adjustSelectors.selectIsReady()) {
    sendRegistrationEvents(userAge)
    return
  }

  // The SDK drops the events received before its init: with the Adjust cookies accepted, the events wait in memory
  // until it is ready. Without consent, nothing is sent nor marked.
  const hasAcceptedAdjustCookies = selectHasAcceptedCookie(CookieNameEnum.ADJUST)(
    useCookiesConsentStore.getState()
  )
  if (!hasAcceptedAdjustCookies) return
  onceAdjustReady(() => sendRegistrationEvents(userAge))
}

const sendRegistrationEvents = (userAge?: number) => {
  Adjust.isEnabled(async (isEnabled) => {
    // The consent may have been refused while waiting: disable() makes isReady false at once
    if (!isEnabled || !adjustSelectors.selectIsReady()) return

    Adjust.logEvent(AdjustEvents.REGISTRATION)

    if (userAge && [15, 16, 17].includes(userAge)) {
      Adjust.logEvent(AdjustEvents.UNDERAGE_REGISTRATION)
    }

    if (userAge && [15, 16, 17, 18].includes(userAge)) {
      Adjust.logEvent(AdjustEvents.REGISTRATION_1518)
    }
    if (userAge && userAge === 15) {
      Adjust.logEvent(AdjustEvents.REGISTRATION_15)
    }
    if (userAge && userAge === 16) {
      Adjust.logEvent(AdjustEvents.REGISTRATION_16)
    }
    if (userAge && userAge === 17) {
      Adjust.logEvent(AdjustEvents.REGISTRATION_17)
    }

    if (userAge && userAge === 18) {
      Adjust.logEvent(AdjustEvents.REGISTRATION_18)
    }

    // Marked only once sent: the marker chooses NEW_BENEFICIARY_WITH_REGISTRATION (useAdjustBeneficiaryEvent)
    const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')
    const newAdjustEventsStorage: AdjustEventsStorage = {
      ...adjustEventsStorage,
      adjustRegistrationEventAlreadySent: true,
    }
    await storage.saveObject('adjust_events', newAdjustEventsStorage)
  })
}
