import { useQuery } from '@tanstack/react-query'

import { api } from 'api/api'
import { useFeatureFlag } from 'libs/firebase/firestore/featureFlags/useFeatureFlag'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { QueryKeys } from 'libs/queryKeys'
import { overrideSearchGroupLabels } from 'libs/subcategories/overrideSearchGroupLabels'

import { PLACEHOLDER_DATA } from '../../libs/subcategories/placeholderData'

const STALE_TIME_SUBCATEGORIES = 5 * 60 * 1000

export const useSubcategoriesQuery = () => {
  const enableNewThematicSearch = useFeatureFlag(RemoteStoreFeatureFlags.WIP_NEW_THEMATIC_SEARCH)

  return useQuery({
    queryKey: [QueryKeys.SUBCATEGORIES],
    queryFn: () => api.getNativeV1SubcategoriesV2(),
    staleTime: STALE_TIME_SUBCATEGORIES,
    placeholderData: PLACEHOLDER_DATA,
    select: enableNewThematicSearch ? overrideSearchGroupLabels : undefined,
  })
}
