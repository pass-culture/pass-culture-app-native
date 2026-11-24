import { useEffect } from 'react'

import { UserCreditType } from 'features/auth/helpers/getCreditType'
import { UserProfile } from 'features/share/types'
import { Adjust } from 'libs/adjust/adjust'
import { adjustSelectors, useIsAdjustReady } from 'libs/adjust/store/adjustStore'
import { storage } from 'libs/storage'
import { AdjustEvents, AdjustEventsStorage } from 'shared/adjust/adjustEvents'
import { isCurrentBeneficiary } from 'shared/user/checkStatusType'
import { getAge } from 'shared/user/getAge'

const logNewBeneficiaryEvents = (creditType: UserCreditType, userAge?: number) => {
  Adjust.logEvent(AdjustEvents.NEW_BENEFICIARY)

  if (creditType === UserCreditType.CREDIT_V3_FREE) {
    Adjust.logEvent(AdjustEvents.NEW_FREE_BENEFICIARY)
    if (userAge && userAge === 15) {
      Adjust.logEvent(AdjustEvents.NEW_FREE_BENEFICIARY_15)
    } else if (userAge && userAge === 16) {
      Adjust.logEvent(AdjustEvents.NEW_FREE_BENEFICIARY_16)
    }
  }

  if (creditType === UserCreditType.CREDIT_V3_17) {
    Adjust.logEvent(AdjustEvents.NEW_BENEFICIARY_17)
  }

  if ([UserCreditType.CREDIT_V3_18, UserCreditType.CREDIT_V2_18].includes(creditType)) {
    Adjust.logEvent(AdjustEvents.NEW_BENEFICIARY_18)
  }
}

// Two runs can overlap at a cold start, when the cached profile, the fresh one and isReady change almost at the same
// time: one run at a time, and the last profile received meanwhile is replayed afterwards
let isLogging = false
let userReceivedWhileLogging: UserProfile | undefined

// This method is only for tests, to start each test without a run in progress (a run left waiting for the SDK answer
// would skip the profiles of the next test)
export const resetBeneficiaryEventLockForTests = () => {
  isLogging = false
  userReceivedWhileLogging = undefined
}

export const logAdjustBeneficiaryEvent = (user?: UserProfile) => {
  if (!user) return
  // The SDK drops the events received before its init: neither send nor mark them as sent, the hook re-runs once ready.
  // The markers choose events, so they are written only with Adjust ready too.
  if (!adjustSelectors.selectIsReady()) return
  if (isLogging) {
    userReceivedWhileLogging = user
    return
  }
  isLogging = true

  Adjust.isEnabled(async (isEnabled) => {
    try {
      if (!isEnabled) return
      await logBeneficiaryEvents(user)
    } finally {
      isLogging = false
      const nextUser = userReceivedWhileLogging
      userReceivedWhileLogging = undefined
      if (nextUser) logAdjustBeneficiaryEvent(nextUser)
    }
  })
}

const logBeneficiaryEvents = async (user: UserProfile) => {
  const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')
  // The consent may have been refused while waiting: disable() makes isReady false at once
  if (!adjustSelectors.selectIsReady()) return

  if (!isCurrentBeneficiary(user)) {
    // We use alreadySeenAsNotBeneficiary to know if the user has just become a beneficiary,
    // or if it is an existing beneficiary simply changing phones and detected here as a beneficiary
    const newAdjustEventsStorage: AdjustEventsStorage = {
      ...adjustEventsStorage,
      alreadySeenAsNotBeneficiary: true,
    }
    await storage.saveObject('adjust_events', newAdjustEventsStorage)

    return
  }

  // Beneficiary events are logged only once per installation (even if Adjust ignores it if resend)
  if (adjustEventsStorage?.adjustBeneficiaryEventAlreadySent) return

  // COMPLETE_BENEFICIARY event
  const userAge = getAge(user.birthDate)
  Adjust.logEvent(AdjustEvents.COMPLETE_BENEFICIARY)

  if (userAge && userAge < 18) {
    Adjust.logEvent(AdjustEvents.COMPLETE_BENEFICIARY_UNDERAGE)
  }

  if (userAge && userAge >= 18) {
    Adjust.logEvent(AdjustEvents.COMPLETE_BENEFICIARY_18)
  }

  // NEW_BENEFICIARY event
  if (adjustEventsStorage?.alreadySeenAsNotBeneficiary) {
    logNewBeneficiaryEvents(user.creditType, userAge)
  }

  // NEW_BENEFICIARY_WITH_REGISTRATION
  if (adjustEventsStorage?.adjustRegistrationEventAlreadySent)
    Adjust.logEvent(AdjustEvents.NEW_BENEFICIARY_WITH_REGISTRATION)

  // Mark beneficiary event as sent
  const newAdjustEventsStorage: AdjustEventsStorage = {
    ...adjustEventsStorage,
    adjustBeneficiaryEventAlreadySent: true,
  }
  await storage.saveObject('adjust_events', newAdjustEventsStorage)
}

export const useAdjustBeneficiaryEvent = (user?: UserProfile) => {
  const isAdjustReady = useIsAdjustReady()

  useEffect(() => {
    logAdjustBeneficiaryEvent(user)
  }, [user, isAdjustReady])
}
