import React from 'react'

import { BookingWrapper } from 'features/bookOffer/context/BookingWrapper'
import { Action, Step } from 'features/bookOffer/context/reducer'
import { useBookingContext } from 'features/bookOffer/context/useBookingContext'
import { MovieScreeningBookingData } from 'features/offer/components/MovieScreeningCalendar/types'
import { act, render } from 'tests/utils'

const onChildRender = jest.fn()

const Child = () => {
  const { bookingState, dispatch } = useBookingContext()
  onChildRender(bookingState.step, dispatch)
  return null
}

const getRenderedSteps = (): Step[] => onChildRender.mock.calls.map(([step]) => step)
const dispatchFromChild = (action: Action) => {
  const [, dispatch] = onChildRender.mock.calls.at(-1)
  act(() => {
    dispatch(action)
  })
}

const bookingDataMovieScreening: MovieScreeningBookingData = {
  date: new Date('2024-03-14T14:00:00.000Z'),
  hour: 15,
  stockId: 6177,
}

const renderBookingWrapper = (props: {
  visible: boolean
  bookingDataMovieScreening?: MovieScreeningBookingData
}) => (
  <BookingWrapper dismissModal={jest.fn()} offerId={20} {...props}>
    <Child />
  </BookingWrapper>
)

describe('<BookingWrapper />', () => {
  beforeEach(() => {
    onChildRender.mockClear()
  })

  it('should render children at date step without movie screening data', () => {
    render(renderBookingWrapper({ visible: true }))

    expect(getRenderedSteps()).toEqual([Step.DATE])
  })

  it('should render children directly at duo step with movie screening data', () => {
    render(renderBookingWrapper({ visible: true, bookingDataMovieScreening }))

    expect(getRenderedSteps()).toEqual([Step.DUO])
  })

  it('should render children directly at duo step when modal reopens on a movie screening', () => {
    const { rerender } = render(renderBookingWrapper({ visible: false }))
    dispatchFromChild({ type: 'RESET' })
    onChildRender.mockClear()

    rerender(renderBookingWrapper({ visible: true, bookingDataMovieScreening }))

    expect(getRenderedSteps()).toEqual([Step.DUO])
  })

  it('should keep the state when the modal stays open', () => {
    const { rerender } = render(renderBookingWrapper({ visible: true, bookingDataMovieScreening }))
    dispatchFromChild({ type: 'SELECT_QUANTITY', payload: 2 })
    dispatchFromChild({ type: 'VALIDATE_OPTIONS' })
    onChildRender.mockClear()

    rerender(
      renderBookingWrapper({
        visible: true,
        bookingDataMovieScreening: { ...bookingDataMovieScreening },
      })
    )

    expect(getRenderedSteps()).toEqual([Step.CONFIRMATION])
  })
})
