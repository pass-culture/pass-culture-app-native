import mockdate from 'mockdate'
import React, { createRef } from 'react'
import { ScrollView } from 'react-native'

import {
  BookingsResponseV2,
  OfferResponse,
  OffersStocksResponse,
  RefreshResponseV2,
  StockResponse,
  SubcategoriesResponseModelv2,
  SubcategoryIdEnum,
} from 'api/gen'
import { bookingsSnapV2 } from 'features/bookings/fixtures'
import { SpecialEventMoviesScreeningCalendar } from 'features/offer/components/MoviesScreeningCalendar/SpecialEventMoviesScreeningCalendar'
import { offerResponseSnap } from 'features/offer/fixtures/offerResponse'
import { offersStocksResponseSnap } from 'features/offer/fixtures/offersStocksResponse'
import { VenueOffers } from 'features/venue/types'
import { analytics } from 'libs/analytics/provider'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { subcategoriesDataTest } from 'libs/subcategories/fixtures/subcategoriesResponse'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, render, screen, userEvent } from 'tests/utils'
import { AnchorProvider } from 'ui/components/anchor/AnchorContext'

jest.mock('libs/network/NetInfoWrapper')
jest.mock('libs/firebase/analytics/analytics')

const user = userEvent.setup()

const MOCK_TIMESTAMP = '2024-05-08T12:50:00Z'
const MOCK_DATE = new Date(MOCK_TIMESTAMP)
const MOCK_NAME = 'Sailor et Lula'
const ID = 2051
const PRICE = 7

const VenueOffersResponseMatchingFixture = [
  {
    _geoloc: { lat: 47.8898, lng: -2.83593 },
    objectID: ID.toString(),
    offer: {
      dates: [MOCK_DATE.getTime(), MOCK_DATE.getTime()],
      isDigital: false,
      isDuo: true,
      name: MOCK_NAME,
      prices: [PRICE, PRICE],
      subcategoryId: SubcategoryIdEnum.CINE_PLEIN_AIR,
      thumbUrl:
        'https://storage.googleapis.com/passculture-metier-ehp-testing-assets-fine-grained/thumbs/mediations/AQBA',
    },
    venue: {},
  },
]

const venueOffersMock = { hits: VenueOffersResponseMatchingFixture, nbHits: 1 }
const mockedOfferStockResponse = { offers: [offersStocksResponseSnap.offers[0]] }

jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})

describe('SpecialEventMoviesScreeningCalendar', () => {
  beforeEach(() => {
    setFeatureFlags()
    mockdate.set(MOCK_DATE)
    mockServer.postApi<OffersStocksResponse>(`/v3/offers/stocks`, mockedOfferStockResponse)
    mockServer.getApi<OfferResponse>(`/v3/offer/${ID}`, {
      ...offerResponseSnap,
      id: ID,
      name: MOCK_NAME,
      stocks: [
        {
          id: 118929,
          beginningDatetime: MOCK_TIMESTAMP,
          price: PRICE,
          isBookable: true,
          isExpired: false,
          isForbiddenToUnderage: false,
          isSoldOut: false,
          features: [],
        },
        {
          id: 118928,
          beginningDatetime: MOCK_TIMESTAMP,
          price: PRICE,
          isBookable: true,
          isExpired: false,
          isForbiddenToUnderage: false,
          isSoldOut: false,
          features: [],
        },
      ],
    })
    mockServer.getApi<SubcategoriesResponseModelv2>(`/v1/subcategories/v2`, subcategoriesDataTest)
    mockServer.postApi<RefreshResponseV2>('/v2/refresh_access_token', {
      accessToken: 'toto',
      refreshToken: '',
    })
    mockServer.getApi<BookingsResponseV2>('/v2/bookings', bookingsSnapV2)
  })

  it('should render SpecialEventMoviesScreeningCalendar correctly on mobile', async () => {
    renderSpecialEventMoviesScreeningCalendar({
      isDesktopViewport: false,
      venueOffers: venueOffersMock,
    })

    await act(async () => {})

    expect((await screen.findAllByText('Mer.'))[0]).toBeOnTheScreen()

    await act(async () => {})

    expect(screen.getByText('8')).toBeOnTheScreen()
    expect(screen.getAllByText('Mai')[0]).toBeOnTheScreen()
  })

  it('should render SpecialEventMoviesScreeningCalendar correctly on desktop', async () => {
    renderSpecialEventMoviesScreeningCalendar({
      isDesktopViewport: true,
      venueOffers: venueOffersMock,
    })

    await act(async () => {})

    expect((await screen.findAllByText('Mercredi'))[0]).toBeOnTheScreen()
    expect(screen.getByText('8')).toBeOnTheScreen()
    expect(screen.getAllByText('Mai')[0]).toBeOnTheScreen()
  })

  it('should display special event banner when offer has special event screenings', async () => {
    const stocksResponse = {
      offers: [
        {
          ...offersStocksResponseSnap.offers[0],
          stocks: [
            {
              id: 118928,
              beginningDatetime: MOCK_TIMESTAMP,
              price: PRICE,
              isBookable: true,
              isExpired: false,
              isForbiddenToUnderage: false,
              isSoldOut: false,
              screeningFeatures: { specialEventType: 'PLEIN_AIR' },
            } as StockResponse,
          ],
        },
      ],
    }
    mockServer.postApi<OffersStocksResponse>(`/v3/offers/stocks`, stocksResponse)

    renderSpecialEventMoviesScreeningCalendar({
      isDesktopViewport: false,
      venueOffers: venueOffersMock,
    })

    await act(async () => {})

    expect(
      await screen.findByText('Des séances spéciales sont disponibles dans ce lieu.')
    ).toBeOnTheScreen()
  })

  it('should log ConsultDetails when pressing the special event FAQ link', async () => {
    const stocksResponse = {
      offers: [
        {
          ...offersStocksResponseSnap.offers[0],
          stocks: [
            {
              id: 118928,
              beginningDatetime: MOCK_TIMESTAMP,
              price: PRICE,
              isBookable: true,
              isExpired: false,
              isForbiddenToUnderage: false,
              isSoldOut: false,
              screeningFeatures: { specialEventType: 'PLEIN_AIR' },
            } as StockResponse,
          ],
        },
      ],
    }
    mockServer.postApi<OffersStocksResponse>(`/v3/offers/stocks`, stocksResponse)

    renderSpecialEventMoviesScreeningCalendar({
      isDesktopViewport: false,
      venueOffers: {
        ...venueOffersMock,
        hits: venueOffersMock.hits.map((hit) => ({ ...hit, venue: { id: 42 } })),
      },
    })

    await act(async () => {})

    await user.press(await screen.findByText(/Qu’est-ce qu’une séance spéciale/))

    expect(analytics.logConsultDetails).toHaveBeenCalledWith({
      featureName: 'SpecialMovieScreening',
      origin: 'venue',
      venueId: 42,
    })
  })
})

const renderSpecialEventMoviesScreeningCalendar = ({
  isDesktopViewport = false,
  venueOffers,
}: {
  isDesktopViewport?: boolean
  venueOffers: VenueOffers
}) => {
  render(
    reactQueryProviderHOC(
      <AnchorProvider scrollViewRef={createRef<ScrollView>()} handleCheckScrollY={() => 0}>
        <SpecialEventMoviesScreeningCalendar venueOffers={venueOffers} />
      </AnchorProvider>
    ),
    {
      theme: { isDesktopViewport },
    }
  )
}
