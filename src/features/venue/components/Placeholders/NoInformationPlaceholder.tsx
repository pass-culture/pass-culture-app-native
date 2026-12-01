import React from 'react'
import styled from 'styled-components/native'

import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { remoteIllustrationUrls } from 'shared/illustrations/remoteIllustrations'
import { RemoteIllustration } from 'ui/components/RemoteIllustration'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { CircledClock } from 'ui/svg/icons/CircledClock'
import { Typo } from 'ui/theme'

type Props = { isOpenToPublic: boolean }

export const NoInformationPlaceholder = ({ isOpenToPublic }: Props) => {
  const enableNewVisionUi = useFeatureFlag(RemoteStoreFeatureFlags.WIP_NEW_VISION_UI)

  return (
    <Container gap={2}>
      {enableNewVisionUi ? (
        <IllustrationContainer>
          <RemoteIllustration
            url={remoteIllustrationUrls.hourglass}
            backgroundColor="information04"
            size="s"
          />
        </IllustrationContainer>
      ) : (
        <NoInfoIllustration />
      )}
      <Text>
        {isOpenToPublic
          ? 'Les infos pratiques ne sont pas encore renseignées pour ce lieu'
          : 'Les infos pratiques ne sont pas encore renseignées pour cette structure'}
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

const NoInfoIllustration = styled(CircledClock).attrs(({ theme }) => ({
  color: theme.designSystem.color.icon.subtle,
}))``

const Text = styled(Typo.Title4)(({ theme }) => ({
  textAlign: 'center',
  marginVertical: theme.designSystem.size.spacing.xl,
}))
