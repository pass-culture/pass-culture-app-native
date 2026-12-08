import React from 'react'
import styled, { useTheme } from 'styled-components/native'

import {
  ArtistHeaderWrapper,
  ArtistNameContainer,
} from 'features/artist/components/ArtistHeader/ArtistHeaderWrapper'
import { FastImage } from 'libs/resizing-image-on-demand/FastImage'
import { Avatar } from 'ui/components/Avatar/Avatar'
import { DefaultAvatar } from 'ui/components/Avatar/DefaultAvatar'
import { Typo } from 'ui/theme'

type ArtistHeaderProps = {
  avatarImage?: string | null
  name: string
}

export const ArtistHeader = ({ avatarImage, name }: ArtistHeaderProps) => {
  const { designSystem } = useTheme()
  return (
    <ArtistHeaderWrapper gap={4}>
      <Avatar size={designSystem.size.image['m']}>
        {avatarImage ? (
          <StyledImage
            url={avatarImage}
            width={designSystem.size.image['m']}
            height={designSystem.size.image['m']}
            testID="artistAvatar"
          />
        ) : (
          <DefaultAvatar testID="defaultArtistAvatar" size={designSystem.size.image['m']} />
        )}
      </Avatar>
      <ArtistNameContainer gap={2}>
        <ArtistName>{name}</ArtistName>
      </ArtistNameContainer>
    </ArtistHeaderWrapper>
  )
}

const ArtistName = styled(Typo.Title1)({
  textAlign: 'center',
})

const StyledImage = styled(FastImage)({
  width: '100%',
  height: '100%',
})
