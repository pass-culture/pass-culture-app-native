import React from 'react'

import { useRoute } from '__mocks__/@react-navigation/native'
import { ProfileTypes } from 'features/identityCheck/pages/profile/enums'
import { ActivityTypesSnap } from 'features/identityCheck/pages/profile/fixtures/mockedActivityTypes'
import { statusActions } from 'features/identityCheck/pages/profile/store/statusStore'
import { nonBeneficiaryUser } from 'fixtures/user'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { mockAuthContextWithUser } from 'tests/AuthContextUtils'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import {
  render,
  checkAccessibilityFor,
  act,
  screen,
  userEvent,
  within,
  waitFor,
} from 'tests/utils/web'

import { SetStatus } from './SetStatus'

jest.mock('features/identityCheck/context/SubscriptionContextProvider')
jest.mock('features/auth/context/AuthContext')
const mockActivities = ActivityTypesSnap.activities
jest.mock('features/identityCheck/queries/useActivityTypesQuery', () => ({
  useActivityTypes: () => ({ activities: mockActivities }),
}))

useRoute.mockReturnValue({
  params: { type: ProfileTypes.IDENTITY_CHECK },
})

describe('<SetStatus/>', () => {
  beforeEach(() => {
    setFeatureFlags()
    mockAuthContextWithUser(nonBeneficiaryUser, { persist: true })
    statusActions.resetStatus()
  })

  describe('Accessibility', () => {
    it('should label one radio group and expose option names and checked states separately', async () => {
      renderSetStatus()

      const group = await screen.findByRole('radiogroup', { name: 'Sélectionne ton statut' })
      const radios = within(group).getAllByRole('radio')

      expect(screen.getAllByRole('radiogroup')).toHaveLength(1)
      expect(group).toHaveAttribute(
        'aria-labelledby',
        screen.getByRole('heading', { name: 'Sélectionne ton statut' }).id
      )
      expect(radios).toHaveLength(ActivityTypesSnap.activities.length)
      expect(radios.filter((radio) => radio.tabIndex === 0)).toEqual([radios[0]])
      expect(screen.getByRole('radio', { name: 'Volontaire' })).toHaveAccessibleDescription(
        'En service civique'
      )

      for (const activity of ActivityTypesSnap.activities) {
        expect(within(group).getByRole('radio', { name: activity.label })).toHaveAttribute(
          'aria-checked',
          'false'
        )
      }

      await userEvent.click(screen.getByRole('radio', { name: 'Lycéen' }))

      expect(screen.getByRole('radio', { name: 'Lycéen' })).toHaveAttribute('aria-checked', 'true')
      expect(screen.getByRole('radio', { name: 'Lycéen' })).toHaveAccessibleName('Lycéen')
    })

    it('should use one tab stop and select options with arrows, including wrapping', async () => {
      renderSetStatus()
      const radios = await screen.findAllByRole('radio')
      const firstRadio = screen.getByRole('radio', { name: 'Collégien' })
      const user = userEvent.setup()

      await user.tab()
      await user.tab()

      expect(firstRadio).toHaveFocus()

      await user.keyboard(' ')
      await user.keyboard('{ArrowRight}')

      expect(radios[1]).toHaveFocus()
      expect(radios[1]).toHaveAttribute('aria-checked', 'true')
      expect(radios[0]).toHaveAttribute('tabindex', '-1')

      await user.keyboard('{ArrowDown}')

      expect(radios[2]).toHaveFocus()
      expect(radios[2]).toHaveAttribute('aria-checked', 'true')

      await user.keyboard('{ArrowLeft}{ArrowUp}{ArrowUp}')

      expect(radios[radios.length - 1]).toHaveFocus()
      expect(radios[radios.length - 1]).toHaveAttribute('aria-checked', 'true')

      await user.keyboard('{ArrowDown}')
      await user.tab()

      expect(screen.getByRole('button', { name: 'Continuer vers l’étape suivante' })).toHaveFocus()

      await user.tab({ shift: true })

      expect(radios[0]).toHaveFocus()
      expect(radios.filter((radio) => radio.tabIndex === 0)).toEqual([radios[0]])
    })

    it('should make a previously selected status the only entry point without deselecting it on Space', async () => {
      statusActions.setStatus(ActivityTypesSnap.activities[1].id)
      renderSetStatus()
      const selectedRadio = await screen.findByRole('radio', { name: 'Lycéen' })

      await waitFor(() => expect(selectedRadio).toHaveAttribute('tabindex', '0'))

      expect(selectedRadio).toHaveAttribute('aria-checked', 'true')
      expect(screen.getAllByRole('radio').filter((radio) => radio.tabIndex === 0)).toEqual([
        selectedRadio,
      ])

      await userEvent.click(selectedRadio)
      await userEvent.keyboard(' ')

      expect(selectedRadio).toHaveAttribute('aria-checked', 'true')
    })

    it('should not have basic accessibility issues', async () => {
      const { container } = renderSetStatus()
      await screen.findByRole('radiogroup', { name: 'Sélectionne ton statut' })

      await act(async () => {
        const results = await checkAccessibilityFor(container)

        expect(results).toHaveNoViolations()
      })
    })
  })
})

const renderSetStatus = () => {
  return render(reactQueryProviderHOC(<SetStatus />))
}
