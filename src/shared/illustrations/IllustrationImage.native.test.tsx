import React from 'react'

import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { IllustrationImage } from 'shared/illustrations/IllustrationImage'
import { remoteIllustrationSources } from 'shared/illustrations/remoteIllustrations'
import { render, screen } from 'tests/utils'

const url = 'https://storage.googleapis.com/bucket/hourglass.png'

describe('IllustrationImage', () => {
  it('should display the illustration from the bucket when bundled illustrations are disabled', () => {
    setFeatureFlags()

    render(
      <IllustrationImage
        bundledSource={remoteIllustrationSources.hourglass}
        url={url}
        testID="illustration"
      />
    )

    expect(screen.getByTestId('illustration').props.source).toEqual({ uri: url })
  })

  describe('when bundled illustrations are enabled', () => {
    beforeEach(() => {
      setFeatureFlags([RemoteStoreFeatureFlags.WIP_BUNDLED_ILLUSTRATIONS])
    })

    it('should display the bundled illustration', () => {
      render(
        <IllustrationImage
          bundledSource={remoteIllustrationSources.hourglass}
          url={url}
          testID="illustration"
        />
      )

      expect(screen.getByTestId('illustration').props.source).toEqual(
        remoteIllustrationSources.hourglass
      )
    })

    it('should display nothing when the illustration is not bundled', () => {
      render(<IllustrationImage bundledSource={undefined} url={url} testID="illustration" />)

      expect(screen.queryByTestId('illustration')).not.toBeOnTheScreen()
    })
  })
})
