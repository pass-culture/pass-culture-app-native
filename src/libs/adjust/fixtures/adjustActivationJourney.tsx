/**
 * Test support for adjustActivationJourney.native.test.tsx, kept separate so the tests focus on each user journey.
 *
 * It builds API-shaped profiles, simulates /me and the native Adjust SDK, and launches the real authentication,
 * cookies and honor statement components. It can also restore a profile from a previous session using React Query
 * persistence with mocked AsyncStorage, then inspect the stored markers and recorded Adjust events.
 *
 * This is a Jest test harness, not production code: the simulated SDK does not verify what Adjust receives on a device.
 */
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { QueryClient, dehydrate } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { format, subMonths, subYears } from 'date-fns'
import React from 'react'

import {
  Adjust as RNAdjustMock,
  AdjustEvent as AdjustEventMock,
} from '__mocks__/react-native-adjust'
import { DepositType, UserProfileResponse, UserRole, YoungStatusType } from 'api/gen'
import { useAuthContext } from 'features/auth/context/AuthContext'
import { AuthWrapper } from 'features/auth/context/AuthWrapper'
import { CURRENT_DATE } from 'features/auth/fixtures/fixtures'
import * as BeneficiaryEvent from 'features/auth/helpers/useAdjustBeneficiaryEvent'
import { resetBeneficiaryEventLockForTests } from 'features/auth/helpers/useAdjustBeneficiaryEvent'
import { ALL_OPTIONAL_COOKIES, COOKIES_BY_CATEGORY } from 'features/cookies/CookiesPolicy'
import { resetHasLoggedAppThemeStatusForTests } from 'features/cookies/helpers/startTrackingAcceptedCookies'
import { useCookies } from 'features/cookies/helpers/useCookies'
import { useCookiesConsentStore } from 'features/cookies/store/cookiesConsentStore'
import { Consent } from 'features/cookies/types'
import { IdentityCheckHonor } from 'features/identityCheck/pages/confirmation/IdentityCheckHonor'
import {
  beneficiaryUserFromAPI,
  eligibleUserFromAPI,
  nonBeneficiaryUserFromAPI,
} from 'fixtures/user'
import { resetHasAlreadyBeenInitializedForTests } from 'libs/adjust/adjust'
import { adjustActions, resetAdjustReadyWaitersForTests } from 'libs/adjust/store/adjustStore'
import { NetInfoWrapper } from 'libs/network/NetInfoWrapper'
import { QueryKeys } from 'libs/queryKeys'
import { queryClient } from 'libs/react-query/queryClient'
import { storage } from 'libs/storage'
import { AdjustEvents, AdjustEventsStorage } from 'shared/adjust/adjustEvents'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, render, waitFor } from 'tests/utils'

const birthDateAtAge = (age: number) =>
  format(subMonths(subYears(CURRENT_DATE, age), 1), 'yyyy-MM-dd')

export const withoutCreditAt17: UserProfileResponse = {
  ...nonBeneficiaryUserFromAPI,
  birthDate: birthDateAtAge(17),
}
export const withFreeCreditAt17: UserProfileResponse = {
  ...eligibleUserFromAPI,
  birthDate: birthDateAtAge(17),
}
export const withCredit17At17: UserProfileResponse = {
  ...beneficiaryUserFromAPI,
  birthDate: birthDateAtAge(17),
  depositType: DepositType.GRANT_17_18,
  roles: [UserRole.UNDERAGE_BENEFICIARY],
  isEligibleForBeneficiaryUpgrade: false,
}
export const withCredit17At18: UserProfileResponse = {
  ...withCredit17At17,
  birthDate: birthDateAtAge(18),
  isEligibleForBeneficiaryUpgrade: true,
}
export const withCredit18At18: UserProfileResponse = {
  ...beneficiaryUserFromAPI,
  birthDate: birthDateAtAge(18),
  depositType: DepositType.GRANT_17_18,
  roles: [UserRole.BENEFICIARY],
  isEligibleForBeneficiaryUpgrade: false,
}

export const withPreReformCredit15To17At16: UserProfileResponse = {
  ...withCredit17At17,
  birthDate: birthDateAtAge(16),
  depositType: DepositType.GRANT_15_17,
}
export const withSuspendedCredit17: UserProfileResponse = {
  ...withCredit17At17,
  status: { statusType: YoungStatusType.suspended },
}
export const withExpiredCredit17: UserProfileResponse = {
  ...withCredit17At17,
  depositExpirationDate: format(subMonths(CURRENT_DATE, 1), 'yyyy-MM-dd'),
  status: { statusType: YoungStatusType.ex_beneficiary },
}

let sentEvents: string[] = []
let isSdkInitialized = false

export const fakeAdjustSdk = () => {
  sentEvents = []
  isSdkInitialized = false
  AdjustEventMock.mockImplementation((token: string) => ({ token }))
  RNAdjustMock.initSdk.mockImplementation(() => {
    isSdkInitialized = true
  })
  RNAdjustMock.isEnabled.mockImplementation((callback: (isEnabled: boolean) => unknown) => {
    void Promise.resolve().then(() => callback(true))
  })
  RNAdjustMock.trackEvent.mockImplementation((event: { token: string }) => {
    if (!isSdkInitialized) return
    const name = Object.entries(AdjustEvents).find(([, token]) => token === event.token)?.[0]
    sentEvents.push(name ?? event.token)
  })
}

export const numberOfEventsSent = (event: keyof typeof AdjustEvents) =>
  sentEvents.filter((sent) => sent === event).length

export const mockProfileResponse = (
  profile: UserProfileResponse,
  { delayMs = 0 }: { delayMs?: number } = {}
) =>
  mockServer.getApi<UserProfileResponse>('/v1/me', {
    requestOptions: { persist: true },
    responseOptions: { data: profile, delay: delayMs },
  })

export const mockProfileRequestFailure = () =>
  mockServer.getApi('/v1/me', {
    requestOptions: { persist: true },
    responseOptions: { statusCode: 500, data: {} },
  })

// On a device, the app parses the API answers in its own JavaScript realm. Under Jest, the answers of MSW are parsed in
// the realm of Node: React Query then never keeps the reference of an identical profile, which hides the behaviour of a
// device. To call in a beforeAll, once MSW has replaced fetch.
export const parseApiAnswersLikeADevice = () => {
  const fetchFromMsw = globalThis.fetch
  globalThis.fetch = async (input: URL | RequestInfo, init?: RequestInit) => {
    const response = await fetchFromMsw(input, init)
    response.json = async () => JSON.parse(await response.text())
    return response
  }
  return () => {
    globalThis.fetch = fetchFromMsw
  }
}

export const readMarkers = () => storage.readObject<AdjustEventsStorage>('adjust_events')

const CookiesConsent = () => {
  useCookies()
  return null
}

export let setIsLoggedIn: (isLoggedIn: boolean) => void = jest.fn()

const LoginState = () => {
  setIsLoggedIn = useAuthContext().setIsLoggedIn
  return null
}

export const persister = createAsyncStoragePersister({ storage: AsyncStorage, throttleTime: 0 })

export const persistProfileFromPreviousSession = async (
  profile: UserProfileResponse,
  { isStale = false }: { isStale?: boolean } = {}
) => {
  const previousSession = new QueryClient()
  previousSession.setQueryData([QueryKeys.USER_PROFILE], profile, {
    updatedAt: isStale ? Date.now() - 10 * 60 * 1000 : Date.now(),
  })
  await persister.persistClient({
    timestamp: Date.now(),
    buster: '',
    clientState: dehydrate(previousSession),
  })
}

export const launchApp = () => {
  useCookiesConsentStore.getState().resetCookiesConsentState()
  resetHasAlreadyBeenInitializedForTests()
  resetHasLoggedAppThemeStatusForTests()
  resetAdjustReadyWaitersForTests()
  resetBeneficiaryEventLockForTests()
  adjustActions.setIsReady(false)
  isSdkInitialized = false

  queryClient.clear()
  return render(
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: Infinity,
        // As the app: only the profiles loaded with success are persisted
        dehydrateOptions: {
          shouldDehydrateQuery: (query) =>
            query.state.status === 'success' && !!query.meta?.persist,
        },
      }}>
      <NetInfoWrapper>
        <AuthWrapper>
          <React.Fragment>
            <CookiesConsent />
            <LoginState />
            <IdentityCheckHonor />
          </React.Fragment>
        </AuthWrapper>
      </NetInfoWrapper>
    </PersistQueryClientProvider>
  )
}

// A marker confirms the fresh profile was processed before asserting that no event was sent.
export const waitForMarker = async (marker: keyof AdjustEventsStorage) =>
  waitFor(async () => expect((await readMarkers())?.[marker]).toBe(true))

// The native SDK answer to isEnabled: false when Adjust is disabled on the device, late when the bridge is slow
export const sdkAnswersIsEnabled = (isEnabled: boolean, delayMs = 0) =>
  RNAdjustMock.isEnabled.mockImplementation((callback: (isEnabled: boolean) => unknown) => {
    setTimeout(() => callback(isEnabled), delayMs)
  })

export const settle = async () => {
  for (let i = 0; i < 10; i++) {
    await act(async () => {
      jest.advanceTimersByTime(500)
    })
  }
}

// Sync point before asserting that an event did not leave: the hook received this profile from /me and its run ended
export const beneficiaryEventHookCalls = jest.spyOn(BeneficiaryEvent, 'useAdjustBeneficiaryEvent')
export const waitForFreshProfile = async (profile: UserProfileResponse) => {
  await waitFor(() =>
    expect(beneficiaryEventHookCalls).toHaveBeenCalledWith(
      expect.objectContaining({
        roles: profile.roles,
        birthDate: profile.birthDate,
        depositExpirationDate: profile.depositExpirationDate,
      }),
      true,
      expect.any(Function)
    )
  )
  await settle()
}

export const ACCEPT_ALL_COOKIES: Consent = {
  mandatory: COOKIES_BY_CATEGORY.essential,
  accepted: ALL_OPTIONAL_COOKIES,
  refused: [],
}
export const REFUSE_ALL_COOKIES: Consent = {
  mandatory: COOKIES_BY_CATEGORY.essential,
  accepted: [],
  refused: ALL_OPTIONAL_COOKIES,
}

// The cookies choice made by the young person during the session, through the real useCookies
let setCookiesConsent: ReturnType<typeof useCookies>['setCookiesConsent'] = jest.fn()
const CookiesBanner = () => {
  setCookiesConsent = useCookies().setCookiesConsent
  return null
}
// To mount before launchApp: screen follows the last rendered tree
export const mountCookiesBanner = () => render(reactQueryProviderHOC(<CookiesBanner />))
export const chooseCookies = async (consent: Consent) => {
  let isDone = false
  void setCookiesConsent(consent).then(() => {
    isDone = true
  })
  for (let i = 0; i < 50 && !isDone; i++) {
    await act(async () => {
      jest.advanceTimersByTime(100)
    })
  }
  expect(isDone).toBe(true)
}
