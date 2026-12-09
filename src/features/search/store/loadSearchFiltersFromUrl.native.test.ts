import { Linking } from 'react-native'

import { LocationMode } from 'libs/location/types'
import { locationActions, locationSelectors } from 'libs/locationV2/location.store'
import { BatchPush } from 'libs/react-native-batch'
import * as snackBarStoreModule from 'ui/designSystem/Snackbar/snackBar.store'

import {
  loadSearchFiltersFromUrl,
  LOCATION_CHANGED_BY_DEEPLINK_MESSAGE,
} from './loadSearchFiltersFromUrl'

const mockShowSuccessSnackBar = jest.spyOn(snackBarStoreModule, 'showSuccessSnackBar')

describe('loadSearchFiltersFromUrl', () => {
  const dispatch = jest.fn()

  beforeEach(() => {
    dispatch.mockClear()
    mockShowSuccessSnackBar.mockClear()
    locationActions.setLocationMode(LocationMode.EVERYWHERE)
    locationActions.setPlace(null)
  })

  it('should switch to everywhere when the app is opened from a Batch push notification', async () => {
    locationActions.setLocationMode(LocationMode.AROUND_ME)
    const locationFilter = { locationType: LocationMode.EVERYWHERE }
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValueOnce(null)
    jest
      .mocked(BatchPush.getInitialURL)
      .mockResolvedValueOnce(
        `passculture:///recherche/resultats?locationFilter=${encodeURIComponent(JSON.stringify(locationFilter))}`
      )

    await loadSearchFiltersFromUrl(dispatch)

    expect(locationSelectors.selectLocationMode()).toBe(LocationMode.EVERYWHERE)
    expect(mockShowSuccessSnackBar).toHaveBeenCalledWith(LOCATION_CHANGED_BY_DEEPLINK_MESSAGE)
  })
})
