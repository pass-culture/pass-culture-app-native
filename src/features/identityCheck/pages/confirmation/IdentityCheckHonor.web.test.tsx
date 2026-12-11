import React from 'react'

import { navigate } from '__mocks__/@react-navigation/native'
import { api } from 'api/api'
import { initialSubscriptionState as mockState } from 'features/identityCheck/context/reducer'
import { nonBeneficiaryUser } from 'fixtures/user'
import { mockAuthContextWithUser } from 'tests/AuthContextUtils'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, checkAccessibilityFor, fireEvent, render, screen, waitFor } from 'tests/utils/web'

import { IdentityCheckHonor } from './IdentityCheckHonor'

jest.mock('features/identityCheck/context/SubscriptionContextProvider', () => ({
  useSubscriptionContext: jest.fn(() => ({
    dispatch: jest.fn(),
    ...mockState,
  })),
}))

jest.mock('libs/firebase/analytics/analytics')
jest.mock('libs/jwt/jwt')
jest.mock('features/auth/context/AuthContext')

const postHonorStatementSpy = jest.spyOn(api, 'postNativeV1SubscriptionHonorStatement')

describe('<IdentityCheckHonor/>', () => {
  beforeEach(() => {
    mockAuthContextWithUser(nonBeneficiaryUser, { persist: true })
  })

  describe('Accessibility', () => {
    it('should not have basic accessibility issues', async () => {
      const { container } = render(reactQueryProviderHOC(<IdentityCheckHonor />))
      const results = await checkAccessibilityFor(container)

      expect(results).toHaveNoViolations()
    })
  })

  it('retries refresh with Enter and ignores Enter while the retry is loading', async () => {
    let completeRefresh: () => void = () => {
      throw new Error('Refresh has not started')
    }
    const pendingRefresh = new Promise<{ data: typeof nonBeneficiaryUser; isError: boolean }>(
      (resolve) => {
        completeRefresh = () => resolve({ data: nonBeneficiaryUser, isError: false })
      }
    )
    const refetchUser = jest
      .fn()
      .mockResolvedValueOnce({ data: undefined, isError: false })
      .mockReturnValueOnce(pendingRefresh)
    mockAuthContextWithUser(nonBeneficiaryUser, { persist: true, refetchUser })
    mockServer.postApi('/v1/subscription/honor_statement', {})
    render(reactQueryProviderHOC(<IdentityCheckHonor />))

    fireEvent.keyDown(window, { key: 'Enter' })
    await waitFor(() => expect(refetchUser).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.getByText('Valider et continuer')).toBeTruthy())

    fireEvent.keyDown(window, { key: 'Enter' })
    await waitFor(() => expect(screen.getByTestId('button-loading')).toBeTruthy())
    fireEvent.keyDown(window, { key: 'Enter' })

    expect(refetchUser).toHaveBeenCalledTimes(2)
    expect(postHonorStatementSpy).toHaveBeenCalledTimes(1)
    expect(navigate).not.toHaveBeenCalled()

    await act(async () => {
      completeRefresh()
      await pendingRefresh
    })

    expect(navigate).toHaveBeenCalledWith('SubscriptionStackNavigator', {
      screen: 'BeneficiaryRequestSent',
    })
  })
})
