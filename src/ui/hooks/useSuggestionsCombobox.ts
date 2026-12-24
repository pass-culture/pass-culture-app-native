import { useEffect, useId, useState } from 'react'
import {
  AccessibilityInfo,
  NativeSyntheticEvent,
  Platform,
  TextInputKeyPressEventData,
} from 'react-native'

import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { TextInputProps } from 'ui/components/inputs/types'

type Params = {
  keys: string[]
  query: string
  ready: boolean
  enabled?: boolean
  keepOpen?: boolean
  onSelect: (key: string) => void
}

type KeyPressEvent = NativeSyntheticEvent<
  TextInputKeyPressEventData & { isComposing?: boolean; keyCode?: number }
>

function getResultsMessage(count: number) {
  if (count === 0) return 'Aucun résultat.'
  if (count === 1) return '1 résultat disponible.'
  return `${count} résultats disponibles.`
}

function getNextIndex(index: number, count: number, key: string) {
  if (key === 'ArrowDown') return (index + 1) % count
  return index <= 0 ? count - 1 : index - 1
}

export function useSuggestionsCombobox({
  keys,
  query,
  ready,
  enabled = true,
  keepOpen,
  onSelect,
}: Params) {
  const id = useId()
  const listboxId = `${id}-suggestions`
  const [requestedOpen, setRequestedOpen] = useState(false)
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const isOpen = enabled && (requestedOpen || keepOpen === true) && ready && keys.length > 0
  const activeIndex = isOpen ? keys.indexOf(activeKey ?? '') : -1
  const getOptionId = (key: string) => `${id}-option-${encodeURIComponent(key)}`
  const activeOptionKey = activeIndex >= 0 ? keys[activeIndex] : undefined
  const activeOptionId = activeOptionKey ? getOptionId(activeOptionKey) : undefined
  const announcement = enabled && requestedOpen && ready ? getResultsMessage(keys.length) : ''

  useEffect(
    function announceSuggestions() {
      if (!announcement) return
      const timer = setTimeout(() => {
        if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(announcement)
      }, 200)
      return () => clearTimeout(timer)
    },
    [announcement, query]
  )

  useEffect(
    function scrollActiveSuggestionIntoView() {
      if (Platform.OS === 'web' && activeOptionId) {
        const option = document.getElementById(activeOptionId)
        if (typeof option?.scrollIntoView === 'function') {
          option.scrollIntoView({ block: 'nearest' })
        }
      }
    },
    [activeOptionId]
  )

  const close = () => {
    setRequestedOpen(false)
    setActiveKey(null)
  }
  const onQueryChange = () => {
    setRequestedOpen(true)
    setActiveKey(null)
  }
  const select = (key: string) => {
    onSelect(key)
    close()
  }
  const onKeyPress = (event: KeyPressEvent) => {
    const { key, isComposing, keyCode } = event.nativeEvent
    if (isComposing || keyCode === 229) return
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      event.stopPropagation()
      setRequestedOpen(true)
      if (!ready || keys.length === 0) return
      const index = getNextIndex(activeIndex, keys.length, key)
      const nextKey = keys[index]
      if (nextKey) setActiveKey(nextKey)
    } else if (key === 'Enter' && isOpen) {
      event.preventDefault()
      event.stopPropagation()
      if (activeOptionKey) select(activeOptionKey)
    } else if (key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (key === 'Tab') {
      close()
    } else if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Home' || key === 'End') {
      setActiveKey(null)
    }
  }

  const inputProps: Partial<TextInputProps> = enabled
    ? {
        role: AccessibilityRole.COMBOBOX,
        'aria-expanded': isOpen,
        onFocus: () => setRequestedOpen(true),
        onBlur: Platform.OS === 'web' ? close : undefined,
        ...(Platform.OS === 'web'
          ? {
              'aria-autocomplete': 'list',
              'aria-controls': isOpen ? listboxId : undefined,
              'aria-activedescendant': activeOptionId,
              onKeyPress,
            }
          : {}),
      }
    : {}

  return {
    inputProps,
    isOpen,
    activeKey: activeIndex >= 0 ? activeKey : null,
    listboxId,
    getOptionId,
    onQueryChange,
    select,
    close,
    announcement,
  }
}
