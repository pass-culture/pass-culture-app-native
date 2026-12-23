import { useCallback } from 'react'
import { NativeSyntheticEvent, Platform, TextInputKeyPressEventData } from 'react-native'

import {
  searchSuggestionsAccessibilityStore,
  useActiveOptionId,
  useHasOptions,
} from 'features/search/store/searchSuggestionsAccessibility.store'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { TextInputProps } from 'ui/components/inputs/types'

type ComboboxInputProps = Pick<
  TextInputProps,
  | 'role'
  | 'aria-autocomplete'
  | 'aria-controls'
  | 'aria-expanded'
  | 'aria-activedescendant'
  | 'autoComplete'
  | 'onKeyPress'
>

type KeyPressEvent = NativeSyntheticEvent<
  TextInputKeyPressEventData & { isComposing?: boolean; keyCode?: number; shiftKey?: boolean }
>

type Params = {
  suggestionsId?: string
  isOpen: boolean
  isQueryEmpty?: boolean
  onOpen?: () => void
  onClose: () => void
  // With nothing to tab into, Tab calls it instead of closing the suggestions: the caller closes
  // them and moves the focus itself (e.g. when the page content is not reachable yet)
  onTabOut?: () => void
}

type SearchSuggestionsCombobox = {
  inputProps: ComboboxInputProps
  onQueryChange: () => void
  resetActiveOption: () => void
}

const OPTION_SELECTOR = `[role="${AccessibilityRole.OPTION}"]`
export const TABBABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
const CARET_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End'])
const IME_PROCESSING_KEY_CODE = 229

const noop = () => undefined
const disabledCombobox: SearchSuggestionsCombobox = {
  inputProps: {},
  onQueryChange: noop,
  resetActiveOption: noop,
}

export const getSearchSuggestionsListboxId = (suggestionsId: string) => `${suggestionsId}-listbox`
export const getSearchSuggestionsContentId = (suggestionsId: string) => `${suggestionsId}-content`
export const getSearchSuggestionsSearchBoxId = (suggestionsId: string) =>
  `${suggestionsId}-search-box`
export const getSearchSuggestionsBackButtonId = (suggestionsId: string) =>
  `${suggestionsId}-back-button`

export const focusFirstTabbableElement = (containerId: string) =>
  document.getElementById(containerId)?.querySelector<HTMLElement>(TABBABLE_SELECTOR)?.focus()

const hasTabbableElement = (containerId: string) =>
  !!document.getElementById(containerId)?.querySelector(TABBABLE_SELECTOR)

const shouldCloseOnTab = ({
  event,
  isOpen,
  isQueryEmpty,
  contentId,
}: {
  event: KeyPressEvent
  isOpen: boolean
  isQueryEmpty: boolean
  contentId: string
}) =>
  event.nativeEvent.key === 'Tab' &&
  !event.nativeEvent.shiftKey &&
  isOpen &&
  isQueryEmpty &&
  !hasTabbableElement(contentId)

const getOptionElements = (listboxId: string): HTMLElement[] => {
  const listbox = document.getElementById(listboxId)
  return listbox ? Array.from(listbox.querySelectorAll<HTMLElement>(OPTION_SELECTOR)) : []
}

const getNextOption = (
  options: HTMLElement[],
  activeOptionId: string | null,
  key: 'ArrowDown' | 'ArrowUp'
): HTMLElement | undefined => {
  const activeIndex = options.findIndex((option) => option.id === activeOptionId)
  if (key === 'ArrowDown') return options[(activeIndex + 1) % options.length]
  return options[activeIndex <= 0 ? options.length - 1 : activeIndex - 1]
}

export function useSearchSuggestionsCombobox({
  suggestionsId = '',
  isOpen,
  isQueryEmpty = false,
  onOpen,
  onClose,
  onTabOut,
}: Params): SearchSuggestionsCombobox {
  const hasOptions = useHasOptions(suggestionsId)
  const activeOptionId = useActiveOptionId(suggestionsId)
  const listboxId = getSearchSuggestionsListboxId(suggestionsId)
  const contentId = getSearchSuggestionsContentId(suggestionsId)

  const setActiveOption = useCallback(
    (optionId: string | null) =>
      searchSuggestionsAccessibilityStore.actions.setActiveOption(suggestionsId, optionId),
    [suggestionsId]
  )

  const resetActiveOption = useCallback(() => setActiveOption(null), [setActiveOption])

  const closeSuggestions = useCallback(() => {
    resetActiveOption()
    onClose()
  }, [resetActiveOption, onClose])

  const onQueryChange = useCallback(() => {
    resetActiveOption()
    if (!isOpen) onOpen?.()
  }, [resetActiveOption, isOpen, onOpen])

  // The suggestions replace the page content: with nothing to tab into, close them so that the
  // browser moves the focus to the content instead of leaving the page, or let the caller do it
  const closeOnTab = useCallback(
    (event: KeyPressEvent) => {
      if (!onTabOut) {
        closeSuggestions()
        return
      }
      event.preventDefault()
      resetActiveOption()
      onTabOut()
    },
    [onTabOut, closeSuggestions, resetActiveOption]
  )

  const onKeyPress = useCallback(
    (event: KeyPressEvent) => {
      const { key, isComposing, keyCode } = event.nativeEvent
      if (isComposing || keyCode === IME_PROCESSING_KEY_CODE) return

      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault()
        if (!isOpen) {
          onOpen?.()
          return
        }
        const nextOption = getNextOption(getOptionElements(listboxId), activeOptionId, key)
        if (!nextOption) return
        setActiveOption(nextOption.id)
        nextOption.scrollIntoView({ block: 'nearest' })
        return
      }

      if (key === 'Enter') {
        const activeOption = activeOptionId ? document.getElementById(activeOptionId) : null
        if (!activeOption) return
        event.preventDefault()
        resetActiveOption()
        activeOption.click()
        return
      }

      if (key === 'Escape' && isOpen) {
        event.preventDefault()
        closeSuggestions()
        return
      }

      if (shouldCloseOnTab({ event, isOpen, isQueryEmpty, contentId })) {
        closeOnTab(event)
        return
      }

      if (CARET_KEYS.has(key)) resetActiveOption()
    },
    [
      isOpen,
      isQueryEmpty,
      onOpen,
      listboxId,
      contentId,
      activeOptionId,
      setActiveOption,
      resetActiveOption,
      closeSuggestions,
      closeOnTab,
    ]
  )

  if (Platform.OS !== 'web' || !suggestionsId) return disabledCombobox

  return {
    inputProps: {
      role: AccessibilityRole.COMBOBOX,
      'aria-autocomplete': 'list',
      'aria-controls': listboxId,
      'aria-expanded': isOpen && hasOptions,
      'aria-activedescendant': activeOptionId ?? undefined,
      autoComplete: 'off',
      onKeyPress,
    },
    onQueryChange,
    resetActiveOption,
  }
}
