import React from 'react'
import { ErrorBoundary } from 'react-error-boundary'

import { navigate } from '__mocks__/@react-navigation/native'
import { ApiError } from 'api/ApiError'
import {
  BannerName,
  BannerResponse,
  IdentityCheckMethod,
  QFBonificationStatus,
  SubscriptionStatus,
  SubscriptionStepperResponseV3,
} from 'api/gen'
import { HttpError } from 'api/HttpError'
import { UserEligibilityType } from 'features/auth/helpers/getEligibilityType'
import { UserStatusType } from 'features/auth/helpers/getStatusType'
import { AsyncErrorBoundaryWithoutNavigation } from 'features/errors/pages/AsyncErrorBoundaryWithoutNavigation'
import { HomeBanner } from 'features/home/components/modules/banners/HomeBanner'
import { subscriptionStepperFixture } from 'features/identityCheck/fixtures/subscriptionStepperFixture'
import { beneficiaryUser, eligibleUser, underageBeneficiaryUser } from 'fixtures/user'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { GeolocPermissionState } from 'libs/location/location'
import { defaultLocationState, locationActions, useLocation } from 'libs/location/location.store'
import { eventMonitoring } from 'libs/monitoring/services'
import { QueryKeys } from 'libs/queryKeys'
import { useGetDepositAmountsByAge } from 'shared/user/useGetDepositAmountsByAge'
import { mockAuthContextWithUser } from 'tests/AuthContextUtils'
import { mockServer } from 'tests/mswServer'
import { queryCache, reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, render, screen, userEvent, waitFor } from 'tests/utils'

jest.mock('libs/network/NetInfoWrapper')
jest.mock('libs/firebase/analytics/analytics')
jest.mock('libs/jwt/jwt')
jest.mock('features/auth/context/AuthContext', () => ({
  useAuthContext: jest.fn(() => ({ isLoggedIn: true })),
}))

jest.mock('shared/user/useGetDepositAmountsByAge')
const mockDepositAmounts = jest.mocked(useGetDepositAmountsByAge)

jest.mock('@react-native-firebase/firestore')

jest.useFakeTimers()

describe('<HomeBanner/>', () => {
  beforeEach(() => {
    setFeatureFlags()
    useLocation.setState(defaultLocationState)
    locationActions.setPermissionState(GeolocPermissionState.GRANTED)
    mockDepositAmounts.mockReturnValue(undefined)
  })

  describe('when simplified activation is disabled', () => {
    beforeEach(() => {
      setFeatureFlags([])
    })

    it('should navigate to Stepper when user is eligible and underageBeneficiary', async () => {
      mockAuthContextWithUser(underageBeneficiaryUser, { persist: true })
      mockServer.getApi<SubscriptionStepperResponseV3>('/v3/subscription/stepper', {
        ...subscriptionStepperFixture,
        underageOkIdentityCheckMethod: IdentityCheckMethod.ubble,
      })
      mockBannerFromBackend({
        banner: {
          name: BannerName.activation_banner,
          title: 'Active ton crédit',
          text: 'Continuer',
        },
      })

      renderHomeBanner({})
      await userEvent
        .setup()
        .press(
          await screen.findByLabelText(
            'Débloque ton crédit pour bénéficier du pass Culture Continuer'
          )
        )

      expect(navigate.mock.calls.at(-1)).toEqual([
        'SubscriptionStackNavigator',
        { screen: 'Stepper', params: { from: 'home' } },
      ])
    })
  })

  describe('when simplified activation is enabled', () => {
    beforeEach(() => {
      setFeatureFlags([RemoteStoreFeatureFlags.WIP_SIMPLIFIED_ACTIVATION_18])
    })

    it('should navigate to UnlockEighteenCredit when user has an underageOkIdentityCheckMethod, is eligible and underageBeneficiary', async () => {
      mockAuthContextWithUser(
        {
          ...underageBeneficiaryUser,
          eligibilityType: UserEligibilityType.ELIGIBLE_CREDIT_V3_18,
          domainsCredit: { all: { initial: 5000, remaining: 0 } },
        },
        { persist: true }
      )
      mockServer.getApi<SubscriptionStepperResponseV3>('/v3/subscription/stepper', {
        ...subscriptionStepperFixture,
        underageOkIdentityCheckMethod: IdentityCheckMethod.dms,
      })
      mockBannerFromBackend({
        banner: {
          name: BannerName.activation_banner,
          title: 'Active ton crédit',
          text: 'Continuer',
        },
      })

      renderHomeBanner({})
      await userEvent
        .setup()
        .press(
          await screen.findByLabelText(
            'Débloque ton crédit pour bénéficier du pass Culture Continuer'
          )
        )

      expect(navigate.mock.calls.at(-1)).toEqual(['UnlockEighteenCredit'])
    })

    it('should navigate to Stepper when user is not underageBeneficiary', async () => {
      mockAuthContextWithUser(eligibleUser, { persist: true })
      mockServer.getApi<SubscriptionStepperResponseV3>('/v3/subscription/stepper', {
        ...subscriptionStepperFixture,
        underageOkIdentityCheckMethod: null,
      })
      mockBannerFromBackend({
        banner: {
          name: BannerName.activation_banner,
          title: 'Active ton crédit',
          text: 'Continuer',
        },
      })

      renderHomeBanner({})
      await userEvent
        .setup()
        .press(
          await screen.findByLabelText(
            'Débloque ton crédit pour bénéficier du pass Culture Continuer'
          )
        )

      expect(navigate.mock.calls.at(-1)).toEqual([
        'SubscriptionStackNavigator',
        { screen: 'Stepper', params: { from: 'home' } },
      ])
    })
  })

  describe('when feature flag showRemoteGenericBanner is enabled', () => {
    beforeEach(() => {
      setFeatureFlags([
        {
          featureFlag: RemoteStoreFeatureFlags.SHOW_REMOTE_GENERIC_BANNER,
          options: {
            title: 'title 1',
            subtitleMobile: 'subtitleMobile 1',
            subtitleWeb: 'subtitleWeb 1',
            redirectionUrl: 'https://www.test.fr',
            redirectionType: 'store',
          },
        },
      ])
    })

    it('should display force update banner', async () => {
      mockSubscriptionStepper()
      mockBannerFromBackend({
        banner: {
          name: BannerName.retry_identity_check_banner,
          title: 'Retente ubble',
          text: 'pour débloquer ton crédit',
        },
      })
      renderHomeBanner({})
      const remoteBanner = await screen.findByText('title 1')

      expect(remoteBanner).toBeOnTheScreen()
    })
  })

  describe('when feature flag showTechnicalProblemBanner is enabled', () => {
    beforeEach(() => {
      setFeatureFlags([
        {
          featureFlag: RemoteStoreFeatureFlags.SHOW_TECHNICAL_PROBLEM_BANNER,
          options: {
            severity: 'error',
            label: 'Problème technique',
            message: 'Nous rencontrons des difficultés',
          },
        },
      ])
    })

    it('should display technical problem banner', async () => {
      mockSubscriptionStepper()
      mockBannerFromBackend({ banner: null })

      renderHomeBanner({})
      const technicalBanner = await screen.findByText('Problème technique')

      expect(technicalBanner).toBeOnTheScreen()
      expect(screen.getByText('Nous rencontrons des difficultés')).toBeOnTheScreen()
    })
  })

  describe('user is not logged in', () => {
    it('should display SignupBanner when user is not logged in', async () => {
      mockSubscriptionStepper()
      mockBannerFromBackend({
        banner: {
          name: BannerName.geolocation_banner,
          title: 'Géolocalise-toi',
          text: 'Pour trouver des offres autour de toi.',
        },
      })

      renderHomeBanner({ isLoggedIn: false })
      await act(async () => {})

      expect(screen.getByText('Débloque ton crédit')).toBeOnTheScreen()
    })
  })

  describe('user is logged in', () => {
    it('should display activation banner with Unlock icon when banner api call return activation banner', async () => {
      mockSubscriptionStepperWithoutNextStep()
      mockBannerFromBackend({
        banner: {
          name: BannerName.activation_banner,
          text: 'à dépenser sur l’application',
          title: 'Débloque tes 1000\u00a0€',
        },
      })

      renderHomeBanner({})
      await screen.findByText('Débloque tes 1000\u00a0€')

      expect(screen.getByTestId('Unlock')).toBeOnTheScreen()
    })

    it('should display activation banner with ArrowAgain icon when banner api call return retry_identity_check_banner', async () => {
      mockSubscriptionStepperWithoutNextStep()
      mockBannerFromBackend({
        banner: {
          name: BannerName.retry_identity_check_banner,
          title: 'Retente ubble',
          text: 'pour débloquer ton crédit',
        },
      })

      renderHomeBanner({})
      await screen.findByText('Retente ubble')

      expect(screen.getByTestId('ArrowAgain')).toBeOnTheScreen()
    })

    it('should display activation banner with BirthdayCake icon when banner api call return transition_17_18_banner', async () => {
      mockSubscriptionStepperWithoutNextStep()
      mockBannerFromBackend({
        banner: {
          name: BannerName.transition_17_18_banner,
          title: 'Débloque tes 600\u00a0€',
          text: 'Confirme tes informations',
        },
      })

      renderHomeBanner({})
      await screen.findByText('Débloque tes 600\u00a0€')

      expect(screen.getByTestId('BirthdayCake')).toBeOnTheScreen()
    })

    it('should report a bad request from the banner API', async () => {
      mockSubscriptionStepper()
      mockServer.getApi<BannerResponse>('/v1/banner', {
        responseOptions: {
          statusCode: 400,
          data: {},
        },
      })

      renderHomeBanner({})

      await waitFor(() =>
        expect(eventMonitoring.captureException).toHaveBeenCalledWith(expect.any(ApiError))
      )
    })

    it('should not report a network failure when the banner handles the error', async () => {
      mockSubscriptionStepper()
      mockServer.getApi<BannerResponse>('/v1/banner', {
        responseOptions: { statusCode: 'network-error' },
      })

      renderHomeBanner({})

      await waitFor(() =>
        expect(
          queryCache.find({ queryKey: [QueryKeys.HOME_BANNER], exact: false })?.state.error
        ).toBeInstanceOf(HttpError)
      )

      // React Query schedules the notification to the banner after updating its cache.
      await act(async () => {
        await jest.runOnlyPendingTimersAsync()
      })

      expect(eventMonitoring.captureException).not.toHaveBeenCalled()
    })

    it('should show the error page without reporting a network failure when the query throws', async () => {
      mockSubscriptionStepper()
      mockServer.getApi<BannerResponse>('/v1/banner', {
        responseOptions: { statusCode: 'network-error' },
      })
      const consoleError = jest.spyOn(console, 'error').mockImplementationOnce(() => undefined)

      try {
        render(
          <ErrorBoundary FallbackComponent={AsyncErrorBoundaryWithoutNavigation}>
            <HomeBanner isLoggedIn />
          </ErrorBoundary>,
          {
            wrapper: ({ children }) =>
              reactQueryProviderHOC(children, (client) =>
                client.setQueryDefaults([QueryKeys.HOME_BANNER], { throwOnError: true })
              ),
          }
        )

        expect(await screen.findByText('Réessayer')).toBeOnTheScreen()
        expect(eventMonitoring.captureException).not.toHaveBeenCalled()
      } finally {
        consoleError.mockRestore()
      }
    })

    it('should show bonification banner if user is eligible', async () => {
      setFeatureFlags([RemoteStoreFeatureFlags.ENABLE_BONIFICATION])
      mockSubscriptionStepper()
      mockBannerFromBackend({
        banner: {
          name: BannerName.activation_banner,
          text: 'à dépenser sur l’application',
          title: 'Débloque tes 1000\u00a0€',
        },
      })
      mockAuthContextWithUser(
        {
          ...beneficiaryUser,
          qfBonificationStatus: QFBonificationStatus.eligible,
        },
        { persist: true }
      )

      renderHomeBanner({})

      expect(screen.getByText('Bonus de 50\u00a0€')).toBeOnTheScreen()
    })

    it('should not show bonification banner if user has no status', async () => {
      setFeatureFlags([RemoteStoreFeatureFlags.ENABLE_BONIFICATION])

      mockSubscriptionStepper()
      mockBannerFromBackend({
        banner: {
          name: BannerName.activation_banner,
          text: 'à dépenser sur l’application',
          title: 'Débloque tes 1000\u00a0€',
        },
      })
      mockAuthContextWithUser(
        {
          ...beneficiaryUser,
          qfBonificationStatus: undefined,
        },
        { persist: true }
      )

      renderHomeBanner({})

      expect(screen.queryByText('Bonus de 50\u00a0€')).not.toBeOnTheScreen()
    })

    it('should not show bonification banner if user has received bonus', async () => {
      setFeatureFlags([RemoteStoreFeatureFlags.ENABLE_BONIFICATION])

      mockSubscriptionStepper()
      mockBannerFromBackend({
        banner: {
          name: BannerName.activation_banner,
          text: 'à dépenser sur l’application',
          title: 'Débloque tes 1000\u00a0€',
        },
      })
      mockAuthContextWithUser(
        {
          ...beneficiaryUser,
          qfBonificationStatus: QFBonificationStatus.granted,
        },
        { persist: true }
      )

      renderHomeBanner({})

      expect(screen.queryByText('Bonus de 50\u00a0€')).not.toBeOnTheScreen()
    })

    it('should display FreeBeneficiaryBanner when user is eligible and has to complete subscription', async () => {
      mockSubscriptionStepper()
      mockBannerFromBackend({
        banner: {
          name: BannerName.activation_banner,
          text: 'à dépenser sur l’application',
          title: 'Débloque tes 1000\u00a0€',
        },
      })
      mockAuthContextWithUser(
        {
          ...beneficiaryUser,
          statusType: UserStatusType.ELIGIBLE,
          eligibilityType: UserEligibilityType.ELIGIBLE_CREDIT_V3_15_16,
          subscriptionStatus: SubscriptionStatus.has_to_complete_subscription,
        },
        { persist: true }
      )

      renderHomeBanner({})

      expect(await screen.findByText('Profite d\u2019offres gratuites')).toBeOnTheScreen()
      expect(screen.getByText('Complète ton profil pour y accéder.')).toBeOnTheScreen()
    })
  })
})

function renderHomeBanner({ isLoggedIn = true }: { isLoggedIn?: boolean }) {
  return render(<HomeBanner isLoggedIn={isLoggedIn} />, {
    wrapper: ({ children }) => reactQueryProviderHOC(children),
  })
}
const mockBannerFromBackend = (banner: BannerResponse) => {
  mockServer.getApi<BannerResponse>('/v1/banner', {
    responseOptions: {
      data: banner,
    },
    requestOptions: { persist: true },
  })
}

const mockSubscriptionStepper = () => {
  mockServer.getApi<SubscriptionStepperResponseV3>(
    '/v3/subscription/stepper',
    subscriptionStepperFixture
  )
}

const mockSubscriptionStepperWithoutNextStep = () => {
  mockServer.getApi<SubscriptionStepperResponseV3>('/v3/subscription/stepper', {
    ...subscriptionStepperFixture,
    nextSubscriptionStep: null,
  })
}
