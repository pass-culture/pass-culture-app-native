import mockdate from 'mockdate'

import { api } from 'api/api'
import { SubcategoryIdEnumv2 } from 'api/gen'
import {
  getRecommendationParameters,
  useHomeRecommendedOffers,
} from 'features/home/api/useHomeRecommendedOffers'
import { RecommendedOffersModule, RecommendedOffersParameters } from 'features/home/types'
import { useSubcategoryIdsFromSearchGroups } from 'features/search/helpers/categoriesHelpers/categoriesHelpers'
import { getCategoriesFacetFilters } from 'libs/algolia/fetchAlgolia/buildAlgoliaParameters/getCategoriesFacetFilters'
import * as algolia from 'libs/algolia/fetchAlgolia/fetchOffersByIds'
import { mockedAlgoliaResponse } from 'libs/algolia/fixtures/algoliaFixtures'
import { useSubcategoryLabelMapping } from 'libs/subcategories/mappings'
import { Offer } from 'shared/offer/types'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, renderHook, waitFor } from 'tests/utils'

const position = {
  latitude: 6,
  longitude: 22,
}
const mockModuleId = 'abcd'
mockdate.set(new Date('2022-11-25T00:00+00:00'))

jest.mock('queries/subcategories/useSubcategoriesQuery')
jest.mock('features/auth/context/AuthContext')
jest.mock('libs/firebase/analytics/analytics')
jest.mock('queries/settings/useSettings', () => ({ useObjectStorageUrl: () => ({}) }))

describe('useHomeRecommendedOffers', () => {
  const [firstHit, nextHit] = mockedAlgoliaResponse.hits
  const initialProps = { position, moduleId: mockModuleId, userId: 1 }

  const renderPlaylist = async () => {
    jest
      .spyOn(api, 'postNativeV1RecommendationPlaylist')
      .mockResolvedValueOnce({
        playlistRecommendedOffers: [firstHit.objectID],
        params: { callId: 'first' },
      })
      .mockResolvedValueOnce({
        playlistRecommendedOffers: [nextHit.objectID],
        params: { callId: 'next' },
      })
    const nextHits = Promise.withResolvers<Offer[]>()
    const fetchHits = jest
      .spyOn(algolia, 'fetchOffersByIds')
      .mockResolvedValueOnce([firstHit])
      .mockReturnValueOnce(nextHits.promise)
    const { result, rerender } = renderHook(
      (props: typeof initialProps) =>
        useHomeRecommendedOffers(props.position, props.moduleId, undefined, props.userId),
      { initialProps, wrapper: ({ children }) => reactQueryProviderHOC(children) }
    )
    await waitFor(() =>
      expect(result.current.offers.map((offer) => offer.objectID)).toEqual([firstHit.objectID])
    )
    return { result, rerender, fetchHits, nextHits }
  }

  it.each([
    ['new offers', [nextHit]],
    ['no offers', []],
  ] as const)(
    'should keep the displayed playlist and its params until Algolia returns %s',
    async (_, hits) => {
      const { result, rerender, fetchHits, nextHits } = await renderPlaylist()
      const firstPlaylist = result.current

      expect(firstPlaylist.recommendationApiParams?.callId).toBe('first')

      rerender({ ...initialProps, position: { ...position, latitude: 7 } })
      await waitFor(() =>
        expect(fetchHits).toHaveBeenCalledWith({
          objectIds: [nextHit.objectID],
          isUserUnderage: false,
        })
      )

      expect(result.current).toEqual(firstPlaylist)

      await act(async () => nextHits.resolve([...hits]))
      await waitFor(() => expect(result.current.recommendationApiParams?.callId).toBe('next'))

      expect(result.current.offers.map((offer) => offer.objectID)).toEqual(
        hits.map((hit) => hit.objectID)
      )
    }
  )

  it.each([
    ['user', { userId: 2 }],
    ['module', { moduleId: 'another-module' }],
  ] as const)('should clear the previous playlist when the %s changes', async (_, change) => {
    const { result, rerender, fetchHits, nextHits } = await renderPlaylist()

    rerender({ ...initialProps, ...change, position: { ...position, latitude: 7 } })

    expect(result.current.offers).toEqual([])

    await waitFor(() =>
      expect(fetchHits).toHaveBeenCalledWith({
        objectIds: [nextHit.objectID],
        isUserUnderage: false,
      })
    )

    expect(result.current.offers).toEqual([])
    expect(result.current.recommendationApiParams).toBeUndefined()

    await act(async () => nextHits.resolve([nextHit]))
  })
})

describe('getRecommendationParameters', () => {
  const {
    result: { current: subcategoryLabelMapping },
  } = renderHook(useSubcategoryLabelMapping)

  it('should return empty parameters when no parameters are provided', () => {
    const result = getRecommendationParameters(undefined, [])

    expect(result).toEqual({})
  })

  it('should return parameters with mapped categories when parameters are provided', () => {
    const parameters: RecommendedOffersModule['recommendationParameters'] = {
      categories: ['Cinéma'],
      isEvent: true,
      isDuo: true,
      priceMax: 10,
      endingDatetime: '2022-05-08T00:00+00:00',
      beginningDatetime: '2022-09-08T00:00+00:00',
      subcategories: ['Achat instrument'],
      bookTypes: ['Carrière/Concours', 'Scolaire & Parascolaire', 'Gestion/entreprise'],
      movieGenres: ['ACTION', 'SPY'],
      musicTypes: ['Pop'],
      showTypes: ['Danse'],
    }

    const categories = (parameters?.categories ?? []).map(getCategoriesFacetFilters)
    const subcategories = (parameters?.subcategories ?? [])
      .map((subcategoryLabel) => subcategoryLabelMapping[subcategoryLabel])
      .filter((subcategory): subcategory is SubcategoryIdEnumv2 => subcategory !== undefined)
    const subcategoryIds = useSubcategoryIdsFromSearchGroups(categories)
    const recommendationParameters = getRecommendationParameters(parameters, [
      ...subcategories,
      ...subcategoryIds,
    ])

    expect(recommendationParameters).toEqual({
      endDate: '2022-05-08T00:00+00:00',
      startDate: '2022-09-08T00:00+00:00',
      priceMax: 10,
      isEvent: true,
      isDuo: true,
      subcategories: [
        'ACHAT_INSTRUMENT',
        'CARTE_CINE_ILLIMITE',
        'CARTE_CINE_MULTISEANCES',
        'CINE_PLEIN_AIR',
        'CINE_VENTE_DISTANCE',
        'EVENEMENT_CINE',
        'FESTIVAL_CINE',
        'SEANCE_CINE',
      ],
      offerTypeList: [
        { key: 'BOOK', value: 'Carrière/Concours' },
        { key: 'BOOK', value: 'Scolaire & Parascolaire' },
        { key: 'BOOK', value: 'Gestion/entreprise' },
        { key: 'MOVIE', value: 'ACTION' },
        { key: 'MOVIE', value: 'SPY' },
        { key: 'MUSIC', value: 'Pop' },
        { key: 'SHOW', value: 'Danse' },
      ],
    })
  })

  it('should return parameters with isRecoShuffled when provided', () => {
    const parameters: RecommendedOffersParameters = {
      categories: ['Cinéma'],
      isRecoShuffled: true,
    }
    const categories = (parameters?.categories ?? []).map(getCategoriesFacetFilters)
    const subcategories = (parameters?.subcategories ?? [])
      .map((subcategoryLabel) => subcategoryLabelMapping[subcategoryLabel])
      .filter((subcategory): subcategory is SubcategoryIdEnumv2 => subcategory !== undefined)
    const subcategoryIds = useSubcategoryIdsFromSearchGroups(categories)
    const recommendationParameters = getRecommendationParameters(parameters, [
      ...subcategories,
      ...subcategoryIds,
    ])

    expect(recommendationParameters).toEqual({
      isRecoShuffled: true,
      offerTypeList: [],
      subcategories: [
        'CARTE_CINE_ILLIMITE',
        'CARTE_CINE_MULTISEANCES',
        'CINE_PLEIN_AIR',
        'CINE_VENTE_DISTANCE',
        'EVENEMENT_CINE',
        'FESTIVAL_CINE',
        'SEANCE_CINE',
      ],
    })
  })

  it('should return parameters with isQPI when provided', () => {
    const parameters: RecommendedOffersParameters = {
      categories: ['Cinéma'],
      isQPI: true,
    }
    const categories = (parameters?.categories ?? []).map(getCategoriesFacetFilters)
    const subcategories = (parameters?.subcategories ?? [])
      .map((subcategoryLabel) => subcategoryLabelMapping[subcategoryLabel])
      .filter((subcategory): subcategory is SubcategoryIdEnumv2 => subcategory !== undefined)
    const subcategoryIds = useSubcategoryIdsFromSearchGroups(categories)
    const recommendationParameters = getRecommendationParameters(parameters, [
      ...subcategories,
      ...subcategoryIds,
    ])

    expect(recommendationParameters).toEqual({
      isQpi: true,
      offerTypeList: [],
      subcategories: [
        'CARTE_CINE_ILLIMITE',
        'CARTE_CINE_MULTISEANCES',
        'CINE_PLEIN_AIR',
        'CINE_VENTE_DISTANCE',
        'EVENEMENT_CINE',
        'FESTIVAL_CINE',
        'SEANCE_CINE',
      ],
    })
  })
})
