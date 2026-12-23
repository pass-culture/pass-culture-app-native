import { useEffect } from 'react'
import { Platform } from 'react-native'

import {
  getSearchSuggestionsContentId,
  getSearchSuggestionsSearchBoxId,
  TABBABLE_SELECTOR,
} from 'features/search/helpers/useSearchSuggestionsCombobox'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'

type Params = {
  suggestionsId?: string
  isOpen: boolean
}

const getTabbableElements = (containerId: string): HTMLElement[] =>
  Array.from(
    document.getElementById(containerId)?.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR) ?? []
  )

const isCombobox = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.getAttribute('role') === AccessibilityRole.COMBOBOX

// While open, the suggestions replace the page content: tabbing past their last element brings
// the focus back to the search box (its "Revenir en arrière" button) instead of leaving the page.
// The search input itself is handled by the combobox, which closes empty suggestions on Tab.
export function useSearchSuggestionsFocusLoop({ suggestionsId, isOpen }: Params) {
  useEffect(
    function loopFocusInOpenSuggestions() {
      if (Platform.OS !== 'web' || !isOpen || !suggestionsId) return

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== 'Tab' || event.shiftKey || isCombobox(event.target)) return

        const tabbableElements = [
          ...getTabbableElements(getSearchSuggestionsSearchBoxId(suggestionsId)),
          ...getTabbableElements(getSearchSuggestionsContentId(suggestionsId)),
        ]
        if (!tabbableElements.at(-1)?.isSameNode(document.activeElement)) return

        event.preventDefault()
        tabbableElements[0]?.focus()
      }

      document.addEventListener('keydown', onKeyDown)
      return () => document.removeEventListener('keydown', onKeyDown)
    },
    [isOpen, suggestionsId]
  )
}
