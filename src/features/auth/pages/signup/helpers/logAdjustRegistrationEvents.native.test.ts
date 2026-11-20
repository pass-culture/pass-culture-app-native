import { logAdjustRegistrationEvents } from 'features/auth/pages/signup/helpers/logAdjustRegistrationEvents'
import { ConsentState, CookieNameEnum } from 'features/cookies/enums'
import { useCookiesConsentStore } from 'features/cookies/store/cookiesConsentStore'
import { Adjust } from 'libs/adjust/adjust'
import { adjustActions } from 'libs/adjust/store/adjustStore'
import { storage } from 'libs/storage'
import { AdjustEvents, AdjustEventsStorage } from 'shared/adjust/adjustEvents'

jest.mock('libs/adjust/adjust')
const AdjustMock = Adjust as jest.Mocked<typeof Adjust>

let callbackPromise: Promise<void> | undefined

describe('logAdjustRegistrationEvents', () => {
  beforeEach(async () => {
    await storage.clear('adjust_events')
    // libs/adjust sets it once the SDK can receive events: after the Adjust cookies consent and the SDK init
    adjustActions.setIsReady(true)

    AdjustMock.isEnabled.mockImplementation((callback) => {
      callbackPromise = (callback as (enabled: boolean) => Promise<void>)(true)
    })
  })

  it('must do nothing if Adjust is not initialized', async () => {
    let callbackPromiseToWait
    AdjustMock.isEnabled.mockImplementationOnce((callback) => {
      callbackPromiseToWait = (callback as (enabled: boolean) => Promise<void>)(false)
    })

    logAdjustRegistrationEvents()

    await callbackPromiseToWait

    expect(Adjust.logEvent).not.toHaveBeenCalled()

    const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

    expect(adjustEventsStorage).toBeNull()
  })

  it('should only log REGISTRATION event when user age is not provided', async () => {
    logAdjustRegistrationEvents()

    await callbackPromise

    expect(Adjust.logEvent).toHaveBeenCalledTimes(1)
    expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.REGISTRATION)
  })

  it.each`
    age   | event
    ${15} | ${AdjustEvents.REGISTRATION_15}
    ${16} | ${AdjustEvents.REGISTRATION_16}
    ${17} | ${AdjustEvents.REGISTRATION_17}
  `(
    'should only log UNDERAGE_REGISTRATION, REGISTRATION and REGISTRATION_1518 and REGISTRATION_%i events when user age is %i',
    async ({ age, event }) => {
      logAdjustRegistrationEvents(age)

      await callbackPromise

      expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.REGISTRATION)
      expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.UNDERAGE_REGISTRATION)
      expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.REGISTRATION_1518)
      expect(Adjust.logEvent).toHaveBeenCalledWith(event)
      expect(Adjust.logEvent).toHaveBeenCalledTimes(4)
    }
  )

  it('should only log REGISTRATION_18, REGISTRATION_1518 and REGISTRATION event when user age is 18', async () => {
    logAdjustRegistrationEvents(18)

    await callbackPromise

    expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.REGISTRATION)
    expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.REGISTRATION_1518)
    expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.REGISTRATION_18)
    expect(Adjust.logEvent).toHaveBeenCalledTimes(3)
  })

  it('should only log REGISTRATION event when user age is more than 18', async () => {
    logAdjustRegistrationEvents(19)

    await callbackPromise

    expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.REGISTRATION)
    expect(Adjust.logEvent).toHaveBeenCalledTimes(1)
  })

  it('should set adjustRegistrationEventAlreadySent to true in storage without reset other stored data', async () => {
    await storage.saveObject('adjust_events', {
      adjustBeneficiaryEventAlreadySent: true,
    })

    logAdjustRegistrationEvents()

    await callbackPromise

    const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

    expect(adjustEventsStorage?.adjustBeneficiaryEventAlreadySent).toBe(true)
    expect(adjustEventsStorage?.adjustRegistrationEventAlreadySent).toBe(true)
  })

  // The consent can be refused while the SDK answers isEnabled: disable() makes isReady false at once
  it('should neither log nor mark the registration events when Adjust stops being ready during the run', async () => {
    let answerIsEnabled: ((enabled: boolean) => Promise<void>) | undefined
    AdjustMock.isEnabled.mockImplementationOnce((callback) => {
      answerIsEnabled = callback as (enabled: boolean) => Promise<void>
    })

    logAdjustRegistrationEvents(18)
    adjustActions.setIsReady(false)
    await answerIsEnabled?.(true)

    expect(Adjust.logEvent).not.toHaveBeenCalled()
    expect(await storage.readObject('adjust_events')).toBeNull()
  })

  // The SDK drops the events received before its init
  describe('while Adjust is not ready', () => {
    const setAdjustCookiesChoice = (accepted: CookieNameEnum[]) =>
      useCookiesConsentStore.getState().setCookiesConsentState({
        state: ConsentState.HAS_CONSENT,
        value: { mandatory: [], accepted, refused: [] },
      })

    beforeEach(() => {
      adjustActions.setIsReady(false)
    })

    // The registrations still waiting for Adjust stay in memory: send them now rather than during the next test
    afterEach(async () => {
      adjustActions.setIsReady(true)
      await callbackPromise
    })

    it('should neither log nor mark the registration events', async () => {
      setAdjustCookiesChoice([CookieNameEnum.ADJUST])

      logAdjustRegistrationEvents(18)
      await callbackPromise

      expect(Adjust.logEvent).not.toHaveBeenCalled()
      expect(await storage.readObject('adjust_events')).toBeNull()
    })

    it('should log the registration events once Adjust becomes ready when the Adjust cookies are accepted', async () => {
      setAdjustCookiesChoice([CookieNameEnum.ADJUST])
      logAdjustRegistrationEvents(18)
      await callbackPromise

      expect(Adjust.logEvent).not.toHaveBeenCalled()

      adjustActions.setIsReady(true)
      await callbackPromise

      expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.REGISTRATION)
      expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.REGISTRATION_18)

      const adjustEventsStorage = await storage.readObject<AdjustEventsStorage>('adjust_events')

      expect(adjustEventsStorage?.adjustRegistrationEventAlreadySent).toBe(true)
    })

    it('should log the registration events only once when Adjust becomes ready several times', async () => {
      setAdjustCookiesChoice([CookieNameEnum.ADJUST])
      logAdjustRegistrationEvents()

      adjustActions.setIsReady(true)
      await callbackPromise
      adjustActions.setIsReady(false)
      adjustActions.setIsReady(true)
      await callbackPromise

      expect(Adjust.logEvent).toHaveBeenCalledTimes(1)
    })

    it('should not log the registration events when the Adjust cookies are not accepted', async () => {
      setAdjustCookiesChoice([CookieNameEnum.GOOGLE_ANALYTICS])
      logAdjustRegistrationEvents()

      adjustActions.setIsReady(true)
      await callbackPromise

      expect(Adjust.logEvent).not.toHaveBeenCalled()
    })
  })
})
