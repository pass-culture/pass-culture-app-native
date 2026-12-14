import { SearchGroupNameEnumv2 } from 'api/gen'
import { ThematicSearchCategories } from 'features/navigation/navigators/SearchStackNavigator/types'
import { env } from 'libs/environment/env'

type HomeIdByCategory = Partial<Record<ThematicSearchCategories, string>>

// Entry ids differ between Contentful environments (CONTENTFUL_ENVIRONMENT).
// A category is only routed to a Contentful-based Search N-1 when its home is configured for the
// current environment, otherwise the search results page is displayed.
const CONTENTFUL_HOME_ID_BY_CATEGORY_BY_ENVIRONMENT: Partial<Record<string, HomeIdByCategory>> = {
  master: {
    [SearchGroupNameEnumv2.SPECTACLES]: '3g0blWv0UfxJC2XQ2KSkcG',
    [SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES]: '60KiOCRejS0ge5QfALB7wH',
    [SearchGroupNameEnumv2.ARTS_LOISIRS_CREATIFS]: '2oJB7P984lwH2sFjjMCcp8',
  },
  testing: {
    [SearchGroupNameEnumv2.SPECTACLES]: '3S4UGnN2tfPIV1ANpdUYs6',
    [SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES]: '4GvvsxMbNmTHMh5gXtRMk1',
    [SearchGroupNameEnumv2.ARTS_LOISIRS_CREATIFS]: '2rz5aBkPnIKA7ckjDKYUwj',
  },
}

const getHomeIdByCategory = (): HomeIdByCategory =>
  CONTENTFUL_HOME_ID_BY_CATEGORY_BY_ENVIRONMENT[env.CONTENTFUL_ENVIRONMENT] ?? {}

export const getContentfulHomeId = (category?: SearchGroupNameEnumv2): string | undefined =>
  category ? getHomeIdByCategory()[category] : undefined

// Only thematic search categories can be configured with a Contentful home (see HomeIdByCategory)
const hasContentfulHome = (category: SearchGroupNameEnumv2): category is ThematicSearchCategories =>
  !!getContentfulHomeId(category)

export const getContentfulCategories = (): ThematicSearchCategories[] =>
  Object.values(SearchGroupNameEnumv2).filter(hasContentfulHome)

export const getCategoryByContentfulHomeId = (
  homeId?: string
): ThematicSearchCategories | undefined =>
  homeId
    ? getContentfulCategories().find((category) => getContentfulHomeId(category) === homeId)
    : undefined
