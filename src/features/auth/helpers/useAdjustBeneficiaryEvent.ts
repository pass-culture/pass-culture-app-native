import { isEqual, isMatch } from 'lodash'
import { useEffect } from 'react'

import { getActivatedCredits } from 'features/auth/helpers/getActivatedCredits'
import {
  getActivationCreditAdjustEvents,
  getBeneficiaryAdjustEvents,
  getSentBeneficiaryEventMarkers,
  getSeenWithoutCreditMarkers,
} from 'features/auth/helpers/getBeneficiaryAdjustEvents'
import { UserProfile } from 'features/share/types'
import { Adjust } from 'libs/adjust/adjust'
import { adjustSelectors, useIsAdjustReady } from 'libs/adjust/store/adjustStore'
import { storage } from 'libs/storage'
import { AdjustEventsStorage } from 'shared/adjust/adjustEvents'
import { isCurrentBeneficiary } from 'shared/user/checkStatusType'
import { getAge } from 'shared/user/getAge'

// Two runs can overlap at a cold start, when the cached profile, the fresh one and isReady change almost at the same
// time: one run at a time, and the last profile received meanwhile is replayed afterwards
let isLogging = false
let userReceivedWhileLogging:
  { user: UserProfile; isFreshProfile: boolean; refetchProfile: () => void } | undefined

// This method is only for tests, to start each test without a run in progress (a run left waiting for the SDK answer
// would skip the profiles of the next test)
export const resetBeneficiaryEventLockForTests = () => {
  isLogging = false
  userReceivedWhileLogging = undefined
  isForgetRequestedWhileLogging = false
}

// Decision 11/12 (PC-44656): an activation made while the Adjust cookies are refused is never counted. The refusal
// forgets the seen without credit markers; a run in progress could write them back, so it forgets them once ended.
let isForgetRequestedWhileLogging = false
export const forgetSeenWithoutCreditMarkers = async () => {
  if (isLogging) {
    isForgetRequestedWhileLogging = true
    return
  }
  const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')
  if (!adjustEventsStorage) return
  const {
    alreadySeenWithoutCredit17: _alreadySeenWithoutCredit17,
    alreadySeenWithoutCredit18: _alreadySeenWithoutCredit18,
    ...otherMarkers
  } = adjustEventsStorage
  if (isEqual(otherMarkers, adjustEventsStorage)) return
  await storage.saveObject('adjust_events', otherMarkers)
}

// isFreshProfile: the profile comes from /me during this session, not from the cache restored at launch.
// refetchProfile: reloads it from /me
export const logAdjustBeneficiaryEvent = (
  user: UserProfile | undefined,
  isFreshProfile: boolean,
  refetchProfile: () => void
) => {
  // The API layer answers {} when the session is lost (safeFetch): without roles, it is no profile
  if (!user?.roles) return
  // The SDK drops the events received before its init: neither send nor mark them as sent, the hook re-runs once ready.
  // The markers choose events, so they are written only with Adjust ready too.
  if (!adjustSelectors.selectIsReady()) return
  if (isLogging) {
    userReceivedWhileLogging = { user, isFreshProfile, refetchProfile }
    return
  }
  isLogging = true

  Adjust.isEnabled(async (isEnabled) => {
    try {
      if (!isEnabled) return
      await logBeneficiaryEvents(user, isFreshProfile, refetchProfile)
    } finally {
      isLogging = false
      if (isForgetRequestedWhileLogging) {
        isForgetRequestedWhileLogging = false
        await forgetSeenWithoutCreditMarkers()
      }
      const next = userReceivedWhileLogging
      userReceivedWhileLogging = undefined
      if (next) logAdjustBeneficiaryEvent(next.user, next.isFreshProfile, next.refetchProfile)
    }
  })
}

const logBeneficiaryEvents = async (
  user: UserProfile,
  isFreshProfile: boolean,
  refetchProfile: () => void
) => {
  const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')
  // The consent may have been refused while waiting: disable() makes isReady false at once
  if (!adjustSelectors.selectIsReady()) return

  const isBeneficiary = isCurrentBeneficiary(user)
  // Beneficiary events are logged only once per installation (even if Adjust ignores it if resend)
  const beneficiaryEvents =
    !isBeneficiary || adjustEventsStorage?.adjustBeneficiaryEventAlreadySent
      ? []
      : getBeneficiaryAdjustEvents({
          creditType: user.creditType,
          age: getAge(user.birthDate),
          isNewBeneficiary: adjustEventsStorage?.alreadySeenAsNotBeneficiary === true,
          hasRegisteredOnThisInstallation:
            adjustEventsStorage?.adjustRegistrationEventAlreadySent === true,
        })
  const activatedCredits = getActivatedCredits(user.roles)
  const activationEvents = isBeneficiary
    ? getActivationCreditAdjustEvents({ ...activatedCredits, adjustEventsStorage })
    : []

  // A cached profile may predate an activation: a seen without credit marker not written yet waits for the fresh
  // profile. The markers only become true, so the profile is reloaded at most once per installation.
  const seenWithoutCreditMarkers = getSeenWithoutCreditMarkers(activatedCredits)
  if (!isFreshProfile && !isMatch(adjustEventsStorage ?? {}, seenWithoutCreditMarkers))
    refetchProfile()

  beneficiaryEvents.forEach((event) => Adjust.logEvent(event))
  activationEvents.forEach((event) => Adjust.logEvent(event))

  // One write for all the markers, so that none overwrites another. The markers only become true.
  const newMarkers: AdjustEventsStorage = {
    // We use alreadySeenAsNotBeneficiary to know if the user has just become a beneficiary,
    // or if it is an existing beneficiary simply changing phones and detected here as a beneficiary
    ...(isBeneficiary ? {} : { alreadySeenAsNotBeneficiary: true }),
    ...getSentBeneficiaryEventMarkers(beneficiaryEvents, activationEvents),
    ...(isFreshProfile ? seenWithoutCreditMarkers : {}),
  }
  const newAdjustEventsStorage: AdjustEventsStorage = { ...adjustEventsStorage, ...newMarkers }
  if (isEqual(newAdjustEventsStorage, adjustEventsStorage)) return
  await storage.saveObject('adjust_events', newAdjustEventsStorage)
}

export const useAdjustBeneficiaryEvent = (
  user: UserProfile | undefined,
  isFreshProfile: boolean,
  refetchProfile: () => void
) => {
  const isAdjustReady = useIsAdjustReady()

  useEffect(() => {
    logAdjustBeneficiaryEvent(user, isFreshProfile, refetchProfile)
  }, [user, isFreshProfile, refetchProfile, isAdjustReady])
}
