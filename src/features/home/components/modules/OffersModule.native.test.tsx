import mockdate from 'mockdate'
import React from 'react'
import { NativeScrollEvent, NativeSyntheticEvent } from 'react-native'
import { ReactTestInstance } from 'react-test-renderer'

import { navigate } from '__mocks__/@react-navigation/native'
import { OffersModuleParameters, HomepageModuleType } from 'features/home/types'
import { PlaylistType } from 'features/offer/enums'
import { mockedAlgoliaResponse } from 'libs/algolia/fixtures/algoliaFixtures'
import { asSearchId } from 'libs/analytics/helpers/logViewItem'
import { analytics } from 'libs/analytics/provider'
import { ContentTypes, DisplayParametersFields } from 'libs/contentful/types'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { QueryKeys } from 'libs/queryKeys'
import { ThemeProvider } from 'libs/styled'
import { ColorScheme } from 'libs/styled/useColorScheme'
import * as algoliaSimilarOffersAPI from 'queries/offer/useAlgoliaSimilarOffersQuery'
import * as ObservedPlaylistModule from 'shared/ObservedPlaylist/ObservedPlaylist'
import { Offer } from 'shared/offer/types'
import { VerticalPlaylist } from 'shared/verticalPlaylist/enums'
import { computedTheme } from 'tests/computedTheme'
import { queryCache, reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, render, screen, userEvent } from 'tests/utils'

import { OffersModule, OffersModuleProps } from './OffersModule'

mockdate.set(new Date(2020, 10, 16))

const mockHitsItems: Offer[] = [mockedAlgoliaResponse.hits[0], mockedAlgoliaResponse.hits[1]]
const mockSimilarOffers: Offer[] = [mockedAlgoliaResponse.hits[2]]
const mockNbHits = mockHitsItems.length
const mockData = {
  playlistItems: mockHitsItems,
  nbPlaylistResults: mockNbHits,
  moduleId: 'fakeModuleId',
}

const props = {
  offersModuleParameters: [{} as OffersModuleParameters],
  displayParameters: {
    minOffers: 0,
    title: 'Module title',
    layout: 'one-item-medium',
  } as DisplayParametersFields,
  moduleId: 'fakeModuleId',
  position: null,
  homeEntryId: 'fakeEntryId',
  index: 1,
  data: mockData,
}

const mockUseAlgoliaSimilarOffers = jest
  .spyOn(algoliaSimilarOffersAPI, 'useAlgoliaSimilarOffersQuery')
  .mockReturnValue(mockSimilarOffers)

const nativeEventEnd = {
  layoutMeasurement: { width: 1000 },
  contentOffset: { x: 900 },
  contentSize: { width: 1600 },
} as NativeSyntheticEvent<NativeScrollEvent>['nativeEvent']

jest.mock('features/auth/context/AuthContext')

jest.mock('queries/subcategories/useSubcategoriesQuery')

const user = userEvent.setup()
jest.useFakeTimers()

describe('OffersModule', () => {
  beforeEach(() => {
    setFeatureFlags()
  })

  it('should not render if data is undefined', () => {
    renderOffersModule({ data: undefined })

    expect(screen.toJSON()).not.toBeOnTheScreen()
  })

  it('should render hybrid playlist if recommended parameters', async () => {
    mockUseAlgoliaSimilarOffers.mockReturnValueOnce(mockSimilarOffers)
    renderOffersModule({
      recommendationParameters: { categories: ['Cinéma'] },
    })

    expect(await screen.findByText('Un lit sous une rivière')).toBeOnTheScreen()
  })

  it('should not render hybrid playlist if no recommended parameters', async () => {
    renderOffersModule({ recommendationParameters: undefined })

    await screen.findByLabelText('Module title')

    expect(screen.queryByText('Un lit sous une rivière')).not.toBeOnTheScreen()
  })

  it('should navigate to vertical playlist when we click on "Voir tout"', async () => {
    renderOffersModule({
      data: { playlistItems: mockHitsItems, nbPlaylistResults: 10, moduleId: 'fakeModuleId' },
    })

    await user.press(screen.getByText('Voir tout'))

    expect(navigate).toHaveBeenCalledWith('VerticalPlaylistOffers', {
      type: VerticalPlaylist.ModuleOffers,
      module: {
        id: 'fakeModuleId',
        title: 'Module title',
        type: HomepageModuleType.OffersModule,
        offersModuleParameters: [{}],
        displayParameters: {
          layout: 'one-item-medium',
          minOffers: 0,
          title: 'Module title',
        },
      },
    })
    expect(
      queryCache.find({
        queryKey: [QueryKeys.HOME_MODULE, 'fakeModuleId'],
        exact: false,
      })?.state.data
    ).toEqual({
      playlistItems: mockHitsItems,
      nbPlaylistResults: 10,
      moduleId: 'fakeModuleId',
    })
  })

  it('should navigate to offer with QPI playlist type when module is the QPI playlist', async () => {
    renderOffersModule({ recommendationParameters: { isQPI: true } })

    await user.press((await screen.findAllByTestId('tileImage'))[0] as ReactTestInstance)

    expect(navigate).toHaveBeenCalledWith(
      'Offer',
      expect.objectContaining({ moduleId: 'fakeModuleId', playlistType: PlaylistType.QPI_PLAYLIST })
    )
  })

  it('should navigate to offer without playlist type when module is not the QPI playlist', async () => {
    renderOffersModule({ recommendationParameters: { categories: ['Cinéma'] } })

    await user.press((await screen.findAllByTestId('tileImage'))[0] as ReactTestInstance)

    expect(navigate).toHaveBeenCalledWith(
      'Offer',
      expect.objectContaining({ moduleId: 'fakeModuleId', playlistType: undefined })
    )
  })

  describe('Analytics', () => {
    // TODO(PC-35728): fix broken test
    // eslint-disable-next-line jest/no-disabled-tests
    it.skip('should trigger logEvent "AllTilesSeen" only once', async () => {
      renderOffersModule()
      const scrollView = screen.getByTestId('offersModuleList')

      await act(async () => {
        // 1st scroll to last item => trigger
        await scrollView.props.onScroll({ nativeEvent: nativeEventEnd })
      })

      expect(analytics.logAllTilesSeen).toHaveBeenCalledWith({
        apiRecoParams: undefined,
        moduleName: props.displayParameters.title,
        numberOfTiles: mockNbHits,
      })
      expect(analytics.logAllTilesSeen).toHaveBeenCalledTimes(1)

      await act(async () => {
        await scrollView.props.onScroll({ nativeEvent: nativeEventEnd })
      })

      expect(analytics.logAllTilesSeen).toHaveBeenCalledTimes(1)
    })

    it('should trigger logEvent "ModuleDisplayedOnHomepage" when shouldModuleBeDisplayed is true', async () => {
      renderOffersModule()

      await screen.findByLabelText('Module title')

      expect(analytics.logModuleDisplayedOnHomepage).toHaveBeenNthCalledWith(1, {
        call_id: undefined,
        hybridModuleOffsetIndex: undefined,
        moduleId: props.moduleId,
        moduleType: ContentTypes.ALGOLIA,
        index: props.index,
        homeEntryId: props.homeEntryId,
        offers: ['102280', '102272'],
      })
    })

    it('should not trigger logEvent "ModuleDisplayedOnHomepage" when shouldModuleBeDisplayed is false', () => {
      mockUseAlgoliaSimilarOffers.mockReturnValueOnce(mockSimilarOffers)

      renderOffersModule({
        offersModuleParameters: [{ title: 'Search title' } as OffersModuleParameters],
        displayParameters: { ...props.displayParameters, minOffers: mockNbHits + 1 },
      })

      expect(analytics.logModuleDisplayedOnHomepage).not.toHaveBeenCalled()
    })

    it('should log ViewItem with the home module context when an offer is viewed', async () => {
      const observedPlaylistSpy = jest.spyOn(ObservedPlaylistModule, 'ObservedPlaylist')
      renderOffersModule()
      await screen.findByLabelText('Module title')

      observedPlaylistSpy.mock.lastCall?.[0].onItemViewed?.({
        key: '102280',
        index: 0,
        item: mockHitsItems[0],
      })

      expect(analytics.logViewItem).toHaveBeenCalledWith({
        origin: 'home',
        playlistIndex: 0,
        index: 0,
        type: 'offer',
        id: '102280',
        playlistId: props.moduleId,
        originId: props.homeEntryId,
        callId: undefined,
      })

      observedPlaylistSpy.mockRestore()
    })

    it('should log ViewItem with the search context when an offer is viewed', async () => {
      const observedPlaylistSpy = jest.spyOn(ObservedPlaylistModule, 'ObservedPlaylist')
      renderOffersModule({
        trackingOrigin: 'search',
        trackingOriginId: asSearchId('search-id'),
      })
      await screen.findByLabelText('Module title')

      observedPlaylistSpy.mock.lastCall?.[0].onItemViewed?.({
        key: '102280',
        index: 0,
        item: mockHitsItems[0],
      })

      expect(analytics.logViewItem).toHaveBeenCalledWith({
        origin: 'search',
        playlistIndex: 0,
        index: 0,
        type: 'offer',
        id: '102280',
        playlistId: props.moduleId,
        originId: 'search-id',
        callId: undefined,
      })

      observedPlaylistSpy.mockRestore()
    })

    it('should trigger analytics when we click on "Voir tout" button', async () => {
      renderOffersModule({
        data: { playlistItems: mockHitsItems, nbPlaylistResults: 10, moduleId: 'fakeModuleId' },
      })

      await user.press(screen.getByText('Voir tout'))

      expect(analytics.logClickSeeAll).toHaveBeenCalledWith({
        from: 'home',
        type: 'offers',
        moduleId: 'fakeModuleId',
        moduleName: 'Module title',
      })
    })

    it('should trigger logEvent "ModuleDisplayedOnHomepage" with hybrid module type', async () => {
      mockUseAlgoliaSimilarOffers.mockReturnValueOnce(mockSimilarOffers)

      renderOffersModule({ recommendationParameters: { categories: ['Cinéma'] } })

      await screen.findByLabelText('Module title')

      expect(analytics.logModuleDisplayedOnHomepage).toHaveBeenNthCalledWith(1, {
        call_id: undefined,
        moduleId: props.moduleId,
        moduleType: ContentTypes.HYBRID,
        index: props.index,
        homeEntryId: props.homeEntryId,
        hybridModuleOffsetIndex: 2,
        offers: ['102280', '102272', '102249'],
      })
    })

    it('should trigger logEvent "ModuleDisplayedOnHomepage" with hybridModuleOffsetIndex equal to one when playlist is only recommendedOffers', async () => {
      mockUseAlgoliaSimilarOffers.mockReturnValueOnce(mockSimilarOffers)
      renderOffersModule({
        data: { playlistItems: [], nbPlaylistResults: mockNbHits, moduleId: 'fakeModuleId' },
        recommendationParameters: { categories: ['Cinéma'] },
      })

      await screen.findByLabelText('Module title')

      expect(analytics.logModuleDisplayedOnHomepage).toHaveBeenNthCalledWith(1, {
        call_id: undefined,
        moduleId: props.moduleId,
        moduleType: ContentTypes.HYBRID,
        index: props.index,
        homeEntryId: props.homeEntryId,
        hybridModuleOffsetIndex: 1,
        offers: ['102249'],
      })
    })
  })
})

const renderOffersModule = (additionalProps: Partial<OffersModuleProps> = {}) =>
  render(
    reactQueryProviderHOC(
      <ThemeProvider theme={computedTheme} colorScheme={ColorScheme.LIGHT}>
        <OffersModule {...props} {...additionalProps} />
      </ThemeProvider>
    )
  )
