import React from 'react'
import { Platform } from 'react-native'
import styled from 'styled-components/native'

import { AddressOption } from 'features/identityCheck/components/AddressOption'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { Typo } from 'ui/theme'

type Props = {
  category: string
  options: { key: string; label: string; selected: boolean }[]
  isOpen: boolean
  listboxId: string
  activeKey: string | null
  getOptionId: (key: string) => string
  onSelect: (key: string) => void
  announcement: string
  query: string
}

export function AddressSuggestions({
  category,
  options,
  isOpen,
  listboxId,
  activeKey,
  getOptionId,
  onSelect,
  announcement,
  query,
}: Props) {
  const isWeb = Platform.OS === 'web'
  return (
    <React.Fragment>
      {isWeb ? (
        <Announcement role={AccessibilityRole.STATUS} aria-live="polite" aria-atomic>
          {announcement ? <React.Fragment key={query}>{announcement}</React.Fragment> : null}
        </Announcement>
      ) : null}
      {isOpen ? (
        <SuggestionsContainer
          nativeID={listboxId}
          accessibilityRole={isWeb ? AccessibilityRole.LISTBOX : undefined}
          accessibilityLabel={category}>
          <Category
            accessibilityRole={isWeb ? AccessibilityRole.GROUP : undefined}
            accessibilityLabel={category}
            accessible={false}>
            {options.map((option) => (
              <AddressOption
                key={option.key}
                optionKey={option.key}
                label={option.label}
                selected={option.selected}
                onPressOption={onSelect}
                accessibilityLabel={isWeb ? option.label : `${category} - ${option.label}`}
                suggestionId={getOptionId(option.key)}
                active={activeKey === option.key}
              />
            ))}
          </Category>
        </SuggestionsContainer>
      ) : null}
    </React.Fragment>
  )
}

const Announcement = styled(Typo.Body)({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
})

const Category = styled.View({})

const SuggestionsContainer = styled.View({
  flexGrow: 1,
})
