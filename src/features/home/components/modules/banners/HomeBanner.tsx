import { useNavigation } from '@react-navigation/native'
import React, { useMemo } from 'react'
import styled from 'styled-components/native'

import { BannerName } from 'api/gen'
import { useAuthContext } from 'features/auth/context/AuthContext'
import { BonificationBanner } from 'features/bonification/components/BonificationBanner'
import { getShouldShowBonificationBanner } from 'features/bonification/helpers/getShouldShowBonificationBanner'
import { useBonificationBannerVisibility } from 'features/bonification/hooks/useBonificationBannerVisibility'
import { useActivationBanner } from 'features/home/api/useActivationBanner'
import { SignupBanner } from 'features/home/components/banners/SignupBanner'
import { EligibleFreeBanner } from 'features/home/components/EligibleFreeBanner'
import { shouldUseSimplifiedActivation18 } from 'features/identityCheck/helpers/shouldUseSimplifiedActivation18'
import { useGetStepperInfoQuery } from 'features/identityCheck/queries/useGetStepperInfoQuery'
import {
  StepperOrigin,
  UseNavigationType,
} from 'features/navigation/navigators/RootNavigator/types'
import { getSubscriptionHookConfig } from 'features/navigation/navigators/SubscriptionStackNavigator/getSubscriptionHookConfig'
import { ActivationDisabledBanner } from 'features/remoteBanners/banners/ActivationDisabledBanner'
import { RemoteGenericBanner } from 'features/remoteBanners/banners/RemoteGenericBanner'
import { getShouldShowEligibleFreeBanner } from 'features/share/helpers/getShouldShowFreeBanner'
import { TechnicalProblemBanner } from 'features/technicalProblemBanner/components/TechnicalProblemBanner'
import { useFeatureFlagOptionsQuery } from 'libs/firebase/firestore/featureFlags/queries/useFeatureFlagOptionsQuery'
import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { SystemBanner as GenericSystemBanner } from 'ui/components/ModuleBanner/SystemBanner'
import { ArrowAgain } from 'ui/svg/icons/ArrowAgain'
import { BirthdayCake } from 'ui/svg/icons/BirthdayCake'
import { AccessibleIcon } from 'ui/svg/icons/types'
import { Unlock } from 'ui/svg/icons/Unlock'

type HomeBannerProps = {
  isLoggedIn: boolean
}

const StyledUnlock = styled(Unlock).attrs(({ theme }) => ({
  color: theme.designSystem.color.icon.error,
}))``

const StyledArrowAgain = styled(ArrowAgain).attrs(({ theme }) => ({
  color: theme.designSystem.color.icon.error,
}))``

const StyledBirthdayCake = styled(BirthdayCake).attrs(({ theme }) => ({
  color: theme.designSystem.color.icon.error,
}))``

const systemBannerIcons: {
  [key in Exclude<BannerName, 'geolocation_banner'>]: React.FunctionComponent<AccessibleIcon>
} = {
  [BannerName.activation_banner]: StyledUnlock,
  [BannerName.retry_identity_check_banner]: StyledArrowAgain,
  [BannerName.transition_17_18_banner]: StyledBirthdayCake,
}

const bannersToRender = new Set([
  BannerName.activation_banner,
  BannerName.retry_identity_check_banner,
  BannerName.transition_17_18_banner,
])

export const HomeBanner = ({ isLoggedIn }: HomeBannerProps) => {
  const enableBonification = useFeatureFlag(RemoteStoreFeatureFlags.ENABLE_BONIFICATION)
  const { hasClosedBonificationBanner, onCloseBanner } = useBonificationBannerVisibility()
  const { user } = useAuthContext()
  const enableSimplifiedActivation18 = useFeatureFlag(
    RemoteStoreFeatureFlags.WIP_SIMPLIFIED_ACTIVATION_18
  )
  const { options: remoteActivationBannerOptions, isFeatureFlagActive: disableActivation } =
    useFeatureFlagOptionsQuery(RemoteStoreFeatureFlags.DISABLE_ACTIVATION)

  const { options: remoteGenericBannerOptions, isFeatureFlagActive: showRemoteGenericBanner } =
    useFeatureFlagOptionsQuery(RemoteStoreFeatureFlags.SHOW_REMOTE_GENERIC_BANNER)

  const {
    options: technicalProblemBannerOptions,
    isFeatureFlagActive: showTechnicalProblemBanner,
  } = useFeatureFlagOptionsQuery(RemoteStoreFeatureFlags.SHOW_TECHNICAL_PROBLEM_BANNER)

  const { banner } = useActivationBanner()
  const { navigate } = useNavigation<UseNavigationType>()
  const { data } = useGetStepperInfoQuery()

  const SystemBanner = useMemo(() => {
    const shouldNavigateToUnlockEighteenCredit = shouldUseSimplifiedActivation18({
      enableSimplifiedActivation18,
      userEligibilityType: user?.eligibilityType,
      userDomainsCreditInitial: user?.domainsCredit?.all.initial,
      underageOkIdentityCheckMethod: data?.underageOkIdentityCheckMethod,
    })

    const onPressSystemBanner = () => {
      if (shouldNavigateToUnlockEighteenCredit) {
        navigate('UnlockEighteenCredit')
      } else {
        navigate(...getSubscriptionHookConfig('Stepper', { from: StepperOrigin.HOME }))
      }
    }

    const showBonificationBanner = getShouldShowBonificationBanner({
      enableBonification,
      hasClosedBonificationBanner,
      qfBonificationStatus: user?.qfBonificationStatus,
    })

    const shouldRenderSystemBanner = banner.name ? bannersToRender.has(banner.name) : false
    const systemBannerAnalyticsType =
      banner.name === BannerName.geolocation_banner ? 'location' : 'credit'

    const showEligibleFreeBanner = getShouldShowEligibleFreeBanner(
      user?.eligibilityType,
      user?.subscriptionStatus
    )

    const renderSystemBanner = (
      Icon: React.FunctionComponent<AccessibleIcon>,
      title: string,
      subtitle: string
    ) => (
      <BannerContainer>
        <GenericSystemBanner
          leftIcon={Icon}
          title={title}
          subtitle={subtitle}
          onPress={onPressSystemBanner}
          analyticsParams={{ type: systemBannerAnalyticsType, from: 'home' }}
        />
      </BannerContainer>
    )

    if (disableActivation && remoteActivationBannerOptions) {
      return (
        <BannerContainer>
          <ActivationDisabledBanner
            from="home"
            remoteActivationBannerOptions={remoteActivationBannerOptions}
          />
        </BannerContainer>
      )
    }

    if (!isLoggedIn) {
      return (
        <BannerContainer>
          <SignupBanner />
        </BannerContainer>
      )
    }
    if (showEligibleFreeBanner) {
      return (
        <BannerContainer>
          <EligibleFreeBanner />
        </BannerContainer>
      )
    }
    if (
      shouldRenderSystemBanner &&
      banner.name &&
      banner.name !== BannerName.geolocation_banner &&
      banner.title &&
      banner.text
    ) {
      return renderSystemBanner(systemBannerIcons[banner.name], banner.title, banner.text)
    }

    if (showBonificationBanner) {
      return (
        <BannerContainer>
          <BonificationBanner
            bonificationStatus={user?.qfBonificationStatus}
            onCloseCallback={onCloseBanner}
          />
        </BannerContainer>
      )
    }

    return null
  }, [
    enableSimplifiedActivation18,
    user?.eligibilityType,
    user?.domainsCredit?.all.initial,
    user?.qfBonificationStatus,
    user?.subscriptionStatus,
    data?.underageOkIdentityCheckMethod,
    enableBonification,
    hasClosedBonificationBanner,
    banner.name,
    banner.title,
    banner.text,
    disableActivation,
    remoteActivationBannerOptions,
    isLoggedIn,
    navigate,
    onCloseBanner,
  ])

  return (
    <React.Fragment>
      {showTechnicalProblemBanner && technicalProblemBannerOptions ? (
        <TechnicalProblemBannerContainer>
          <TechnicalProblemBanner options={technicalProblemBannerOptions} />
        </TechnicalProblemBannerContainer>
      ) : null}
      {showRemoteGenericBanner && remoteGenericBannerOptions ? (
        <RemoteGenericBannerContainer>
          <RemoteGenericBanner remoteGenericBannerOptions={remoteGenericBannerOptions} />
        </RemoteGenericBannerContainer>
      ) : null}
      {SystemBanner}
    </React.Fragment>
  )
}

const BannerContainer = styled.View(({ theme }) => ({
  marginBottom: theme.designSystem.size.spacing['2xl'],
}))

const RemoteGenericBannerContainer = styled.View(({ theme }) => ({
  marginBottom: theme.designSystem.size.spacing.xl,
}))

const TechnicalProblemBannerContainer = styled.View(({ theme }) => ({
  marginBottom: theme.designSystem.size.spacing.xl,
}))
