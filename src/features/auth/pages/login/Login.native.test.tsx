import React from 'react'

import { BatchProfile } from '__mocks__/@batch.com/react-native-plugin'
import { navigate, popTo, reset, useRoute } from '__mocks__/@react-navigation/native'
import * as API from 'api/api'
import {
  AccountState,
  FavoriteArtistResponse,
  FavoriteOfferResponseV2,
  FavoriteVenueResponse,
  OauthStateResponseV2,
  RecreditType,
  SecondFactor,
  SigninResponseV2,
  SigninResponseV3,
} from 'api/gen'
import { AuthContext } from 'features/auth/context/AuthContext'
import { FavoriteType } from 'features/favorites/enum'
import { favoriteArtistResponseSnap } from 'features/favorites/fixtures/favoriteArtistResponseSnap'
import { favoriteOfferResponseSnap } from 'features/favorites/fixtures/favoriteOfferResponseSnap'
import { favoriteResponseSnap } from 'features/favorites/fixtures/favoriteResponseSnap'
import { favoriteVenueResponseSnap } from 'features/favorites/fixtures/favoriteVenueResponseSnap'
import { StepperOrigin } from 'features/navigation/navigators/RootNavigator/types'
import { UserProfile } from 'features/share/types'
import { FAKE_USER_ID } from 'fixtures/fakeUserId'
import { beneficiaryUser } from 'fixtures/user'
import { analytics } from 'libs/analytics/provider'
import { firebaseAnalytics } from 'libs/firebase/analytics/analytics'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import * as monitoringErrorsModule from 'libs/monitoring/errors'
import { NetworkErrorFixture, UnknownErrorFixture } from 'libs/recaptcha/fixtures'
import { storage } from 'libs/storage'
import { bonificationAmountFallbackValue } from 'shared/credits/defaultCreditByAge'
import { deviceInfoStoreActions } from 'shared/store/deviceInfoStore'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { setSettingsMock } from 'tests/settings/mockSettings'
import { act, fireEvent, render, screen, simulateWebviewMessage, userEvent } from 'tests/utils'
import { SUGGESTION_DELAY_IN_MS } from 'ui/components/inputs/EmailInputWithSpellingHelp/useEmailSpellingHelp'

import { Login } from './Login'

jest.mock('libs/network/NetInfoWrapper')
jest.mock('libs/firebase/analytics/analytics')
jest.mock('libs/monitoring/services')
jest.mock('features/navigation/helpers/usePreviousRouteName')

const mockResetSearch = jest.fn()
jest.mock('features/search/context/SearchWrapper', () => ({
  useSearch: jest.fn(() => ({ resetSearch: mockResetSearch })),
}))

const mockIdentityCheckDispatch = jest.fn()
jest.mock('features/identityCheck/context/SubscriptionContextProvider', () => ({
  useSubscriptionContext: jest.fn(() => ({ dispatch: mockIdentityCheckDispatch })),
}))

const captureMonitoringError = jest.spyOn(monitoringErrorsModule, 'captureMonitoringError')
const apiPostOfferFavoriteSpy = jest.spyOn(API.api, 'postNativeV2MeFavoritesOffers')
const apiPostArtistFavoriteSpy = jest.spyOn(API.api, 'postNativeV2MeFavoritesArtists')
const apiPostVenueFavoriteSpy = jest.spyOn(API.api, 'postNativeV2MeFavoritesVenues')
const apiSignInSpy = jest.spyOn(API.api, 'postNativeV2Signin')
const apiSignInV3Spy = jest.spyOn(API.api, 'postNativeV3Signin')

const MFA_TOKEN = 'mfaToken'

jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})

jest.useFakeTimers()
const user = userEvent.setup()

setSettingsMock({ patchSettingsWith: { isRecaptchaEnabled: false } })

describe('<Login/>', () => {
  beforeEach(() => {
    setFeatureFlags([])
    mockServer.postApi<FavoriteOfferResponseV2>('/v2/me/favorites/offers', favoriteResponseSnap)
    mockServer.postApi<FavoriteArtistResponse>(
      '/v2/me/favorites/artists',
      favoriteArtistResponseSnap
    )
    mockServer.postApi<FavoriteVenueResponse>('/v2/me/favorites/venues', favoriteVenueResponseSnap)
    mockServer.getApi<OauthStateResponseV2>('/v2/oauth/state', {
      oauthStateToken: 'oauth_state_token',
    })
    simulateSignin200(AccountState.ACTIVE)
    mockMeApiCall({ showEligibleCard: false } as UserProfile)
    deviceInfoStoreActions.setDeviceInfo({
      deviceId: 'ad7b7b5a169641e27cadbdb35adad9c4ca23099a',
      source: 'iPhone 13',
      os: 'iOS',
    })
  })

  afterEach(async () => {
    await storage.clear('has_seen_eligible_card')
  })

  it('should render correctly when feature flag is enabled', async () => {
    renderLogin()

    await screen.findByText('Connecte-toi')

    expect(screen).toMatchSnapshot()
  })

  it('should sign in when "Se connecter" is clicked with device info', async () => {
    renderLogin()
    await screen.findByText('Connecte-toi')

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(apiSignInSpy).toHaveBeenCalledWith(
      {
        identifier: 'email@gmail.com',
        password: 'user@AZERTY123',
        deviceInfo: {
          deviceId: 'ad7b7b5a169641e27cadbdb35adad9c4ca23099a',
          os: 'iOS',
          source: 'iPhone 13',
        },
      },
      { credentials: 'omit' }
    )
  })

  it('should display suggestion with a corrected email when the email is mistyped', async () => {
    renderLogin()

    await act(async () => {
      const emailInput = screen.getByTestId('Entrée pour l’email')
      fireEvent.changeText(emailInput, 'john.doe@gmal.com')
    })

    await act(async () => {
      jest.advanceTimersByTime(SUGGESTION_DELAY_IN_MS)
    })

    expect(screen.getByText('Veux-tu plutôt dire john.doe@gmail.com\u00a0?')).toBeOnTheScreen()
  })

  it('should not open reCAPTCHA challenge modal when clicking on login button when feature flag is disabled', async () => {
    renderLogin()
    const recaptchaWebviewModal = screen.queryByTestId('recaptcha-webview-modal')

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(recaptchaWebviewModal).not.toBeOnTheScreen()
  })

  it('should redirect to home WHEN signin is successful', async () => {
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(BatchProfile.identify).toHaveBeenCalledWith(FAKE_USER_ID.toString())
    expect(firebaseAnalytics.setUserId).toHaveBeenCalledWith(FAKE_USER_ID)
    expect(reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'TabNavigator' }] })
    expect(mockResetSearch).toHaveBeenCalledTimes(1)
    expect(mockIdentityCheckDispatch).toHaveBeenNthCalledWith(1, { type: 'INIT' })
  })

  it('should redirect to home WHEN signin is successful with GOOGLE_SSO', async () => {
    mockMeApiCall({ showEligibleCard: false } as UserProfile)
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'TabNavigator' }] })
  })

  it('should redirect to UnlockEighteenCredit WHEN signin is successful and user has not seen eligible card and needs to see it', async () => {
    mockMeApiCall({ showEligibleCard: true } as UserProfile)
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(reset).toHaveBeenCalledWith({
      index: 1,
      routes: [{ name: 'TabNavigator' }, { name: 'UnlockEighteenCredit' }],
    })
    expect(navigate).not.toHaveBeenCalled()
  })

  it('should redirect to BonificationGranted WHEN signin is successful and recreditTypeToShow is BonusCredit and recreditAmountToShow is eq to bonus amount', async () => {
    mockMeApiCall({
      showEligibleCard: true,
      recreditAmountToShow: bonificationAmountFallbackValue,
      recreditTypeToShow: RecreditType.BonusCredit,
    } as UserProfile)
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(reset).toHaveBeenCalledWith({
      index: 1,
      routes: [{ name: 'TabNavigator' }, { name: 'BonificationGranted' }],
    })
  })

  it('should redirect to RecreditBirthdayNotification WHEN signin is successful and user has recreditAmountToShow not null and recreditTypeToShow is not BonusCredit', async () => {
    mockMeApiCall({ showEligibleCard: true, recreditAmountToShow: 3000 } as UserProfile)
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(reset).toHaveBeenCalledWith({
      index: 1,
      routes: [{ name: 'TabNavigator' }, { name: 'RecreditBirthdayNotification' }],
    })
  })

  it('should redirect to RecreditBirthdayNotification WHEN signin is successful and recreditTypeToShow is BonusCredit and recreditAmountToShow is not eq to bonus amount', async () => {
    mockMeApiCall({
      showEligibleCard: true,
      recreditAmountToShow: 3000,
      recreditTypeToShow: RecreditType.BonusCredit,
    } as UserProfile)
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(reset).toHaveBeenCalledWith({
      index: 1,
      routes: [{ name: 'TabNavigator' }, { name: 'RecreditBirthdayNotification' }],
    })
  })

  it('should redirect to SignupConfirmationEmailSent page WHEN signin has failed with EMAIL_NOT_VALIDATED code', async () => {
    simulateSigninEmailNotValidated()
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(navigate).toHaveBeenNthCalledWith(1, 'SignupConfirmationEmailSent', {
      email: 'email@gmail.com',
    })
  })

  it('should redirect to FraudulentSuspendedAccount for inactive account', async () => {
    simulateSignin200(AccountState.INACTIVE)
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(navigate).toHaveBeenNthCalledWith(1, 'FraudulentSuspendedAccount')
  })

  it('should redirect to FraudulentSuspendedAccount for suspended account', async () => {
    simulateSignin200(AccountState.SUSPENDED)
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(navigate).toHaveBeenNthCalledWith(1, 'FraudulentSuspendedAccount')
  })

  it('should redirect to SuspiciousLoginSuspendedAccount for suspended account upon user request', async () => {
    simulateSignin200(AccountState.SUSPENDED_UPON_USER_REQUEST)
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(navigate).toHaveBeenNthCalledWith(1, 'SuspiciousLoginSuspendedAccount')
  })

  it('should redirect to SuspiciousLoginSuspendedAccount for suspended account suspicious login report by user', async () => {
    simulateSignin200(AccountState.SUSPICIOUS_LOGIN_REPORTED_BY_USER)
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(navigate).toHaveBeenNthCalledWith(1, 'SuspiciousLoginSuspendedAccount')
  })

  it('should show appropriate message for waiting for anonymization account', async () => {
    simulateSignin200(AccountState.WAITING_FOR_ANONYMIZATION)
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    const errorMessage = screen.getByText('Ton compte a été supprimé', { hidden: true })

    expect(errorMessage).toBeTruthy()
  })

  it('should show appropriate message if account is deleted', async () => {
    simulateSignin200(AccountState.DELETED)
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    const errorMessage = screen.getByText('Ton compte a été supprimé', { hidden: true })

    expect(errorMessage).toBeTruthy()
  })

  it('should show appropriate message if account is anonymized', async () => {
    simulateSignin200(AccountState.ANONYMIZED)
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    const errorMessage = screen.getByText('Ton compte a été supprimé', { hidden: true })

    expect(errorMessage).toBeTruthy()
  })

  it('should show email error message WHEN invalid e-mail format', async () => {
    renderLogin()

    const emailInput = screen.getByTestId('Entrée pour l’email')

    fireEvent.changeText(emailInput, 'not_valid_email@gmail')
    fireEvent(emailInput, 'onBlur')

    expect(
      await screen.findByText(
        'L’e-mail renseigné est incorrect. Exemple de format attendu : edith.piaf@email.fr',
        { hidden: true }
      )
    ).toBeOnTheScreen()
  })

  it('should show error message and error inputs WHEN signin has failed because of wrong credentials', async () => {
    simulateSigninWrongCredentials()
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(screen.getByText('E-mail ou mot de passe incorrect', { hidden: true })).toBeOnTheScreen()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('should show error message and error inputs WHEN signin has failed because of network failure', async () => {
    // With msw when we make a request that fails because of network error, it raises an error on the console
    // We want to have this error to test if we catch this error correctly
    jest.spyOn(global.console, 'error').mockImplementationOnce(() => null)
    simulateSigninNetworkFailure()
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(
      screen.getByText('Erreur réseau. Tu peux réessayer une fois la connexion réétablie', {
        hidden: true,
      })
    ).toBeOnTheScreen()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('should show specific error message when signin rate limit is exceeded', async () => {
    simulateSigninRateLimitExceeded()
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(
      screen.getByText('Nombre de tentatives dépassé. Réessaye dans 1 minute', { hidden: true })
    ).toBeOnTheScreen()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('should enable login button when both text inputs are filled', async () => {
    renderLogin()
    await screen.findByText('Connecte-toi')

    await fillInputs()

    const connectedButton = screen.getByText('Se connecter')

    expect(connectedButton).toBeEnabled()
  })

  it('should log analytics on render', async () => {
    useRoute.mockReturnValueOnce({ params: { from: StepperOrigin.PROFILE } })
    renderLogin()

    await screen.findByText('Connecte-toi')

    expect(analytics.logStepperDisplayed).toHaveBeenNthCalledWith(1, StepperOrigin.PROFILE, 'Login')
  })

  it('should log analytics when signing in', async () => {
    renderLogin()
    await screen.findByText('Connecte-toi')

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(analytics.logLogin).toHaveBeenCalledWith({ method: 'fromLogin', type: 'email_login' })
  })

  it('should display forced login help message when the query param is given', async () => {
    useRoute.mockReturnValueOnce({ params: { displayForcedLoginHelpMessage: true } })
    renderLogin()

    await screen.findByText('Connecte-toi')

    expect(screen.getByTestId('snackbar-error')).toBeOnTheScreen()
    expect(
      screen.getByText(
        'Pour sécuriser ton pass Culture, tu dois régulièrement confirmer tes identifiants.'
      )
    ).toBeOnTheScreen()
  })

  it('should not log the connexion funnel when OTP login is disabled', async () => {
    renderLogin()

    await fillInputs()
    await user.press(screen.getByText('Se connecter'))

    expect(analytics.logConnexionFunnel).not.toHaveBeenCalled()
  })

  it('should log analytics when displaying forced login help message', async () => {
    useRoute.mockReturnValueOnce({ params: { displayForcedLoginHelpMessage: true } })
    renderLogin()

    await screen.findByText('Connecte-toi')

    expect(analytics.logDisplayForcedLoginHelpMessage).toHaveBeenCalledTimes(1)
  })

  it('should not display the login help message when the query param is not given', async () => {
    renderLogin()

    await screen.findByText('Connecte-toi')

    expect(screen.queryByTestId('snackbar-error')).not.toBeOnTheScreen()
  })

  describe('Login comes from adding an offer to favorite', () => {
    const OFFER_ID = favoriteResponseSnap.offer.id

    beforeEach(() => {
      useRoute.mockReturnValue({ params: { offerId: OFFER_ID, from: StepperOrigin.FAVORITE } }) // first render
    })

    it('should redirect to Offer page when signin is successful', async () => {
      renderLogin()
      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(popTo).toHaveBeenCalledWith('Offer', { id: OFFER_ID }, { merge: true })
    })

    it('should add the previous offer to favorites when signin is successful', async () => {
      simulateAddOfferToFavorites()

      renderLogin()
      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(apiPostOfferFavoriteSpy).toHaveBeenCalledTimes(1)
    })

    it('should log analytics when adding the previous offer to favorites', async () => {
      simulateAddOfferToFavorites()
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(analytics.logHasAddedOfferToFavorites).toHaveBeenCalledWith({
        from: 'login',
        offerId: OFFER_ID,
      })
      expect(analytics.logAddItemToFavorite).toHaveBeenCalledWith({
        from: 'login',
        id: OFFER_ID.toString(),
        type: FavoriteType.OFFER,
      })
    })
  })

  describe('Login comes from adding an artist to favorite', () => {
    const ARTIST_ID = favoriteArtistResponseSnap.artist.id

    beforeEach(() => {
      useRoute.mockReturnValue({ params: { artistId: ARTIST_ID, from: StepperOrigin.FAVORITE } })
    })

    it('should redirect to Artist page when signin is successful', async () => {
      renderLogin()
      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(popTo).toHaveBeenCalledWith('Artist', { id: ARTIST_ID }, { merge: true })
    })

    it('should add the previous artist to favorites when signin is successful', async () => {
      simulateAddArtistToFavorites()

      renderLogin()
      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(apiPostArtistFavoriteSpy).toHaveBeenCalledTimes(1)
    })

    it('should log analytics when adding the previous artist to favorites', async () => {
      simulateAddArtistToFavorites()
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(analytics.logAddItemToFavorite).toHaveBeenCalledWith({
        from: 'login',
        id: ARTIST_ID.toString(),
        type: FavoriteType.ARTIST,
      })
    })
  })

  describe('Login comes from adding a venue to favorite', () => {
    const VENUE_ID = favoriteVenueResponseSnap.venue.id

    beforeEach(() => {
      useRoute.mockReturnValue({ params: { venueId: VENUE_ID, from: StepperOrigin.FAVORITE } })
    })

    it('should redirect to venue page when signin is successful', async () => {
      renderLogin()
      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(popTo).toHaveBeenCalledWith('Venue', { id: VENUE_ID }, { merge: true })
    })

    it('should add the previous venue to favorites when signin is successful', async () => {
      simulateAddVenueToFavorites()

      renderLogin()
      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(apiPostVenueFavoriteSpy).toHaveBeenCalledTimes(1)
    })

    it('should log analytics when adding the previous venue to favorites', async () => {
      simulateAddVenueToFavorites()
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(analytics.logAddItemToFavorite).toHaveBeenCalledWith({
        from: 'login',
        id: VENUE_ID.toString(),
        type: FavoriteType.VENUE,
      })
    })
  })

  describe('Login from offer booking modal', () => {
    const OFFER_ID = favoriteOfferResponseSnap.id

    beforeEach(() => {
      useRoute.mockReturnValue({ params: { offerId: OFFER_ID, from: StepperOrigin.BOOKING } }) // first render
    })

    it('should redirect to the previous offer page and ask to open the booking modal', async () => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(popTo).toHaveBeenCalledWith(
        'Offer',
        { id: OFFER_ID, openModalOnNavigation: true },
        { merge: true }
      )
    })
  })

  describe('Login with ReCatpcha', () => {
    beforeAll(() => setSettingsMock())

    afterAll(() => setSettingsMock({ patchSettingsWith: { isRecaptchaEnabled: false } }))

    it('should not open reCAPTCHA challenge modal before clicking on login button', async () => {
      renderLogin()
      const recaptchaWebviewModal = screen.queryByTestId('recaptcha-webview-modal')

      await fillInputs()

      expect(recaptchaWebviewModal).not.toBeOnTheScreen()
    })

    it('should open reCAPTCHA challenge modal when clicking on login button', async () => {
      renderLogin()

      expect(screen.queryByTestId('recaptcha-webview-modal')).not.toBeOnTheScreen()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(screen.getByTestId('recaptcha-webview-modal')).toBeOnTheScreen()
    })

    it('should disable login button when starting reCAPTCHA challenge', async () => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(screen.getByText('Se connecter')).toBeDisabled()
    })

    it('should login user when reCAPTCHA challenge is successful', async () => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      const recaptchaWebview = screen.getByTestId('recaptcha-webview')
      await simulateWebviewMessage(
        recaptchaWebview,
        '{ "message": "success", "token": "fakeToken" }'
      )

      expect(apiSignInSpy).toHaveBeenCalledWith(
        {
          identifier: 'email@gmail.com',
          password: 'user@AZERTY123',
          token: 'fakeToken',
          deviceInfo: {
            deviceId: 'ad7b7b5a169641e27cadbdb35adad9c4ca23099a',
            os: 'iOS',
            source: 'iPhone 13',
          },
        },
        { credentials: 'omit' }
      )
    })

    it('should display error message on reCAPTCHA failure', async () => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      const recaptchaWebview = screen.getByTestId('recaptcha-webview')
      await simulateWebviewMessage(recaptchaWebview, UnknownErrorFixture)

      expect(
        screen.getByText('Un problème est survenu, réessaie plus tard.', { hidden: true })
      ).toBeOnTheScreen()
    })

    it('should not login user on reCAPTCHA failure', async () => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      const recaptchaWebview = screen.getByTestId('recaptcha-webview')
      await simulateWebviewMessage(recaptchaWebview, UnknownErrorFixture)

      expect(apiSignInSpy).not.toHaveBeenCalled()
    })

    it('should log to Sentry on reCAPTCHA failure', async () => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      const recaptchaWebview = screen.getByTestId('recaptcha-webview')
      await simulateWebviewMessage(recaptchaWebview, UnknownErrorFixture)

      expect(captureMonitoringError).toHaveBeenCalledWith(
        'UnknownError someError',
        'LoginOnRecaptchaError'
      )
    })

    it('should not log to Sentry on reCAPTCHA network error', async () => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      const recaptchaWebview = screen.getByTestId('recaptcha-webview')
      await simulateWebviewMessage(recaptchaWebview, NetworkErrorFixture)

      expect(captureMonitoringError).not.toHaveBeenCalled()
    })

    it('should precise when it is a network failure on reCAPTCHA failure', async () => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      const recaptchaWebview = screen.getByTestId('recaptcha-webview')
      await simulateWebviewMessage(recaptchaWebview, NetworkErrorFixture)

      expect(
        screen.getByText(
          'Un problème est survenu, vérifie ta connexion internet avant de rééssayer.',
          { hidden: true }
        )
      ).toBeOnTheScreen()
    })

    it('should display error message when reCAPTCHA token has expired', async () => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      const recaptchaWebview = screen.getByTestId('recaptcha-webview')
      await simulateWebviewMessage(recaptchaWebview, '{ "message": "expire" }')

      expect(
        screen.getByText('Le token reCAPTCHA a expiré, tu peux réessayer.', { hidden: true })
      ).toBeOnTheScreen()
    })

    it('should not login user when reCAPTCHA token has expired', async () => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      const recaptchaWebview = screen.getByTestId('recaptcha-webview')
      await simulateWebviewMessage(recaptchaWebview, '{ "message": "expire" }')

      expect(apiSignInSpy).not.toHaveBeenCalled()
    })

    it.each(['error', 'expire'])('should enable login button on reCAPTCHA %s', async (reason) => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      const recaptchaWebview = screen.getByTestId('recaptcha-webview')
      await simulateWebviewMessage(recaptchaWebview, `{ "message": "${reason}" }`)

      expect(screen.queryByText('Se connecter')).toBeEnabled()
    })
  })

  describe('Login with OTP', () => {
    beforeEach(() => {
      setFeatureFlags([RemoteStoreFeatureFlags.ENABLE_OTP])
      useRoute.mockReturnValue({ params: {} })
      simulateSigninV3Success()
    })

    it('should sign in with v3 endpoint and device info', async () => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(apiSignInV3Spy).toHaveBeenCalledWith({
        identifier: 'email@gmail.com',
        password: 'user@AZERTY123',
        deviceInfo: {
          deviceId: 'ad7b7b5a169641e27cadbdb35adad9c4ca23099a',
          os: 'iOS',
          source: 'iPhone 13',
        },
      })
      expect(apiSignInSpy).not.toHaveBeenCalled()
    })

    it('should navigate to LoginWithOneTimePassword with the mfa token when signin is successful', async () => {
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(navigate).toHaveBeenCalledWith('LoginWithOneTimePassword', { mfaToken: MFA_TOKEN })
      expect(reset).not.toHaveBeenCalled()
    })

    describe('when login comes with from, offer, artist and venue params', () => {
      beforeEach(() => {
        useRoute.mockReturnValue({
          params: { offerId: 1, artistId: 'artistId', venueId: 2, from: StepperOrigin.FAVORITE },
        })
      })

      it('should forward them to LoginWithOneTimePassword', async () => {
        renderLogin()

        await fillInputs()
        await user.press(screen.getByText('Se connecter'))

        expect(navigate).toHaveBeenCalledWith('LoginWithOneTimePassword', {
          offerId: 1,
          artistId: 'artistId',
          venueId: 2,
          from: StepperOrigin.FAVORITE,
          mfaToken: MFA_TOKEN,
        })
      })
    })

    it('should display wrong credentials error message when signin fails', async () => {
      simulateSigninV3Failure(400, { general: ['Identifiant ou Mot de passe incorrect'] })
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(screen.getByText('E-mail ou mot de passe incorrect')).toBeOnTheScreen()
      expect(navigate).not.toHaveBeenCalledWith('LoginWithOneTimePassword', expect.anything())
    })

    describe('connexion funnel analytics', () => {
      it('should log a successful connexion step when signin is successful', async () => {
        renderLogin()

        await fillInputs()
        await user.press(screen.getByText('Se connecter'))

        expect(analytics.logConnexionFunnel).toHaveBeenCalledWith({
          step: 'connexion',
          attempt: 1,
          status: 'success',
        })
      })

      it('should log a failed connexion step when signin fails', async () => {
        simulateSigninV3Failure(400, { general: ['Identifiant ou Mot de passe incorrect'] })
        renderLogin()

        await fillInputs()
        await user.press(screen.getByText('Se connecter'))

        expect(analytics.logConnexionFunnel).toHaveBeenCalledWith({
          step: 'connexion',
          attempt: 1,
          status: 'error',
        })
      })

      it('should increment the attempt at each signin', async () => {
        simulateSigninV3Failure(400, { general: ['Identifiant ou Mot de passe incorrect'] })
        renderLogin()

        await fillInputs()
        await user.press(screen.getByText('Se connecter'))
        simulateSigninV3Success()
        await user.press(screen.getByText('Se connecter'))

        expect(analytics.logConnexionFunnel).toHaveBeenNthCalledWith(2, {
          step: 'connexion',
          attempt: 2,
          status: 'success',
        })
      })
    })

    it('should display remaining ban time when account is temporarily banned', async () => {
      const NOW_IN_SECONDS = 1_700_000_000
      jest.setSystemTime(NOW_IN_SECONDS * 1000)
      simulateSigninV3Failure(403, { banExpiration: NOW_IN_SECONDS + 120 })
      renderLogin()

      await fillInputs()
      await user.press(screen.getByText('Se connecter'))

      expect(
        screen.getByText('Ce compte est temporairement bloqué. Réessaye dans 2 minutes')
      ).toBeOnTheScreen()
    })

    describe('with reCAPTCHA', () => {
      beforeAll(() => setSettingsMock())

      afterAll(() => setSettingsMock({ patchSettingsWith: { isRecaptchaEnabled: false } }))

      it('should sign in with v3 endpoint and captcha token when reCAPTCHA challenge is successful', async () => {
        renderLogin()

        await fillInputs()
        await user.press(screen.getByText('Se connecter'))

        const recaptchaWebview = screen.getByTestId('recaptcha-webview')
        await simulateWebviewMessage(
          recaptchaWebview,
          '{ "message": "success", "token": "fakeToken" }'
        )

        expect(apiSignInV3Spy).toHaveBeenCalledWith({
          identifier: 'email@gmail.com',
          password: 'user@AZERTY123',
          captchaToken: 'fakeToken',
          deviceInfo: {
            deviceId: 'ad7b7b5a169641e27cadbdb35adad9c4ca23099a',
            os: 'iOS',
            source: 'iPhone 13',
          },
        })
        expect(apiSignInSpy).not.toHaveBeenCalled()
      })
    })
  })
})

const fillInputs = async () => {
  const emailInput = screen.getByTestId('Entrée pour l’email')
  const passwordInput = screen.getByTestId('Mot de passe')
  fireEvent.changeText(emailInput, 'email@gmail.com')
  await act(async () => fireEvent.changeText(passwordInput, 'user@AZERTY123'))
}

function renderLogin() {
  return render(
    reactQueryProviderHOC(
      <AuthContext.Provider
        value={{
          isLoggedIn: true,
          setIsLoggedIn: jest.fn(),
          isUserLoading: false,
          refetchUser: jest.fn(),
          user: beneficiaryUser,
        }}>
        <Login />
      </AuthContext.Provider>
    )
  )
}

function mockMeApiCall(response: UserProfile) {
  mockServer.getApi<UserProfile>('/v1/me', response)
}

function simulateSignin200(accountState: AccountState) {
  mockServer.postApi<SigninResponseV2>('/v2/signin', {
    accessToken: 'accessToken',
    refreshToken: 'refreshToken',
    accountState,
  })
}

function simulateSigninV3Success() {
  mockServer.postApi<SigninResponseV3>('/v3/signin', {
    availableMfas: [{ mfaToken: MFA_TOKEN, type: SecondFactor.OTP_MAIL }],
    expiration: 1_700_000_000,
  })
}

function simulateSigninV3Failure(statusCode: number, data: object) {
  mockServer.postApi('/v3/signin', { responseOptions: { statusCode, data } })
}

function simulateSigninWrongCredentials() {
  mockServer.postApi('/v2/signin', {
    responseOptions: {
      statusCode: 400,
      data: { general: ['Identifiant ou Mot de passe incorrect'] },
    },
  })
}

function simulateSigninRateLimitExceeded() {
  mockServer.postApi('/v2/signin', {
    responseOptions: {
      statusCode: 429,
      data: {
        general: ['Nombre de tentative de connexion dépassé. Veuillez réessayer dans 1 minute.'],
      },
    },
  })
}

function simulateSigninEmailNotValidated() {
  mockServer.postApi('/v2/signin', {
    responseOptions: {
      statusCode: 400,
      data: { code: 'EMAIL_NOT_VALIDATED', general: ['L’email n’a pas été validé.'] },
    },
  })
}

function simulateSigninNetworkFailure() {
  mockServer.postApi('/v2/signin', {
    responseOptions: {
      statusCode: 500,
      data: {
        code: 'NETWORK_REQUEST_FAILED',
        general: ['Erreur réseau. Tu peux réessayer une fois la connexion réétablie'],
      },
    },
  })
}

function simulateAddOfferToFavorites() {
  mockServer.postApi<FavoriteOfferResponseV2>('/v2/me/favorites/offers', favoriteResponseSnap)
}

function simulateAddArtistToFavorites() {
  mockServer.postApi<FavoriteArtistResponse>('/v2/me/favorites/artists', favoriteArtistResponseSnap)
}

function simulateAddVenueToFavorites() {
  mockServer.postApi<FavoriteVenueResponse>('/v2/me/favorites/venues', favoriteVenueResponseSnap)
}
