import { useRef, useState } from 'react'
import { TextInput as RNTextInput } from 'react-native'

type UseOneTimePasswordInputParams = {
  code: string[]
  numberOfInputs: number
  onCodeChange: (code: string[]) => void
}

const normalizeCode = (code: string[], numberOfInputs: number) =>
  Array.from({ length: numberOfInputs }, (_, index) => code[index] ?? '')

const setCharacter = (characters: string[], index: number, character: string) =>
  characters.map((currentCharacter, currentIndex) =>
    currentIndex === index ? character : currentCharacter
  )

// Non-digit characters are kept so the user sees what they entered, along with an error
export const isInvalidCharacter = (character: string) => character !== '' && !/^\d$/.test(character)

// The character of an input is selected on focus, so what the user enters replaces it.
// If the cursor was moved next to it, the input contains both characters: we only keep the new one.
const getEnteredText = (text: string, currentCharacter: string) => {
  const upperCaseText = text.toUpperCase()
  const enteredText =
    currentCharacter && upperCaseText.length === 2 && upperCaseText.includes(currentCharacter)
      ? upperCaseText.replace(currentCharacter, '')
      : upperCaseText

  return enteredText.replaceAll(/\s/g, '')
}

export const useOneTimePasswordInput = ({
  code,
  numberOfInputs,
  onCodeChange,
}: UseOneTimePasswordInputParams) => {
  const inputRefs = useRef<Array<RNTextInput | null>>([])
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)

  const characters = normalizeCode(code, numberOfInputs)
  const hasInvalidCharacter = characters.some(isInvalidCharacter)

  const setInputRef = (index: number, ref: RNTextInput | null) => {
    inputRefs.current[index] = ref
  }

  const focusInput = (index: number) => inputRefs.current[index]?.focus()

  // Inputs loop: after the last one comes the first one, before the first one comes the last one
  const focusNextInput = (index: number) => focusInput((index + 1) % numberOfInputs)
  const getPreviousIndex = (index: number) => (index - 1 + numberOfInputs) % numberOfInputs

  const handleChangeText = (index: number, text: string) => {
    // Erasing without a backspace key press (e.g. hardware keyboard on Android, which does not trigger onKeyPress).
    // Also called on native right after handleBackspace on a filled input: both do the same thing.
    if (text === '') {
      if (characters[index] === '') return
      onCodeChange(setCharacter(characters, index, ''))
      focusInput(getPreviousIndex(index))
      return
    }

    const enteredCharacters = Array.from(getEnteredText(text, characters[index] ?? ''))
    if (enteredCharacters.length === 0) return

    const isTyping = enteredCharacters.length === 1
    if (isTyping) {
      onCodeChange(setCharacter(characters, index, enteredCharacters[0] ?? ''))
      focusNextInput(index)
      return
    }

    // A pasted code always fills the inputs from the first one
    const pastedCharacters = enteredCharacters.slice(0, numberOfInputs)
    onCodeChange(normalizeCode(pastedCharacters, numberOfInputs))
    focusInput(Math.min(pastedCharacters.length, numberOfInputs - 1))
  }

  // Each backspace erases one character and moves to the previous input (from the first one, back to the last one):
  // - on a filled input, it erases its character
  // - on an empty input, it erases the character of the previous input
  const handleBackspace = (index: number) => {
    if (characters.every((character) => character === '')) return

    const previousIndex = getPreviousIndex(index)
    const indexToErase = characters[index] === '' ? previousIndex : index

    onCodeChange(setCharacter(characters, indexToErase, ''))
    focusInput(previousIndex)
  }

  // Returns true when the key is fully handled here, so the input must not handle it too
  const handleKeyPress = (index: number, key: string) => {
    if (key === 'Backspace') {
      handleBackspace(index)
      return true
    }

    // Typing the character already in the input does not change its text: onChangeText is not called
    const isSameCharacter = key.length === 1 && key.toUpperCase() === characters[index]
    if (isSameCharacter) {
      focusNextInput(index)
      return true
    }

    return false
  }

  return {
    characters,
    hasInvalidCharacter,
    focusedIndex,
    setFocusedIndex,
    setInputRef,
    handleChangeText,
    handleKeyPress,
  }
}
