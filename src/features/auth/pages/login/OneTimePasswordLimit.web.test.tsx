import mockdate from 'mockdate'
import React from 'react'

import { useRoute } from '__mocks__/@react-navigation/native'
import { checkAccessibilityFor, render, screen } from 'tests/utils/web'

import { OneTimePasswordLimit } from './OneTimePasswordLimit'

const NOW_IN_SECONDS = 1_700_000_000

describe('<OneTimePasswordLimit />', () => {
  beforeEach(() => {
    mockdate.set(NOW_IN_SECONDS * 1000)
    useRoute.mockReturnValue({ params: { banExpirationTimestamp: NOW_IN_SECONDS + 3600 } })
  })

  describe('Accessibility', () => {
    it('should not have basic accessibility issues', async () => {
      const { container } = render(<OneTimePasswordLimit />)

      await screen.findByText('Limite d’essais atteinte')

      const results = await checkAccessibilityFor(container)

      expect(results).toHaveNoViolations()
    })
  })
})
