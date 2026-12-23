import React from 'react'

import { MonthHeader } from 'features/bookOffer/components/Calendar/MonthHeader'
import { render, screen } from 'tests/utils/web'

describe('<MonthHeader />', () => {
  it('should render the month as a level 3 heading', () => {
    render(<MonthHeader date={new Date('2027-01-15T12:00:00Z')} addMonth={jest.fn()} />)

    expect(screen.getByRole('heading', { level: 3, name: 'Janvier 2027' })).toBeInTheDocument()
  })
})
