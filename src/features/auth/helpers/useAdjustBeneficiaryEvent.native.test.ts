import { format } from 'date-fns'
import mockdate from 'mockdate'

import { CURRENT_DATE, SIXTEEN_AGE_DATE, EIGHTEEN_AGE_DATE } from 'features/auth/fixtures/fixtures'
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

    describe('COMPLETE_BENEFICIARY event', () => {
      it('should only log COMPLETE_BENEFICIARY and COMPLETE_BENEFICIARY_UNDERAGE event when user is beneficiary and is underage', async () => {
        logAdjustBeneficiaryEvent({
          ...beneficiaryUserV2,
          birthDate: format(SIXTEEN_AGE_DATE, 'yyyy-MM-dd'),
        })

        await callbackPromise

        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.COMPLETE_BENEFICIARY)
        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.COMPLETE_BENEFICIARY_UNDERAGE)
        expect(Adjust.logEvent).not.toHaveBeenCalledWith(AdjustEvents.COMPLETE_BENEFICIARY_18)
      })

      it('should only log COMPLETE_BENEFICIARY and COMPLETE_BENEFICIARY_18 event when user is beneficiary and is 18 or older', async () => {
        logAdjustBeneficiaryEvent({
          ...beneficiaryUserV2,
          birthDate: format(EIGHTEEN_AGE_DATE, 'yyyy-MM-dd'),
        })

        await callbackPromise

        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.COMPLETE_BENEFICIARY)
        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.COMPLETE_BENEFICIARY_18)
        expect(Adjust.logEvent).not.toHaveBeenCalledWith(AdjustEvents.COMPLETE_BENEFICIARY_UNDERAGE)
      })
    })

    describe('NEW_BENEFICIARY_WITH_REGISTRATION event', () => {
      it('should not log NEW_BENEFICIARY_WITH_REGISTRATION event when not adjustRegistrationEventAlreadySent', async () => {
        logAdjustBeneficiaryEvent(beneficiaryUserV2)

        await callbackPromise

        expect(Adjust.logEvent).not.toHaveBeenCalledWith(
          AdjustEvents.NEW_BENEFICIARY_WITH_REGISTRATION
        )
      })

      it('should log NEW_BENEFICIARY_WITH_REGISTRATION event when adjustRegistrationEventAlreadySent', async () => {
        await storage.saveObject('adjust_events', {
          adjustRegistrationEventAlreadySent: true,
        })

        logAdjustBeneficiaryEvent(beneficiaryUserV2)

        await callbackPromise

        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY_WITH_REGISTRATION)
      })
    })

    describe('NEW_BENEFICIARY event', () => {
      it('should not log NEW_BENEFICIARY event if user is not new beneficiary', async () => {
        logAdjustBeneficiaryEvent(beneficiaryUserV2)

        await callbackPromise

        expect(Adjust.logEvent).not.toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY)
      })

      it('should only log NEW_BENEFICIARY and NEW_FREE_BENEFICIARY event when user is new beneficiary with free credit', async () => {
        await storage.saveObject('adjust_events', {
          alreadySeenAsNotBeneficiary: true,
        })

        logAdjustBeneficiaryEvent({
          ...beneficiaryUserV2,
          creditType: UserCreditType.CREDIT_V3_FREE,
        })

        await callbackPromise

        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY)
        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.NEW_FREE_BENEFICIARY)
        expect(Adjust.logEvent).not.toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY_17)
        expect(Adjust.logEvent).not.toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY_18)
      })

      it('should only log NEW_BENEFICIARY and NEW_BENEFICIARY_17 event when user is new beneficiary with credit v3 17', async () => {
        await storage.saveObject('adjust_events', {
          alreadySeenAsNotBeneficiary: true,
        })

        logAdjustBeneficiaryEvent({
          ...beneficiaryUserV2,
          creditType: UserCreditType.CREDIT_V3_17,
        })

        await callbackPromise

        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY)
        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY_17)
        expect(Adjust.logEvent).not.toHaveBeenCalledWith(AdjustEvents.NEW_FREE_BENEFICIARY)
        expect(Adjust.logEvent).not.toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY_18)
      })

      it('should only log NEW_BENEFICIARY and NEW_BENEFICIARY_18 event when user is new beneficiary with credit v3 18', async () => {
        await storage.saveObject('adjust_events', {
          alreadySeenAsNotBeneficiary: true,
        })

        logAdjustBeneficiaryEvent({
          ...beneficiaryUserV2,
          creditType: UserCreditType.CREDIT_V3_18,
        })

        await callbackPromise

        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY)
        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY_18)
        expect(Adjust.logEvent).not.toHaveBeenCalledWith(AdjustEvents.NEW_FREE_BENEFICIARY)
        expect(Adjust.logEvent).not.toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY_17)
      })

      it('should only log NEW_BENEFICIARY and NEW_BENEFICIARY_18 event when user is new beneficiary with credit v2 18', async () => {
        await storage.saveObject('adjust_events', {
          alreadySeenAsNotBeneficiary: true,
        })

        logAdjustBeneficiaryEvent({
          ...beneficiaryUserV2,
          creditType: UserCreditType.CREDIT_V2_18,
        })

        await callbackPromise

        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY)
        expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY_18)
        expect(Adjust.logEvent).not.toHaveBeenCalledWith(AdjustEvents.NEW_FREE_BENEFICIARY)
        expect(Adjust.logEvent).not.toHaveBeenCalledWith(AdjustEvents.NEW_BENEFICIARY_17)
      })
    })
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
