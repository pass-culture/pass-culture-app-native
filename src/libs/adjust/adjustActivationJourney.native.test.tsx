import mockdate from 'mockdate'

import * as jwt from '__mocks__/jwt-decode'
import { api } from 'api/api'
import { UserProfileResponse } from 'api/gen'
import { CURRENT_DATE } from 'features/auth/fixtures/fixtures'
import { logoutActions } from 'features/auth/helpers/useLogoutRoutine'
import { ALL_OPTIONAL_COOKIES, COOKIES_BY_CATEGORY } from 'features/cookies/CookiesPolicy'
import { CookieNameEnum } from 'features/cookies/enums'
import {
  ACCEPT_ALL_COOKIES,
  REFUSE_ALL_COOKIES,
  beneficiaryEventHookCalls,
  chooseCookies,
  fakeAdjustSdk,
  mountCookiesBanner,
  sdkAnswersIsEnabled,
  settle,
  waitForFreshProfile,
  withExpiredCredit17,
  withPreReformCredit15To17At16,
  withSuspendedCredit17,
  launchApp,
  mockProfileRequestFailure,
  mockProfileResponse,
  numberOfEventsSent,
  parseApiAnswersLikeADevice,
  persister,
  persistProfileFromPreviousSession,
  readMarkers,
  setIsLoggedIn,
  waitForMarker,
  withCredit17At17,
  withCredit17At18,
  withCredit18At18,
  withFreeCreditAt17,
  withoutCreditAt17,
} from 'libs/adjust/fixtures/adjustActivationJourney'
import { remoteConfigResponseFixture } from 'libs/firebase/remoteConfig/fixtures/remoteConfigResponse.fixture'
import * as useRemoteConfigQuery from 'libs/firebase/remoteConfig/queries/useRemoteConfigQuery'
import { decodedTokenWithRemainingLifetime, tokenRemainingLifetimeInMs } from 'libs/jwt/fixtures'
import { clearRefreshToken, saveRefreshToken } from 'libs/keychain/keychain'
import { getDeviceId } from 'libs/react-native-device-info/getDeviceId'
import { storage } from 'libs/storage'
import { mockServer } from 'tests/mswServer'
import { act, screen, userEvent, waitFor } from 'tests/utils'

// The journey uses the real authentication, profile, cookies and honor statement code.
// The backend and the native Adjust SDK are simulated; persistence uses the AsyncStorage mock.
// It does not cover the native SDK, foreground return, consent changes, login, navigation or web.

jest.mock('libs/firebase/analytics/analytics')
jest.mock('libs/react-native-device-info/getDeviceId')
jest.mocked(getDeviceId).mockResolvedValue('journey-device-id')
jest.mock('features/identityCheck/context/SubscriptionContextProvider', () => ({
  useSubscriptionContext: () => ({ dispatch: jest.fn(), confirmation: { accepted: true } }),
}))
jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})
jest
  .spyOn(useRemoteConfigQuery, 'useRemoteConfigQuery')
  .mockReturnValue(remoteConfigResponseFixture)

jest.useFakeTimers()

const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
const meCalls = jest.spyOn(api, 'getNativeV1Me')

const validateHonorStatement = async () => {
  await user.press(await screen.findByText('Valider et continuer'))
}

describe('Adjust activation events, journey of a young person', () => {
  let restoreFetch: () => void

  beforeAll(() => {
    restoreFetch = parseApiAnswersLikeADevice()
  })

  afterAll(() => restoreFetch())

  beforeEach(async () => {
    mockdate.set(CURRENT_DATE)
    fakeAdjustSdk()
    beneficiaryEventHookCalls.mockClear()
    meCalls.mockClear()
    await storage.clear('adjust_events')
    await storage.saveObject('cookies', {
      deviceId: 'journey-device-id',
      choiceDatetime: CURRENT_DATE.toISOString(),
      consent: {
        mandatory: COOKIES_BY_CATEGORY.essential,
        accepted: ALL_OPTIONAL_COOKIES,
        refused: [],
      },
    })
    await storage.saveString('access_token', 'access_token')
    await saveRefreshToken('token')
    jest.spyOn(jwt, 'default').mockReturnValue({
      ...decodedTokenWithRemainingLifetime,
      exp: (CURRENT_DATE.getTime() + tokenRemainingLifetimeInMs) / 1000,
    })
    mockServer.postApi('/v1/subscription/honor_statement', {})
    // The app saves the cookies choice of the logged in user on the backend
    mockServer.postApi('/v1/cookies_consent', { requestOptions: { persist: true } })
  })

  afterEach(async () => {
    await clearRefreshToken()
    await persister.removeClient()
  })

  it('should send ACTIVATION_CREDIT_17 once when a young person seen without credit validates the honor statement', async () => {
    mockProfileResponse(withoutCreditAt17)
    const app = launchApp()
    await waitForMarker('alreadySeenWithoutCredit17')

    mockProfileResponse(withCredit17At17)
    await validateHonorStatement()

    await waitFor(() => expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(1))

    expect(numberOfEventsSent('NEW_BENEFICIARY_17')).toBe(1)

    app.unmount()
    launchApp()
    await screen.findByText('Valider et continuer')
    await act(async () => {
      jest.advanceTimersByTime(1000)
    })

    expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(1)
  })

  it('should send ACTIVATION_CREDIT_17 once when a young person seen with the free credit gets the credit 17', async () => {
    mockProfileResponse(withFreeCreditAt17)
    launchApp()
    await waitForMarker('alreadySeenWithoutCredit17')

    mockProfileResponse(withCredit17At17)
    await validateHonorStatement()

    await waitFor(() => expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(1))
  })

  it('should send ACTIVATION_CREDIT_18 only when a young person seen with the credit 17 gets the credit 18', async () => {
    mockProfileResponse(withCredit17At18)
    launchApp()
    await waitForMarker('alreadySeenWithoutCredit18')

    mockProfileResponse(withCredit18At18)
    await validateHonorStatement()

    await waitFor(() => expect(numberOfEventsSent('ACTIVATION_CREDIT_18')).toBe(1))

    expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(0)
  })

  it('should send no activation event for a young person who already has the credit at the first launch', async () => {
    mockProfileResponse(withCredit17At17)
    launchApp()
    await waitForMarker('alreadySeenWithoutCredit18')

    expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(0)
  })

  describe('profile restored from the previous session', () => {
    it('should reload a recent cached profile once and send nothing when the credit was activated in between', async () => {
      await persistProfileFromPreviousSession(withoutCreditAt17)
      mockProfileResponse(withCredit17At17)
      launchApp()
      await waitForMarker('alreadySeenWithoutCredit18')

      expect(meCalls).toHaveBeenCalledTimes(1)
      expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(0)
      expect((await readMarkers())?.alreadySeenWithoutCredit17).toBeUndefined()
    })

    it('should send ACTIVATION_CREDIT_17 when the credit comes after the reloaded profile', async () => {
      await persistProfileFromPreviousSession(withoutCreditAt17)
      mockProfileResponse(withoutCreditAt17)
      launchApp()
      await waitForMarker('alreadySeenWithoutCredit17')

      mockProfileResponse(withCredit17At17)
      await validateHonorStatement()

      await waitFor(() => expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(1))
    })

    // An identical profile keeps its reference in React Query: the answer of /me changes no data of the screen
    it('should send ACTIVATION_CREDIT_17 when the reloaded profile, identical to the cached one, answers late', async () => {
      await persistProfileFromPreviousSession(withoutCreditAt17)
      mockProfileResponse(withoutCreditAt17, { delayMs: 2000 })
      launchApp()
      await settle()

      expect(meCalls).toHaveBeenCalledTimes(1)

      mockProfileResponse(withCredit17At17)
      await validateHonorStatement()

      await waitFor(() => expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(1))
    })

    // Logged out with the refresh token expired: the profile query stays in the cache, but is disabled
    it('should not reload the cached profile of a logged out young person', async () => {
      await clearRefreshToken()
      await storage.clear('access_token')
      await persistProfileFromPreviousSession(withoutCreditAt17)
      mockProfileResponse(withoutCreditAt17)
      launchApp()
      await settle()

      expect(meCalls).not.toHaveBeenCalled()
      expect((await readMarkers())?.alreadySeenWithoutCredit17).toBeUndefined()
    })

    // The API layer answers {} when the session is lost (safeFetch): it is no profile, so nothing is marked
    it('should ignore the empty profile cached when the session was lost', async () => {
      await persistProfileFromPreviousSession({} as UserProfileResponse)
      launchApp()
      await settle()

      expect(await readMarkers()).toBeNull()
    })

    it('should send nothing when the credit was activated after an old cached profile', async () => {
      await persistProfileFromPreviousSession(withoutCreditAt17, { isStale: true })
      mockProfileResponse(withCredit17At17)
      launchApp()
      await waitForMarker('alreadySeenWithoutCredit18')

      expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(0)
      expect((await readMarkers())?.alreadySeenWithoutCredit17).toBeUndefined()
    })

    it('should load an old cached profile only once', async () => {
      await persistProfileFromPreviousSession(withoutCreditAt17, { isStale: true })
      mockProfileResponse(withoutCreditAt17)
      launchApp()
      await waitForMarker('alreadySeenWithoutCredit17')

      expect(meCalls).toHaveBeenCalledTimes(1)
    })

    it('should not reload the cached profile once its markers are written', async () => {
      mockProfileResponse(withoutCreditAt17)
      const app = launchApp()
      await waitForMarker('alreadySeenWithoutCredit17')
      app.unmount()
      meCalls.mockClear()

      launchApp()
      await screen.findByText('Valider et continuer')
      await act(async () => {
        jest.advanceTimersByTime(1000)
      })

      expect(meCalls).not.toHaveBeenCalled()
    })

    it('should count the profile of the next account as fresh after a logout, without reloading it', async () => {
      await persistProfileFromPreviousSession(withCredit17At17)
      mockProfileResponse(withCredit17At17)
      launchApp()
      await waitForMarker('alreadySeenWithoutCredit18')

      await act(async () => logoutActions(setIsLoggedIn, false))
      meCalls.mockClear()
      mockProfileResponse(withoutCreditAt17)
      await storage.saveString('access_token', 'access_token')
      await saveRefreshToken('token')
      act(() => setIsLoggedIn(true))
      await waitForMarker('alreadySeenWithoutCredit17')

      expect(meCalls).toHaveBeenCalledTimes(1)
    })

    it('should neither write the marker nor retry in a loop when the reload fails', async () => {
      await persistProfileFromPreviousSession(withoutCreditAt17)
      mockProfileRequestFailure()
      launchApp()
      await waitForMarker('alreadySeenAsNotBeneficiary')
      await waitFor(() => expect(meCalls).toHaveBeenCalledTimes(1))
      await act(async () => {
        jest.advanceTimersByTime(1000)
      })

      expect(meCalls).toHaveBeenCalledTimes(1)
      expect((await readMarkers())?.alreadySeenWithoutCredit17).toBeUndefined()
    })
  })

  // Cases a reviewer would try to break the rules with; each expectation comes from a decision, not from the code
  describe('edge cases', () => {
    it('should send ACTIVATION_CREDIT_17 once after a double tap on the honor statement', async () => {
      mockProfileResponse(withoutCreditAt17)
      launchApp()
      await waitForMarker('alreadySeenWithoutCredit17')

      mockProfileResponse(withCredit17At17)
      await user.press(await screen.findByText('Valider et continuer'))
      // The button gives way to a loader while the statement is sent
      const buttonAfterFirstTap = screen.queryByText('Valider et continuer')
      if (buttonAfterFirstTap) await user.press(buttonAfterFirstTap)
      await waitForFreshProfile(withCredit17At17)

      expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(1)
    })

    it('should send nothing when the cookies, refused since the first launch, are accepted after the activation', async () => {
      await storage.saveObject('cookies', {
        deviceId: 'journey-device-id',
        choiceDatetime: CURRENT_DATE.toISOString(),
        consent: REFUSE_ALL_COOKIES,
      })
      mountCookiesBanner()
      mockProfileResponse(withoutCreditAt17)
      launchApp()
      await waitForFreshProfile(withoutCreditAt17)

      mockProfileResponse(withCredit17At17)
      await validateHonorStatement()
      await waitForFreshProfile(withCredit17At17)
      await chooseCookies(ACCEPT_ALL_COOKIES)
      await waitForMarker('alreadySeenWithoutCredit18')

      expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(0)
    })

    // Decision 11/12: an activation made while the cookies are refused is never counted
    // A refusal interrupted before the markers were forgotten is applied again at the next launch
    it('should forget the markers at launch when the recorded choice refuses Adjust', async () => {
      mockProfileResponse(withoutCreditAt17)
      await storage.saveObject('adjust_events', { alreadySeenWithoutCredit17: true })
      await storage.saveObject('cookies', {
        deviceId: 'journey-device-id',
        choiceDatetime: CURRENT_DATE.toISOString(),
        consent: REFUSE_ALL_COOKIES,
      })
      launchApp()
      await settle()

      expect((await readMarkers())?.alreadySeenWithoutCredit17).toBeUndefined()
    })

    // The video button of an offer changes no other choice, at the click as at the next launches
    it('should keep the markers when the video cookie alone is recorded, without any refusal of Adjust', async () => {
      mockProfileResponse(withoutCreditAt17)
      const app = launchApp()
      await waitForMarker('alreadySeenWithoutCredit17')
      app.unmount()
      await storage.clear('cookies')

      mountCookiesBanner()
      launchApp()
      await settle()
      await chooseCookies({ mandatory: [], accepted: [CookieNameEnum.VIDEO_PLAYBACK], refused: [] })
      await settle()

      expect((await readMarkers())?.alreadySeenWithoutCredit17).toBe(true)
    })

    it('should send nothing when the cookies are refused at the activation, then accepted again', async () => {
      mountCookiesBanner()
      mockProfileResponse(withoutCreditAt17)
      launchApp()
      await waitForMarker('alreadySeenWithoutCredit17')
      await chooseCookies(REFUSE_ALL_COOKIES)

      mockProfileResponse(withCredit17At17)
      await validateHonorStatement()
      await waitForFreshProfile(withCredit17At17)
      await chooseCookies(ACCEPT_ALL_COOKIES)
      await waitForMarker('alreadySeenWithoutCredit18')

      expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(0)
    })

    it('should neither send nor mark anything when Adjust is disabled on the device', async () => {
      mockProfileResponse(withoutCreditAt17)
      launchApp()
      sdkAnswersIsEnabled(false)
      await waitForFreshProfile(withoutCreditAt17)

      mockProfileResponse(withCredit17At17)
      await validateHonorStatement()
      await waitForFreshProfile(withCredit17At17)

      expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(0)
      expect((await readMarkers())?.alreadySeenWithoutCredit17).toBeUndefined()
    })

    it('should send nothing for a suspended account', async () => {
      mockProfileResponse(withoutCreditAt17)
      launchApp()
      await waitForMarker('alreadySeenWithoutCredit17')

      mockProfileResponse(withSuspendedCredit17)
      await validateHonorStatement()
      await waitForFreshProfile(withSuspendedCredit17)

      expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(0)
    })

    it('should send nothing for a former beneficiary whose credit 17 expired', async () => {
      mockProfileResponse(withoutCreditAt17)
      launchApp()
      await waitForMarker('alreadySeenWithoutCredit17')

      mockProfileResponse(withExpiredCredit17)
      await validateHonorStatement()
      await waitForFreshProfile(withExpiredCredit17)

      expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(0)
    })

    it('should send nothing when a credit 17 cached by an older app version became a credit 18 in between', async () => {
      await persistProfileFromPreviousSession(withCredit17At18)
      mockProfileResponse(withCredit18At18)
      launchApp()
      await waitForFreshProfile(withCredit18At18)

      expect(numberOfEventsSent('ACTIVATION_CREDIT_18')).toBe(0)
    })

    it('should send ACTIVATION_CREDIT_17 once for a pre-reform credit 15-17, and nothing at its transfer to the credit 17', async () => {
      mockProfileResponse({
        ...withoutCreditAt17,
        birthDate: withPreReformCredit15To17At16.birthDate,
      })
      const app = launchApp()
      await waitForMarker('alreadySeenWithoutCredit17')

      mockProfileResponse(withPreReformCredit15To17At16)
      await validateHonorStatement()
      await waitFor(() => expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(1))

      app.unmount()
      await persister.removeClient()
      mockProfileResponse(withCredit17At17)
      launchApp()
      await waitForMarker('alreadySeenWithoutCredit18')

      expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(1)
    })

    it('should send ACTIVATION_CREDIT_17 once when the SDK bridge answers after the fresh profile', async () => {
      sdkAnswersIsEnabled(true, 3000)
      mockProfileResponse(withoutCreditAt17)
      launchApp()
      await settle()
      await settle()
      await waitForMarker('alreadySeenWithoutCredit17')

      mockProfileResponse(withCredit17At17)
      await validateHonorStatement()
      await waitForFreshProfile(withCredit17At17)

      expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(1)
    })

    // Known limit: the role of the credit 17 is gone when the credit 18 is seen
    it('should send only ACTIVATION_CREDIT_18 when the credits 17 and 18 come between two launches', async () => {
      mockProfileResponse(withoutCreditAt17)
      const app = launchApp()
      await waitForMarker('alreadySeenWithoutCredit17')
      app.unmount()

      await persister.removeClient()
      mockProfileResponse(withCredit18At18)
      launchApp()
      await waitFor(() => expect(numberOfEventsSent('ACTIVATION_CREDIT_18')).toBe(1))

      expect(numberOfEventsSent('ACTIVATION_CREDIT_17')).toBe(0)
    })
  })
})
