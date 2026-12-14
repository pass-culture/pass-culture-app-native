import { GeolocPermissionState } from 'libs/location/geolocation/enums'
import { getGeolocPosition } from 'libs/location/geolocation/getGeolocPosition/getGeolocPosition'
import { locationActions, locationSelectors } from 'libs/location/location.store'
import { locationModalActions } from 'libs/location/locationModal.store'
import { GeolocationError, LocationMode } from 'libs/location/types'

export const syncLocation = async () => {
  const permission = locationSelectors.selectPermissionState()
  if (permission === GeolocPermissionState.GRANTED) {
    try {
      const newPosition = await getGeolocPosition()
      locationActions.setGeolocPosition(newPosition)
      locationActions.setGeolocationError(null)
    } catch (e) {
      const newPositionError = e as { cause: GeolocationError } | null
      locationActions.setGeolocPosition(null)
      locationActions.setGeolocationError(newPositionError?.cause ?? null)
    }
  } else {
    locationModalActions.setLocationMode(LocationMode.EVERYWHERE)
  }
}
