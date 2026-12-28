import { ImageSourcePropType } from 'react-native'

import { buildCategoryIllustrationUrl } from 'shared/illustrations/buildCategoryIllustrationUrl'
import bellPaintingSmallSource from 'shared/illustrations/images/screens/bellPaintingSmall.webp'
import birthdayCakeSource from 'shared/illustrations/images/screens/birthdayCake.webp'
import blockedPaintingLargeSource from 'shared/illustrations/images/screens/blockedPaintingLarge.webp'
import brokenBellSmallSource from 'shared/illustrations/images/screens/brokenBellSmall.webp'
import brokenDinosaurSkeletonLargeSource from 'shared/illustrations/images/screens/brokenDinosaurSkeletonLarge.webp'
import brokenRobotLargeSource from 'shared/illustrations/images/screens/brokenRobotLarge.webp'
import cryingManPaintingLargeSource from 'shared/illustrations/images/screens/cryingManPaintingLarge.webp'
import cubistGuyWarningSignLargeSource from 'shared/illustrations/images/screens/cubistGuyWarningSignLarge.webp'
import disconnectedCableStickManLargeSource from 'shared/illustrations/images/screens/disconnectedCableStickManLarge.webp'
import emptyDigitalWindowLargeSource from 'shared/illustrations/images/screens/emptyDigitalWindowLarge.webp'
import emptyHeartBoxLargeSource from 'shared/illustrations/images/screens/emptyHeartBoxLarge.webp'
import emptyWalletLargeSource from 'shared/illustrations/images/screens/emptyWalletLarge.webp'
import emptyWalletSmallSource from 'shared/illustrations/images/screens/emptyWalletSmall.webp'
import girlHoldingHeartMosaicLargeSource from 'shared/illustrations/images/screens/girlHoldingHeartMosaicLarge.webp'
import heartMosaicSmallSource from 'shared/illustrations/images/screens/heartMosaicSmall.webp'
import hourglassSource from 'shared/illustrations/images/screens/hourglass.webp'
import mailBoxSendingLargeSource from 'shared/illustrations/images/screens/mailBoxSendingLarge.webp'
import mobileDeviceAndParametersSource from 'shared/illustrations/images/screens/mobileDeviceAndParameters.webp'
import oldMegaphoneSource from 'shared/illustrations/images/screens/oldMegaphone.webp'
import phoneHourglassSource from 'shared/illustrations/images/screens/phoneHourglass.webp'
import questioningKnightLargeSource from 'shared/illustrations/images/screens/questioningKnightLarge.webp'
import questioningKnightSmallSource from 'shared/illustrations/images/screens/questioningKnightSmall.webp'
import ratingHandsSmallSource from 'shared/illustrations/images/screens/ratingHandsSmall.webp'
import ringingBellSmallSource from 'shared/illustrations/images/screens/ringingBellSmall.webp'
import sculptureMagnifyingGlassPaperLargeSource from 'shared/illustrations/images/screens/sculptureMagnifyingGlassPaperLarge.webp'
import sculptureMagnifyingGlassPaperSmallSource from 'shared/illustrations/images/screens/sculptureMagnifyingGlassPaperSmall.webp'
import signingDocumentPaintingLargeSource from 'shared/illustrations/images/screens/signingDocumentPaintingLarge.webp'
import stressedKnightLargeSource from 'shared/illustrations/images/screens/stressedKnightLarge.webp'
import thumbUpKnightLargeSource from 'shared/illustrations/images/screens/thumbUpKnightLarge.webp'
import trashMosaicSource from 'shared/illustrations/images/screens/trashMosaic.webp'
import validStampMosaicLargeSource from 'shared/illustrations/images/screens/validStampMosaicLarge.webp'
import workedInPrgressSignSculptureLargeSource from 'shared/illustrations/images/screens/workedInPrgressSignSculptureLarge.webp'
import worldGlobeSmallSource from 'shared/illustrations/images/screens/worldGlobeSmall.webp'

export type RemoteIllustrationName =
  | 'bellPaintingSmall'
  | 'birthdayCake'
  | 'blockedPaintingLarge'
  | 'brokenBellSmall'
  | 'brokenDinosaurSkeletonLarge'
  | 'brokenRobotLarge'
  | 'cryingManPaintingLarge'
  | 'cubistGuyWarningSignLarge'
  | 'disconnectedCableStickManLarge'
  | 'emptyHeartBoxLarge'
  | 'emptyDigitalWindowLarge'
  | 'emptyWalletLarge'
  | 'emptyWalletSmall'
  | 'girlHoldingHeartMosaicLarge'
  | 'heartMosaicSmall'
  | 'hourglass'
  | 'mailBoxSendingLarge'
  | 'mobileDeviceAndParameters'
  | 'oldMegaphone'
  | 'phoneHourglass'
  | 'questioningKnightLarge'
  | 'questioningKnightSmall'
  | 'ratingHandsSmall'
  | 'ringingBellSmall'
  | 'sculptureMagnifyingGlassPaperLarge'
  | 'sculptureMagnifyingGlassPaperSmall'
  | 'signingDocumentPaintingLarge'
  | 'stressedKnightLarge'
  | 'trashMosaic'
  | 'thumbUpKnightLarge'
  | 'validStampMosaïcLarge'
  | 'workedInPrgressSignSculptureLarge'
  | 'worldGlobeSmall'

export const remoteIllustrationUrls = {
  bellPaintingSmall: buildCategoryIllustrationUrl('bellPaintingSmall.png'),
  birthdayCake: buildCategoryIllustrationUrl('birthdayCake.png'),
  blockedPaintingLarge: buildCategoryIllustrationUrl('blockedPaintingLarge.png'),
  brokenBellSmall: buildCategoryIllustrationUrl('brokenBellSmall.png'),
  brokenDinosaurSkeletonLarge: buildCategoryIllustrationUrl('brokenDinosaurSkeletonLarge.png'),
  brokenRobotLarge: buildCategoryIllustrationUrl('brokenRobotLarge.png'),
  cryingManPaintingLarge: buildCategoryIllustrationUrl('cryingManPaintingLarge.png'),
  cubistGuyWarningSignLarge: buildCategoryIllustrationUrl('cubistGuyWarningSignLarge.png'),
  disconnectedCableStickManLarge: buildCategoryIllustrationUrl(
    'disconnectedCableStickManLarge.png'
  ),
  emptyDigitalWindowLarge: buildCategoryIllustrationUrl('emptyDigitalWindowLarge.png'),
  emptyHeartBoxLarge: buildCategoryIllustrationUrl('emptyHeartBoxLarge.png'),
  emptyWalletLarge: buildCategoryIllustrationUrl('emptyWalletLarge.png'),
  emptyWalletSmall: buildCategoryIllustrationUrl('emptyWalletSmall.png'),
  girlHoldingHeartMosaicLarge: buildCategoryIllustrationUrl('girlHoldingHeartMosaicLarge.png'),
  heartMosaicSmall: buildCategoryIllustrationUrl('heartMosaicSmall.png'),
  hourglass: buildCategoryIllustrationUrl('hourglass.png'),
  mailBoxSendingLarge: buildCategoryIllustrationUrl('mailBoxSendingLarge.png'),
  mobileDeviceAndParameters: buildCategoryIllustrationUrl('mobileDeviceAndParameters.png'),
  oldMegaphone: buildCategoryIllustrationUrl('oldMegaphone.png'),
  phoneHourglass: buildCategoryIllustrationUrl('phoneHourglass.png'),
  questioningKnightLarge: buildCategoryIllustrationUrl('questioningKnightLarge.png'),
  questioningKnightSmall: buildCategoryIllustrationUrl('questioningKnightSmall.png'),
  ratingHandsSmall: buildCategoryIllustrationUrl('ratingHandsSmall.png'),
  ringingBellSmall: buildCategoryIllustrationUrl('ringingBellSmall.png'),
  sculptureMagnifyingGlassPaperLarge: buildCategoryIllustrationUrl(
    'sculptureMagnifyingGlassPaperLarge.png'
  ),
  sculptureMagnifyingGlassPaperSmall: buildCategoryIllustrationUrl(
    'sculptureMagnifyingGlassPaperSmall.png'
  ),
  signingDocumentPaintingLarge: buildCategoryIllustrationUrl('signingDocumentPaintingLarge.png'),
  stressedKnightLarge: buildCategoryIllustrationUrl('stressedKnightLarge.png'),
  trashMosaic: buildCategoryIllustrationUrl('trashMosaic.png'),
  thumbUpKnightLarge: buildCategoryIllustrationUrl('thumbUpKnightLarge.png'),
  validStampMosaïcLarge: buildCategoryIllustrationUrl('validStampMosaïcLarge.png'),
  workedInPrgressSignSculptureLarge: buildCategoryIllustrationUrl(
    'workedInPrgressSignSculptureLarge.png'
  ),
  worldGlobeSmall: buildCategoryIllustrationUrl('worldGlobeSmall.png'),
} as const satisfies Record<RemoteIllustrationName, string>

// Bundled files have no accent: Android removes it from resource names
export const remoteIllustrationSources = {
  bellPaintingSmall: bellPaintingSmallSource,
  birthdayCake: birthdayCakeSource,
  blockedPaintingLarge: blockedPaintingLargeSource,
  brokenBellSmall: brokenBellSmallSource,
  brokenDinosaurSkeletonLarge: brokenDinosaurSkeletonLargeSource,
  brokenRobotLarge: brokenRobotLargeSource,
  cryingManPaintingLarge: cryingManPaintingLargeSource,
  cubistGuyWarningSignLarge: cubistGuyWarningSignLargeSource,
  disconnectedCableStickManLarge: disconnectedCableStickManLargeSource,
  emptyDigitalWindowLarge: emptyDigitalWindowLargeSource,
  emptyHeartBoxLarge: emptyHeartBoxLargeSource,
  emptyWalletLarge: emptyWalletLargeSource,
  emptyWalletSmall: emptyWalletSmallSource,
  girlHoldingHeartMosaicLarge: girlHoldingHeartMosaicLargeSource,
  heartMosaicSmall: heartMosaicSmallSource,
  hourglass: hourglassSource,
  mailBoxSendingLarge: mailBoxSendingLargeSource,
  mobileDeviceAndParameters: mobileDeviceAndParametersSource,
  oldMegaphone: oldMegaphoneSource,
  phoneHourglass: phoneHourglassSource,
  questioningKnightLarge: questioningKnightLargeSource,
  questioningKnightSmall: questioningKnightSmallSource,
  ratingHandsSmall: ratingHandsSmallSource,
  ringingBellSmall: ringingBellSmallSource,
  sculptureMagnifyingGlassPaperLarge: sculptureMagnifyingGlassPaperLargeSource,
  sculptureMagnifyingGlassPaperSmall: sculptureMagnifyingGlassPaperSmallSource,
  signingDocumentPaintingLarge: signingDocumentPaintingLargeSource,
  stressedKnightLarge: stressedKnightLargeSource,
  thumbUpKnightLarge: thumbUpKnightLargeSource,
  trashMosaic: trashMosaicSource,
  validStampMosaïcLarge: validStampMosaicLargeSource,
  workedInPrgressSignSculptureLarge: workedInPrgressSignSculptureLargeSource,
  worldGlobeSmall: worldGlobeSmallSource,
} as const satisfies Record<RemoteIllustrationName, ImageSourcePropType>
