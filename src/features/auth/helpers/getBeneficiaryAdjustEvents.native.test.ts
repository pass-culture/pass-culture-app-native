import {
  getActivationCreditAdjustEvents,
  getBeneficiaryAdjustEvents,
  getSentBeneficiaryEventMarkers,
  getSeenWithoutCreditMarkers,
} from 'features/auth/helpers/getBeneficiaryAdjustEvents'
import { UserCreditType } from 'features/auth/helpers/getCreditType'
import { AdjustEvents, AdjustEventsStorage } from 'shared/adjust/adjustEvents'

type AdjustEventName = keyof typeof AdjustEvents

type Case = {
  creditType: UserCreditType
  age?: number
  events: AdjustEventName[]
}

const toAdjustEvents = (events: AdjustEventName[]) => events.map((name) => AdjustEvents[name])

describe('getBeneficiaryAdjustEvents', () => {
  describe('when user is an existing beneficiary', () => {
    it.each`
      creditType                       | age          | events
      ${UserCreditType.CREDIT_V3_FREE} | ${15}        | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_UNDERAGE']}
      ${UserCreditType.CREDIT_V3_17}   | ${17}        | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_UNDERAGE']}
      ${UserCreditType.CREDIT_V3_18}   | ${18}        | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_18']}
      ${UserCreditType.CREDIT_V3_18}   | ${19}        | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_18']}
      ${UserCreditType.CREDIT_V3_FREE} | ${undefined} | ${['COMPLETE_BENEFICIARY']}
    `(
      'should return $events for $creditType credit when user age is $age',
      ({ creditType, age, events }: Case) => {
        expect(
          getBeneficiaryAdjustEvents({
            creditType,
            age,
            isNewBeneficiary: false,
            hasRegisteredOnThisInstallation: false,
          })
        ).toEqual(toAdjustEvents(events))
      }
    )
  })

  describe('when user has just become beneficiary', () => {
    it.each`
      creditType                        | age          | events
      ${UserCreditType.CREDIT_V3_FREE}  | ${15}        | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_UNDERAGE', 'NEW_BENEFICIARY', 'NEW_FREE_BENEFICIARY', 'NEW_FREE_BENEFICIARY_15']}
      ${UserCreditType.CREDIT_V3_FREE}  | ${16}        | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_UNDERAGE', 'NEW_BENEFICIARY', 'NEW_FREE_BENEFICIARY', 'NEW_FREE_BENEFICIARY_16']}
      ${UserCreditType.CREDIT_V3_FREE}  | ${17}        | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_UNDERAGE', 'NEW_BENEFICIARY', 'NEW_FREE_BENEFICIARY']}
      ${UserCreditType.CREDIT_V3_FREE}  | ${undefined} | ${['COMPLETE_BENEFICIARY', 'NEW_BENEFICIARY', 'NEW_FREE_BENEFICIARY']}
      ${UserCreditType.CREDIT_V3_17}    | ${17}        | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_UNDERAGE', 'NEW_BENEFICIARY', 'NEW_BENEFICIARY_17']}
      ${UserCreditType.CREDIT_V3_17}    | ${18}        | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_18', 'NEW_BENEFICIARY', 'NEW_BENEFICIARY_17']}
      ${UserCreditType.CREDIT_V3_18}    | ${18}        | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_18', 'NEW_BENEFICIARY', 'NEW_BENEFICIARY_18']}
      ${UserCreditType.CREDIT_V2_18}    | ${18}        | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_18', 'NEW_BENEFICIARY', 'NEW_BENEFICIARY_18']}
      ${UserCreditType.CREDIT_V2_15_17} | ${16}        | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_UNDERAGE', 'NEW_BENEFICIARY']}
    `(
      'should return $events for $creditType credit when user age is $age',
      ({ creditType, age, events }: Case) => {
        expect(
          getBeneficiaryAdjustEvents({
            creditType,
            age,
            isNewBeneficiary: true,
            hasRegisteredOnThisInstallation: false,
          })
        ).toEqual(toAdjustEvents(events))
      }
    )
  })

  describe('when user has registered on this installation', () => {
    it.each`
      creditType                     | age   | isNewBeneficiary | events
      ${UserCreditType.CREDIT_V3_18} | ${18} | ${false}         | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_18', 'NEW_BENEFICIARY_WITH_REGISTRATION']}
      ${UserCreditType.CREDIT_V3_18} | ${18} | ${true}          | ${['COMPLETE_BENEFICIARY', 'COMPLETE_BENEFICIARY_18', 'NEW_BENEFICIARY', 'NEW_BENEFICIARY_18', 'NEW_BENEFICIARY_WITH_REGISTRATION']}
    `(
      'should return $events for $creditType credit when user age is $age and isNewBeneficiary is $isNewBeneficiary',
      ({ creditType, age, isNewBeneficiary, events }: Case & { isNewBeneficiary: boolean }) => {
        expect(
          getBeneficiaryAdjustEvents({
            creditType,
            age,
            isNewBeneficiary,
            hasRegisteredOnThisInstallation: true,
          })
        ).toEqual(toAdjustEvents(events))
      }
    )
  })
})

describe('getActivationCreditAdjustEvents', () => {
  it.each`
    hasActivatedCredit17 | hasActivatedCredit18 | storedFlags                                                                             | events
    ${true}              | ${false}             | ${{ alreadySeenWithoutCredit17: true }}                                                 | ${['ACTIVATION_CREDIT_17']}
    ${false}             | ${true}              | ${{ alreadySeenWithoutCredit18: true }}                                                 | ${['ACTIVATION_CREDIT_18']}
    ${true}              | ${false}             | ${{}}                                                                                   | ${[]}
    ${false}             | ${true}              | ${{ alreadySeenWithoutCredit17: true }}                                                 | ${[]}
    ${true}              | ${false}             | ${{ alreadySeenWithoutCredit17: true, adjustActivationCredit17EventAlreadySent: true }} | ${[]}
    ${false}             | ${true}              | ${{ alreadySeenWithoutCredit18: true, adjustActivationCredit18EventAlreadySent: true }} | ${[]}
    ${false}             | ${false}             | ${{ alreadySeenWithoutCredit17: true, alreadySeenWithoutCredit18: true }}               | ${[]}
  `(
    'should return $events when credit 17 is $hasActivatedCredit17, credit 18 is $hasActivatedCredit18 and stored flags are $storedFlags',
    ({
      hasActivatedCredit17,
      hasActivatedCredit18,
      storedFlags,
      events,
    }: {
      hasActivatedCredit17: boolean
      hasActivatedCredit18: boolean
      storedFlags: AdjustEventsStorage
      events: AdjustEventName[]
    }) => {
      expect(
        getActivationCreditAdjustEvents({
          hasActivatedCredit17,
          hasActivatedCredit18,
          adjustEventsStorage: storedFlags,
        })
      ).toEqual(toAdjustEvents(events))
    }
  )
})

describe('getSeenWithoutCreditMarkers', () => {
  it.each`
    hasActivatedCredit17 | hasActivatedCredit18 | hasPreReformUnderageCredit | markers
    ${false}             | ${false}             | ${false}                   | ${{ alreadySeenWithoutCredit17: true, alreadySeenWithoutCredit18: true }}
    ${true}              | ${false}             | ${false}                   | ${{ alreadySeenWithoutCredit18: true }}
    ${false}             | ${true}              | ${false}                   | ${{}}
    ${false}             | ${false}             | ${true}                    | ${{ alreadySeenWithoutCredit18: true }}
  `(
    'should return $markers when credit 17 is $hasActivatedCredit17, credit 18 is $hasActivatedCredit18 and pre-reform credit is $hasPreReformUnderageCredit',
    ({
      markers,
      ...activatedCredits
    }: {
      hasActivatedCredit17: boolean
      hasActivatedCredit18: boolean
      hasPreReformUnderageCredit: boolean
      markers: AdjustEventsStorage
    }) => {
      expect(getSeenWithoutCreditMarkers(activatedCredits)).toEqual(markers)
    }
  )
})

describe('getSentBeneficiaryEventMarkers', () => {
  it.each`
    beneficiaryEvents                      | activationEvents                                                          | markers
    ${[]}                                  | ${[]}                                                                     | ${{}}
    ${[AdjustEvents.COMPLETE_BENEFICIARY]} | ${[]}                                                                     | ${{ adjustBeneficiaryEventAlreadySent: true }}
    ${[]}                                  | ${[AdjustEvents.ACTIVATION_CREDIT_17]}                                    | ${{ adjustActivationCredit17EventAlreadySent: true }}
    ${[]}                                  | ${[AdjustEvents.ACTIVATION_CREDIT_18]}                                    | ${{ adjustActivationCredit18EventAlreadySent: true }}
    ${[AdjustEvents.COMPLETE_BENEFICIARY]} | ${[AdjustEvents.ACTIVATION_CREDIT_17, AdjustEvents.ACTIVATION_CREDIT_18]} | ${{ adjustBeneficiaryEventAlreadySent: true, adjustActivationCredit17EventAlreadySent: true, adjustActivationCredit18EventAlreadySent: true }}
  `('marks only events that were sent', ({ beneficiaryEvents, activationEvents, markers }) => {
    expect(getSentBeneficiaryEventMarkers(beneficiaryEvents, activationEvents)).toEqual(markers)
  })
})
