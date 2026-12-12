import type { AdjustEventsStorage } from 'shared/adjust/adjustEvents'

import RECORDED from './adjustGoldenTable.recorded.json'

// Golden table of the commands the app gives the Adjust SDK, from the cookies consent to the events and the storage
// markers. Driven by adjustGoldenTable.native.test.tsx through the real chain (useCookies, libs/adjust, the event
// emitters). The outputs are in adjustGoldenTable.recorded.json, written by `GOLDEN_RECORD=1 TZ=UTC JEST=true yarn
// jest src/libs/adjust/adjustGoldenTable` and never by hand (without JEST=true, libs/adjust does nothing in dev and
// the outputs are recorded empty). A changed output is a behaviour change: say in the PR whether
// it is a regression, a fix or wanted, and update `change`.
//
// What is recorded: the commands to the SDK (init configuration, ATT, consents with their options, events, deep links)
// and the Firebase log of the init; not the isEnabled reads.
//
// What is simulated: react-native-adjust is a fake that keeps the SDK state like the real one (read in the 5.5.0 code):
// before initSdk, isEnabled reads the state saved on disk and enable()/disable() are kept for the init; after it,
// isEnabled answers the current state. Its answers are asynchronous, like through the React Native bridge. The API,
// the auth context, Firebase analytics, the monitoring and the device id are mocked; useFocusEffect is useEffect.
// Not simulated: the SDK internal queue, the order of the answers given before the init on iOS (concurrent queue), the
// forgotten user disabled by the server answer, the consents and sharing dropped for a forgotten user, and what the
// Adjust server receives: the `device` column says when it was seen on a device.
//
// Not covered here, left to the unit tests and to the device checks: the screens that call the emitters (booking,
// account deletion, signup screens), the order of real network answers (the API answers at once), a new SDK version,
// the production environment (the table runs in sandbox; see adjust.native.test.ts).
//
// When a PR changes rows on purpose: re-record only those rows, with an anchored filter, then run the whole table
// without GOLDEN_RECORD (recording asserts nothing) and read the diff of the recorded file. A full re-record also
// records the regressions, for instance guards lost while solving a merge conflict. PC-44558 changed E12 and E19 to
// E22 only (REGISTRATION_15/16/17, NEW_FREE_BENEFICIARY_15/16), re-recorded with:
//   GOLDEN_RECORD=1 TZ=UTC JEST=true yarn jest src/libs/adjust/adjustGoldenTable \
//     -t "^Adjust golden table (E12|E19|E20|E21|E22) "
// PC-44656 changed E5, E21 and E22 (ACTIVATION_CREDIT_18, seen without credit markers) and added E23 to E31.
//   TZ=UTC JEST=true yarn jest src/libs/adjust/adjustGoldenTable
//
// To compare with another version: restore its production files (src, outside the tests and these fixtures), run with
// GOLDEN_RECORD=<new file> TZ=UTC JEST=true (an existing file keeps the outputs of the rows that fail), restore this
// version. The `?.` calls of the test let it run before PC-44427 added the resets; remove them once PC-44471 and
// PC-44427 are merged.

export type GoldenStoredConsent = 'none' | 'accepted' | 'refused' | 'expired'

export type GoldenLink = 'campaign' | 'passwordReset'

export type GoldenStep =
  | { do: 'answerIsEnabled'; count?: number } // the SDK answers the oldest pending isEnabled calls (all by default)
  | { do: 'accept' } // all cookies accepted in the cookies modal or the privacy settings
  | { do: 'refuse' } // all cookies refused
  | { do: 'wait'; ms: number }
  // profile received by AuthWrapper; beneficiaryAgain: the same beneficiary in a new object (fresh after cached);
  // freeBeneficiary15/16: beneficiary of the free credit at 15/16; credit17: beneficiary of the credit 17 at 17,
  // credit17Again: the same in a new object (refetch); preReformUnderage: credit 15-17 granted before the 2025 reform
  // cached: profile restored from the persisted cache at launch, before /me answers
  | {
      do: 'loadProfile'
      cached?: true
      profile:
        | 'beneficiary'
        | 'beneficiaryAgain'
        | 'freeBeneficiary15'
        | 'freeBeneficiary16'
        | 'credit17'
        | 'credit17Again'
        | 'preReformUnderage'
        | 'notBeneficiary'
    }
  | { do: 'signup'; age: number }
  | { do: 'receiveLink'; link: GoldenLink } // link received while the app runs
  | { do: 'book' }
  | { do: 'forgetMe' } // account deletion or suspension

export type GoldenOutput = {
  calls: string[] // commands received by the SDK, in order (the isEnabled reads are not listed)
  markers: AdjustEventsStorage | null // adjust_events in the storage at the end
  pending: { isEnabledAnswers: number; eventsWaitingForAdjust: number } // still waiting at the end
}

export type GoldenRow = {
  id: string
  title: string
  ticket: 'PC-44471' | 'PC-44427' | 'PC-44656' | 'existing'
  given: {
    storedConsent: GoldenStoredConsent
    sdkOnDisk: 'none' | 'enabled' | 'disabled' // state saved by the SDK at a previous launch
    // auto: the SDK answers after each step; manual: only on answerIsEnabled, to place a step before its answer
    isEnabledAnswers: 'auto' | 'manual'
    storedMarkers?: AdjustEventsStorage
    spectacleVivantHome?: boolean
    openedByLink?: GoldenLink // the app is opened by this link
  }
  steps: GoldenStep[]
  expected: GoldenOutput | undefined
  // compared with master (a19f454ec7) and PC-44471 alone (9c89dbe9d1) when recorded
  change: string
  device: string
}

const row = (
  id: string,
  title: string,
  ticket: GoldenRow['ticket'],
  given: Partial<GoldenRow['given']> & { storedConsent: GoldenStoredConsent },
  steps: GoldenStep[],
  change: string,
  device = 'none'
): GoldenRow => ({
  id,
  title,
  ticket,
  given: { sdkOnDisk: 'none', isEnabledAnswers: 'auto', ...given },
  steps,
  expected: (RECORDED as Record<string, GoldenOutput | undefined>)[id],
  change,
  device,
})

const ACCEPTED_AND_ENABLED = { storedConsent: 'accepted', sdkOnDisk: 'enabled' } as const
const REFUSED_AND_DISABLED = { storedConsent: 'refused', sdkOnDisk: 'disabled' } as const

export const ADJUST_GOLDEN_TABLE: GoldenRow[] = [
  // Consent and SDK state
  row(
    'C1',
    'First launch, no cookies choice yet',
    'existing',
    { storedConsent: 'none' },
    [],
    'unchanged'
  ),
  row(
    'C2',
    'First launch, cookies accepted',
    'PC-44471',
    { storedConsent: 'none' },
    [{ do: 'accept' }],
    'PC-44471, wanted: enable() before initSdk; the measurement consent after initSdk, so after the install session (Adjust: a consent before the install creates a "Measurement Consent Updated Before Install" link)',
    'Android 01/12 on master: queue [third_party_sharing, session, measurement_consent]; Session tracked'
  ),
  row(
    'C3',
    'First launch, cookies refused',
    'existing',
    { storedConsent: 'none' },
    [{ do: 'refuse' }, { do: 'wait', ms: 1000 }],
    'unchanged',
    'Android 01/12: disabled mode saved for launch, nothing sent (PC-44471 reproduction)'
  ),
  row(
    'C4',
    'Launch with a refusal (SDK never initialized), then cookies accepted',
    'PC-44471',
    { storedConsent: 'refused' },
    [{ do: 'wait', ms: 1000 }, { do: 'accept' }],
    'PC-44471, fix: enabled before initSdk; on master initSdk applied the disable() kept at launch',
    'Android 01/12: Session tracked; Adjust already disabled on master (PR #10360)'
  ),
  row(
    'C5',
    'Launch with a refusal, SDK disabled on disk',
    'existing',
    REFUSED_AND_DISABLED,
    [{ do: 'wait', ms: 1000 }],
    'unchanged'
  ),
  row(
    'C6',
    'Launch with an accepted consent, SDK enabled',
    'PC-44471',
    ACCEPTED_AND_ENABLED,
    [],
    'PC-44471, wanted: the init waits for isEnabled, enable() before initSdk',
    'Android 01/12: SDK enabled, no consent resent (PR #10360)'
  ),
  row(
    'C7',
    'Launch with an accepted consent, SDK disabled by a previous version (blocked user)',
    'PC-44471',
    { storedConsent: 'accepted', sdkOnDisk: 'disabled' },
    [],
    'PC-44471, fix: enabled, and the measurement consent sent once before initSdk',
    'Android 01/12: consent before the session, Session tracked (PR #10360)'
  ),
  row(
    'C8',
    'First launch, refusal then acceptance within the second',
    'PC-44471',
    { storedConsent: 'none' },
    [{ do: 'refuse' }, { do: 'accept' }, { do: 'wait', ms: 1000 }],
    'PC-44471, fix: the delayed disable() no longer runs after the acceptance'
  ),
  row(
    'C9',
    'First launch, refusal then acceptance before the SDK answers the refusal',
    'PC-44471',
    { storedConsent: 'none', isEnabledAnswers: 'manual' },
    [{ do: 'refuse' }, { do: 'accept' }, { do: 'answerIsEnabled' }, { do: 'wait', ms: 1000 }],
    'PC-44471, fix: no refusal sent to Adjust after the acceptance, so the measurement consent follows initSdk'
  ),
  row(
    'C10',
    'Launch with an accepted consent, refusal before the SDK answers at launch',
    'PC-44471',
    { ...ACCEPTED_AND_ENABLED, isEnabledAnswers: 'manual' },
    [{ do: 'refuse' }, { do: 'answerIsEnabled' }, { do: 'wait', ms: 1000 }],
    'PC-44471, wanted: consequence of waiting for isEnabled at launch; master initialized at once, then disabled'
  ),
  row(
    'C11',
    'Launch with an accepted consent older than 6 months',
    'PC-44471',
    { storedConsent: 'expired', sdkOnDisk: 'enabled' },
    [],
    'PC-44471, fix: an expired consent no longer starts the tracking'
  ),
  row(
    'C12',
    'Accepted consent, the user asks to be forgotten, then books',
    'existing',
    ACCEPTED_AND_ENABLED,
    [{ do: 'forgetMe' }, { do: 'book' }],
    'PC-44471, wanted (launch order); the booking still reaches the SDK after gdprForgetMe, which drops it (SDK code)'
  ),
  row(
    'C13',
    'Accepted consent, the user asks to be forgotten, signs up, then accepts the cookies again',
    'PC-44427',
    ACCEPTED_AND_ENABLED,
    [{ do: 'forgetMe' }, { do: 'signup', age: 18 }, { do: 'accept' }],
    'PC-44427, unchanged for Adjust (known limit): the new cookies acceptance releases the waiting signup (master and PC-44471 alone sent it at once); the forgotten SDK drops it, yet the marker is written, unlike E13. Copilot review on #10362. Once the server answers the forget, the SDK is disabled: nothing is then sent nor marked (not simulated)'
  ),
  row(
    'C14',
    'Accepted consent, the user asks to be forgotten before the SDK answers at launch, then signs up',
    'PC-44427',
    { ...ACCEPTED_AND_ENABLED, isEnabledAnswers: 'manual' },
    [
      { do: 'forgetMe' },
      { do: 'answerIsEnabled' }, // launch: the SDK gets initialized and keeps the forget
      { do: 'signup', age: 18 },
      { do: 'answerIsEnabled' },
    ],
    'PC-44471, unchanged for Adjust (known limit): the forget now precedes initSdk, kept by the SDK and applied at the init (master initializes first); the SDK answer at launch sets isReady again after gdprForgetMe, so the signup is passed and dropped, yet the marker is written, unlike E13, like on master and PC-44471 alone. Copilot review on #10362. Once the server answers the forget, the SDK is disabled: nothing is then sent nor marked (not simulated)'
  ),
  // Events
  row(
    'E1',
    'Spectacle vivant home at launch, accepted consent',
    'PC-44427',
    { ...ACCEPTED_AND_ENABLED, isEnabledAnswers: 'manual', spectacleVivantHome: true },
    [{ do: 'answerIsEnabled' }],
    'PC-44427, fix of a PC-44471 regression: master sent it after initSdk; PC-44471 alone sent it before, so dropped',
    'Android 02/12: Event tracked once (PR #10362)'
  ),
  row(
    'E2',
    'Spectacle vivant home on first launch, cookies accepted',
    'PC-44427',
    { storedConsent: 'none', spectacleVivantHome: true },
    [{ do: 'accept' }],
    'PC-44471, wanted (init order)',
    'Android 02/12: one event, Event tracked (PR #10362)'
  ),
  row(
    'E3',
    'Spectacle vivant home on first launch, cookies refused',
    'existing',
    { storedConsent: 'none', spectacleVivantHome: true },
    [{ do: 'refuse' }, { do: 'wait', ms: 1000 }],
    'unchanged',
    'Android 02/12: no event (PR #10362)'
  ),
  row(
    'E4',
    'New beneficiary profile loaded before the SDK answers at launch',
    'PC-44427',
    {
      ...ACCEPTED_AND_ENABLED,
      isEnabledAnswers: 'manual',
      storedMarkers: { alreadySeenAsNotBeneficiary: true },
    },
    [
      { do: 'loadProfile', profile: 'beneficiary' },
      { do: 'answerIsEnabled' },
      { do: 'answerIsEnabled' },
    ],
    'PC-44471, wanted (launch order); same events on all versions'
  ),
  row(
    'E5',
    'Cached not beneficiary profile, then fresh beneficiary profile during the run',
    'PC-44427',
    { ...ACCEPTED_AND_ENABLED, isEnabledAnswers: 'manual' },
    [
      { do: 'answerIsEnabled' }, // launch: the SDK gets initialized
      { do: 'loadProfile', profile: 'notBeneficiary', cached: true },
      { do: 'loadProfile', profile: 'beneficiary' },
      { do: 'answerIsEnabled' },
      { do: 'answerIsEnabled' },
    ],
    'PC-44427, fix: with the two runs interleaved, master and PC-44471 alone lose NEW_BENEFICIARY (the not beneficiary marker is overwritten); the lock and the replay keep it; PC-44656, wanted (decision 11/12): the cached profile marks nothing as seen without credit, so no ACTIVATION_CREDIT_18'
  ),
  row(
    'E6',
    'Beneficiary already seen on another phone, accepted consent',
    'existing',
    ACCEPTED_AND_ENABLED,
    [{ do: 'loadProfile', profile: 'beneficiary' }],
    'PC-44471, wanted (launch order)'
  ),
  row(
    'E7',
    'Not beneficiary profile, no cookies choice',
    'PC-44427',
    { storedConsent: 'none' },
    [{ do: 'loadProfile', profile: 'notBeneficiary' }],
    'PC-44427, fix: no marker without consent (written on master)'
  ),
  row(
    'E8',
    'Not beneficiary without consent, accepts once beneficiary',
    'PC-44427',
    { storedConsent: 'none' },
    [
      { do: 'loadProfile', profile: 'notBeneficiary' },
      { do: 'loadProfile', profile: 'beneficiary' },
      { do: 'accept' },
    ],
    'PC-44427, fix: on master the events reached the SDK before initSdk (dropped) yet were marked; now COMPLETE_* arrive once accepted. NEW_BENEFICIARY is not sent: its marker needs consent (decision 108417)'
  ),
  row(
    'E9',
    'Signup at 18 with an accepted consent',
    'existing',
    ACCEPTED_AND_ENABLED,
    [{ do: 'signup', age: 18 }],
    'PC-44471, wanted (launch order)'
  ),
  row(
    'E10',
    'Signup at 18 without any cookies choice',
    'PC-44427',
    { storedConsent: 'none' },
    [{ do: 'signup', age: 18 }],
    'PC-44427, fix: nothing sent nor marked without consent (master sent to an uninitialized SDK, yet marked)'
  ),
  row(
    'E11',
    'Signup at 18 without any cookies choice, then cookies accepted',
    'PC-44427',
    { storedConsent: 'none' },
    [{ do: 'signup', age: 18 }, { do: 'accept' }],
    'PC-44427, fix: on master sent before initSdk (dropped) yet marked; now neither sent nor marked, and not sent later'
  ),
  row(
    'E12',
    'Signup at 16 before the SDK answers at launch, accepted consent',
    'PC-44427',
    { ...ACCEPTED_AND_ENABLED, isEnabledAnswers: 'manual' },
    [{ do: 'signup', age: 16 }, { do: 'answerIsEnabled' }, { do: 'answerIsEnabled' }],
    'PC-44471, wanted (launch order); same events on all versions. PC-44558, wanted: adds REGISTRATION_16'
  ),
  row(
    'E13',
    'Accepted consent, the user asks to be forgotten, then signs up',
    'PC-44427',
    ACCEPTED_AND_ENABLED,
    [{ do: 'forgetMe' }, { do: 'signup', age: 18 }],
    'PC-44427, fix: nothing sent nor marked after gdprForgetMe (master sent to the forgotten user, dropped by the SDK, yet marked); the signup waits in memory'
  ),
  row(
    'E14',
    'Booking with an accepted consent',
    'existing',
    ACCEPTED_AND_ENABLED,
    [{ do: 'book' }],
    'PC-44471, wanted (launch order)'
  ),
  row(
    'E15',
    'Booking after a refusal',
    'existing',
    REFUSED_AND_DISABLED,
    [{ do: 'wait', ms: 1000 }, { do: 'book' }],
    'unchanged: the booking reaches the SDK, never initialized after the refusal, which drops it (SDK code, not seen on a device)'
  ),
  row(
    'E16',
    'Beneficiary profile, refusal while the SDK answers the profile run',
    'PC-44427',
    {
      ...ACCEPTED_AND_ENABLED,
      isEnabledAnswers: 'manual',
      storedMarkers: { alreadySeenAsNotBeneficiary: true },
    },
    [
      { do: 'loadProfile', profile: 'beneficiary' },
      { do: 'answerIsEnabled', count: 1 }, // launch: the SDK gets initialized, the profile run asks isEnabled
      { do: 'refuse' },
      { do: 'answerIsEnabled' }, // profile run, then the refusal
      { do: 'wait', ms: 1000 },
    ],
    'PC-44427, fix: on PC-44471 alone the profile run sends after the refusal; on master the same steps answer the profile run before it'
  ),
  row(
    'E17',
    'Signup at 18, refusal while the SDK answers the signup',
    'PC-44427',
    { ...ACCEPTED_AND_ENABLED, isEnabledAnswers: 'manual' },
    [
      { do: 'answerIsEnabled' }, // launch: the SDK gets initialized
      { do: 'signup', age: 18 },
      { do: 'refuse' },
      { do: 'answerIsEnabled' }, // signup, then the refusal
      { do: 'wait', ms: 1000 },
    ],
    'PC-44427, fix: nothing sent nor marked after the refusal (sent on master and PC-44471 alone)'
  ),
  row(
    'E18',
    'Cached beneficiary profile, then the fresh one during the run',
    'PC-44427',
    {
      ...ACCEPTED_AND_ENABLED,
      isEnabledAnswers: 'manual',
      storedMarkers: { alreadySeenAsNotBeneficiary: true },
    },
    [
      { do: 'answerIsEnabled' }, // launch: the SDK gets initialized
      { do: 'loadProfile', profile: 'beneficiary', cached: true },
      { do: 'loadProfile', profile: 'beneficiaryAgain' },
      { do: 'answerIsEnabled' },
      { do: 'answerIsEnabled' },
    ],
    'PC-44427, fix: the beneficiary events are sent once (twice on master and PC-44471 alone)'
  ),
  row(
    'E19',
    'Signup at 15 with an accepted consent',
    'existing',
    ACCEPTED_AND_ENABLED,
    [{ do: 'signup', age: 15 }],
    'PC-44471, wanted (launch order); PC-44558, wanted: adds REGISTRATION_15'
  ),
  row(
    'E20',
    'Signup at 17 with an accepted consent',
    'existing',
    ACCEPTED_AND_ENABLED,
    [{ do: 'signup', age: 17 }],
    'PC-44471, wanted (launch order); PC-44558, wanted: adds REGISTRATION_17'
  ),
  row(
    'E21',
    'New free credit beneficiary at 15, accepted consent',
    'existing',
    { ...ACCEPTED_AND_ENABLED, storedMarkers: { alreadySeenAsNotBeneficiary: true } },
    [{ do: 'loadProfile', profile: 'freeBeneficiary15' }],
    'PC-44471, wanted (launch order); PC-44558, wanted: adds NEW_FREE_BENEFICIARY_15; PC-44656, wanted: adds the seen without credit 17 and 18 markers'
  ),
  row(
    'E22',
    'New free credit beneficiary at 16, accepted consent',
    'existing',
    { ...ACCEPTED_AND_ENABLED, storedMarkers: { alreadySeenAsNotBeneficiary: true } },
    [{ do: 'loadProfile', profile: 'freeBeneficiary16' }],
    'PC-44471, wanted (launch order); PC-44558, wanted: adds NEW_FREE_BENEFICIARY_16; PC-44656, wanted: adds the seen without credit 17 and 18 markers'
  ),
  row(
    'E23',
    'Free credit beneficiary seen on this phone, then the credit 17',
    'PC-44656',
    { ...ACCEPTED_AND_ENABLED, storedMarkers: { alreadySeenAsNotBeneficiary: true } },
    [
      { do: 'loadProfile', profile: 'freeBeneficiary16' },
      { do: 'loadProfile', profile: 'credit17' },
    ],
    'PC-44656, wanted: ACTIVATION_CREDIT_17 after the free credit events (nothing was sent at the credit 17 before)'
  ),
  row(
    'E24',
    'Credit 17 beneficiary, then the credit 18',
    'PC-44656',
    ACCEPTED_AND_ENABLED,
    [
      { do: 'loadProfile', profile: 'credit17' },
      { do: 'loadProfile', profile: 'beneficiary' },
    ],
    'PC-44656, wanted: ACTIVATION_CREDIT_18 only (the credit 17 was already there when first seen)'
  ),
  row(
    'E25',
    'Not beneficiary, then the credit 17',
    'PC-44656',
    ACCEPTED_AND_ENABLED,
    [
      { do: 'loadProfile', profile: 'notBeneficiary' },
      { do: 'loadProfile', profile: 'credit17' },
    ],
    'PC-44656, wanted: ACTIVATION_CREDIT_17 also for a new beneficiary, after NEW_BENEFICIARY_17'
  ),
  row(
    'E26',
    'Credit 17 beneficiary without consent, accepts later',
    'PC-44656',
    { storedConsent: 'none' },
    [{ do: 'loadProfile', profile: 'credit17' }, { do: 'accept' }],
    'PC-44656, wanted: no ACTIVATION_CREDIT_17, the credit was not seen missing before (no catch-up)'
  ),
  row(
    'E27',
    'Free credit beneficiary, then the credit 17 profile loaded twice (refetch)',
    'PC-44656',
    ACCEPTED_AND_ENABLED,
    [
      { do: 'loadProfile', profile: 'freeBeneficiary16' },
      { do: 'loadProfile', profile: 'credit17' },
      { do: 'loadProfile', profile: 'credit17Again' },
    ],
    'PC-44656, wanted: ACTIVATION_CREDIT_17 sent once (the app is rerendered, not relaunched: the stored marker is what blocks a relaunch, see the hook test)'
  ),
  row(
    'E28',
    'Pre-reform credit 15-17, moved by the backend to the credit 17',
    'PC-44656',
    ACCEPTED_AND_ENABLED,
    [
      { do: 'loadProfile', profile: 'preReformUnderage' },
      { do: 'loadProfile', profile: 'credit17' },
    ],
    'PC-44656, wanted: no ACTIVATION_CREDIT_17, the young person did not activate anything'
  ),
  row(
    'E29',
    'Pre-reform credit 15-17, moved to the credit 17, then the credit 18',
    'PC-44656',
    ACCEPTED_AND_ENABLED,
    [
      { do: 'loadProfile', profile: 'preReformUnderage' },
      { do: 'loadProfile', profile: 'credit17' },
      { do: 'loadProfile', profile: 'beneficiary' },
    ],
    'PC-44656, wanted (decision 11/12): ACTIVATION_CREDIT_18, an activation seen after a profile without the credit 18, whether the young person or the backend recredit gives it'
  ),
  row(
    'E30',
    'Young person seen without credit, then a pre-reform credit 15-17, moved later to the credit 17',
    'PC-44656',
    ACCEPTED_AND_ENABLED,
    [
      { do: 'loadProfile', profile: 'notBeneficiary' },
      { do: 'loadProfile', profile: 'preReformUnderage' },
      { do: 'loadProfile', profile: 'credit17' },
    ],
    'PC-44656, wanted (decision 11/12): ACTIVATION_CREDIT_17 once, at the activation of the pre-reform credit'
  ),
  row(
    'E31',
    'Young person seen without credit, cookies refused, credit 17 activated, cookies accepted again',
    'PC-44656',
    ACCEPTED_AND_ENABLED,
    [
      { do: 'loadProfile', profile: 'notBeneficiary' },
      { do: 'refuse' },
      { do: 'loadProfile', profile: 'credit17' },
      { do: 'accept' },
      { do: 'wait', ms: 1000 },
    ],
    'PC-44656, wanted (decision 11/12): no ACTIVATION_CREDIT_17, an activation made while the cookies are refused is never counted'
  ),
  // Deep links (useAdjustDeeplinkAttribution)
  row(
    'D1',
    'First launch opened by an Adjust campaign link, then cookies accepted',
    'existing',
    { storedConsent: 'none', openedByLink: 'campaign' },
    [{ do: 'accept' }],
    'PC-44471, wanted (init order): the link is kept by the SDK, sent once initialized'
  ),
  row(
    'D2',
    'First launch opened by an Adjust campaign link, then cookies refused',
    'existing',
    { storedConsent: 'none', openedByLink: 'campaign' },
    [{ do: 'refuse' }, { do: 'wait', ms: 1000 }],
    'unchanged: the link is kept by the SDK, not initialized at this launch, so not sent (iOS saves it and sends it at a later init, after an acceptance)'
  ),
  row(
    'D3',
    'Password reset link received while the app runs, accepted consent',
    'existing',
    ACCEPTED_AND_ENABLED,
    [{ do: 'receiveLink', link: 'passwordReset' }],
    'PC-44471, wanted (launch order); the link carries a token: never passed to Adjust'
  ),
]

// Mutation probes on the production code (02/12/2026): 19 of 20 make a row fail. Not seen by this table, covered by a
// unit test: isReady set before initSdk (only a synchronous listener would log before the init).
