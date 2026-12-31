import React from 'react'

import { env } from 'libs/environment/env'
import * as previewBackendOverride from 'libs/environment/previewBackendOverride/applyPreviewBackendOverride'
import { PREVIEW_BACKEND_CONFIG } from 'libs/environment/previewBackendOverride/previewBackendConfig'
import { render, screen, userEvent } from 'tests/utils'

import { CheatcodesScreenPreviewBackend } from './CheatcodesScreenPreviewBackend'

const user = userEvent.setup()

jest.mock('libs/environment/previewBackendOverride/applyPreviewBackendOverride')

const mockGetPreviewBackendEnvironment =
  previewBackendOverride.getPreviewBackendEnvironment as jest.Mock
const mockSwitchPreviewBackendEnvironment =
  previewBackendOverride.switchPreviewBackendEnvironment as jest.Mock

describe('<CheatcodesScreenPreviewBackend />', () => {
  beforeEach(() => {
    env.ENV = 'preview'
    env.API_BASE_URL = PREVIEW_BACKEND_CONFIG.testing.API_BASE_URL
    mockGetPreviewBackendEnvironment.mockReturnValue('testing')
    mockSwitchPreviewBackendEnvironment.mockResolvedValue(undefined)
  })

  it('should display the current preview backend', () => {
    render(<CheatcodesScreenPreviewBackend />)

    expect(screen.getByText('preview')).toBeOnTheScreen()
    expect(screen.getAllByText('testing').length).toBeGreaterThan(0)
    expect(screen.getByText(PREVIEW_BACKEND_CONFIG.testing.API_BASE_URL)).toBeOnTheScreen()
  })

  it('should disable apply when the selected backend is already active', () => {
    render(<CheatcodesScreenPreviewBackend />)

    expect(screen.getByText('Appliquer et redémarrer')).toBeDisabled()
  })

  it('should switch to staging when applying another backend', async () => {
    render(<CheatcodesScreenPreviewBackend />)

    await user.press(screen.getByText('staging'))
    await user.press(screen.getByText('Appliquer et redémarrer'))

    expect(mockSwitchPreviewBackendEnvironment).toHaveBeenCalledWith('staging')
  })
})
