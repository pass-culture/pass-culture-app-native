import React from 'react'
import { AccessibilityInfo } from 'react-native'

import { render, screen } from 'tests/utils'

import { InputError } from './InputError'

describe('InputError Component', () => {
  it('should display the given message', () => {
    render(<InputError visible errorMessage="message" numberOfSpacesTop={1} />)

    const text = screen.getByText('message', { hidden: true })

    expect(text).toBeOnTheScreen()
  })

  it('should hide the given message', () => {
    render(<InputError visible={false} errorMessage="message" numberOfSpacesTop={1} />)

    const text = screen.queryByText('message', { hidden: true })

    expect(text).not.toBeOnTheScreen()
  })

  it('should left-align the message by default', () => {
    render(<InputError visible errorMessage="message" />)

    const text = screen.getByText('message', { hidden: true })

    expect(text).not.toHaveStyle({ textAlign: 'center' })
  })

  it('should center the message when centered', () => {
    render(<InputError visible errorMessage="message" centered />)

    const caption = screen.getByLabelText('message', { hidden: true })

    expect(caption).toHaveStyle({ textAlign: 'center' })
  })

  describe('screen reader announcement', () => {
    const announceSpy = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')

    it('should announce the message when it is accessible to screen readers', () => {
      render(<InputError visible errorMessage="message" accessibilityElementsHidden={false} />)

      expect(announceSpy).toHaveBeenCalledWith('message', { queue: true })
    })

    it('should not announce the message when it is hidden from screen readers', () => {
      render(<InputError visible errorMessage="message" />)

      expect(announceSpy).not.toHaveBeenCalled()
    })

    it('should not announce the message when it is not visible', () => {
      render(
        <InputError visible={false} errorMessage="message" accessibilityElementsHidden={false} />
      )

      expect(announceSpy).not.toHaveBeenCalled()
    })
  })
})
