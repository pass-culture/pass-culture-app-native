import React from 'react'

import { SearchGroupNameEnumv2, SubcategoriesResponseModelv2 } from 'api/gen'
import { initialSearchState } from 'features/search/context/reducer'
import * as useFilterCountAPI from 'features/search/helpers/useFilterCount/useFilterCount'
import { SearchLanding } from 'features/search/pages/SearchLanding/SearchLanding'
import { SearchState } from 'features/search/types'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import * as useNetInfoContextDefault from 'libs/network/NetInfoWrapper'
import { subcategoriesDataTest } from 'libs/subcategories/fixtures/subcategoriesResponse'
import { mockedSuggestedVenue } from 'libs/venue/fixtures/mockedSuggestedVenues'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { act, checkAccessibilityFor, render, screen, userEvent } from 'tests/utils/web'

jest.setTimeout(20000) // to avoid exceeded timeout

jest.mock('libs/network/NetInfoWrapper')

const venue = mockedSuggestedVenue

const mockSearchState: SearchState = {
  ...initialSearchState,
  offerCategories: [SearchGroupNameEnumv2.CINEMA],
  venue,
}

let mockIsFocusOnSuggestions = false
jest.mock('features/search/context/SearchWrapper', () => ({
  useSearch: () => ({
    searchState: mockSearchState,
    dispatch: jest.fn(),
    isFocusOnSuggestions: mockIsFocusOnSuggestions,
    showSuggestions: jest.fn(),
    hideSuggestions: () => {
      mockIsFocusOnSuggestions = false
    },
  }),
}))

jest.mock('features/auth/context/AuthContext')

const mockUseNetInfoContext = jest.spyOn(useNetInfoContextDefault, 'useNetInfoContext') as jest.Mock

jest.mock('react-instantsearch-core', () => ({
  ...jest.requireActual('react-instantsearch-core'),
  useSearchBox: () => ({
    query: '',
    refine: jest.fn,
  }),
  useInfiniteHits: () => ({
    hits: [
      {
        objectID: '1',
        offer: { name: 'Test1', searchGroupName: 'MUSIQUE' },
        query: 'Test1',
        _highlightResult: { query: { value: 'Test1' } },
        _geoloc: {},
      },
      {
        objectID: '2',
        offer: { name: 'Test2', searchGroupName: 'MUSIQUE' },
        query: 'Test2',
        _highlightResult: { query: { value: 'Test2' } },
        _geoloc: {},
      },
    ],
  }),
}))

jest.spyOn(useFilterCountAPI, 'useFilterCount').mockReturnValue(3)
jest.mock('algoliasearch')

jest.mock('uuid', () => ({
  v1: jest.fn(),
  v4: jest.fn(),
}))

jest.mock('libs/firebase/analytics/analytics')

jest.mock('ui/theme/customFocusOutline/customFocusOutline')

describe('<SearchLanding />', () => {
  describe('Accessibility', () => {
    beforeEach(() => {
      mockIsFocusOnSuggestions = false
      mockUseNetInfoContext.mockReturnValue({ isConnected: true })
      mockServer.getApi<SubcategoriesResponseModelv2>('/v1/subcategories/v2', subcategoriesDataTest)
      setFeatureFlags()
    })

    it('should not have basic accessibility issues', async () => {
      mockUseNetInfoContext.mockReturnValueOnce({ isConnected: true })

      const { container } = await renderSearchLanding()

      await screen.findByText('Rechercher')

      const results = await checkAccessibilityFor(container)

      expect(results).toHaveNoViolations()
    })

    it('should not have basic accessibility issues when offline', async () => {
      mockUseNetInfoContext.mockReturnValueOnce({ isConnected: false })

      const { container } = await renderSearchLanding()

      await screen.findByText('Rechercher')

      const results = await checkAccessibilityFor(container)

      expect(results).toHaveNoViolations()
    })

    it('should focus the "Parcours les catégories" block when leaving the suggestions with "Revenir en arrière"', async () => {
      mockIsFocusOnSuggestions = true
      const { rerender } = await renderSearchLanding()

      await userEvent.click(await screen.findByRole('button', { name: 'Revenir en arrière' }))
      rerender(reactQueryProviderHOC(<SearchLanding />))

      const categoriesBlock = (await screen.findByText('Parcours les catégories')).parentElement

      expect(categoriesBlock).toHaveFocus()
    })

    it('should focus the categories of its own screen when another landing stays mounted below', async () => {
      mockIsFocusOnSuggestions = true
      const stackedLandings = (
        <React.Fragment>
          <SearchLanding />
          <SearchLanding />
        </React.Fragment>
      )
      const { rerender } = await act(async () => render(reactQueryProviderHOC(stackedLandings)))

      const backButtons = await screen.findAllByRole('button', { name: 'Revenir en arrière' })
      await userEvent.click(backButtons[1] as HTMLElement)
      rerender(reactQueryProviderHOC(stackedLandings))

      const categoriesBlocks = await screen.findAllByText('Parcours les catégories')

      expect(categoriesBlocks[1]?.parentElement).toHaveFocus()
    })
  })
})

const renderSearchLanding = async () =>
  act(async () => {
    return render(reactQueryProviderHOC(<SearchLanding />))
  })
