import { useRoute } from '@react-navigation/native'
import React, { FunctionComponent, useEffect, useState } from 'react'
import styled from 'styled-components/native'

import { UseRouteType } from 'features/navigation/navigators/RootNavigator/types'
import { homeNavigationConfig } from 'features/navigation/TabBar/helpers'
import { useGoBack } from 'features/navigation/useGoBack'
import {
  hasImportantPreviewDebugInfo,
  PreviewDebugInfo,
  PreviewInstallReport,
} from 'features/preview/helpers/previewDebugInfo'
import { resolvePreviewInstallForModal } from 'features/preview/resolvePreviewInstallForModal'
import { ModalScreenWrapper } from 'shared/ModalScreenWrapper/ModalScreenWrapper'
import { ModalHeader } from 'ui/components/modals/ModalHeader'
import { ExternalTouchableLink } from 'ui/components/touchableLink/ExternalTouchableLink'
import { ValidationMark } from 'ui/components/ValidationMark'
import { ViewGap } from 'ui/components/ViewGap/ViewGap'
import { Button } from 'ui/designSystem/Button/Button'
import { Close } from 'ui/svg/icons/Close'
import { ExternalSiteFilled } from 'ui/svg/icons/ExternalSiteFilled'
import { Spacer, Typo } from 'ui/theme'

const PLATFORM_LABELS = {
  ios: 'iOS',
  android: 'Android',
} as const

export const PreviewInstallModal: FunctionComponent = () => {
  const { goBack } = useGoBack(...homeNavigationConfig)
  const { params } = useRoute<UseRouteType<'PreviewInstallModal'>>()
  const { downloadUrl, platform, channel, fingerprint } = params
  const [phase, setPhase] = useState<'loading' | 'download' | 'report'>('loading')
  const [report, setReport] = useState<PreviewInstallReport | null>(null)

  const platformLabel = platform ? PLATFORM_LABELS[platform] : undefined

  useEffect(
    () =>
      void resolvePreviewInstallForModal({
        channel,
        fingerprint,
        downloadUrl,
        onReloaded: goBack,
        onMismatch: () => setPhase('download'),
        onReport: (detail) => {
          setReport(detail)
          setPhase('report')
        },
      }),
    [channel, downloadUrl, fingerprint, goBack]
  )

  return (
    <ModalScreenWrapper onClose={goBack} title="Installation preview">
      {(closeWithTransition, titleId) => (
        <React.Fragment>
          <Spacer.TopScreen />
          <HeaderContainer>
            <ModalHeader
              title="Installation preview"
              titleID={titleId}
              rightIconAccessibilityLabel="Fermer la modale"
              rightIcon={Close}
              onRightIconPress={closeWithTransition}
            />
          </HeaderContainer>

          {phase === 'loading' ? (
            <Content gap={6}>
              <Typo.Body>Vérification du bundle…</Typo.Body>
            </Content>
          ) : null}

          {phase === 'report' && report ? (
            <React.Fragment>
              <Content gap={4}>
                <PreviewDebugStatus debug={report.debug} />
                {report.message ? <Typo.Body>{report.message}</Typo.Body> : null}
              </Content>
              <FooterContainer>
                <Button wording="Fermer" onPress={closeWithTransition} fullWidth />
              </FooterContainer>
            </React.Fragment>
          ) : null}

          {phase === 'download' ? (
            <React.Fragment>
              <Content gap={6}>
                <Typo.Body>
                  {platformLabel
                    ? `Une nouvelle version preview (${platformLabel}) est disponible.`
                    : 'Une nouvelle version preview est disponible.'}
                </Typo.Body>
                <Typo.Body>
                  Télécharge-la pour tester cette branche. L’installation remplacera l’app preview
                  déjà présente sur ton appareil.
                </Typo.Body>
              </Content>

              <FooterContainer>
                {downloadUrl ? (
                  <ExternalTouchableLink
                    as={Button}
                    wording="Télécharger"
                    icon={ExternalSiteFilled}
                    fullWidth
                    externalNav={{ url: downloadUrl }}
                  />
                ) : (
                  <Button wording="Fermer" onPress={closeWithTransition} fullWidth />
                )}
              </FooterContainer>
            </React.Fragment>
          ) : null}
          <Spacer.BottomScreen />
        </React.Fragment>
      )}
    </ModalScreenWrapper>
  )
}

const PreviewDebugStatus: FunctionComponent<{ debug: PreviewDebugInfo }> = ({ debug }) => (
  <ViewGap gap={3}>
    {hasImportantPreviewDebugInfo(debug) ? <ValidationMark isValid /> : null}
    <Typo.Body>{`Channel ${debug.activeChannel || 'absent'}`}</Typo.Body>
    {debug.activeChannel === debug.requestedChannel ? null : (
      <Typo.Body>{`Demandé ${debug.requestedChannel}`}</Typo.Body>
    )}
    <Typo.Body>{`Fingerprint ${debug.fingerprint ? 'présent' : 'absent'}`}</Typo.Body>
    <Typo.Body>{`Bundle ${debug.bundleId ? 'présent' : 'absent'}`}</Typo.Body>
  </ViewGap>
)

const HeaderContainer = styled.View(({ theme }) => ({
  padding: theme.designSystem.size.spacing.l,
  width: '100%',
}))

const Content = styled(ViewGap)(({ theme }) => ({
  flex: 1,
  paddingHorizontal: theme.designSystem.size.spacing.xl,
  marginTop: theme.designSystem.size.spacing.xl,
}))

const FooterContainer = styled.View(({ theme }) => ({
  paddingHorizontal: theme.designSystem.size.spacing.xl,
  paddingBottom: theme.modal.spacing.LG,
}))
