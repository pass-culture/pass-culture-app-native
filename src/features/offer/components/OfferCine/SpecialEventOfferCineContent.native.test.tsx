import mockdate from 'mockdate'
import React from 'react'

import { navigate } from '__mocks__/@react-navigation/native'
import { OffersStocksResponse } from 'api/gen/api'
import { MovieCalendarProvider } from 'features/offer/components/MoviesScreeningCalendar/MovieCalendarContext'
import { SpecialEventOfferCineBlock } from 'features/offer/components/OfferCine/SpecialEventOfferCineBlock'
import { SpecialEventOfferCineContent } from 'features/offer/components/OfferCine/SpecialEventOfferCineContent'
import { OfferCTAProvider } from 'features/offer/components/OfferContent/OfferCTAProvider'
import { offersStocksResponseSnap } from 'features/offer/fixtures/offersStocksResponse'
import { analytics } from 'libs/analytics/provider'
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
import { act, render, screen, userEvent } from 'tests/utils'

jest.mock('features/offer/helpers/useGetVenueByDay/useGetVenuesByDay')
jest.mock('libs/firebase/analytics/analytics')
jest.mock('libs/network/NetInfoWrapper')

const mockUserLocation: Position = { latitude: 48.90374, longitude: 2.48171 }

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

jest.useFakeTimers()
const user = userEvent.setup()

describe('SpecialEventOfferCineContent', () => {
  beforeAll(() => {
    setFeatureFlags()
  })

  beforeEach(() => {
    useLocationV2.setState(defaultLocationState)
    locationActions.setLocationMode(LocationMode.AROUND_ME)
    locationActions.setGeolocPosition(mockUserLocation)
    navigate.mockClear()
  })

  afterEach(() => {
    mockdate.reset()
  })

  it('should display special event banner when offer has special event screenings', async () => {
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

    await act(async () => {})

    expect(
      await screen.findByText('Des séances spéciales sont disponibles pour ce film.')
    ).toBeOnTheScreen()
  })

  it('should log ConsultDetails when pressing the special event FAQ link', async () => {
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
    mockdate.set(
      new Date(
        defaultOffersStocksFromOfferQuery.data.offers[0]?.stocks[0]?.beginningDatetime ??
          '2024-05-08'
      )
    )

    render(
      reactQueryProviderHOC(
        <OfferCTAProvider>
          <SpecialEventOfferCineBlock title="Séances" offer={mockOffer} />
        </OfferCTAProvider>
      )
    )

    await act(async () => {})

    await user.press(await screen.findByText(/Qu’est-ce qu’une séance spéciale/))

    expect(analytics.logConsultDetails).toHaveBeenCalledWith({
      featureName: 'SpecialMovieScreening',
      origin: 'offer',
      offerId: mockOffer.id,
    })
  })

  it('should navigate to FAQ webview when pressing the special event FAQ link', async () => {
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

    await user.press(await screen.findByText(/Qu’est-ce qu’une séance spéciale/))

    expect(navigate).toHaveBeenCalledWith('SpecialEventFAQWebview', undefined)
  })

  it('should not display special event banner if offer has had special event screenings in the past', async () => {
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

    renderOfferCineContent({ initialDates: getDates(new Date(), 15) })

    await act(async () => {})

    expect(
      screen.queryByText('Des séances spéciales sont disponibles pour ce film')
    ).not.toBeOnTheScreen()
  })
})

it('should not display special event banner if offer have special event screenings beyond calendar range', async () => {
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
    defaultOffersStocksFromOfferQuery.data.offers[0]?.stocks[0]?.beginningDatetime ?? '2023-05-08'
  )
  calendarStartDate.setFullYear(calendarStartDate.getFullYear() - 1)
  renderOfferCineContent({ initialDates: getDates(calendarStartDate, 15) })

  await act(async () => {})

  expect(
    screen.queryByText('Des séances spéciales sont disponibles pour ce film.')
  ).not.toBeOnTheScreen()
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
