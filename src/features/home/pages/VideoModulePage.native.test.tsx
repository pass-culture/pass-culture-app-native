import React from 'react'
import { PLAYER_STATES } from 'react-native-youtube-iframe'

import { navigate, useRoute } from '__mocks__/@react-navigation/native'
import MockedYouTubePlayer from '__mocks__/react-native-youtube-iframe'
import { SubcategoriesResponseModelv2 } from 'api/gen'
import { VideoModulePage } from 'features/home/pages/VideoModulePage'
import { useVideoOffersQuery } from 'features/home/queries/useVideoOffersQuery'
import * as useGoBack from 'features/navigation/useGoBack'
import { analytics } from 'libs/analytics/provider'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { subcategoriesDataTest } from 'libs/subcategories/fixtures/subcategoriesResponse'
import { offersFixture } from 'shared/offer/offer.fixture'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent, waitFor } from 'tests/utils'

jest.mock('libs/firebase/analytics/analytics')

const mockGoBack = jest.fn()
jest.spyOn(useGoBack, 'useGoBack').mockReturnValue({
  goBack: mockGoBack,
  canGoBack: jest.fn(() => true),
})

jest.mock('features/home/queries/useVideoOffersQuery')
const mockUseVideoOffersQuery = useVideoOffersQuery as jest.Mock

const mockTranscription =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Cras cursus augue nec ligula dapibus, in varius sapien fermentum. Aenean euismod enim ipsum, a lacinia nulla luctus sed. Ut eget pellentesque augue, sed blandit mi. Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae; Fusce iaculis nunc sapien, at viverra libero mattis non. Integer imperdiet interdum cursus. Donec convallis sodales purus, sed dapibus mi. Nulla efficitur orci quis ante auctor, a semper odio rhoncus. Nulla mollis aliquet sapien at fermentum. Vivamus pharetra dui odio, ut euismod neque laoreet a.'
const mockParams = {
  moduleId: 'module-123',
  moduleName: 'Mon Super Module',
  videoTitle: 'Titre de la vidéo',
  videoTag: 'Cinéma',
  videoPublicationDate: '2023-10-27T10:00:00Z',
  videoDescription: 'Une description sympa',
  offerTitle: 'Les offres à ne pas manquer',
  isMultiOffer: false,
  offersModuleParameters: {},
  transcription: mockTranscription,
}

const user = userEvent.setup()
jest.useFakeTimers()

describe('VideoModulePage', () => {
  beforeEach(() => {
    mockServer.getApi<SubcategoriesResponseModelv2>('/v1/subcategories/v2', subcategoriesDataTest)
    setFeatureFlags()
  })

  describe('When isMultiOffer is false', () => {
    beforeEach(() => {
      useRoute.mockReturnValue({
        params: mockParams,
      })

      mockUseVideoOffersQuery.mockReturnValue({ offers: [...offersFixture] })
    })

    it('should execute go back when pressing header back button', async () => {
      render(reactQueryProviderHOC(<VideoModulePage />))

      await user.press(await screen.findByLabelText('Revenir en arrière'))

      expect(mockGoBack).toHaveBeenCalledTimes(1)
    })

    it('should display video description when defined', () => {
      render(reactQueryProviderHOC(<VideoModulePage />))

      expect(screen.getByText('Une description sympa')).toBeOnTheScreen()
    })

    it('should display video mono offer tile when isMultiOffer is false and there are offers', () => {
      render(reactQueryProviderHOC(<VideoModulePage />))

      expect(screen.getByTestId('videoMonoOfferTile')).toBeOnTheScreen()
    })

    it('should open transcription modal when pressing see transcription button', async () => {
      render(reactQueryProviderHOC(<VideoModulePage />))

      await user.press(await screen.findByText('Voir la transcription'))

      expect(await screen.findByText(mockTranscription)).toBeOnTheScreen()
    })

    it('should use the tracking origin when logging video consultation', async () => {
      useRoute.mockReturnValueOnce({
        params: {
          ...mockParams,
          homeEntryId: 'home-entry',
          youtubeVideoId: 'video-id',
          trackingOrigin: 'search',
        },
      })
      mockUseVideoOffersQuery.mockReturnValueOnce({ offers: [...offersFixture] })
      MockedYouTubePlayer.setPlayerState(PLAYER_STATES.UNSTARTED)

      render(reactQueryProviderHOC(<VideoModulePage />))

      await waitFor(() => {
        expect(analytics.logConsultVideo).toHaveBeenCalledWith(
          expect.objectContaining({ from: 'search', moduleId: 'module-123' })
        )
      })
    })

    it('should trigger ClickSeeVideoTranscription log when pressing see transcription button', async () => {
      render(reactQueryProviderHOC(<VideoModulePage />))

      await user.press(await screen.findByText('Voir la transcription'))

      expect(analytics.logClickSeeVideoTranscription).toHaveBeenCalledWith({
        from: 'videoModal',
        moduleId: 'module-123',
      })
    })

    describe('should trigger hasDismissedModal log', () => {
      it('When pressing header back button', async () => {
        render(reactQueryProviderHOC(<VideoModulePage />))

        await user.press(await screen.findByLabelText('Revenir en arrière'))

        expect(analytics.logHasDismissedModal).toHaveBeenCalledWith({
          modalType: 'video',
          moduleId: 'module-123',
          seenDuration: 135,
          videoDuration: 267,
        })
      })

      it('When pressing offer in video mono offer tile', async () => {
        render(reactQueryProviderHOC(<VideoModulePage />))

        await user.press(await screen.findByText('La nuit des temps'))

        expect(analytics.logHasDismissedModal).toHaveBeenCalledWith({
          modalType: 'video',
          moduleId: 'module-123',
          seenDuration: 135,
          videoDuration: 267,
        })
      })
    })
  })

  describe('When isMultiOffer is true', () => {
    beforeEach(() => {
      useRoute.mockReturnValue({
        params: { ...mockParams, isMultiOffer: true },
      })
      mockUseVideoOffersQuery.mockReturnValue({ offers: [...offersFixture] })
    })

    it('should display video multi offer list when isMultiOffer is true', () => {
      render(reactQueryProviderHOC(<VideoModulePage />))

      expect(screen.getByText('La nuit des temps')).toBeOnTheScreen()
      expect(screen.getByText('Un lit sous une rivière')).toBeOnTheScreen()
    })

    it('should trigger hasDismissedModal log when pressing offer in video multi offer list', async () => {
      render(reactQueryProviderHOC(<VideoModulePage />))

      await user.press(await screen.findByText('La nuit des temps'))

      expect(analytics.logHasDismissedModal).toHaveBeenCalledWith({
        modalType: 'video',
        moduleId: 'module-123',
        seenDuration: 135,
        videoDuration: 267,
      })
    })
  })

  describe('When thematic home entry id and title defined', () => {
    beforeEach(() => {
      useRoute.mockReturnValue({
        params: {
          ...mockParams,
          thematicHomeEntryId: 'homeEntryId',
          thematicHomeTitle: 'Si tu veux en voir en plus',
        },
      })

      mockUseVideoOffersQuery.mockReturnValue({ offers: [...offersFixture] })
    })

    it('should display thematic home redirection button', async () => {
      render(reactQueryProviderHOC(<VideoModulePage />))

      expect(screen.getByText('Si tu veux en voir en plus')).toBeOnTheScreen()
    })

    it('should redirect to thematic home when pressing redirection button', async () => {
      render(reactQueryProviderHOC(<VideoModulePage />))

      await user.press(screen.getByText('Si tu veux en voir en plus'))

      expect(navigate).toHaveBeenCalledWith('ThematicHome', {
        from: 'videoModule',
        homeId: 'homeEntryId',
        moduleId: 'module-123',
      })
    })
  })
})
