import React from 'react'

import { checkAccessibilityFor, render, screen } from 'tests/utils/web'

import { ProgressBar } from './ProgressBar'

describe('ProgressBar on web', () => {
  it.each([
    [1, 5, 0],
    [2, 5, 25],
    [5, 5, 100],
    [1, 1, 100],
  ])('exposes step %i of %i as %i%% progress', async (currentStep, totalStep, progress) => {
    const { container } = render(<ProgressBar currentStep={currentStep} totalStep={totalStep} />)

    const progressBar = screen.getByRole('progressbar', {
      name: `Étape ${currentStep} sur ${totalStep}`,
    })

    expect(progressBar).toHaveAttribute('aria-valuemin', '0')
    expect(progressBar).toHaveAttribute('aria-valuemax', '100')
    expect(progressBar).toHaveAttribute('aria-valuenow', String(progress))
    expect(progressBar).not.toHaveAttribute('aria-valuetext')
    expect(screen.getByTestId('signup-progress-bar-fill')).toHaveStyle({ width: `${progress}%` })
    expect(await checkAccessibilityFor(container)).toHaveNoViolations()
  })
})
