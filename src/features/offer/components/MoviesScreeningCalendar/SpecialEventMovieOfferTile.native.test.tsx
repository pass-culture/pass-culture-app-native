import { addDays } from 'date-fns'
import mockdate from 'mockdate'
import React, { createRef } from 'react'
import { ScrollView } from 'react-native'

import {
  CategoryIdEnum,
  NativeCategoryIdEnumv2,
  SearchGroupNameEnumv2,
  SubcategoryIdEnum,
} from 'api/gen'
import { MovieCalendarProvider } from 'features/offer/components/MoviesScreeningCalendar/MovieCalendarContext'
import * as MovieCalendarContext from 'features/offer/components/MoviesScreeningCalendar/MovieCalendarContext'
import { NEXT_SCREENING_WORDING } from 'features/offer/components/MoviesScreeningCalendar/NextScreeningButton'
import { SpecialEventMovieOfferTile } from 'features/offer/components/MoviesScreeningCalendar/SpecialEventMovieOfferTile'
import { SpecialEventMovieOffer } from 'features/offer/components/MoviesScreeningCalendar/specialEventTypes'
import { VenueOffers } from 'features/venue/types'
import { analytics } from 'libs/analytics/provider'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { getDates } from 'shared/date/getDates'
import { mockBuilder } from 'tests/mockBuilder'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent } from 'tests/utils'
import { AnchorProvider } from 'ui/components/anchor/AnchorContext'

jest.mock('libs/firebase/analytics/analytics')
jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})

const MOCK_TIMESTAMP = '2024-05-08T12:50:00Z'
const MOCK_DATE = new Date(MOCK_TIMESTAMP)

const VENUE_OFFERS_HIT = {
  _geoloc: { lat: 47.8898, lng: -2.83593 },
  objectID: '1234',
  offer: {
    dates: [MOCK_DATE.getTime(), MOCK_DATE.getTime()],
    isDigital: false,
    isDuo: true,
    name: 'Harry potter',
    prices: [7],
    subcategoryId: SubcategoryIdEnum.SEANCE_CINE,
    thumbUrl:
      'https://storage.googleapis.com/passculture-metier-ehp-testing-assets-fine-grained/thumbs/mediations/AQBA',
  },
  venue: {},
}

const VENUE_OFFERS_MOCK = { hits: [VENUE_OFFERS_HIT], nbHits: 1 }

const MOCK_MOVIE_OFFER = {
  isUpcoming: false,
  nextDate: new Date('2025-02-07T20:30:10Z'),
  offer: {
    ...mockBuilder.offerForStocksResponse({ id: 1 }),
    stocks: [
      {
        ...mockBuilder.offerStockResponse({
          beginningDatetime: MOCK_TIMESTAMP,
          features: [],
          price: 570,
        }),
        screeningFeatures: {
          accessibility: { audio: [], mental: [], motor: [], visual: [] },
          audio: null,
          language: 'VO',
          specialEventType: null,
          video: null,
        },
      },
    ],
  },
}

const mockSelectedDate = new Date(MOCK_TIMESTAMP)
const mockDisplayCalendar = jest.fn()
const mockGoToDate = jest.fn()
jest.spyOn(MovieCalendarContext, 'useMovieCalendar').mockReturnValue({
  selectedDate: mockSelectedDate,
  goToDate: mockGoToDate,
  displayCalendar: mockDisplayCalendar,
  dates: [],
  disableDates: jest.fn(),
  displayDates: jest.fn(),
  displaySpecialEventBanner: jest.fn(),
})

const mockUseSubcategoriesMapping = jest.fn()
mockUseSubcategoriesMapping.mockReturnValue({
  [SubcategoryIdEnum.SEANCE_CINE]: {
    isEvent: false,
    categoryId: CategoryIdEnum.CINEMA,
    nativeCategoryId: NativeCategoryIdEnumv2.SEANCES_DE_CINEMA,
  },
})
jest.mock('libs/subcategories/mappings', () => ({
  useSubcategoriesMapping: () => mockUseSubcategoriesMapping(),
}))

const mockUseSearchGroupLabel = jest.fn()
mockUseSearchGroupLabel.mockReturnValue(SearchGroupNameEnumv2.CINEMA)
jest.mock('libs/subcategories/useSearchGroupLabel', () => ({
  useSearchGroupLabel: () => mockUseSearchGroupLabel(),
}))

const mockOnPressOfferCTA = jest.fn()
const mockUseOfferCTAButton = jest.fn()
mockUseOfferCTAButton.mockReturnValue({
  ctaWordingAndAction: {
    onPress: jest.fn(),
    bottomBannerText: 'CTA',
    externalNav: {
      url: '',
    },
    isDisabled: false,
    wording: 'CTA',
    navigateTo: {
      screen: 'Offer',
    },
  },
  showOfferModal: jest.fn(),
  openModalOnNavigation: false,
  onPress: mockOnPressOfferCTA,
  CTAOfferModal: null,
  movieScreeningUserData: {},
})
jest.mock('features/offer/components/OfferCTAButton/useOfferCTAButton', () => ({
  useOfferCTAButton: () => mockUseOfferCTAButton(),
}))

jest.useFakeTimers()
const user = userEvent.setup()

describe('SpecialEventMovieOfferTile', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    setFeatureFlags()
    mockdate.set(MOCK_DATE)
  })

  afterEach(() => {
    mockdate.reset()
  })

  describe('with screening on selected date', () => {
    const ID = '4321'
    const movieOffer = { ...MOCK_MOVIE_OFFER, offer: { ...MOCK_MOVIE_OFFER.offer, id: +ID } }
    const venueOffersHit = { ...VENUE_OFFERS_HIT, objectID: ID }
    const venueOffers = { ...VENUE_OFFERS_MOCK, hits: [...VENUE_OFFERS_MOCK.hits, venueOffersHit] }

    it('should render offer component', async () => {
      renderSpecialEventMovieOfferTile({ movieOffer, venueOffers })

      expect(await screen.findByText(VENUE_OFFERS_HIT.offer.name)).toBeOnTheScreen()
    })
  })

  describe('without screening on selected date', () => {
    const ID = '4321'
    const venueOffersHit = { ...VENUE_OFFERS_HIT, objectID: ID }
    const venueOffers = { ...VENUE_OFFERS_MOCK, hits: [...VENUE_OFFERS_MOCK.hits, venueOffersHit] }

    it('should not render offer component', () => {
      renderSpecialEventMovieOfferTile({ movieOffer: MOCK_MOVIE_OFFER, venueOffers })

      expect(screen.queryByText(VENUE_OFFERS_HIT.offer.name)).not.toBeOnTheScreen()
    })
  })

  describe('with next screening date', () => {
    const TODAY_PLUS_20_DAYS = addDays(MOCK_DATE, 20)
    const TODAY_PLUS_10_DAYS = addDays(MOCK_DATE, 10)

    it('should render next screening button', async () => {
      renderSpecialEventMovieOfferTile({
        movieOffer: MOCK_MOVIE_OFFER,
        venueOffers: VENUE_OFFERS_MOCK,
        nextScreeningDate: TODAY_PLUS_20_DAYS,
      })

      expect(await screen.findByText(NEXT_SCREENING_WORDING)).toBeOnTheScreen()
    })

    it('should open booking modal on press when nextScreeningDate is at least 15 days after today', async () => {
      renderSpecialEventMovieOfferTile({
        movieOffer: MOCK_MOVIE_OFFER,
        venueOffers: VENUE_OFFERS_MOCK,
        nextScreeningDate: TODAY_PLUS_20_DAYS,
      })

      const nextScreeningButton = await screen.findByText(NEXT_SCREENING_WORDING)

      await user.press(nextScreeningButton)

      expect(mockOnPressOfferCTA).toHaveBeenCalledWith()
    })

    it('should trigger calendar scroll on press when nextScreeningDate is within the next 15 days', async () => {
      renderSpecialEventMovieOfferTile({
        movieOffer: MOCK_MOVIE_OFFER,
        venueOffers: VENUE_OFFERS_MOCK,
        nextScreeningDate: TODAY_PLUS_10_DAYS,
      })

      const nextScreeningButton = await screen.findByText(NEXT_SCREENING_WORDING)

      await user.press(nextScreeningButton)

      expect(mockGoToDate).toHaveBeenCalledWith(TODAY_PLUS_10_DAYS)
    })

    it('logs ConsultStock with the next screening stock', async () => {
      const nextStockId = 91
      const nextScreeningDate = TODAY_PLUS_10_DAYS
      const stock = MOCK_MOVIE_OFFER.offer.stocks[0]
      if (!stock) {
        throw new Error('Missing screening stock')
      }

      const movieOffer = {
        ...MOCK_MOVIE_OFFER,
        offer: {
          ...MOCK_MOVIE_OFFER.offer,
          stocks: [
            {
              ...stock,
              id: nextStockId,
              beginningDatetime: nextScreeningDate.toISOString(),
            },
          ],
        },
      }

      renderSpecialEventMovieOfferTile({
        movieOffer,
        venueOffers: VENUE_OFFERS_MOCK,
        nextScreeningDate,
      })

      await user.press(await screen.findByText(NEXT_SCREENING_WORDING))

      expect(analytics.logConsultStock).toHaveBeenCalledWith({
        offerId: movieOffer.offer.id,
        stockId: nextStockId,
        origin: 'venue',
      })
      expect(mockGoToDate).toHaveBeenCalledWith(nextScreeningDate)
    })
  })
})

const renderSpecialEventMovieOfferTile = ({
  movieOffer,
  venueOffers,
  nextScreeningDate,
  isDesktopViewport = false,
}: {
  movieOffer: SpecialEventMovieOffer
  venueOffers: VenueOffers
  nextScreeningDate?: Date
  isDesktopViewport?: boolean
}) => {
  const next15Dates = getDates(new Date(), 15)
  render(
    reactQueryProviderHOC(
      <AnchorProvider scrollViewRef={createRef<ScrollView>()} handleCheckScrollY={() => 0}>
        <MovieCalendarProvider initialDates={next15Dates}>
          <SpecialEventMovieOfferTile
            movieOffer={movieOffer}
            venueOffers={venueOffers}
            isLast={false}
            nextScreeningDate={nextScreeningDate}
          />
        </MovieCalendarProvider>
      </AnchorProvider>
    ),
    {
      theme: { isDesktopViewport },
    }
  )
}
