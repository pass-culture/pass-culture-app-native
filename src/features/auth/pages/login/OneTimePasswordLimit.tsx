import { useRoute } from '@react-navigation/native'
import React from 'react'
import styled from 'styled-components/native'

import { getAndFormatOtpRemainingTime } from 'features/auth/helpers/getAndFormatOtpRemainingTime'
import { navigateToHomeConfig } from 'features/navigation/helpers/navigateToHome'
import { UseRouteType } from 'features/navigation/navigators/RootNavigator/types'
import { useGoBack } from 'features/navigation/useGoBack'
import { GenericInfoPage } from 'ui/pages/GenericInfoPage'
import { ProfileDeletion } from 'ui/svg/icons/ProfileDeletion'
import { Typo } from 'ui/theme'

export const OneTimePasswordLimit = () => {
  const { params } = useRoute<UseRouteType<'OneTimePasswordLimit'>>()
  const { goBack } = useGoBack('Login')

  const duration = params ? getAndFormatOtpRemainingTime(params.banExpirationTimestamp) : undefined

  const subtitle =
    'Tu as saisi plusieurs codes incorrects d’affilée. Par mesure de sécurité, l’accès à ton compte est suspendu pendant '

  return (
    <GenericInfoPage
      illustration={ProfileDeletion}
      title="Limite d’essais atteinte"
      buttonPrimary={{
        wording: 'Retourner à la connexion',
        onPress: goBack,
      }}
      buttonSecondary={{
        wording: 'Aller à l’accueil',
        navigateTo: {
          ...navigateToHomeConfig,
          withReset: true,
        },
      }}>
      <StyledBody>
        {subtitle}
        <Typo.Button>{duration}.</Typo.Button>
      </StyledBody>
    </GenericInfoPage>
  )
}

const StyledBody = styled(Typo.Body)(({ theme }) => ({
  textAlign: 'center',
  marginTop: theme.designSystem.size.spacing.l,
}))
