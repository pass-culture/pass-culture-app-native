import { useState } from 'react'

type UseOneTimePasswordCodeParams = { numberOfInputs: number }

export const useOneTimePasswordCode = ({ numberOfInputs }: UseOneTimePasswordCodeParams) => {
  const [code, setCode] = useState<string[]>([])

  const isCodeComplete =
    code.length > 0 && code.length === numberOfInputs && code.every((value) => /^\d$/.test(value))

  return { code, isCodeComplete, setCode }
}
