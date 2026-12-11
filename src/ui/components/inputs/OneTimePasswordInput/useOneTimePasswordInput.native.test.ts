import { renderHook } from 'tests/utils'

import { useOneTimePasswordInput } from './useOneTimePasswordInput'

const EMPTY_CODE = ['', '', '', '']

type HookProps = { code: string[]; numberOfInputs: number }

const renderUseOneTimePasswordInput = (initialProps: HookProps) => {
  const onCodeChange = jest.fn()
  const focus = jest.fn()

  const hook = renderHook(
    (props: HookProps) => useOneTimePasswordInput({ ...props, onCodeChange }),
    {
      initialProps,
    }
  )

  Array.from({ length: initialProps.numberOfInputs }).forEach((_, index) => {
    hook.result.current.setInputRef(index, { focus: () => focus(index) } as never)
  })

  return { ...hook, onCodeChange, focus }
}

describe('useOneTimePasswordInput', () => {
  describe('values', () => {
    it('should fill missing values with empty strings', () => {
      const { result } = renderUseOneTimePasswordInput({ code: ['1', '2'], numberOfInputs: 4 })

      expect(result.current.values).toEqual(['1', '2', '', ''])
    })

    it('should truncate values to the number of inputs', () => {
      const { result } = renderUseOneTimePasswordInput({
        code: ['1', '2', '3', '4', '5'],
        numberOfInputs: 4,
      })

      expect(result.current.values).toEqual(['1', '2', '3', '4'])
    })

    it('should expose the indexes of non-digit values', () => {
      const { result } = renderUseOneTimePasswordInput({
        code: ['1', 'A', '', '4'],
        numberOfInputs: 4,
      })

      expect(result.current.invalidIndexes).toEqual([1])
    })
  })

  describe('handleChangeText', () => {
    it('should set the character at the given index and focus the next input', () => {
      const { result, onCodeChange, focus } = renderUseOneTimePasswordInput({
        code: ['1', '', '', ''],
        numberOfInputs: 4,
      })

      result.current.handleChangeText('2', 1)

      expect(onCodeChange).toHaveBeenCalledWith(['1', '2', '', ''])
      expect(focus).toHaveBeenCalledWith(2)
    })

    it('should focus the first input after entering a character in the last input', () => {
      const { result, focus } = renderUseOneTimePasswordInput({
        code: EMPTY_CODE,
        numberOfInputs: 4,
      })

      result.current.handleChangeText('4', 3)

      expect(focus).toHaveBeenCalledWith(0)
    })

    it('should keep the code and focus unchanged when the value is empty', () => {
      const { result, onCodeChange, focus } = renderUseOneTimePasswordInput({
        code: ['1', '2', '', ''],
        numberOfInputs: 4,
      })

      result.current.handleChangeText('', 1)

      expect(onCodeChange).toHaveBeenCalledWith(['1', '2', '', ''])
      expect(focus).not.toHaveBeenCalled()
    })

    it('should fill the code from the first input and focus the last pasted character when several characters are entered', () => {
      const { result, onCodeChange, focus } = renderUseOneTimePasswordInput({
        code: EMPTY_CODE,
        numberOfInputs: 4,
      })

      result.current.handleChangeText('12', 2)

      expect(onCodeChange).toHaveBeenCalledWith(['1', '2', '', ''])
      expect(focus).toHaveBeenCalledWith(1)
    })

    it('should use the updated number of inputs when pasting', () => {
      const { result, rerender, onCodeChange } = renderUseOneTimePasswordInput({
        code: ['', '', '', '', '', ''],
        numberOfInputs: 6,
      })

      rerender({ code: ['', '', '', '', '', '', '', ''], numberOfInputs: 8 })
      result.current.handleChangeText('12345678', 0)

      expect(onCodeChange).toHaveBeenCalledWith(['1', '2', '3', '4', '5', '6', '7', '8'])
    })
  })

  describe('handleBackspace', () => {
    it('should clear the current input without moving focus when it contains a value', () => {
      const { result, onCodeChange, focus } = renderUseOneTimePasswordInput({
        code: ['1', '2', '', ''],
        numberOfInputs: 4,
      })

      result.current.handleBackspace(1)

      expect(onCodeChange).toHaveBeenCalledWith(['1', '', '', ''])
      expect(focus).not.toHaveBeenCalled()
    })

    it('should clear and focus the previous input when the current input is empty', () => {
      const { result, onCodeChange, focus } = renderUseOneTimePasswordInput({
        code: ['1', '', '', ''],
        numberOfInputs: 4,
      })

      result.current.handleBackspace(1)

      expect(onCodeChange).toHaveBeenCalledWith(EMPTY_CODE)
      expect(focus).toHaveBeenCalledWith(0)
    })

    it('should keep the code and focus unchanged when the first input is empty', () => {
      const { result, onCodeChange, focus } = renderUseOneTimePasswordInput({
        code: EMPTY_CODE,
        numberOfInputs: 4,
      })

      result.current.handleBackspace(0)

      expect(onCodeChange).toHaveBeenCalledWith(EMPTY_CODE)
      expect(focus).not.toHaveBeenCalled()
    })
  })
})
