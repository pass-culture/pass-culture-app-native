import { BonificationType } from 'features/bonification/enums'
import {
  BonificationQFRefusedType,
  BonificationDisabilityRefusedType,
} from 'features/bonification/types/BonificationRefusedType'
import { ProfileScreenType } from 'features/identityCheck/pages/profile/types'
import {
  CulturalSurveyRootStackParamList,
  StepperOrigin,
} from 'features/navigation/navigators/RootNavigator/types'

export type SubscriptionStackParamList = {
  // Other
  DisableActivation: undefined
  // Stepper
  Stepper: { from: StepperOrigin } | undefined
  // Profile
  ProfileInformationValidationCreate?: ProfileScreenType
  ProfileInformationValidationUpdate: undefined
  SetEmail: undefined
  SetName?: ProfileScreenType
  SetCityBeforeAddress?: ProfileScreenType
  SetCity?: ProfileScreenType
  SetAddress?: ProfileScreenType
  SetStatus?: ProfileScreenType
  SetProfileBookingError?: { offerId?: number }
  ActivationProfileRecap?: ProfileScreenType
  CheckAddress?: { fromChangeAddress?: boolean }
  NotEligibleForeignCountryExplanation: undefined
  // Identification
  ComeBackLater: undefined
  DMSIntroduction?: { isForeignDMSInformation: boolean }
  ExpiredOrLostID: undefined
  UbbleWebview: { identificationUrl: string }
  IdentityCheckEnd: undefined
  IdentityCheckUnavailable?: { withDMS?: boolean }
  EduConnectForm: undefined
  EduConnectValidation?: {
    firstName?: string
    lastName?: string
    dateOfBirth?: string
    logoutUrl?: string
  }
  SelectIDOrigin: undefined
  SelectIDStatus: undefined
  SelectPhoneStatus: undefined
  IdentificationFork: undefined
  // TODO(PC-12433): this duplicate route is required until we solve PC-12433
  Validation: {
    firstName?: string
    lastName?: string
    dateOfBirth?: string
    logoutUrl?: string
  }
  IdentityCheckPending: undefined
  IdentityCheckDMS: undefined
  // Confirmation
  IdentityCheckHonor: undefined
  BeneficiaryRequestSent: undefined
  BeneficiaryAccountCreated: { from: string }
  FreeBeneficiaryAccountCreated: undefined
  // Errors
  EduConnectErrors: { code?: string; logoutUrl?: string }
  EduConnectErrorsPage: { code?: string; logoutUrl?: string }
  // Bonification
  BonificationBirthDate: undefined
  BonificationBirthPlace?: { bonificationType: BonificationType }
  BonificationDisabilityRefused?: { bonificationRefusedType: BonificationDisabilityRefusedType }
  BonificationError?: { bonificationType: BonificationType }
  BonificationExplanations: undefined
  BonificationFamilyQuotientRefused?: { bonificationRefusedType: BonificationQFRefusedType }
  BonificationNames: undefined
  BonificationRecap?: { bonificationType: BonificationType }
  BonificationRequiredInformation?: { bonificationType: BonificationType }
  BonificationTitle: undefined
} & CulturalSurveyRootStackParamList

export type SubscriptionStackRouteName = keyof SubscriptionStackParamList
