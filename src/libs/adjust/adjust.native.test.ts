import {
  Adjust as AdjustMock,
  AdjustConfig as AdjustConfigMock,
  addGranularOptionMock,
  disableDeferredDeeplinkOpeningMock,
} from '__mocks__/react-native-adjust'
import { Adjust, resetHasAlreadyBeenInitializedForTests } from 'libs/adjust/adjust'
import { adjustSelectors, onceAdjustReady } from 'libs/adjust/store/adjustStore'
import { analytics } from 'libs/analytics/provider'
import { env } from 'libs/environment/env'

jest.useFakeTimers()

describe('Adjust', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetHasAlreadyBeenInitializedForTests()
    // Before init, the SDK answers with the state saved on disk: enabled when nothing was saved
    AdjustMock.isEnabled.mockImplementation((callback) => {
      callback(true)
    })
  })

  describe('disable', () => {
    it('Remove consent and disable sdk if sdk was enabled', async () => {
      AdjustMock.isEnabled.mockImplementationOnce((callback) => {
        callback(true)
      })

      Adjust.disable()

      expect(AdjustMock.trackMeasurementConsent).toHaveBeenCalledWith(false)
      expect(AdjustMock.trackThirdPartySharing).toHaveBeenCalledWith({
        addGranularOption: addGranularOptionMock,
        isEnabled: false,
      })
      expect(AdjustMock.disable).not.toHaveBeenCalled()

      jest.advanceTimersByTime(1000)

      expect(AdjustMock.disable).toHaveBeenCalledTimes(1)
    })
  })

  describe('initOrEnable', () => {
    it('Adjust sdk is init if it has not yet been init', async () => {
      Adjust.initOrEnable()

      expect(AdjustMock.initSdk).toHaveBeenCalledTimes(1)
    })

    it('enables the sdk at each call but inits it only once', async () => {
      Adjust.initOrEnable()
      Adjust.initOrEnable()

      expect(AdjustMock.initSdk).toHaveBeenCalledTimes(1)
      expect(AdjustMock.enable).toHaveBeenCalledTimes(2)
    })

    it('inits the sdk in the production environment only in production', () => {
      const testingEnvironment = env.ENV
      env.ENV = 'production'
      Adjust.initOrEnable(true)
      resetHasAlreadyBeenInitializedForTests()
      env.ENV = testingEnvironment
      Adjust.initOrEnable(true)

      expect(AdjustConfigMock.mock.calls.map(([, environment]) => environment)).toEqual([
        'production',
        'sandbox',
      ])
    })

    it('Try to ask for ATT consent when Adjust sdk is init', async () => {
      Adjust.initOrEnable()

      expect(AdjustMock.getAppTrackingAuthorizationStatus).toHaveBeenCalledTimes(1)
    })

    it('Deferred deep link opening is disabled before Adjust sdk is init', async () => {
      Adjust.initOrEnable()

      expect(disableDeferredDeeplinkOpeningMock).toHaveBeenCalledTimes(1)
      expect(disableDeferredDeeplinkOpeningMock.mock.invocationCallOrder[0]).toBeLessThan(
        AdjustMock.initSdk.mock.invocationCallOrder[0] ?? 0
      )
    })

    it('log a campaign tracker enabled event when Adjust sdk is init', async () => {
      Adjust.initOrEnable()

      expect(analytics.logCampaignTrackerEnabled).toHaveBeenCalledTimes(1)
    })

    it('Third party sharing enabled when init or enable Adjust sdk', async () => {
      Adjust.initOrEnable()

      expect(AdjustMock.trackThirdPartySharing).toHaveBeenCalledWith({
        addGranularOption: addGranularOptionMock,
        isEnabled: true,
      })
    })

    it('trackMeasurementConsent is called when init or enable Adjust sdk because of consents change', async () => {
      Adjust.initOrEnable(true)

      expect(AdjustMock.trackMeasurementConsent).toHaveBeenCalledWith(true)
    })

    it('trackMeasurementConsent is not called when init or enable Adjust sdk following the launch of the app', async () => {
      Adjust.initOrEnable(false)

      expect(AdjustMock.trackMeasurementConsent).toHaveBeenCalledTimes(0)
    })
  })

  // A measurement consent sent before the install session makes the Adjust server create a device record and a
  // "Measurement Consent Updated Before Install" link:
  // https://help.adjust.com/en/article/how-data-retention-settings-work#consent-updated-before-adjust-measures-an-install
  describe('when the user accepts Adjust cookies for the first time', () => {
    it('tracks the measurement consent after init', () => {
      Adjust.initOrEnable(true)

      expect(AdjustMock.trackMeasurementConsent).toHaveBeenCalledWith(true)
      expect(AdjustMock.trackMeasurementConsent.mock.invocationCallOrder[0]).toBeGreaterThan(
        AdjustMock.initSdk.mock.invocationCallOrder[0] ?? Infinity
      )
    })

    it('waits for the state saved on disk before init', () => {
      AdjustMock.isEnabled.mockImplementationOnce(() => undefined)

      Adjust.initOrEnable(true)

      expect(AdjustMock.initSdk).not.toHaveBeenCalled()
      expect(AdjustMock.trackMeasurementConsent).not.toHaveBeenCalled()
    })
  })

  // The native SDK remembers a disable() called before initSdk and applies it at init, then saves
  // the disabled state on disk: the SDK stays disabled at the next launches unless enable() is called.
  describe('when Adjust cookies were refused then accepted', () => {
    it('enables the sdk before init when the user accepts after a refusal in the same launch', () => {
      Adjust.disable()
      jest.advanceTimersByTime(1000)

      Adjust.initOrEnable(true)

      expect(AdjustMock.enable).toHaveBeenCalledTimes(1)
      expect(AdjustMock.enable.mock.invocationCallOrder[0]).toBeLessThan(
        AdjustMock.initSdk.mock.invocationCallOrder[0] ?? 0
      )
    })

    it('enables the sdk before init at launch when the consent is accepted', () => {
      Adjust.initOrEnable(false)

      expect(AdjustMock.enable).toHaveBeenCalledTimes(1)
      expect(AdjustMock.enable.mock.invocationCallOrder[0]).toBeLessThan(
        AdjustMock.initSdk.mock.invocationCallOrder[0] ?? 0
      )
    })

    // The SDK replays the consents saved before init, then sends the session: the server rejects the session
    // ("measurement consent required") if the refusal saved at launch is not followed by the acceptance before init.
    it('tracks the measurement consent before init when the user accepts after a refusal in the same launch', () => {
      Adjust.disable()
      jest.advanceTimersByTime(1000)

      Adjust.initOrEnable(true)

      expect(AdjustMock.trackMeasurementConsent).toHaveBeenLastCalledWith(true)
      expect(AdjustMock.trackMeasurementConsent.mock.invocationCallOrder.at(-1)).toBeLessThan(
        AdjustMock.initSdk.mock.invocationCallOrder[0] ?? 0
      )
    })

    it('does not remove the consent when the user accepts before the sdk answers isEnabled', () => {
      const pendingIsEnabledCallbacks: ((isEnabled: boolean) => void)[] = []
      AdjustMock.isEnabled.mockImplementationOnce((callback) => {
        pendingIsEnabledCallbacks.push(callback)
      })
      Adjust.disable()
      Adjust.initOrEnable(true)

      pendingIsEnabledCallbacks.forEach((answerIsEnabled) => answerIsEnabled(true))
      jest.advanceTimersByTime(1000)

      expect(AdjustMock.trackMeasurementConsent).not.toHaveBeenCalledWith(false)
      expect(AdjustMock.trackThirdPartySharing).not.toHaveBeenCalledWith(
        expect.objectContaining({ isEnabled: false })
      )
      expect(AdjustMock.disable).not.toHaveBeenCalled()
    })

    // A user who accepted, refused, then accepted again at a later launch: the SDK was disabled before receiving the
    // acceptance, so the last consent known by the Adjust server is a refusal and it would reject the sessions.
    it('tracks the measurement consent before init at launch when the sdk was disabled although the consent is accepted', () => {
      const pendingIsEnabledCallbacks: ((isEnabled: boolean) => void)[] = []
      AdjustMock.isEnabled.mockImplementationOnce((callback) => {
        pendingIsEnabledCallbacks.push(callback)
      })

      Adjust.initOrEnable(false)

      expect(AdjustMock.initSdk).not.toHaveBeenCalled()

      pendingIsEnabledCallbacks.forEach((answerIsEnabled) => answerIsEnabled(false))

      expect(AdjustMock.trackMeasurementConsent).toHaveBeenCalledWith(true)
      expect(AdjustMock.trackMeasurementConsent.mock.invocationCallOrder[0]).toBeLessThan(
        AdjustMock.initSdk.mock.invocationCallOrder[0] ?? 0
      )
    })

    it('neither tracks the measurement consent nor inits the sdk when the user refuses before the sdk answers isEnabled at launch', () => {
      const pendingIsEnabledCallbacks: ((isEnabled: boolean) => void)[] = []
      const keepIsEnabledPending = (callback: (isEnabled: boolean) => void) => {
        pendingIsEnabledCallbacks.push(callback)
      }
      AdjustMock.isEnabled
        .mockImplementationOnce(keepIsEnabledPending) // launch
        .mockImplementationOnce(keepIsEnabledPending) // refusal
      Adjust.initOrEnable(false)
      Adjust.disable()

      pendingIsEnabledCallbacks.forEach((answerIsEnabled) => answerIsEnabled(false))

      expect(AdjustMock.trackMeasurementConsent).not.toHaveBeenCalledWith(true)
      expect(AdjustMock.enable).not.toHaveBeenCalled()
      expect(AdjustMock.initSdk).not.toHaveBeenCalled()
      expect(adjustSelectors.selectIsReady()).toBe(false)
    })

    it('does not track the measurement consent at launch when the sdk was already enabled', () => {
      AdjustMock.isEnabled.mockImplementationOnce((callback) => {
        callback(true)
      })

      Adjust.initOrEnable(false)

      expect(AdjustMock.trackMeasurementConsent).not.toHaveBeenCalled()
    })

    // A user who refused at a previous launch, then accepts when the consent modal comes back
    it('tracks the measurement consent before init when the user accepts while the sdk is disabled on disk', () => {
      AdjustMock.isEnabled.mockImplementationOnce((callback) => {
        callback(false)
      })

      Adjust.initOrEnable(true)

      expect(AdjustMock.trackMeasurementConsent).toHaveBeenCalledWith(true)
      expect(AdjustMock.trackMeasurementConsent.mock.invocationCallOrder[0]).toBeLessThan(
        AdjustMock.initSdk.mock.invocationCallOrder[0] ?? 0
      )
    })

    it('does not disable the sdk when the user accepts within the disable delay', () => {
      Adjust.disable()
      Adjust.initOrEnable(true)
      jest.advanceTimersByTime(1000)

      expect(AdjustMock.disable).not.toHaveBeenCalled()
    })
  })

  // The SDK drops the events received before initSdk or while disabled: the callers wait for isReady
  describe('isReady', () => {
    it('is false before Adjust is initialized', () => {
      expect(adjustSelectors.selectIsReady()).toBe(false)
    })

    it('is true once the sdk is initialized after a new consent', () => {
      Adjust.initOrEnable(true)

      expect(adjustSelectors.selectIsReady()).toBe(true)
    })

    it('stays false at launch while the sdk has not answered isEnabled, then becomes true', () => {
      const pendingIsEnabledCallbacks: ((isEnabled: boolean) => void)[] = []
      AdjustMock.isEnabled.mockImplementationOnce((callback) => {
        pendingIsEnabledCallbacks.push(callback)
      })

      Adjust.initOrEnable(false)

      expect(adjustSelectors.selectIsReady()).toBe(false)

      pendingIsEnabledCallbacks.forEach((answerIsEnabled) => answerIsEnabled(true))

      expect(adjustSelectors.selectIsReady()).toBe(true)
    })

    // A caller that logs an event as soon as isReady becomes true must find the SDK initialized
    it('becomes true only once the sdk is initialized', () => {
      let wasInitializedWhenReady: boolean | undefined
      onceAdjustReady(() => {
        wasInitializedWhenReady = AdjustMock.initSdk.mock.calls.length > 0
      })

      Adjust.initOrEnable(true)

      expect(wasInitializedWhenReady).toBe(true)
    })

    it('becomes false as soon as the consent is refused, before the delayed disable', () => {
      Adjust.initOrEnable(true)

      Adjust.disable()

      expect(adjustSelectors.selectIsReady()).toBe(false)
    })

    it('is true again when the user accepts within the disable delay', () => {
      Adjust.initOrEnable(true)
      Adjust.disable()

      Adjust.initOrEnable(true)
      jest.advanceTimersByTime(1000)

      expect(adjustSelectors.selectIsReady()).toBe(true)
    })

    it('becomes false when the user asks to be forgotten, and the sdk forgets them', () => {
      Adjust.initOrEnable(true)

      Adjust.gdprForgetMe()

      expect(adjustSelectors.selectIsReady()).toBe(false)
      expect(AdjustMock.gdprForgetMe).toHaveBeenCalledTimes(1)
    })
  })

  describe('processDeeplink', () => {
    it('Send the link to Adjust sdk', () => {
      Adjust.processDeeplink('https://passculture.go.link/accueil-thematique?homeId=fakeEntryId')

      expect(AdjustMock.processDeeplink).toHaveBeenCalledWith({
        deeplink: 'https://passculture.go.link/accueil-thematique?homeId=fakeEntryId',
      })
    })
  })
})
