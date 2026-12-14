import { SearchGroupNameEnumv2 } from 'api/gen'
import { DisabilitiesProperties } from 'features/accessibility/types'
import { ScreenNames } from 'features/navigation/navigators/RootNavigator/types'
import { SearchState } from 'features/search/types'

type ExtendsScreenNames<T extends ScreenNames> = T

export type SearchStackRouteName = ExtendsScreenNames<
  'SearchLanding' | 'SearchMap' | 'SearchResults' | 'ThematicSearch' | 'ThematicSearchSubcategories'
>

// Categories that can have a thematic search page.
// Which of them actually route to it at runtime is decided by useHasAThematicPageList.
export type ThematicSearchCategories = Extract<
  SearchGroupNameEnumv2,
  | SearchGroupNameEnumv2.CINEMA
  | SearchGroupNameEnumv2.LIVRES
  | SearchGroupNameEnumv2.MUSIQUE
  | SearchGroupNameEnumv2.FILMS_DOCUMENTAIRES_SERIES
  | SearchGroupNameEnumv2.CONCERTS_FESTIVALS
  | SearchGroupNameEnumv2.SPECTACLES
  | SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES
  | SearchGroupNameEnumv2.ARTS_LOISIRS_CREATIFS
>

export type SearchStackParamList = {
  SearchLanding?: Partial<SearchState & { accessibilityFilter: Partial<DisabilitiesProperties> }>
  SearchMap?: Partial<SearchState>
  SearchResults?: Partial<SearchState & { accessibilityFilter: Partial<DisabilitiesProperties> }>
  ThematicSearch?: Partial<
    SearchState & {
      offerCategories: ThematicSearchCategories[]
      accessibilityFilter: Partial<DisabilitiesProperties>
    }
  >
  ThematicSearchSubcategories?: Partial<
    SearchState & {
      offerCategories: ThematicSearchCategories[]
      accessibilityFilter: Partial<DisabilitiesProperties>
    }
  >
}
