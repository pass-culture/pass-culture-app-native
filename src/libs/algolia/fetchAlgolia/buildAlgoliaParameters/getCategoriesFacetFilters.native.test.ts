import { SearchGroupNameEnumv2 } from 'api/gen'
import {
  getCategoriesFacetFilters,
  getContentfulLabelFromSearchGroup,
} from 'libs/algolia/fetchAlgolia/buildAlgoliaParameters/getCategoriesFacetFilters'

describe('getCategoriesFacetFilters', () => {
  it('should return the search group when category label is in Contentful labels', () => {
    const value = getCategoriesFacetFilters('Concerts et festivals')

    expect(value).toEqual(SearchGroupNameEnumv2.CONCERTS_FESTIVALS)
  })
})

describe('getContentfulLabelFromSearchGroup', () => {
  it('should return the Contentful label of a search group whose displayed label is renamed', () => {
    const value = getContentfulLabelFromSearchGroup(
      SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES
    )

    expect(value).toEqual('Musées et visites')
  })

  it('should return undefined when no search group is selected', () => {
    expect(getContentfulLabelFromSearchGroup(SearchGroupNameEnumv2.NONE)).toBeUndefined()
  })
})
