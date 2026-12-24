import React, { useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

import { CitySearchInput } from 'features/profile/components/CitySearchInput/CitySearchInput'
import { mockedSuggestedCities } from 'libs/place/fixtures/mockedSuggestedCities'
import { CITIES_API_URL } from 'libs/place/queries/constants'
import { CitiesResponse, SuggestedCity } from 'libs/place/types'
import { mockServer } from 'tests/mswServer'
import { reactQueryProviderHOC } from 'tests/reactQueryProviderHOC'
import { setSettingsMock } from 'tests/settings/mockSettings'
import { render, screen, userEvent } from 'tests/utils'

jest.mock('libs/firebase/analytics/analytics')

jest.mock('libs/subcategories/useSubcategory')
jest.mock('libs/network/NetInfoWrapper')

const POSTAL_CODE = '83570'
const NEW_CALEDONIA_NORTHERN_PROVINCE_POSTAL_CODE = '98825'
const user = userEvent.setup()
jest.useFakeTimers()

describe('<CitySearchInput />', () => {
  beforeEach(() => {
    setSettingsMock({
      patchSettingsWith: {
        ineligiblePostalCodes: [NEW_CALEDONIA_NORTHERN_PROVINCE_POSTAL_CODE],
      },
    })
  })

  it('should display error message when the user enters a valid postal code but no city found', async () => {
    mockServer.universalGet<CitiesResponse>(CITIES_API_URL, [])
    render(reactQueryProviderHOC(<CitySearchInput />))

    const input = screen.getByTestId('Entrée pour la ville')
    await user.type(input, POSTAL_CODE)

    await waitForScreenToBeLoaded()

    expect(
      await screen.findByText(
        'Ce code postal est introuvable. Réessaye un autre code postal ou renseigne un arrondissement (ex: 75001).',
        { hidden: true }
      )
    ).toBeOnTheScreen()
  })

  it('should display an ineligible postal code message', async () => {
    mockServer.universalGet<CitiesResponse>(CITIES_API_URL, mockedSuggestedCities)
    render(reactQueryProviderHOC(<CitySearchInput />))

    const input = screen.getByTestId('Entrée pour la ville')
    await user.type(input, NEW_CALEDONIA_NORTHERN_PROVINCE_POSTAL_CODE)

    await waitForScreenToBeLoaded()

    expect(
      await screen.findByText(
        'Malheureusement, ton code postal correspond à une zone qui n’est pas éligible au pass Culture.'
      )
    ).toBeOnTheScreen()
  })

  it('should display cities when the user enters a valid postal code', async () => {
    mockServer.universalGet<CitiesResponse>(CITIES_API_URL, mockedSuggestedCities)
    render(reactQueryProviderHOC(<CitySearchInput />))

    const input = screen.getByTestId('Entrée pour la ville')
    await user.type(input, POSTAL_CODE)

    await waitForScreenToBeLoaded()

    expect(await screen.findByText(mockedSuggestedCities[0].nom)).toBeOnTheScreen()
    expect(await screen.findByText(mockedSuggestedCities[1].nom)).toBeOnTheScreen()
    expect(
      screen.getByRole('button', { name: `Villes - ${mockedSuggestedCities[0].nom}` })
    ).toBeOnTheScreen()
  })

  it('should reset the search input when pressing the reset icon', async () => {
    mockServer.universalGet<CitiesResponse>(CITIES_API_URL, mockedSuggestedCities)
    render(reactQueryProviderHOC(<CitySearchInput />))

    const input = screen.getByTestId('Entrée pour la ville')
    await user.type(input, POSTAL_CODE)

    const resetIcon = screen.getByTestId('Réinitialiser la recherche')
    await user.press(resetIcon)

    await waitForScreenToBeLoaded()

    expect(input.props.value).toBe('')
  })

  it('keeps the selected city accessible until the postal code is cleared', async () => {
    mockServer.universalGet<CitiesResponse>(CITIES_API_URL, mockedSuggestedCities)
    render(reactQueryProviderHOC(<ControlledCitySearchInput />))

    const input = screen.getByTestId('Entrée pour la ville')
    await user.type(input, POSTAL_CODE)
    await user.press(await screen.findByRole('button', { name: 'Villes - City 1' }))

    expect(screen.getByRole('button', { name: 'Villes - City 1' })).toHaveAccessibilityState({
      selected: true,
    })
    expect(screen.getByRole('button', { name: 'Villes - City 2' })).toHaveAccessibilityState({
      selected: false,
    })
    expect(input.props.accessibilityLabel).toContain('Ville sélectionnée\u00a0: City 1')

    await user.press(screen.getByRole('button', { name: 'Villes - City 2' }))

    expect(screen.getByRole('button', { name: 'Villes - City 2' })).toHaveAccessibilityState({
      selected: true,
    })

    await user.press(screen.getByTestId('Réinitialiser la recherche'))

    expect(screen.queryByRole('button', { name: 'Villes - City 2' })).not.toBeOnTheScreen()
    expect(input.props.accessibilityLabel).not.toContain('Ville sélectionnée\u00a0: City 2')
  })

  it('displays a prefilled city as a selected option', () => {
    mockServer.universalGet<CitiesResponse>(CITIES_API_URL, mockedSuggestedCities)
    const city = { name: 'Paris', code: '', postalCode: '75001', departementCode: '75' }
    render(reactQueryProviderHOC(<ControlledCitySearchInput initialCity={city} />))

    expect(screen.getByRole('button', { name: 'Villes - Paris' })).toHaveAccessibilityState({
      selected: true,
    })
    expect(screen.getByTestId('Entrée pour la ville').props.accessibilityLabel).toContain(
      'Ville sélectionnée\u00a0: Paris'
    )
  })

  it('announces the selected city on iOS', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'ios')
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility')
    try {
      mockServer.universalGet<CitiesResponse>(CITIES_API_URL, mockedSuggestedCities)
      render(reactQueryProviderHOC(<ControlledCitySearchInput />))

      await user.type(screen.getByTestId('Entrée pour la ville'), POSTAL_CODE)
      await user.press(await screen.findByRole('button', { name: 'Villes - City 1' }))

      expect(announce).toHaveBeenCalledWith('Ville sélectionnée\u00a0: City 1')
    } finally {
      announce.mockRestore()
      platform.restore()
    }
  })
})

function ControlledCitySearchInput({ initialCity }: { initialCity?: SuggestedCity }) {
  const [city, setCity] = useState(initialCity)
  return <CitySearchInput city={city} onCitySelected={setCity} />
}

const waitForScreenToBeLoaded = () => {
  return screen.findByText('Indique ton code postal et choisis ta ville', { hidden: true })
}
