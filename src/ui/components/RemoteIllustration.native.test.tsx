import React from 'react'
import { View as MockView } from 'react-native'

import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import {
  remoteIllustrationSources,
  remoteIllustrationUrls,
} from 'shared/illustrations/remoteIllustrations'
import { fireEvent, render, screen } from 'tests/utils'

import { RemoteIllustration } from './RemoteIllustration'

jest.mock('@d11/react-native-fast-image', () => {
  return function MockFastImage(props: Record<string, unknown>) {
    return <MockView {...props} />
  }
})

jest.mock('ui/svg/ErrorServer', () => ({
  ErrorServer: () => <MockView testID="error-server" />,
}))

describe('RemoteIllustration', () => {
  const defaultProps = {
    name: 'hourglass',
    backgroundColor: 'information03',
  } as const

  beforeEach(() => {
    setFeatureFlags()
  })

  it('should display transparent background when image not loaded', () => {
    render(<RemoteIllustration {...defaultProps} />)

    const container = screen.getByTestId('remote-illustration-container')

    expect(container.props.style).toEqual(
      expect.objectContaining({
        backgroundColor: 'transparent',
      })
    )
  })

  it('should display image from the bucket and background color when image loaded without error', () => {
    render(<RemoteIllustration {...defaultProps} />)

    const image = screen.getByTestId('remote-illustration')
    fireEvent(image, 'onLoad')

    const container = screen.getByTestId('remote-illustration-container')

    expect(container.props.style).toEqual(
      expect.objectContaining({
        //information03
        backgroundColor: '#c1a3ff',
      })
    )
    expect(image.props.source).toEqual({ uri: remoteIllustrationUrls.hourglass })
  })

  it('should display ErrorServer image and transparent background when image loaded with error', () => {
    render(<RemoteIllustration {...defaultProps} />)

    const container = screen.getByTestId('remote-illustration-container')
    const image = screen.getByTestId('remote-illustration')
    fireEvent(image, 'onError')

    expect(screen.getByTestId('error-server')).toBeOnTheScreen()
    expect(container.props.style).toEqual(
      expect.objectContaining({
        backgroundColor: 'transparent',
      })
    )
  })

  describe('when bundled illustrations are enabled', () => {
    beforeEach(() => {
      setFeatureFlags([RemoteStoreFeatureFlags.WIP_BUNDLED_ILLUSTRATIONS])
    })

    it('should display the bundled image and background color when image loaded', () => {
      render(<RemoteIllustration {...defaultProps} />)

      const image = screen.getByTestId('remote-illustration')
      fireEvent(image, 'onLoad')

      expect(image.props.source).toEqual(remoteIllustrationSources.hourglass)
      expect(screen.getByTestId('remote-illustration-container').props.style).toEqual(
        expect.objectContaining({
          //information03
          backgroundColor: '#c1a3ff',
        })
      )
    })
  })
})
