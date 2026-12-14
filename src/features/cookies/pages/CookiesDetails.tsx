import React from 'react'
import styled from 'styled-components/native'

import { CookiesSettings } from 'features/cookies/components/CookiesSettings'
import { CookiesChoiceSettings } from 'features/cookies/types'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { env } from 'libs/environment/env'
import { Accordion } from 'ui/components/Accordion'
import { ExternalTouchableLink } from 'ui/components/touchableLink/ExternalTouchableLink'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Link } from 'ui/designSystem/Link/Link'
import { Typo } from 'ui/theme'
import { setTextSemantic } from 'ui/theme/typographyAttrs/setTextSemantic'

export const CookiesDetails = (props: CookiesChoiceSettings) => {
  return (
    <StyledView>
      <AccordionContainer>
        <StyledAccordionItem headingLevel="h2">
          <Typo.Body>
            Les cookies sont des petits fichiers stockés sur ton appareil lorsque tu navigues. Tu
            peux choisir d’accepter ou non l’activation de leur suivi. Nous utilisons les données
            collectées par ces cookies et traceurs pour t’offrir la meilleure expérience possible.
          </Typo.Body>
        </StyledAccordionItem>
      </AccordionContainer>
      <CookiesSettingsContainer>
        <CookiesSettings {...props} />
      </CookiesSettingsContainer>
      <ViewGap gap={4}>
        <Typo.Title4 {...setTextSemantic('h2')}>Tu as la main dessus</Typo.Title4>
        <Typo.Body>
          Ton choix est conservé pendant 6 mois et tu pourras le modifier dans les paramètres de
          confidentialité de ton profil à tout moment.
        </Typo.Body>
        <Typo.Body>
          On te redemandera bien sûr ton consentement si notre politique évolue.
        </Typo.Body>
        <StyledBodyAccentXs>
          Pour plus d’informations, nous t’invitons à consulter notre&nbsp;
          <ExternalTouchableLink
            as={Link}
            isInsideText
            wording="politique de gestion des cookies"
            externalNav={{ url: env.COOKIES_POLICY_LINK }}
            size="extraSmall"
            accessibilityRole={AccessibilityRole.LINK}
          />
        </StyledBodyAccentXs>
      </ViewGap>
    </StyledView>
  )
}

const StyledAccordionItem = styled(Accordion).attrs<{ title?: React.JSX.Element }>(({ theme }) => ({
  title: <Typo.BodyAccent>Qu’est-ce que les cookies&nbsp;?</Typo.BodyAccent>,
  titleStyle: {
    backgroundColor: theme.designSystem.color.background.subtle,
    paddingVertical: theme.designSystem.size.spacing.l,
  },
  bodyStyle: {
    backgroundColor: theme.designSystem.color.background.subtle,
    paddingBottom: theme.designSystem.size.spacing.l,
  },
}))``

const AccordionContainer = styled.View(({ theme }) => ({
  borderRadius: theme.designSystem.size.borderRadius.m,
  overflow: 'hidden',
}))

const StyledBodyAccentXs = styled(Typo.BodyAccentXs)(({ theme }) => ({
  color: theme.designSystem.color.text.subtle,
}))

const CookiesSettingsContainer = styled.View(({ theme }) => ({
  paddingVertical: theme.designSystem.size.spacing['2xl'],
}))

const StyledView = styled.View(({ theme }) => ({
  marginBottom: theme.designSystem.size.spacing['2xl'],
}))
