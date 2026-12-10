import { format } from 'date-fns'
import mockdate from 'mockdate'

import {
  CURRENT_DATE,
  SEVENTEEN_AGE_DATE,
  EIGHTEEN_AGE_DATE,
  FIFTEEN_AGE_DATE,
} from 'features/auth/fixtures/fixtures'
import { UserCreditType } from 'features/auth/helpers/getCreditType'
import {
  logAdjustBeneficiaryEvent,
  useAdjustBeneficiaryEvent,
} from 'features/auth/helpers/useAdjustBeneficiaryEvent'
import { beneficiaryUserV2, nonBeneficiaryUserV2 } from 'fixtures/user'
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
      logAdjustBeneficiaryEvent(undefined)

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

      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2)

      await callbackPromiseToWait

      expect(Adjust.logEvent).not.toHaveBeenCalled()

      const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

      expect(adjustEventsStorage).toBeNull()
    })

    it('should set alreadySeenAsNotBeneficiary to true in storage without reset other stored data when user is not beneficiary', async () => {
      await storage.saveObject('adjust_events', {
        adjustRegistrationEventAlreadySent: true,
      })

      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2)

      await callbackPromise

      const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

      expect(adjustEventsStorage?.alreadySeenAsNotBeneficiary).toBe(true)
      expect(adjustEventsStorage?.adjustRegistrationEventAlreadySent).toBe(true)
    })

    it('should not log beneficiary event and not set adjustBeneficiaryEventAlreadySent in storage when user is not beneficiary', async () => {
      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2)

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

      logAdjustBeneficiaryEvent(beneficiaryUserV2)

      await callbackPromiseToWait

      expect(Adjust.logEvent).not.toHaveBeenCalled()

      const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

      expect(adjustEventsStorage).toBeNull()
    })

    it('should set adjustBeneficiaryEventAlreadySent to true in storage without reset other stored data when user is beneficiary', async () => {
      await storage.saveObject('adjust_events', {
        adjustRegistrationEventAlreadySent: true,
      })

      logAdjustBeneficiaryEvent(beneficiaryUserV2)

      await callbackPromise

      const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

      expect(adjustEventsStorage?.adjustBeneficiaryEventAlreadySent).toBe(true)
      expect(adjustEventsStorage?.adjustRegistrationEventAlreadySent).toBe(true)
    })

    it('should not try to log beneficiary events twice', async () => {
      logAdjustBeneficiaryEvent(beneficiaryUserV2)

      await callbackPromise

      expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.COMPLETE_BENEFICIARY)

      jest.clearAllMocks()

      logAdjustBeneficiaryEvent(beneficiaryUserV2)

      await callbackPromise

      expect(Adjust.logEvent).not.toHaveBeenCalled()
    })

    it.each`
      creditType                       | age          | storedFlags                                                                        | events
      ${UserCreditType.CREDIT_V3_18}   | ${18}        | ${{}}                                                                              | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_18']}
      ${UserCreditType.CREDIT_V3_FREE} | ${15}        | ${{ alreadySeenAsNotBeneficiary: true }}                                           | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_UNDERAGE', 'NEW_BENEFICIARY', 'NEW_FREE_BENEFICIARY', 'NEW_FREE_BENEFICIARY_15']}
      ${UserCreditType.CREDIT_V3_FREE} | ${17}        | ${{ alreadySeenAsNotBeneficiary: true, adjustRegistrationEventAlreadySent: true }} | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_UNDERAGE', 'NEW_BENEFICIARY', 'NEW_FREE_BENEFICIARY', 'NEW_BENEFICIARY_WITH_REGISTRATION']}
      ${UserCreditType.CREDIT_V3_FREE} | ${undefined} | ${{ alreadySeenAsNotBeneficiary: true }}                                           | ${['COMPLETE_BENEFICIARY', 'NEW_BENEFICIARY', 'NEW_FREE_BENEFICIARY']}
    `(
      'should log only $events when beneficiary has $creditType credit, age is $age and stored flags are $storedFlags',
      async ({
        creditType,
        age,
        storedFlags,
        events,
      }: {
        creditType: UserCreditType
        age?: number
        storedFlags: AdjustEventsStorage
        events: AdjustEventName[]
      }) => {
        await storage.saveObject('adjust_events', storedFlags)
        const birthDate = age === undefined ? undefined : BIRTH_DATE_BY_AGE[age]

        logAdjustBeneficiaryEvent({
          ...beneficiaryUserV2,
          creditType,
          birthDate: birthDate ? format(birthDate, 'yyyy-MM-dd') : null,
        })

        await callbackPromise

        expect(AdjustMock.logEvent.mock.calls).toEqual(events.map((name) => [AdjustEvents[name]]))
      }
    )
  })

  // The SDK drops the events received before its init: sent and marked as sent, they would never be sent again
  describe('while Adjust is not ready', () => {
    beforeEach(() => {
      adjustActions.setIsReady(false)
    })

    it('should neither log nor mark the beneficiary events', async () => {
      logAdjustBeneficiaryEvent(beneficiaryUserV2)

      await callbackPromise

      expect(Adjust.logEvent).not.toHaveBeenCalled()
      expect(await storage.readObject('adjust_events')).toBeNull()
    })

    // The markers choose events (NEW_BENEFICIARY*): written without Adjust, they would be tracking data without consent
    it('should not mark a not beneficiary user', async () => {
      logAdjustBeneficiaryEvent(nonBeneficiaryUserV2)

      await callbackPromise

      expect(await storage.readObject('adjust_events')).toBeNull()
    })

    // Criterion: a new beneficiary whose profile is loaded before Adjust is ready gets their events once
    it('should log the new beneficiary events once when Adjust becomes ready', async () => {
      await storage.saveObject('adjust_events', { alreadySeenAsNotBeneficiary: true })
      const { rerender } = renderHook(useAdjustBeneficiaryEvent, {
        initialProps: beneficiaryUserV2,
      })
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
      renderHook(useAdjustBeneficiaryEvent, { initialProps: beneficiaryUserV2 })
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

    logAdjustBeneficiaryEvent(beneficiaryUserV2)
    logAdjustBeneficiaryEvent(beneficiaryUserV2)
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

    logAdjustBeneficiaryEvent(nonBeneficiaryUserV2)
    logAdjustBeneficiaryEvent(beneficiaryUserV2)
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

    logAdjustBeneficiaryEvent(beneficiaryUserV2)
    adjustActions.setIsReady(false)
    await answerIsEnabled?.(true)

    expect(Adjust.logEvent).not.toHaveBeenCalled()
    expect(await storage.readObject('adjust_events')).toBeNull()
  })
})
