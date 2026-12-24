// eslint-disable-next-line no-restricted-imports
import FastImage, { ImageStyle as FastImageStyle } from '@d11/react-native-fast-image'
import React from 'react'
// eslint-disable-next-line no-restricted-imports
import { Image, ImageSourcePropType, StyleProp } from 'react-native'

import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'

type Props = {
  // Bundled in the app, displayed when WIP_BUNDLED_ILLUSTRATIONS is active
  bundledSource: ImageSourcePropType | undefined
  // Hosted in the illustrations buckets, displayed otherwise
  url: string | undefined
  resizeMode?: 'contain' | 'cover'
  // Styles accepted by both Image and FastImage
  style?: StyleProp<Omit<FastImageStyle, 'overflow'>>
  accessible?: boolean
  testID?: string
  onLoad?: () => void
  onError?: () => void
}

export const IllustrationImage = ({ bundledSource, url, style, ...props }: Props) => {
  const enableBundledIllustrations = useFeatureFlag(
    RemoteStoreFeatureFlags.WIP_BUNDLED_ILLUSTRATIONS
  )

  // An unknown name (for example a value entered in Contentful) has no file: display nothing
  if (enableBundledIllustrations) {
    return bundledSource ? <Image source={bundledSource} style={style} {...props} /> : null
  }

  return url ? <FastImage source={{ uri: url }} style={style} {...props} /> : null
}
