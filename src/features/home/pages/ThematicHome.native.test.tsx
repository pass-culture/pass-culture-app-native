import * as reactNavigationNative from '@react-navigation/native'
import { UseQueryResult } from '@tanstack/react-query'
import React from 'react'
import { Platform } from 'react-native'

import { useRoute } from '__mocks__/@react-navigation/native'
import { SubcategoriesResponseModelv2 } from 'api/gen'
import { EMPTY_HOMEPAGE } from 'features/home/api/useHomepageData'
import {
  formattedVenuesModule,
  highlightHeaderFixture,
} from 'features/home/fixtures/homepage.fixture'
import { ThematicHome } from 'features/home/pages/ThematicHome'
import { useFetchHomepageByIdQuery } from 'features/home/queries/useGetHomepageQuery'
import { Color, Homepage, ThematicHeaderType } from 'features/home/types'
import { homeNavigationConfig } from 'features/navigation/TabBar/helpers'
import * as useGoBack from 'features/navigation/useGoBack'
import * as useMapSubscriptionHomeIdsToThematic from 'features/subscription/helpers/useMapSubscriptionHomeIdsToThematic'
import { SubscriptionTheme } from 'features/subscription/types'
import { Adjust } from 'libs/adjust/adjust'
import { adjustActions } from 'libs/adjust/store/adjustStore'
import { analytics } from 'libs/analytics/provider'
import { env } from 'libs/environment/env'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { GeolocPermissionState } from 'libs/location/location'
import { defaultLocationState, locationActions, useLocation } from 'libs/location/location.store'
import { LocationMode } from 'libs/location/types'
import { subcategoriesDataTest } from 'libs/subcategories/fixtures/subcategoriesResponse'
import { AdjustEvents } from 'shared/adjust/adjustEvents'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent } from 'tests/utils'

jest.mock('libs/network/NetInfoWrapper')

jest.mock('features/home/api/useShowSkeleton', () => ({
  useShowSkeleton: jest.fn(() => false),
}))

jest.mock('features/home/queries/useGetHomepageQuery')
const mockUseHomepageData = useFetchHomepageByIdQuery as jest.MockedFunction<
  typeof useFetchHomepageByIdQuery
>

const mockUseFetchHomepageByIdQueryValue: UseQueryResult<Homepage, Error> = {
  data: EMPTY_HOMEPAGE,
  isLoading: false,
  error: null,
  isSuccess: true,
  isError: false,
  refetch: jest.fn(),
  status: 'success',
  failureCount: 0,
  isFetched: true,
  isFetchedAfterMount: true,
  isFetching: false,
  isPending: false,
  isEnabled: false,
  isInitialLoading: false,
  isLoadingError: false,
  isPlaceholderData: false,
  isRefetchError: false,
  isStale: false,
  dataUpdatedAt: Date.now(),
  errorUpdatedAt: 0,
  errorUpdateCount: 0,
  isRefetching: false,
  failureReason: new Error(),
  isPaused: false,
  fetchStatus: 'fetching',
  promise: Promise.resolve(EMPTY_HOMEPAGE),
}

mockUseHomepageData.mockReturnValue(mockUseFetchHomepageByIdQueryValue)

const setLocationModeSpy = jest.spyOn(locationActions, 'setLocationMode')
const setPlaceSpy = jest.spyOn(locationActions, 'setPlace')

jest
  .spyOn(useMapSubscriptionHomeIdsToThematic, 'useMapSubscriptionHomeIdsToThematic')
  .mockReturnValue(SubscriptionTheme.CINEMA)

jest.mock('features/profile/pages/NotificationSettings/usePushPermission', () => ({
  usePushPermission: jest.fn(() => ({
    pushPermission: 'granted',
  })),
}))

jest.unmock('react-native/Libraries/Animated/createAnimatedComponent')

const modules = [formattedVenuesModule]

jest.mock('libs/firebase/analytics/analytics')
jest.mock('libs/adjust/adjust')

const SPECTACLE_VIVANT_HOME_ID = '3g0blWv0UfxJC2XQ2KSkcG'

const mockGoBack = jest.fn()
const useGoBackSpy = jest.spyOn(useGoBack, 'useGoBack').mockReturnValue({
  goBack: mockGoBack,
  canGoBack: jest.fn(() => true),
})

const mockNavigate = jest.fn()
jest.spyOn(reactNavigationNative, 'useNavigation').mockReturnValue({
  navigate: mockNavigate,
  push: jest.fn(),
})

jest.useFakeTimers()

const user = userEvent.setup()

describe('ThematicHome', () => {
  useRoute.mockReturnValue({ params: { homeId: 'fakeEntryId' } })

  mockUseHomepageData.mockReturnValue({
    ...mockUseFetchHomepageByIdQueryValue,
    data: {
      modules,
      id: 'fakeEntryId',
      thematicHeader: {
        title: 'HeaderTitle',
        subtitle: 'HeaderSubtitle',
        type: ThematicHeaderType.Category,
        imageUrl: 'url.com/image',
        color: Color.Lilac,
      },
      tags: [],
    },
  })

  beforeEach(() => {
    setFeatureFlags()
    useLocation.setState(defaultLocationState)
    locationActions.setGeolocPosition({ latitude: 2, longitude: 2 })
    locationActions.setLocationMode(LocationMode.AROUND_ME)
    locationActions.setPermissionState(GeolocPermissionState.GRANTED)
    setLocationModeSpy.mockClear()
    setPlaceSpy.mockClear()
    mockServer.getApi<SubcategoriesResponseModelv2>('/v1/subcategories/v2', subcategoriesDataTest)
  })

  it('should render correctly', async () => {
    renderThematicHome()

    await screen.findByLabelText('Suivre le thème')

    expect(mockUseHomepageData).toHaveBeenCalledWith('fakeEntryId')
    expect(screen).toMatchSnapshot()
  })

  it('should use Home as the fallback route for back navigation', () => {
    renderThematicHome()

    expect(useGoBackSpy).toHaveBeenCalledWith(...homeNavigationConfig)
  })

  it('should display the location badge below the thematic header', async () => {
    renderThematicHome()

    await screen.findByLabelText('Suivre le thème')

    expect(
      screen.getByLabelText('Ma position - Ouvrir la modale de localisation')
    ).toBeOnTheScreen()
  })

  it('should not display the search button', async () => {
    renderThematicHome()

    await screen.findByLabelText('Suivre le thème')

    expect(screen.queryByLabelText('Rechercher dans cette catégorie')).not.toBeOnTheScreen()
  })

  describe('header', () => {
    it('should show highlight header when provided', async () => {
      mockUseHomepageData.mockReturnValueOnce({
        ...mockUseFetchHomepageByIdQueryValue,
        data: highlightHeaderFixture,
      })

      renderThematicHome()

      expect(await screen.findByText('Un sous-titre')).toBeOnTheScreen()
      expect(screen.getAllByText('Bloc temps fort')).not.toHaveLength(0)
    })

    it('should show highlight animated header when provided and platform is iOS', async () => {
      Platform.OS = 'ios'

      mockUseHomepageData.mockReturnValueOnce({
        ...mockUseFetchHomepageByIdQueryValue,
        data: highlightHeaderFixture,
      })

      renderThematicHome()

      expect(await screen.findAllByText('Bloc temps fort')).not.toHaveLength(0)
      expect(screen.getByTestId('animated-thematic-header')).toBeOnTheScreen()
    })

    it('should show highlight thematic introduction when provided and platform is iOS', async () => {
      Platform.OS = 'ios'

      const mockedHighlightHeaderDataWithIntroduction = {
        ...highlightHeaderFixture,
        thematicHeader: {
          ...highlightHeaderFixture.thematicHeader,
          introductionTitle: 'IntroductionTitle',
          introductionParagraph: 'IntroductionParagraph',
        },
      }
      mockUseHomepageData.mockReturnValueOnce({
        ...mockUseFetchHomepageByIdQueryValue,
        data: mockedHighlightHeaderDataWithIntroduction,
      })

      renderThematicHome()

      expect(await screen.findByText('IntroductionTitle')).toBeOnTheScreen()
      expect(screen.getByText('IntroductionParagraph')).toBeOnTheScreen()
    })

    it('should not show highlight animated header when provided and platform is Android', async () => {
      Platform.OS = 'android'

      mockUseHomepageData.mockReturnValueOnce({
        ...mockUseFetchHomepageByIdQueryValue,
        data: highlightHeaderFixture,
      })

      renderThematicHome()

      expect(await screen.findAllByText('Bloc temps fort')).not.toHaveLength(0)
      expect(screen.queryByTestId('animated-thematic-header-v1')).not.toBeOnTheScreen()
    })

    it('should show category header when provided', async () => {
      mockUseHomepageData.mockReturnValueOnce({
        ...mockUseFetchHomepageByIdQueryValue,
        data: {
          modules,
          tags: [],
          id: 'fakeEntryId',
          thematicHeader: {
            type: ThematicHeaderType.Category,
            subtitle: 'Un sous-titre',
            title: 'Catégorie cinéma',
            color: Color.Lilac,
          },
        },
      })

      renderThematicHome()

      expect(await screen.findAllByText('Catégorie cinéma')).not.toHaveLength(0)
      expect(screen.getByText('Un sous-titre')).toBeOnTheScreen()
    })

    it('should execute go back when pressing back button and url has chronicles from parameter', async () => {
      useRoute.mockReturnValueOnce({
        params: {
          homeId: 'fakeEntryId',
          from: 'chronicles',
        },
      })
      renderThematicHome()

      await user.press(await screen.findByLabelText('Revenir en arrière'))

      expect(mockGoBack).toHaveBeenCalledTimes(1)
    })

    it('should execute go back when pressing back button and url has deeplink from parameter', async () => {
      useRoute.mockReturnValueOnce({
        params: {
          homeId: 'fakeEntryId',
          from: 'deeplink',
        },
      })
      renderThematicHome()

      await user.press(await screen.findByLabelText('Revenir en arrière'))

      expect(mockNavigate).toHaveBeenCalledTimes(1)
    })

    it('should execute go back when pressing back button without from parameter', async () => {
      useRoute.mockReturnValueOnce({ params: { homeId: 'fakeEntryId' } })

      renderThematicHome()

      await user.press(await screen.findByLabelText('Revenir en arrière'))

      expect(mockGoBack).toHaveBeenCalledTimes(1)
    })
  })

  describe('analytics', () => {
    it('should log ConsultThematicHome', async () => {
      renderThematicHome()

      await screen.findByLabelText('Suivre le thème')

      expect(analytics.logConsultThematicHome).toHaveBeenNthCalledWith(1, {
        homeEntryId: 'fakeEntryId',
      })
    })

    it('should log ConsultThematicHome when coming from category block', async () => {
      useRoute.mockReturnValueOnce({
        params: {
          homeId: 'fakeEntryId',
          from: 'category_block',
          moduleId: 'moduleId',
          moduleListId: 'moduleListId',
        },
      })
      renderThematicHome()

      await screen.findByLabelText('Suivre le thème')

      expect(analytics.logConsultThematicHome).toHaveBeenNthCalledWith(1, {
        homeEntryId: 'fakeEntryId',
        from: 'category_block',
        moduleId: 'moduleId',
        moduleListId: 'moduleListId',
      })
    })

    it('should log ConsultThematicHome when coming from highlight thematic block', async () => {
      useRoute.mockReturnValueOnce({
        params: {
          homeId: 'fakeEntryId',
          from: 'highlight_thematic_block',
          moduleId: 'moduleId',
        },
      })
      renderThematicHome()
      await screen.findByLabelText('Suivre le thème')

      expect(analytics.logConsultThematicHome).toHaveBeenNthCalledWith(1, {
        homeEntryId: 'fakeEntryId',
        from: 'highlight_thematic_block',
        moduleId: 'moduleId',
      })
    })

    it('should log ConsultThematicHome when coming from deeplinks', async () => {
      useRoute.mockReturnValueOnce({
        params: {
          from: 'deeplink',
        },
      })
      renderThematicHome()
      await screen.findByLabelText('Suivre le thème')

      expect(analytics.logConsultThematicHome).toHaveBeenNthCalledWith(1, {
        from: 'deeplink',
        homeEntryId: 'fakeEntryId',
        moduleId: undefined,
        moduleItemId: undefined,
        moduleListId: undefined,
      })
    })
  })

  describe('adjust', () => {
    const originalContentfulEnvironment = env.CONTENTFUL_ENVIRONMENT

    beforeEach(() => {
      env.CONTENTFUL_ENVIRONMENT = 'master'
      adjustActions.setIsReady(true)
    })

    afterEach(() => {
      env.CONTENTFUL_ENVIRONMENT = originalContentfulEnvironment
    })

    it('should log the spectacle vivant Adjust event on the spectacle vivant home', async () => {
      mockUseHomepageData.mockReturnValueOnce({
        ...mockUseFetchHomepageByIdQueryValue,
        data: { ...highlightHeaderFixture, id: SPECTACLE_VIVANT_HOME_ID },
      })
      renderThematicHome()

      await screen.findByText('Un sous-titre')

      expect(Adjust.logEvent).toHaveBeenCalledWith(AdjustEvents.SPECTACLE_VIVANT)
    })

    it('should not log the spectacle vivant Adjust event for another home', async () => {
      renderThematicHome()

      await screen.findByLabelText('Suivre le thème')

      expect(Adjust.logEvent).not.toHaveBeenCalled()
    })
  })

  it('should set the location if present in url parameters', async () => {
    const latitude = 12
    const longitude = 14

    useRoute.mockReturnValueOnce({
      params: { homeId: 'fakeEntryId', latitude, longitude },
    })
    renderThematicHome()

    await screen.findByLabelText('Suivre le thème')

    expect(setLocationModeSpy).toHaveBeenCalledWith(LocationMode.AROUND_PLACE)

    expect(setPlaceSpy).toHaveBeenCalledWith({
      label: 'Géolocalisation',
      geolocation: {
        latitude,
        longitude,
      },
      info: '',
    })
  })
})

const renderThematicHome = () => {
  render(reactQueryProviderHOC(<ThematicHome />))
}
