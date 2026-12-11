import fs from 'fs'
import path from 'path'

import React from 'react'
import { Linking } from 'react-native'

import {
  Adjust as RNAdjustMock,
  AdjustConfig as AdjustConfigMock,
  AdjustEvent as AdjustEventMock,
  AdjustThirdPartySharing as AdjustThirdPartySharingMock,
  disableDeferredDeeplinkOpeningMock,
  setAttConsentWaitingIntervalMock,
} from '__mocks__/react-native-adjust'
import { UserRole } from 'api/gen'
import { UserCreditType } from 'features/auth/helpers/getCreditType'
import { UserStatusType } from 'features/auth/helpers/getStatusType'
import * as BeneficiaryEvent from 'features/auth/helpers/useAdjustBeneficiaryEvent'
import { logAdjustRegistrationEvents } from 'features/auth/pages/signup/helpers/logAdjustRegistrationEvents'
import { ALL_OPTIONAL_COOKIES, COOKIES_BY_CATEGORY } from 'features/cookies/CookiesPolicy'
import { resetHasLoggedAppThemeStatusForTests } from 'features/cookies/helpers/startTrackingAcceptedCookies'
import { useCookies } from 'features/cookies/helpers/useCookies'
import { useAdjustDeeplinkAttribution } from 'features/deeplinks/helpers/useAdjustDeeplinkAttribution'
import { useSpectacleVivantAdjustEvents } from 'features/home/pages/helpers/useSpectacleVivantAdjustEvents'
import {
  ADJUST_LINK_PREFIX,
  PASS_CULTURE_PREFIX_URL,
} from 'features/navigation/navigators/RootNavigator/linking/linking'
import { UserProfile } from 'features/share/types'
import { beneficiaryUserV2, nonBeneficiaryUserV2 } from 'fixtures/user'
import { Adjust, resetHasAlreadyBeenInitializedForTests } from 'libs/adjust/adjust'
import {
  ADJUST_GOLDEN_TABLE,
  GoldenOutput,
  GoldenRow,
  GoldenStoredConsent,
} from 'libs/adjust/fixtures/adjustGoldenTable'
import RECORDED from 'libs/adjust/fixtures/adjustGoldenTable.recorded.json'
import * as AdjustStore from 'libs/adjust/store/adjustStore'
import { analytics } from 'libs/analytics/provider'
import { env } from 'libs/environment/env'
import { getDeviceId } from 'libs/react-native-device-info/getDeviceId'
import { storage } from 'libs/storage'
import { AdjustEvents, AdjustEventsStorage } from 'shared/adjust/adjustEvents'
import { mockAuthContextWithoutUser } from 'tests/AuthContextUtils'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, render } from 'tests/utils'

// See libs/adjust/fixtures/adjustGoldenTable.ts. GOLDEN_RECORD=1 writes the outputs to
// fixtures/adjustGoldenTable.recorded.json instead of comparing them (another value: the file to write).
jest.mock('api/api')
jest.mock('features/auth/context/AuthContext')
jest.mock('libs/firebase/analytics/analytics')
jest.mock('libs/monitoring/services')
jest.mock('libs/react-native-device-info/getDeviceId')
jest.mocked(getDeviceId).mockResolvedValue('golden-device-id')

jest.useFakeTimers()

const NOW = new Date('2026-12-02T10:00:00Z')
const SEVEN_MONTHS_AGO = new Date('2026-05-02T10:00:00Z')
const TESTING_SPECTACLE_VIVANT_HOME_ID = '3S4UGnN2tfPIV1ANpdUYs6'
const RECORD_FILE =
  process.env.GOLDEN_RECORD === '1'
    ? path.join(__dirname, 'fixtures', 'adjustGoldenTable.recorded.json')
    : process.env.GOLDEN_RECORD

const ACCEPT_ALL = {
  mandatory: COOKIES_BY_CATEGORY.essential,
  accepted: ALL_OPTIONAL_COOKIES,
  refused: [],
}
const REFUSE_ALL = {
  mandatory: COOKIES_BY_CATEGORY.essential,
  accepted: [],
  refused: ALL_OPTIONAL_COOKIES,
}

const eventName = (token: string) =>
  Object.entries(AdjustEvents).find(([, value]) => value === token)?.[0] ?? token

// Fake SDK keeping its state like Adjust 5.5.0: before initSdk, isEnabled reads the state saved on disk, and
// enable()/disable() are kept for the init (applied over the disk state); after it, isEnabled answers the current state.
// An event is marked dropped when the SDK drops it: before initSdk, disabled, or for a forgotten user (iOS Adjust.m:378,
// ADJActivityHandler.m:1273-1275; Android AdjustInstance.trackEvent, ActivityHandler.trackEventI).
let sdk: {
  onDisk: GoldenRow['given']['sdkOnDisk']
  keptForInit?: boolean
  initialized: boolean
  enabled: boolean
  forgotten: boolean
  calls: string[]
  pendingIsEnabled: ((isEnabled: boolean) => unknown)[]
}

const sdkIsEnabled = () => (sdk.initialized ? sdk.enabled : sdk.onDisk !== 'disabled')

// In this table, the iOS tracking authorization (ATT) is never determined yet: the app asks for it at the init
const ATT_NOT_DETERMINED = 0

const fakeSdk = () => {
  AdjustEventMock.mockImplementation((token: string) => ({ token }))
  AdjustConfigMock.mockImplementation((appToken: string, environment: string) => {
    sdk.calls.push(`config(${appToken ? 'appToken' : 'no appToken'}, ${environment})`)
    return {
      setAttConsentWaitingInterval: setAttConsentWaitingIntervalMock,
      disableDeferredDeeplinkOpening: disableDeferredDeeplinkOpeningMock,
    }
  })
  setAttConsentWaitingIntervalMock.mockImplementation((seconds: number) =>
    sdk.calls.push(`attConsentWaitingInterval(${seconds})`)
  )
  disableDeferredDeeplinkOpeningMock.mockImplementation(() =>
    sdk.calls.push('disableDeferredDeeplinkOpening')
  )
  AdjustThirdPartySharingMock.mockImplementation((isEnabled: boolean) => {
    const options: string[] = []
    return {
      isEnabled,
      options,
      addGranularOption: (partner: string, key: string, value: string) =>
        options.push(`${partner}.${key}=${value}`),
    }
  })
  RNAdjustMock.getAppTrackingAuthorizationStatus.mockImplementation(
    (callback: (status: number) => void) => {
      sdk.calls.push('attStatus?')
      callback(ATT_NOT_DETERMINED)
    }
  )
  RNAdjustMock.requestAppTrackingAuthorization.mockImplementation(() =>
    sdk.calls.push('attRequest')
  )
  // Before the init, the SDK keeps the link and sends it once initialized
  RNAdjustMock.processDeeplink.mockImplementation((link: { deeplink: string }) =>
    sdk.calls.push(
      `processDeeplink(${linkName(link.deeplink)}${sdk.initialized ? '' : ', kept until init'})`
    )
  )
  jest.mocked(Linking.addEventListener).mockImplementation((_type, handler) => {
    receiveLink = handler as (event: { url: string }) => void
    return { remove: jest.fn() } as unknown as ReturnType<typeof Linking.addEventListener>
  })
  // Logged to Firebase by libs/adjust when the SDK is initialized
  jest.mocked(analytics.logCampaignTrackerEnabled).mockImplementation(async () => {
    sdk.calls.push('firebase(campaignTrackerEnabled)')
  })
  RNAdjustMock.initSdk.mockImplementation(() => {
    sdk.calls.push('initSdk')
    sdk.initialized = true
    sdk.enabled = sdk.keptForInit ?? sdk.onDisk !== 'disabled'
  })
  RNAdjustMock.enable.mockImplementation(() => {
    sdk.calls.push('enable')
    if (sdk.initialized) sdk.enabled = true
    else sdk.keptForInit = true
  })
  RNAdjustMock.disable.mockImplementation(() => {
    sdk.calls.push('disable')
    if (sdk.initialized) sdk.enabled = false
    else sdk.keptForInit = false
  })
  RNAdjustMock.gdprForgetMe.mockImplementation(() => {
    sdk.calls.push('gdprForgetMe')
    sdk.forgotten = true
  })
  RNAdjustMock.trackMeasurementConsent.mockImplementation((consent: boolean) =>
    sdk.calls.push(`measurementConsent(${consent})`)
  )
  RNAdjustMock.trackThirdPartySharing.mockImplementation(
    (sharing: { isEnabled: boolean; options: string[] }) =>
      sdk.calls.push(
        `thirdPartySharing(${[String(sharing.isEnabled), ...sharing.options].join(', ')})`
      )
  )
  RNAdjustMock.trackEvent.mockImplementation((event: { token: string }) => {
    const isDropped = !sdk.initialized || !sdk.enabled || sdk.forgotten
    sdk.calls.push(`event(${eventName(event.token)}${isDropped ? ', dropped' : ''})`)
  })
  // Answered later, like through the React Native bridge
  RNAdjustMock.isEnabled.mockImplementation((callback: (isEnabled: boolean) => unknown) => {
    sdk.pendingIsEnabled.push(callback)
  })
}

// The bridge delivers the answers one after the other, but an async callback yields at its first await: the answered
// callbacks run interleaved, like in the app
const answerIsEnabled = async (count = Infinity) => {
  const callbacks = sdk.pendingIsEnabled.splice(0, count)
  await act(async () => {
    await Promise.all(callbacks.map((callback) => callback(sdkIsEnabled())))
  })
}

const storeConsent = async (storedConsent: GoldenStoredConsent) => {
  if (storedConsent === 'none') return
  await storage.saveObject('cookies', {
    deviceId: 'golden-device-id',
    choiceDatetime: (storedConsent === 'expired' ? SEVEN_MONTHS_AGO : NOW).toISOString(),
    consent: storedConsent === 'refused' ? REFUSE_ALL : ACCEPT_ALL,
  })
}

// Beneficiary of the free credit (15 and 16 years old), born on birthDate (NOW is 2026-12-02)
const freeBeneficiary = (birthDate: string): UserProfile => ({
  ...beneficiaryUserV2,
  birthDate,
  creditType: UserCreditType.CREDIT_V3_FREE,
  statusType: UserStatusType.ELIGIBLE_AND_FREE_BENEFICIARY,
  roles: [UserRole.FREE_BENEFICIARY],
})

// Beneficiary of the credit 17 (GRANT_17_18 deposit and UNDERAGE_BENEFICIARY role), 17 years old on NOW
const credit17Beneficiary: UserProfile = {
  ...beneficiaryUserV2,
  birthDate: '2009-06-01',
  creditType: UserCreditType.CREDIT_V3_17,
  statusType: UserStatusType.ELIGIBLE_AND_BENEFICIARY,
  roles: [UserRole.UNDERAGE_BENEFICIARY],
}

// Beneficiary of the credit 15-17 granted before the 2025 reform (GRANT_15_17 deposit), 16 years old on NOW
const preReformUnderageBeneficiary: UserProfile = {
  ...credit17Beneficiary,
  birthDate: '2010-06-01',
  creditType: UserCreditType.CREDIT_V2_15_17,
}

// A campaign link carries the Adjust tracker; a password reset link carries a token and must never reach Adjust
const LINKS = {
  campaign: `${ADJUST_LINK_PREFIX}/accueil?adj_t=abc123`,
  passwordReset: `${PASS_CULTURE_PREFIX_URL}mot-de-passe-perdu?token=secret&email=jeune%40example.com`,
}
const linkName = (url: string) =>
  Object.entries(LINKS).find(([, value]) => value === url)?.[0] ?? 'unknown link'

let receiveLink: ((event: { url: string }) => void) | undefined

type Cookies = ReturnType<typeof useCookies>

// The golden steps load the fresh profile themselves (loadProfile without cached)
const refetchProfile = () => undefined

const App = ({
  homeId,
  user,
  isFreshProfile,
  onCookies,
}: {
  homeId: string
  user?: UserProfile
  isFreshProfile: boolean
  onCookies: (cookies: Cookies) => void
}) => {
  onCookies(useCookies())
  useAdjustDeeplinkAttribution()
  useSpectacleVivantAdjustEvents(homeId)
  BeneficiaryEvent.useAdjustBeneficiaryEvent(user, isFreshProfile, refetchProfile)
  return null
}

// In auto mode, the bridge answers every call, including the ones made by an answered callback
const answerAllIsEnabled = async () => {
  for (let i = 0; i < 5 && sdk.pendingIsEnabled.length > 0; i++) {
    await answerIsEnabled()
    await settle()
  }
}

// Lets the promises (storage, react-query, async callbacks) settle between two steps
const settle = async () => {
  for (let i = 0; i < 10; i++) {
    await act(async () => {})
  }
}

const runRow = async ({ given, steps }: GoldenRow): Promise<GoldenOutput> => {
  sdk = {
    onDisk: given.sdkOnDisk,
    initialized: false,
    enabled: false,
    forgotten: false,
    calls: [],
    pendingIsEnabled: [],
  }
  const autoAnswer = given.isEnabledAnswers === 'auto'
  await storeConsent(given.storedConsent)
  jest
    .mocked(Linking.getInitialURL)
    .mockResolvedValue(given.openedByLink ? LINKS[given.openedByLink] : null)
  if (given.storedMarkers) await storage.saveObject('adjust_events', given.storedMarkers)

  let cookies: Cookies | undefined
  const onCookies = (value: Cookies) => {
    cookies = value
  }
  const homeId = given.spectacleVivantHome ? TESTING_SPECTACLE_VIVANT_HOME_ID : 'otherHomeId'
  const { rerender } = render(
    reactQueryProviderHOC(<App homeId={homeId} isFreshProfile={false} onCookies={onCookies} />)
  )
  await settle()
  if (autoAnswer) await answerAllIsEnabled()

  for (const step of steps) {
    switch (step.do) {
      case 'answerIsEnabled':
        await answerIsEnabled(step.count)
        break
      case 'accept':
        await act(async () => {
          await cookies?.setCookiesConsent(ACCEPT_ALL)
        })
        break
      case 'refuse':
        await act(async () => {
          await cookies?.setCookiesConsent(REFUSE_ALL)
        })
        break
      case 'wait':
        act(() => {
          jest.advanceTimersByTime(step.ms)
        })
        break
      case 'loadProfile': {
        const user = {
          beneficiary: beneficiaryUserV2,
          beneficiaryAgain: { ...beneficiaryUserV2 },
          freeBeneficiary15: freeBeneficiary('2011-06-01'),
          freeBeneficiary16: freeBeneficiary('2010-06-01'),
          credit17: credit17Beneficiary,
          credit17Again: { ...credit17Beneficiary },
          preReformUnderage: preReformUnderageBeneficiary,
          notBeneficiary: nonBeneficiaryUserV2,
        }[step.profile]
        rerender(
          reactQueryProviderHOC(
            <App homeId={homeId} user={user} isFreshProfile={!step.cached} onCookies={onCookies} />
          )
        )
        break
      }
      case 'signup':
        act(() => logAdjustRegistrationEvents(step.age))
        break
      case 'receiveLink':
        act(() => receiveLink?.({ url: LINKS[step.link] }))
        break
      case 'book':
        act(() => Adjust.logEvent(AdjustEvents.BOOK_OFFER))
        break
      case 'forgetMe':
        act(() => Adjust.gdprForgetMe())
        break
    }
    await settle()
    if (autoAnswer) await answerAllIsEnabled()
    await settle()
  }

  return {
    calls: sdk.calls,
    markers: await storage.readObject<AdjustEventsStorage>('adjust_events'),
    pending: {
      isEnabledAnswers: sdk.pendingIsEnabled.length,
      // countAdjustReadyWaitersForTests does not exist before PC-44427
      eventsWaitingForAdjust: AdjustStore.countAdjustReadyWaitersForTests?.() ?? 0,
    },
  }
}

const recorded: Record<string, GoldenOutput> = {}

describe('Adjust golden table', () => {
  beforeAll(() => {
    jest.setSystemTime(NOW)
    mockAuthContextWithoutUser({ persist: true })
    env.CONTENTFUL_ENVIRONMENT = 'testing'
  })

  beforeEach(async () => {
    jest.clearAllTimers()
    resetHasAlreadyBeenInitializedForTests()
    resetHasLoggedAppThemeStatusForTests()
    // These resets do not exist before PC-44427
    AdjustStore.resetAdjustReadyWaitersForTests?.()
    BeneficiaryEvent.resetBeneficiaryEventLockForTests?.()
    fakeSdk()
    await storage.clear('cookies')
    await storage.clear('adjust_events')
  })

  // A filtered run (-t) only updates its rows; the outputs of the removed rows are dropped
  afterAll(() => {
    if (!RECORD_FILE) return
    const previous: Record<string, GoldenOutput> = fs.existsSync(RECORD_FILE)
      ? JSON.parse(fs.readFileSync(RECORD_FILE, 'utf8'))
      : {}
    const merged = Object.fromEntries(
      ADJUST_GOLDEN_TABLE.flatMap(({ id }) => {
        const output = recorded[id] ?? previous[id]
        return output ? [[id, output]] : []
      })
    )
    fs.writeFileSync(RECORD_FILE, `${JSON.stringify(merged, null, 2)}\n`)
  })

  it('has a row for each recorded output', () => {
    // Not checked while recording: the file read at load time is the one being rewritten
    if (RECORD_FILE) return
    const rowIds = ADJUST_GOLDEN_TABLE.map(({ id }) => id)

    expect(Object.keys(RECORDED).filter((id) => !rowIds.includes(id))).toEqual([])
  })

  it.each(ADJUST_GOLDEN_TABLE.map((row) => [`${row.id} ${row.title}`, row] as const))(
    '%s',
    async (_name, row) => {
      const output = await runRow(row)

      if (RECORD_FILE) {
        recorded[row.id] = output
        return
      }

      // A row without a recorded output fails: record it with GOLDEN_RECORD=1
      expect(row.expected).toBeDefined()
      expect(output).toEqual(row.expected)
    }
  )
})
