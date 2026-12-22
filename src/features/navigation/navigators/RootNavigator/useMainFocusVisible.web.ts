import { useState } from 'react'

export const useMainFocusVisible = () => {
  const [isMainFocusVisible, setIsMainFocusVisible] = useState(false)

  // Focus events bubble from Main's descendants: only Main's own keyboard focus shows the outline
  const onFocus = ({ currentTarget }: { currentTarget: unknown }) => {
    if (!(currentTarget instanceof Element)) return
    setIsMainFocusVisible(currentTarget.matches(':focus-visible'))
  }
  const onBlur = () => setIsMainFocusVisible(false)

  return { isMainFocusVisible, mainFocusProps: { onFocus, onBlur } }
}
