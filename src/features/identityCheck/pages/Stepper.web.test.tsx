import mockdate from 'mockdate'
import React from 'react'

import { navigate } from '__mocks__/@react-navigation/native'
import { SubscriptionStepperResponseV3 } from 'api/gen'
import { stepsDetailsFixture } from 'features/identityCheck/pages/helpers/stepDetails.fixture'
import { useStepperInfo } from 'features/identityCheck/pages/helpers/useStepperInfo'
import { IdentityCheckStep } from 'features/identityCheck/types'
import { analytics } from 'libs/analytics/provider'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { checkAccessibilityFor, render, screen, userEvent } from 'tests/utils/web'
import { StepButtonState } from 'ui/components/StepButton/types'

import { Stepper } from './Stepper'

jest.mock('ui/theme/customFocusOutline/customFocusOutline')

jest.mock('libs/firebase/analytics/analytics')

mockdate.set(new Date('2020-12-01T00:00:00.000Z'))

const subscriptionStep: Partial<SubscriptionStepperResponseV3> = {
  allowedIdentityCheckMethods: [],
  hasIdentityCheckPending: false,
}
jest.mock('features/identityCheck/pages/helpers/useSetCurrentSubscriptionStep', () => ({
  useSetSubscriptionStepAndMethod: jest.fn(() => ({
    subscription: subscriptionStep,
  })),
}))

jest.mock('features/auth/context/AuthContext')

jest.mock('features/identityCheck/pages/helpers/useStepperInfo')
const mockUseStepperInfo = useStepperInfo as jest.Mock

mockUseStepperInfo.mockReturnValue({
  stepsDetails: stepsDetailsFixture,
  title: 'Vas-y',
  subtitle: 'Débloque ton crédit',
})

describe('<Stepper/>', () => {
  beforeEach(() => setFeatureFlags())

  describe('Accessibility', () => {
    it('should expose unavailable steps as focusable disabled links with an accessibility-only explanation', async () => {
      mockUseStepperInfo.mockReturnValueOnce({
        stepsDetails: stepsDetailsFixture.map((step) => ({
          ...step,
          stepState:
            step.name === IdentityCheckStep.PROFILE
              ? StepButtonState.CURRENT
              : StepButtonState.DISABLED,
        })),
        title: 'Vas-y',
      })
      render(<Stepper />)

      expect(
        screen.queryByText('indisponible tant que l‘étape précédente n‘est pas complétée')
      ).not.toBeInTheDocument()

      for (const name of ['Identification - Confirme tes informations', 'Confirmation']) {
        const stepLink = screen.getByRole('link', {
          name: `${name} - indisponible tant que l‘étape précédente n‘est pas complétée`,
        })

        expect(stepLink).toHaveAttribute('aria-disabled', 'true')
        expect(stepLink).toHaveAttribute('tabindex', '0')
        expect(stepLink).not.toHaveAttribute('href')

        await userEvent.click(stepLink)
        await userEvent.keyboard('{Enter} ')
      }

      expect(navigate).not.toHaveBeenCalled()
      expect(analytics.logIdentityCheckStep).not.toHaveBeenCalled()

      const currentStep = screen.getByRole('link', { name: 'Profil' })

      expect(currentStep).toHaveAttribute('aria-current', 'step')

      await userEvent.click(document.body)
      await userEvent.tab()

      expect(screen.getByRole('link', { name: /^Identification/ })).toHaveFocus()

      await userEvent.tab()

      expect(currentStep).toHaveFocus()

      await userEvent.tab()

      expect(screen.getByRole('link', { name: /^Confirmation/ })).toHaveFocus()

      await userEvent.tab()

      expect(screen.getByRole('button', { name: 'Abandonner' })).toHaveFocus()
    })

    it('should expose completed steps as non-interactive information', async () => {
      mockUseStepperInfo.mockReturnValueOnce({
        stepsDetails: stepsDetailsFixture.map((step) => ({
          ...step,
          stepState:
            step.name === IdentityCheckStep.PROFILE ? StepButtonState.COMPLETED : step.stepState,
        })),
        title: 'Vas-y',
      })
      const { container } = render(<Stepper />)

      const completedStep = screen.getByRole('group', { name: 'Profil - complété' })

      expect(completedStep).not.toHaveAttribute('aria-disabled')
      expect(completedStep).not.toHaveAttribute('tabindex')
      expect(screen.queryByRole('link', { name: /Profil/ })).not.toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: 'Identification - Confirme tes informations' })
      ).toBeInTheDocument()
      expect(await checkAccessibilityFor(container)).toHaveNoViolations()
    })

    it('should not have basic accessibility issues', async () => {
      const { container } = render(<Stepper />)

      const results = await checkAccessibilityFor(container)

      expect(results).toHaveNoViolations()
    })
  })
})
