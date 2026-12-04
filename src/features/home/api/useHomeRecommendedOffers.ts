import { useIsFocused } from '@react-navigation/native'
import { useState } from 'react'

import { PlaylistRequestBody, RecommendationApiParams, SubcategoryIdEnumv2 } from 'api/gen'
import { buildRecommendationOfferTypesList } from 'features/home/api/helpers/buildRecommendationOfferTypesList'
import { computeBeginningAndEndingDatetimes } from 'features/home/api/helpers/computeBeginningAndEndingDatetimes'
import { useHomeRecommendedIdsQuery } from 'features/home/queries/recommendation/useHomeRecommendedIdsQuery'
import { RecommendedOffersModule } from 'features/home/types'
import { useSubcategoryIdsFromSearchGroups } from 'features/search/helpers/categoriesHelpers/categoriesHelpers'
import { getCategoriesFacetFilters } from 'libs/algolia/fetchAlgolia/buildAlgoliaParameters/getCategoriesFacetFilters'
import { Position } from 'libs/location/location'
import { QueryKeys } from 'libs/queryKeys'
import { useSubcategoryLabelMapping } from 'libs/subcategories/mappings'
import { useAlgoliaSimilarOffersQuery } from 'queries/offer/useAlgoliaSimilarOffersQuery'
import { Offer } from 'shared/offer/types'

export function getRecommendationParameters(
  parameters: RecommendedOffersModule['recommendationParameters'] | undefined,
  subcategories: SubcategoryIdEnumv2[]
): PlaylistRequestBody {
  if (!parameters) return {}
  const eventDuringNextXDays = parameters.eventDuringNextXDays
    ? parameters.eventDuringNextXDays
    : undefined
  const { beginningDatetime, endingDatetime } = computeBeginningAndEndingDatetimes({
    ...parameters,
    eventDuringNextXDays,
  })

  const offertTypeValue = buildRecommendationOfferTypesList({
    bookTypes: parameters.bookTypes,
    movieGenres: parameters.movieGenres,
    musicTypes: parameters.musicTypes,
    showTypes: parameters.showTypes,
  })

  return {
    endDate: endingDatetime,
    isEvent: parameters.isEvent,
    priceMin: parameters.priceMin,
    priceMax: parameters.priceMax,
    startDate: beginningDatetime,
    subcategories,
    isDuo: parameters.isDuo,
    isRecoShuffled: parameters.isRecoShuffled,
    offerTypeList: offertTypeValue,
    isQpi: parameters.isQPI,
  }
}

type RecommendedPlaylist = { offers: Offer[]; recommendationApiParams?: RecommendationApiParams }
const emptyPlaylist: RecommendedPlaylist = { offers: [] }

export const useHomeRecommendedOffers = (
  position: Position,
  moduleId: string,
  recommendationParameters?: RecommendedOffersModule['recommendationParameters'],
  userId?: number
): RecommendedPlaylist => {
  const subcategoryLabelMapping = useSubcategoryLabelMapping()
  const isFocused = useIsFocused()

  const categoriesFromContentful = (recommendationParameters?.categories ?? []).map(
    getCategoriesFacetFilters
  )

  const subcategoriesFromContentful = (recommendationParameters?.subcategories ?? [])
    .map((subcategoryLabel) => subcategoryLabelMapping[subcategoryLabel])
    .filter((subcategory): subcategory is SubcategoryIdEnumv2 => subcategory !== undefined)

  const subcategoriesRelatedToSearchGroups =
    useSubcategoryIdsFromSearchGroups(categoriesFromContentful)

  const subcategories = Array.from(
    new Set([...subcategoriesFromContentful, ...subcategoriesRelatedToSearchGroups])
  )

  const requestParameters = getRecommendationParameters(recommendationParameters, subcategories)

  const { data, isPlaceholderData } = useHomeRecommendedIdsQuery({
    playlistRequestBody: requestParameters,
    playlistRequestQuery: {
      latitude: position?.latitude,
      longitude: position?.longitude,
      modelEndpoint: recommendationParameters?.modelEndpoint,
    },
    shouldFetch: isFocused,
    userId,
  })

  const [lastPlaylist, setLastPlaylist] = useState<{
    moduleId: string
    userId?: number
    result: RecommendedPlaylist
  }>()
  const samePlaylist = lastPlaylist?.moduleId === moduleId && lastPlaylist.userId === userId
  const ids = isPlaceholderData && !samePlaylist ? [] : (data?.playlistRecommendedOffers ?? [])
  const offers = useAlgoliaSimilarOffersQuery(ids, true, [
    QueryKeys.RECOMMENDATION_HITS,
    moduleId,
    userId,
    ids,
  ])
  if (isPlaceholderData || (ids.length > 0 && offers === undefined)) {
    return samePlaylist ? lastPlaylist.result : emptyPlaylist
  }

  const result = { offers: offers ?? emptyPlaylist.offers, recommendationApiParams: data?.params }
  if (
    !samePlaylist ||
    lastPlaylist.result.offers !== result.offers ||
    lastPlaylist.result.recommendationApiParams !== result.recommendationApiParams
  ) {
    setLastPlaylist({ moduleId, userId, result })
  }
  return result
}
