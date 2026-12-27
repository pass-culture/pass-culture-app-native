import React from 'react'
import { Linking, Platform } from 'react-native'
import styled from 'styled-components/native'

import { Scan } from 'cheatcodes/pages/features/bookThematicSearch/Scan'
import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { remoteIllustrationUrls } from 'shared/illustrations/remoteIllustrations'
import { AppInformationModal } from 'ui/components/modals/AppInformationModal'
import { RemoteIllustration } from 'ui/components/RemoteIllustration'
import { Button } from 'ui/designSystem/Button/Button'
import { Typo } from 'ui/theme'

const informationText = Platform.select({
  android:
    'Tu peux activer ou désactiver cette fonctionnalité dans Autorisations > Appareil photo.',
  ios: 'Tu peux activer ou désactiver cette fonctionnalité dans les réglages de ton téléphone.',
  default: 'Tu peux activer ou désactiver cette fonctionnalité dans les réglages de ton appareil.',
})

type Props = {
  visible: boolean
  onClose: () => void
}

export const BookBarcodePermissionModal = ({ visible, onClose }: Props) => {
  const enableNewVisionUi = useFeatureFlag(RemoteStoreFeatureFlags.WIP_NEW_VISION_UI)

  return (
    <AppInformationModal
      title="Paramètres de l’appareil photo"
      visible={visible}
      onCloseIconPress={onClose}
      testIdSuffix="camera-permission-modal">
      {enableNewVisionUi ? (
        <RemoteIllustration
          url={remoteIllustrationUrls.mobileDeviceAndParameters}
          backgroundColor="information04"
          size="s"
        />
      ) : (
        <CameraIllustration />
      )}
      <FirstInformationText>
        Scanne le code-barres d’un livre en autorisant l’accès à l’appareil photo.
      </FirstInformationText>
      <SecondInformationText>{informationText}</SecondInformationText>
      <ButtonWrapper>
        <Button fullWidth wording="Autoriser l’appareil photo" onPress={openCameraSettings} />
      </ButtonWrapper>
    </AppInformationModal>
  )
}

const openCameraSettings = () => {
  void Linking.openSettings()
}

const InformationText = styled(Typo.Body)({
  textAlign: 'center',
})

const FirstInformationText = styled(InformationText)(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing['3xl'],
}))

const SecondInformationText = styled(InformationText)(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.l,
}))

const CameraIllustration = styled(Scan).attrs(({ theme }) => ({
  color: theme.designSystem.color.icon.brandPrimary,
  size: theme.illustrations.sizes.small,
}))``

const ButtonWrapper = styled.View(({ theme }) => ({
  marginTop: theme.designSystem.size.spacing.xl,
}))
