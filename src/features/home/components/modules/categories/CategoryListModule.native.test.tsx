import React from 'react'

import { navigate } from '__mocks__/@react-navigation/native'
import { CategoryListModule } from 'features/home/components/modules/categories/CategoryListModule'
import { categoryBlockList } from 'features/home/fixtures/categoryBlockList.fixture'
import { analytics } from 'libs/analytics/provider'
import { ContentTypes } from 'libs/contentful/types'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { RemoteStoreFeatureFlags } from 'libs/firebase/firestore/types'
import {
  CategoryButtonIllustrationName,
  categoryButtonIllustrationSources,
} from 'shared/illustrations/categoryButtonIllustrations'
import { render, screen, userEvent } from 'tests/utils'

jest.mock('libs/firebase/analytics/analytics')

const user = userEvent.setup()
jest.useFakeTimers()

describe('CategoryListModule', () => {
  beforeAll(() => setFeatureFlags())

  it('should call analytics when the module is displayed', () => {
    render(
      <CategoryListModule
        id="123"
        title="module"
        categoryBlockList={categoryBlockList}
        index={1}
        homeEntryId="homeEntryId"
      />
    )

    expect(analytics.logModuleDisplayedOnHomepage).toHaveBeenNthCalledWith(1, {
      moduleId: '123',
      moduleType: ContentTypes.CATEGORY_LIST,
      index: 1,
      homeEntryId: 'homeEntryId',
    })
  })

  it('should call analytics when a categoryBlock is clicked', async () => {
    render(
      <CategoryListModule
        id="123"
        title="module"
        categoryBlockList={categoryBlockList}
        index={1}
        homeEntryId="homeEntryId"
      />
    )

    const bloc = screen.getByText('Toto au cinéma'.toUpperCase())

    await user.press(bloc)

    expect(analytics.logCategoryBlockClicked).toHaveBeenCalledWith({
      moduleId: '2',
      moduleListID: '123',
      entryId: 'homeEntryId',
      from: 'home',
      toEntryId: '6DCThxvbPFKAo04SVRZtwY',
    })
  })

  it('should include the search origin when a categoryBlock is clicked from search', async () => {
    render(
      <CategoryListModule
        id="123"
        title="module"
        categoryBlockList={categoryBlockList}
        index={1}
        homeEntryId="homeEntryId"
        trackingOrigin="search"
      />
    )

    await user.press(screen.getByText('Toto au cinéma'.toUpperCase()))

    expect(analytics.logCategoryBlockClicked).toHaveBeenCalledWith({
      moduleId: '2',
      moduleListID: '123',
      entryId: 'homeEntryId',
      toEntryId: '6DCThxvbPFKAo04SVRZtwY',
      from: 'search',
    })
  })

  it('should navigate to thematic home when a categoryBlock is clicked', async () => {
    render(
      <CategoryListModule
        id="123"
        title="module"
        categoryBlockList={categoryBlockList}
        index={1}
        homeEntryId="6DCThxvbPFKAo04SVRZtwY"
      />
    )

    const bloc = screen.getByText('Toto au cinéma'.toUpperCase())

    await user.press(bloc)

    expect(navigate).toHaveBeenCalledWith('ThematicHome', {
      homeId: '6DCThxvbPFKAo04SVRZtwY',
      from: 'category_block',
      moduleId: '2',
      moduleListId: '123',
    })
  })

  it('should NOT display circle nav buttons when feature is disabled', () => {
    render(
      <CategoryListModule
        id="123"
        title="module"
        categoryBlockList={categoryBlockList}
        index={1}
        homeEntryId="6DCThxvbPFKAo04SVRZtwY"
      />
    )

    expect(screen.queryByText('Ce week-end')).not.toBeOnTheScreen()
  })

  it('should not display new category button when wipNewCategoryBlocksHome FF deactivated', () => {
    render(
      <CategoryListModule
        id="123"
        title="module"
        categoryBlockList={categoryBlockList}
        index={1}
        homeEntryId="6DCThxvbPFKAo04SVRZtwY"
      />
    )

    expect(screen.queryByTestId('categoryIllustration')).not.toBeOnTheScreen()
  })

  it('should display new category button when wipNewCategoryBlocksHome FF activated', () => {
    setFeatureFlags([RemoteStoreFeatureFlags.WIP_NEW_CATEGORY_BLOCKS_HOME])

    render(
      <CategoryListModule
        id="123"
        title="module"
        categoryBlockList={categoryBlockList}
        index={1}
        homeEntryId="6DCThxvbPFKAo04SVRZtwY"
      />
    )

    expect(screen.getByTestId('categoryIllustration')).toBeOnTheScreen()
  })

  describe('when bundled illustrations are enabled', () => {
    beforeEach(() => {
      setFeatureFlags([
        RemoteStoreFeatureFlags.WIP_NEW_CATEGORY_BLOCKS_HOME,
        RemoteStoreFeatureFlags.WIP_BUNDLED_ILLUSTRATIONS,
      ])
    })

    afterAll(() => setFeatureFlags())

    it('should display the bundled category illustration', () => {
      render(
        <CategoryListModule
          id="123"
          title="module"
          categoryBlockList={categoryBlockList}
          index={1}
          homeEntryId="6DCThxvbPFKAo04SVRZtwY"
        />
      )

      expect(screen.getByTestId('categoryIllustration')).toHaveProp(
        'source',
        categoryButtonIllustrationSources.Mic
      )
    })

    it('should not display an illustration unknown to the app', () => {
      render(
        <CategoryListModule
          id="123"
          title="module"
          categoryBlockList={categoryBlockList.map((categoryBlock) => ({
            ...categoryBlock,
            illustrationCategoryBlock: 'NewObject' as CategoryButtonIllustrationName,
          }))}
          index={1}
          homeEntryId="6DCThxvbPFKAo04SVRZtwY"
        />
      )

      expect(screen.queryByTestId('categoryIllustration')).not.toBeOnTheScreen()
    })
  })
})
