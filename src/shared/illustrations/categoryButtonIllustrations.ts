import { ImageSourcePropType } from 'react-native'

import { buildCategoryIllustrationUrl } from 'shared/illustrations/buildCategoryIllustrationUrl'
import bookSource from 'shared/illustrations/images/categories/book.webp'
import businessSuitcaseSource from 'shared/illustrations/images/categories/businessSuitcase.webp'
import cameraSource from 'shared/illustrations/images/categories/camera.webp'
import computerSource from 'shared/illustrations/images/categories/computer.webp'
import giftSource from 'shared/illustrations/images/categories/gift.webp'
import micSource from 'shared/illustrations/images/categories/mic.webp'
import musicSheetSource from 'shared/illustrations/images/categories/musicSheet.webp'
import newspaperSource from 'shared/illustrations/images/categories/newspaper.webp'
import notebookSource from 'shared/illustrations/images/categories/notebook.webp'
import oldCameraSource from 'shared/illustrations/images/categories/oldCamera.webp'
import paintingPaletteSource from 'shared/illustrations/images/categories/paintingPalette.webp'
import passCardSource from 'shared/illustrations/images/categories/passCard.webp'
import popcornSource from 'shared/illustrations/images/categories/popcorn.webp'
import spotlightSource from 'shared/illustrations/images/categories/spotlight.webp'
import vaseSource from 'shared/illustrations/images/categories/vase.webp'
import videogameSource from 'shared/illustrations/images/categories/videogame.webp'

export const categoryButtonIllustrationNames = [
  'Book',
  'BusinessSuitcase',
  'Camera',
  'Computer',
  'Gift',
  'Mic',
  'MusicSheet',
  'Newspaper',
  'Notebook',
  'OldCamera',
  'PaintingPalette',
  'PassCard',
  'Popcorn',
  'Spotlight',
  'Vase',
  'Videogame',
] as const

export type CategoryButtonIllustrationName = (typeof categoryButtonIllustrationNames)[number]

export const categoryButtonIllustrationUrls = {
  Book: buildCategoryIllustrationUrl('book%403x.png'),
  BusinessSuitcase: buildCategoryIllustrationUrl('businessSuitcase.png'),
  Camera: buildCategoryIllustrationUrl('camera%403x.png'),
  Computer: buildCategoryIllustrationUrl('computer%403x.png'),
  Gift: buildCategoryIllustrationUrl('gift.png'),
  Mic: buildCategoryIllustrationUrl('mic%403x.png'),
  MusicSheet: buildCategoryIllustrationUrl('musicSheet%403x.png'),
  Newspaper: buildCategoryIllustrationUrl('newspaper%403x.png'),
  Notebook: buildCategoryIllustrationUrl('notebook%403x.png'),
  OldCamera: buildCategoryIllustrationUrl('oldCamera.png'),
  PaintingPalette: buildCategoryIllustrationUrl('paintingPalette%403x.png'),
  PassCard: buildCategoryIllustrationUrl('passCard%403x.png'),
  Popcorn: buildCategoryIllustrationUrl('popcorn%403x.png'),
  Spotlight: buildCategoryIllustrationUrl('spotlight%403x.png'),
  Vase: buildCategoryIllustrationUrl('vase%403x.png'),
  Videogame: buildCategoryIllustrationUrl('videogame%403x.png'),
} as const satisfies Record<CategoryButtonIllustrationName, string>

// Bundled files have no "@3x" suffix: Metro would read it as a pixel density
export const categoryButtonIllustrationSources = {
  Book: bookSource,
  BusinessSuitcase: businessSuitcaseSource,
  Camera: cameraSource,
  Computer: computerSource,
  Gift: giftSource,
  Mic: micSource,
  MusicSheet: musicSheetSource,
  Newspaper: newspaperSource,
  Notebook: notebookSource,
  OldCamera: oldCameraSource,
  PaintingPalette: paintingPaletteSource,
  PassCard: passCardSource,
  Popcorn: popcornSource,
  Spotlight: spotlightSource,
  Vase: vaseSource,
  Videogame: videogameSource,
} as const satisfies Record<CategoryButtonIllustrationName, ImageSourcePropType>
