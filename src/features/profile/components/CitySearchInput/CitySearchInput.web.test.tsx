import React, { useState } from 'react'

import { CitySearchInput } from 'features/profile/components/CitySearchInput/CitySearchInput'
import { SuggestedCity } from 'libs/place/types'
import { setSettingsMock } from 'tests/settings/mockSettings'
import { checkAccessibilityFor, fireEvent, render, screen, userEvent } from 'tests/utils/web'

const mockCities = [
  { name: 'Paris', code: '75056', postalCode: '75001', departementCode: '75' },
  { name: 'Paris 1er', code: '75101', postalCode: '75001', departementCode: '75' },
]
let mockEmpty = false
jest.mock('libs/place/queries/useCitiesByPostalCodeQuery', () => ({
  useCitiesByPostalCodeQuery: (query: string) => ({
    data: query.length >= 5 && !mockEmpty ? mockCities : [],
    isSuccess: query.length >= 5,
    isLoading: false,
    isError: false,
  }),
}))

describe('CitySearchInput combobox', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    mockEmpty = false
    setSettingsMock({ patchSettingsWith: { ineligiblePostalCodes: [] } })
  })

  afterEach(() => jest.useRealTimers())

  it('keeps focus in the input, exposes its list and category, and selects with Enter', async () => {
    const onCitySelected = jest.fn()
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    render(<CitySearchInput onCitySelected={onCitySelected} />)
    const input = screen.getByRole('combobox')

    expect(input).toHaveAttribute('aria-expanded', 'false')

    await user.type(input, '75001')
    const list = screen.getByRole('listbox', { name: 'Villes' })

    expect(input).toHaveAttribute('aria-controls', list.id)
    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('group', { name: 'Villes' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('2 résultats disponibles.')
    expect(screen.getByRole('option', { name: 'Paris' })).toHaveAttribute('tabindex', '-1')

    await user.keyboard('{ArrowDown}{ArrowDown}')

    expect(input).toHaveFocus()
    expect(input).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Paris 1er' }).id
    )
    expect(screen.getByRole('option', { name: 'Paris 1er' })).toHaveStyle({
      outlineStyle: 'solid',
    })

    await user.keyboard('{Enter}')

    expect(onCitySelected).toHaveBeenLastCalledWith(mockCities[1])
    expect(input).toHaveFocus()
    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(input).not.toHaveAttribute('aria-activedescendant')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('has no basic accessibility issues with an open listbox before and after selection', async () => {
    jest.useRealTimers()
    const { container } = render(<ControlledCitySearchInput />)
    const input = screen.getByRole('combobox')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '75001' } })
    await screen.findByRole('listbox')

    expect(await checkAccessibilityFor(container)).toHaveNoViolations()

    fireEvent.click(screen.getByRole('option', { name: 'Paris' }))

    expect(await checkAccessibilityFor(container)).toHaveNoViolations()
  })

  it('keeps the list and selection visible after selecting a city, including after Escape and blur', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    render(<ControlledCitySearchInput />)
    const input = screen.getByRole('combobox')

    await user.type(input, '75001')
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')

    expect(screen.getByRole('listbox')).toBeVisible()
    expect(screen.getByRole('option', { name: 'Paris 1er' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    expect(screen.getByRole('option', { name: 'Paris' })).toHaveAttribute('aria-selected', 'false')
    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(input).toHaveAccessibleDescription('Ville sélectionnée\u00a0: Paris 1er')
    expect(screen.getByText('Ville sélectionnée : Paris 1er')).toHaveStyle({
      clipPath: 'inset(50%)',
    })
    expect(input).toHaveFocus()

    await user.keyboard('{ArrowDown}{Enter}')

    expect(screen.getByRole('option', { name: 'Paris' })).toHaveAttribute('aria-selected', 'true')
    expect(input).toHaveAccessibleDescription('Ville sélectionnée\u00a0: Paris')

    await user.keyboard('{Escape}')
    await user.tab()

    expect(screen.getByRole('listbox')).toBeVisible()
    expect(screen.getByRole('option', { name: 'Paris' })).toHaveAttribute('aria-selected', 'true')
    expect(input).toHaveAttribute('aria-expanded', 'true')

    await user.clear(input)

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(input).not.toHaveAttribute('aria-describedby')
  })

  it('displays a prefilled city as selected in the list even without a city code', () => {
    render(
      <ControlledCitySearchInput
        initialCity={{ name: 'Paris', code: '', postalCode: '75001', departementCode: '' }}
      />
    )

    expect(screen.getByRole('option', { name: 'Paris' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('option', { name: 'Paris 1er' })).toHaveAttribute(
      'aria-selected',
      'false'
    )
    expect(screen.getByRole('combobox')).toHaveAccessibleDescription(
      'Ville sélectionnée\u00a0: Paris'
    )
  })

  it('keeps a prefilled city selected in the list when its postal code is missing', () => {
    render(
      <ControlledCitySearchInput
        initialCity={{ name: 'Paris', code: '', postalCode: '', departementCode: '' }}
      />
    )

    expect(screen.getByRole('option', { name: 'Paris' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('combobox')).toHaveAccessibleDescription(
      'Ville sélectionnée\u00a0: Paris'
    )
  })

  it('resets the active suggestion on edits, closes with Escape, and reopens with arrows', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    render(<CitySearchInput />)
    const input = screen.getByRole('combobox')
    await user.type(input, '75001')
    await user.keyboard('{ArrowUp}')

    expect(input).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Paris 1er' }).id
    )

    fireEvent.change(input, { target: { value: '75' } })

    expect(input).not.toHaveAttribute('aria-activedescendant')
    expect(input).toHaveAttribute('aria-expanded', 'false')

    await user.clear(input)
    await user.type(input, '75001')
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(input).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    await user.tab()

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  function ControlledCitySearchInput({ initialCity }: { initialCity?: SuggestedCity }) {
    const [city, setCity] = useState(initialCity)
    return <CitySearchInput city={city} onCitySelected={setCity} />
  }

  it('announces an empty result set and does not expose an active descendant', async () => {
    mockEmpty = true
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    render(<CitySearchInput />)
    const input = screen.getByRole('combobox')
    await user.type(input, '75001')

    expect(screen.getByRole('status')).toHaveTextContent('Aucun résultat.')
    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(input).not.toHaveAttribute('aria-activedescendant')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
