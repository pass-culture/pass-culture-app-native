import React from 'react'
import { ThemeProvider } from 'styled-components'

import { CategoryIdEnum, NativeCategoryIdEnumv2, SubcategoryIdEnum } from 'api/gen'
import * as MovieCalendarContext from 'features/offer/components/MoviesScreeningCalendar/MovieCalendarContext'
import { NEXT_SCREENING_WORDING } from 'features/offer/components/MoviesScreeningCalendar/NextScreeningButton'
import { useOfferCTAButton } from 'features/offer/components/OfferCTAButton/useOfferCTAButton'
import { analytics } from 'libs/analytics/provider'
import { computedTheme } from 'tests/computedTheme'
import { mockBuilder } from 'tests/mockBuilder'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent } from 'tests/utils'
import { theme } from 'theme'

import { SpecialEventCineBlock, SpecialEventCineBlockProps } from './SpecialEventCineBlock'

jest.mock('features/offer/components/MoviesScreeningCalendar/MovieCalendarContext', () => ({
  useMovieCalendar: jest.fn(),
}))

jest.mock('features/offer/components/OfferCTAButton/useOfferCTAButton')

jest.mock('libs/firebase/analytics/analytics')

const mockUseSubcategoriesMapping = jest.fn()
jest.mock('libs/subcategories/mappings', () => ({
  useSubcategoriesMapping: jest.fn(() => mockUseSubcategoriesMapping()),
}))

const mockUseOfferCTAButton = useOfferCTAButton as jest.MockedFunction<typeof useOfferCTAButton>

const offerId = 42
const stockId = 77
const nextDateWithin15Days = new Date('2023-05-02T18:30:00.000Z')

const mockOfferVenue = mockBuilder.offerVenueResponse({
  name: 'CINEMA DE LA RUE',
})

const buildOffer = (nextDate: Date) =>
  mockBuilder.offerForStocksResponse({
    id: offerId,
    subcategoryId: SubcategoryIdEnum.SEANCE_CINE,
    venue: mockOfferVenue,
    stocks: [
      {
        ...mockBuilder.offerStockResponse({
          id: stockId,
          beginningDatetime: nextDate.toISOString(),
          features: [],
        }),
        screeningFeatures: null,
      },
    ],
  })

const mockGoToDate = jest.fn()
const mockOnPressOfferCTA = jest.fn()

const user = userEvent.setup()
jest.useFakeTimers()

describe('SpecialEventCineBlock', () => {
  beforeEach(() => {
    jest.spyOn(MovieCalendarContext, 'useMovieCalendar').mockReturnValue({
      selectedDate: new Date('2023-05-01'),
      goToDate: mockGoToDate,
      displayCalendar: jest.fn(),
      dates: [],
      disableDates: jest.fn(),
      displayDates: jest.fn(),
      displaySpecialEventBanner: jest.fn(),
    })

    mockUseSubcategoriesMapping.mockReturnValue({
      [SubcategoryIdEnum.SEANCE_CINE]: {
        isEvent: false,
        categoryId: CategoryIdEnum.CINEMA,
        nativeCategoryId: NativeCategoryIdEnumv2.SEANCES_DE_CINEMA,
      },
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
      onPress: mockOnPressOfferCTA,
      CTAOfferModal: null,
      movieScreeningUserData: {},
    })
  })

  it('logs ConsultStock and goes to the next date when the screening is within 15 days', async () => {
    renderSpecialEventCineBlock({
      offer: buildOffer(nextDateWithin15Days),
      nextDate: nextDateWithin15Days,
    })

    await user.press(await screen.findByText(NEXT_SCREENING_WORDING))

    expect(analytics.logConsultStock).toHaveBeenCalledWith({
      offerId,
      stockId,
      origin: 'offer',
    })
    expect(mockGoToDate).toHaveBeenCalledWith(nextDateWithin15Days)
    expect(mockOnPressOfferCTA).not.toHaveBeenCalled()
  })

  it('logs ConsultStock and opens the booking modal when the screening is after 15 days', async () => {
    const nextDateAfter15Days = new Date()
    nextDateAfter15Days.setDate(nextDateAfter15Days.getDate() + 20)

    renderSpecialEventCineBlock({
      offer: buildOffer(nextDateAfter15Days),
      nextDate: nextDateAfter15Days,
    })

    await user.press(await screen.findByText(NEXT_SCREENING_WORDING))

    expect(analytics.logConsultStock).toHaveBeenCalledWith({
      offerId,
      stockId,
      origin: 'offer',
    })
    expect(mockOnPressOfferCTA).toHaveBeenCalledTimes(1)
    expect(mockGoToDate).not.toHaveBeenCalled()
  })
})

const renderSpecialEventCineBlock = (props: SpecialEventCineBlockProps) => {
  return render(<SpecialEventCineBlock {...props} />, {
    wrapper: ({ children }) =>
      reactQueryProviderHOC(
        <ThemeProvider theme={{ ...theme, ...computedTheme }}>{children}</ThemeProvider>
      ),
  })
}
