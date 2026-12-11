import type { PersistOptions } from 'zustand/middleware'

import { firebaseAnalytics } from 'libs/firebase/analytics/analytics'
import { GeolocPermissionState, GeolocPositionError } from 'libs/location/geolocation/enums'
import { GeoCoordinates, LocationMode } from 'libs/location/types'
import { SuggestedPlace } from 'libs/place/types'

import {
  type LocationState,
  defaultLocationState,
  locationActions,
  locationSelectors,
  useLocationV2,
} from './location.store'

const position: GeoCoordinates = { latitude: 48.8566, longitude: 2.3522 }
const place: SuggestedPlace = {
  label: 'Paris',
  info: '75001 Paris',
  type: 'municipality',
  geolocation: position,
}

const rejectedPermissions = [
  null,
  GeolocPermissionState.DENIED,
  GeolocPermissionState.NEVER_ASK_AGAIN,
] as const

type PersistedLocationState = Pick<
  LocationState,
  'locationMode' | 'hasChosenLocationMode' | 'configuration'
>

describe('locationStore', () => {
  beforeEach(() => {
    useLocationV2.setState(defaultLocationState)
    jest.mocked(firebaseAnalytics.setDefaultEventParameters).mockClear()
  })

  it('should start on everywhere until the user chooses a location mode', () => {
    expect(locationSelectors.selectState()).toEqual(defaultLocationState)
    expect(locationSelectors.selectPlace()).toBeNull()
    expect(locationSelectors.selectIsGeolocated()).toBe(false)
    expect(locationSelectors.selectLocationType()).toBe('undefined')
    expect(locationSelectors.selectLocationLabel()).toBe('France entière')
  })

  describe('setLocationMode', () => {
    it('should remember that the user chose a location mode', () => {
      locationActions.setLocationMode(LocationMode.AROUND_ME)

      expect(locationSelectors.selectLocationMode()).toBe(LocationMode.AROUND_ME)
      expect(locationSelectors.selectState().hasChosenLocationMode).toBe(true)
    })
  })

  describe('setConfiguration', () => {
    it('should merge one mode without changing the others', () => {
      locationActions.setConfiguration(LocationMode.AROUND_PLACE, {
        label: place.label,
        info: place.info,
        type: 'municipality',
        geolocation: place.geolocation,
      })

      expect(locationSelectors.selectLocationConfiguration(LocationMode.AROUND_PLACE)).toEqual({
        ...defaultLocationState.configuration[LocationMode.AROUND_PLACE],
        label: place.label,
        info: place.info,
        type: 'municipality',
        geolocation: place.geolocation,
      })
      expect(locationSelectors.selectLocationConfiguration(LocationMode.AROUND_ME)).toEqual(
        defaultLocationState.configuration[LocationMode.AROUND_ME]
      )
      expect(locationSelectors.selectLocationConfiguration(LocationMode.EVERYWHERE)).toEqual(
        defaultLocationState.configuration[LocationMode.EVERYWHERE]
      )
    })
  })

  describe('setPlace', () => {
    it('should store the place and keep the current around place radius', () => {
      locationActions.setAroundPlaceRadius(10)

      locationActions.setPlace(place)

      expect(locationSelectors.selectPlace()).toEqual({
        label: place.label,
        info: place.info,
        type: 'municipality',
        geolocation: position,
        radius: 10,
      })
      expect(locationSelectors.selectLocationMode()).toBe(LocationMode.EVERYWHERE)
    })

    it('should clear the place', () => {
      locationActions.setPlace(place)
      locationActions.setAroundPlaceRadius(10)

      locationActions.setPlace(null)

      expect(locationSelectors.selectPlace()).toBeNull()
      expect(locationSelectors.selectLocationConfiguration(LocationMode.AROUND_PLACE)).toEqual(
        defaultLocationState.configuration[LocationMode.AROUND_PLACE]
      )
    })
  })

  describe('radius', () => {
    it('should update around me and around place independently', () => {
      locationActions.setAroundMeRadius(15)
      locationActions.setAroundPlaceRadius(25)

      expect(locationSelectors.selectLocationConfiguration(LocationMode.AROUND_ME).radius).toBe(15)
      expect(locationSelectors.selectLocationConfiguration(LocationMode.AROUND_PLACE).radius).toBe(
        25
      )
      expect(locationSelectors.selectLocationConfiguration(LocationMode.EVERYWHERE).radius).toBe(
        1000
      )
    })
  })

  describe('setGeolocPosition', () => {
    it('should follow the position before the user chooses a mode', () => {
      locationActions.setGeolocPosition(position)

      expect(locationSelectors.selectLocationMode()).toBe(LocationMode.AROUND_ME)
      expect(locationSelectors.selectState().hasChosenLocationMode).toBe(false)
      expect(locationSelectors.selectUserLocation()).toEqual(position)
      expect(locationSelectors.selectIsGeolocated()).toBe(true)
    })

    it('should keep an explicit everywhere choice when a position is available', () => {
      locationActions.setLocationMode(LocationMode.EVERYWHERE)

      locationActions.setGeolocPosition(position)

      expect(locationSelectors.selectLocationMode()).toBe(LocationMode.EVERYWHERE)
      expect(locationSelectors.selectState().hasChosenLocationMode).toBe(true)
      expect(locationSelectors.selectIsGeolocated()).toBe(true)
      expect(locationSelectors.selectUserLocation()).toBeNull()
    })

    it('should keep an explicit around place choice when the position changes', () => {
      locationActions.setPlace(place)
      locationActions.setLocationMode(LocationMode.AROUND_PLACE)

      locationActions.setGeolocPosition(position)
      locationActions.setGeolocPosition(null)

      expect(locationSelectors.selectLocationMode()).toBe(LocationMode.AROUND_PLACE)
      expect(locationSelectors.selectState().hasChosenLocationMode).toBe(true)
      expect(locationSelectors.selectUserLocation()).toEqual(place.geolocation)
    })

    it('should keep an explicit around me choice when the position is updated', () => {
      locationActions.setLocationMode(LocationMode.AROUND_ME)
      locationActions.setAroundMeRadius(30)

      locationActions.setGeolocPosition(position)

      expect(locationSelectors.selectLocationMode()).toBe(LocationMode.AROUND_ME)
      expect(locationSelectors.selectState().hasChosenLocationMode).toBe(true)
      expect(locationSelectors.selectLocationConfiguration(LocationMode.AROUND_ME)).toEqual({
        ...defaultLocationState.configuration[LocationMode.AROUND_ME],
        radius: 30,
        geolocation: position,
      })
    })

    it('should fall back to everywhere when around me loses its position', () => {
      locationActions.setLocationMode(LocationMode.AROUND_ME)
      locationActions.setGeolocPosition(position)

      locationActions.setGeolocPosition(null)

      expect(locationSelectors.selectLocationMode()).toBe(LocationMode.EVERYWHERE)
      expect(locationSelectors.selectState().hasChosenLocationMode).toBe(false)
      expect(
        locationSelectors.selectLocationConfiguration(LocationMode.AROUND_ME).geolocation
      ).toBeNull()
      expect(locationSelectors.selectIsGeolocated()).toBe(false)
    })

    it('should follow the position again after around me fell back to everywhere', () => {
      locationActions.setLocationMode(LocationMode.AROUND_ME)
      locationActions.setGeolocPosition(null)

      locationActions.setGeolocPosition(position)

      expect(locationSelectors.selectLocationMode()).toBe(LocationMode.AROUND_ME)
      expect(locationSelectors.selectState().hasChosenLocationMode).toBe(false)
    })
  })

  describe('setGeolocationError', () => {
    it('should store and clear the geolocation error', () => {
      const error = {
        type: GeolocPositionError.TIMEOUT,
        message: 'timeout',
      }

      locationActions.setGeolocationError(error)

      expect(locationSelectors.selectState().geolocationError).toEqual(error)

      locationActions.setGeolocationError(null)

      expect(locationSelectors.selectState().geolocationError).toBeNull()
    })
  })

  describe('setPermissionState', () => {
    it.each(rejectedPermissions)(
      'should fall back to everywhere when around me permission is %s',
      (permissionState) => {
        locationActions.setLocationMode(LocationMode.AROUND_ME)

        locationActions.setPermissionState(permissionState)

        expect(locationSelectors.selectPermissionState()).toBe(permissionState)
        expect(locationSelectors.selectLocationMode()).toBe(LocationMode.EVERYWHERE)
        expect(locationSelectors.selectState().hasChosenLocationMode).toBe(false)
      }
    )

    it.each([GeolocPermissionState.GRANTED, GeolocPermissionState.NEED_ASK_POSITION_DIRECTLY])(
      'should keep around me when permission is %s',
      (permissionState) => {
        locationActions.setLocationMode(LocationMode.AROUND_ME)

        locationActions.setPermissionState(permissionState)

        expect(locationSelectors.selectPermissionState()).toBe(permissionState)
        expect(locationSelectors.selectLocationMode()).toBe(LocationMode.AROUND_ME)
        expect(locationSelectors.selectState().hasChosenLocationMode).toBe(true)
      }
    )

    it('should keep another selected mode when permission is rejected', () => {
      locationActions.setPlace(place)
      locationActions.setLocationMode(LocationMode.AROUND_PLACE)

      locationActions.setPermissionState(GeolocPermissionState.DENIED)

      expect(locationSelectors.selectPermissionState()).toBe(GeolocPermissionState.DENIED)
      expect(locationSelectors.selectLocationMode()).toBe(LocationMode.AROUND_PLACE)
      expect(locationSelectors.selectState().hasChosenLocationMode).toBe(true)
    })
  })

  describe('selectors', () => {
    it('should map the active mode to its label and analytics location type', () => {
      locationActions.setLocationMode(LocationMode.AROUND_ME)

      expect(locationSelectors.selectLocationType()).toBe('UserGeolocation')
      expect(locationSelectors.selectLocationLabel()).toBe('Ma position')

      locationActions.setPlace(place)
      locationActions.setLocationMode(LocationMode.AROUND_PLACE)

      expect(locationSelectors.selectLocationType()).toBe('UserSpecificLocation')
      expect(locationSelectors.selectLocationLabel()).toBe(place.label)
      expect(locationSelectors.selectUserLocation()).toEqual(place.geolocation)
    })
  })

  describe('Tracking', () => {
    describe('locationType', () => {
      it.each`
        locationMode                 | locationType
        ${LocationMode.AROUND_ME}    | ${'UserGeolocation'}
        ${LocationMode.AROUND_PLACE} | ${'UserSpecificLocation'}
      `(
        'send setDefaultEventParameters event with locationType $locationType when location mode is $locationMode',
        ({ locationMode, locationType }) => {
          locationActions.setLocationMode(locationMode)

          expect(firebaseAnalytics.setDefaultEventParameters).toHaveBeenCalledWith(
            expect.objectContaining({ locationType })
          )
        }
      )

      it('send setDefaultEventParameters event with locationType undefined when around me loses its position', () => {
        locationActions.setLocationMode(LocationMode.AROUND_ME)
        jest.mocked(firebaseAnalytics.setDefaultEventParameters).mockClear()

        locationActions.setGeolocPosition(null)

        expect(firebaseAnalytics.setDefaultEventParameters).toHaveBeenCalledWith(
          expect.objectContaining({ locationType: 'undefined' })
        )
      })

      it('does not send setDefaultEventParameters when the location type stays the same', () => {
        locationActions.setLocationMode(LocationMode.EVERYWHERE)
        locationActions.setAroundMeRadius(20)

        expect(firebaseAnalytics.setDefaultEventParameters).not.toHaveBeenCalled()
      })
    })
  })

  describe('persistence', () => {
    it('should persist the location choice and configuration only', () => {
      locationActions.setLocationMode(LocationMode.AROUND_ME)
      locationActions.setPermissionState(GeolocPermissionState.GRANTED)
      locationActions.setGeolocationError({
        type: GeolocPositionError.POSITION_UNAVAILABLE,
        message: 'unavailable',
      })

      const state = locationSelectors.selectState()

      expect(getLocationPartialize()(state)).toEqual({
        locationMode: LocationMode.AROUND_ME,
        hasChosenLocationMode: true,
        configuration: state.configuration,
      })
    })
  })
})

const getLocationPartialize = () => {
  const { persist } = useLocationV2 as typeof useLocationV2 & {
    persist: {
      getOptions: () => PersistOptions<LocationState, PersistedLocationState>
    }
  }
  const partialize = persist.getOptions().partialize

  if (!partialize) {
    throw new Error('Expected location store to persist a partial state')
  }

  return partialize
}
