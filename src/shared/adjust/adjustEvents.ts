export enum AdjustEvents {
  REGISTRATION = 'ae71ok',
  UNDERAGE_REGISTRATION = '65fn2r',
  REGISTRATION_15 = '5shs10',
  REGISTRATION_16 = 'g4yc47',
  REGISTRATION_17 = 'nh95ua',
  REGISTRATION_18 = 'ptmgvr',
  REGISTRATION_1518 = '86ubc7',
  NEW_BENEFICIARY_WITH_REGISTRATION = 'puyt2g',
  NEW_BENEFICIARY = 'uwxaiq',
  NEW_BENEFICIARY_18 = '2mnkxu',
  NEW_BENEFICIARY_17 = 'j5ia2x',
  NEW_FREE_BENEFICIARY = 'sumnv3',
  NEW_FREE_BENEFICIARY_15 = 'ooax19',
  NEW_FREE_BENEFICIARY_16 = 'fhfl72',
  ACTIVATION_CREDIT_17 = 'rhf693',
  ACTIVATION_CREDIT_18 = '1y2u89',
  COMPLETE_BENEFICIARY = 'xkve12',
  COMPLETE_BENEFICIARY_UNDERAGE = '2ddds5',
  COMPLETE_BENEFICIARY_18 = '4bn26d',
  BOOK_OFFER = 'h2vkqv',
  SPECTACLE_VIVANT = 'dybo4s',
}

export interface AdjustEventsStorage {
  adjustRegistrationEventAlreadySent?: boolean
  adjustBeneficiaryEventAlreadySent?: boolean
  alreadySeenAsNotBeneficiary?: boolean
  alreadySeenWithoutCredit17?: boolean
  alreadySeenWithoutCredit18?: boolean
  adjustActivationCredit17EventAlreadySent?: boolean
  adjustActivationCredit18EventAlreadySent?: boolean
}
