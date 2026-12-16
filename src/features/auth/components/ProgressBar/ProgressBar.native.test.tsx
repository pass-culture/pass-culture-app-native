import React from 'react'

import { act, render, screen } from 'tests/utils'

import { ProgressBar } from './ProgressBar'

jest.useFakeTimers()

describe('ProgressBar', () => {
  it.each([
    [1, 5, 0],
    [2, 5, 25],
    [5, 5, 100],
    [1, 1, 100],
  ])('exposes step %i of %i as %i%% progress', (currentStep, totalStep, progress) => {
    render(<ProgressBar currentStep={currentStep} totalStep={totalStep} />)

    act(() => jest.runAllTimers())

    const progressBar = screen.getByRole('progressbar', {
      name: `Étape ${currentStep} sur ${totalStep}`,
    })

    expect(progressBar).toHaveProp('accessibilityValue', {
      min: 0,
      max: 100,
      now: progress,
    })
    expect(progressBar).toHaveProp('aria-valuemin', 0)
    expect(progressBar).toHaveProp('aria-valuemax', 100)
    expect(progressBar).toHaveProp('aria-valuenow', progress)
    expect(screen.getByTestId('signup-progress-bar-fill')).toHaveStyle({ width: `${progress}%` })
  })

  it('updates the accessible progress when the step changes', () => {
    const { rerender } = render(<ProgressBar currentStep={1} totalStep={5} />)

    rerender(<ProgressBar currentStep={2} totalStep={5} />)
    act(() => jest.runAllTimers())

    expect(screen.getByRole('progressbar', { name: 'Étape 2 sur 5' })).toHaveProp(
      'accessibilityValue',
      { min: 0, max: 100, now: 25 }
    )
    expect(screen.getByTestId('signup-progress-bar-fill')).toHaveStyle({ width: '25%' })
  })

  it.each([
    [0, 5],
    [6, 5],
    [1, 0],
  ])('does not render an invalid step %i of %i', (currentStep, totalStep) => {
    render(<ProgressBar currentStep={currentStep} totalStep={totalStep} />)

    expect(screen.queryByRole('progressbar')).not.toBeOnTheScreen()
  })
})
