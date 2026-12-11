import mockdate from 'mockdate'
import React from 'react'

import { navigate } from '__mocks__/@react-navigation/native'
import { api } from 'api/api'
import { useAuthContext } from 'features/auth/context/AuthContext'
import { IdentityCheckHonor } from 'features/identityCheck/pages/confirmation/IdentityCheckHonor'
import { beneficiaryUser, nonBeneficiaryUser } from 'fixtures/user'
import { mockAuthContextWithUser } from 'tests/AuthContextUtils'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent, waitFor } from 'tests/utils'
import * as snackBarStore from 'ui/designSystem/Snackbar/snackBar.store'

jest.mock('libs/jwt/jwt')
jest.mock('features/auth/context/AuthContext')
const mockUseAuthContext = useAuthContext as jest.Mock

const mockDispatch = jest.fn()
jest.mock('features/identityCheck/context/SubscriptionContextProvider', () => ({
  useSubscriptionContext: () => ({
    dispatch: mockDispatch,
    confirmation: {
      accepted: true,
    },
  }),
}))

jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})

const user = userEvent.setup()
const postHonorStatementSpy = jest.spyOn(api, 'postNativeV1SubscriptionHonorStatement')

jest.useFakeTimers()

describe('<IdentityCheckHonor/>', () => {
  beforeAll(() => {
    mockAuthContextWithUser(nonBeneficiaryUser, { persist: true })
  })

  beforeEach(() => {
    mockAuthContextWithUser(nonBeneficiaryUser, {
      persist: true,
      refetchUser: jest.fn().mockResolvedValue({ data: nonBeneficiaryUser, isError: false }),
    })
    mockdate.set(new Date('2020-12-01T00:00:00.000Z'))
    mockServer.postApi('/v1/subscription/honor_statement', {})
  })

  it('should render correctly', () => {
    renderIdentityCheckHonor()

    expect(screen).toMatchSnapshot()
  })

  it('should navigate to BeneficiaryRequestSent on postHonorStatement request success if user is not beneficiary yet', async () => {
    renderIdentityCheckHonor()

    await user.press(screen.getByText('Valider et continuer'))

    expect(navigate).toHaveBeenCalledWith('SubscriptionStackNavigator', {
      screen: 'BeneficiaryRequestSent',
    })
  })

  it('should navigate to BeneficiaryAccountCreated on postHonorStatement request success if user is beneficiary', async () => {
    const currentUser = {
      ...beneficiaryUser,
      depositExpirationDate: '2021-12-01T00:00:00.000Z',
    }
    mockUseAuthContext.mockReturnValueOnce({
      user,
      refetchUser: async () => ({ data: currentUser }),
    })

    renderIdentityCheckHonor()

    await user.press(screen.getByText('Valider et continuer'))

    expect(navigate).toHaveBeenCalledWith('SubscriptionStackNavigator', {
      params: { from: 'IdentityCheckHonor' },
      screen: 'BeneficiaryAccountCreated',
    })
  })

  it("should navigate to BeneficiaryRequestSent if user's credit is expired (non beneficiary)", async () => {
    const currentUser = { ...beneficiaryUser, depositExpirationDate: '2020-11-01T00:00:00.000Z' }
    mockUseAuthContext.mockReturnValueOnce({
      user,
      refetchUser: async () => ({ data: currentUser }),
    })

    renderIdentityCheckHonor()

    await user.press(screen.getByText('Valider et continuer'))

    expect(navigate).toHaveBeenCalledWith('SubscriptionStackNavigator', {
      screen: 'BeneficiaryRequestSent',
    })
  })

  it('should report backend errors without navigating using stale profile data', async () => {
    const showErrorSnackBarSpy = jest.spyOn(snackBarStore, 'showErrorSnackBar')
    mockAuthContextWithUser(beneficiaryUser, {
      persist: true,
      refetchUser: jest.fn().mockResolvedValue({
        data: beneficiaryUser,
        isError: true,
        error: new Error('Profile refresh failed'),
      }),
    })
    renderIdentityCheckHonor()

    await user.press(screen.getByText('Valider et continuer'))

    expect(showErrorSnackBarSpy).toHaveBeenCalledTimes(1)
    expect(navigate).not.toHaveBeenCalled()
  })

  it.each([
    [
      'an error result',
      { data: beneficiaryUser, isError: true, error: new Error('Refresh failed') },
    ],
    ['no profile data', { data: undefined, isError: false }],
    ['a rejected refresh', new Error('Refresh failed')],
  ])('should retry the profile refresh after %s without reposting', async (_, failure) => {
    const showErrorSnackBarSpy = jest.spyOn(snackBarStore, 'showErrorSnackBar')
    const refetchUser = jest.fn()
    if (failure instanceof Error) {
      refetchUser.mockRejectedValueOnce(failure)
    } else {
      refetchUser.mockResolvedValueOnce(failure)
    }
    refetchUser.mockResolvedValueOnce({ data: nonBeneficiaryUser, isError: false })
    mockAuthContextWithUser(nonBeneficiaryUser, { persist: true, refetchUser })
    renderIdentityCheckHonor()

    await user.press(screen.getByText('Valider et continuer'))

    await waitFor(() => expect(screen.getByText('Valider et continuer')).toBeTruthy())

    expect(showErrorSnackBarSpy).toHaveBeenCalledTimes(1)
    expect(navigate).not.toHaveBeenCalled()
    expect(postHonorStatementSpy).toHaveBeenCalledTimes(1)

    await user.press(screen.getByText('Valider et continuer'))

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith('SubscriptionStackNavigator', {
        screen: 'BeneficiaryRequestSent',
      })
    )

    expect(refetchUser).toHaveBeenCalledTimes(2)
    expect(postHonorStatementSpy).toHaveBeenCalledTimes(1)
  })
})

const renderIdentityCheckHonor = () => {
  return render(reactQueryProviderHOC(<IdentityCheckHonor />))
}
