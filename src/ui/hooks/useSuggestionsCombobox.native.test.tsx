import { AccessibilityInfo } from 'react-native'

import { act, renderHook } from 'tests/utils'
import { useSuggestionsCombobox } from 'ui/hooks/useSuggestionsCombobox'

const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility')

describe('native suggestions combobox', () => {
  beforeEach(() => jest.useFakeTimers())

  afterEach(() => jest.useRealTimers())

  it('announces settled results and empty results after editing without moving focus', () => {
    const { result, rerender } = renderHook(
      ({ keys, query, ready }: { keys: string[]; query: string; ready: boolean }) =>
        useSuggestionsCombobox({ keys, query, ready, onSelect: jest.fn() }),
      { initialProps: { keys: ['Paris'], query: '75001', ready: true } }
    )

    act(() => {
      result.current.onQueryChange()
    })
    act(() => jest.advanceTimersByTime(200))

    expect(announce).toHaveBeenLastCalledWith('1 résultat disponible.')
    expect(result.current.inputProps.role).toBe('combobox')
    expect(result.current.inputProps['aria-expanded']).toBe(true)

    rerender({ keys: [], query: '99999', ready: false })
    act(() => jest.advanceTimersByTime(200))

    expect(announce).toHaveBeenCalledTimes(1)

    rerender({ keys: [], query: '99999', ready: true })
    act(() => jest.advanceTimersByTime(200))

    expect(announce).toHaveBeenLastCalledWith('Aucun résultat.')
    expect(result.current.inputProps['aria-expanded']).toBe(false)
  })

  it('closes after touch selection and does not announce subsequent results while closed', () => {
    const onSelect = jest.fn()
    const { result } = renderHook(() =>
      useSuggestionsCombobox({ keys: ['Paris'], query: '75001', ready: true, onSelect })
    )
    act(() => result.current.onQueryChange())
    act(() => result.current.select('Paris'))
    act(() => jest.advanceTimersByTime(200))

    expect(onSelect).toHaveBeenCalledWith('Paris')
    expect(result.current.isOpen).toBe(false)
    expect(announce).not.toHaveBeenCalled()
  })
})
