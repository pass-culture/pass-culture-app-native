import { ImageSourcePropType } from 'react-native'

import { buildCategoryIllustrationUrl } from 'shared/illustrations/buildCategoryIllustrationUrl'
import artSource from 'shared/illustrations/images/themes/art.webp'
import businessSource from 'shared/illustrations/images/themes/business.webp'
import cinemaSource from 'shared/illustrations/images/themes/cinema.webp'
import classicalMusicSource from 'shared/illustrations/images/themes/classicalMusic.webp'
import concertSource from 'shared/illustrations/images/themes/concert.webp'
import freeSource from 'shared/illustrations/images/themes/free.webp'
import gameSource from 'shared/illustrations/images/themes/game.webp'
import litteratureSource from 'shared/illustrations/images/themes/litterature.webp'
import mediaAndPressSource from 'shared/illustrations/images/themes/mediaAndPress.webp'
import movieAndSeriesSource from 'shared/illustrations/images/themes/movieAndSeries.webp'
import museumSource from 'shared/illustrations/images/themes/museum.webp'
import onlineEventSource from 'shared/illustrations/images/themes/onlineEvent.webp'
import photographySource from 'shared/illustrations/images/themes/photography.webp'
import showSource from 'shared/illustrations/images/themes/show.webp'

export const contentfulIllustrationNames = [
  'art',
  'business',
  'cinema',
  'classicalMusic',
  'concert',
  'free',
  'game',
  'litterature',
  'media&press',
  'movie&series',
  'museum',
  'onlineEvent',
  'photography',
  'show',
] as const

export type ContentfulIllustrationName = (typeof contentfulIllustrationNames)[number]

export const buildContentfulIllustrationUrl = (illustrationName: ContentfulIllustrationName) =>
  buildCategoryIllustrationUrl(`${illustrationName}.png`)

// Bundled files cannot contain "&": Android removes it from resource names
export const contentfulIllustrationSources = {
  art: artSource,
  business: businessSource,
  cinema: cinemaSource,
  classicalMusic: classicalMusicSource,
  concert: concertSource,
  free: freeSource,
  game: gameSource,
  litterature: litteratureSource,
  'media&press': mediaAndPressSource,
  'movie&series': movieAndSeriesSource,
  museum: museumSource,
  onlineEvent: onlineEventSource,
  photography: photographySource,
  show: showSource,
} as const satisfies Record<ContentfulIllustrationName, ImageSourcePropType>

// The value entered in Contentful is not checked at runtime: only a name of the closed list is displayed
export const isContentfulIllustrationName = (value: string): value is ContentfulIllustrationName =>
  // @ts-expect-error That's the purpose of .includes
  contentfulIllustrationNames.includes(value)
