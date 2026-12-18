import { SearchGroupNameEnumv2, SubcategoriesResponseModelv2 } from 'api/gen'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { subcategoriesDataTest } from 'libs/subcategories/fixtures/subcategoriesResponse'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { renderHook, waitFor } from 'tests/utils'

import { useSubcategoriesQuery } from './useSubcategoriesQuery'

jest.mock('libs/network/NetInfoWrapper')

const renderSubcategoriesQuery = () =>
  renderHook(useSubcategoriesQuery, {
    wrapper: ({ children }) => reactQueryProviderHOC(children),
  })

const getSearchGroupLabel = (
  data: SubcategoriesResponseModelv2 | undefined,
  searchGroupName: SearchGroupNameEnumv2
) => data?.searchGroups.find((searchGroup) => searchGroup.name === searchGroupName)?.value

describe('useSubcategoriesQuery', () => {
  beforeEach(() => {
    setFeatureFlags()
    mockServer.getApi<SubcategoriesResponseModelv2>('/v1/subcategories/v2', subcategoriesDataTest)
  })

  it('should return search group labels from the backend', async () => {
    const { result } = renderSubcategoriesQuery()

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(
      getSearchGroupLabel(result.current.data, SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES)
    ).toBe('Musées et visites')
  })

  it('should return search group labels aligned with the Home when new thematic search FF is on', async () => {
    setFeatureFlags([RemoteStoreFeatureFlags.WIP_NEW_THEMATIC_SEARCH])
    const { result } = renderSubcategoriesQuery()

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(
      getSearchGroupLabel(result.current.data, SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES)
    ).toBe('Visites et sorties')
    expect(
      getSearchGroupLabel(result.current.data, SearchGroupNameEnumv2.ARTS_LOISIRS_CREATIFS)
    ).toBe('Cours et loisirs créatifs')
    expect(getSearchGroupLabel(result.current.data, SearchGroupNameEnumv2.LIVRES)).toBe('Livres')
  })

  it('should align placeholder labels with the Home when new thematic search FF is on', () => {
    setFeatureFlags([RemoteStoreFeatureFlags.WIP_NEW_THEMATIC_SEARCH])
    const { result } = renderSubcategoriesQuery()

    expect(result.current.isPlaceholderData).toBe(true)
    expect(
      getSearchGroupLabel(result.current.data, SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES)
    ).toBe('Visites et sorties')
  })
})
