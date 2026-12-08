import React from 'react'

import {
  CategoryIdEnum,
  HomepageLabelNameEnumv2,
  NativeCategoryIdEnumv2,
  OnlineOfflinePlatformChoicesEnum,
  SearchGroupNameEnumv2,
  SubcategoryIdEnum,
} from 'api/gen'
import { useSelectedDateSpecialEventScreening } from 'features/offer/components/MovieScreeningCalendar/useSelectedDateSpecialEventScreenings'
import { useSpecialEventMovieScreeningCalendar } from 'features/offer/components/MovieScreeningCalendar/useSpecialEventMovieScreeningCalendar'
import { useOfferCTAButton } from 'features/offer/components/OfferCTAButton/useOfferCTAButton'
import { useSubcategoriesMapping } from 'libs/subcategories'
import { SubcategoriesMapping } from 'libs/subcategories/types'
import { dateBuilder, mockBuilder } from 'tests/mockBuilder'
import { render, screen } from 'tests/utils'

import { SpecialEventOfferEventCardList } from './SpecialEventOfferEventCardList'

jest.mock('features/offer/components/MovieScreeningCalendar/useSpecialEventMovieScreeningCalendar')
jest.mock('features/offer/components/MovieScreeningCalendar/useSelectedDateSpecialEventScreenings')
jest.mock('features/offer/components/OfferCTAButton/useOfferCTAButton')
jest.mock('libs/subcategories')
jest.mock('libs/firebase/analytics/analytics')

jest.mock('features/offer/components/CinemaScreeningCard/CinemaScreeningCardList', () => ({
  CinemaScreeningCardList: () => 'CinemaScreeningCardList',
}))

const object = {
  categoryId: CategoryIdEnum.CINEMA,
  appLabel: 'CINEMA',
  homepageLabelName: HomepageLabelNameEnumv2.CINEMA,
  isEvent: false,
  nativeCategoryId: NativeCategoryIdEnumv2.SEANCES_DE_CINEMA,
  onlineOfflinePlatform: OnlineOfflinePlatformChoicesEnum.ONLINE,
  searchGroupName: SearchGroupNameEnumv2.CINEMA,
}

const stockDate = new Date('2024-01-01')

const bookingData = {
  date: stockDate,
  hour: 12,
  stockId: 1,
}

describe('SpecialEventOfferEventCardList', () => {
  const mockUseMovieScreeningCalendar =
    useSpecialEventMovieScreeningCalendar as jest.MockedFunction<
      typeof useSpecialEventMovieScreeningCalendar
    >
  const mockUseSelectedDateScreening = useSelectedDateSpecialEventScreening as jest.MockedFunction<
    typeof useSelectedDateSpecialEventScreening
  >
  const mockUseOfferCTAButton = useOfferCTAButton as jest.MockedFunction<typeof useOfferCTAButton>
  const mockUseSubcategoriesMapping = useSubcategoriesMapping as jest.MockedFunction<
    typeof useSubcategoriesMapping
  >

  const stock = mockBuilder.offerStockResponse({
    beginningDatetime: dateBuilder().withDay(1).withMonth(0).withYear(2024).toString(),
  })
  const subcategoryId = SubcategoryIdEnum.SEANCE_CINE
  const defaultOffer = mockBuilder.offerForStocksResponse({
    subcategoryId,
    stocks: [stock],
  })

  beforeEach(() => {
    mockUseMovieScreeningCalendar.mockReturnValue({
      movieScreenings: {},
      movieScreeningDates: [],
      selectedDate: stockDate,
      setSelectedDate: jest.fn(),
      selectedScreeningStock: [stock],
    })

    mockUseSelectedDateScreening.mockReturnValue({
      bookingData,
      selectedDateScreenings: jest.fn().mockReturnValue([{}]),
    })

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
      onPress: jest.fn(),
      CTAOfferModal: null,
      movieScreeningUserData: {},
    })
    mockUseSubcategoriesMapping.mockReturnValue({
      [subcategoryId]: object,
    } as SubcategoriesMapping)
  })

  it('should not render CinemaScreeningCardList when screening data is not available', () => {
    mockUseSelectedDateScreening.mockReturnValueOnce({
      bookingData,
      selectedDateScreenings: jest.fn().mockReturnValue(null),
    })

    render(<SpecialEventOfferEventCardList offer={defaultOffer} />)

    expect(screen.queryByText('CinemaScreeningCardList')).toBeFalsy()
  })

  it('should use the provided selectedDate', () => {
    const selectedDate = new Date('2024-02-01')
    render(<SpecialEventOfferEventCardList offer={defaultOffer} selectedDate={selectedDate} />)

    expect(mockUseMovieScreeningCalendar).toHaveBeenCalledWith(defaultOffer.stocks, selectedDate)
  })

  it('should use the default date when selectedDate is not provided', () => {
    render(<SpecialEventOfferEventCardList offer={defaultOffer} />)

    expect(mockUseMovieScreeningCalendar).toHaveBeenCalledWith(
      defaultOffer.stocks,
      expect.any(Date)
    )
  })

  it('should pass correct props to useSelectedDateSpecialEventScreening', () => {
    render(<SpecialEventOfferEventCardList offer={defaultOffer} />)

    expect(mockUseSelectedDateScreening).toHaveBeenCalledWith({
      selectedScreeningStock: [defaultOffer.stocks[0]],
      offerId: defaultOffer.id,
      origin: 'offer',
      isExternalBookingsDisabled: defaultOffer.isExternalBookingsDisabled,
    })
  })

  it('should pass correct props to useOfferCTAButton', () => {
    render(<SpecialEventOfferEventCardList offer={defaultOffer} />)

    expect(mockUseOfferCTAButton).toHaveBeenCalledWith(
      expect.objectContaining({
        id: defaultOffer.id,
        expenseDomains: defaultOffer.expenseDomains,
        isDigital: false,
        isEducational: false,
        isEvent: false,
        subcategoryId: defaultOffer.subcategoryId,
        venue: defaultOffer.venue,
      }),
      object,
      bookingData
    )
  })
})
