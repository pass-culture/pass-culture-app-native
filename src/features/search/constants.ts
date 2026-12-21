import { ViewabilityConfig } from 'react-native'

import { Activity, SearchGroupNameEnumv2 } from 'api/gen'
import { ThematicSearchCategories } from 'features/navigation/navigators/SearchStackNavigator/types'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'

// An item of a search list is considered as viewed only when it is fully visible
export const SEARCH_LIST_VIEWABILITY_CONFIG = {
  itemVisiblePercentThreshold: 100,
  minimumViewTime: 300,
} satisfies ViewabilityConfig

export const HISTORY_KEY = 'search_history'
export const MAX_HISTORY_RESULTS = 20
export const MIN_HISTORY_RESULTS = 2
export const DEFAULT_RADIUS = 50
export const ALL_CATEGORIES_LABEL = 'Toutes les catégories'
export const SEARCH_CATEGORIES_ANCHOR_ID = 'search-categories'
export const SEARCH_SUBCATEGORIES_ANCHOR_ID = 'search-subcategories'

export const HIDE_SUBCATEGORY_BLOCK_FEATURE_FLAGS: Record<
  ThematicSearchCategories,
  RemoteStoreFeatureFlags
> = {
  [SearchGroupNameEnumv2.CINEMA]: RemoteStoreFeatureFlags.WIP_SUBCATEGORY_BLOCKS_HIDDEN_CINEMA,
  [SearchGroupNameEnumv2.LIVRES]: RemoteStoreFeatureFlags.WIP_SUBCATEGORY_BLOCKS_HIDDEN_LIVRES,
  [SearchGroupNameEnumv2.MUSIQUE]: RemoteStoreFeatureFlags.WIP_SUBCATEGORY_BLOCKS_HIDDEN_MUSIQUE,
  [SearchGroupNameEnumv2.FILMS_DOCUMENTAIRES_SERIES]:
    RemoteStoreFeatureFlags.WIP_SUBCATEGORY_BLOCKS_HIDDEN_FILMS,
  [SearchGroupNameEnumv2.CONCERTS_FESTIVALS]:
    RemoteStoreFeatureFlags.WIP_SUBCATEGORY_BLOCKS_HIDDEN_CONCERTS,
  [SearchGroupNameEnumv2.SPECTACLES]:
    RemoteStoreFeatureFlags.WIP_SUBCATEGORY_BLOCKS_HIDDEN_SPECTACLES,
  [SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES]:
    RemoteStoreFeatureFlags.WIP_SUBCATEGORY_BLOCKS_HIDDEN_MUSEES,
  [SearchGroupNameEnumv2.ARTS_LOISIRS_CREATIFS]:
    RemoteStoreFeatureFlags.WIP_SUBCATEGORY_BLOCKS_HIDDEN_ARTS,
}

export const ACTIVITIES_BY_SEARCH_GROUP: Partial<Record<SearchGroupNameEnumv2, Activity[]>> = {
  [SearchGroupNameEnumv2.LIVRES]: [
    Activity.BOOKSTORE,
    Activity.DISTRIBUTION_STORE,
    Activity.LIBRARY,
  ],
  [SearchGroupNameEnumv2.CINEMA]: [Activity.CINEMA],
  [SearchGroupNameEnumv2.FILMS_DOCUMENTAIRES_SERIES]: [Activity.DISTRIBUTION_STORE],
  [SearchGroupNameEnumv2.MUSIQUE]: [
    Activity.RECORD_STORE,
    Activity.DISTRIBUTION_STORE,
    Activity.PERFORMANCE_HALL,
    Activity.FESTIVAL,
  ],
  [SearchGroupNameEnumv2.CONCERTS_FESTIVALS]: [Activity.FESTIVAL, Activity.PERFORMANCE_HALL],
}

export const TOP_ARTISTS_PLAYLIST_SEARCH_GROUP = [
  SearchGroupNameEnumv2.CINEMA,
  SearchGroupNameEnumv2.LIVRES,
  SearchGroupNameEnumv2.MUSIQUE,
]
