import { format } from 'date-fns'
import mockdate from 'mockdate'

import { UserRole } from 'api/gen'
import {
  CURRENT_DATE,
  SEVENTEEN_AGE_DATE,
  EIGHTEEN_AGE_DATE,
  FIFTEEN_AGE_DATE,
} from 'features/auth/fixtures/fixtures'
import { UserCreditType } from 'features/auth/helpers/getCreditType'
import {
  forgetSeenWithoutCreditMarkers,
  logAdjustBeneficiaryEvent,
  useAdjustBeneficiaryEvent,
} from 'features/auth/helpers/useAdjustBeneficiaryEvent'
import { UserProfile } from 'features/share/types'
import { beneficiaryUserV2, exBeneficiaryUserV2, nonBeneficiaryUserV2 } from 'fixtures/user'
import { Adjust } from 'libs/adjust/adjust'
import { adjustActions } from 'libs/adjust/store/adjustStore'
import { storage } from 'libs/storage'
import { AdjustEvents, AdjustEventsStorage } from 'shared/adjust/adjustEvents'
import { act, renderHook, waitFor } from 'tests/utils'

jest.mock('libs/firebase/analytics/analytics')

jest.mock('libs/adjust/adjust')
const AdjustMock = Adjust as jest.Mocked<typeof Adjust>

let callbackPromise: Promise<void> | undefined

type AdjustEventName = keyof typeof AdjustEvents

const BIRTH_DATE_BY_AGE: Partial<Record<number, Date>> = {
  15: FIFTEEN_AGE_DATE,
  17: SEVENTEEN_AGE_DATE,
  18: EIGHTEEN_AGE_DATE,
}

mockdate.set(CURRENT_DATE)

// The credits are read from the roles of the profile, as the API returns them
const ROLES_BY_ACTIVATED_CREDIT: Record<17 | 18 | 'none', UserRole[]> = {
  17: [UserRole.UNDERAGE_BENEFICIARY],
  18: [UserRole.BENEFICIARY],
  none: [UserRole.FREE_BENEFICIARY],
}

const refetchProfile = jest.fn()

describe('useAdjustBeneficiaryEvent', () => {
  beforeEach(async () => {
    await storage.clear('adjust_events')
    // libs/adjust sets it once the SDK can receive events: after the Adjust cookies consent and the SDK init
    adjustActions.setIsReady(true)

    AdjustMock.isEnabled.mockImplementation((callback) => {
      callbackPromise = (callback as (enabled: boolean) => Promise<void>)(true)
    })
  })

  describe('no user', () => {
    it('must do nothing when the user is undefined', async () => {
      logAdjustBeneficiaryEvent(undefined, true, refetchProfile)

      await callbackPromise

      expect(Adjust.logEvent).not.toHaveBeenCalled()

      const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

      expect(adjustEventsStorage).toBeNull()
    })
  })

  describe('not beneficiary user', () => {
    it('must do nothing if Adjust is not initialized when user is not beneficiary', async () => {
      let callbackPromiseToWait
      AdjustMock.isEnabled.mockImplementationOnce((callback) => {
        callbackPromiseToWait = (callback as (enabled: boolean) => Promise<void>)(false)
      })

      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, true, refetchProfile)

      await callbackPromiseToWait

      expect(Adjust.logEvent).not.toHaveBeenCalled()

      const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

      expect(adjustEventsStorage).toBeNull()
    })

    it('should set alreadySeenAsNotBeneficiary to true in storage without reset other stored data when user is not beneficiary', async () => {
      await storage.saveObject('adjust_events', {
        adjustRegistrationEventAlreadySent: true,
      })

      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, true, refetchProfile)

      await callbackPromise

      const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

      expect(adjustEventsStorage?.alreadySeenAsNotBeneficiary).toBe(true)
      expect(adjustEventsStorage?.adjustRegistrationEventAlreadySent).toBe(true)
    })

    it('should not log beneficiary event and not set adjustBeneficiaryEventAlreadySent in storage when user is not beneficiary', async () => {
      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, true, refetchProfile)

      await callbackPromise

      expect(Adjust.logEvent).not.toHaveBeenCalled()

      const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

      expect(adjustEventsStorage?.adjustBeneficiaryEventAlreadySent).toBeUndefined()
    })
  })

  describe('beneficiary user', () => {
    it('must do nothing if Adjust is not initialized when user is beneficiary', async () => {
      let callbackPromiseToWait
      AdjustMock.isEnabled.mockImplementationOnce((callback) => {
        callbackPromiseToWait = (callback as (enabled: boolean) => Promise<void>)(false)
      })

      logAdjustBeneficiaryEvent(beneficiaryUserV2, true, refetchProfile)

      await callbackPromiseToWait

      expect(Adjust.logEvent).not.toHaveBeenCalled()

      const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

      expect(adjustEventsStorage).toBeNull()
    })

    it('should set adjustBeneficiaryEventAlreadySent to true in storage without reset other stored data when user is beneficiary', async () => {
      await storage.saveObject('adjust_events', {
        adjustRegistrationEventAlreadySent: true,
      })

      logAdjustBeneficiaryEvent(beneficiaryUserV2, true, refetchProfile)

      await callbackPromise

      const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

      expect(adjustEventsStorage?.adjustBeneficiaryEventAlreadySent).toBe(true)
      expect(adjustEventsStorage?.adjustRegistrationEventAlreadySent).toBe(true)
    })

    it('should not try to log beneficiary events twice', async () => {
      logAdjustBeneficiaryEvent(beneficiaryUserV2, true, refetchProfile)

      await callbackPromise

      expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.COMPLETE_BENEFICIARY)

      jest.clearAllMocks()

      logAdjustBeneficiaryEvent(beneficiaryUserV2, true, refetchProfile)

      await callbackPromise

      expect(Adjust.logEvent).not.toHaveBeenCalled()
    })

    it.each`
      creditType                       | age          | activatedCredit | storedFlags                                                                        | events
      ${UserCreditType.CREDIT_V3_18}   | ${18}        | ${18}           | ${{}}                                                                              | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_18']}
      ${UserCreditType.CREDIT_V3_FREE} | ${15}        | ${undefined}    | ${{ alreadySeenAsNotBeneficiary: true }}                                           | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_UNDERAGE', 'NEW_BENEFICIARY', 'NEW_FREE_BENEFICIARY', 'NEW_FREE_BENEFICIARY_15']}
      ${UserCreditType.CREDIT_V3_FREE} | ${17}        | ${undefined}    | ${{ alreadySeenAsNotBeneficiary: true, adjustRegistrationEventAlreadySent: true }} | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_UNDERAGE', 'NEW_BENEFICIARY', 'NEW_FREE_BENEFICIARY', 'NEW_BENEFICIARY_WITH_REGISTRATION']}
      ${UserCreditType.CREDIT_V3_FREE} | ${undefined} | ${undefined}    | ${{ alreadySeenAsNotBeneficiary: true }}                                           | ${['COMPLETE_BENEFICIARY', 'NEW_BENEFICIARY', 'NEW_FREE_BENEFICIARY']}
      ${UserCreditType.CREDIT_V3_17}   | ${17}        | ${17}           | ${{ alreadySeenAsNotBeneficiary: true, alreadySeenWithoutCredit17: true }}         | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_UNDERAGE', 'NEW_BENEFICIARY', 'NEW_BENEFICIARY_17', 'ACTIVATION_CREDIT_17']}
      ${UserCreditType.CREDIT_V3_17}   | ${17}        | ${17}           | ${{ adjustBeneficiaryEventAlreadySent: true, alreadySeenWithoutCredit17: true }}   | ${['ACTIVATION_CREDIT_17']}
      ${UserCreditType.CREDIT_V3_17}   | ${17}        | ${17}           | ${{ adjustBeneficiaryEventAlreadySent: true }}                                     | ${[]}
      ${UserCreditType.CREDIT_V3_18}   | ${18}        | ${18}           | ${{ adjustBeneficiaryEventAlreadySent: true, alreadySeenWithoutCredit18: true }}   | ${['ACTIVATION_CREDIT_18']}
    `(
      'should log only $events when beneficiary has $creditType credit, age is $age, activated credit is $activatedCredit and stored flags are $storedFlags',
      async ({
        creditType,
        age,
        activatedCredit,
        storedFlags,
        events,
      }: {
        creditType: UserCreditType
        age?: number
        activatedCredit?: 17 | 18
        storedFlags: AdjustEventsStorage
        events: AdjustEventName[]
      }) => {
        await storage.saveObject('adjust_events', storedFlags)
        const birthDate = age === undefined ? undefined : BIRTH_DATE_BY_AGE[age]

        logAdjustBeneficiaryEvent(
          {
            ...beneficiaryUserV2,
            creditType,
            birthDate: birthDate ? format(birthDate, 'yyyy-MM-dd') : null,
            roles: ROLES_BY_ACTIVATED_CREDIT[activatedCredit ?? 'none'],
          },
          true,
          refetchProfile
        )

        await callbackPromise

        expect(AdjustMock.logEvent.mock.calls).toEqual(events.map((name) => [AdjustEvents[name]]))
      }
    )

    // The roles stay once the credit expires: a former beneficiary is not an activation
    it('should not log the credit 18 activation of a former beneficiary', async () => {
      await storage.saveObject('adjust_events', { alreadySeenWithoutCredit18: true })

      logAdjustBeneficiaryEvent(
        { ...exBeneficiaryUserV2, roles: [UserRole.BENEFICIARY] },
        true,
        refetchProfile
      )

      await callbackPromise

      expect(Adjust.logEvent).not.toHaveBeenCalled()
    })

    // Criterion: a beneficiary of the free credit seen on this phone gets the credit 17 activation once
    it('should log the credit 17 activation once after the free credit and keep the other stored flags', async () => {
      await storage.saveObject('adjust_events', { alreadySeenAsNotBeneficiary: true })
      const freeBeneficiary = {
        ...beneficiaryUserV2,
        creditType: UserCreditType.CREDIT_V3_FREE,
        roles: [UserRole.FREE_BENEFICIARY],
      }
      const credit17Beneficiary = {
        ...beneficiaryUserV2,
        creditType: UserCreditType.CREDIT_V3_17,
        roles: [UserRole.UNDERAGE_BENEFICIARY],
      }

      logAdjustBeneficiaryEvent(freeBeneficiary, true, refetchProfile)
      await callbackPromise
      jest.clearAllMocks()
      logAdjustBeneficiaryEvent(credit17Beneficiary, true, refetchProfile)
      await callbackPromise
      logAdjustBeneficiaryEvent(credit17Beneficiary, true, refetchProfile)
      await callbackPromise

      expect(AdjustMock.logEvent.mock.calls).toEqual([[AdjustEvents.ACTIVATION_CREDIT_17]])
      expect(await storage.readObject<AdjustEventsStorage>('adjust_events')).toEqual({
        alreadySeenAsNotBeneficiary: true,
        adjustBeneficiaryEventAlreadySent: true,
        alreadySeenWithoutCredit17: true,
        alreadySeenWithoutCredit18: true,
        adjustActivationCredit17EventAlreadySent: true,
      })
    })

    // Criterion: the credit 15-17 moved by the backend to a GRANT_17_18 deposit at 17 is not an activation
    it('should not log the credit 17 activation when the backend moves a pre-reform credit to the credit 17', async () => {
      const preReformUnderageBeneficiary = {
        ...beneficiaryUserV2,
        creditType: UserCreditType.CREDIT_V2_15_17,
        roles: [UserRole.UNDERAGE_BENEFICIARY],
      }

      logAdjustBeneficiaryEvent(preReformUnderageBeneficiary, true, refetchProfile)
      await callbackPromise
      jest.clearAllMocks()
      logAdjustBeneficiaryEvent(
        {
          ...preReformUnderageBeneficiary,
          creditType: UserCreditType.CREDIT_V3_17,
        },
        true,
        refetchProfile
      )
      await callbackPromise

      expect(Adjust.logEvent).not.toHaveBeenCalled()
    })

    // Decision 11/12: a pre-reform credit 15-17 activated by a young person seen without credit is an activation,
    // sent when it is activated, and the later move to the credit 17 sends nothing more
    it('should log the credit 17 activation when a young person seen without credit activates a pre-reform credit', async () => {
      const preReformUnderageBeneficiary = {
        ...beneficiaryUserV2,
        creditType: UserCreditType.CREDIT_V2_15_17,
        roles: [UserRole.UNDERAGE_BENEFICIARY],
      }

      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, true, refetchProfile)
      await callbackPromise
      logAdjustBeneficiaryEvent(preReformUnderageBeneficiary, true, refetchProfile)
      await callbackPromise

      expect(AdjustMock.logEvent.mock.calls).toContainEqual([AdjustEvents.ACTIVATION_CREDIT_17])

      jest.clearAllMocks()
      logAdjustBeneficiaryEvent(
        {
          ...preReformUnderageBeneficiary,
          creditType: UserCreditType.CREDIT_V3_17,
        },
        true,
        refetchProfile
      )
      await callbackPromise

      expect(Adjust.logEvent).not.toHaveBeenCalled()
    })
  })

  describe('not beneficiary user seen without credit', () => {
    it('should mark the credits 17 and 18 as seen without activation', async () => {
      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, true, refetchProfile)

      await callbackPromise

      expect(await storage.readObject<AdjustEventsStorage>('adjust_events')).toEqual({
        alreadySeenAsNotBeneficiary: true,
        alreadySeenWithoutCredit17: true,
        alreadySeenWithoutCredit18: true,
      })
    })

    // Decision 11/12: a profile restored from the cache at launch may predate an activation, it is not an observation
    it('should not mark the credits as seen without activation from a cached profile', async () => {
      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, false, refetchProfile)

      await callbackPromise

      expect(await storage.readObject<AdjustEventsStorage>('adjust_events')).toEqual({
        alreadySeenAsNotBeneficiary: true,
      })
    })

    // The markers only become true: the profile is reloaded once per installation, to write them with a fresh profile
    it('should reload the profile once when a cached profile would write a seen without credit marker', async () => {
      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, false, refetchProfile)

      await callbackPromise

      expect(refetchProfile).toHaveBeenCalledTimes(1)
    })

    it('should write the seen without credit markers once the fresh profile is received', async () => {
      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, false, refetchProfile)
      await callbackPromise
      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, true, refetchProfile)
      await callbackPromise

      expect(await storage.readObject<AdjustEventsStorage>('adjust_events')).toEqual({
        alreadySeenAsNotBeneficiary: true,
        alreadySeenWithoutCredit17: true,
        alreadySeenWithoutCredit18: true,
      })
    })

    it('should not reload a cached profile when its seen without credit markers are already written', async () => {
      await storage.saveObject('adjust_events', {
        alreadySeenAsNotBeneficiary: true,
        alreadySeenWithoutCredit17: true,
        alreadySeenWithoutCredit18: true,
      })

      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, false, refetchProfile)
      await callbackPromise

      expect(refetchProfile).not.toHaveBeenCalled()
    })

    it.each([{ alreadySeenWithoutCredit17: true }, { alreadySeenWithoutCredit18: true }])(
      'should reload a cached profile when a seen without credit marker is missing',
      async (markers) => {
        await storage.saveObject('adjust_events', markers)

        logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, false, refetchProfile)
        await callbackPromise

        expect(refetchProfile).toHaveBeenCalledTimes(1)
      }
    )

    it('should not reload a fresh profile', async () => {
      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, true, refetchProfile)
      await callbackPromise

      expect(refetchProfile).not.toHaveBeenCalled()
    })

    it('should reload the cached profile of a credit 17 beneficiary, who has the credit 18 marker to write', async () => {
      logAdjustBeneficiaryEvent(
        { ...beneficiaryUserV2, roles: [UserRole.UNDERAGE_BENEFICIARY] },
        false,
        refetchProfile
      )
      await callbackPromise

      expect(refetchProfile).toHaveBeenCalledTimes(1)
    })

    it('should not reload the cached profile of a credit 18 beneficiary, who has no marker to write', async () => {
      logAdjustBeneficiaryEvent(beneficiaryUserV2, false, refetchProfile)
      await callbackPromise

      expect(refetchProfile).not.toHaveBeenCalled()
    })

    it('should not log the credit 18 activation when the profile without credit came from the cache', async () => {
      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, false, refetchProfile)
      await callbackPromise
      logAdjustBeneficiaryEvent(beneficiaryUserV2, true, refetchProfile)
      await callbackPromise

      expect(AdjustMock.logEvent.mock.calls).not.toContainEqual([AdjustEvents.ACTIVATION_CREDIT_18])
    })
  })

  // The SDK drops the events received before its init: sent and marked as sent, they would never be sent again
  describe('while Adjust is not ready', () => {
    beforeEach(() => {
      adjustActions.setIsReady(false)
    })

    it('should neither log nor mark the beneficiary events', async () => {
      logAdjustBeneficiaryEvent(beneficiaryUserV2, true, refetchProfile)

      await callbackPromise

      expect(Adjust.logEvent).not.toHaveBeenCalled()
      expect(await storage.readObject('adjust_events')).toBeNull()
    })

    // The markers choose events (NEW_BENEFICIARY*): written without Adjust, they would be tracking data without consent
    it('should not mark a not beneficiary user', async () => {
      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, true, refetchProfile)

      await callbackPromise

      expect(await storage.readObject('adjust_events')).toBeNull()
    })

    // Criterion: a new beneficiary whose profile is loaded before Adjust is ready gets their events once
    it('should log the new beneficiary events once when Adjust becomes ready', async () => {
      await storage.saveObject('adjust_events', { alreadySeenAsNotBeneficiary: true })
      const { rerender } = renderHook(
        (user: UserProfile) => useAdjustBeneficiaryEvent(user, true, refetchProfile),
        {
          initialProps: beneficiaryUserV2,
        }
      )
      await act(async () => {
        await callbackPromise
      })

      expect(Adjust.logEvent).not.toHaveBeenCalled()

      act(() => adjustActions.setIsReady(true))
      await act(async () => {
        await callbackPromise
      })

      expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY)

      rerender({ ...beneficiaryUserV2 })
      await act(async () => {
        await callbackPromise
      })

      const loggedEvents = AdjustMock.logEvent.mock.calls.map(([event]) => event)

      expect(loggedEvents.filter((event) => event === AdjustEvents.NEW_BENEFICIARY)).toHaveLength(1)
      expect(
        loggedEvents.filter((event) => event === AdjustEvents.COMPLETE_BENEFICIARY)
      ).toHaveLength(1)
    })

    it('should log the beneficiary events once Adjust becomes ready', async () => {
      renderHook((user: UserProfile) => useAdjustBeneficiaryEvent(user, true, refetchProfile), {
        initialProps: beneficiaryUserV2,
      })
      await act(async () => {
        await callbackPromise
      })

      expect(Adjust.logEvent).not.toHaveBeenCalled()

      act(() => adjustActions.setIsReady(true))

      await waitFor(() =>
        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.COMPLETE_BENEFICIARY)
      )
    })
  })

  // At a cold start, the cached profile and isReady change almost at the same time
  it('should log the beneficiary events only once when two runs overlap', async () => {
    const callbackPromises: Promise<void>[] = []
    const answerIsEnabled = (callback: (enabled: boolean) => void) => {
      callbackPromises.push((callback as (enabled: boolean) => Promise<void>)(true))
    }
    AdjustMock.isEnabled
      .mockImplementationOnce(answerIsEnabled)
      .mockImplementationOnce(answerIsEnabled)

    logAdjustBeneficiaryEvent(beneficiaryUserV2, true, refetchProfile)
    logAdjustBeneficiaryEvent(beneficiaryUserV2, true, refetchProfile)
    await Promise.all(callbackPromises)

    expect(
      AdjustMock.logEvent.mock.calls.filter(
        ([event]) => event === AdjustEvents.COMPLETE_BENEFICIARY
      )
    ).toHaveLength(1)
  })

  // At a cold start, the cached profile (not beneficiary yet) then the fresh one (beneficiary) can arrive during a run
  it('should log the beneficiary events of a profile received while a run is in progress', async () => {
    const pendingIsEnabledCallbacks: ((enabled: boolean) => Promise<void>)[] = []
    const keepIsEnabledPending = (callback: (enabled: boolean) => void) => {
      pendingIsEnabledCallbacks.push(callback as (enabled: boolean) => Promise<void>)
    }
    AdjustMock.isEnabled
      .mockImplementationOnce(keepIsEnabledPending)
      .mockImplementationOnce(keepIsEnabledPending)

    logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, true, refetchProfile)
    logAdjustBeneficiaryEvent(beneficiaryUserV2, true, refetchProfile)
    while (pendingIsEnabledCallbacks.length > 0) {
      await pendingIsEnabledCallbacks.shift()?.(true)
    }

    expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.COMPLETE_BENEFICIARY)
  })

  // The consent can be refused while the SDK answers isEnabled: disable() makes isReady false at once
  it('should neither log nor mark the beneficiary events when Adjust stops being ready during the run', async () => {
    let answerIsEnabled: ((enabled: boolean) => Promise<void>) | undefined
    AdjustMock.isEnabled.mockImplementationOnce((callback) => {
      answerIsEnabled = callback as (enabled: boolean) => Promise<void>
    })

    logAdjustBeneficiaryEvent(beneficiaryUserV2, true, refetchProfile)
    adjustActions.setIsReady(false)
    await answerIsEnabled?.(true)

    expect(Adjust.logEvent).not.toHaveBeenCalled()
    expect(await storage.readObject('adjust_events')).toBeNull()
  })

  // Decision 11/12: an activation made while the cookies are refused is never counted
  describe('cookies refused', () => {
    it('should forget the seen without credit markers and keep the others', async () => {
      await storage.saveObject('adjust_events', {
        alreadySeenAsNotBeneficiary: true,
        alreadySeenWithoutCredit17: true,
        alreadySeenWithoutCredit18: true,
        adjustBeneficiaryEventAlreadySent: true,
      })

      await forgetSeenWithoutCreditMarkers()

      expect(await storage.readObject<AdjustEventsStorage>('adjust_events')).toEqual({
        alreadySeenAsNotBeneficiary: true,
        adjustBeneficiaryEventAlreadySent: true,
      })
    })

    it('should forget them after a run in progress, which would write them back', async () => {
      let answerIsEnabled: ((enabled: boolean) => Promise<void>) | undefined
      AdjustMock.isEnabled.mockImplementationOnce((callback) => {
        answerIsEnabled = callback as (enabled: boolean) => Promise<void>
      })
      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2, true, refetchProfile)

      await forgetSeenWithoutCreditMarkers()
      await answerIsEnabled?.(true)

      expect(await storage.readObject<AdjustEventsStorage>('adjust_events')).toEqual({
        alreadySeenAsNotBeneficiary: true,
      })
    })
  })
})
