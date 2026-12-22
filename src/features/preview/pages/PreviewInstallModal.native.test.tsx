import { useRoute } from '@react-navigation/native'
import React from 'react'

import * as handlePreviewInstallFromDeeplinkModule from 'features/preview/handlePreviewInstallFromDeeplink'
import { PreviewInstallModal } from 'features/preview/pages/PreviewInstallModal'
import { act, render, screen } from 'tests/utils'

jest.mock('features/preview/handlePreviewInstallFromDeeplink', () => ({
  // Any extra check resolves to null, so a render loop fails the test instead of hanging it
  handlePreviewInstallFromDeeplink: jest.fn(() => Promise.resolve(null)),
}))

jest.mock('features/navigation/helpers/usePreviousRouteName', () => ({
  usePreviousRouteName: () => 'Home',
}))

const mockHandlePreviewInstallFromDeeplink =
  handlePreviewInstallFromDeeplinkModule.handlePreviewInstallFromDeeplink as jest.Mock
const mockUseRoute = useRoute as jest.Mock
mockUseRoute.mockReturnValue({ params: { channel: 'PC-1234', fingerprint: 'fp' } })

describe('<PreviewInstallModal />', () => {
  it('should check the bundle only once when the report is displayed', async () => {
    mockHandlePreviewInstallFromDeeplink.mockResolvedValueOnce({
      status: 'up_to_date',
      debug: {
        requestedChannel: 'PC-1234',
        activeChannel: 'PC-1234',
        fingerprint: 'fp',
        bundleId: 'bundle-1',
      },
    })

    render(<PreviewInstallModal />)
    await screen.findByText('Channel PC-1234')
    await act(async () => {})

    expect(mockHandlePreviewInstallFromDeeplink).toHaveBeenCalledTimes(1)
  })
})
