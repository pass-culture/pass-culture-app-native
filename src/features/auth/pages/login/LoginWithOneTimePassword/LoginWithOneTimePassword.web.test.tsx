import React from 'react'

import { useRoute } from '__mocks__/@react-navigation/native'
import { useOneTimePassword } from 'features/auth/pages/login/LoginWithOneTimePassword/helpers/useOneTimePassword'
import { render, checkAccessibilityFor, screen } from 'tests/utils/web'

import { LoginWithOneTimePassword } from './LoginWithOneTimePassword'

jest.mock('features/auth/pages/login/LoginWithOneTimePassword/helpers/useOneTimePassword')
jest.mocked(useOneTimePassword).mockReturnValue({
  canRequestOtpChallengeAt: undefined,
  otpLength: 6,
  remainingAttempts: undefined,
  isPending: false,
  handleRequestOtpChallenge: jest.fn(),
  handleSendOtpResponse: jest.fn(),
})

jest.mock('react-native-safe-area-context', () => ({
  ...(jest.requireActual('react-native-safe-area-context') as Record<string, unknown>),
  useSafeAreaInsets: () => ({ bottom: 16, right: 16, left: 16, top: 16 }),
}))

describe('<LoginWithOneTimePassword />', () => {
  beforeEach(() => {
    useRoute.mockReturnValue({ params: { mfaToken: 'mfaToken' } })
  })

  describe('Accessibility', () => {
    it('should not have basic accessibility issues', async () => {
      const { container } = render(<LoginWithOneTimePassword />)

      expect(
        screen.getByText('Saisis le code de vérification que tu as reçu à ton adresse e-mail')
      ).toBeInTheDocument()

      const results = await checkAccessibilityFor(container)

      expect(results).toHaveNoViolations()
    })
  })
})
