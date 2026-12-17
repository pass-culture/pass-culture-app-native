import React from 'react'

import { SubcategoryListModule } from 'features/home/components/modules/categories/SubcategoryListModule'
import { initialSearchState } from 'features/search/context/reducer'
import { env } from 'libs/environment/env'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { renderAsync, screen } from 'tests/utils'

const mockSearchState = initialSearchState
jest.mock('features/search/context/SearchWrapper', () => ({
  useSearch: () => ({ searchState: mockSearchState, dispatch: jest.fn() }),
}))

jest.mock('libs/firebase/analytics/analytics')

const SPECTACLES_MASTER_HOME_ID = '3g0blWv0UfxJC2XQ2KSkcG'

describe('SubcategoryListModule', () => {
  const originalContentfulEnvironment = env.CONTENTFUL_ENVIRONMENT

  beforeEach(() => {
    setFeatureFlags()
    env.CONTENTFUL_ENVIRONMENT = 'master'
  })

  afterEach(() => {
    env.CONTENTFUL_ENVIRONMENT = originalContentfulEnvironment
  })

  it('should display the title and the subcategories of the category associated to the home', async () => {
    await renderSubcategoryListModule({ homeEntryId: SPECTACLES_MASTER_HOME_ID })

    expect(await screen.findByText('Explorer les spectacles')).toBeOnTheScreen()
    expect(screen.getByText('Abonnements spectacle')).toBeOnTheScreen()
  })

  it('should not display anything outside of the search', async () => {
    await renderSubcategoryListModule({
      homeEntryId: SPECTACLES_MASTER_HOME_ID,
      trackingOrigin: 'home',
    })

    expect(screen.queryByText('Explorer les spectacles')).not.toBeOnTheScreen()
  })

  it('should not display anything when the home is not associated to a category', async () => {
    await renderSubcategoryListModule({ homeEntryId: 'unknownHomeId' })

    expect(screen.queryByText('Explorer les spectacles')).not.toBeOnTheScreen()
  })

  it('should not display anything when the feature flag of the category is activated', async () => {
    setFeatureFlags([RemoteStoreFeatureFlags.WIP_SUBCATEGORY_BLOCKS_HIDDEN_SPECTACLES])
    await renderSubcategoryListModule({ homeEntryId: SPECTACLES_MASTER_HOME_ID })

    expect(screen.queryByText('Explorer les spectacles')).not.toBeOnTheScreen()
    expect(screen.queryByText('Abonnements spectacle')).not.toBeOnTheScreen()
  })
})

const renderSubcategoryListModule = ({
  homeEntryId,
  trackingOrigin = 'search',
}: {
  homeEntryId: string
  trackingOrigin?: 'home' | 'search'
}) =>
  renderAsync(
    reactQueryProviderHOC(
      <SubcategoryListModule
        title="Explorer les spectacles"
        homeEntryId={homeEntryId}
        trackingOrigin={trackingOrigin}
      />
    )
  )
