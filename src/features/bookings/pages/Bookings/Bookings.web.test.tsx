import { UseQueryResult } from '@tanstack/react-query'
import React from 'react'

import {
  BookingsListResponseV2,
  BookingsResponseV2,
  CategoryIdEnum,
  NativeCategoryIdEnumv2,
  SubcategoriesResponseModelv2,
  SubcategoryIdEnum,
} from 'api/gen'
import { bookingsSnapV2 } from 'features/bookings/fixtures'
import { convertBookingsResponseV2 } from 'features/bookings/fixtures/convertBookingsResponseV2'
import { useAvailableReactionQuery } from 'features/reactions/queries/useAvailableReactionQuery'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import * as bookingsAPI from 'queries/bookings/useBookingsQuery'
import { useSubcategoriesQuery } from 'queries/subcategories/useSubcategoriesQuery'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, checkAccessibilityFor, render } from 'tests/utils/web'

import { Bookings } from './Bookings'

jest.mock('queries/subcategories/useSubcategoriesQuery')
const mockUseSubcategories = jest.mocked(useSubcategoriesQuery)
mockUseSubcategories.mockReturnValue({
  isLoading: false,
} as UseQueryResult<SubcategoriesResponseModelv2, Error>)

jest.mock('features/search/context/SearchWrapper', () => ({
  useSearch: () => ({
    resetSearch: jest.fn(),
  }),
}))

jest.mock('libs/firebase/analytics/analytics')

jest.mock('libs/subcategories/useSubcategory')

const mockUseSubcategoriesMapping = jest.fn()
const mockUseCategoryIdMapping = jest.fn()
jest.mock('libs/subcategories/mappings', () => ({
  useSubcategoriesMapping: jest.fn(() => mockUseSubcategoriesMapping()),
  useCategoryIdMapping: jest.fn(() => mockUseSubcategoriesMapping()),
}))
mockUseSubcategoriesMapping.mockReturnValue({
  [SubcategoryIdEnum.SEANCE_CINE]: {
    isEvent: false,
    categoryId: CategoryIdEnum.CINEMA,
    nativeCategoryId: NativeCategoryIdEnumv2.SEANCES_DE_CINEMA,
  },
  [SubcategoryIdEnum.EVENEMENT_PATRIMOINE]: {
    isEvent: false,
    categoryId: CategoryIdEnum.CONFERENCE,
    nativeCategoryId: NativeCategoryIdEnumv2.EVENEMENTS_PATRIMOINE,
  },
})
mockUseCategoryIdMapping.mockReturnValue({
  [SubcategoryIdEnum.SEANCE_CINE]: CategoryIdEnum.FILM,
  [SubcategoryIdEnum.EVENEMENT_PATRIMOINE]: CategoryIdEnum.MUSEE,
})

jest.mock('features/reactions/queries/useAvailableReactionQuery')
const mockUseAvailableReaction = useAvailableReactionQuery as jest.Mock
mockUseAvailableReaction.mockReturnValue({
  data: { numberOfReactableBookings: 0, bookings: [] },
})

describe('Bookings', () => {
  beforeEach(() => {
    setFeatureFlags()
  })

  describe('Accessibility', () => {
    it('should not have basic accessibility issues', async () => {
      const { container } = renderBookings(bookingsSnapV2)

      await act(async () => {
        const results = await checkAccessibilityFor(container)

        expect(results).toHaveNoViolations()
      })
    })
  })
})

const renderBookings = (bookings: BookingsResponseV2) => {
  jest.spyOn(bookingsAPI, 'useBookingsByStatusQuery').mockImplementation((status) => {
    return {
      data: convertBookingsResponseV2(
        bookings,
        status === 'ended' ? 'endedBookings' : 'ongoingBookings'
      ),
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as UseQueryResult<BookingsListResponseV2, Error>
  })

  return render(reactQueryProviderHOC(<Bookings />))
}
