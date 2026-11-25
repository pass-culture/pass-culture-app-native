import { getBeneficiaryAdjustEvents } from 'features/auth/helpers/getBeneficiaryAdjustEvents'
import { UserCreditType } from 'features/auth/helpers/getCreditType'
import { AdjustEvents } from 'shared/adjust/adjustEvents'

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
