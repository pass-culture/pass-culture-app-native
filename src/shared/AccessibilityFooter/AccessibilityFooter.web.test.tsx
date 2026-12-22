import React from 'react'

import { useIsFocused } from '__mocks__/@react-navigation/native'
import { useFooterId } from 'shared/AccessibilityFooter/accessibilityFooter.store'
import { render, renderHook, screen } from 'tests/utils/web'

import { AccessibilityFooter } from './AccessibilityFooter'

describe('AccessibilityFooter (web)', () => {
  afterEach(() => {
    // Drops any unconsumed mockReturnValueOnce so it cannot leak into the next test
    useIsFocused.mockReset()
    useIsFocused.mockReturnValue(true)
  })

  it('should render footer container', () => {
    render(<AccessibilityFooter />)

    expect(screen.getByTestId('accessibility-footer-container')).toBeInTheDocument()

    expect(screen.getByTestId('accessibility-footer-container').tagName).toBe('FOOTER')
  })

  describe('quick access target', () => {
    it('should register the footer of the focused screen', () => {
      render(<AccessibilityFooter />)

      const { result } = renderHook(useFooterId)

      expect(result.current).toBe(screen.getByTestId('accessibility-footer-container').id)
    })

    it('should not register the footer of a screen that is not focused', () => {
      useIsFocused.mockReturnValueOnce(false)
      render(<AccessibilityFooter />)

      const { result } = renderHook(useFooterId)

      expect(result.current).toBeNull()
    })

    it('should register the focused screen footer when an unfocused screen footer is also mounted', () => {
      useIsFocused.mockReturnValueOnce(true).mockReturnValueOnce(false)
      render(
        <React.Fragment>
          <AccessibilityFooter />
          <AccessibilityFooter />
        </React.Fragment>
      )

      const { result } = renderHook(useFooterId)

      const [focusedScreenFooter] = screen.getAllByTestId('accessibility-footer-container')

      expect(result.current).toBe(focusedScreenFooter?.id)
    })

    it('should unregister the footer when it is unmounted', () => {
      const { unmount } = render(<AccessibilityFooter />)

      unmount()
      const { result } = renderHook(useFooterId)

      expect(result.current).toBeNull()
    })
  })
})
