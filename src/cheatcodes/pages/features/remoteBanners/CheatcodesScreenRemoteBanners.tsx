import React, { useEffect, useState } from 'react'
import styled from 'styled-components/native'

import { CheatcodesTemplateScreen } from 'cheatcodes/components/CheatcodesTemplateScreen'
import { ActivationDisabledBanner } from 'features/remoteBanners/banners/ActivationDisabledBanner'
import { RemoteGenericBanner } from 'features/remoteBanners/banners/RemoteGenericBanner'
import { remoteBannerSchema } from 'features/remoteBanners/utils/remoteBannerSchema'
import { useFeatureFlagOptionsQuery } from 'libs/firebase/firestore/featureFlags/queries/useFeatureFlagOptionsQuery'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Banner } from 'ui/designSystem/Banner/Banner'
import { BannerType } from 'ui/designSystem/Banner/enums'
import { Separator } from 'ui/designSystem/Separator/Separator'
import { Typo } from 'ui/theme'

export const CheatcodesScreenRemoteBanners = () => {
  const { options: showGenericBannerOptions } = useFeatureFlagOptionsQuery(
    RemoteStoreFeatureFlags.SHOW_REMOTE_GENERIC_BANNER
  )
  const { options: disableActivationOptions } = useFeatureFlagOptionsQuery(
    RemoteStoreFeatureFlags.DISABLE_ACTIVATION
  )
  const [genericBannerError, setGenericBannerError] = useState('')
  const [activationBannerError, setActivationBannerError] = useState('')

  useEffect(() => {
    setGenericBannerError('')
    try {
      remoteBannerSchema.validateSync(showGenericBannerOptions)
    } catch (error) {
      setGenericBannerError(String(error))
    }
  }, [showGenericBannerOptions])

  useEffect(() => {
    setActivationBannerError('')
    try {
      remoteBannerSchema.validateSync(disableActivationOptions)
    } catch (error) {
      setActivationBannerError(String(error))
    }
  }, [disableActivationOptions])

  return (
    <CheatcodesTemplateScreen title="RemoteBanners 🆒" flexDirection="column">
      <ViewGap gap={3}>
        <Typo.Title3>RemoteGenericBanner</Typo.Title3>
        {showGenericBannerOptions ? (
          <RemoteGenericBanner
            from="cheatcodes"
            remoteGenericBannerOptions={showGenericBannerOptions}
          />
        ) : null}
        {genericBannerError ? (
          <Banner
            type={BannerType.ERROR}
            label={`La bannière RemoteGenericBanner ne s‘affichera pas à cause de l’erreur suivante:\n${genericBannerError}`}
          />
        ) : null}

        <SeparatorContainer>
          <Separator />
        </SeparatorContainer>

        <Typo.Title3>RemoteActivationBanner</Typo.Title3>
        {disableActivationOptions ? (
          <ActivationDisabledBanner
            from="cheatcodes"
            remoteActivationBannerOptions={disableActivationOptions}
          />
        ) : null}
        {activationBannerError ? (
          <Banner
            type={BannerType.ERROR}
            label={`La bannière RemoteActivationBanner ne s‘affichera pas à cause de l’erreur suivante\u00a0:\n${activationBannerError}`}
          />
        ) : null}
      </ViewGap>
    </CheatcodesTemplateScreen>
  )
}

const SeparatorContainer = styled.View(({ theme }) => ({
  marginVertical: theme.designSystem.size.spacing.l,
}))
