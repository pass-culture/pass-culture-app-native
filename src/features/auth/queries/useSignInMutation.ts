import { useNavigation } from '@react-navigation/native'
import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'

import { api } from 'api/api'
import { isApiError } from 'api/apiHelpers'
import {
  AccountState,
  FavoriteArtistResponse,
  FavoriteOfferResponseV2,
  FavoriteVenueResponse,
  RecreditType,
  SigninResponseV2,
  UserProfileResponse,
} from 'api/gen'
import { saveLastLoginInfo } from 'features/auth/helpers/saveLastLoginInfo'
import { useLoginRoutine } from 'features/auth/helpers/useLoginRoutine'
import {
  isOAuthLoginRequest,
  Provider,
  LoginRequest,
  SignInResponseFailure,
} from 'features/auth/types'
import { FavoriteType } from 'features/favorites/enum'
import { navigateToHome } from 'features/navigation/helpers/navigateToHome'
import {
  RootStackParamList,
  StepperOrigin,
  UseNavigationType,
} from 'features/navigation/navigators/RootNavigator/types'
import { getSSOLoginMethod, LoginRoutineMethod, LoginType } from 'libs/analytics/logEventAnalytics'
import { analytics } from 'libs/analytics/provider'
import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { storage } from 'libs/storage'
import {
  useAddArtistFavoriteMutation,
  useAddOfferFavoriteMutation,
  useAddVenueFavoriteMutation,
} from 'queries/favorites/useAddFavoriteMutation'
import { useBonificationBonusAmount } from 'queries/settings/useSettings'
import { deviceInfoStoreSelectors } from 'shared/store/deviceInfoStore'

export const useSignInMutation = ({
  params,
  doNotNavigateOnSigninSuccess,
  analyticsMethod = 'fromLogin',
  analyticsType,
  setErrorMessage,
  onFailure,
}: {
  params: RootStackParamList['LoginMethods' | 'LoginMethodsWithLastLoginInfo' | 'SignupMethods']
  doNotNavigateOnSigninSuccess?: boolean
  analyticsMethod?: LoginRoutineMethod
  analyticsType?: LoginType
  onFailure: (error: SignInResponseFailure) => void
  setErrorMessage?: (message: string) => void
}) => {
  const enabledSaveLastLoginInfo = useFeatureFlag(
    RemoteStoreFeatureFlags.ENABLE_SAVE_LAST_LOGIN_INFO
  )
  const onSuccess = useHandleSigninSuccess(
    params,
    analyticsMethod,
    analyticsType,
    doNotNavigateOnSigninSuccess,
    setErrorMessage,
    enabledSaveLastLoginInfo
  )

  return useMutation({
    mutationFn: (body: LoginRequest) => {
      const requestBody = { ...body, deviceInfo: deviceInfoStoreSelectors.selectDeviceInfo() }
      const isOAuth = isOAuthLoginRequest(requestBody)
      if (isOAuth) {
        const { provider, ...oauthBody } = requestBody
        return api.postNativeV2OauthssoProviderAuthorize(oauthBody, provider, {
          credentials: 'omit',
        })
      }
      return api.postNativeV2Signin(requestBody, { credentials: 'omit' })
    },

    onSuccess: async (response, body) => {
      await onSuccess(response, body)
    },

    onError: (error, variables) => {
      const errorResponse: SignInResponseFailure = { isSuccess: false }
      if (isOAuthLoginRequest(variables)) {
        errorResponse.provider = variables.provider
      }
      if (isApiError(error)) {
        errorResponse.statusCode = error.statusCode
        errorResponse.content = error.content
      } else {
        errorResponse.content = { code: 'NETWORK_REQUEST_FAILED', general: [] }
      }
      onFailure(errorResponse)
    },
  })
}

const useHandleSigninSuccess = (
  params: RootStackParamList['LoginMethods' | 'SignupMethods'],
  analyticsMethod: LoginRoutineMethod,
  analyticsType?: LoginType,
  doNotNavigateOnSigninSuccess?: boolean,
  setErrorMessage?: (message: string) => void,
  enabledSaveLastLoginInfo = false
) => {
  const loginRoutine = useLoginRoutine()

  const { navigate } = useNavigation<UseNavigationType>()
  const { data: bonificationBonusAmount } = useBonificationBonusAmount()

  const onAddOfferFavoriteSuccess = useCallback((data?: FavoriteOfferResponseV2) => {
    if (data?.offer.id) {
      void analytics.logHasAddedOfferToFavorites({ from: 'login', offerId: data.offer.id })
      void analytics.logAddItemToFavorite({
        from: 'login',
        id: data.offer.id.toString(),
        type: FavoriteType.OFFER,
      })
    }
  }, [])

  const onAddArtistFavoriteSuccess = useCallback((data?: FavoriteArtistResponse) => {
    if (data?.artist.id) {
      void analytics.logAddItemToFavorite({
        from: 'login',
        id: data.artist.id.toString(),
        type: FavoriteType.ARTIST,
      })
    }
  }, [])

  const onAddVenueFavoriteSuccess = useCallback((data?: FavoriteVenueResponse) => {
    if (data?.venue.id) {
      void analytics.logAddItemToFavorite({
        from: 'login',
        id: data.venue.id.toString(),
        type: FavoriteType.VENUE,
      })
    }
  }, [])

  const { mutate: addOfferFavorite } = useAddOfferFavoriteMutation({
    type: FavoriteType.OFFER,
    onSuccess: onAddOfferFavoriteSuccess,
  })

  const { mutate: addArtistFavorite } = useAddArtistFavoriteMutation({
    type: FavoriteType.ARTIST,
    onSuccess: onAddArtistFavoriteSuccess,
  })

  const { mutate: addVenueFavorite } = useAddVenueFavoriteMutation({
    type: FavoriteType.VENUE,
    onSuccess: onAddVenueFavoriteSuccess,
  })

  const offerId = params?.offerId
  const artistId = params?.artistId
  const venueId = params?.venueId
  const comeFrom = params?.from

  const navigateForActiveState = useCallback(
    async (user: UserProfileResponse) => {
      const hasSeenEligibleCard = !!(await storage.readObject('has_seen_eligible_card'))

      if (user.recreditAmountToShow) {
        if (
          user.recreditTypeToShow === RecreditType.BonusCredit &&
          user.recreditAmountToShow === bonificationBonusAmount
        ) {
          navigate('BonificationGranted')
        } else {
          navigate('RecreditBirthdayNotification')
        }
      } else if (!hasSeenEligibleCard && user.showEligibleCard) {
        navigate('UnlockEighteenCredit')
      } else if (offerId) {
        switch (comeFrom) {
          case StepperOrigin.BOOKING:
            navigate('Offer', { id: offerId, openModalOnNavigation: true })
            return
          case StepperOrigin.FAVORITE:
            addOfferFavorite({ offerId })
            navigate('Offer', { id: offerId })
            return
          case StepperOrigin.OFFER:
          case StepperOrigin.NOTIFICATION:
            navigate('Offer', { id: offerId })
            return
          default:
            navigateToHome()
            return
        }
      } else if (artistId && comeFrom === StepperOrigin.FAVORITE) {
        addArtistFavorite({ artistId })
        navigate('Artist', { id: artistId })
        return
      } else if (venueId && comeFrom === StepperOrigin.FAVORITE) {
        addVenueFavorite({ venueId })
        navigate('Venue', { id: venueId })
        return
      } else {
        navigateToHome()
      }
    },
    [
      offerId,
      artistId,
      venueId,
      bonificationBonusAmount,
      navigate,
      comeFrom,
      addOfferFavorite,
      addArtistFavorite,
      addVenueFavorite,
    ]
  )

  return useCallback(
    async (response: SigninResponseV2, body: LoginRequest) => {
      try {
        if (doNotNavigateOnSigninSuccess) {
          return
        }
        switch (response.accountState) {
          case AccountState.SUSPENDED_UPON_USER_REQUEST:
          case AccountState.SUSPICIOUS_LOGIN_REPORTED_BY_USER:
            return navigate('SuspiciousLoginSuspendedAccount')
          case AccountState.INACTIVE:
          case AccountState.SUSPENDED:
            return navigate('FraudulentSuspendedAccount')
          case AccountState.WAITING_FOR_ANONYMIZATION:
          case AccountState.DELETED:
          case AccountState.ANONYMIZED:
            return setErrorMessage?.('Ton compte a été supprimé')
          case AccountState.ACTIVE: {
            const isOAuth = isOAuthLoginRequest(body)
            const loginAnalyticsType: LoginType = isOAuth ? 'SSO_login' : 'email_login'
            const ssoKind = analyticsMethod === 'fromSignup' ? 'signup' : 'login'
            const resolvedMethod: LoginRoutineMethod = isOAuth
              ? getSSOLoginMethod(body.provider, ssoKind)
              : analyticsMethod
            await loginRoutine(response, resolvedMethod, analyticsType || loginAnalyticsType)
            const user = await api.getNativeV1Me()
            if (user.email && enabledSaveLastLoginInfo) {
              await saveLastLoginInfo({
                email: user.email,
                provider: isOAuth ? body.provider : Provider.EMAIL,
              })
            }
            await navigateForActiveState(user)
            return
          }
        }
      } catch {
        setErrorMessage?.('Il y a eu un problème. Tu peux réessayer plus tard')
      }
    },
    [
      analyticsMethod,
      analyticsType,
      doNotNavigateOnSigninSuccess,
      loginRoutine,
      navigate,
      navigateForActiveState,
      setErrorMessage,
      enabledSaveLastLoginInfo,
    ]
  )
}
