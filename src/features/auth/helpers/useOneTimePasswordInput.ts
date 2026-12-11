import { useState } from 'react'

type UseOneTimePasswordParams = { numberOfInputs: number }

export const useOneTimePasswordInput = ({ numberOfInputs }: UseOneTimePasswordParams) => {
  const [code, setCode] = useState<string[]>([])

  const isCodeComplete =
    code.length > 0 && code.length === numberOfInputs && code.every((value) => /^\d$/.test(value))

  return { code, isCodeComplete, setCode }
}
