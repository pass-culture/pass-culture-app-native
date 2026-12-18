import { useCallback, useEffect, useRef } from 'react'
import { Platform } from 'react-native'

import { useSearch } from 'features/search/context/SearchWrapper'

// The suggestions replace the page content: when hiding them, the target (e.g. the categories)
// only exists once the content is mounted again, so its focus is deferred until then.
export function useHideSuggestionsAndFocus(targetId?: string) {
  const { isFocusOnSuggestions, hideSuggestions } = useSearch()
  const isTargetFocusPending = useRef(false)

  useEffect(function focusTargetOnceMounted() {
    if (!isTargetFocusPending.current || !targetId) return
    const target = document.getElementById(targetId)
    if (!target) return
    isTargetFocusPending.current = false
    target.focus()
  })

  return useCallback(() => {
    if (!isFocusOnSuggestions) {
      if (Platform.OS === 'web' && targetId) document.getElementById(targetId)?.focus()
      return
    }
    isTargetFocusPending.current = Platform.OS === 'web' && !!targetId
    hideSuggestions()
  }, [isFocusOnSuggestions, hideSuggestions, targetId])
}
