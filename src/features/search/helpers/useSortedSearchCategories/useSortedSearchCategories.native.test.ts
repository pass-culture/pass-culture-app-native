import { initialSearchState } from 'features/search/context/reducer'
import { env } from 'libs/environment/env'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { renderHook } from 'tests/utils'

import {
  categoriesSortPredicate,
  MappingOutput,
  useSortedSearchCategories,
} from './useSortedSearchCategories'

jest.mock('queries/subcategories/useSubcategoriesQuery')

const mockUseSearch = jest.fn(() => ({
  searchState: initialSearchState,
  dispatch: jest.fn(),
}))
jest.mock('features/search/context/SearchWrapper', () => ({
  useSearch: () => mockUseSearch(),
}))

describe('useSortedSearchCategories', () => {
  beforeEach(() => {
    setFeatureFlags()
  })

  it('should return all categories', () => {
    const { result } = renderHook(useSortedSearchCategories)

    expect(result.current).toHaveLength(13)
  })

  it("should format category's label", () => {
    const { result } = renderHook(useSortedSearchCategories)

    expect(result.current[0]?.label).toEqual('Concerts et festivals')
  })

  it('should expose remote illustration URLs when new category blocks FF is activated', () => {
    setFeatureFlags([RemoteStoreFeatureFlags.WIP_NEW_CATEGORY_BLOCKS])

    const { result } = renderHook(useSortedSearchCategories)
    const booksCategory = result.current.find((category) => category.label === 'Livres')

    expect(booksCategory?.illustrationUrl).toEqual(`${env.ILLUSTRATIONS_BASE_URL}/book%403x.png`)
  })

  it('should sort search group names by the key position', () => {
    const { result } = renderHook(useSortedSearchCategories)

    const actualCategoriesLabels = result.current.map((category) => category.label)

    expect(actualCategoriesLabels).toEqual([
      'Concerts et festivals',
      'Cinéma',
      'Films, séries et documentaires',
      'Livres',
      'Musique',
      'Arts et loisirs créatifs',
      'Spectacles',
      'Musées et visites',
      'Jeux et jeux vidéos',
      'Médias et presse',
      'Cartes jeunes',
      'Conférences et rencontres',
      'Évènements en ligne',
    ])
  })

  describe('Category does not have ThematicSearch', () => {
    it('should navigate to search results with search param when a category is selected', async () => {
      const { result } = renderHook(useSortedSearchCategories)

      expect(result.current[0]?.navigateTo.params).toEqual({
        params: {
          params: {
            isFullyDigitalOffersCategory: false,
            offerCategories: ['CONCERTS_FESTIVALS'],
            searchId: 'testUuidV4',
          },
          screen: 'SearchResults',
        },
        screen: 'SearchStackNavigator',
      })
    })

    it('should navigate to search results with isFullyDigitalOffersCategory param when category selected is only online platform', async () => {
      const { result } = renderHook(useSortedSearchCategories)

      expect(result.current[12]?.navigateTo.params).toEqual({
        params: {
          params: {
            isFullyDigitalOffersCategory: true,
            offerCategories: ['EVENEMENTS_EN_LIGNE'],
            searchId: 'testUuidV4',
          },
          screen: 'SearchResults',
        },
        screen: 'SearchStackNavigator',
      })
    })
  })

  describe('Category has a ThematicSearch', () => {
    const originalContentfulEnvironment = env.CONTENTFUL_ENVIRONMENT

    afterEach(() => {
      env.CONTENTFUL_ENVIRONMENT = originalContentfulEnvironment
    })

    it('should navigate to SearchResults when the Contentful home is not configured for the environment', () => {
      env.CONTENTFUL_ENVIRONMENT = 'unknown'
      setFeatureFlags([RemoteStoreFeatureFlags.WIP_NEW_THEMATIC_SEARCH])
      const { result } = renderHook(useSortedSearchCategories)
      const category = result.current.find((item) => item.label === 'Musées et visites')

      expect(category?.navigateTo.params).toEqual(
        expect.objectContaining({
          params: expect.objectContaining({ screen: 'SearchResults' }),
        })
      )
    })

    it.each(['Spectacles', 'Musées et visites', 'Arts et loisirs créatifs'])(
      'should navigate to ThematicSearch for %s',
      (label) => {
        env.CONTENTFUL_ENVIRONMENT = 'master'
        setFeatureFlags([RemoteStoreFeatureFlags.WIP_NEW_THEMATIC_SEARCH])
        const { result } = renderHook(useSortedSearchCategories)
        const category = result.current.find((item) => item.label === label)

        expect(category?.navigateTo.params).toEqual(
          expect.objectContaining({
            params: expect.objectContaining({ screen: 'ThematicSearch' }),
          })
        )
      }
    )

    it.each(['Spectacles', 'Musées et visites', 'Arts et loisirs créatifs'])(
      'should navigate to SearchResults for %s when the new thematic search FF is off',
      (label) => {
        env.CONTENTFUL_ENVIRONMENT = 'master'
        setFeatureFlags()
        const { result } = renderHook(useSortedSearchCategories)
        const category = result.current.find((item) => item.label === label)

        expect(category?.navigateTo.params).toEqual(
          expect.objectContaining({
            params: expect.objectContaining({ screen: 'SearchResults' }),
          })
        )
      }
    )

    it('should navigate to ThematicSearch when FF on', () => {
      setFeatureFlags([RemoteStoreFeatureFlags.WIP_THEMATIC_SEARCH_CONCERTS_AND_FESTIVALS])
      const { result } = renderHook(useSortedSearchCategories)

      expect(result.current[0]?.navigateTo.params).toEqual({
        params: {
          params: {
            isFullyDigitalOffersCategory: false,
            offerCategories: ['CONCERTS_FESTIVALS'],
            searchId: 'testUuidV4',
          },
          screen: 'ThematicSearch',
        },
        screen: 'SearchStackNavigator',
      })
    })

    it('should navigate to SearchResult when FF off', () => {
      setFeatureFlags()
      const { result } = renderHook(useSortedSearchCategories)

      expect(result.current[0]?.navigateTo.params).toEqual({
        params: {
          params: {
            isFullyDigitalOffersCategory: false,
            offerCategories: ['CONCERTS_FESTIVALS'],
            searchId: 'testUuidV4',
          },
          screen: 'SearchResults',
        },
        screen: 'SearchStackNavigator',
      })
    })
  })
})

describe('categoriesSortPredicate', () => {
  it('should sort when example is simple', () => {
    const itemA = { searchLandingPosition: 2, label: 'Example 1' } as MappingOutput
    const itemB = { searchLandingPosition: 1, label: 'Example 2' } as MappingOutput

    expect(categoriesSortPredicate(itemA, itemB)).toEqual(1)
    expect(categoriesSortPredicate(itemB, itemA)).toEqual(-1)
  })

  it('should sort when undefined', () => {
    const itemA = { searchLandingPosition: undefined, label: 'Example 1' } as MappingOutput
    const itemB = { searchLandingPosition: 1, label: 'Example 2' } as MappingOutput

    expect(categoriesSortPredicate(itemA, itemB)).toEqual(-1)
    expect(categoriesSortPredicate(itemB, itemA)).toEqual(1)
  })
})
