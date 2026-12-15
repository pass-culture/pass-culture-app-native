import { SearchGroupNameEnumv2 } from 'api/gen'
import {
  getCategoryByContentfulHomeId,
  getContentfulCategories,
  getContentfulHomeId,
} from 'libs/contentful/contentfulHomeIdByCategory'
import { env } from 'libs/environment/env'

describe('contentfulHomeIdByCategory', () => {
  const originalContentfulEnvironment = env.CONTENTFUL_ENVIRONMENT

  afterEach(() => {
    env.CONTENTFUL_ENVIRONMENT = originalContentfulEnvironment
  })

  it.each([
    ['master', SearchGroupNameEnumv2.SPECTACLES, '3g0blWv0UfxJC2XQ2KSkcG'],
    ['master', SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES, '60KiOCRejS0ge5QfALB7wH'],
    ['master', SearchGroupNameEnumv2.ARTS_LOISIRS_CREATIFS, '2oJB7P984lwH2sFjjMCcp8'],
    ['testing', SearchGroupNameEnumv2.SPECTACLES, '3S4UGnN2tfPIV1ANpdUYs6'],
    ['testing', SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES, '4GvvsxMbNmTHMh5gXtRMk1'],
    ['testing', SearchGroupNameEnumv2.ARTS_LOISIRS_CREATIFS, '2rz5aBkPnIKA7ckjDKYUwj'],
  ])('should return the home id of the %s environment for %s', (environment, category, homeId) => {
    env.CONTENTFUL_ENVIRONMENT = environment

    expect(getContentfulHomeId(category)).toEqual(homeId)
  })

  it('should not return a home id for a category without Contentful home', () => {
    env.CONTENTFUL_ENVIRONMENT = 'master'

    expect(getContentfulHomeId(SearchGroupNameEnumv2.CINEMA)).toBeUndefined()
  })

  it('should not return any home id for an unknown environment', () => {
    env.CONTENTFUL_ENVIRONMENT = 'unknown'

    expect(getContentfulHomeId(SearchGroupNameEnumv2.SPECTACLES)).toBeUndefined()
    expect(getContentfulCategories()).toEqual([])
  })

  it('should list the categories configured for the current environment', () => {
    env.CONTENTFUL_ENVIRONMENT = 'master'

    expect(getContentfulCategories()).toEqual([
      SearchGroupNameEnumv2.ARTS_LOISIRS_CREATIFS,
      SearchGroupNameEnumv2.MUSEES_VISITES_CULTURELLES,
      SearchGroupNameEnumv2.SPECTACLES,
    ])
  })

  it('should return the category associated to a home id of the current environment', () => {
    env.CONTENTFUL_ENVIRONMENT = 'master'

    expect(getCategoryByContentfulHomeId('3g0blWv0UfxJC2XQ2KSkcG')).toEqual(
      SearchGroupNameEnumv2.SPECTACLES
    )
  })

  it('should not return a category for a home id of another environment', () => {
    env.CONTENTFUL_ENVIRONMENT = 'master'

    expect(getCategoryByContentfulHomeId('3S4UGnN2tfPIV1ANpdUYs6')).toBeUndefined()
  })
})
