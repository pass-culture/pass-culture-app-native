import React from 'react'

import { SearchGroupNameEnumv2 } from 'api/gen'
import { CategoriesListDumb } from 'features/search/components/CategoriesListDumb/CategoriesListDumb'
import { SEARCH_CATEGORIES_ANCHOR_ID } from 'features/search/constants'
import { ListCategoryButtonProps } from 'features/search/helpers/useSortedSearchCategories/useSortedSearchCategories'
import { render, screen, within } from 'tests/utils/web'

const sortedCategories: ListCategoryButtonProps = [
  SearchGroupNameEnumv2.CONCERTS_FESTIVALS,
  SearchGroupNameEnumv2.CINEMA,
].map((offerCategory) => ({
  label: offerCategory,
  navigateTo: {
    screen: 'TabNavigator',
    params: {
      screen: 'SearchStackNavigator',
      params: { screen: 'ThematicSearch', params: { offerCategories: offerCategory } },
    },
  },
  searchLandingPosition: undefined,
  fillColor: 'decorative01',
  borderColor: 'decorative01',
}))

describe('CategoriesListDumb', () => {
  it('should not display venue map block when is "web"', () => {
    render(
      <CategoriesListDumb
        sortedCategories={[]}
        shouldDisplayVenueMap={false}
        isMapWithoutPositionAndNotLocated={false}
        onPressVenueMap={jest.fn()}
      />
    )

    expect(screen.queryByText('Explorer les lieux')).not.toBeOnTheScreen()
  })

  it('should expose the categories title as a focusable quick access target', () => {
    render(
      <CategoriesListDumb
        sortedCategories={[]}
        shouldDisplayVenueMap={false}
        isMapWithoutPositionAndNotLocated={false}
        onPressVenueMap={jest.fn()}
      />
    )

    const anchor = screen.getByText('Parcours les catégories').parentElement

    expect(anchor).toHaveAttribute('id', SEARCH_CATEGORIES_ANCHOR_ID)
    expect(anchor).toHaveAttribute('tabindex', '-1')
  })

  it('should render the categories as a list', () => {
    render(
      <CategoriesListDumb
        sortedCategories={sortedCategories}
        shouldDisplayVenueMap={false}
        isMapWithoutPositionAndNotLocated={false}
        onPressVenueMap={jest.fn()}
      />
    )

    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(
      sortedCategories.length
    )
  })
})
