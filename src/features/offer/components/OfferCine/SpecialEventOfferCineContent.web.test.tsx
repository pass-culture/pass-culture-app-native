import mockdate from 'mockdate'
import React from 'react'

import { OffersStocksResponse } from 'api/gen/api'
import * as NavigationHelpers from 'features/navigation/helpers/openUrl'
import { MovieCalendarProvider } from 'features/offer/components/MoviesScreeningCalendar/MovieCalendarContext'
import { SpecialEventOfferCineContent } from 'features/offer/components/OfferCine/SpecialEventOfferCineContent'
import { offersStocksResponseSnap } from 'features/offer/fixtures/offersStocksResponse'
import { env } from 'libs/environment/env'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { LocationMode, Position } from 'libs/location/types'
import {
  defaultLocationState,
  locationActions,
  useLocationV2,
} from 'libs/locationV2/location.store'
import { getDates } from 'shared/date/getDates'
import { mockBuilder } from 'tests/mockBuilder'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent } from 'tests/utils/web'

jest.mock('features/offer/helpers/useGetVenueByDay/useGetVenuesByDay')
jest.mock('libs/firebase/analytics/analytics')
jest.mock('libs/network/NetInfoWrapper')

const mockUserLocation: Position = { latitude: 48.90374, longitude: 2.48171 }
const openUrl = jest.spyOn(NavigationHelpers, 'openUrl')

jest.mock('ui/components/anchor/AnchorContext', () => ({
  useScrollToAnchor: jest.fn,
  useRegisterAnchor: jest.fn,
}))

const defaultOffersStocksFromOfferQuery = {
  isLoading: false,
  data: mockBuilder.offersStocksResponse({}),
}
const mockuseOffersStocksFromOfferSpecialEventQuery = jest.fn(
  () => defaultOffersStocksFromOfferQuery
)
jest.mock('features/offer/queries/useOffersStocksFromOfferSpecialEventQuery', () => ({
  useOffersStocksFromOfferSpecialEventQuery: () => mockuseOffersStocksFromOfferSpecialEventQuery(),
}))

const mockedMovieOffers = [
  ...offersStocksResponseSnap.offers.map((offer) => ({
    offer: { ...offer, id: offer.id },
    isUpcoming: false,
  })),
  ...offersStocksResponseSnap.offers.map((offer) => ({
    offer: { ...offer, id: offer.id + 111 },
    isUpcoming: false,
  })),
]

const mockUseGetVenuesByDay = jest.fn(() => ({
  movieOffers: mockedMovieOffers,
  hasStocksOnlyAfter15Days: false,
}))

jest.mock('features/offer/helpers/useGetVenueByDay/useGetVenuesByDay', () => ({
  useGetVenuesByDay: () => mockUseGetVenuesByDay(),
}))

jest.mock('features/offer/helpers/getDaysWithNoScreenings', () => ({
  getSpecialEventDaysWithNoScreenings: jest.fn(),
}))

jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})

const mockOffer = mockBuilder.offerResponseV2({})

describe('SpecialEventOfferCineContentWeb', () => {
  beforeAll(() => {
    setFeatureFlags()
  })

  beforeEach(() => {
    useLocationV2.setState(defaultLocationState)
    locationActions.setLocationMode(LocationMode.AROUND_ME)
    locationActions.setGeolocPosition(mockUserLocation)
  })

  afterEach(() => {
    mockdate.reset()
  })

  it('should open url when pressing the special event FAQ link', async () => {
    const user = userEvent.setup()
    openUrl.mockResolvedValueOnce(true)

    const hookContent = {
      data: {
        offers: [
          {
            ...defaultOffersStocksFromOfferQuery.data.offers[0],
            stocks: [
              {
                ...defaultOffersStocksFromOfferQuery.data.offers[0]?.stocks[0],
                screeningFeatures: { specialEventType: 'PLEIN_AIR' },
              },
            ],
          },
        ],
      } as OffersStocksResponse,
      isLoading: false,
    }
    mockuseOffersStocksFromOfferSpecialEventQuery
      .mockReturnValueOnce(hookContent)
      .mockReturnValueOnce(hookContent)
    const calendarStartDate = new Date(
      defaultOffersStocksFromOfferQuery.data.offers[0]?.stocks[0]?.beginningDatetime ?? '2024-05-08'
    )
    calendarStartDate.setHours(calendarStartDate.getHours() - 1)
    renderOfferCineContent({ initialDates: getDates(calendarStartDate, 15) })

    expect(
      await screen.findByText('Des séances spéciales sont disponibles pour ce film.')
    ).toBeInTheDocument()

    await user.click(await screen.findByText(/Qu’est-ce qu’une séance spéciale/))

    expect(openUrl).toHaveBeenCalledWith(env.FAQ_LINK_SPECIAL_EVENT, undefined, true)
  })
})

const renderOfferCineContent = ({ initialDates = undefined }: { initialDates?: Date[] } = {}) => {
  return render(
    reactQueryProviderHOC(
      <MovieCalendarProvider
        initialDates={initialDates}
        specialEventBannerTitle="Des séances spéciales sont disponibles pour ce film.">
        <SpecialEventOfferCineContent onSeeVenuePress={jest.fn()} offer={mockOffer} />
      </MovieCalendarProvider>
    )
  )
}
