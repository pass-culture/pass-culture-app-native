import React, { useMemo, useReducer, useState } from 'react'

import { bookOfferReducer, getInitialBookingState } from 'features/bookOffer/context/reducer'
import { BookingContext } from 'features/bookOffer/pages/BookingContext'
import { MovieScreeningBookingData } from 'features/offer/components/MovieScreeningCalendar/types'

interface BookingWrapperProps {
  children: React.JSX.Element
  dismissModal: () => void
  offerId: number
  visible: boolean
  bookingDataMovieScreening?: MovieScreeningBookingData
}

export const BookingWrapper = ({
  children,
  dismissModal,
  offerId,
  visible,
  bookingDataMovieScreening,
}: BookingWrapperProps) => {
  const [bookingState, dispatch] = useReducer(
    bookOfferReducer,
    { offerId, preselectedStock: bookingDataMovieScreening },
    getInitialBookingState
  )

  // The state is reset during render (not in an effect) so that the children never render
  // with a stale step when the modal opens, which would log a wrong DisplayModal event
  const [previous, setPrevious] = useState({ offerId, visible })
  if (previous.offerId !== offerId || previous.visible !== visible) {
    setPrevious({ offerId, visible })
    const isOpening = visible && !previous.visible
    if (isOpening || previous.offerId !== offerId) {
      dispatch({
        type: 'INITIALIZE',
        payload: getInitialBookingState({ offerId, preselectedStock: bookingDataMovieScreening }),
      })
    }
  }

  const value = useMemo(
    () => ({ bookingState, dispatch, dismissModal }),
    [bookingState, dismissModal]
  )
  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>
}
