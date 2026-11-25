import { UserCreditType } from 'features/auth/helpers/getCreditType'
import { AdjustEvents } from 'shared/adjust/adjustEvents'

type BeneficiaryAdjustEventsParams = {
  creditType: UserCreditType
  age?: number
  isNewBeneficiary: boolean
  hasRegisteredOnThisInstallation: boolean
}

const FREE_BENEFICIARY_EVENT_BY_AGE: Partial<Record<number, AdjustEvents>> = {
  15: AdjustEvents.NEW_FREE_BENEFICIARY_15,
  16: AdjustEvents.NEW_FREE_BENEFICIARY_16,
}

const NEW_BENEFICIARY_EVENT_BY_CREDIT_TYPE: Partial<Record<UserCreditType, AdjustEvents>> = {
  [UserCreditType.CREDIT_V3_17]: AdjustEvents.NEW_BENEFICIARY_17,
  [UserCreditType.CREDIT_V3_18]: AdjustEvents.NEW_BENEFICIARY_18,
  [UserCreditType.CREDIT_V2_18]: AdjustEvents.NEW_BENEFICIARY_18,
}

const getCompleteBeneficiaryEvents = (age?: number): AdjustEvents[] => {
  if (age === undefined) return [AdjustEvents.COMPLETE_BENEFICIARY]
  return [
    AdjustEvents.COMPLETE_BENEFICIARY,
    age < 18 ? AdjustEvents.COMPLETE_BENEFICIARY_UNDERAGE : AdjustEvents.COMPLETE_BENEFICIARY_18,
  ]
}

const getNewBeneficiaryEvents = (creditType: UserCreditType, age?: number): AdjustEvents[] => {
  const events = [AdjustEvents.NEW_BENEFICIARY]

  if (creditType === UserCreditType.CREDIT_V3_FREE) {
    events.push(AdjustEvents.NEW_FREE_BENEFICIARY)
    const freeBeneficiaryAgeEvent =
      age === undefined ? undefined : FREE_BENEFICIARY_EVENT_BY_AGE[age]
    if (freeBeneficiaryAgeEvent) events.push(freeBeneficiaryAgeEvent)
  }

  const creditTypeEvent = NEW_BENEFICIARY_EVENT_BY_CREDIT_TYPE[creditType]
  if (creditTypeEvent) events.push(creditTypeEvent)

  return events
}

export const getBeneficiaryAdjustEvents = ({
  creditType,
  age,
  isNewBeneficiary,
  hasRegisteredOnThisInstallation,
}: BeneficiaryAdjustEventsParams): AdjustEvents[] => [
  ...getCompleteBeneficiaryEvents(age),
  ...(isNewBeneficiary ? getNewBeneficiaryEvents(creditType, age) : []),
  ...(hasRegisteredOnThisInstallation ? [AdjustEvents.NEW_BENEFICIARY_WITH_REGISTRATION] : []),
]
