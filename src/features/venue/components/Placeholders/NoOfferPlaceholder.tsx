import React from 'react'
import styled from 'styled-components/native'

import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { remoteIllustrationUrls } from 'shared/illustrations/remoteIllustrations'
import { RemoteIllustration } from 'ui/components/RemoteIllustration'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { NoOffer } from 'ui/svg/icons/NoOffer'
import { Typo } from 'ui/theme'
import { setTextSemantic } from 'ui/theme/typographyAttrs/setTextSemantic'

type Props = {
  isOpenToPublic: boolean
}

export const NoOfferPlaceholder = ({ isOpenToPublic }: Props) => {
  const enableNewVisionUi = useFeatureFlag(RemoteStoreFeatureFlags.WIP_NEW_VISION_UI)

  return (
    <Container gap={2}>
      {enableNewVisionUi ? (
        <IllustrationContainer>
          <RemoteIllustration
            url={remoteIllustrationUrls.emptyDigitalWindowLarge}
            backgroundColor="pending01"
            size="s"
          />
        </IllustrationContainer>
      ) : (
        <NoOfferIllustration />
      )}
      <Text {...setTextSemantic('p')}>
        {isOpenToPublic
          ? 'Il n’y a pas encore d’offre disponible dans ce lieu'
          : 'Cette structure ne propose pas encore d’offre'}
      </Text>
    </Container>
  )
}

const Container = styled(ViewGap)(({ theme }) => ({
  alignItems: 'center',
  marginHorizontal: theme.designSystem.size.spacing['2xl'],
}))

const IllustrationContainer = styled.View(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing['2xl'],
}))

const NoOfferIllustration = styled(NoOffer).attrs(({ theme }) => ({
  color: theme.designSystem.color.icon.disabled,
}))``

const Text = styled(Typo.Title4)(({ theme }) => ({
  textAlign: 'center',
  marginVertical: theme.designSystem.size.spacing.xl,
}))
