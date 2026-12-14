import React from 'react'
import { Platform, Text } from 'react-native'

import { ModalScreenWrapper } from 'shared/ModalScreenWrapper/ModalScreenWrapper'
import { render, screen } from 'tests/utils'

// Mocked safe area insets value, see __mocks__/react-native-safe-area-context.ts
const SAFE_AREA_TOP_INSET = 16

describe('<ModalScreenWrapper />', () => {
  const originalPlatform = Platform.OS

  afterEach(() => {
    Platform.OS = originalPlatform
  })

  it('should keep the content below the status bar on Android', () => {
    Platform.OS = 'android'

    renderModalScreenWrapper()

    expect(screen.getByLabelText('Localisation')).toHaveStyle({ paddingTop: SAFE_AREA_TOP_INSET })
  })

  it('should not add top spacing on iOS', () => {
    Platform.OS = 'ios'

    renderModalScreenWrapper()

    expect(screen.getByLabelText('Localisation')).toHaveStyle({ paddingTop: 0 })
  })
})

const renderModalScreenWrapper = () =>
  render(
    <ModalScreenWrapper title="Localisation" onClose={jest.fn()}>
      {() => <Text>Contenu</Text>}
    </ModalScreenWrapper>
  )
