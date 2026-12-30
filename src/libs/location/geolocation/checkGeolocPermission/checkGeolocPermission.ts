import { queryWebGeolocPermissionState } from 'libs/location/geolocation/queryWebGeolocPermissionState'
import { ReadGeolocPermission } from 'libs/location/types'

import { GeolocPermissionState } from './../enums'

export const checkGeolocPermission: ReadGeolocPermission = async function () {
  const state = await queryWebGeolocPermissionState()
  if (state === 'granted') return GeolocPermissionState.GRANTED
  if (state === 'denied') return GeolocPermissionState.NEVER_ASK_AGAIN
  // 'prompt' or unknown state: the browser can still ask for the permission
  return GeolocPermissionState.DENIED
}
