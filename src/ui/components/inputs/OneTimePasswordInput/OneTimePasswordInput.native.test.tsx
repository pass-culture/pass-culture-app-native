import React, { useState } from 'react'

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

    describe('when typing the character already in the input', () => {
      const pressKey = (position: number, key: string) =>
        fireEvent(getInput(position), 'keyPress', {
          nativeEvent: { key },
          preventDefault: () => undefined,
        })

      it('should move to the next input without any text change, as on Android', () => {
        const { onCodeChange } = renderOneTimePasswordInput({
          initialCode: ['4', '', '', '', '', ''],
        })

        pressKey(1, '4')
        fireEvent.changeText(getInput(1), '45')

        expect(onCodeChange).toHaveBeenLastCalledWith(['4', '5', '', '', '', ''])
      })

      it('should ignore the text change following the key press, as on iOS', () => {
        const { onCodeChange } = renderOneTimePasswordInput({
          initialCode: ['4', '', '', '', '', ''],
        })

        pressKey(1, '4')
        fireEvent.changeText(getInput(1), '4')

        expect(onCodeChange).toHaveBeenCalledTimes(1)
        expect(onCodeChange).toHaveBeenCalledWith(['4', '', '', '', '', ''])
      })

      it('should enter the same character in the next input when typing it again fast', () => {
        const { onCodeChange } = renderOneTimePasswordInput({
          initialCode: ['4', '', '', '', '', ''],
        })

        pressKey(1, '4')
        fireEvent.changeText(getInput(1), '4')
        pressKey(1, '4')
        fireEvent.changeText(getInput(1), '44')

        expect(onCodeChange).toHaveBeenLastCalledWith(['4', '4', '', '', '', ''])
      })

      it('should enter it only once when the cursor is next to it', async () => {
        const { onCodeChange } = renderOneTimePasswordInput({
          initialCode: ['4', '', '', '', '', ''],
        })

        await user.type(getInput(1), '4')

        expect(onCodeChange).toHaveBeenCalledTimes(1)
        expect(onCodeChange).toHaveBeenCalledWith(['4', '', '', '', '', ''])
      })
    })

    it('should enter a character only once when its key press comes after the text change, as on Android', () => {
      const { onCodeChange } = renderOneTimePasswordInput({
        initialCode: ['4', '', '', '', '', ''],
      })

      fireEvent.changeText(getInput(1), '5')
      fireEvent(getInput(1), 'keyPress', {
        nativeEvent: { key: '5' },
        preventDefault: () => undefined,
      })

      expect(onCodeChange).toHaveBeenCalledTimes(1)
      expect(onCodeChange).toHaveBeenCalledWith(['5', '', '', '', '', ''])
    })

    // In tests, as on iOS when typing fast, the focus does not move before the next characters are typed
    describe('when the focus is late', () => {
      it('should enter each typed character in the next input', async () => {
        const { onCodeChange } = renderOneTimePasswordInput()

        await user.type(getInput(3), '123')

        expect(onCodeChange).toHaveBeenLastCalledWith(['', '', '1', '2', '3', ''])
        expect(getInput(3)).toHaveDisplayValue('1')
      })

      it('should enter the same typed characters in the next inputs', async () => {
        const { onCodeChange } = renderOneTimePasswordInput()

        await user.type(getInput(1), '1122')

        expect(onCodeChange).toHaveBeenLastCalledWith(['1', '1', '2', '2', '', ''])
      })

      it('should go on typing from the first input after the last one', async () => {
        const { onCodeChange } = renderOneTimePasswordInput()

        await user.type(getInput(5), '1234')

        expect(onCodeChange).toHaveBeenLastCalledWith(['3', '4', '', '', '1', '2'])
      })

      it('should erase the previous characters one after the other', async () => {
        const { onCodeChange } = renderOneTimePasswordInput({
          initialCode: ['1', '2', '3', '4', '5', '6'],
        })

        await user.type(getInput(6), '{Backspace}{Backspace}{Backspace}')

        expect(onCodeChange).toHaveBeenLastCalledWith(['1', '2', '3', '', '', ''])
      })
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
