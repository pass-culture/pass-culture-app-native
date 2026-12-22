import { Route } from '@react-navigation/native'
import { NativeStackNavigationOptions } from '@react-navigation/native-stack'
import React, { useEffect, Suspense, lazy } from 'react'
import { Platform } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import styled, { useTheme } from 'styled-components/native'
import { v4 as uuidv4 } from 'uuid'

import { AnalyticsDebuggerModal } from 'features/analyticsDebugger/components/AnalyticsDebuggerModal'
import { Artist } from 'features/artist/pages/Artist'
import { ArtistWebview } from 'features/artist/pages/ArtistWebview'
import { useAuthContext } from 'features/auth/context/AuthContext'
import { AppleSSOCallback } from 'features/auth/pages/AppleSSOCallback'
import { ForgottenPassword } from 'features/auth/pages/forgottenPassword/ForgottenPassword/ForgottenPassword'
import { ReinitializePassword } from 'features/auth/pages/forgottenPassword/ReinitializePassword/ReinitializePassword'
import { ResetPasswordEmailSent } from 'features/auth/pages/forgottenPassword/ResetPasswordEmailSent/ResetPasswordEmailSent'
import { ResetPasswordExpiredLink } from 'features/auth/pages/forgottenPassword/ResetPasswordExpiredLink/ResetPasswordExpiredLink'
import { Login } from 'features/auth/pages/login/Login'
import { LoginMethods } from 'features/auth/pages/login/LoginMethods'
import { LoginMethodsWithLastLoginInfo } from 'features/auth/pages/login/LoginMethodsWithLastLoginInfo'
import { LoginWithOneTimePassword } from 'features/auth/pages/login/LoginWithOneTimePassword/LoginWithOneTimePassword'
import { OneTimePasswordLimit } from 'features/auth/pages/login/OneTimePasswordLimit'
import { AccountCreated } from 'features/auth/pages/signup/AccountCreated/AccountCreated'
import { AfterSignupEmailValidationBuffer } from 'features/auth/pages/signup/AfterSignupEmailValidationBuffer/AfterSignupEmailValidationBuffer'
import { NotYetUnderageEligibility } from 'features/auth/pages/signup/NotYetUnderageEligibility/NotYetUnderageEligibility'
import { SignupConfirmationEmailSentPage } from 'features/auth/pages/signup/SignupConfirmationEmailSent/SignupConfirmationEmailSentPage'
import { SignupConfirmationExpiredLink } from 'features/auth/pages/signup/SignupConfirmationExpiredLink/SignupConfirmationExpiredLink'
import { SignupForm } from 'features/auth/pages/signup/SignupForm'
import { SignupMethods } from 'features/auth/pages/signup/SignupMethods/SignupMethods'
import { VerifyEligibility } from 'features/auth/pages/signup/VerifyEligiblity/VerifyEligibility'
import { AccountReactivationSuccess } from 'features/auth/pages/suspendedAccount/AccountReactivationSuccess/AccountReactivationSuccess'
import { FraudulentSuspendedAccount } from 'features/auth/pages/suspendedAccount/FraudulentSuspendedAccount/FraudulentSuspendedAccount'
import { BonificationGranted } from 'features/bonification/pages/BonificationGranted'
import { BookingDetails } from 'features/bookings/pages/BookingDetails/BookingDetails'
import { CinemaScreeningDetailsModal } from 'features/bookings/pages/CinemaScreeningDetailsModal/CinemaScreeningDetailsModal'
import { BookingConfirmation } from 'features/bookOffer/pages/BookingConfirmation'
import { ClubAdvices } from 'features/clubAdvices/pages/ClubAdvices/ClubAdvices'
import { PrivacyPolicy } from 'features/cookies/pages/PrivacyPolicy'
import { withAsyncErrorBoundary } from 'features/errors/hocs/withAsyncErrorBoundary'
import { BannedCountryError } from 'features/errors/pages/BannedCountryError'
import { IncorrectLink } from 'features/errors/pages/IncorrectLink'
import { FavoritesSorts } from 'features/favorites/pages/FavoritesSorts'
import { ThematicHome } from 'features/home/pages/ThematicHome'
import { VideoModulePage } from 'features/home/pages/VideoModulePage'
import { RecreditBirthdayNotification } from 'features/identityCheck/pages/confirmation/RecreditedNotification'
import { UnlockEighteenCredit } from 'features/identityCheck/pages/UnlockEighteenCredit'
import { DeeplinksGenerator } from 'features/internal/pages/DeeplinksGenerator'
import { UTMParameters } from 'features/internal/pages/UTMParameters'
import { HomeLocationModal } from 'features/location/components/HomeLocationModal'
import { SearchLocationModal } from 'features/location/components/SearchLocationModal'
import { VenueMapLocationModal } from 'features/location/components/VenueMapLocationModal'
import { MainLandmark } from 'features/navigation/navigators/MainLandmark'
import { AccessibleTabBar } from 'features/navigation/navigators/RootNavigator/Header/AccessibleTabBar'
import { withAuthProtection } from 'features/navigation/navigators/RootNavigator/linking/withAuthProtection'
import { RootScreenNames } from 'features/navigation/navigators/RootNavigator/types'
import { useInitialScreen } from 'features/navigation/navigators/RootNavigator/useInitialScreenConfig'
import { useShowMandatoryUpdatePersonalData } from 'features/navigation/navigators/RootNavigator/useShowMandatoryUpdatePersonalData'
import { withWebWrapper } from 'features/navigation/navigators/RootNavigator/withWebWrapper'
import { BottomTabScreen } from 'features/navigation/navigators/TabNavigator/TabStackNavigator'
import { VenueMapFiltersStackNavigator } from 'features/navigation/navigators/VenueMapFiltersStackNavigator/VenueMapFiltersStackNavigator'
import { PageNotFound } from 'features/navigation/pages/PageNotFound'
import { TabNavigationStateProvider } from 'features/navigation/TabBar/TabNavigationStateContext'
import { Offer } from 'features/offer/pages/Offer/Offer'
import { OfferPreview } from 'features/offer/pages/OfferPreview/OfferPreview'
import { OfferVideoPreview } from 'features/offer/pages/OfferVideoPreview/OfferVideoPreview'
import { SpecialEventFAQWebview } from 'features/offer/pages/SpecialEventFAQWebview/SpecialEventFAQWebview'
import { isPreviewEnvironment } from 'features/preview/helpers/isPreviewEnvironment'
import { PreviewInstallModal } from 'features/preview/pages/PreviewInstallModal'
import { ChangeEmailExpiredLink } from 'features/profile/pages/ChangeEmail/ChangeEmailExpiredLink'
import { MandatoryUpdatePersonalData } from 'features/profile/pages/MandatoryUpdatePersonalData/MandatoryUpdatePersonalData'
import { SearchFilter } from 'features/search/pages/SearchFilter/SearchFilter'
import { OnboardingSubscription } from 'features/subscription/page/OnboardingSubscription'
import { AccountSecurity } from 'features/trustedDevice/pages/AccountSecurity'
import { AccountSecurityBuffer } from 'features/trustedDevice/pages/AccountSecurityBuffer'
import { SuspensionChoice } from 'features/trustedDevice/pages/SuspensionChoice'
import { SuspensionChoiceExpiredLink } from 'features/trustedDevice/pages/SuspensionChoiceExpiredLink'
import { SuspiciousLoginSuspendedAccount } from 'features/trustedDevice/pages/SuspiciousLoginSuspendedAccount'
import { Venue } from 'features/venue/pages/Venue/Venue'
import { VenuePreviewCarousel } from 'features/venue/pages/VenuePreviewCarousel/VenuePreviewCarousel'
import { VenueSurveyModal } from 'features/venue/pages/VenueSurveyModal/VenueSurveyModal'
import { VenueMap } from 'features/venueMap/pages/VenueMap/VenueMap'
import { GeolocationActivationModal } from 'libs/location/components/GeolocationActivationModal'
import { useSplashScreenContext } from 'libs/splashscreen/splashscreen'
import { storage } from 'libs/storage'
import { FakeDoorModal } from 'shared/FakeDoorModal/FakeDoorModal'
import { VerticalPlaylistArtists } from 'shared/verticalPlaylist/pages/VerticalPlaylistArtists'
import { VerticalPlaylistOffers } from 'shared/verticalPlaylist/pages/VerticalPlaylistOffers'
import { VerticalPlaylistVenues } from 'shared/verticalPlaylist/pages/VerticalPlaylistVenues'
import { IconFactoryProvider } from 'ui/components/icons/IconFactoryProvider'
import { LoadingPage } from 'ui/pages/LoadingPage'
import { QuickAccess } from 'ui/web/link/QuickAccess'

import { determineAccessibilityRole } from './determineAccessibilityRole'
import { FILTERS_MODAL_NAV_OPTIONS } from './filtersModalNavOptions'
import { Header } from './Header/Header'
import { MainFocusOutline } from './MainFocusOutline'
import { ROOT_NAVIGATOR_SCREEN_OPTIONS } from './navigationOptions'
import { RootStackNavigatorBase } from './Stack'
import { useMainFocusVisible } from './useMainFocusVisible'

const isWeb = Platform.OS === 'web'

// By defining routes as a configuration array, we can easily apply universal HOCs.
type RouteConfig = {
  name: RootScreenNames
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: React.ComponentType<any>
  options?: NativeStackNavigationOptions
}

const MODAL_SCREEN_OPTIONS: NativeStackNavigationOptions = {
  title: 'Choix de la localisation',
  presentation: Platform.OS === 'web' ? 'transparentModal' : 'modal',
  animation: 'slide_from_bottom',
}

const FORM_SHEET_MODAL_OPTIONS: NativeStackNavigationOptions = {
  presentation: isWeb ? 'transparentModal' : 'formSheet',
  sheetAllowedDetents: 'fitToContents',
  sheetCornerRadius: 8,
}

const previewScreens: RouteConfig[] = [
  {
    name: 'PreviewInstallModal',
    component: PreviewInstallModal,
    options: { ...MODAL_SCREEN_OPTIONS, title: 'Installation preview' },
  },
]

const rootScreens: RouteConfig[] = [
  {
    name: 'AppleSSOCallback',
    component: AppleSSOCallback,
    options: { title: 'Connexion avec Apple' },
  },
  {
    name: 'PageNotFound',
    component: PageNotFound,
    options: { title: 'Page introuvable' },
  },
  {
    name: 'AccountCreated',
    component: AccountCreated,
    options: { title: 'Compte créé' },
  },
  {
    name: 'FavoritesSorts',
    component: withAuthProtection(FavoritesSorts),
    options: { title: 'Tri des favoris' },
  },
  {
    name: 'ChangeEmailExpiredLink',
    component: ChangeEmailExpiredLink,
    options: { title: 'Lien de modification de l’email expiré' },
  },
  {
    name: 'ForgottenPassword',
    component: ForgottenPassword,
    options: { title: 'Mot de passe oublié' },
  },
  {
    name: 'FraudulentSuspendedAccount',
    component: FraudulentSuspendedAccount,
    options: { title: 'Compte suspendu' },
  },
  {
    name: 'AccountReactivationSuccess',
    component: withAuthProtection(AccountReactivationSuccess),
    options: { title: 'Compte réactivé' },
  },
  {
    name: 'OnboardingSubscription',
    component: withAuthProtection(OnboardingSubscription),
    options: { title: 'Choix des thèmes à suivre' },
  },
  {
    name: 'ResetPasswordEmailSent',
    component: ResetPasswordEmailSent,
    options: { title: 'Email modification mot de passe envoyé' },
  },
  {
    name: 'ResetPasswordExpiredLink',
    component: ResetPasswordExpiredLink,
    options: { title: 'Email modification mot de passe expiré' },
  },
  {
    name: 'VerifyEligibility',
    component: VerifyEligibility,
    options: { title: 'Vérification éligibilité' },
  },
  {
    name: 'NotYetUnderageEligibility',
    component: NotYetUnderageEligibility,
    options: { title: 'C’est pour bientôt' },
  },
  {
    name: 'VenueMap',
    component: VenueMap,
    options: { title: 'Carte des lieux' },
  },
  {
    name: 'SignupConfirmationExpiredLink',
    component: SignupConfirmationExpiredLink,
    options: { title: 'Email création de compte expiré' },
  },
  {
    name: 'SignupConfirmationEmailSent',
    component: SignupConfirmationEmailSentPage,
    options: { title: 'Email création de compte envoyé' },
  },
  {
    name: 'OfferPreview',
    component: OfferPreview,
    options: { title: 'Aperçu de l’offre' },
  },
  {
    name: '_DeeplinkOnlyOfferPreview1',
    component: OfferPreview,
    options: { title: 'Aperçu de l’offre' },
  },
  {
    name: '_DeeplinkOnlyOfferPreview2',
    component: OfferPreview,
    options: { title: 'Aperçu de l’offre' },
  },
  {
    name: '_DeeplinkOnlyOfferPreview3',
    component: OfferPreview,
    options: { title: 'Aperçu de l’offre' },
  },
  {
    name: 'BookingDetails',
    component: withAuthProtection(BookingDetails),
    options: { title: 'Détails de réservation' },
  },
  {
    name: 'CinemaScreeningDetailsModal',
    component: withAuthProtection(CinemaScreeningDetailsModal),
    options: { title: 'Informations sur la séance', ...FORM_SHEET_MODAL_OPTIONS },
  },
  {
    name: '_DeeplinkOnlyBookingDetails1',
    component: withAuthProtection(BookingDetails),
    options: { title: 'Détails de réservation' },
  },
  {
    name: 'BookingConfirmation',
    component: withAuthProtection(BookingConfirmation),
    options: { title: 'Confirmation de réservation' },
  },
  {
    name: '_DeeplinkOnlyBookingConfirmation1',
    component: withAuthProtection(BookingConfirmation),
    options: { title: 'Confirmation de réservation' },
  },
  {
    name: 'UnlockEighteenCredit',
    component: UnlockEighteenCredit,
    options: { title: 'Anniversaire 18 ans' },
  },
  {
    name: '_DeeplinkOnlyUnlockEighteenCredit1',
    component: UnlockEighteenCredit,
    options: { title: 'Anniversaire 18 ans' },
  },
  {
    name: 'AfterSignupEmailValidationBuffer',
    component: AfterSignupEmailValidationBuffer,
    options: { title: 'Validation d’email' },
  },
  {
    name: '_DeeplinkOnlyAfterSignupEmailValidationBuffer1',
    component: AfterSignupEmailValidationBuffer,
    options: { title: 'Validation d’email' },
  },
  {
    name: 'RecreditBirthdayNotification',
    component: RecreditBirthdayNotification,
    options: { title: 'Notification rechargement anniversaire' },
  },
  {
    name: '_DeeplinkOnlyRecreditBirthdayNotification1',
    component: RecreditBirthdayNotification,
    options: { title: 'Notification rechargement anniversaire' },
  },
  {
    name: 'Login',
    component: Login,
    options: { title: 'Connexion' },
  },
  {
    name: 'LoginMethods',
    component: LoginMethods,
    options: { title: 'Méthodes de connexion' },
  },
  {
    name: 'LoginMethodsWithLastLoginInfo',
    component: LoginMethodsWithLastLoginInfo,
    options: { title: 'Méthodes de connexion avec informations de la dernière connexion' },
  },
  {
    name: 'LoginWithOneTimePassword',
    component: LoginWithOneTimePassword,
    options: { title: 'Connexion avec code unique' },
  },
  {
    name: 'OneTimePasswordLimit',
    component: OneTimePasswordLimit,
    options: { title: 'Limite d’essais par code unique atteinte' },
  },
  {
    name: 'BannedCountryError',
    component: BannedCountryError,
    options: { title: 'Connexion non autorisée dans ce pays' },
  },
  {
    name: 'IncorrectLink',
    component: IncorrectLink,
    options: { title: 'Lien incorrect' },
  },
  {
    name: 'ReinitializePassword',
    component: ReinitializePassword,
    options: { title: 'Réinitialiser le mot de passe' },
  },
  {
    name: 'SignupMethods',
    component: SignupMethods,
    options: { title: 'Méthodes de création de compte' },
  },
  {
    name: '_DeeplinkOnlySignupMethods1',
    component: SignupMethods,
    options: { title: 'Méthodes de création de compte' },
  },
  {
    name: 'SignupForm',
    component: SignupForm,
    options: { title: 'Création de compte' },
  },
  {
    name: '_DeeplinkOnlySignupForm1',
    component: SignupForm,
    options: { title: 'Création de compte' },
  },
  {
    name: 'SearchFilter',
    component: SearchFilter,
    options: { title: 'Filtres de recherche' },
  },
  {
    name: 'Venue',
    component: Venue,
    options: { title: 'Lieu' },
  },
  {
    name: '_DeeplinkOnlyVenue1',
    component: Venue,
    options: { title: 'Lieu' },
  },
  {
    name: 'VenuePreviewCarousel',
    component: VenuePreviewCarousel,
    options: { title: 'Aperçu du lieu' },
  },
  {
    name: '_DeeplinkOnlyVenuePreviewCarousel1',
    component: VenuePreviewCarousel,
    options: { title: 'Aperçu du lieu' },
  },
  {
    name: '_DeeplinkOnlyVenuePreviewCarousel2',
    component: VenuePreviewCarousel,
    options: { title: 'Aperçu du lieu' },
  },
  {
    name: '_DeeplinkOnlyVenuePreviewCarousel3',
    component: VenuePreviewCarousel,
    options: { title: 'Aperçu du lieu' },
  },
  {
    name: 'VenueSurveyModal',
    component: VenueSurveyModal,
    options: {
      title: 'Fenêtre pour accéder à l‘enquête de la page lieu',
      ...FORM_SHEET_MODAL_OPTIONS,
    },
  },
  {
    name: 'Artist',
    component: Artist,
    options: { title: 'Artiste' },
  },
  {
    name: '_DeeplinkOnlyArtist1',
    component: Artist,
    options: { title: 'Artiste' },
  },
  {
    name: 'ArtistWebview',
    component: ArtistWebview,
    options: { title: 'Artiste sur Wikipédia' },
  },
  {
    name: 'ClubAdvices',
    component: ClubAdvices,
    options: { title: 'Avis du club' },
  },
  {
    name: '_DeeplinkOnlyClubAdvices1',
    component: ClubAdvices,
    options: { title: 'Avis du club' },
  },
  {
    name: 'UTMParameters',
    component: UTMParameters,
    options: { title: 'Paramètres UTM' },
  },
  {
    name: 'DeeplinksGenerator',
    component: DeeplinksGenerator,
    options: { title: 'Générateur de lien' },
  },
  {
    name: 'ThematicHome',
    component: ThematicHome,
    options: { title: 'Page d’accueil thématique' },
  },
  {
    name: '_DeeplinkOnlyThematicHome1',
    component: ThematicHome,
    options: { title: 'Page d’accueil thématique' },
  },
  {
    name: 'AccountSecurityBuffer',
    component: AccountSecurityBuffer,
    options: { title: 'Sécurisation de compte' },
  },
  {
    name: 'AccountSecurity',
    component: AccountSecurity,
    options: { title: 'Demande de sécurisation de compte' },
  },
  {
    name: 'SuspensionChoice',
    component: SuspensionChoice,
    options: { title: 'Demande de suspension de compte' },
  },
  {
    name: 'SuspensionChoiceExpiredLink',
    component: SuspensionChoiceExpiredLink,
    options: { title: 'Lien de suspension de compte expiré' },
  },
  {
    name: 'SuspiciousLoginSuspendedAccount',
    component: SuspiciousLoginSuspendedAccount,
    options: { title: 'Confirmation de suspension de compte' },
  },
  {
    name: 'MandatoryUpdatePersonalData',
    component: MandatoryUpdatePersonalData,
    options: { title: 'Confirmation de la validité de tes données personnelles' },
  },
  {
    // This screen is the RootNavigator (and not SubscriptionStackNavigator with the other Bonification screens) so we can return it from useInitialScreen (the hook doesn't handle setting nested screens as initial screens)
    name: 'BonificationGranted',
    component: withAuthProtection(BonificationGranted),
    options: { title: 'Bonus accordé' },
  },
  {
    name: 'VerticalPlaylistOffers',
    component: VerticalPlaylistOffers,
    options: { title: 'Liste de lecture verticale' },
  },
  {
    name: 'VerticalPlaylistArtists',
    component: VerticalPlaylistArtists,
    options: { title: 'Liste de lecture verticale' },
  },
  {
    name: 'VerticalPlaylistVenues',
    component: VerticalPlaylistVenues,
    options: { title: 'Liste de lecture verticale' },
  },
  {
    name: 'VideoModulePage',
    component: VideoModulePage,
    options: { title: 'Vidéo' },
  },
  {
    name: 'HomeLocationModal',
    component: HomeLocationModal,
    options: MODAL_SCREEN_OPTIONS,
  },
  {
    name: 'SearchLocationModal',
    component: SearchLocationModal,
    options: MODAL_SCREEN_OPTIONS,
  },
  {
    name: 'VenueMapLocationModal',
    component: VenueMapLocationModal,
    options: MODAL_SCREEN_OPTIONS,
  },
  {
    name: 'GeolocationActivationModal',
    component: GeolocationActivationModal,
    options: {
      title: 'Choix de la localisation',
      presentation: 'transparentModal',
    },
  },
  {
    name: 'FakeDoorModal',
    component: FakeDoorModal,
    options: {
      title: 'Questionnaire',
      presentation: 'transparentModal',
      animation: 'fade',
      headerShown: false,
    },
  },
  {
    name: 'SpecialEventFAQWebview',
    component: SpecialEventFAQWebview,
    options: { title: 'FAQ Pass Culture' },
  },
  ...(isPreviewEnvironment() ? previewScreens : []),
]

// HOCs must be applied once at module level: calling withAsyncErrorBoundary during render creates
// a new component type on each render, which remounts every screen of the stack
// (e.g. on device rotation, or when initialRouteName changes after login)
const rootScreensWithErrorBoundary: RouteConfig[] = rootScreens.map((screen) => ({
  ...screen,
  component: withAsyncErrorBoundary(screen.component),
}))
// For some reason, inlining "withAsyncErrorBoundary" directly in the Screen's component prop causes unexpected behavior with a Youtube player when pressing fullscreen button
// Youtube player in fullscreen opens and closes 1 second later automatically
const OfferVideoPreviewWithAsyncErrorBoundry = withAsyncErrorBoundary(OfferVideoPreview)
const OfferAndBoundary = withAsyncErrorBoundary(Offer)

// Lazy load screens and stacks
const CheatcodesScreen = lazy(() => import('../CheatcodesStackNavigator/CheatcodesStackNavigator'))
const OnboardingScreen = lazy(() => import('../OnboardingStackNavigator/OnboardingStackNavigator'))
const ProfileScreen = lazy(() => import('../ProfileStackNavigator/ProfileStackNavigator'))
const SubscriptionScreen = lazy(
  () => import('../SubscriptionStackNavigator/SubscriptionStackNavigator')
)
const AchievementsScreen = lazy(() => import('features/achievements/pages/Achievements'))

const RootStackNavigator = withWebWrapper(
  ({ initialRouteName }: { initialRouteName: RootScreenNames }) => {
    const { top } = useSafeAreaInsets()
    return (
      <IconFactoryProvider>
        <RootStackNavigatorBase.Navigator
          initialRouteName={initialRouteName}
          screenOptions={ROOT_NAVIGATOR_SCREEN_OPTIONS}
          screenLayout={({ children, route, options }) => (
            <MainLandmark
              // transparent modals overlay a screen that already has its main
              accessibilityRole={
                options.presentation === 'transparentModal'
                  ? undefined
                  : determineAccessibilityRole(route.name)
              }>
              <Suspense fallback={<LoadingPage />}>{children}</Suspense>
            </MainLandmark>
          )}>
          <RootStackNavigatorBase.Screen name="TabNavigator" component={BottomTabScreen} />
          <RootStackNavigatorBase.Screen
            name="CheatcodesStackNavigator"
            component={CheatcodesScreen}
          />
          <RootStackNavigatorBase.Screen
            name="OnboardingStackNavigator"
            component={OnboardingScreen}
          />
          <RootStackNavigatorBase.Screen name="ProfileStackNavigator" component={ProfileScreen} />
          <RootStackNavigatorBase.Screen
            name="SubscriptionStackNavigator"
            component={SubscriptionScreen}
          />
          <RootStackNavigatorBase.Screen name="Achievements" component={AchievementsScreen} />
          {isWeb ? null : (
            <RootStackNavigatorBase.Screen
              name="VenueMapFiltersStackNavigator"
              component={VenueMapFiltersStackNavigator}
              options={
                {
                  presentation: 'modal',
                  ...FILTERS_MODAL_NAV_OPTIONS,
                  // cardStyle is not officially supported in native-stack but may work in some scenarios
                  cardStyle: { marginTop: top, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
                } as NativeStackNavigationOptions
              }
            />
          )}
          {rootScreensWithErrorBoundary.map(({ name, component, options }) => (
            <RootStackNavigatorBase.Screen
              key={name}
              name={name}
              component={component}
              options={options}
            />
          ))}
          <RootStackNavigatorBase.Screen
            name="Offer"
            component={OfferAndBoundary}
            options={{ title: 'Offre' }}
          />
          <RootStackNavigatorBase.Screen
            name="OfferVideoPreview"
            component={OfferVideoPreviewWithAsyncErrorBoundry}
            options={{
              title: 'Vidéo de l’offre',
              presentation: isWeb ? 'modal' : 'containedModal',
              ...FILTERS_MODAL_NAV_OPTIONS,
            }}
          />
        </RootStackNavigatorBase.Navigator>
      </IconFactoryProvider>
    )
  }
)

export const RootNavigator: React.FC<{ currentRoute?: Route<string> }> = ({ currentRoute }) => {
  const mainId = uuidv4()
  const tabBarId = uuidv4()
  const { showTabBar, isMobileViewport } = useTheme()
  const { isLoggedIn } = useAuthContext()
  const { isSplashScreenHidden } = useSplashScreenContext()
  const { isMainFocusVisible, mainFocusProps } = useMainFocusVisible()

  useShowMandatoryUpdatePersonalData()

  const initialScreen = useInitialScreen()

  const showHeaderQuickAccess = currentRoute && currentRoute.name === 'TabNavigator'
  const headerWithQuickAccess = showHeaderQuickAccess ? (
    <QuickAccess href={`#${tabBarId}`} title="Accéder au menu de navigation" />
  ) : null

  useEffect(
    function trackLoggedInSessionCount() {
      const incrementLoggedInSessionCount = async () => {
        const loggedInSessionCount =
          (await storage.readObject<number>('logged_in_session_count')) || 0
        await storage.saveObject('logged_in_session_count', loggedInSessionCount + 1)
      }

      if (isLoggedIn) {
        incrementLoggedInSessionCount()
      }
    },
    [isLoggedIn]
  )

  if (!initialScreen) {
    return <LoadingPage />
  }

  const shouldReserveTabBarSpace = !!(
    Platform.OS === 'web' &&
    isMobileViewport &&
    currentRoute?.name !== 'TabNavigator'
  )

  return (
    <TabNavigationStateProvider>
      {showTabBar ? headerWithQuickAccess : <Header mainId={mainId} />}
      <Main
        nativeID={mainId}
        tabIndex={-1}
        {...mainFocusProps}
        shouldReserveTabBarSpace={shouldReserveTabBarSpace}>
        <RootStackNavigator initialRouteName={initialScreen} />
        {isMainFocusVisible ? <MainFocusOutline /> : null}
      </Main>
      {showTabBar ? <AccessibleTabBar id={tabBarId} /> : null}
      {/* The components below are those for which we do not want their rendering to happen while the splash is displayed. */}
      {isSplashScreenHidden ? <PrivacyPolicy /> : null}
      {/* AppModal relies on navigation hooks on web: this modal must stay inside the NavigationContainer */}
      <AnalyticsDebuggerModal />
    </TabNavigationStateProvider>
  )
}

const Main = styled.View<{ shouldReserveTabBarSpace: boolean }>(
  ({ theme, shouldReserveTabBarSpace }) => ({
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 1,
    paddingBottom: shouldReserveTabBarSpace ? theme.tabBar.height : undefined,
  })
)
