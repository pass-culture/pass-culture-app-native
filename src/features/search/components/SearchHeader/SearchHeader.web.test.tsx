import userEvent from '@testing-library/user-event'
import React from 'react'

import { initialSearchState } from 'features/search/context/reducer'
import { ISearchContext } from 'features/search/context/SearchWrapper'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { remoteConfigResponseFixture } from 'libs/firebase/remoteConfig/fixtures/remoteConfigResponse.fixture'
import * as useRemoteConfigQuery from 'libs/firebase/remoteConfig/queries/useRemoteConfigQuery'
import { LocationMode } from 'libs/location/types'
import { act, render, screen, waitFor } from 'tests/utils/web'

import { SearchHeader } from './SearchHeader'

jest.mock('react-instantsearch-core', () => ({
  useSearchBox: () => ({
    query: '',
    refine: jest.fn,
  }),
  useInfiniteHits: () => ({
    hits: [],
  }),
}))

const mockDispatch = jest.fn()
const mockShowSuggestions = jest.fn()
const mockHideSuggestions = jest.fn()
const mockIsFocusOnSuggestions = false

const initialMockUseSearch = {
  searchState: initialSearchState,
  dispatch: mockDispatch,
  showSuggestions: mockShowSuggestions,
  hideSuggestions: mockHideSuggestions,
  isFocusOnSuggestions: mockIsFocusOnSuggestions,
}
const mockUseSearch: jest.Mock<Partial<ISearchContext>> = jest.fn(() => initialMockUseSearch)
jest.mock('features/search/context/SearchWrapper', () => ({
  useSearch: () => mockUseSearch(),
}))

jest.mock('libs/firebase/analytics/analytics')

jest
  .spyOn(useRemoteConfigQuery, 'useRemoteConfigQuery')
  .mockReturnValue(remoteConfigResponseFixture)

describe('SearchHeader component', () => {
  beforeEach(() => {
    setFeatureFlags()
    mockUseSearch.mockReturnValue(initialMockUseSearch)
  })

  it('should focus on location widget button', async () => {
    render(
      <SearchHeader
        addSearchHistory={jest.fn()}
        searchInHistory={jest.fn()}
        shouldDisplaySubtitle
      />
    )

    const locationFilterButton = await screen.findByTestId(
      'France entière - Ouvrir la modale de localisation'
    )

    await act(async () => {
      locationFilterButton.focus()
    })

    expect(locationFilterButton).toHaveFocus()
  })

  it('should reset search state on go back except for location filter', async () => {
    const locationFilter = { locationType: LocationMode.AROUND_ME, aroundRadius: 15 } as const

    const initialSearchStateWithLocation = {
      ...initialSearchState,
      locationFilter,
    }

    const modifiedSearchState = {
      ...initialSearchStateWithLocation,
    }

    mockUseSearch.mockReturnValueOnce({
      ...initialMockUseSearch,
      searchState: { ...modifiedSearchState, minPrice: 10, maxPrice: 300 },
    })

    render(<SearchHeader addSearchHistory={jest.fn()} searchInHistory={jest.fn()} withArrow />)
    await userEvent.click(screen.getByLabelText('Revenir en arrière'))

    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'SET_STATE',
        payload: initialSearchStateWithLocation,
      })
    })
  })

  it('should not render a quick access link by default', async () => {
    render(<SearchHeader addSearchHistory={jest.fn()} searchInHistory={jest.fn()} />)
    await screen.findByTestId('searchInput')

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('should render a quick access link reachable before the search input', async () => {
    render(
      <SearchHeader
        addSearchHistory={jest.fn()}
        searchInHistory={jest.fn()}
        quickAccess={{ targetId: 'search-categories', title: 'Aller aux catégories' }}
      />
    )

    const quickAccessLink = await screen.findByRole('link', { name: 'Aller aux catégories' })
    const searchInput = screen.getByTestId('searchInput')
    const isSearchInputAfterQuickAccessLink = Boolean(
      quickAccessLink.compareDocumentPosition(searchInput) & Node.DOCUMENT_POSITION_FOLLOWING
    )

    expect(quickAccessLink).toHaveAttribute('href', '#search-categories')
    expect(isSearchInputAfterQuickAccessLink).toBe(true)
  })

  describe('when being focus on suggestion', () => {
    beforeEach(() => {
      mockUseSearch.mockReturnValue({
        ...initialMockUseSearch,
        searchState: { ...initialSearchState, query: 'la fnac' },
        isFocusOnSuggestions: true,
      })
    })

    it('should not render a button to focus on suggestion', async () => {
      render(
        <SearchHeader
          addSearchHistory={jest.fn()}
          searchInHistory={jest.fn()}
          shouldDisplaySubtitle
        />
      )
      await act(async () => {})

      await waitFor(() => {
        expect(screen.queryByText('Recherche par mots-clés')).not.toBeInTheDocument()
      })
    })

    it('should keep the page title as a level 1 heading', async () => {
      render(
        <SearchHeader
          addSearchHistory={jest.fn()}
          searchInHistory={jest.fn()}
          title="Cinéma"
          shouldDisplayHeader={false}
        />
      )

      const heading = await screen.findByRole('heading', {
        level: 1,
        name: 'Rechercher dans le catalogue pour "Cinéma"',
      })

      expect(heading.tagName).toBe('H1')
    })

    it('should keep the default page title as a level 1 heading', async () => {
      render(
        <SearchHeader
          addSearchHistory={jest.fn()}
          searchInHistory={jest.fn()}
          shouldDisplayHeader={false}
        />
      )

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Rechercher dans le catalogue' })
      ).toBeInTheDocument()
    })

    it('should keep rendering the quick access link', async () => {
      render(
        <SearchHeader
          addSearchHistory={jest.fn()}
          searchInHistory={jest.fn()}
          quickAccess={{ targetId: 'search-categories', title: 'Aller aux catégories' }}
        />
      )

      expect(await screen.findByRole('link', { name: 'Aller aux catégories' })).toBeInTheDocument()
    })

    it('should hide the suggestions when activating the quick access link, to mount its target', async () => {
      render(
        <SearchHeader
          addSearchHistory={jest.fn()}
          searchInHistory={jest.fn()}
          quickAccess={{ targetId: 'search-categories', title: 'Aller aux catégories' }}
        />
      )

      await userEvent.click(await screen.findByRole('link', { name: 'Aller aux catégories' }))

      expect(mockHideSuggestions).toHaveBeenCalledTimes(1)
    })
  })
})
