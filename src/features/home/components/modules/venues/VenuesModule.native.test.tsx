import React from 'react'

import { VenuesModule } from 'features/home/components/modules/venues/VenuesModule'
import { ModuleData } from 'features/home/types'
import { venuesSearchFixture } from 'libs/algolia/fixtures/venuesSearchFixture'
import { asSearchId } from 'libs/analytics/helpers/logViewItem'
import { analytics } from 'libs/analytics/provider'
import { DisplayParametersFields } from 'libs/contentful/types'
import { setFeatureFlags } from 'libs/firebase/firestore/featureFlags/tests/setFeatureFlags'
import * as ObservedPlaylistModule from 'shared/ObservedPlaylist/ObservedPlaylist'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { render, screen, userEvent } from 'tests/utils'

const props = {
  moduleId: 'fakemoduleid',
  displayParameters: { title: 'Module title', minOffers: 1 } as DisplayParametersFields,
  venuesParameters: { title: 'Module title', hitsPerPage: 10, isGeolocated: false },
  search: [],
  homeEntryId: 'fakeEntryId',
  index: 1,
  data: {
    playlistItems: venuesSearchFixture.hits,
    nbPlaylistResults: venuesSearchFixture.hits.length,
    moduleId: 'fakemoduleid',
  },
}

jest.mock('libs/firebase/analytics/analytics')

const user = userEvent.setup()
jest.useFakeTimers()

describe('VenuesModule component', () => {
  beforeEach(() => {
    setFeatureFlags()
  })

  it('should render correctly', () => {
    renderVenuesModule()

    expect(screen.getByTestId('offersModuleList')).toBeOnTheScreen()
  })

  it('should not render if data is undefined', () => {
    renderVenuesModule({ data: undefined })

    expect(screen.queryByTestId('offersModuleList')).toBeNull()
  })

  it('should trigger ConsultVenue log with originDetails set to volunteeringPlaylist when pressing on a venue when playlist has exclusively volunteering venues', async () => {
    renderVenuesModule({
      displayParameters: { ...props.displayParameters, isExclusiveVolunteering: true },
    })

    const venues = screen.getAllByLabelText('Le Petit Rintintin 1 - Paris - 75000 - Cinéma')
    const firstVenue = venues[0]

    if (firstVenue) {
      await user.press(firstVenue)
    }

    expect(analytics.logConsultVenue).toHaveBeenNthCalledWith(1, {
      venueId: props.data?.playlistItems[0].id.toString(),
      from: 'home',
      moduleName: props.displayParameters.title,
      moduleId: props.moduleId,
      homeEntryId: props.homeEntryId,
      originDetails: 'volunteeringPlaylist',
    })
  })

  it('should trigger ConsultVenue log without originDetails set to volunteeringPlaylist when pressing on a venue when playlist has not exclusively volunteering venues', async () => {
    renderVenuesModule()
    const venues = screen.getAllByLabelText('Le Petit Rintintin 1 - Paris - 75000 - Cinéma')
    const firstVenue = venues[0]

    if (firstVenue) {
      await user.press(firstVenue)
    }

    expect(analytics.logConsultVenue).toHaveBeenNthCalledWith(1, {
      venueId: props.data?.playlistItems[0].id.toString(),
      from: 'home',
      moduleName: props.displayParameters.title,
      moduleId: props.moduleId,
      homeEntryId: props.homeEntryId,
    })
  })

  it('should log ViewItem with the search context when a venue is viewed', async () => {
    const observedPlaylistSpy = jest.spyOn(ObservedPlaylistModule, 'ObservedPlaylist')
    renderVenuesModule({
      trackingOrigin: 'search',
      trackingOriginId: asSearchId('search-id'),
    })

    await screen.findByTestId('offersModuleList')
    observedPlaylistSpy.mock.lastCall?.[0].onItemViewed?.({
      key: '1',
      index: 0,
      item: venuesSearchFixture.hits[0],
    })

    expect(analytics.logViewItem).toHaveBeenCalledWith(
      expect.objectContaining({
        origin: 'search',
        originId: 'search-id',
        type: 'venue',
      })
    )

    observedPlaylistSpy.mockRestore()
  })
})

const renderVenuesModule = (
  additionalProps: {
    data?: ModuleData
    displayParameters?: DisplayParametersFields
    trackingOrigin?: 'search'
    trackingOriginId?: ReturnType<typeof asSearchId>
  } = {}
) => render(reactQueryProviderHOC(<VenuesModule {...props} {...additionalProps} />))
