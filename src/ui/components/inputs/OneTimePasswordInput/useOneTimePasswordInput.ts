import Clipboard from '@react-native-clipboard/clipboard'
import { useLayoutEffect, useRef, useState } from 'react'
import { Platform, TextInput as RNTextInput } from 'react-native'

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

const getCleanText = (text: string) => text.toUpperCase().replaceAll(/\s/g, '')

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

  // iOS only, see handleIosKeyPress
  const latestCharactersRef = useRef(characters)
  const cursorRef = useRef(0)
  const pendingFocusesRef = useRef<number[]>([])
  const inputsWithIgnoredChangeRef = useRef(new Set<number>())

  useLayoutEffect(() => {
    latestCharactersRef.current = characters
  })

  const setInputRef = (index: number, ref: RNTextInput | null) => {
    inputRefs.current[index] = ref
  }

  const focusInput = (index: number) => inputRefs.current[index]?.focus()

  // Inputs loop: after the last one comes the first one, before the first one comes the last one
  const getNextIndex = (index: number) => (index + 1) % numberOfInputs
  const getPreviousIndex = (index: number) => (index - 1 + numberOfInputs) % numberOfInputs
  const focusNextInput = (index: number) => focusInput(getNextIndex(index))

  const handleChangeText = (index: number, text: string) => {
    if (Platform.OS === 'ios') {
      // The key press has already been handled
      if (inputsWithIgnoredChangeRef.current.delete(index)) return
      // No key press before this text change: the code was pasted
      void handleIosPaste(text)
      return
    }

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

    pasteCode(enteredCharacters)
  }

  // A pasted code always fills the inputs from the first one
  const pasteCode = (enteredCharacters: string[]) => {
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
    if (Platform.OS === 'ios') return handleIosKeyPress(index, key)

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

  // On iOS, the focus moves to the next input after a delay: when typing fast, the next keys are still
  // received by the previous input. So the keys are entered at the cursor (the input the focus moves to),
  // whatever the input receiving them, and the code is read from a ref, up to date before the next render.
  // iOS always sends the key press before the text change, except for a paste (handled in handleChangeText).
  // The inputs have a maxLength of 1 on iOS: the text of a filled input does not change when a key is pressed
  // without its character selected, so a key press is not always followed by a text change.
  const setIosCode = (nextCharacters: string[], nextCursor: number) => {
    latestCharactersRef.current = nextCharacters
    onCodeChange(nextCharacters)
    cursorRef.current = nextCursor
    pendingFocusesRef.current.push(nextCursor)
    focusInput(nextCursor)
  }

  const handleIosKeyPress = (index: number, key: string) => {
    const latestCharacters = latestCharactersRef.current
    const cursor = cursorRef.current

    if (key === 'Backspace') {
      // Erasing an empty input does not change its text
      if (latestCharacters[index] !== '') inputsWithIgnoredChangeRef.current.add(index)
      if (latestCharacters.every((character) => character === '')) return true

      const indexToErase = latestCharacters[cursor] === '' ? getPreviousIndex(cursor) : cursor
      setIosCode(setCharacter(latestCharacters, indexToErase, ''), getPreviousIndex(cursor))
      return true
    }

    const enteredText = getCleanText(key)
    if (enteredText === '') return true

    inputsWithIgnoredChangeRef.current.add(index)

    // A code inserted by the keyboard (e.g. the code received by SMS) is sent whole in the key press,
    // before maxLength cuts it
    if (key.length > 1) {
      pasteIosCode(enteredText)
      return true
    }

    setIosCode(setCharacter(latestCharacters, cursor, enteredText), getNextIndex(cursor))
    return true
  }

  // maxLength cuts a pasted code to its first character: the whole code is read from the clipboard
  const handleIosPaste = async (text: string) => {
    const enteredText = getCleanText(text)
    if (enteredText === '') return

    const clipboardText = getCleanText(await Clipboard.getString())
    pasteIosCode(clipboardText.startsWith(enteredText) ? clipboardText : enteredText)
  }

  const pasteIosCode = (text: string) => {
    const pastedCharacters = Array.from(text).slice(0, numberOfInputs)
    setIosCode(
      normalizeCode(pastedCharacters, numberOfInputs),
      Math.min(pastedCharacters.length, numberOfInputs - 1)
    )
  }

  // The focus moved by the user (not by setIosCode) sets the cursor
  const handleFocus = (index: number) => {
    setFocusedIndex(index)
    // A text change always comes right after its key press, before any focus: the key presses not
    // followed by a text change (because of maxLength) must not ignore a later paste
    inputsWithIgnoredChangeRef.current.clear()

    const pendingFocuses = pendingFocusesRef.current
    const pendingFocusPosition = pendingFocuses.indexOf(index)
    if (pendingFocusPosition === -1) {
      cursorRef.current = index
      pendingFocusesRef.current = []
    } else {
      pendingFocusesRef.current = pendingFocuses.slice(pendingFocusPosition + 1)
    }
  }

  const handleBlur = () => setFocusedIndex(null)

  return {
    characters,
    hasInvalidCharacter,
    focusedIndex,
    handleFocus,
    handleBlur,
    setInputRef,
    handleChangeText,
    handleKeyPress,
  }
}
