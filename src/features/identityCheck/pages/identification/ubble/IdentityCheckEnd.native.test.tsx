import React from 'react'
import { act } from 'react-test-renderer'

import { dispatch, navigate } from '__mocks__/@react-navigation/native'
import { SubscriptionStep, SubscriptionStepperResponseV3 } from 'api/gen'
import { subscriptionStepperFixture as mockStep } from 'features/identityCheck/fixtures/subscriptionStepperFixture'
import { IdentityCheckEnd } from 'features/identityCheck/pages/identification/ubble/IdentityCheckEnd'
import { navigateToHome } from 'features/navigation/helpers/navigateToHome'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, waitFor } from 'tests/utils'

jest.mock('features/navigation/helpers/navigateToHome')
jest.mock('libs/jwt/jwt')
jest.mock('features/auth/context/AuthContext', () => ({
  useAuthContext: jest.fn(() => ({ isLoggedIn: true })),
}))

const mockDispatch = jest.fn()
jest.mock('features/identityCheck/context/SubscriptionContextProvider', () => ({
  useSubscriptionContext: () => ({
    dispatch: mockDispatch,
    identification: {
      done: true,
      firstName: 'John',
      lastName: 'Doe',
      birthDate: '02/02/2006',
      method: 'ubble',
    },
  }),
}))

jest.useFakeTimers()

describe('<IdentityCheckEnd/>', () => {
  beforeEach(() => {
    mockServer.getApi<SubscriptionStepperResponseV3>('/v3/subscription/stepper', mockStep)
  })

  it('should render correctly', async () => {
    renderGetStepperInfo()
    await act(async () => {})

    expect(screen).toMatchSnapshot()
  })

  it('should navigate to stepper after timeout if nextSubscriptionStep is not null', async () => {
    mockServer.getApi<SubscriptionStepperResponseV3>('/v3/subscription/stepper', {
      ...mockStep,
      nextSubscriptionStep: SubscriptionStep['honor-statement'],
    })

    renderGetStepperInfo()
    await act(async () => {})
    // react-query notifies its observers with setTimeout(0), which is blocked by fake timers
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0)
    })

    expect(navigate).not.toHaveBeenCalled()

    await act(async () => {
      await jest.advanceTimersByTimeAsync(3000)
    })

    expect(navigateToHome).not.toHaveBeenCalled()
    expect(dispatch).toHaveBeenCalledWith({
      payload: {
        index: 1,
        routes: [
          { name: 'TabNavigator' },
          { name: 'SubscriptionStackNavigator', state: { routes: [{ name: 'Stepper' }] } },
        ],
      },
      type: 'RESET',
    })
  })

  it('should navigate to home after timeout if nextSubscriptionStep is null', async () => {
    mockServer.getApi<SubscriptionStepperResponseV3>('/v3/subscription/stepper', {
      ...mockStep,
      nextSubscriptionStep: null,
    })
    renderGetStepperInfo()
    await act(async () => {})

    expect(navigateToHome).not.toHaveBeenCalled()

    jest.advanceTimersByTime(3000)

    await waitFor(() => expect(navigateToHome).toHaveBeenCalledTimes(1))
  })
})

const renderGetStepperInfo = () => render(reactQueryProviderHOC(<IdentityCheckEnd />))
