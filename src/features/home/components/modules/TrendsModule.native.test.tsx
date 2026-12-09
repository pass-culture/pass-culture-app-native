import React from 'react'

import { navigate } from '__mocks__/@react-navigation/native'
import { TrendsModule } from 'features/home/components/modules/TrendsModule'
import { formattedTrendsModule } from 'features/home/fixtures/homepage.fixture'
import * as useVenueMapStore from 'features/venueMap/store/venueMapStore'
import { asSearchId } from 'libs/analytics/helpers/logViewItem'
import { analytics } from 'libs/analytics/provider'
import { ContentTypes } from 'libs/contentful/types'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import { LocationMode } from 'libs/location/types'
import {
  defaultLocationState,
  locationActions,
  useLocationV2,
} from 'libs/locationV2/location.store'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent } from 'tests/utils'

const trackingProps = {
  index: 1,
  homeEntryId: '4Fs4egA8G2z3fHgU2XQj3h',
  moduleId: formattedTrendsModule.id,
}

const removeSelectedVenueSpy = jest.spyOn(useVenueMapStore, 'removeSelectedVenue')

const user = userEvent.setup()
jest.useFakeTimers()

describe('TrendsModule', () => {
  beforeEach(() => {
    setFeatureFlags()
    useLocationV2.setState(defaultLocationState)
    locationActions.setGeolocPosition({ longitude: -52.669736, latitude: 5.16186 })
    locationActions.setLocationMode(LocationMode.AROUND_ME)
  })

  it('should log analytics on render', () => {
    const trackingPropsWithoutRedesign = {
      ...trackingProps,
      homeEntryId: 'homeEntryId',
    }
    render(
      reactQueryProviderHOC(
        <TrendsModule {...formattedTrendsModule} {...trackingPropsWithoutRedesign} />
      )
    )

    expect(analytics.logModuleDisplayedOnHomepage).toHaveBeenCalledWith({
      moduleId: 'g6VpeYbOosfALeqR55Ah6',
      moduleType: 'trends',
      index: 1,
      homeEntryId: 'homeEntryId',
    })
  })

  it('should redirect to VenueMap when pressing venue map block content type and user location is not everywhere', async () => {
    renderTrendsModule()

    await user.press(screen.getByText('Accès carte des lieux'))

    expect(navigate).toHaveBeenCalledWith('VenueMap', undefined)
  })

  it('should reset selected venue in store when pressing venue map block content type and user location is not everywhere', async () => {
    renderTrendsModule()

    await user.press(screen.getByText('Accès carte des lieux'))

    expect(removeSelectedVenueSpy).toHaveBeenCalledTimes(1)
  })

  it('should navigate to venue map location modal when pressing venue map block content type and user location is everywhere', async () => {
    locationActions.setLocationMode(LocationMode.EVERYWHERE)
    renderTrendsModule()

    await user.press(screen.getByText('Accès carte des lieux'))

    expect(navigate).toHaveBeenCalledWith('VenueMapLocationModal', { openedFrom: 'trend_block' })
  })

  it('should redirect to thematic home when pressing trend block content type', async () => {
    renderTrendsModule()

    await user.press(screen.getByText('Tendance 1'))

    expect(navigate).toHaveBeenCalledWith('ThematicHome', {
      homeId: '7qcfqY5zFesLVO5fMb4cqm',
      moduleId: '16ZgVwnOXvVc0N8ko9Kius',
      from: 'trend_block',
    })
  })

  it('should log analytics when pressing venue map block content type and user location is not everywhere', async () => {
    renderTrendsModule()

    await user.press(screen.getByText('Accès carte des lieux'))

    expect(analytics.logViewMap).toHaveBeenNthCalledWith(1, {
      from: 'trend_block',
      mapType: 'VenueMap',
    })
  })

  it('should not log analytics when pressing venue map block content type and user location is everywhere', async () => {
    locationActions.setLocationMode(LocationMode.EVERYWHERE)
    renderTrendsModule()

    await user.press(screen.getByText('Accès carte des lieux'))

    expect(analytics.logViewMap).not.toHaveBeenCalled()
  })

  it('should log trends block clicked when pressing a trend', async () => {
    renderTrendsModule()

    await user.press(screen.getByText('Tendance 1'))

    expect(analytics.logTrendsBlockClicked).toHaveBeenCalledWith({
      moduleListID: 'g6VpeYbOosfALeqR55Ah6',
      entryId: '4Fs4egA8G2z3fHgU2XQj3h',
      from: 'home',
      moduleId: '16ZgVwnOXvVc0N8ko9Kius',
      toEntryId: '7qcfqY5zFesLVO5fMb4cqm',
    })
  })

  it('should include the search context when logging a trend click', async () => {
    render(
      reactQueryProviderHOC(
        <TrendsModule
          {...formattedTrendsModule}
          {...trackingProps}
          trackingOrigin="search"
          trackingOriginId={asSearchId('search-id')}
        />
      )
    )

    await user.press(screen.getByText('Tendance 1'))

    expect(analytics.logTrendsBlockClicked).toHaveBeenCalledWith({
      moduleListID: formattedTrendsModule.id,
      entryId: 'search-id',
      moduleId: '16ZgVwnOXvVc0N8ko9Kius',
      toEntryId: '7qcfqY5zFesLVO5fMb4cqm',
      from: 'search',
    })
  })

  it('should log trends block clicked when pressing venue map block content type', async () => {
    renderTrendsModule()

    await user.press(screen.getByText('Accès carte des lieux'))

    expect(analytics.logTrendsBlockClicked).toHaveBeenCalledWith({
      moduleListID: 'g6VpeYbOosfALeqR55Ah6',
      entryId: '4Fs4egA8G2z3fHgU2XQj3h',
      from: 'home',
      moduleId: '6dn0unOv4tRBNfOebVHOOy',
      toEntryId: '7qcfqY5zFesLVO5fMb4cqm',
    })
  })

  it('should display static trends module when items length is less than or equal to 4', async () => {
    renderTrendsModule()

    expect(await screen.findByTestId('static-trends-module')).toBeOnTheScreen()
  })

  it('should display scrollable trends module when items length is more than 4', async () => {
    render(
      reactQueryProviderHOC(
        <TrendsModule
          {...formattedTrendsModule}
          {...trackingProps}
          items={[
            ...formattedTrendsModule.items,
            {
              homeEntryId: '7qcfqY5zFesLVO5fMb4cqm',
              id: '16ZgVwnOXvVc0N8ko9Kius',
              image: {
                uri: 'https://images.ctfassets.net/2bg01iqy0isv/635psakQQwLtNuOFcf1jx2/5d779586de44d247145c8808d48a91ed/recos.png',
              },
              title: 'Tendance 4',
              type: ContentTypes.TREND_BLOCK,
            },
          ]}
        />
      )
    )

    expect(await screen.findByTestId('scrollable-trends-module')).toBeOnTheScreen()
  })
})

function renderTrendsModule() {
  render(reactQueryProviderHOC(<TrendsModule {...formattedTrendsModule} {...trackingProps} />))
}
