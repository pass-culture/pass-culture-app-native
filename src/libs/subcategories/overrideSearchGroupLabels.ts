import { SearchGroupNameEnumv2, SubcategoriesResponseModelv2 } from 'api/gen'

// Labels aligned with the Home. Only the displayed label changes, the enum sent to the backend stays the same.
const SEARCH_GROUP_LABEL_OVERRIDES: Partial<Record<SearchGroupNameEnumv2, string>> = {
  [SearchGroupNameEnumv2.ARTS_LOISIRS_CREATIFS]: 'Cours et loisirs créatifs',
  [SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES]: 'Visites et sorties',
}

export const overrideSearchGroupLabels = (
  data: SubcategoriesResponseModelv2
): SubcategoriesResponseModelv2 => ({
  ...data,
  searchGroups: data.searchGroups.map((searchGroup) => {
    const overriddenLabel = SEARCH_GROUP_LABEL_OVERRIDES[searchGroup.name]
    return overriddenLabel ? { ...searchGroup, value: overriddenLabel } : searchGroup
  }),
})
