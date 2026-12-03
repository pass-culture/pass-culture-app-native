import React from 'react'

import { OfferResponse } from 'api/gen'
import { Step } from 'features/bookOffer/context/reducer'
import { useBookingContext } from 'features/bookOffer/context/useBookingContext'
import { mockOffer } from 'features/bookOffer/fixtures/offer'
import { offerResponseSnap } from 'features/offer/fixtures/offerResponse'
import { beneficiaryUser } from 'fixtures/user'
import { analytics } from 'libs/analytics/provider'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { mockAuthContextWithUser } from 'tests/AuthContextUtils'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, waitFor } from 'tests/utils'

import { BookingEventChoices } from './BookingEventChoices'

jest.mock('libs/firebase/analytics/analytics')
jest.mock('features/auth/context/AuthContext')

const mockUseBooking = useBookingContext as jest.Mock

jest.mock('features/bookOffer/context/useBookingContext', () => ({
  useBookingContext: jest.fn(() => ({
    bookingState: {
      offerId: undefined,
      stockId: undefined,
      step: undefined,
      quantity: undefined,
      date: undefined,
    },
    dispatch: jest.fn(),
  })),
}))

const mockCreditOffer = 50000
jest.mock('features/offer/helpers/useHasEnoughCredit/useHasEnoughCredit', () => ({
  useCreditForOffer: jest.fn(() => mockCreditOffer),
}))

jest.mock('features/bookOffer/helpers/useBookingStock', () => ({
  useBookingStock: jest.fn(() => ({
    price: 2000,
    id: '148409',
    beginningDatetime: new Date('2021-03-02T20:00:00'),
  })),
}))

jest.mock('queries/offer/useBookingOfferQuery', () => ({
  useBookingOfferQuery: jest.fn(() => mockOffer),
}))

const OFFER_ID = 116656
const USER_ID = 1

describe('<BookingEventChoices />', () => {
  beforeEach(() => {
    mockServer.getApi<OfferResponse>(`/v3/offer/${OFFER_ID}`, offerResponseSnap)
    setFeatureFlags()
    mockAuthContextWithUser(
      {
        ...beneficiaryUser,
        id: USER_ID,
        domainsCredit: { all: { remaining: 30000, initial: 50000 }, physical: null, digital: null },
      },
      { persist: true }
    )
  })

  describe('when step is date', () => {
    beforeAll(() => {
      mockUseBooking.mockImplementation(() => ({
        bookingState: {
          offerId: OFFER_ID,
          step: Step.DATE,
        },
        dispatch: jest.fn(),
      }))
    })

    it('should display date selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      expect(await screen.findByTestId('DateStep')).toBeOnTheScreen()
    })

    it('should log the displayed modal for date step', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await screen.findByTestId('DateStep')

      expect(analytics.logDisplayModal).toHaveBeenCalledWith({
        funnel: 'booking',
        modalName: 'Date',
        userId: USER_ID,
        offerId: OFFER_ID,
      })
    })

    it('should not display hour selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await waitFor(() => {
        expect(screen.queryByTestId('HourStep')).not.toBeOnTheScreen()
      })
    })

    it('should not display duo selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await waitFor(() => {
        expect(screen.queryByText('Nombre de places')).not.toBeOnTheScreen()
      })
    })

    it('should not display price selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await waitFor(() => {
        expect(screen.queryByTestId('PricesStep')).not.toBeOnTheScreen()
      })
    })
  })

  describe('When step is hour', () => {
    beforeAll(() => {
      mockUseBooking.mockImplementation(() => ({
        bookingState: {
          offerId: OFFER_ID,
          step: Step.HOUR,
          date: '01/02/2021',
        },
        dispatch: jest.fn(),
      }))
    })

    it('should display hour selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      expect(await screen.findByTestId('HourStep')).toBeOnTheScreen()
    })

    it('should log the displayed modal for hour step', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await screen.findByTestId('HourStep')

      expect(analytics.logDisplayModal).toHaveBeenCalledWith({
        funnel: 'booking',
        modalName: 'Horaire',
        userId: USER_ID,
        offerId: OFFER_ID,
      })
    })

    it('should not display date selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await waitFor(() => {
        expect(screen.queryByTestId('DateStep')).not.toBeOnTheScreen()
      })
    })

    it('should not display price selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await waitFor(() => {
        expect(screen.queryByTestId('PricesStep')).not.toBeOnTheScreen()
      })
    })

    it('should not display duo selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await waitFor(() => {
        expect(screen.queryByText('Nombre de places')).not.toBeOnTheScreen()
      })
    })
  })

  describe('when step is price', () => {
    beforeAll(() => {
      mockUseBooking.mockImplementation(() => ({
        bookingState: {
          offerId: OFFER_ID,
          stockId: 1,
          step: Step.PRICE,
          date: '01/02/2021',
        },
        dispatch: jest.fn(),
      }))
    })

    it('should display price selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      expect(await screen.findByTestId('PricesStep')).toBeOnTheScreen()
    })

    it('should log the displayed modal for price step', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await screen.findByTestId('PricesStep')

      expect(analytics.logDisplayModal).toHaveBeenCalledWith({
        funnel: 'booking',
        modalName: 'Prix',
        userId: USER_ID,
        offerId: OFFER_ID,
      })
    })

    it('should not display date selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await waitFor(() => {
        expect(screen.queryByTestId('DateStep')).not.toBeOnTheScreen()
      })
    })

    it('should not display hour selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await waitFor(() => {
        expect(screen.queryByTestId('HourStep')).not.toBeOnTheScreen()
      })
    })

    it('should not display duo selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await waitFor(() => {
        expect(screen.queryByText('Nombre de places')).not.toBeOnTheScreen()
      })
    })
  })

  describe('When step is duo', () => {
    beforeAll(() => {
      mockUseBooking.mockImplementation(() => ({
        bookingState: {
          offerId: OFFER_ID,
          stockId: 1,
          step: Step.DUO,
          quantity: 1,
          date: '01/02/2021',
        },
        dispatch: jest.fn(),
      }))
    })

    it('should display duo selection', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      expect(await screen.findByText('Nombre de places')).toBeOnTheScreen()
    })

    it('should log the displayed modal for duo step', async () => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await screen.findByText('Nombre de places')

      expect(analytics.logDisplayModal).toHaveBeenCalledWith({
        funnel: 'booking',
        modalName: 'Nombre de places',
        userId: USER_ID,
        offerId: OFFER_ID,
      })
    })

    it.each([
      { selection: 'date', testId: 'DateStep' },
      { selection: 'hour', testId: 'HourStep' },
      { selection: 'price', testId: 'PricesStep' },
    ])('should not display $selection selection', async ({ testId }) => {
      render(reactQueryProviderHOC(<BookingEventChoices stocks={[]} />))

      await waitFor(() => {
        expect(screen.queryByTestId(testId)).not.toBeOnTheScreen()
      })
    })
  })
})
