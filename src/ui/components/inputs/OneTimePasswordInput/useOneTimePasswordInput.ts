import { useLayoutEffect, useRef, useState } from 'react'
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
// If the cursor was moved, the input contains its previous character next to what the user entered.
const getEnteredText = (text: string, currentCharacter: string) => {
  const upperCaseText = text.toUpperCase()
  let enteredText = upperCaseText
  if (currentCharacter && upperCaseText.startsWith(currentCharacter)) {
    enteredText = upperCaseText.slice(currentCharacter.length)
  } else if (currentCharacter && upperCaseText.endsWith(currentCharacter)) {
    enteredText = upperCaseText.slice(0, -currentCharacter.length)
  }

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

  // When typing fast, several events are handled before the next render: they all need the latest characters
  const charactersRef = useRef(characters)
  useLayoutEffect(() => {
    charactersRef.current = characters
  })

  // On iOS, the focus moves asynchronously: when typing fast, the next characters are still received by the input
  // the focus is leaving (a "late" input). They are entered in the input the focus is moving to (the cursor).
  const cursorRef = useRef(0)
  const lateInputsRef = useRef(new Set<number>())
  // Input where the character already in it was typed again: on iOS, a text change follows, it must be ignored
  const retypedInputRef = useRef<number | null>(null)

  const setInputRef = (index: number, ref: RNTextInput | null) => {
    inputRefs.current[index] = ref
  }

  const updateCharacters = (nextCharacters: string[]) => {
    charactersRef.current = nextCharacters
    onCodeChange(nextCharacters)
  }

  const moveFocus = (fromIndex: number, toIndex: number) => {
    if (fromIndex !== toIndex) lateInputsRef.current.add(fromIndex)
    cursorRef.current = toIndex
    inputRefs.current[toIndex]?.focus()
  }

  // Inputs loop: after the last one comes the first one, before the first one comes the last one
  const getNextIndex = (index: number) => (index + 1) % numberOfInputs
  const getPreviousIndex = (index: number) => (index - 1 + numberOfInputs) % numberOfInputs

  const typeCharacter = (index: number, character: string) => {
    updateCharacters(setCharacter(charactersRef.current, index, character.toUpperCase()))
    moveFocus(index, getNextIndex(index))
  }

  const handleChangeText = (index: number, text: string) => {
    if (retypedInputRef.current === index) {
      retypedInputRef.current = null
      // The text contains the character once, or twice if the cursor was next to it instead of selecting it
      const retypedCharacter = charactersRef.current[index] ?? ''
      const upperCaseText = text.toUpperCase()
      if (upperCaseText === retypedCharacter || upperCaseText === retypedCharacter.repeat(2)) return
    }

    if (lateInputsRef.current.has(index)) {
      // Erasing is handled by handleBackspace. Otherwise, the late input received a typed character, at its end.
      const typedCharacter = text.slice(-1)
      const hasTypedCharacter =
        text.toUpperCase() !== charactersRef.current[index] && typedCharacter.trim() !== ''
      if (hasTypedCharacter) typeCharacter(cursorRef.current, typedCharacter)
      return
    }

    // Erasing without a backspace key press (e.g. hardware keyboard on Android, which does not trigger onKeyPress)
    if (text === '') {
      if (charactersRef.current[index] === '') return
      updateCharacters(setCharacter(charactersRef.current, index, ''))
      moveFocus(index, getPreviousIndex(index))
      return
    }

    const enteredCharacters = Array.from(getEnteredText(text, charactersRef.current[index] ?? ''))
    if (enteredCharacters.length === 0) return

    const isTyping = enteredCharacters.length === 1
    if (isTyping) {
      typeCharacter(index, enteredCharacters[0] ?? '')
      return
    }

    // A pasted code always fills the inputs from the first one
    const pastedCharacters = enteredCharacters.slice(0, numberOfInputs)
    updateCharacters(normalizeCode(pastedCharacters, numberOfInputs))
    moveFocus(index, Math.min(pastedCharacters.length, numberOfInputs - 1))
  }

  // Each backspace erases one character and moves to the previous input (from the first one, back to the last one):
  // - on a filled input, it erases its character
  // - on an empty input, it erases the character of the previous input
  const handleBackspace = (index: number) => {
    const currentCharacters = charactersRef.current
    if (currentCharacters.every((character) => character === '')) return

    const previousIndex = getPreviousIndex(index)
    const indexToErase = currentCharacters[index] === '' ? previousIndex : index

    updateCharacters(setCharacter(currentCharacters, indexToErase, ''))
    moveFocus(index, previousIndex)
  }

  // Returns true when the key is fully handled here, so the input must not handle it too
  const handleKeyPress = (index: number, key: string) => {
    retypedInputRef.current = null
    const isLateInput = lateInputsRef.current.has(index)

    if (key === 'Backspace') {
      handleBackspace(isLateInput ? cursorRef.current : index)
      return true
    }

    // The character of the input is selected on focus: typing it again does not change the text,
    // so Android does not call onChangeText
    const isSameCharacter =
      !isLateInput && key.length === 1 && key.toUpperCase() === charactersRef.current[index]
    if (isSameCharacter) {
      typeCharacter(index, key)
      retypedInputRef.current = index
      return true
    }

    return false
  }

  const handleBlur = (index: number) => {
    lateInputsRef.current.delete(index)
    if (retypedInputRef.current === index) retypedInputRef.current = null
    setFocusedIndex(null)
  }

  return {
    characters,
    hasInvalidCharacter,
    focusedIndex,
    setFocusedIndex,
    handleBlur,
    setInputRef,
    handleChangeText,
    handleKeyPress,
  }
}
