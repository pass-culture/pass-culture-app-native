import React from 'react'
import styled from 'styled-components/native'

import { getTabHookConfig } from 'features/navigation/TabBar/getTabHookConfig'
import { useGoBack } from 'features/navigation/useGoBack'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { analytics } from 'libs/analytics/provider'
import { env } from 'libs/environment/env'
import { useMobileFontScaleToDisplay } from 'shared/accessibility/helpers/zoomHelpers'
import { Li } from 'ui/components/Li'
import { ExternalTouchableLink } from 'ui/components/touchableLink/ExternalTouchableLink'
import { VerticalUl } from 'ui/components/Ul'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Button } from 'ui/designSystem/Button/Button'
import { Link } from 'ui/designSystem/Link/Link'
import { Separator } from 'ui/designSystem/Separator/Separator'
import { PageWithHeader } from 'ui/pages/PageWithHeader'
import { ExternalSiteFilled } from 'ui/svg/icons/ExternalSiteFilled'
import { Typo } from 'ui/theme'
import { LINE_BREAK } from 'ui/theme/constants'
import { setTextSemantic } from 'ui/theme/typographyAttrs/setTextSemantic'

export function LegalNotices() {
  const { goBack } = useGoBack(...getTabHookConfig('Profile'))
  const externalLinksNumberOfLines = useMobileFontScaleToDisplay({
    default: 2,
    at200PercentZoom: undefined,
  })
  return (
    <PageWithHeader
      title="Informations légales"
      onGoBack={goBack}
      scrollChildren={
        <Container gap={5}>
          <Typo.Title4 {...setTextSemantic('h2')}>ÉDITEUR SAS pass Culture</Typo.Title4>
          <Typo.Body>
            Éditeur du site&nbsp;:&nbsp;
            <ExternalTouchableLink
              as={Link}
              isInsideText
              isExternal
              wording="https://passculture.app/accueil"
              externalNav={{ url: 'https://passculture.app/accueil' }}
              accessibilityRole={AccessibilityRole.LINK}
            />
          </Typo.Body>
          {/* eslint-disable-next-line local-rules/no-euro-usage */}
          <Typo.Body>
            Société par actions simplifiée au capital de 1&nbsp;000&nbsp;000&nbsp;€
          </Typo.Body>
          <Typo.Body>
            Siège social&nbsp;: 35 Boulevard de Sébastopol – 75001 Paris - France
          </Typo.Body>
          <Typo.Body>
            Immatriculée au RCS de Paris sous le numéro&nbsp;: 853&nbsp;318&nbsp;459
          </Typo.Body>
          <Typo.Body>N° TVA intracommunautaire&nbsp;: FR65853318459</Typo.Body>
          <Typo.Body>Directrice de la publication&nbsp;: Laurence Tison-Vuillaume</Typo.Body>
          <Typo.Body>
            Hébergeur&nbsp;: Google Cloud Platform
            {LINE_BREAK}8 Rue de Londres - 75009 Paris - France
          </Typo.Body>
          <ExternalTouchableLink
            as={Link}
            label="Contacter le support"
            externalNav={{ url: env.SUPPORT_ACCOUNT_ISSUES_FORM }}
            accessibilityRole={AccessibilityRole.LINK}
            isExternal
            onBeforeNavigate={() => analytics.logHasClickedContactForm('LegalNotices')}
          />
          <Separator />
          <LinksList gap={5}>
            <LinkItem>
              <ExternalTouchableLink
                as={Button}
                variant="tertiary"
                color="neutral"
                wording="Conditions Générales d’Utilisation"
                externalNav={{ url: env.CGU_LINK }}
                icon={ExternalSiteFilled}
                numberOfLines={externalLinksNumberOfLines}
              />
            </LinkItem>
            <LinkItem>
              <ExternalTouchableLink
                as={Button}
                variant="tertiary"
                color="neutral"
                wording="Charte des données personnelles"
                externalNav={{ url: env.PRIVACY_POLICY_LINK }}
                icon={ExternalSiteFilled}
                numberOfLines={externalLinksNumberOfLines}
              />
            </LinkItem>
            <LinkItem>
              <ExternalTouchableLink
                as={Button}
                variant="tertiary"
                color="neutral"
                wording="Charte d’utilisation et de bonne conduite"
                externalNav={{ url: env.CODE_OF_CONDUCT_LINK }}
                icon={ExternalSiteFilled}
                numberOfLines={externalLinksNumberOfLines}
              />
            </LinkItem>
          </LinksList>
        </Container>
      }
    />
  )
}

const Container = styled(ViewGap)(({ theme }) => ({
  alignItems: 'flex-start',
  paddingBottom: theme.designSystem.size.spacing.xl,
}))

const LinksList = styled(VerticalUl)({
  alignItems: 'flex-start',
})

const LinkItem = styled(Li)({
  display: 'flex',
})
