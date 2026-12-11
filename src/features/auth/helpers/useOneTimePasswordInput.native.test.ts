import { act, renderHook } from 'tests/utils'

import { useOneTimePasswordInput } from './useOneTimePasswordInput'

const COMPLETE_CODE = ['1', '2', '3', '4', '5', '6']

describe('useOneTimePasswordInput', () => {
  it('should start with an empty incomplete code', () => {
    const { result } = renderHook(() => useOneTimePasswordInput({ numberOfInputs: 6 }))

    expect(result.current.code).toEqual([])
    expect(result.current.isCodeComplete).toBe(false)
  })

  it('should update the code', () => {
    const { result } = renderHook(() => useOneTimePasswordInput({ numberOfInputs: 6 }))

    act(() => result.current.setCode(['1', '2', '3', '', '', '']))

    expect(result.current.code).toEqual(['1', '2', '3', '', '', ''])
  })

  it('should consider the code complete when all inputs contain a digit', () => {
    const { result } = renderHook(() => useOneTimePasswordInput({ numberOfInputs: 6 }))

    act(() => result.current.setCode(COMPLETE_CODE))

    expect(result.current.isCodeComplete).toBe(true)
  })

  it('should consider the code incomplete when an input is empty', () => {
    const { result } = renderHook(() => useOneTimePasswordInput({ numberOfInputs: 6 }))

    act(() => result.current.setCode(['1', '2', '3', '', '5', '6']))

    expect(result.current.isCodeComplete).toBe(false)
  })

  it('should consider the code incomplete when an input is not numeric', () => {
    const { result } = renderHook(() => useOneTimePasswordInput({ numberOfInputs: 6 }))

    act(() => result.current.setCode(['1', '2', 'A', '4', '5', '6']))

    expect(result.current.isCodeComplete).toBe(false)
  })

  it('should consider the code incomplete when its length differs from the number of inputs', () => {
    const { result } = renderHook(() => useOneTimePasswordInput({ numberOfInputs: 6 }))

    act(() => result.current.setCode(['1', '2', '3', '4', '5']))

    expect(result.current.isCodeComplete).toBe(false)

    act(() => result.current.setCode([...COMPLETE_CODE, '7']))

    expect(result.current.isCodeComplete).toBe(false)
  })

  it('should consider the code incomplete when the number of inputs changes', () => {
    const { result, rerender } = renderHook(
      ({ numberOfInputs }: { numberOfInputs: number }) =>
        useOneTimePasswordInput({ numberOfInputs }),
      { initialProps: { numberOfInputs: 6 } }
    )

    act(() => result.current.setCode(COMPLETE_CODE))
    rerender({ numberOfInputs: 8 })

    expect(result.current.isCodeComplete).toBe(false)
  })
})
