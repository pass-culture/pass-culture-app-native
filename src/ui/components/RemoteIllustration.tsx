import React, { useState } from 'react'
import styled from 'styled-components/native'

import { IllustrationImage } from 'shared/illustrations/IllustrationImage'
import {
  RemoteIllustrationName,
  remoteIllustrationSources,
  remoteIllustrationUrls,
} from 'shared/illustrations/remoteIllustrations'
import { IllustrationColorKey } from 'theme/types'
import { ErrorServer } from 'ui/svg/ErrorServer'
import { getSpacing } from 'ui/theme'

export type RemoteIllustrationProps = {
  name: RemoteIllustrationName
  backgroundColor: IllustrationColorKey
  size?: 's' | 'xl'
  testID?: string
}

export const RemoteIllustration = ({
  name,
  backgroundColor,
  size = 'xl',
  testID = 'remote-illustration',
}: RemoteIllustrationProps): React.JSX.Element => {
  const [hasError, setHasError] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)

  return (
    <Container
      backgroundColor={backgroundColor}
      size={size}
      showBackground={isLoaded}
      testID="remote-illustration-container">
      {hasError ? (
        <ErrorServer testID="error-server" />
      ) : (
        <Image
          bundledSource={remoteIllustrationSources[name]}
          url={remoteIllustrationUrls[name]}
          resizeMode="contain"
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          testID={testID}
        />
      )}
    </Container>
  )
}

const Container = styled.View<{
  backgroundColor: IllustrationColorKey
  size: 's' | 'xl'
  showBackground: boolean
}>(({ backgroundColor, size, showBackground, theme }) => {
  const isXl = size === 'xl'

  return {
    alignItems: 'center',
    justifyContent: 'center',
    width: isXl ? theme.designSystem.size.illustration.xl : theme.designSystem.size.illustration.s,
    maxWidth: '100%',
    aspectRatio: 1,
    overflow: 'hidden',
    backgroundColor: showBackground
      ? theme.designSystem.color.illustration[backgroundColor]
      : 'transparent',
    borderTopLeftRadius: isXl ? getSpacing(14) : theme.designSystem.size.borderRadius['2xl'],
    borderBottomRightRadius: isXl ? getSpacing(14) : theme.designSystem.size.borderRadius['2xl'],
    marginTop: isXl ? theme.designSystem.size.spacing.l : undefined,
  }
})

const Image = styled(IllustrationImage)({
  width: '100%',
  height: '100%',
})
