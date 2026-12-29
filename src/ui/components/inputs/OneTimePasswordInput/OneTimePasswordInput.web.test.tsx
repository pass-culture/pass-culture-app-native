import React, { useState } from 'react'

import { fireEvent, render, screen, userEvent } from 'tests/utils/web'

import { OneTimePasswordInput } from './OneTimePasswordInput'

const user = userEvent.setup()

const LABEL = 'Saisis le code de vérification'

const getInput = (position: number) =>
  screen.getByLabelText(`${LABEL} - caractère ${position} sur 6`)

const renderOneTimePasswordInput = (initialCode: string[] = [], errorMessage?: string) => {
  const onCodeChange = jest.fn()

  const OneTimePasswordInputWithState = () => {
    const [code, setCode] = useState(initialCode)
    const handleCodeChange = (nextCode: string[]) => {
      setCode(nextCode)
      onCodeChange(nextCode)
    }
    return (
      <OneTimePasswordInput
        label={LABEL}
        code={code}
        onCodeChange={handleCodeChange}
        errorMessage={errorMessage}
      />
    )
  }

  render(<OneTimePasswordInputWithState />)

  return { onCodeChange }
}

describe('OneTimePasswordInput - web', () => {
  it('should focus the next input after typing a digit', async () => {
    renderOneTimePasswordInput()

    await user.click(getInput(1))
    await user.keyboard('1')

    expect(getInput(2)).toHaveFocus()
  })

  it('should focus the next input after typing the character already in the input', async () => {
    const { onCodeChange } = renderOneTimePasswordInput(['4', '4', '', '', '', ''])

    await user.click(getInput(1))
    await user.keyboard('44')

    expect(getInput(3)).toHaveFocus()

    await user.keyboard('4')

    expect(onCodeChange).toHaveBeenLastCalledWith(['4', '4', '4', '', '', ''])
  })

  it('should display a non-digit character in upper case and focus the next input', async () => {
    renderOneTimePasswordInput()

    await user.click(getInput(1))
    await user.keyboard("a'")

    expect(getInput(1)).toHaveValue('A')
    expect(getInput(2)).toHaveValue("'")
    expect(getInput(3)).toHaveFocus()
    expect(screen.getByText('Le code ne doit contenir que des chiffres')).toBeInTheDocument()
  })

  it('should render the error message in an alert so that screen readers announce it', () => {
    renderOneTimePasswordInput([], 'Le code renseigné est incorrect')

    expect(screen.getByRole('alert')).toHaveTextContent('Le code renseigné est incorrect')
  })

  it('should go back to the first input and replace its digit when typing after the last one', async () => {
    const { onCodeChange } = renderOneTimePasswordInput()

    await user.click(getInput(1))
    await user.keyboard('1234567')

    expect(onCodeChange).toHaveBeenLastCalledWith(['7', '2', '3', '4', '5', '6'])
    expect(getInput(2)).toHaveFocus()
  })

  it('should focus the last input after pasting a complete code', async () => {
    renderOneTimePasswordInput()

    await user.click(getInput(3))
    await user.paste('123456')

    expect(getInput(6)).toHaveFocus()
  })

  it('should focus the first empty input after pasting a partial code', async () => {
    renderOneTimePasswordInput()

    await user.click(getInput(5))
    await user.paste('12')

    expect(getInput(3)).toHaveFocus()
  })

  it('should erase the digits one after the other when keeping backspace pressed', async () => {
    const { onCodeChange } = renderOneTimePasswordInput(['1', '2', '3', '', '', ''])

    await user.click(getInput(4))
    await user.keyboard('{Backspace}{Backspace}{Backspace}')

    expect(onCodeChange).toHaveBeenLastCalledWith(['', '', '', '', '', ''])
  })

  it('should move to the previous input after erasing a digit', async () => {
    const { onCodeChange } = renderOneTimePasswordInput(['1', '2', '3', '4', '5', '6'])

    await user.click(getInput(3))
    await user.keyboard('{Backspace}')

    expect(onCodeChange).toHaveBeenLastCalledWith(['1', '2', '', '4', '5', '6'])
    expect(getInput(2)).toHaveFocus()
  })

  it('should go on erasing from the last input after the first one', async () => {
    const { onCodeChange } = renderOneTimePasswordInput(['1', '2', '3', '4', '5', '6'])

    await user.click(getInput(3))
    await user.keyboard('{Backspace}{Backspace}{Backspace}')

    expect(onCodeChange).toHaveBeenLastCalledWith(['', '', '', '4', '5', '6'])
    expect(getInput(6)).toHaveFocus()

    await user.keyboard('{Backspace}{Backspace}{Backspace}')

    expect(onCodeChange).toHaveBeenLastCalledWith(['', '', '', '', '', ''])
  })

  it('should move to the previous input when the text is erased without a backspace key press', async () => {
    const { onCodeChange } = renderOneTimePasswordInput(['1', '2', '3', '', '', ''])

    await user.click(getInput(3))
    fireEvent.change(getInput(3), { target: { value: '' } })

    expect(onCodeChange).toHaveBeenLastCalledWith(['1', '2', '', '', '', ''])
    expect(getInput(2)).toHaveFocus()
  })
})
