import React from 'react'

import { render, screen } from 'tests/utils'
import { FieldErrorMessage } from 'ui/components/inputs/FieldErrorMessage'

describe('FieldErrorMessage', () => {
  it('should display the message', () => {
    render(<FieldErrorMessage message="Format de l’e-mail incorrect" />)

    expect(screen.getByText('Format de l’e-mail incorrect')).toBeOnTheScreen()
  })

  it('should not expose the decorative icon to screen readers', () => {
    render(<FieldErrorMessage message="Format de l’e-mail incorrect" />)

    expect(screen.queryByRole('image')).not.toBeOnTheScreen()
  })
})
