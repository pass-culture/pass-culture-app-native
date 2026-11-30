import React, { useMemo, useReducer } from 'react'

import { bookOfferReducer, getInitialBookingState } from 'features/bookOffer/context/reducer'
import { BookingContext } from 'features/bookOffer/pages/BookingContext'
import { MovieScreeningBookingData } from 'features/offer/components/MovieScreeningCalendar/types'

interface BookingWrapperProps {
  children: React.JSX.Element
  dismissModal: () => void
  offerId: number
  bookingDataMovieScreening?: MovieScreeningBookingData
}

export const BookingWrapper = ({
  children,
  dismissModal,
  offerId,
  bookingDataMovieScreening,
}: BookingWrapperProps) => {
  const [bookingState, dispatch] = useReducer(
    bookOfferReducer,
    { offerId, preselectedStock: bookingDataMovieScreening },
    getInitialBookingState
  )

  const value = useMemo(
    () => ({ bookingState, dispatch, dismissModal }),
    [bookingState, dismissModal]
  )
  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>
}
