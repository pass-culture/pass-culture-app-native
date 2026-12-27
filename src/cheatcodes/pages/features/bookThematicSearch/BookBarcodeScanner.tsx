import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AppState, LayoutChangeEvent, Modal, StyleSheet, useWindowDimensions } from 'react-native'
import { Camera, useCameraDevice } from 'react-native-vision-camera'
import {
  useBarcodeScannerOutput,
  type TargetBarcodeFormat,
} from 'react-native-vision-camera-barcode-scanner'
import styled, { useTheme } from 'styled-components/native'

import { ScrimMask } from 'cheatcodes/pages/features/bookThematicSearch/ScrimMask'
import { BookBarcodeScannerProps } from 'cheatcodes/pages/features/bookThematicSearch/types'
import { ColorsType } from 'theme/types'
import { AnimatedProgressBar } from 'ui/components/bars/AnimatedProgressBar'
import { Button } from 'ui/designSystem/Button/Button'
import { Book } from 'ui/svg/icons/venueAndCategories/Book'
import { Spacer, Typo } from 'ui/theme'

const BOOK_BARCODE_FORMATS: TargetBarcodeFormat[] = ['ean-13', 'ean-8']
const FRAME_WIDTH_RATIO = 0.72
const FRAME_MAX_WIDTH = 360
const FRAME_ASPECT_RATIO = 2.4

export const BookBarcodeScanner = ({
  visible,
  isSearching,
  onClose,
  onError,
  onBarcodeScanned,
}: BookBarcodeScannerProps) => {
  const { designSystem } = useTheme()
  const { width: windowWidth } = useWindowDimensions()
  const hasScanned = useRef(false)
  const device = useCameraDevice('back')
  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active')
  const [overlaySize, setOverlaySize] = useState({ width: 0, height: 0 })
  const [cancelHeight, setCancelHeight] = useState(0)
  const frameWidth = Math.min(Math.round(windowWidth * FRAME_WIDTH_RATIO), FRAME_MAX_WIDTH)
  const frameHeight = Math.round(frameWidth / FRAME_ASPECT_RATIO)
  const guideHeight = Math.max(overlaySize.height - cancelHeight, 0)
  const frameTop = Math.max(Math.floor((guideHeight - frameHeight) / 2), 0)
  const frameLeft = Math.max(Math.floor((overlaySize.width - frameWidth) / 2), 0)
  const showScanFrame =
    device !== undefined && !isSearching && overlaySize.height > 0 && cancelHeight > 0
  const scannerOutput = useBarcodeScannerOutput({
    barcodeFormats: BOOK_BARCODE_FORMATS,
    outputResolution: 'full',
    onBarcodeScanned: (barcodes) => {
      const ean = barcodes.find((barcode) => barcode.rawValue)?.rawValue
      if (!ean || hasScanned.current || isSearching) return
      hasScanned.current = true
      onBarcodeScanned(ean)
    },
    onError,
  })
  const cameraOutputs = useMemo(() => [scannerOutput], [scannerOutput])

  useEffect(
    function resetScannedBarcode() {
      if (!visible) hasScanned.current = false
    },
    [visible]
  )

  useEffect(function pauseScannerWhenAppIsInactive() {
    const subscription = AppState.addEventListener('change', (nextState) => {
      setIsAppActive(nextState === 'active')
    })
    return () => subscription.remove()
  }, [])

  const onOverlayLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout
    setOverlaySize((size) =>
      size.width === width && size.height === height ? size : { width, height }
    )
  }

  const onCancelLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout
    setCancelHeight((current) => (current === height ? current : height))
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      {visible ? (
        <ScannerContainer>
          {device === undefined ? null : (
            <Camera
              style={StyleSheet.absoluteFill}
              // SurfaceView ('performance') draws above every React view on Android.
              implementationMode="compatible"
              isActive={isAppActive && !isSearching && visible}
              device={device}
              outputs={cameraOutputs}
              onError={onError}
            />
          )}
          <Overlay onLayout={onOverlayLayout}>
            <ScrimMask
              width={overlaySize.width}
              height={overlaySize.height}
              hole={
                showScanFrame
                  ? {
                      x: frameLeft,
                      y: frameTop,
                      width: frameWidth,
                      height: frameHeight,
                      radius: designSystem.size.borderRadius.m,
                    }
                  : undefined
              }
            />
            <Guide>
              <ScannerOverlay
                hasCamera={device !== undefined}
                isSearching={isSearching}
                showScanFrame={showScanFrame}
                frameTop={frameTop}
                frameLeft={frameLeft}
                frameWidth={frameWidth}
                frameHeight={frameHeight}
                progressColor={designSystem.color.background.brandPrimary}
              />
            </Guide>
            <CancelContainer onLayout={onCancelLayout}>
              <Button
                wording="Annuler"
                variant="secondary"
                color="brand"
                fullWidth
                onPress={onClose}
              />
              <Spacer.BottomScreen />
            </CancelContainer>
          </Overlay>
        </ScannerContainer>
      ) : null}
    </Modal>
  )
}

type ScannerOverlayProps = {
  hasCamera: boolean
  isSearching: boolean
  showScanFrame: boolean
  frameTop: number
  frameLeft: number
  frameWidth: number
  frameHeight: number
  progressColor: ColorsType
}

const ScannerOverlay = ({
  hasCamera,
  isSearching,
  showScanFrame,
  frameTop,
  frameLeft,
  frameWidth,
  frameHeight,
  progressColor,
}: ScannerOverlayProps) => {
  if (hasCamera && isSearching) {
    return (
      <StatusLayout>
        <LoaderBlock accessibilityLiveRegion="polite">
          <AnimatedProgressBar progress={1} color={progressColor} icon={Book} isAnimated />
          <CenteredText>Recherche du livre en cours</CenteredText>
        </LoaderBlock>
      </StatusLayout>
    )
  }

  if (showScanFrame) {
    return (
      <React.Fragment>
        <ScanFrame
          testID="book-barcode-frame"
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={{ top: frameTop, left: frameLeft, width: frameWidth, height: frameHeight }}
        />
        <HintArea style={{ top: frameTop + frameHeight }}>
          <HintText color="lockedInverted">Alignez le code-barres dans le cadre</HintText>
        </HintArea>
      </React.Fragment>
    )
  }

  if (hasCamera) return null

  return (
    <StatusLayout>
      <CenteredText>Aucune caméra arrière disponible pour scanner un code-barres.</CenteredText>
    </StatusLayout>
  )
}

const CenteredText = styled(Typo.Body)(({ theme }) => ({
  alignSelf: 'stretch',
  textAlign: 'center',
  color: theme.designSystem.color.text.lockedInverted,
}))

const ScannerContainer = styled.View(({ theme }) => ({
  flex: 1,
  backgroundColor: theme.designSystem.color.background.default,
}))

const Overlay = styled.View({
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  zIndex: 2,
  elevation: 2,
})

const Guide = styled.View({
  flex: 1,
})

const ScanFrame = styled.View(({ theme }) => ({
  position: 'absolute',
  borderWidth: theme.designSystem.size.stroke.l,
  borderColor: theme.designSystem.color.text.lockedInverted,
  borderRadius: theme.designSystem.size.borderRadius.m,
}))

const HintText = styled(Typo.Body)(({ theme }) => ({
  alignSelf: 'stretch',
  textAlign: 'center',
  fontFamily: theme.fontFamily.bold,
  color: theme.designSystem.color.text.lockedInverted,
}))

const HintArea = styled.View(({ theme }) => ({
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  alignItems: 'center',
  paddingTop: theme.designSystem.size.spacing.xl,
  paddingHorizontal: theme.designSystem.size.spacing.xl,
}))

const StatusLayout = styled.View(({ theme }) => ({
  flex: 1,
  alignItems: 'center',
  justifyContent: 'center',
  paddingHorizontal: theme.designSystem.size.spacing.xl,
}))

const LoaderBlock = styled.View(({ theme }) => ({
  width: '100%',
  maxWidth: FRAME_MAX_WIDTH,
  alignSelf: 'center',
  gap: theme.designSystem.size.spacing.l,
}))

const CancelContainer = styled.View(({ theme }) => ({
  paddingHorizontal: theme.designSystem.size.spacing.xl,
  paddingBottom: theme.designSystem.size.spacing.l,
}))
