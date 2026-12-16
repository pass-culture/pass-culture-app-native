import { SearchGroupNameEnumv2 } from 'api/gen'
import { CategoryButtonIllustrationName } from 'shared/illustrations/categoryButtonIllustrations'

export const categoryIllustrationNames = {
  [SearchGroupNameEnumv2.ARTS_LOISIRS_CREATIFS]: 'PaintingPalette',
  [SearchGroupNameEnumv2.CARTES_JEUNES]: 'PassCard',
  [SearchGroupNameEnumv2.CINEMA]: 'Camera',
  [SearchGroupNameEnumv2.CONCERTS_FESTIVALS]: 'Mic',
  [SearchGroupNameEnumv2.EVENEMENTS_EN_LIGNE]: 'Computer',
  [SearchGroupNameEnumv2.FILMS_DOCUMENTAIRES_SERIES]: 'Popcorn',
  [SearchGroupNameEnumv2.JEUX_JEUX_VIDEOS]: 'Videogame',
  [SearchGroupNameEnumv2.LIVRES]: 'Book',
  [SearchGroupNameEnumv2.MEDIA_PRESSE]: 'Newspaper',
  [SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES]: 'Vase',
  [SearchGroupNameEnumv2.MUSIQUE]: 'MusicSheet',
  [SearchGroupNameEnumv2.RENCONTRES_CONFERENCES]: 'Notebook',
  [SearchGroupNameEnumv2.SPECTACLES]: 'Spotlight',
} as const satisfies Partial<Record<SearchGroupNameEnumv2, CategoryButtonIllustrationName>>
