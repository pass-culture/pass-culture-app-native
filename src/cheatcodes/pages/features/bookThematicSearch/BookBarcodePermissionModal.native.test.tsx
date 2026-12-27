import React from 'react'
import { Linking } from 'react-native'

import { BookBarcodePermissionModal } from 'cheatcodes/pages/features/bookThematicSearch/BookBarcodePermissionModal'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { render, screen, userEvent } from 'tests/utils'

jest.mock('react-native/Libraries/Animated/createAnimatedComponent', () => {
  return function createAnimatedComponent(Component: unknown) {
    return Component
  }
})

const user = userEvent.setup()
const onClose = jest.fn()

describe('BookBarcodePermissionModal', () => {
  beforeEach(() => {
    setFeatureFlags()
    onClose.mockClear()
  })

  it('should explain how to allow the camera from the device settings', () => {
    render(<BookBarcodePermissionModal visible onClose={onClose} />)

    expect(screen.getByText('Paramètres de l’appareil photo')).toBeOnTheScreen()
    expect(
      screen.getByText('Scanne le code-barres d’un livre en autorisant l’accès à l’appareil photo.')
    ).toBeOnTheScreen()
  })

  it('should open the device settings when pressing "Autoriser l’appareil photo"', async () => {
    jest.spyOn(Linking, 'openSettings').mockResolvedValueOnce(undefined as unknown as void)
    render(<BookBarcodePermissionModal visible onClose={onClose} />)

    await user.press(screen.getByText('Autoriser l’appareil photo'))

    expect(Linking.openSettings).toHaveBeenCalledTimes(1)
  })

  it('should close the modal when pressing the close icon', async () => {
    render(<BookBarcodePermissionModal visible onClose={onClose} />)

    await user.press(screen.getByLabelText('Fermer la modale'))

    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
