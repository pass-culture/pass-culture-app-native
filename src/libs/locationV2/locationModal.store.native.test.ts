import { GeoCoordinates, LocationMode } from 'libs/location/types'
import { SuggestedPlace } from 'libs/place/types'

import { defaultLocationState, locationSelectors, useLocationV2 } from './location.store'
import {
  locationModalActions,
  locationModalSelectors,
  locationModalStore,
} from './locationModal.store'

const position: GeoCoordinates = { latitude: 48.8566, longitude: 2.3522 }
const place: SuggestedPlace = {
  label: 'Paris',
  info: '75001 Paris',
  type: 'municipality',
  geolocation: position,
}

const defaultModalState = {
  visible: false,
  addressInputValue: '',
  ...defaultLocationState,
}

describe('locationModalStore', () => {
  beforeEach(() => {
    useLocationV2.setState(defaultLocationState)
    locationModalStore.store.setState(defaultModalState)
  })

  it('should keep the modal closed on France entière, which can be validated without an address', () => {
    expect(locationModalSelectors.selectIsVisible()).toBe(false)
    expect(locationModalSelectors.selectAddressInputValue()).toBe('')
    expect(locationModalSelectors.selectLocationMode()).toBe(LocationMode.EVERYWHERE)
    expect(locationModalSelectors.selectPlace()).toBeNull()
    expect(locationModalSelectors.selectIsSubmitDisabled()).toBe(false)
  })

  describe('Opening the modal', () => {
    it('should show the saved zone and fill the address with its label', () => {
      saveAroundPlace()

      locationModalActions.sync()

      expect(locationModalSelectors.selectIsVisible()).toBe(true)
      expect(locationModalSelectors.selectLocationMode()).toBe(LocationMode.AROUND_PLACE)
      expect(locationModalSelectors.selectAddressInputValue()).toBe(place.label)
      expect(locationModalSelectors.selectPlace()).toEqual({
        label: place.label,
        info: place.info,
        type: 'municipality',
        geolocation: position,
      })
      expect(locationModalSelectors.selectConfiguration(LocationMode.AROUND_PLACE).radius).toBe(22)
    })

    it('should show Ma position with an empty address when that is the saved choice', () => {
      saveAroundPlace()
      useLocationV2.setState({ locationMode: LocationMode.AROUND_ME })

      locationModalActions.sync()

      expect(locationModalSelectors.selectIsVisible()).toBe(true)
      expect(locationModalSelectors.selectLocationMode()).toBe(LocationMode.AROUND_ME)
      expect(locationModalSelectors.selectAddressInputValue()).toBe('')
      expect(locationModalSelectors.selectPlace()).toBeNull()
      expect(locationModalSelectors.selectConfiguration(LocationMode.AROUND_ME)).toEqual(
        locationSelectors.selectLocationConfiguration(LocationMode.AROUND_ME)
      )
    })
  })

  describe('Closing without validating', () => {
    it('should close the modal without changing the localisation used in the app', () => {
      locationModalActions.sync()
      locationModalActions.setLocationMode(LocationMode.AROUND_ME)
      locationModalActions.setAroundMeRadius(12)

      locationModalActions.hide()

      expect(locationModalSelectors.selectIsVisible()).toBe(false)
      expect(locationModalSelectors.selectLocationMode()).toBe(LocationMode.AROUND_ME)
      expect(locationModalSelectors.selectConfiguration(LocationMode.AROUND_ME).radius).toBe(12)
      expect(locationSelectors.selectLocationMode()).toBe(LocationMode.EVERYWHERE)
    })
  })

  describe('Validating the localisation', () => {
    it('should save Ma position and its radius, and leave the other zone unchanged', () => {
      useLocationV2.setState({
        locationMode: LocationMode.AROUND_ME,
        hasChosenLocationMode: true,
        configuration: {
          ...defaultLocationState.configuration,
          [LocationMode.AROUND_ME]: {
            ...defaultLocationState.configuration[LocationMode.AROUND_ME],
            geolocation: position,
            radius: 40,
          },
        },
      })
      locationModalActions.sync()
      locationModalActions.setAroundMeRadius(12)
      locationModalActions.setAroundPlaceRadius(80)

      locationModalActions.submit()

      expect(locationModalSelectors.selectIsVisible()).toBe(false)
      expect(locationSelectors.selectLocationMode()).toBe(LocationMode.AROUND_ME)
      expect(locationSelectors.selectState().hasChosenLocationMode).toBe(true)
      expect(locationSelectors.selectLocationConfiguration(LocationMode.AROUND_ME)).toEqual({
        ...defaultLocationState.configuration[LocationMode.AROUND_ME],
        geolocation: position,
        radius: 12,
      })
      expect(locationSelectors.selectLocationConfiguration(LocationMode.AROUND_PLACE).radius).toBe(
        50
      )
    })
  })

  describe('Choosing a zone', () => {
    it('should select the suggestion and keep the typed address and the radius', () => {
      locationModalActions.setAroundPlaceRadius(10)
      locationModalActions.setAddressInputValue('Lyon')

      locationModalActions.setPlace(place)

      expect(locationModalSelectors.selectPlace()).toEqual({
        label: place.label,
        info: place.info,
        type: 'municipality',
        geolocation: position,
      })
      expect(locationModalSelectors.selectConfiguration(LocationMode.AROUND_PLACE).radius).toBe(10)
      expect(locationModalSelectors.selectAddressInputValue()).toBe('Lyon')
    })

    it('should remove the selected zone and keep the typed address', () => {
      locationModalActions.setPlace(place)
      locationModalActions.setAddressInputValue(place.label)

      locationModalActions.setPlace(null)

      expect(locationModalSelectors.selectPlace()).toBeNull()
      expect(locationModalSelectors.selectAddressInputValue()).toBe(place.label)
    })
  })

  describe('Typing an address', () => {
    it('should update the typed address before a zone is selected', () => {
      locationModalActions.setAddressInputValue('Lyon')

      expect(locationModalSelectors.selectAddressInputValue()).toBe('Lyon')
      expect(locationModalSelectors.selectPlace()).toBeNull()
    })
  })

  describe('Search radius', () => {
    it('should change the radius around Ma position and around a zone separately', () => {
      locationModalActions.setAroundMeRadius(15)
      locationModalActions.setAroundPlaceRadius(25)

      expect(locationModalSelectors.selectConfiguration(LocationMode.AROUND_ME).radius).toBe(15)
      expect(locationModalSelectors.selectConfiguration(LocationMode.AROUND_PLACE).radius).toBe(25)
    })
  })

  describe('Switching option', () => {
    it('should preview Choisir une zone géographique without changing the localisation used in the app', () => {
      locationModalActions.setLocationMode(LocationMode.AROUND_PLACE)

      expect(locationModalSelectors.selectLocationMode()).toBe(LocationMode.AROUND_PLACE)
      expect(locationModalStore.store.getState().hasChosenLocationMode).toBe(false)
      expect(locationSelectors.selectLocationMode()).toBe(LocationMode.EVERYWHERE)
    })
  })

  describe('Clearing the zone', () => {
    it('should erase the typed address and the selected zone, and stay on Choisir une zone géographique', () => {
      locationModalActions.setLocationMode(LocationMode.AROUND_PLACE)
      locationModalActions.setPlace(place)
      locationModalActions.setAddressInputValue(place.label)
      locationModalActions.setAroundPlaceRadius(10)

      locationModalActions.resetPlace()

      expect(locationModalSelectors.selectAddressInputValue()).toBe('')
      expect(locationModalSelectors.selectPlace()).toBeNull()
      expect(locationModalSelectors.selectConfiguration(LocationMode.AROUND_PLACE)).toEqual(
        defaultLocationState.configuration[LocationMode.AROUND_PLACE]
      )
      expect(locationModalSelectors.selectLocationMode()).toBe(LocationMode.AROUND_PLACE)
    })
  })

  describe('Updating Ma position', () => {
    it('should update Ma position without changing the chosen zone', () => {
      locationModalActions.updateConfig(LocationMode.AROUND_ME, {
        radius: 8,
        geolocation: position,
      })

      expect(locationModalSelectors.selectConfiguration(LocationMode.AROUND_ME)).toEqual({
        ...defaultLocationState.configuration[LocationMode.AROUND_ME],
        radius: 8,
        geolocation: position,
      })
      expect(locationModalSelectors.selectConfiguration(LocationMode.AROUND_PLACE)).toEqual(
        defaultLocationState.configuration[LocationMode.AROUND_PLACE]
      )
    })
  })

  describe('Validation', () => {
    it('should allow validating Ma position without an address', () => {
      locationModalActions.setLocationMode(LocationMode.AROUND_ME)

      expect(locationModalSelectors.selectIsSubmitDisabled()).toBe(false)
    })

    it('should block validation on Choisir une zone géographique until a zone is selected', () => {
      locationModalActions.setLocationMode(LocationMode.AROUND_PLACE)
      locationModalActions.setAddressInputValue('Lyon')

      expect(locationModalSelectors.selectIsSubmitDisabled()).toBe(true)

      locationModalActions.setPlace(place)

      expect(locationModalSelectors.selectIsSubmitDisabled()).toBe(false)
    })
  })
})

const saveAroundPlace = () => {
  useLocationV2.setState({
    locationMode: LocationMode.AROUND_PLACE,
    hasChosenLocationMode: true,
    configuration: {
      ...defaultLocationState.configuration,
      [LocationMode.AROUND_PLACE]: {
        ...defaultLocationState.configuration[LocationMode.AROUND_PLACE],
        label: place.label,
        info: place.info,
        type: 'municipality',
        geolocation: position,
        radius: 22,
      },
    },
  })
}
