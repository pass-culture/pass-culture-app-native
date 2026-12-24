import React from 'react'

import { navigate, useRoute } from '__mocks__/@react-navigation/native'
import { ProfileTypes } from 'features/identityCheck/pages/profile/enums'
import { SetAddress } from 'features/identityCheck/pages/profile/SetAddress'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { setSettingsMock } from 'tests/settings/mockSettings'
import { act, checkAccessibilityFor, render, screen, userEvent } from 'tests/utils/web'

const mockAddresses = ['1 rue de Paris', '2 rue de Paris']
let mockEmpty = false
jest.mock('libs/place/queries/useAddressesQuery', () => ({
  useAddressesQuery: ({ query, enabled }: { query: string; enabled: boolean }) => ({
    data: enabled && query && !mockEmpty ? mockAddresses : [],
    isSuccess: enabled && !!query,
    isLoading: false,
    isError: false,
  }),
}))

jest.mock('uuid', () => ({
  v1: jest.fn(),
  v4: jest.fn(),
}))

jest.mock('features/identityCheck/context/SubscriptionContextProvider')
jest.mock('ui/theme/customFocusOutline/customFocusOutline')

useRoute.mockReturnValue({
  params: { type: ProfileTypes.IDENTITY_CHECK },
})

describe('<SetAddress/>', () => {
  beforeEach(() => {
    mockEmpty = false
    setSettingsMock({ patchSettingsWith: { idCheckAddressAutocompletion: true } })
  })

  afterEach(() => jest.useRealTimers())

  describe('Accessibility', () => {
    it('selects an address with arrows and Enter without submitting the page', async () => {
      jest.useFakeTimers()
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
      renderSetAddress()
      const input = screen.getByRole('combobox')
      await user.type(input, 'rue de Paris')
      await act(async () => jest.advanceTimersByTime(500))

      expect(screen.getByRole('group', { name: 'Adresses' })).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent('2 résultats disponibles.')

      await user.keyboard('{ArrowDown}')

      expect(input).toHaveFocus()
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: mockAddresses[0] }).id
      )

      await user.keyboard('{Enter}')

      expect(input).toHaveValue(mockAddresses[0])
      expect(input).toHaveAttribute('aria-expanded', 'false')
      expect(navigate).not.toHaveBeenCalled()

      await user.click(screen.getByRole('button', { name: 'Continuer vers le statut' }))

      expect(navigate).toHaveBeenCalledWith('SubscriptionStackNavigator', {
        screen: 'SetStatus',
        params: { type: ProfileTypes.IDENTITY_CHECK },
      })
    })

    it('allows pointer selection without moving focus away from the input', async () => {
      jest.useFakeTimers()
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
      renderSetAddress()
      const input = screen.getByRole('combobox')
      await user.type(input, 'rue de Paris')
      await act(async () => jest.advanceTimersByTime(500))
      await user.click(screen.getByRole('option', { name: mockAddresses[1] }))

      expect(input).toHaveValue(mockAddresses[1])
      expect(input).toHaveFocus()
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })

    it('announces no results and preserves plain input when autocompletion is disabled', async () => {
      mockEmpty = true
      jest.useFakeTimers()
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
      const { unmount } = renderSetAddress()
      await user.type(screen.getByRole('combobox'), 'rue inconnue')
      await act(async () => jest.advanceTimersByTime(500))

      expect(screen.getByRole('status')).toHaveTextContent('Aucun résultat.')

      unmount()
      setSettingsMock({ patchSettingsWith: { idCheckAddressAutocompletion: false } })
      renderSetAddress()

      expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
      expect(screen.getByRole('searchbox')).toBeInTheDocument()
    })

    it('should not have basic accessibility issues', async () => {
      const { container } = renderSetAddress()

      const results = await checkAccessibilityFor(container)

      expect(results).toHaveNoViolations()
    })
  })
})

const renderSetAddress = () => {
  return render(reactQueryProviderHOC(<SetAddress />))
}
