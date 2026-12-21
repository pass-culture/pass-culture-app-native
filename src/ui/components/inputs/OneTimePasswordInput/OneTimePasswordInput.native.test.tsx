import React, { useState } from 'react'
import { Platform } from 'react-native'

import { fireEvent, render, screen, userEvent } from 'tests/utils'

import { OneTimePasswordInput } from './OneTimePasswordInput'

const user = userEvent.setup()

const LABEL = 'Saisis le code de vérification'
const INVALID_CHARACTER_MESSAGE = 'Le code ne doit contenir que des chiffres'

const getInput = (position: number, numberOfInputs = 6) =>
  screen.getByLabelText(`${LABEL} - caractère ${position} sur ${numberOfInputs}`)

const renderOneTimePasswordInput = ({
  initialCode = [],
  ...props
}: Partial<React.ComponentProps<typeof OneTimePasswordInput>> & {
  initialCode?: string[]
} = {}) => {
  const onCodeChange = jest.fn()

  const OneTimePasswordInputWithState = () => {
    const [code, setCode] = useState(initialCode)
    const handleCodeChange = (nextCode: string[]) => {
      setCode(nextCode)
      onCodeChange(nextCode)
    }
    return (
      <OneTimePasswordInput label={LABEL} code={code} onCodeChange={handleCodeChange} {...props} />
    )
  }

  render(<OneTimePasswordInputWithState />)

  return { onCodeChange }
}

describe('OneTimePasswordInput', () => {
  it('should render 6 inputs by default', () => {
    renderOneTimePasswordInput()

    expect(screen.getAllByLabelText(new RegExp(`${LABEL} - caractère`))).toHaveLength(6)
  })

  it('should render as many inputs as requested', () => {
    renderOneTimePasswordInput({ numberOfInputs: 4 })

    expect(screen.getAllByLabelText(new RegExp(`${LABEL} - caractère`))).toHaveLength(4)
  })

  it('should display the format according to the number of inputs', () => {
    renderOneTimePasswordInput({ numberOfInputs: 8 })

    expect(screen.getByText('Format : 53829953', { includeHiddenElements: true })).toBeOnTheScreen()
  })

  describe.each(['ios', 'android'] as const)('on %s', (os) => {
    const originalPlatform = Platform.OS

    beforeEach(() => {
      Platform.OS = os
    })

    afterAll(() => {
      Platform.OS = originalPlatform
    })

    describe('typing', () => {
      it('should set the typed digit in the input', async () => {
        const { onCodeChange } = renderOneTimePasswordInput()

        await user.type(getInput(2), '7')

        expect(onCodeChange).toHaveBeenLastCalledWith(['', '7', '', '', '', ''])
      })

      it('should replace the digit of a filled input', async () => {
        const { onCodeChange } = renderOneTimePasswordInput({
          initialCode: ['1', '2', '3', '4', '5', '6'],
        })

        await user.type(getInput(1), '9')

        expect(onCodeChange).toHaveBeenLastCalledWith(['9', '2', '3', '4', '5', '6'])
      })

      it('should display a non-digit character in upper case with an error', async () => {
        const { onCodeChange } = renderOneTimePasswordInput()

        await user.type(getInput(1), 'a')

        expect(onCodeChange).toHaveBeenLastCalledWith(['A', '', '', '', '', ''])
        expect(getInput(1)).toHaveDisplayValue('A')
        expect(
          screen.getByText(INVALID_CHARACTER_MESSAGE, { includeHiddenElements: true })
        ).toBeOnTheScreen()
      })

      it('should hide the non-digit error once the character is replaced by a digit', async () => {
        renderOneTimePasswordInput()

        await user.type(getInput(1), 'a')
        await user.type(getInput(1), '1')

        expect(
          screen.queryByText(INVALID_CHARACTER_MESSAGE, { includeHiddenElements: true })
        ).not.toBeOnTheScreen()
      })

      it('should hide the non-digit error once the character is erased', async () => {
        renderOneTimePasswordInput()

        await user.type(getInput(1), 'a')
        await user.type(getInput(1), '{Backspace}')

        expect(
          screen.queryByText(INVALID_CHARACTER_MESSAGE, { includeHiddenElements: true })
        ).not.toBeOnTheScreen()
      })
    })

    describe('pasting', () => {
      it.each`
        case                                                  | position | pastedText
        ${'from the first input wherever the code is pasted'} | ${4}     | ${'123456'}
        ${'with only the digits fitting in the inputs'}       | ${1}     | ${'123456789'}
        ${'without the spaces of the pasted code'}            | ${1}     | ${' 123 456 '}
      `('should fill the inputs $case', async ({ position, pastedText }) => {
        const { onCodeChange } = renderOneTimePasswordInput()

        await user.paste(getInput(position), pastedText)

        expect(onCodeChange).toHaveBeenLastCalledWith(['1', '2', '3', '4', '5', '6'])
      })

      it('should replace the whole code when pasting a shorter code', async () => {
        const { onCodeChange } = renderOneTimePasswordInput({
          initialCode: ['1', '2', '3', '4', '5', '6'],
        })

        await user.paste(getInput(5), '987')

        expect(onCodeChange).toHaveBeenLastCalledWith(['9', '8', '7', '', '', ''])
      })

      it('should display the non-digit characters of a pasted code in upper case with an error', async () => {
        const { onCodeChange } = renderOneTimePasswordInput()

        await user.paste(getInput(1), '12a456')

        expect(onCodeChange).toHaveBeenLastCalledWith(['1', '2', 'A', '4', '5', '6'])
        expect(
          screen.getByText(INVALID_CHARACTER_MESSAGE, { includeHiddenElements: true })
        ).toBeOnTheScreen()
      })
    })

    describe('erasing', () => {
      it('should erase the character of a filled input only once', async () => {
        const { onCodeChange } = renderOneTimePasswordInput({
          initialCode: ['1', '2', '3', '4', '5', '6'],
        })

        await user.type(getInput(3), '{Backspace}')

        expect(onCodeChange).toHaveBeenCalledTimes(1)
        expect(onCodeChange).toHaveBeenCalledWith(['1', '2', '', '4', '5', '6'])
      })

      it('should erase the previous character when erasing an empty input', async () => {
        const { onCodeChange } = renderOneTimePasswordInput({
          initialCode: ['1', '2', '', '', '', ''],
        })

        await user.type(getInput(3), '{Backspace}')

        expect(onCodeChange).toHaveBeenCalledTimes(1)
        expect(onCodeChange).toHaveBeenCalledWith(['1', '', '', '', '', ''])
      })

      it('should erase the last character when erasing the first input while empty', async () => {
        const { onCodeChange } = renderOneTimePasswordInput({
          initialCode: ['', '2', '3', '4', '5', '6'],
        })

        await user.type(getInput(1), '{Backspace}')

        expect(onCodeChange).toHaveBeenLastCalledWith(['', '2', '3', '4', '5', ''])
      })

      it('should do nothing when erasing while all inputs are empty', async () => {
        const { onCodeChange } = renderOneTimePasswordInput()

        await user.type(getInput(3), '{Backspace}')

        expect(onCodeChange).not.toHaveBeenCalled()
      })
    })
  })

  // On iOS, the focus moves to the next input after a delay: when typing fast, the next keys and the
  // focus events of the previous inputs are received late. Each key press is followed by its text change.
  describe('fast typing on iOS', () => {
    const pressKey = (position: number, key: string, text: string) => {
      fireEvent(getInput(position), 'keyPress', {
        nativeEvent: { key },
        preventDefault: () => undefined,
      })
      fireEvent.changeText(getInput(position), text)
    }
    const focus = (position: number) => fireEvent(getInput(position), 'focus')

    it('should enter the keys received by the previous input in the next inputs', () => {
      const { onCodeChange } = renderOneTimePasswordInput()

      focus(1)
      pressKey(1, '1', '1')
      pressKey(1, '2', '12')
      pressKey(1, '3', '123')

      expect(onCodeChange).toHaveBeenLastCalledWith(['1', '2', '3', '', '', ''])
      expect(getInput(1)).toHaveDisplayValue('1')
    })

    it('should not move the cursor back when the focus of a previous input is received late', () => {
      const { onCodeChange } = renderOneTimePasswordInput()

      focus(1)
      pressKey(1, '1', '1')
      pressKey(1, '2', '12')
      focus(2)
      pressKey(2, '3', '3')

      expect(onCodeChange).toHaveBeenLastCalledWith(['1', '2', '3', '', '', ''])
    })

    it('should enter the keys in the input focused by the user', () => {
      const { onCodeChange } = renderOneTimePasswordInput()

      focus(1)
      pressKey(1, '1', '1')
      focus(5)
      pressKey(5, '5', '5')

      expect(onCodeChange).toHaveBeenLastCalledWith(['1', '', '', '', '5', ''])
    })

    it('should loop back to the first input', () => {
      const { onCodeChange } = renderOneTimePasswordInput({
        initialCode: ['1', '2', '3', '4', '5', ''],
      })

      focus(6)
      pressKey(6, '6', '6')
      pressKey(6, '7', '67')

      expect(onCodeChange).toHaveBeenLastCalledWith(['7', '2', '3', '4', '5', '6'])
    })

    it('should enter the character already in the input', () => {
      const { onCodeChange } = renderOneTimePasswordInput({
        initialCode: ['1', '1', '', '', '', ''],
      })

      focus(1)
      pressKey(1, '1', '1')
      pressKey(1, '1', '11')
      pressKey(1, '2', '112')

      expect(onCodeChange).toHaveBeenLastCalledWith(['1', '1', '2', '', '', ''])
    })

    it('should erase one character per backspace received by the previous input', () => {
      const { onCodeChange } = renderOneTimePasswordInput({
        initialCode: ['1', '2', '3', '4', '5', '6'],
      })

      focus(6)
      pressKey(6, 'Backspace', '')
      fireEvent(getInput(6), 'keyPress', {
        nativeEvent: { key: 'Backspace' },
        preventDefault: () => undefined,
      })
      fireEvent(getInput(6), 'keyPress', {
        nativeEvent: { key: 'Backspace' },
        preventDefault: () => undefined,
      })

      expect(onCodeChange).toHaveBeenCalledTimes(3)
      expect(onCodeChange).toHaveBeenLastCalledWith(['1', '2', '3', '', '', ''])
    })

    it('should fill the inputs from the first one when pasting, without key press', () => {
      const { onCodeChange } = renderOneTimePasswordInput()

      focus(4)
      fireEvent.changeText(getInput(4), '123456')

      expect(onCodeChange).toHaveBeenLastCalledWith(['1', '2', '3', '4', '5', '6'])
    })
  })

  describe('errors', () => {
    it('should display the given error message', () => {
      renderOneTimePasswordInput({ errorMessage: 'Le code renseigné est incorrect' })

      expect(
        screen.getByText('Le code renseigné est incorrect', { includeHiddenElements: true })
      ).toBeOnTheScreen()
    })

    it('should display the non-digit error instead of the given error message', async () => {
      renderOneTimePasswordInput({ errorMessage: 'Le code renseigné est incorrect' })

      await user.type(getInput(1), 'a')

      expect(
        screen.getByText(INVALID_CHARACTER_MESSAGE, { includeHiddenElements: true })
      ).toBeOnTheScreen()
      expect(
        screen.queryByText('Le code renseigné est incorrect', { includeHiddenElements: true })
      ).not.toBeOnTheScreen()
    })
  })

  describe('required indicator', () => {
    it('should display "Obligatoire" when explicitly requested', () => {
      renderOneTimePasswordInput({ requiredIndicator: 'explicit' })

      expect(screen.getByText('Obligatoire', { includeHiddenElements: true })).toBeOnTheScreen()
    })

    it('should display the required symbol when requested', () => {
      renderOneTimePasswordInput({ requiredIndicator: 'symbol' })

      expect(screen.getByText(`${LABEL} *`, { includeHiddenElements: true })).toBeOnTheScreen()
    })
  })
})
