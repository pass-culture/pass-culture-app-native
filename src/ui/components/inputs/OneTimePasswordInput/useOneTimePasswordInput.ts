import { useRef, useState } from 'react'
import { TextInput as RNTextInput } from 'react-native'

type UseOneTimePasswordInputParams = {
  code: string[]
  numberOfInputs: number
  onCodeChange: (code: string[]) => void
}

type CodeUpdate = {
  values: string[]
  focusIndex: number | null
}

const normalizeValues = (values: string[], numberOfInputs: number) =>
  Array.from({ length: numberOfInputs }, (_, index) => values[index] ?? '')

const pasteCode = (inputValue: string, numberOfInputs: number): CodeUpdate => {
  const characters = inputValue.toUpperCase().slice(0, numberOfInputs).split('')

  return {
    values: normalizeValues(characters, numberOfInputs),
    focusIndex: characters.length === 0 ? null : characters.length - 1,
  }
}

const setCharacter = (
  values: string[],
  index: number,
  inputValue: string,
  numberOfInputs: number
): CodeUpdate => {
  const normalizedValue = inputValue.toUpperCase()

  if (!normalizedValue) return { values, focusIndex: null }

  if (normalizedValue.length > 1) return pasteCode(normalizedValue, numberOfInputs)

  const nextValues = [...values]
  nextValues[index] = normalizedValue

  return { values: nextValues, focusIndex: (index + 1) % numberOfInputs }
}

const removeCharacter = (values: string[], index: number): CodeUpdate => {
  const nextValues = [...values]

  if (nextValues[index]) {
    nextValues[index] = ''
    return { values: nextValues, focusIndex: null }
  }

  if (index === 0) return { values: nextValues, focusIndex: null }

  const previousIndex = index - 1
  nextValues[previousIndex] = ''

  return { values: nextValues, focusIndex: previousIndex }
}

const getInvalidIndexes = (values: string[]) =>
  values.reduce<number[]>((indexes, value, index) => {
    if (value !== '' && !/^\d$/.test(value)) indexes.push(index)
    return indexes
  }, [])

export const useOneTimePasswordInput = ({
  code,
  numberOfInputs,
  onCodeChange,
}: UseOneTimePasswordInputParams) => {
  const inputRefs = useRef<Array<RNTextInput | null>>([])
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)

  const values = normalizeValues(code, numberOfInputs)
  const invalidIndexes = getInvalidIndexes(values)

  const focusInput = (index: number | null) => {
    if (index === null) {
      return
    }

    inputRefs.current[index]?.focus()
  }

  const setInputRef = (index: number, ref: RNTextInput | null) => {
    inputRefs.current[index] = ref
  }

  const handleChangeText = (inputValue: string, index: number) => {
    const update = setCharacter(values, index, inputValue, numberOfInputs)

    onCodeChange(update.values)
    focusInput(update.focusIndex)
  }

  const handleBackspace = (index: number) => {
    const update = removeCharacter(values, index)

    onCodeChange(update.values)
    focusInput(update.focusIndex)
  }

  return {
    values,
    invalidIndexes,
    focusedIndex,
    setFocusedIndex,
    setInputRef,
    handleChangeText,
    handleBackspace,
  }
}
