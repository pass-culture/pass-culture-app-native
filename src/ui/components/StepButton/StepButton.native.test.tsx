import React from 'react'

import { IconStepDone } from 'features/identityCheck/components/IconStepDone'
import { IconStepRetry } from 'features/identityCheck/components/IconStepRetry'
import { getSubscriptionPropConfig } from 'features/navigation/navigators/SubscriptionStackNavigator/getSubscriptionPropConfig'
import { render, screen, userEvent } from 'tests/utils'
import { theme } from 'theme'
import { StepButton } from 'ui/components/StepButton/StepButton'
import { StepButtonState, StepDetails } from 'ui/components/StepButton/types'
import { InternalNavigationProps } from 'ui/components/touchableLink/types'
import { IdCard } from 'ui/svg/icons/IdCard'
import { AccessibleIcon } from 'ui/svg/icons/types'

describe('StepButton', () => {
  it('should announce a completed step as non-interactive text', () => {
    renderStepButton(StepButtonState.COMPLETED)

    expect(screen.getByRole('text', { name: 'Identification - complété' })).toBeOnTheScreen()
    expect(screen.queryByRole('link')).not.toBeOnTheScreen()
    expect(screen.queryByText('complété')).not.toBeOnTheScreen()
  })

  it('should enable the StepButton for CURRENT state', () => {
    renderStepButton(StepButtonState.CURRENT)

    expect(screen.getByTestId('Identification - non complété')).toBeEnabled()
  })

  it('should announce the DISABLED state as a disabled link without displaying its label or triggering its action', async () => {
    const onPress = jest.fn()
    renderStepButton(StepButtonState.DISABLED, {
      navigateTo: getSubscriptionPropConfig('IdentificationFork'),
      onPress,
    })

    const step = screen.getByRole('link', {
      name: 'Identification - indisponible tant que l‘étape précédente n‘est pas complétée',
    })

    expect(step).toHaveProp('accessible', true)
    expect(step).toBeDisabled()
    expect(
      screen.queryByText('indisponible tant que l‘étape précédente n‘est pas complétée')
    ).not.toBeOnTheScreen()

    await userEvent.setup().press(step)

    expect(onPress).not.toHaveBeenCalled()
  })

  it('should announce the current step and its instruction as text when it has no action', () => {
    renderStepButton(StepButtonState.CURRENT, {}, 'Depuis ton e-mail')

    expect(
      screen.getByRole('text', { name: 'Identification - Depuis ton e-mail - non complété' })
    ).toBeOnTheScreen()
    expect(screen.queryByRole('link')).not.toBeOnTheScreen()
  })

  it('keeps the complete title and subtitle accessible when their display is truncated', () => {
    const title = 'Choisis ta nouvelle adresse e-mail pour ton compte'
    const subtitle = 'Renseigne ton adresse e-mail pour continuer'
    renderStepButton(StepButtonState.CURRENT, { onPress: jest.fn() }, subtitle, title)

    expect(screen.getByText(title)).toHaveProp('numberOfLines', 2)
    expect(screen.getByText(subtitle)).toHaveProp('numberOfLines', 1)
    expect(screen.getByLabelText(`${title} - ${subtitle} - non complété`)).toBeOnTheScreen()
  })

  it('should enable StepButton for RETRY state', () => {
    renderStepButton(StepButtonState.RETRY)

    expect(screen.getByTestId('Identification - à essayer de nouveau')).toBeEnabled()
  })

  it('should show the right StepButton for COMPLETED state', () => {
    renderStepButton(StepButtonState.COMPLETED)

    expect(screen.getByLabelText('Identification - complété')).toBeOnTheScreen()
  })

  it('should show the right StepButton for CURRENT state', () => {
    renderStepButton(StepButtonState.CURRENT)

    expect(screen.getByTestId('Identification - non complété')).toBeOnTheScreen()
  })

  it('should show the right StepButton for DISABLED state', () => {
    renderStepButton(StepButtonState.DISABLED)

    expect(
      screen.getByLabelText(
        'Identification - indisponible tant que l‘étape précédente n‘est pas complétée'
      )
    ).toBeOnTheScreen()
  })

  it('should show the right StepButton for RETRY state', () => {
    renderStepButton(StepButtonState.RETRY)

    expect(screen.getByTestId('Identification - à essayer de nouveau')).toBeOnTheScreen()
  })
})

const DisabledIdCardIcon: React.FC<AccessibleIcon> = () => (
  <IdCard size={24} color={theme.designSystem.color.icon.subtle} testID="DisabledIdCardIcon" />
)

function renderStepButton(
  stepState: StepButtonState,
  additionalProps: { navigateTo?: InternalNavigationProps['navigateTo']; onPress?: () => void } = {
    navigateTo: getSubscriptionPropConfig('IdentificationFork'),
  },
  subtitle?: string,
  title = 'Identification'
) {
  const identificationStep: StepDetails = {
    stepState,
    title,
    subtitle,
    icon: {
      disabled: DisabledIdCardIcon,
      current: IdCard,
      completed: () => <IconStepDone Icon={IdCard} testID="identification-step-done" />,
      retry: () => <IconStepRetry Icon={IdCard} testID="identification-retry-step" />,
    },
  }
  render(<StepButton step={identificationStep} {...additionalProps} />)
}
